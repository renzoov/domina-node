import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { cierto, enCarpeta, igual, trae } from './ayuda.mjs';
import { existe, hay, pon } from './archivos.mjs';
const los = async () => [await trae('src/organizar.js', 'planear'), await trae('src/organizar.js', 'aplicar')];
export default [
  ['`aplicar` mueve cada archivo a su sitio, con su contenido', () => enCarpeta(async (d) => { const [planear, aplicar] = await los(); pon(d, { 'a.png': 'foto', 'b.pdf': 'pdf' }); await aplicar(d, await planear(d)); igual(hay(d), { 'documentos/b.pdf': 'pdf', 'imagenes/a.png': 'foto' }); })],
  ['Devuelve cuántos movió y cuáles no pudo', () => enCarpeta(async (d) => { const [planear, aplicar] = await los(); pon(d, { 'a.png': '1', 'b.pdf': '2', 'c.mp3': '3' }); const plan = await planear(d); rmSync(join(d, 'b.pdf')); const r = await aplicar(d, plan); igual([r.movidos, r.fallos.map((f) => [f.de, f.motivo])], [2, [['b.pdf', 'ENOENT']]]); })],
  ['No pisa un archivo que apareció después de planear', () => enCarpeta(async (d) => { const [planear, aplicar] = await los(); pon(d, { 'a.png': 'nueva' }); const plan = await planear(d); pon(d, { 'imagenes/a.png': 'intrusa' }); const r = await aplicar(d, plan); igual(hay(d), { 'a.png': 'nueva', 'imagenes/a.png': 'intrusa' }); igual(r.fallos.length, 1, 'Fallos'); })],
  ['Con un plan vacío no crea nada', () => enCarpeta(async (d) => { const [, aplicar] = await los(); const r = await aplicar(d, []); igual([r.movidos, r.fallos], [0, []]); cierto(!existe(d, 'imagenes'), 'Ha creado una carpeta de más'); })],
];
