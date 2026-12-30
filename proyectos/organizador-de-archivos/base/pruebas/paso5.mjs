import { join } from 'node:path';
import { cierto, corre, enCarpeta, igual } from './ayuda.mjs';
import { hay, pon } from './archivos.mjs';
const cli = (...a) => corre(['src/cli.js', ...a]);
export default [
  ['Sin `--hazlo` solo enseña el plan', () => enCarpeta((d) => { pon(d, { 'a.png': '1', 'b.pdf': '2' }); const r = cli(d); igual(r.codigo, 0, 'Código de salida'); cierto(/a\.png\s+→\s+imagenes[\\/]a\.png/.test(r.sale), `Debe enseñar «a.png → imagenes/a.png». Y enseña: ${r.sale}`); cierto(/--hazlo/.test(r.sale), 'Debe decir que con --hazlo se mueve de verdad'); igual(Object.keys(hay(d)), ['a.png', 'b.pdf']); })],
  ['Con `--hazlo`, mueve', () => enCarpeta((d) => { pon(d, { 'a.png': '1' }); const r = cli(d, '--hazlo'); igual([r.codigo, Object.keys(hay(d))], [0, ['imagenes/a.png']]); })],
  ['`--por fecha`', () => enCarpeta((d) => { pon(d, { 'a.png': ['1', '2026-07-12'] }); cli(d, '--por', 'fecha', '--hazlo'); igual(Object.keys(hay(d)), ['2026/07/a.png']); })],
  ['Sin carpeta, o con una opción que no existe, código 2 y cómo se usa', () => { for (const a of [[], ['.', '--borra'], ['.', '--por', 'color']]) { const r = cli(...a); igual(r.codigo, 2, `Código de salida con «${a.join(' ')}»`); cierto(/Uso:/.test(r.error) && !/\n\s+at /.test(r.error), 'El error va por stderr, con «Uso:» y sin la pila de llamadas'); } }],
  ['Si la carpeta no existe, lo dice y sale con 1', () => enCarpeta((d) => { const r = cli(join(d, 'nada')); igual(r.codigo, 1, 'Código de salida'); cierto(/No existe/.test(r.error) && !/\n\s+at /.test(r.error), 'Debe decir «No existe», sin la pila'); })],
  ['Con todo en orden, también lo dice', () => enCarpeta((d) => { const r = cli(d); igual(r.codigo, 0); cierto(/[Nn]ada que mover/.test(r.sale), 'Debe decir «Nada que mover»'); })],
];
