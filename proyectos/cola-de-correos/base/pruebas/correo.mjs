import { createClient } from 'redis';
import { cierto, pausa, trae } from './ayuda.mjs';
import { conRedis } from './redis.mjs';
import { con } from './web.mjs';
export const T = (n, envio = 'e1') => Array.from({ length: n }, (_, i) => ({ envio, para: `p${i + 1}@a.com`, asunto: 'Hola', texto: 'Qué tal' }));
export const deCola = (usa, opciones) => conRedis(async ({ url }) => { const redis = await createClient({ url }).on('error', () => {}).connect(); try { return await usa((await trae('src/cola.js', 'crearCola'))(redis, opciones), redis, url); } finally { redis.destroy(); } });
export const deWeb = (usa) => deCola(async (cola, redis) => con((await trae('src/app.js', 'crearApp'))({ cola }), (v) => usa(v, cola, redis)));
export const hasta = async (f, que) => { for (let i = 0; i < 400; i++) { if (await f()) return; await pausa(10); } throw new Error(`Tras 4 segundos: ${que}`); };
export async function conObrero(o, usa) { const crear = await trae('src/obrero.js', 'crearObrero'), b = crear({ cada: 5, ...o }); cierto(typeof b?.para === 'function', 'crearObrero debe devolver { para }'); try { return await usa(b); } finally { await b.para(); } }
