import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cierto, corre, enCarpeta, igual, trae } from './ayuda.mjs';
const L = [['09:59:59.999', '/antes', 200, 1], ['10:00:00.000', '/a', 200, 10], ['10:04:30.500', '/a', 500, 20], ['10:05:00.000', '/b', 404, 30], ['11:00:00.000', '/tarde', 200, 99]].map(([h, r, e, ms]) => `2026-07-01T${h}Z 10.0.0.1 GET ${r} ${e} ${ms}ms`);
const resume = async (o) => (await trae('src/registro.js', 'resumir'))([...L, 'esto no se entiende'], o), conArchivo = (usa) => enCarpeta((d) => { const f = join(d, 'a.log'); writeFileSync(f, `${L.join('\n')}\n`); return usa(f); });
export default [
  ['`desde` entra y `hasta` no', async () => { const r = await resume({ desde: '2026-07-01T10:00Z', hasta: '2026-07-01T10:05Z' }); igual([r.peticiones, r.rutas.map((x) => x.ruta)], [2, ['/a']]); }],
  ['Lo de fuera no cuenta ni en estados ni en tiempos', async () => { const r = await resume({ desde: '2026-07-01T10:00Z', hasta: '2026-07-01T10:05Z' }); igual([r.estados, r.tiempos, r.ilegibles], [{ '2xx': 1, '3xx': 0, '4xx': 0, '5xx': 1 }, { p50: 10, p95: 20, p99: 20 }, 1]); }],
  ['Se puede dar uno solo, o ninguno', async () => igual([(await resume({ desde: '2026-07-01T10:05:00.000Z' })).peticiones, (await resume({ hasta: '2026-07-01T10:00:00Z' })).peticiones, (await resume()).peticiones], [2, 1, 5])],
  ['`analizar` los pasa', () => conArchivo(async (f) => igual((await (await trae('src/analizar.js', 'analizar'))(f, { desde: '2026-07-01T10:05Z' })).peticiones, 2))],
  ['La orden `--desde … --hasta …`, con archivo y con la entrada', () => conArchivo((f) => { const o = ['--desde', '2026-07-01T10:00Z', '--hasta', '2026-07-01T10:05Z', '--json']; const r = corre(['src/cli.js', f, ...o]); igual(JSON.parse(r.sale || '{}').peticiones, 2); const e = spawnSync(process.execPath, ['src/cli.js', ...o], { input: L.join('\n'), encoding: 'utf8', timeout: 20_000 }); igual(JSON.parse(e.stdout || '{}').peticiones, 2, 'Por la entrada'); })],
  ['Una fecha que no se entiende: código 2', () => conArchivo((f) => { for (const o of ['--desde', '--hasta']) { const r = corre(['src/cli.js', f, o, 'ayer']); igual([r.codigo, r.sale], [2, ''], `Con ${o} ayer, código y salida`); cierto(/ayer/.test(r.error) && !/\n\s+at /.test(r.error), 'Debe nombrar la fecha, sin la pila'); } })],
];
