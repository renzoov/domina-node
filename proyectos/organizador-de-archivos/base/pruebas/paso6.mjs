import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { cierto, corre, enCarpeta, igual, trae } from './ayuda.mjs';
import { existe, hay, pon } from './archivos.mjs';
const M = 'src/organizar.js', ordena = async (d) => (await trae(M, 'aplicar'))(d, await (await trae(M, 'planear'))(d));
export default [
  ['`deshacer` lo deja todo como estaba, sin carpetas vacías', () => enCarpeta(async (d) => { const deshacer = await trae(M, 'deshacer'); pon(d, { 'a.png': '1', 'b.pdf': '2' }); await ordena(d); const r = await deshacer(d); igual([hay(d), r.movidos, existe(d, 'imagenes')], [{ 'a.png': '1', 'b.pdf': '2' }, 2, false]); })],
  ['Deshace la última vez; y otra vez, la anterior', () => enCarpeta(async (d) => { const deshacer = await trae(M, 'deshacer'); pon(d, { 'a.png': '1' }); await ordena(d); pon(d, { 'b.pdf': '2' }); await ordena(d); await deshacer(d); igual(Object.keys(hay(d)), ['b.pdf', 'imagenes/a.png']); await deshacer(d); igual(Object.keys(hay(d)), ['a.png', 'b.pdf']); })],
  ['No pisa lo que haya ahora en el sitio de antes', () => enCarpeta(async (d) => { const deshacer = await trae(M, 'deshacer'); pon(d, { 'a.png': 'vieja' }); await ordena(d); pon(d, { 'a.png': 'otra' }); const r = await deshacer(d); igual([hay(d), r.fallos.length], [{ 'a.png': 'otra', 'imagenes/a.png': 'vieja' }, 1]); })],
  ['Si ya no está uno, devuelve los demás', () => enCarpeta(async (d) => { const deshacer = await trae(M, 'deshacer'); pon(d, { 'a.png': '1', 'b.pdf': '2' }); await ordena(d); rmSync(join(d, 'imagenes/a.png')); const r = await deshacer(d); igual([hay(d), r.movidos, r.fallos.length], [{ 'b.pdf': '2' }, 1, 1]); })],
  ['Sin nada que deshacer, no falla', () => enCarpeta(async (d) => { const r = await (await trae(M, 'deshacer'))(d); igual([r.movidos, r.fallos], [0, []]); })],
  ['La orden `--deshacer`', () => enCarpeta(async (d) => { pon(d, { 'a.png': '1' }); corre(['src/cli.js', d, '--hazlo']); const r = corre(['src/cli.js', d, '--deshacer']); igual([r.codigo, Object.keys(hay(d))], [0, ['a.png']]); cierto(!existe(d, 'imagenes'), 'Queda una carpeta vacía'); })],
];
