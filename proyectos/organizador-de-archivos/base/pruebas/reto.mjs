import { cierto, corre, enCarpeta, igual, trae } from './ayuda.mjs';
import { hay, pon } from './archivos.mjs';
const busca = async (d) => (await trae('src/repetidos.js', 'repetidos'))(d);
export default [
  ['Junta los que tienen lo mismo dentro, se llamen como se llamen', () => enCarpeta(async (d) => { pon(d, { 'b.png': 'mar', 'a.png': 'mar', 'c.png': 'sol' }); igual(await busca(d), [['a.png', 'b.png']]); })],
  ['Mira en las carpetas de dentro, y ordena los grupos', () => enCarpeta(async (d) => { pon(d, { 'z.txt': 'uno', 'viejo/m.txt': 'dos', 'fotos/2026/a.txt': 'uno', 'c.txt': 'dos', 'fotos/b.txt': 'uno' }); igual(await busca(d), [['c.txt', 'viejo/m.txt'], ['fotos/2026/a.txt', 'fotos/b.txt', 'z.txt']]); })],
  ['El mismo tamaño no basta', () => enCarpeta(async (d) => { pon(d, { 'a.txt': 'casa', 'b.txt': 'cosa', 'c.txt': 'caso' }); igual(await busca(d), []); })],
  ['Ni los vacíos ni los ocultos cuentan', () => enCarpeta(async (d) => { pon(d, { 'a.txt': '', 'b.txt': '', 'c.txt': 'x', '.c.txt': 'x' }); igual(await busca(d), []); })],
  ['La orden `--repetidos` los escribe y no toca nada', () => enCarpeta((d) => { pon(d, { 'a.png': 'mar', 'fotos/b.png': 'mar', 'c.png': 'sol' }); const antes = hay(d), r = corre(['src/cli.js', d, '--repetidos']), l = r.sale.split('\n').map((x) => x.trim().replaceAll('\\', '/')); igual(r.codigo, 0, 'Código de salida'); cierto(['a.png', 'fotos/b.png'].every((x) => l.some((y) => y.endsWith(x))) && !/c\.png/.test(r.sale), `Dice:\n${r.sale}`); igual(hay(d), antes); })],
  ['Sin repetidos lo dice, y no se mezcla con mover', () => enCarpeta((d) => { pon(d, { 'a.png': 'mar' }); const r = corre(['src/cli.js', d, '--repetidos']); igual([r.codigo, /No hay repetidos/.test(r.sale)], [0, true]); for (const o of ['--hazlo', '--deshacer']) igual(corre(['src/cli.js', d, '--repetidos', o]).codigo, 2, `Código con ${o}`); })],
];
