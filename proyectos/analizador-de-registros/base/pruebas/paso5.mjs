import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { cierto, corre, enCarpeta, igual, lanza, trae } from './ayuda.mjs';
const L = '2026-07-01T00:00:00.000Z 10.0.0.1 GET /café 200 7ms\n', analiza = async (f) => (await trae('src/analizar.js', 'analizar'))(f);
export default [
  ['`analizar(ruta)` lee un archivo', () => enCarpeta(async (d) => { const f = join(d, 'a.log'); writeFileSync(f, L.repeat(3)); const r = await analiza(f); igual([r.peticiones, r.rutas], [3, [{ ruta: '/café', veces: 3, fallos: 0 }]]); })],
  ['Uno comprimido con gzip, también', () => enCarpeta(async (d) => { const f = join(d, 'a.log.gz'); writeFileSync(f, gzipSync(L.repeat(5000))); igual((await analiza(f)).peticiones, 5000); })],
  ['Se fía del contenido, no del nombre', () => enCarpeta(async (d) => { const f = join(d, 'viejo.log'); writeFileSync(f, gzipSync(L.repeat(3))); igual((await analiza(f)).peticiones, 3); })],
  ['Uno que no existe, o uno comprimido y roto, es un error', () => enCarpeta(async (d) => { igual((await lanza(() => analiza(join(d, 'nada'))))?.code, 'ENOENT'); const f = join(d, 'roto.gz'); writeFileSync(f, gzipSync(L.repeat(5000)).subarray(0, 60)); cierto(await lanza(() => analiza(f)), 'Un gzip cortado debe lanzar un error'); })],
  ['30 MB de registro, con solo 24 MB de memoria para tus objetos', () => enCarpeta((d) => { const f = join(d, 'grande.log'); igual(corre(['src/crear-registro.js', f, '480000']).codigo, 0); const r = corre(['--max-old-space-size=24', '--input-type=module', '-e', `import{analizar}from'./src/analizar.js';const r=await analizar(process.argv[1]);console.log(r.peticiones,r.ilegibles)`, f]); igual([r.codigo, r.sale], [0, '480000 0'], r.codigo ? 'Se quedó sin memoria. Código y salida' : 'Debe salir'); })],
];
