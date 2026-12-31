import { createClient } from 'redis';
import { igual, pausa, trae } from './ayuda.mjs';
import { hasta, salas } from './conecta.mjs';
import { conRedis } from './redis.mjs';
/** Dos copias del servidor que comparten la base y Redis */
const dos = (usa) => conRedis(async ({ url }) => { const historial = (await trae('src/historial.js', 'crearHistorial'))(), cs = await Promise.all([1, 2].map(() => createClient({ url }).on('error', () => {}).connect())); try { return await salas((e1) => salas((e2) => usa(e1, e2), { historial, redis: cs[1] }), { historial, redis: cs[0] }); } finally { await Promise.all(cs.map((c) => c.close())); } }), di = (p, texto) => p.pide('mensaje', { texto, clave: crypto.randomUUID() });
export default [
  ['Ana está en una copia y Luis en otra, y hablan', () => dos(async (una, otra) => { const a = await una('Ana'), b = await otra('Luis'); await di(a, 'hola'); await hasta(() => b.de('mensaje').length, 'a Luis no le llega'); await di(b, 'buenas'); await hasta(() => a.de('mensaje').length === 2, 'a Ana no le llega la respuesta'); })],
  ['Y cada mensaje llega una sola vez', () => dos(async (una, otra) => { const a = await una('Ana'), b = await otra('Luis'), c = await una('Eva'); await di(a, 'hola'); await hasta(() => b.de('mensaje').length, 'a Luis no le llega'); await pausa(60); igual([a, b, c].map((p) => p.de('mensaje').length), [1, 1, 1]); })],
  ['Solo a su sala, también en la otra copia', () => dos(async (una, otra) => { const a = await una('Ana'), b = await otra('Luis', 'trabajo'), c = await otra('Eva'); await di(a, 'hola'); await hasta(() => c.de('mensaje').length, 'a Eva no le llega'); await pausa(30); igual(b.de('mensaje'), []); })],
  ['La lista de quién está cuenta a las dos', () => dos(async (una, otra) => { const a = await una('Ana'), b = await otra('Luis'); igual(b.entrada.gente, ['Ana', 'Luis']); await hasta(() => a.de('gente').at(-1)?.length === 2, 'Ana no ve a Luis'); b.c.disconnect(); await hasta(() => a.de('gente').at(-1)?.length === 1, 'Ana sigue viendo a Luis'); })],
  ['«Está escribiendo» cruza, y no te llega a ti', () => dos(async (una, otra) => { const a = await una('Ana'), b = await otra('Luis'); a.c.emit('escribe'); await hasta(() => b.de('escribe').length, 'no llega'); await pausa(30); igual([b.de('escribe')[0], a.de('escribe')], ['Ana', []]); })],
];
