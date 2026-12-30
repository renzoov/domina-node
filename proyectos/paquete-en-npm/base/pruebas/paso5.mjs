// Ejecuta TUS pruebas contra versiones de mentira del paquete: una buena y cinco con un defecto cada una.
import { spawnSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cierto, enCarpeta } from './ayuda.mjs';
const prueba = (codigo) => enCarpeta((d) => { for (const f of ['package.json', 'src', 'test']) cpSync(f, join(d, f), { recursive: true }); if (codigo) writeFileSync(join(d, 'src/index.js'), codigo); const env = { ...process.env }; delete env.NODE_TEST_CONTEXT; const r = spawnSync(process.execPath, ['--test', '--test-isolation=none'], { cwd: d, env, encoding: 'utf8', timeout: 20_000 }); return { pasan: r.status === 0, cuantas: Number(/(?:#|ℹ) tests (\d+)/.exec(r.stdout)?.[1] ?? 0), texto: r.stdout }; });
const buena = readFileSync(new URL('./defectos/buena.txt', import.meta.url), 'utf8');
const caza = (de, a) => async () => { cierto(buena.includes(de), 'La comprobación está mal'); cierto(!(await prueba(buena.replace(de, () => a))).pasan, 'Tus pruebas dan por bueno un paquete con este defecto'); };
export default [
  ['Tus pruebas pasan con tu paquete', async () => { const r = await prueba(); cierto(r.pasan && r.cuantas > 0, `«npm test» falla:\n${r.texto.split('\n').filter((l) => /not ok|✖|Error/.test(l)).slice(0, 5).join('\n')}`); }],
  ['Y también con otro que hace lo mismo de otra manera', async () => cierto((await prueba(buena)).pasan, 'Alguna prueba mira más de lo que promete el README')],
  ['Cazan uno que confunde `5m` con `5ms`', caza('ms: 1,', 'ms: 60_000,')],
  ['Cazan uno que no lee los decimales', caza('Number(n)', 'parseInt(n, 10)')],
  ['Cazan uno que acepta `1h y pico`', caza('forma.fullmatch(', 'forma.search(')],
  ['Cazan uno que devuelve un texto vacío con 0', caza(": '0ms')", ": '')")],
  ['Cazan uno que acepta duraciones negativas', caza('ms < 0 || ', '')],
];
