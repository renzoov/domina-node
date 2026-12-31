// El carrito vive en la base de datos. El navegador solo guarda su número, en una cookie.
import { randomBytes } from 'node:crypto';

export const COOKIE = 'carrito';
const MES = 30 * 24 * 3600_000;

/** Deja en req.carrito el número que trae la cookie, si parece uno de los nuestros. */
export function leeCarrito(req, res, next) {
  const trae = /(?:^|;\s*)carrito=([a-f0-9]{32})(?:;|$)/.exec(req.headers.cookie ?? '');
  req.carrito = trae?.[1];
  next();
}

/** El carrito de esta persona. Si no tenía, lo estrena. */
export function daCarrito(req, res) {
  req.carrito ??= randomBytes(16).toString('hex');
  res.cookie(COOKIE, req.carrito, { httpOnly: true, sameSite: 'lax', maxAge: MES });
  return req.carrito;
}

/** Lo que hay, con el precio de ahora. */
export function ver(db, id) {
  const lineas = db.prepare(`
    SELECT p.slug, p.nombre, p.precio, p.hay, c.cantidad, p.precio * c.cantidad AS importe
    FROM carritos c JOIN productos p ON p.slug = c.producto WHERE c.id = ? ORDER BY c.rowid`).all(id ?? '');
  const suma = (campo) => lineas.reduce((s, l) => s + l[campo], 0);
  return { lineas, total: suma('importe'), cuantos: suma('cantidad') };
}

/** Deja la cantidad exacta. Con 0, lo quita. Nunca más de las que hay: devuelve las que quedan puestas. */
export function poner(db, id, slug, cantidad) {
  const { hay } = db.prepare('SELECT hay FROM productos WHERE slug = ?').get(slug);
  const queda = Math.min(cantidad, hay);
  if (queda < 1) {
    db.prepare('DELETE FROM carritos WHERE id = ? AND producto = ?').run(id, slug);
  } else {
    db.prepare(`INSERT INTO carritos VALUES (?, ?, ?)
      ON CONFLICT DO UPDATE SET cantidad = excluded.cantidad`).run(id, slug, queda);
  }
  return queda;
}

export function anadir(db, id, slug, cantidad) {
  const linea = db.prepare('SELECT cantidad FROM carritos WHERE id = ? AND producto = ?').get(id, slug);
  return poner(db, id, slug, (linea?.cantidad ?? 0) + cantidad);
}
