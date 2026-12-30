import { cierto, igual, lanza, trae } from './ayuda.mjs';
const f = async (n) => (await trae('src/index.js', 'aTexto'))(n);
export default [
  ['De mayor a menor, sin las que valen cero', async () => { for (const [n, t] of [[5_400_000, '1h 30m'], [93_600_000, '1d 2h'], [86_400_005, '1d 5ms'], [45_000, '45s'], [999, '999ms']]) igual(await f(n), t, `aTexto(${n}) debe dar`); }],
  ['Cero es `0ms`', async () => igual(await f(0), '0ms')],
  ['Los decimales se redondean, y no sale `60s`', async () => igual([await f(59_999.7), await f(1.2)], ['1m', '1ms'])],
  ['Un número negativo o que no es finito lanza un `RangeError`', async () => { for (const n of [-1, NaN, Infinity]) cierto(await lanza(() => f(n)) instanceof RangeError, `aTexto(${n}) debe lanzar un RangeError`); }],
  ['Lo que escribe una, lo lee la otra', async () => { const aMs = await trae('src/index.js', 'aMs'); for (const n of [1, 61_001, 5_400_000, 987_654_321]) igual(aMs(await f(n)), n, `aMs(aTexto(${n})) debe dar`); }],
];
