import { readFileSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cierto, corre, enCarpeta, igual, trae } from './ayuda.mjs';
import { mide, pon } from './fotos.mjs';
const V = new Date('2026-01-01T10:00:00Z'), M = new Date('2026-01-02T10:00:00Z'), N = new Date('2026-01-03T10:00:00Z');
/** Tres fotos viejas con sus miniaturas de 20, del día siguiente */
const hechas = (usa) => enCarpeta(async (d) => { const f = join(d, 'f'), m = join(d, 'm'), todas = await trae('src/todas.js', 'hacerTodas'), haz = (o) => todas(f, m, { ancho: 20, hilos: 2, ...o }), l = pon(f, 3); for (const x of l) utimesSync(join(f, x), V, V); await haz(); for (const x of l) utimesSync(join(m, x), M, M); return usa({ haz, f, m, l, cuando: (x) => +statSync(join(m, x)).mtime }); });
export default [
  ['La segunda vez no hace ninguna, ni las toca', () => hechas(async ({ haz, l, cuando }) => { const r = await haz(); igual([r.hechas, r.saltadas, r.fallos], [0, 3, []]); igual(l.map(cuando), l.map(() => +M), 'Fechas de las miniaturas'); })],
  ['Hace la que ha cambiado y la que falta', () => hechas(async ({ haz, f, m }) => { utimesSync(join(f, 'f02.png'), N, N); writeFileSync(join(f, 'f09.png'), readFileSync(join(f, 'f01.png'))); const r = await haz(); igual([r.hechas, r.saltadas], [2, 2]); igual(mide(join(m, 'f09.png')), [20, 15]); })],
  ['Con otro ancho las hace todas', () => hechas(async ({ haz, m }) => { const r = await haz({ ancho: 40 }); igual([r.hechas, r.saltadas, mide(join(m, 'f01.png'))], [3, 0, [40, 30]]); })],
  ['Una foto más pequeña que el ancho también se salta', () => hechas(async ({ haz }) => { await haz({ ancho: 500 }); const r = await haz({ ancho: 500 }); igual([r.hechas, r.saltadas], [0, 3]); })],
  ['Una miniatura a medias o rota se hace otra vez', () => hechas(async ({ haz, m }) => { writeFileSync(join(m, 'f01.png'), ''); utimesSync(join(m, 'f01.png'), M, M); igual((await haz()).hechas, 1); igual(mide(join(m, 'f01.png')), [20, 15]); })],
  ['La orden dice cuántas ya estaban, y `--compara` mide de verdad', () => hechas(({ f, m, l, cuando }) => { const r = corre(['src/cli.js', f, m, '--ancho', '20']); igual(r.codigo, 0, 'Código de salida'); cierto(/3 ya estaban/.test(r.sale), `Debe decir «3 ya estaban». Y dice: ${r.sale}`); corre(['src/cli.js', f, m, '--ancho', '20', '--compara']); cierto(l.every((x) => cuando(x) > +M), '--compara se ha saltado fotos: mide un trabajo que no hace'); })],
];
