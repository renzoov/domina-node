import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cierto, corre, enCarpeta, igual } from './ayuda.mjs';
const TEXTO = ['GET / 200 10ms', 'GET /pagar 500 300ms', 'GET / 200 20ms'].map((l) => `2026-07-01T00:00:00.000Z 10.0.0.1 ${l}\n`).join('');
export default [
  ['Enseña el resumen en una tabla que se entiende', () => enCarpeta((d) => { const f = join(d, 'a.log'); writeFileSync(f, TEXTO); const r = corre(['src/cli.js', f]); igual(r.codigo, 0, 'Código de salida'); for (const x of [/3\s+peticiones/, /5xx/, /\/pagar/, /p95/]) cierto(x.test(r.sale), `No encuentro ${x} en:\n${r.sale}`); })],
  ['Con `--json`, solo el JSON: para otro programa', () => enCarpeta((d) => { const f = join(d, 'a.log'); writeFileSync(f, TEXTO); const r = corre(['src/cli.js', f, '--json']); igual(JSON.parse(r.sale).tiempos, { p50: 20, p95: 300, p99: 300 }); })],
  ['Sin archivo, lee lo que le llega por la entrada: `cat a.log | …`', () => { const r = spawnSync(process.execPath, ['src/cli.js', '--json'], { input: TEXTO, encoding: 'utf8', timeout: 20_000 }); igual(JSON.parse(r.stdout || '{}').peticiones, 3); }],
  ['Un archivo que no existe: el error, por stderr y con código 1', () => { const r = corre(['src/cli.js', 'no-existe.log']); igual([r.codigo, r.sale], [1, '']); cierto(/no-existe\.log/.test(r.error) && !/\n\s+at /.test(r.error), 'Debe nombrar el archivo, sin la pila'); }],
];
