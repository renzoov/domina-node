// Una tabla de gastos. Los importes van en céntimos y las fechas, como texto: 2026-03-09.
import { DatabaseSync } from 'node:sqlite';

export const TIPOS = ['casa', 'comida', 'ocio', 'salud', 'transporte'];

export function abrirDatos(archivo = ':memory:') {
  const db = new DatabaseSync(archivo);
  db.exec(`CREATE TABLE IF NOT EXISTS gastos (
    id INTEGER PRIMARY KEY, fecha TEXT NOT NULL, tipo TEXT NOT NULL, concepto TEXT NOT NULL, importe INTEGER NOT NULL CHECK (importe > 0)
  );
  CREATE TABLE IF NOT EXISTS presupuestos (tipo TEXT PRIMARY KEY, importe INTEGER NOT NULL CHECK (importe > 0))`);
  return db;
}

/** Seis meses de gastos inventados, siempre los mismos. */
export function deEjemplo(db, hoy = new Date()) {
  const mete = db.prepare('INSERT INTO gastos (fecha, tipo, concepto, importe) VALUES (?, ?, ?, ?)');
  for (let m = 5; m >= 0; m--) {
    const mes = new Date(Date.UTC(hoy.getFullYear(), hoy.getMonth() - m, 1)).toISOString().slice(0, 7);
    for (const [dia, tipo, concepto, importe] of [['01', 'casa', 'Alquiler', 62000], ['04', 'comida', 'Mercado', 8450 + m * 700], ['09', 'transporte', 'Abono de metro', 3200], ['15', 'ocio', 'Cine', 1600 + m * 350], ['21', 'comida', 'Panadería', 1235]]) mete.run(`${mes}-${dia}`, tipo, concepto, importe);
  }
}
