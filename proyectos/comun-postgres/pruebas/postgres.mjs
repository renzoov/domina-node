// Un PostgreSQL de verdad, dentro de la carpeta del proyecto. No usa el puerto 5432: si ya tienes uno, no se tocan.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { abre } from './ayuda.mjs';
const libre = async () => { const s = net.createServer(), p = await abre(s); await new Promise((listo) => s.close(listo)); return p; };
// En Windows, matar el programa deja procesos sueltos: se le pide que cierre
const despide = (s, dir) => new Promise((listo) => { const suyo = s.process; s.process = undefined; spawn(join(dirname(suyo.spawnfile), 'pg_ctl.exe'), ['-D', dir, '-m', 'fast', '-w', 'stop'], { stdio: 'ignore' }).on('exit', listo).on('error', listo); });
// En Mac y Linux le faltan enlaces entre sus archivos. Los crea su instalador, pero npm puede no haberle dejado: se crean aquí
export function enlaza(paquete) {
  const lista = join(paquete, 'native', 'pg-symlinks.json'); if (!existsSync(lista)) return;
  for (const { source, target } of JSON.parse(readFileSync(lista, 'utf8'))) { const de = resolve(paquete, source), a = resolve(paquete, target); if (!existsSync(a)) try { symlinkSync(relative(dirname(a), de), a); } catch { /* ya estaba */ } }
}
export async function enciende({ carpeta, rapido = false }) {
  const { default: Postgres } = await import('embedded-postgres'), port = await libre(), dir = resolve(carpeta); let dice = '';
  if (process.platform !== 'win32') enlaza(resolve(dirname(fileURLToPath(import.meta.resolve(`@embedded-postgres/${process.platform}-${process.arch}`))), '..'));
  const s = new Postgres({ databaseDir: dir, user: 'postgres', password: 'secreto', port, persistent: true, onLog: (x) => { dice = (dice + x).slice(-1500); }, onError: () => {}, initdbFlags: ['--encoding=UTF8', '--locale=C'], postgresFlags: ['-c', 'timezone=UTC', ...(rapido ? ['-c', 'fsync=off'] : [])] });
  try { if (!existsSync(join(dir, 'PG_VERSION'))) await s.initialise(); await s.start(); } catch (e) { throw new Error(`PostgreSQL no arranca: ${e?.message ?? ''}\n${dice}`); }
  return { url: `postgres://postgres:secreto@127.0.0.1:${port}/postgres`, apaga: () => (process.platform === 'win32' ? despide(s, dir) : s.stop()) };
}
let servidor;
const nuevo = (que) => `${que}_${randomBytes(6).toString('hex')}`;
const elServidor = () => (servidor ??= process.env.DOMINA_PG ? Promise.resolve({ url: process.env.DOMINA_PG }) : (async () => {
  const carpeta = mkdtempSync(join(tmpdir(), 'domina-pg-')), s = await enciende({ carpeta, rapido: true });
  (globalThis.alTerminar ??= []).push(async () => { await s.apaga(); rmSync(carpeta, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); });
  return s;
})());
// Preparar las tablas puede ser lento: se hace una vez, y las demás bases son copias
const moldes = new Map();
const molde = (url, prepara) => { if (!moldes.has(prepara)) moldes.set(prepara, (async () => { const nombre = nuevo('molde'), jefe = new pg.Client(url); await jefe.connect(); await jefe.query(`create database ${nombre}`); await jefe.end(); await prepara(url.replace(/\/postgres$/, `/${nombre}`)); return nombre; })()); return moldes.get(prepara); };
/** Una base solo para una comprobación. Se borra al terminar. Está vacía, o como la deje `prepara(url)`. */
export async function conBase(usa, prepara) {
  const { url } = await elServidor(), nombre = nuevo('prueba'), jefe = new pg.Client(url); await jefe.connect();
  await jefe.query(`create database ${nombre}${prepara ? ` template ${await molde(url, prepara)}` : ''}`); const suya = url.replace(/\/postgres$/, `/${nombre}`);
  const pool = new pg.Pool({ connectionString: suya, max: 20 }); pool.on('error', () => {});
  try { return await usa({ url: suya, pool, sql: async (texto, valores) => (await pool.query(texto, valores)).rows }); } finally { await pool.end().catch(() => {}); for (let i = 0; i < 30 && (await jefe.query('select 1 from pg_stat_activity where datname = $1', [nombre])).rowCount; i++) await new Promise((r) => setTimeout(r, 10)); await jefe.query(`drop database if exists ${nombre} with (force)`); await jefe.end(); }
}
/** Cuenta las consultas que hace `f` con el paquete pg, y guarda su texto. */
export async function consultas(f) {
  const suya = pg.Client.prototype.query, hechas = []; pg.Client.prototype.query = function (q, ...a) { const t = typeof q === 'string' ? q : q?.text; if (t && !/pg_type|pg_range|server_version/i.test(t) && !/^\s*(begin|commit|rollback|start|set|savepoint|release|select 1\b|show)/i.test(t)) hechas.push(t); return suya.call(this, q, ...a); };
  try { return { sale: await f(), hechas }; } finally { pg.Client.prototype.query = suya; }
}
