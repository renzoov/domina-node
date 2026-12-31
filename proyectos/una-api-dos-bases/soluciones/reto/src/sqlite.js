// El almacén de datos, en un solo archivo: SQLite. Va dentro de tu programa, así que nada espera.
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { NoExiste, SinExistencias } from './errores.js';

const TABLAS = `
  CREATE TABLE IF NOT EXISTS productos (
    id TEXT PRIMARY KEY, nombre TEXT NOT NULL, precio INTEGER NOT NULL CHECK (precio >= 0), hay INTEGER NOT NULL CHECK (hay >= 0)
  );
  CREATE TABLE IF NOT EXISTS pedidos (
    id TEXT PRIMARY KEY, cliente TEXT NOT NULL, cuando TEXT NOT NULL, total INTEGER NOT NULL, estado TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS lineas (
    pedido TEXT NOT NULL REFERENCES pedidos, orden INTEGER NOT NULL, producto TEXT NOT NULL, nombre TEXT NOT NULL,
    precio INTEGER NOT NULL, cantidad INTEGER NOT NULL, PRIMARY KEY (pedido, orden)
  );
  CREATE INDEX IF NOT EXISTS por_cliente ON pedidos (cliente, cuando DESC, id DESC);`;

export function abrirSqlite(ruta, { ahora = () => new Date() } = {}) {
  const db = new DatabaseSync(ruta);
  db.exec(TABLAS);
  const todas = (sql, ...v) => db.prepare(sql).all(...v).map((f) => ({ ...f }));
  const una = (sql, ...v) => db.prepare(sql).get(...v);
  const haz = (sql, ...v) => db.prepare(sql).run(...v).changes;

  // Sin ningún await dentro: nadie se cuela a mitad
  function transaccion(hacer) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const sale = hacer();
      db.exec('COMMIT');
      return sale;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  const conLineas = (p) => ({ ...p, lineas: todas('SELECT producto, nombre, precio, cantidad FROM lineas WHERE pedido = ? ORDER BY orden', p.id) });
  const mete = (p) => {
    haz('INSERT INTO pedidos VALUES (?, ?, ?, ?, ?)', p.id, p.cliente, p.cuando, p.total, p.estado);
    for (const [i, l] of p.lineas.entries()) haz('INSERT INTO lineas VALUES (?, ?, ?, ?, ?, ?)', p.id, i, l.producto, l.nombre, l.precio, l.cantidad);
  };
  // Las fechas se guardan como texto, siempre con la misma forma: así se comparan bien
  const iso = (t) => new Date(t).toISOString();

  return {
    async prepara() { db.exec(TABLAS); },
    async cierra() { db.close(); },
    productos: async () => todas('SELECT * FROM productos ORDER BY id'),
    async ponProducto({ id, nombre, precio, hay }) {
      haz(`INSERT INTO productos VALUES (?, ?, ?, ?)
        ON CONFLICT DO UPDATE SET nombre = excluded.nombre, precio = excluded.precio, hay = excluded.hay`, id, nombre, precio, hay);
    },

    pedir: async ({ cliente, lineas }) => transaccion(() => {
      const suyas = lineas.map(({ producto, cantidad }) => {
        const p = una('UPDATE productos SET hay = hay - ? WHERE id = ? AND hay >= ? RETURNING nombre, precio', cantidad, producto, cantidad);
        if (p) return { producto, nombre: p.nombre, precio: p.precio, cantidad };
        if (una('SELECT 1 FROM productos WHERE id = ?', producto)) throw new SinExistencias(producto);
        throw new NoExiste(`No existe el producto ${producto}`);
      });
      const total = suyas.reduce((n, l) => n + l.precio * l.cantidad, 0);
      const pedido = { id: randomUUID(), cliente, cuando: ahora().toISOString(), total, estado: 'hecho', lineas: suyas };
      mete(pedido);
      return pedido;
    }),
    async pedido(id) {
      const p = una('SELECT * FROM pedidos WHERE id = ?', id);
      return p ? conLineas(p) : null;
    },
    pedidosDe: async (cliente, { cuantos = 10, despues = null } = {}) => todas(`
      SELECT * FROM pedidos WHERE cliente = ?1
        AND (?2 IS NULL OR (cuando, id) < (SELECT cuando, id FROM pedidos WHERE id = ?2 AND cliente = ?1))
      ORDER BY cuando DESC, id DESC LIMIT ?3`, cliente, despues, cuantos).map(conLineas),
    async cancelar(id) {
      transaccion(() => {
        if (!haz("UPDATE pedidos SET estado = 'cancelado' WHERE id = ? AND estado = 'hecho'", id)) return;
        for (const l of todas('SELECT producto, cantidad FROM lineas WHERE pedido = ?', id)) {
          haz('UPDATE productos SET hay = hay + ? WHERE id = ?', l.cantidad, l.producto);
        }
      });
      const p = await this.pedido(id);
      if (!p) throw new NoExiste('Ese pedido no existe');
      return p;
    },
    ventas: async ({ desde, hasta }) => todas(`
      SELECT l.producto, sum(l.cantidad) AS unidades, sum(l.cantidad * l.precio) AS total
      FROM lineas l JOIN pedidos p ON p.id = l.pedido
      WHERE p.estado = 'hecho' AND p.cuando >= ? AND p.cuando < ?
      GROUP BY l.producto ORDER BY total DESC, l.producto`, iso(desde), iso(hasta)),

    /** Todos los pedidos, de cien en cien. */
    async *todos() {
      for (let ultimo = ''; ;) {
        const filas = todas('SELECT * FROM pedidos WHERE id > ? ORDER BY id LIMIT 100', ultimo);
        yield* filas.map(conLineas);
        if (filas.length < 100) return;
        ultimo = filas.at(-1).id;
      }
    },
    guarda: async (p) => transaccion(() => {
      if (!haz('UPDATE pedidos SET estado = ? WHERE id = ?', p.estado, p.id)) mete(p);
    }),
  };
}
