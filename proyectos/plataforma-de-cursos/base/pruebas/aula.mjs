import { execFile } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { promisify } from 'node:util';
import { cierto } from './ayuda.mjs';
import { conBase } from './postgres.mjs';
const corre = promisify(execFile);
export const prisma = (...a) => corre(process.execPath, ['herramienta/prisma.js', ...a], { env: { ...process.env, NO_COLOR: '1' }, maxBuffer: 1e7 }).catch((e) => { throw new Error(`prisma ${a[0]} ${a[1]} falla:\n${`${e.stdout}${e.stderr}`.trim().slice(0, 700)}`); });
const cuando = (d) => JSON.parse(readFileSync(`migrations/app/${d}/migration.json`, 'utf8')).createdAt;
/** Los nombres de tus migraciones, de la más vieja a la más nueva */
export const migraciones = () => (existsSync('migrations/app') ? readdirSync('migrations/app').sort((a, b) => (cuando(a) < cuando(b) ? -1 : 1)) : []);
export const migra = async (url, ...a) => { await prisma('db', 'migrate', '--db', url, '--no-advance-ref', ...a); };
const todas = (url) => migra(url);
// Aplicar las migraciones es lo más lento: se hace aquí, sin reloj. Si falla, lo dirá cada comprobación
await conBase(() => {}, todas).catch(() => {});
/** Una base con tus migraciones aplicadas, dos personas, y tus funciones */
export const aula = (usa) => conBase(async ({ url, sql }) => {
  const c = await import('../src/cursos.js').catch((e) => { throw new Error(`src/cursos.js: ${e.message}`); }), { abrir } = await import('../src/prisma/db.js'), db = abrir(url);
  const de = new Proxy(c, { get: (o, n) => { cierto(typeof o[n] === 'function', `Falta escribir y exportar ${String(n)}() en src/cursos.js`); return (...a) => o[n](db, ...a); } });
  try { await sql("INSERT INTO personas (nombre) VALUES ('Ana'), ('Luis'), ('Eva')"); return await usa(de, { sql, db, clases: c }); } finally { await db.close(); }
}, todas);
export const L = (...t) => t.map((titulo) => ({ titulo, texto: `Texto de ${titulo}`, contenido: `Texto de ${titulo}` }));
export const nombres = (c) => c?.lecciones?.map((l) => l.titulo);
