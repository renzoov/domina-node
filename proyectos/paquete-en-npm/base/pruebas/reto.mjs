import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cierto, enCarpeta, igual, lanza, trae } from './ayuda.mjs';
import { empaqueta, ficha, instala } from './paquete.mjs';
const en = { largo: true, idioma: 'en' };
export default [
  ['En inglés, con su singular y su plural', async () => { const f = await trae('src/index.js', 'aTexto'); igual([5_400_000, 86_401_000, 1, 0, 172_800_002].map((ms) => f(ms, en)), ['1 hour 30 minutes', '1 day 1 second', '1 millisecond', '0 milliseconds', '2 days 2 milliseconds']); }],
  ['Sin `idioma`, nada cambia', async () => { const f = await trae('src/index.js', 'aTexto'); igual([f(5_400_000, { largo: true }), f(5_400_000, { largo: true, idioma: 'es' }), f(5_400_000, { idioma: 'en' }), f(5_400_000)], ['1 hora 30 minutos', '1 hora 30 minutos', '1h 30m', '1h 30m']); }],
  ['Un idioma que no conoces: `RangeError`, y lo nombra', async () => { const f = await trae('src/index.js', 'aTexto'); for (const o of [{ largo: true, idioma: 'kl' }, { idioma: 'kl' }, { largo: true, idioma: 'toString' }]) { const e = await lanza(() => f(1, o)); cierto(e instanceof RangeError && e.message.includes(o.idioma), `Con ${JSON.stringify(o)} ${e ? `lanza ${e.name}: ${e.message}` : 'no lanza nada'}`); } }],
  ['Los tipos aceptan solo los dos', () => { const t = existsSync('src/index.d.ts') ? readFileSync('src/index.d.ts', 'utf8') : ''; cierto(/idioma\?\s*:\s*(?:'es'\s*\|\s*'en'|'en'\s*\|\s*'es'|"es"\s*\|\s*"en"|"en"\s*\|\s*"es")/.test(t), 'En index.d.ts falta idioma?, con los dos valores que valen'); }],
  ['Versión 1.2.0, contada en `CHANGELOG.md`', () => { igual(ficha().version, '1.2.0', 'version debe ser'); igual([...readFileSync('CHANGELOG.md', 'utf8').matchAll(/^## (\d+\.\d+\.\d+)/gm)].map((m) => m[1]), ['1.2.0', '1.1.0', '1.0.0'], 'Los títulos «## versión» deben ser'); }],
  ['Funciona ya instalado en otro proyecto', () => enCarpeta((d) => { const a = empaqueta(d), r = instala(join(d), a, "import { aTexto } from 'PAQUETE'; console.log(aTexto(60_000, { largo: true, idioma: 'en' }));"); igual([r.codigo, r.sale], [0, '1 minute'], `${r.error.slice(0, 200)} Código y salida`); })],
];
