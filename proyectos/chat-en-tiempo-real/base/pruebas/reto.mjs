import { createClient } from 'redis';
import { igual, pausa, trae } from './ayuda.mjs';
import { hasta, salas } from './conecta.mjs';
import { conRedis } from './redis.mjs';
/** Dos copias del servidor que comparten la base y Redis */
const dos = (usa) => conRedis(async ({ url }) => { const historial = (await trae('src/historial.js', 'crearHistorial'))(), cs = await Promise.all([1, 2].map(() => createClient({ url }).on('error', () => {}).connect())); try { return await salas((e1) => salas((e2) => usa(e1, e2), { historial, redis: cs[1] }), { historial, redis: cs[0] }); } finally { await Promise.all(cs.map((c) => c.close())); } });
const di = async (p, texto = 'hola') => (await p.pide('mensaje', { texto, clave: crypto.randomUUID() })).id, llega = (p, n = 1) => hasta(() => p.de('leido').length >= n, 'no llega «leido»');
export default [
  ['A las demás les llega quién y hasta dónde', () => dos(async (una) => { const a = await una('Ana'), b = await una('Luis'), c = await una('Eva', 'trabajo'), id = await di(a); b.c.emit('leido', id); await llega(a); await pausa(40); igual([a.de('leido'), b.de('leido'), c.de('leido')], [[{ nombre: 'Luis', hasta: id }], [], []], 'Lo que reciben Ana, Luis y Eva, que está en otra sala'); })],
  ['También a la otra copia', () => dos(async (una, otra) => { const a = await una('Ana'), b = await otra('Luis'), id = await di(a); b.c.emit('leido', id); await llega(a); igual(a.de('leido'), [{ nombre: 'Luis', hasta: id }]); })],
  ['Al entrar sabes lo que ha leído cada persona', () => dos(async (una, otra) => { const a = await una('Ana'), b = await otra('Luis'); igual(a.entrada.leidos, {}); const x = await di(a), y = await di(a); b.c.emit('leido', x); await llega(a); a.c.emit('leido', y); await llega(b); a.c.disconnect(); b.c.disconnect(); await pausa(40); igual((await otra('Eva')).entrada.leidos, { Ana: y, Luis: x }); igual((await una('Eva', 'trabajo')).entrada.leidos, {}, 'En otra sala'); })],
  ['Nunca va hacia atrás, ni se repite', () => dos(async (una, otra) => { const a = await una('Ana'), b = await otra('Luis'), x = await di(a), y = await di(a); b.c.emit('leido', y); await llega(a); b.c.emit('leido', x); b.c.emit('leido', y); await pausa(80); igual(a.de('leido').length, 1, 'Avisos'); igual((await una('Eva')).entrada.leidos, { Luis: y }); })],
  ['Lo que no es un mensaje de la sala se ignora', () => dos(async (una) => { const a = await una('Ana'), b = await una('Luis'), t = await una('Eva', 'trabajo'), id = await di(a), ajeno = await di(t); for (const x of [ajeno, 9999, -1, 0, 1.5, '1', null, undefined, {}]) b.c.emit('leido', x); (await una('Sin sala', null)).c.emit('leido', id); await pausa(60); igual(a.de('leido'), []); b.c.emit('leido', id); await llega(a); })],
];
