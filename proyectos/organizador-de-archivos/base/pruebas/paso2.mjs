import { cierto, enCarpeta, igual, lanza, trae } from './ayuda.mjs';
import { limpio, pon } from './archivos.mjs';
const plan = async (d, por) => (await trae('src/organizar.js', 'planear'))(d, { por });
export default [
  ['Con `por: \'fecha\'`, cada archivo va a su año y su mes', () => enCarpeta(async (d) => { pon(d, { 'a.png': ['1', '2026-07-12'], 'b.txt': ['2', '2025-12-31'], 'c.txt': ['3', '2026-01-01'] }); igual(limpio(await plan(d, 'fecha')), ['a.png → 2026/07/a.png', 'b.txt → 2025/12/b.txt', 'c.txt → 2026/01/c.txt']); })],
  ['Por tipo sigue igual', () => enCarpeta(async (d) => { pon(d, { 'a.png': '1' }); igual(limpio(await plan(d, 'tipo')), ['a.png → imagenes/a.png']); })],
  ['Otra forma de ordenar es un error que lo explica', () => enCarpeta(async (d) => { pon(d, { 'a.png': '1' }); const e = await lanza(() => plan(d, 'color')); cierto(/color/.test(e?.message), 'Debe lanzar un error que diga «color»'); })],
];
