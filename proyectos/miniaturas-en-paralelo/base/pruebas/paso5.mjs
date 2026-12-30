import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { cierto, corre, enCarpeta, igual, trae } from './ayuda.mjs';
import { mide, pon } from './fotos.mjs';
const cli = (...a) => corre(['src/cli.js', ...a]);
export default [
  ['`hacerTodas` hace la miniatura de cada foto', () => enCarpeta(async (d) => { const f = await trae('src/todas.js', 'hacerTodas'); pon(join(d, 'f'), 6); const r = await f(join(d, 'f'), join(d, 'm'), { ancho: 20, hilos: 2 }); igual([r.hechas, r.fallos, readdirSync(join(d, 'm')).length, mide(join(d, 'm/f01.png'))], [6, [], 6, [20, 15]]); })],
  ['Una rota no detiene a las demás, y se dice cuál', () => enCarpeta(async (d) => { const f = await trae('src/todas.js', 'hacerTodas'); pon(join(d, 'f'), 5, { rotas: [2] }); const r = await f(join(d, 'f'), join(d, 'm'), { ancho: 20, hilos: 2 }); igual([r.hechas, r.fallos], [4, [{ archivo: 'f02.png', motivo: 'No es un PNG' }]]); })],
  ['La orden: `node src/cli.js fotos miniaturas --ancho 20`', () => enCarpeta((d) => { pon(join(d, 'f'), 3); const r = cli(join(d, 'f'), join(d, 'm'), '--ancho', '20', '--hilos', '2'); igual([r.codigo, mide(join(d, 'm/f03.png'))], [0, [20, 15]]); cierto(/3 miniaturas/.test(r.sale), `Debe decir «3 miniaturas». Y dice: ${r.sale}`); })],
  ['Con un número que no vale, o sin destino: código 2', () => enCarpeta((d) => { pon(join(d, 'f'), 1); for (const a of [[join(d, 'f')], [join(d, 'f'), join(d, 'm'), '--ancho', 'cero'], [join(d, 'f'), join(d, 'm'), '--hilos', '0']]) { const r = cli(...a); igual(r.codigo, 2, 'Código de salida'); cierto(/Uso:/.test(r.error), 'Falta «Uso:» en stderr'); } igual(existsSync(join(d, 'm')), false, 'Ha creado la carpeta'); })],
  ['`--compara` mide con 1, 2 y 4 hilos', () => enCarpeta((d) => { pon(join(d, 'f'), 4); const r = cli(join(d, 'f'), join(d, 'm'), '--compara'); igual(r.codigo, 0, 'Código de salida'); for (const n of ['1 hilo ', '2 hilos', '4 hilos']) cierto(new RegExp(`${n}.*ms`).test(r.sale), `Falta la línea de «${n.trim()}», con sus ms`); })],
];
