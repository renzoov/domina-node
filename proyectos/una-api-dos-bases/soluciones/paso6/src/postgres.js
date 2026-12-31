// El almacén de datos, con PostgreSQL: cada cosa en su tabla.
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { NoExiste, SinExistencias } from './errores.js';

const TABLAS = `
  CREATE TABLE IF NOT EXISTS productos (
    id text PRIMARY KEY, nombre text NOT NULL, precio int NOT NULL CHECK (precio >= 0), hay int NOT NULL CHECK (hay >= 0)
  );
  CREATE TABLE IF NOT EXISTS pedidos (
    id text PRIMARY KEY, cliente text NOT NULL, cuando timestamptz NOT NULL, total int NOT NULL, estado text NOT NULL
  );
  CREATE TABLE IF NOT EXISTS lineas (
    pedido text NOT NULL REFERENCES pedidos, orden int NOT NULL, producto text NOT NULL, nombre text NOT NULL,
    precio int NOT NULL, cantidad int NOT NULL, PRIMARY KEY (pedido, orden)
  );
  CREATE INDEX IF NOT EXISTS por_cliente ON pedidos (cliente, cuando DESC, id DESC);`;

// Un pedido con sus líneas dentro, en una sola consulta
const LINEA = `json_build_object('producto', l.producto, 'nombre', l.nombre,
  'precio', l.precio, 'cantidad', l.cantidad)`;
const PEDIDO = `SELECT p.*, (SELECT json_agg(${LINEA} ORDER BY l.orden)
  FROM lineas l WHERE l.pedido = p.id) AS lineas FROM pedidos p`;
const aPedido = ({ id, cliente, cuando, total, estado, lineas }) => ({ id, cliente, cuando: cuando.toISOString(), total, estado, lineas });

export function abrirPostgres(url, { ahora = () => new Date() } = {}) {
  const pool = new pg.Pool({ connectionString: url });

  async function transaccion(hacer) {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      const sale = await hacer(c);
      await c.query('COMMIT');
      return sale;
    } catch (error) {
      await c.query('ROLLBACK');
      throw error;
    } finally {
      c.release();
    }
  }
  const mete = async (c, p) => {
    await c.query('INSERT INTO pedidos (id, cliente, cuando, total, estado) VALUES ($1, $2, $3, $4, $5)', [p.id, p.cliente, p.cuando, p.total, p.estado]);
    for (const [i, l] of p.lineas.entries()) await c.query('INSERT INTO lineas VALUES ($1, $2, $3, $4, $5, $6)', [p.id, i, l.producto, l.nombre, l.precio, l.cantidad]);
  };

  return {
    prepara: () => pool.query(TABLAS),
    cierra: () => pool.end(),
    productos: async () => (await pool.query('SELECT id, nombre, precio, hay FROM productos ORDER BY id')).rows,
    ponProducto: ({ id, nombre, precio, hay }) => pool.query(`INSERT INTO productos VALUES ($1, $2, $3, $4)
      ON CONFLICT (id) DO UPDATE SET nombre = $2, precio = $3, hay = $4`, [id, nombre, precio, hay]),

    pedir: ({ cliente, lineas }) => transaccion(async (c) => {
      const suyas = new Map();
      // Siempre en el mismo orden: así dos pedidos no se bloquean el uno al otro
      for (const l of [...lineas].sort((a, b) => (a.producto < b.producto ? -1 : 1))) {
        const { rows: [p] } = await c.query(`UPDATE productos SET hay = hay - $2
          WHERE id = $1 AND hay >= $2 RETURNING nombre, precio`, [l.producto, l.cantidad]);
        if (!p) {
          const esta = await c.query('SELECT 1 FROM productos WHERE id = $1', [l.producto]);
          if (esta.rowCount) throw new SinExistencias(l.producto);
          throw new NoExiste(`No existe el producto ${l.producto}`);
        }
        suyas.set(l, { producto: l.producto, nombre: p.nombre, precio: p.precio, cantidad: l.cantidad });
      }
      const buenas = lineas.map((l) => suyas.get(l));
      const total = buenas.reduce((n, l) => n + l.precio * l.cantidad, 0);
      const pedido = {
        id: randomUUID(), cliente, cuando: ahora().toISOString(), total, estado: 'hecho', lineas: buenas,
      };
      await mete(c, pedido);
      return pedido;
    }),
    async pedido(id) {
      const { rows: [p] } = await pool.query(`${PEDIDO} WHERE p.id = $1`, [id]);
      return p ? aPedido(p) : null;
    },

    async pedidosDe(cliente, { cuantos = 10, despues = null } = {}) {
      const { rows } = await pool.query(`${PEDIDO} WHERE p.cliente = $1
        AND ($2::text IS NULL OR (p.cuando, p.id) < (
          SELECT cuando, id FROM pedidos WHERE id = $2 AND cliente = $1))
        ORDER BY p.cuando DESC, p.id DESC LIMIT $3`, [cliente, despues, cuantos]);
      return rows.map(aPedido);
    },
    async cancelar(id) {
      await transaccion(async (c) => {
        const { rowCount } = await c.query(`UPDATE pedidos SET estado = 'cancelado'
          WHERE id = $1 AND estado = 'hecho'`, [id]);
        if (!rowCount) return;                               // ya estaba cancelado, o no existe
        const { rows } = await c.query(`SELECT producto, cantidad FROM lineas
          WHERE pedido = $1 ORDER BY producto`, [id]);
        const repone = 'UPDATE productos SET hay = hay + $2 WHERE id = $1';
        for (const l of rows) await c.query(repone, [l.producto, l.cantidad]);
      });
      const p = await this.pedido(id);
      if (!p) throw new NoExiste('Ese pedido no existe');
      return p;
    },

    async ventas({ desde, hasta }) {
      return (await pool.query(`
        SELECT l.producto, sum(l.cantidad)::int AS unidades, sum(l.cantidad * l.precio)::int AS total
        FROM lineas l JOIN pedidos p ON p.id = l.pedido
        WHERE p.estado = 'hecho' AND p.cuando >= $1 AND p.cuando < $2
        GROUP BY l.producto ORDER BY total DESC, l.producto`, [desde, hasta])).rows;
    },

    /** Todos los pedidos, de cien en cien: nunca están todos en memoria. */
    async *todos() {
      for (let ultimo = ''; ;) {
        const { rows } = await pool.query(`${PEDIDO} WHERE p.id > $1 ORDER BY p.id LIMIT 100`, [ultimo]);
        yield* rows.map(aPedido);
        if (rows.length < 100) return;
        ultimo = rows.at(-1).id;
      }
    },
    /** Guarda un pedido tal cual viene. Si ya está, lo pone al día. */
    guarda: (p) => transaccion(async (c) => {
      const { rowCount } = await c.query('UPDATE pedidos SET estado = $2 WHERE id = $1', [p.id, p.estado]);
      if (!rowCount) await mete(c, p);
    }),
  };
}
