// Las tablas de la tienda y seis productos. Los precios van en céntimos: 1250 son 12,50 €.
import { DatabaseSync } from 'node:sqlite';

const PRODUCTOS = [
  ['taza', 'Taza de barro', 1250, 8, 'Hecha a mano. Ninguna es igual a otra.'],
  ['libreta', 'Libreta de rayas', 690, 20, 'Ochenta hojas y tapa dura.'],
  ['lampara', 'Lámpara de mesa', 4900, 1, 'Luz cálida. Queda una.'],
  ['mochila', 'Mochila gris', 5900, 4, 'Cabe una computadora de 15 pulgadas.'],
  ['botella', 'Botella de acero', 1890, 12, 'Mantiene el frío un día entero.'],
  ['paraguas', 'Paraguas rojo', 2200, 0, 'Se ve desde lejos.'],
];

export function abrirDatos(archivo = ':memory:') {
  const db = new DatabaseSync(archivo);
  db.exec(`
    CREATE TABLE IF NOT EXISTS productos (slug TEXT PRIMARY KEY, nombre TEXT NOT NULL, precio INTEGER NOT NULL, hay INTEGER NOT NULL CHECK (hay >= 0), descripcion TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS carritos (id TEXT NOT NULL, producto TEXT NOT NULL REFERENCES productos, cantidad INTEGER NOT NULL CHECK (cantidad > 0), PRIMARY KEY (id, producto));
    CREATE TABLE IF NOT EXISTS pedidos (id TEXT PRIMARY KEY, nombre TEXT NOT NULL, correo TEXT NOT NULL, direccion TEXT NOT NULL, total INTEGER NOT NULL, creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS lineas (pedido TEXT NOT NULL REFERENCES pedidos, producto TEXT NOT NULL, nombre TEXT NOT NULL, precio INTEGER NOT NULL, cantidad INTEGER NOT NULL);`);
  const mete = db.prepare('INSERT OR IGNORE INTO productos VALUES (?, ?, ?, ?, ?)');
  for (const p of PRODUCTOS) mete.run(...p);
  return db;
}
