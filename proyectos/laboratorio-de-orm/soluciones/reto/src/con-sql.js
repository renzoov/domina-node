// El contrato que cumplen las cinco: abrir(url, mirar) → { pedidos, crear, cerrar }. mirar(sql) recibe cada consulta que sale.
import pg from 'pg';
import { unPedido } from './forma.js';

export function abrir(url, mirar = () => {}) {
  const pool = new pg.Pool({ connectionString: url });
  const pide = (con, texto, valores) => { mirar(texto); return con.query(texto, valores); };
  return {
    pedido(id) { return unPedido(this, id); },
    async pedidos({ clienteId, id, cuantos = 20 } = {}) {
      const { rows } = await pide(pool, `
        SELECT p.id, c.nombre AS cliente, p.creado, l.total, l.lineas
        FROM pedidos p JOIN clientes c ON c.id = p.cliente_id
        CROSS JOIN LATERAL (
          SELECT coalesce(sum(l.cantidad * l.precio), 0)::int AS total,
                 coalesce(json_agg(json_build_object('producto', x.nombre, 'cantidad', l.cantidad)
                   ORDER BY x.nombre), '[]') AS lineas
          FROM lineas l JOIN productos x ON x.id = l.producto_id WHERE l.pedido_id = p.id) l
        WHERE ($1::int IS NULL OR p.cliente_id = $1) AND ($3::int IS NULL OR p.id = $3)
        ORDER BY p.id DESC LIMIT $2`, [clienteId ?? null, cuantos, id ?? null]);
      return rows.map((p) => ({ ...p, creado: p.creado.toISOString() }));
    },
    async crear({ clienteId, lineas }) {
      const c = await pool.connect();
      try {
        await c.query('BEGIN');
        const { rows: [{ id }] } = await pide(c, 'INSERT INTO pedidos (cliente_id) VALUES ($1) RETURNING id', [clienteId]);
        const { rowCount } = await pide(c, `INSERT INTO lineas (pedido_id, producto_id, cantidad, precio)
          SELECT $1, x.id, l.cantidad, x.precio
          FROM unnest($2::int[], $3::int[]) AS l (producto, cantidad)
          JOIN productos x ON x.id = l.producto`,
        [id, lineas.map((l) => l.productoId), lineas.map((l) => l.cantidad)]);
        if (rowCount !== lineas.length) throw new Error('Un producto no existe');
        await c.query('COMMIT');
        return id;
      } catch (error) {
        await c.query('ROLLBACK');
        throw error;
      } finally {
        c.release();
      }
    },
    cerrar: () => pool.end(),
  };
}
