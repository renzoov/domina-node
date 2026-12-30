// Las bases de datos reales con que se comparan las lecciones de la línea 3: PostgreSQL 19 y MongoDB 8, en puertos propios y con sus datos en la carpeta temporal.
// Nunca usan 5432 ni 27017: ahí puede haber una base del equipo. Redis no tiene versión para Windows: se usa la imitación del simulador.
import { execFile, spawn } from 'node:child_process'; import { promisify } from 'node:util'; import fs from 'node:fs'; import net from 'node:net'; import os from 'node:os'; import path from 'node:path';
import { DIRECCIONES } from '../src/util/paquetes.mjs';
const corre = promisify(execFile), D = path.join(os.tmpdir(), 'domina-node'), PUERTOS = { postgres: [5432, 55432], mongo: [27017, 57017], redis: [6379, 56379] };
/** Cambia los puertos de siempre por los de estas bases, y al revés */
export const aReal = (t) => Object.values(PUERTOS).reduce((x, [a, b]) => x.replaceAll(`:${a}`, `:${b}`).replace(new RegExp(`(port: )${a}\\b`, 'g'), `$1${b}`), t), deReal = (t) => Object.values(PUERTOS).reduce((x, [a, b]) => x.replaceAll(String(b), String(a)), t);
// Varios programas a la vez: cada vía tiene su propia base, «notas», «notas__1», «notas__2»…
const enVia = (t, v) => (v ? t.replace(/(:(?:55432|57017)\/notas)\b/g, `$1__${v}`) : t), sinVia = (t) => t.replace(/notas__\d/g, 'notas');
export { enVia, sinVia };
const PG = path.resolve('node_modules/@embedded-postgres/windows-x64/native/bin'), URL_PG = aReal(DIRECCIONES.postgres[1]);
export async function arranca(que) {
  fs.mkdirSync(D, { recursive: true }); const paran = [], prepara = {};
  const postgres = async () => {
    const datos = path.join(D, 'pg19'), clave = path.join(D, 'clave.txt'); fs.writeFileSync(clave, 'secreto');
    if (!fs.existsSync(path.join(datos, 'PG_VERSION'))) await corre(path.join(PG, 'initdb.exe'), ['-D', datos, '-U', 'postgres', '-A', 'password', `--pwfile=${clave}`, '-E', 'UTF8', '--locale=C', '--lc-messages=C']);
    // Windows limpia la carpeta temporal y se lleva las subcarpetas vacías, sin las que PostgreSQL no arranca
    for (const v of ['pg_notify', 'pg_tblspc', 'pg_replslot', 'pg_twophase', 'pg_commit_ts', 'pg_dynshmem', 'pg_serial', 'pg_snapshots', 'pg_stat', 'pg_stat_tmp', 'pg_logical/snapshots', 'pg_logical/mappings', 'pg_wal/archive_status', 'pg_wal/summaries']) fs.mkdirSync(path.join(datos, v), { recursive: true });
    const pc = path.join(PG, 'pg_ctl.exe'), arranque = spawn(pc, ['-D', datos, '-w', '-l', path.join(D, 'pg.log'), '-o', '-p 55432 -c timezone=UTC -c log_timezone=UTC -c fsync=off -c listen_addresses=localhost', 'start'], { stdio: 'ignore' }); await new Promise((r) => arranque.on('exit', r));
    paran.push(() => corre(pc, ['-D', datos, '-m', 'immediate', '-w', 'stop'])); const { default: pg } = await import('pg'), jefe = new pg.Pool({ connectionString: URL_PG.replace('/notas', '/postgres'), max: 3 }); jefe.on('error', () => {}); paran.unshift(() => jefe.end());
    prepara.postgres = async (a, v) => { const n = v ? `notas__${v}` : 'notas'; await jefe.query(`drop database if exists ${n} with (force)`); await jefe.query(`create database ${n}`); if (a['base.sql']) { const c = new pg.Client(enVia(URL_PG, v)); await c.connect(); try { await c.query(a['base.sql']); } finally { await c.end(); } } };
  };
  const mongo = async () => {
    const { MongoBinary } = await import('mongodb-memory-server-core'), bin = await MongoBinary.getPath({ version: '8.0.17', downloadDir: path.join(D, 'mongo-bin') }), datos = path.join(D, 'mongo8'); fs.mkdirSync(datos, { recursive: true });
    const h = spawn(bin, ['--dbpath', datos, '--port', '57017', '--replSet', 'rs0', '--bind_ip', 'localhost', '--ipv6', '--quiet'], { stdio: 'ignore' }), { MongoClient, BSON } = await import('mongodb'), c = new MongoClient('mongodb://localhost:57017/?directConnection=true'), ad = c.db('admin');
    try { await ad.command({ replSetInitiate: { _id: 'rs0', members: [{ _id: 0, host: 'localhost:57017' }] } }); } catch (e) { if (e.codeName !== 'AlreadyInitialized') throw e; }
    while (!(await ad.command({ hello: 1 })).isWritablePrimary) await new Promise((r) => setTimeout(r, 200));
    paran.push(async () => { await c.close(); const fin = new Promise((r) => h.on('exit', r)); h.kill(); await fin; }); void BSON;
    prepara.mongo = async (a, v) => { const n0 = v ? `notas__${v}` : 'notas'; await c.db(n0).dropDatabase(); for (const [n, ds] of Object.entries(JSON.parse(a['base.json'] ?? '{}', (_, v) => (v && typeof v === 'object' && v.$date ? new Date(v.$date) : v)))) if (ds.length) await c.db(n0).collection(n).insertMany(ds); };
  };
  const redis = async () => { const { creaRedis } = await import('../motor/redis.js'); let r = creaRedis(); const s = net.createServer((x) => r.atiende(x)); await new Promise((si) => s.listen(56379, si)); paran.push(() => s.close()); prepara.redis = async () => { r = creaRedis(); }; };
  await Promise.all(que.map((q) => ({ postgres, mongo, redis })[q]()));
  return { env: Object.fromEntries(que.map((q) => [DIRECCIONES[q][0], aReal(DIRECCIONES[q][1])])), prepara: async (bs, a, v = 0) => { for (const b of bs) await prepara[b](a, v); }, para: async () => { for (const f of paran) await f(); } };
}
