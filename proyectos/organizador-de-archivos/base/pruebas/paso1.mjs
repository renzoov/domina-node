import { enCarpeta, igual, trae } from './ayuda.mjs';
import { hay, limpio, pon } from './archivos.mjs';
const M = 'src/organizar.js';
export default [
  ['`tipoDe` mira la extensión, en mayúsculas o en minúsculas', async () => { const f = await trae(M, 'tipoDe'); igual(['playa.JPG', 'a.pdf', 'b.mp3', 'copia.tar.gz'].map(f), ['imagenes', 'documentos', 'audio', 'comprimidos']); }],
  ['Lo que no conoce va a `otros`', async () => { const f = await trae(M, 'tipoDe'); igual(['sin-extension', 'raro.xyz'].map(f), ['otros', 'otros']); }],
  ['`planear` dice de dónde a dónde, en orden alfabético', () => enCarpeta(async (d) => { pon(d, { 'b.pdf': '1', 'a.png': '2', 'c.xyz': '3' }); igual(limpio(await (await trae(M, 'planear'))(d)), ['a.png → imagenes/a.png', 'b.pdf → documentos/b.pdf', 'c.xyz → otros/c.xyz']); })],
  ['Deja en paz las carpetas y los archivos ocultos', () => enCarpeta(async (d) => { pon(d, { '.oculto': '1', 'viaje/foto.png': '2', 'a.png': '3' }); igual(limpio(await (await trae(M, 'planear'))(d)), ['a.png → imagenes/a.png']); })],
  ['Planear no mueve nada', () => enCarpeta(async (d) => { pon(d, { 'a.png': '1' }); const p = await (await trae(M, 'planear'))(d); igual([p.length, Object.keys(hay(d))], [1, ['a.png']]); })],
];
