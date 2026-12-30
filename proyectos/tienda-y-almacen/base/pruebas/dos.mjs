import grpc from '@grpc/grpc-js';
import { cierto, pausa, trae } from './ayuda.mjs';
import { con } from './web.mjs';
export const S = grpc.status, HAY = { taza: 8, libreta: 20, lampara: 1 };
/** Un almacén encendido y un cliente. `reloj.t` es la hora del almacén */
export async function almacen(usa, { existencias = HAY, ms = 800, puerto = 0, ...o } = {}) {
  const [crearAlmacen, escucha, crearCliente] = [await trae('src/almacen.js', 'crearAlmacen'), await trae('src/almacen.js', 'escucha'), await trae('src/cliente.js', 'crearCliente')], reloj = { t: 1e12 };
  const s = crearAlmacen({ existencias, ahora: () => reloj.t, ...o }), p = await escucha(s, `127.0.0.1:${puerto}`), cliente = crearCliente(`127.0.0.1:${p}`, { ms });
  cierto(p > 0, 'escucha() debe devolver el puerto');
  try { return await usa(cliente, { reloj, puerto: p, apaga: () => s.forceShutdown() }); } finally { cliente.cerrar(); s.forceShutdown(); }
}
export const tienda = (usa, o = {}) => almacen(async (cliente, x) => { const v = o.vigia ? (await trae('src/vigia.js', 'crearVigia'))(cliente) : undefined; try { return await con((await trae('src/tienda.js', 'crearTienda'))({ cliente: o.enMedio?.(cliente) ?? cliente, cobrar: o.cobrar ?? (async () => {}), vigia: v }), (w) => usa(w, { cliente, ...x })); } finally { v?.cierra(); } }, o);
/** El código de gRPC con que falla una llamada, o «bien» */
export const codigo = (p) => p.then(() => 'bien', (e) => S[e.code] ?? e.message);
export const hasta = async (f, que) => { for (let i = 0; i < 400; i++) { if (await f()) return; await pausa(10); } throw new Error(`Tras 4 segundos: ${que}`); };
