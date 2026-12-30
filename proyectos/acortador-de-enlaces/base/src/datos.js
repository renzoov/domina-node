import { DatabaseSync } from 'node:sqlite';

export function abrirDatos(archivo = ':memory:') {
  const db = new DatabaseSync(archivo);
  db.exec(`
    CREATE TABLE IF NOT EXISTS enlaces (codigo TEXT PRIMARY KEY, url TEXT NOT NULL, caduca INTEGER);
    CREATE TABLE IF NOT EXISTS visitas (codigo TEXT NOT NULL, dia TEXT NOT NULL, cuantas INTEGER NOT NULL, PRIMARY KEY (codigo, dia));`);
  return db;
}
