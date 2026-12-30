import { cierto, igual, lanza, trae } from './ayuda.mjs';
const f = async (t) => (await trae('src/index.js', 'aMs'))(t);
export default [
  ['Una unidad: `45s`, `2h`, `1d`, `250ms`', async () => { for (const [t, ms] of [['45s', 45_000], ['5m', 300_000], ['2h', 7_200_000], ['1d', 86_400_000], ['250ms', 250]]) igual(await f(t), ms, `aMs('${t}') debe dar`); }],
  ['Varias, con espacios o sin ellos', async () => { igual(await f('1h 30m'), 5_400_000); igual(await f('1h30m'), 5_400_000); igual(await f('  1d  2h '), 93_600_000); }],
  ['Con decimales, y en mayúsculas', async () => { igual(await f('1.5h'), 5_400_000); igual(await f('2H'), 7_200_000); }],
  ['`5m` son minutos, y `5ms`, milisegundos', async () => igual([await f('5m'), await f('5ms'), await f('1m 5ms')], [300_000, 5, 60_005])],
  ['Lo que no se entiende lanza un `RangeError` que lo nombra', async () => { for (const t of ['', '   ', 'hola', '5', '5x', '1h y pico', '1h-30m', '1..5h']) { const e = await lanza(() => f(t)); cierto(e instanceof RangeError && e.message.includes(`«${t}»`), `aMs(${JSON.stringify(t)}) debe lanzar un RangeError que diga «${t}»`); } }],
  ['Lo que no es texto, un `TypeError`', async () => { for (const t of [5, null, undefined]) cierto(await lanza(() => f(t)) instanceof TypeError, `aMs(${t}) debe lanzar un TypeError`); }],
];
