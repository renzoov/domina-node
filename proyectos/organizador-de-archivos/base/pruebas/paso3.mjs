import { enCarpeta, igual, trae } from './ayuda.mjs';
import { limpio, pon } from './archivos.mjs';
const plan = async (d) => limpio(await (await trae('src/organizar.js', 'planear'))(d));
export default [
  ['Si el nombre está ocupado, busca otro', () => enCarpeta(async (d) => { pon(d, { 'a.png': 'nueva', 'imagenes/a.png': 'antigua' }); igual(await plan(d), ['a.png → imagenes/a (2).png']); })],
  ['Y si ese también, el siguiente', () => enCarpeta(async (d) => { pon(d, { 'a.png': '3', 'imagenes/a.png': '1', 'imagenes/a (2).png': '2' }); igual(await plan(d), ['a.png → imagenes/a (3).png']); })],
  ['Tampoco chocan dos del mismo plan', () => enCarpeta(async (d) => { pon(d, { 'a (2).png': 'x', 'a.png': 'nueva', 'imagenes/a.png': 'antigua' }); igual(await plan(d), ['a (2).png → imagenes/a (2).png', 'a.png → imagenes/a (3).png']); })],
  ['`A.png` y `a.png` son el mismo nombre en Windows y en macOS', () => enCarpeta(async (d) => { pon(d, { 'A.png': 'nueva', 'imagenes/a.png': 'antigua' }); igual(await plan(d), ['A.png → imagenes/A (2).png']); })],
];
