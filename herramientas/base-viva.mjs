// Deja encendido el PostgreSQL de pruebas (55432) con las tablas de notas mientras corre una orden: node herramientas/base-viva.mjs "npx prisma db init"
// Con una base .json enciende MongoDB (57017) en su lugar. Sirve para ver en la terminal lo que enseñan las lecciones. No la uses a la vez que `npm run salidas`: comparten la base.
import fs from 'node:fs'; import { spawnSync } from 'node:child_process'; import { arranca } from './bases.mjs';
const [orden, base, carpeta] = process.argv.slice(2), que = [base?.endsWith('.json') ? 'mongo' : 'postgres'], db = await arranca(que);
await db.prepara(que, base ? { [base.endsWith('.json') ? 'base.json' : 'base.sql']: fs.readFileSync(base, 'utf8') } : {});
const r = spawnSync(orden, { shell: 'bash', stdio: 'inherit', cwd: carpeta || process.cwd(), env: { ...process.env, ...db.env, NO_COLOR: '1' } });
await db.para(); process.exitCode = r.status ?? 1;
