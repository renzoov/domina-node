import { cierto, igual, trae } from './ayuda.mjs';
const R = async (i, a) => (await trae('src/reducir.js', 'reducir'))(i, a), lisa = (ancho, alto, c) => ({ ancho, alto, pixeles: new Uint8Array(Array.from({ length: ancho * alto }, () => c).flat()) });
export default [
  ['Respeta las proporciones', async () => { const r = await R(lisa(100, 60, [1, 2, 3, 255]), 50); igual([r.ancho, r.alto, r.pixeles.length], [50, 30, 6000]); }],
  ['Un color liso sigue siendo el mismo', async () => igual([...new Set((await R(lisa(30, 30, [10, 200, 30, 255]), 7)).pixeles)].sort((a, b) => a - b), [10, 30, 200, 255])],
  ['Cada punto es la media de los que sustituye', async () => { const r = await R({ ancho: 4, alto: 2, pixeles: new Uint8Array([0, 0, 0, 255, 100, 0, 0, 255, 8, 8, 8, 255, 8, 8, 8, 255, 100, 0, 0, 255, 200, 0, 0, 255, 8, 8, 8, 255, 8, 8, 8, 255]) }, 2); igual([...r.pixeles], [100, 0, 0, 255, 8, 8, 8, 255]); }],
  ['Nunca queda sin alto', async () => igual((await R(lisa(1000, 2, [1, 1, 1, 255]), 10)).alto, 1)],
  ['Una que ya es pequeña no se agranda, y la original no cambia', async () => { const i = lisa(10, 10, [5, 5, 5, 255]), r = await R(i, 50); igual([r.ancho, r.alto], [10, 10]); await R(i, 5); cierto(i.ancho === 10 && i.pixeles.length === 400, 'Has cambiado la imagen original'); }],
];
