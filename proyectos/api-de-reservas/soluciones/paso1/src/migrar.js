// Aplica, en orden, los archivos de migraciones/ que falten.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const CARPETA = path.join(import.meta.dirname, '../migraciones');

export async function migrar(db, carpeta = CARPETA) {
  const c = await db.connect();
  try {
    await c.query('SELECT pg_advisory_lock(7201)');          // si arrancan dos copias, una espera
    await c.query(`CREATE TABLE IF NOT EXISTS migraciones
      (nombre text PRIMARY KEY, cuando timestamptz DEFAULT now())`);
    const { rows } = await c.query('SELECT nombre FROM migraciones');
    const hechas = new Set(rows.map((f) => f.nombre));
    const archivos = (await readdir(carpeta)).filter((f) => f.endsWith('.sql')).sort();
    for (const nombre of archivos) {
      if (hechas.has(nombre)) continue;
      try {
        await c.query('BEGIN');
        await c.query(await readFile(path.join(carpeta, nombre), 'utf8'));
        await c.query('INSERT INTO migraciones (nombre) VALUES ($1)', [nombre]);
        await c.query('COMMIT');
      } catch (error) {
        await c.query('ROLLBACK');
        throw new Error(`${nombre}: ${error.message}`, { cause: error });
      }
    }
  } finally {
    await c.query('SELECT pg_advisory_unlock(7201)').catch(() => {});
    c.release();
  }
}
