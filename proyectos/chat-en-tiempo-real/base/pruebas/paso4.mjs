import { cierto, igual, lanza, pausa } from './ayuda.mjs';
import { hasta, salas } from './conecta.mjs';
import { opciones } from './historia.mjs';
let nuevo;      // desde el paso 5, los mensajes llevan clave
const texto = (p, t) => p.pide('mensaje', nuevo ? { texto: t, clave: crypto.randomUUID() } : t);
const con = async (usa) => { const x = await opciones(); nuevo = Boolean(x.historial); return salas((e, io) => usa((n, s) => e(n, s, { nuevo: Boolean(x.historial) }), io), x); };
export default [
  ['Se entra en una sala, y el servidor dice quién hay', () => con(async (entra) => { const a = await entra('Ana'); igual(a.entrada.gente, ['Ana']); const b = await entra('Luis'); igual(b.entrada.gente, ['Ana', 'Luis']); await hasta(() => a.de('gente').at(-1)?.length === 2, 'Ana no se entera de que entró Luis'); b.c.disconnect(); await hasta(() => a.de('gente').at(-1)?.length === 1, 'Ana no se entera de que salió Luis'); })],
  ['El mensaje llega a la sala, y a nadie más', () => con(async (entra) => { const a = await entra('Ana'), b = await entra('Luis'), c = await entra('Eva', 'otra'); await texto(a, ' hola '); await hasta(() => b.de('mensaje').length && a.de('mensaje').length, 'no llega'); const m = b.de('mensaje')[0]; igual([m.de, m.texto], ['Ana', 'hola']); await pausa(20); igual(c.de('mensaje'), []); })],
  ['El servidor confirma, o dice qué está mal', () => con(async (entra) => { const a = await entra('Ana'); cierto((await texto(a, 'hola')).ok, 'La confirmación debe ser { ok: true }'); cierto((await texto(a, '  ')).error, 'Un mensaje vacío debe confirmar { error }'); cierto((await texto(a, 'x'.repeat(1001))).error, 'Uno de más de 1000 letras, también'); const b = await entra('Luis', null); cierto((await texto(b, 'hola')).error, 'Sin sala no se puede hablar'); })],
  ['Entrar en otra sala te saca de la primera', () => con(async (entra) => { const a = await entra('Ana'), b = await entra('Luis'); await b.pide('entra', nuevo ? { sala: 'otra' } : 'otra'); await hasta(() => a.de('gente').at(-1)?.length === 1, 'Ana no se entera'); await texto(a, 'hola'); await hasta(() => a.de('mensaje').length, 'no llega'); await pausa(20); igual(b.de('mensaje'), []); })],
  ['«Está escribiendo» les llega a los demás, no a ti', () => con(async (entra) => { const a = await entra('Ana'), b = await entra('Luis'); a.c.emit('escribe'); await hasta(() => b.de('escribe').length, 'no llega'); igual([b.de('escribe')[0], a.de('escribe')], ['Ana', []]); })],
  ['Sin nombre no se conecta', () => con(async (entra) => { for (const n of ['', '   ', 7, 'x'.repeat(31)]) cierto((await lanza(() => entra(n, null)))?.message, `Se ha conectado con el nombre ${JSON.stringify(n)}`); })],
  ['Un programa que no pide confirmación no tumba el servidor', () => con(async (entra) => { const a = await entra('Ana'); a.c.emit('mensaje', 'hola'); a.c.emit('entra', 'casa'); a.c.emit('mensaje'); a.c.emit('entra'); await pausa(50); cierto((await texto(a, 'sigo')).ok); })],
];
