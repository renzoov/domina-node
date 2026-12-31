import { randomBytes } from 'node:crypto';
import { ver } from './carrito.js';

export class SinExistencias extends Error {
  constructor(producto) { super(`Ya no quedan suficientes: ${producto}`); }
}

/** Convierte el carrito en un pedido: todo, o nada. */
export function pedir(db, carrito, { nombre, correo, direccion }) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const { lineas, total } = ver(db, carrito);
    if (!lineas.length) { db.exec('ROLLBACK'); return null; }
    const id = randomBytes(16).toString('hex');
    db.prepare(`INSERT INTO pedidos (id, nombre, correo, direccion, total)
      VALUES (?, ?, ?, ?, ?)`).run(id, nombre, correo, direccion, total);
    for (const l of lineas) {
      const r = db.prepare('UPDATE productos SET hay = hay - ? WHERE slug = ? AND hay >= ?')
        .run(l.cantidad, l.slug, l.cantidad);
      if (!r.changes) throw new SinExistencias(l.nombre);
      db.prepare('INSERT INTO lineas VALUES (?, ?, ?, ?, ?)')
        .run(id, l.slug, l.nombre, l.precio, l.cantidad);
    }
    db.prepare('DELETE FROM carritos WHERE id = ?').run(carrito);
    db.exec('COMMIT');
    return id;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

/** Un pedido con sus líneas, tal como se hizo. */
export function verPedido(db, id) {
  const pedido = db.prepare('SELECT * FROM pedidos WHERE id = ?').get(id);
  if (!pedido) return undefined;
  return { ...pedido, lineas: db.prepare('SELECT * FROM lineas WHERE pedido = ?').all(id) };
}
