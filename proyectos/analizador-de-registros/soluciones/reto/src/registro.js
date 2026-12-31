// Entiende el registro. Una línea se ve así:
// 2026-07-01T00:00:00.000Z 10.0.3.141 GET /productos 200 34ms
import { Tiempos } from './tiempos.js';

const FORMA = /^(\S+) (\S+) ([A-Z]+) ([^\s?]+)\S* (\d{3}) (\d+)ms$/;

/** Una línea → { hora, ip, metodo, ruta, estado, ms }, o null si no se entiende */
export function leerLinea(texto) {
  const m = FORMA.exec(texto);
  if (!m) return null;
  const [, hora, ip, metodo, ruta, estado, ms] = m;
  return { hora, ip, metodo, ruta, estado: Number(estado), ms: Number(ms) };
}

/** De trozos de bytes, cortados por donde sea, a líneas enteras */
export async function* lineas(trozos) {
  // Con stream: true guarda los bytes de una letra a medias
  const texto = new TextDecoder();
  let resto = '';
  for await (const trozo of trozos) {
    const partes = (resto + texto.decode(trozo, { stream: true })).split('\n');
    resto = partes.pop();                       // la última puede estar sin acabar
    for (const parte of partes) yield parte.endsWith('\r') ? parte.slice(0, -1) : parte;
  }
  resto += texto.decode();
  if (resto) yield resto;
}

/** Un texto con una fecha → milisegundos */
export function aMomento(texto) {
  const ms = Date.parse(texto);
  if (Number.isNaN(ms)) throw new RangeError(`No entiendo la fecha «${texto}». Va así: 2026-07-01T10:00Z`);
  return ms;
}

/** Recorre las líneas una sola vez. Solo guarda cuentas: da igual que sean mil o mil millones. */
export async function resumir(lineas, { top = 10, desde, hasta } = {}) {
  // Como números: «10:00Z» y «10:00:00.000Z» son el mismo momento, y como textos no
  const de = desde === undefined ? -Infinity : aMomento(desde);
  const a = hasta === undefined ? Infinity : aMomento(hasta);
  const estados = { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 }, rutas = new Map();
  const tiempos = new Tiempos();
  let peticiones = 0, ilegibles = 0;
  for await (const linea of lineas) {
    const p = leerLinea(linea);
    if (!p) { ilegibles++; continue; }
    const cuando = Date.parse(p.hora);
    if (cuando < de || cuando >= a) continue;
    peticiones++;
    tiempos.apunta(p.ms);
    const familia = `${Math.floor(p.estado / 100)}xx`;
    estados[familia] = (estados[familia] ?? 0) + 1;
    let cuenta = rutas.get(p.ruta);
    if (!cuenta) rutas.set(p.ruta, (cuenta = { ruta: p.ruta, veces: 0, fallos: 0 }));
    cuenta.veces++;
    if (p.estado >= 500) cuenta.fallos++;
  }
  const orden = [...rutas.values()].sort((a, b) => b.veces - a.veces || (a.ruta < b.ruta ? -1 : 1));
  const [p50, p95, p99] = [50, 95, 99].map((p) => tiempos.percentil(p));
  return {
    peticiones, ilegibles, estados, rutas: orden.slice(0, top), tiempos: { p50, p95, p99 },
  };
}
