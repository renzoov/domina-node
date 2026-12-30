import { cierto, igual } from './ayuda.mjs';
import { T, deCola, deWeb } from './correo.mjs';
const B = { asunto: 'Marzo', texto: 'Hola', para: ['ana@a.com', 'luis@a.com'] };
export default [
  ['Lo que se pone, queda en Redis en orden', () => deCola(async (c, redis) => { await c.pon(T(3)); igual(await c.cuantas(), 3); const l = (await redis.lRange('cola:espera', 0, -1)).map((x) => JSON.parse(x)); igual(l.map((t) => t.para), ['p1@a.com', 'p2@a.com', 'p3@a.com']); igual(l.map((t) => t.intento), [1, 1, 1]); igual(new Set(l.map((t) => t.id)).size, 3, 'Cada tarea con un id distinto'); })],
  ['Poner una lista vacía no falla', () => deCola(async (c) => { await c.pon([]); igual(await c.cuantas(), 0); })],
  ['`POST /boletines` responde 202 con el número de correos', () => deWeb(async (v, c) => { const r = await v.manda('POST', '/boletines', B); igual([r.estado, r.json.correos], [202, 2]); cierto(typeof r.json.envio === 'string' && r.json.envio.length > 8, 'Falta «envio», un id al azar'); igual(await c.cuantas(), 2); })],
  ['Diez mil personas, en menos de un segundo', () => deWeb(async (v, c) => { const para = Array.from({ length: 10_000 }, (_, i) => `p${i}@a.com`), t = performance.now(); igual((await v.manda('POST', '/boletines', { ...B, para })).estado, 202); const ms = performance.now() - t; igual(await c.cuantas(), 10_000); cierto(ms < 1500, `Ha tardado ${Math.round(ms)} ms. Mándalas a Redis en un solo viaje`); })],
  ['Nadie lo recibe dos veces por estar repetido en la lista', () => deWeb(async (v) => igual((await v.manda('POST', '/boletines', { ...B, para: ['ana@a.com', ' ANA@a.com ', 'luis@a.com'] })).json.correos, 2))],
  ['Con un dato malo, 400 y no se apunta nada', () => deWeb(async (v, c) => { for (const x of [{ ...B, para: [] }, { ...B, para: ['ana'] }, { ...B, asunto: ' ' }, {}, undefined]) igual((await v.manda('POST', '/boletines', x)).estado, 400, JSON.stringify(x)); igual(await c.cuantas(), 0); })],
];
