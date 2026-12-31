// Con Kysely: SQL, escrito con funciones.
import { Kysely, PostgresDialect, sql } from 'kysely';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import pg from 'pg';
import { unPedido } from './forma.js';

export function abrir(url, mirar = () => {}) {
  const db = new Kysely({
    dialect: new PostgresDialect({ pool: new pg.Pool({ connectionString: url }) }),
    log: (e) => mirar(e.query.sql),
  });
  const lineasDe = (eb) => eb.selectFrom('lineas as l')
    .innerJoin('productos as x', 'x.id', 'l.producto_id')
    .whereRef('l.pedido_id', '=', 'p.id');
  return {
    pedido(id) { return unPedido(this, id); },
    async pedidos({ clienteId, id, cuantos = 20 } = {}) {
      const filas = await db.selectFrom('pedidos as p').innerJoin('clientes as c', 'c.id', 'p.cliente_id')
        .select((eb) => [
          'p.id', 'c.nombre as cliente', 'p.creado',
          lineasDe(eb).select(sql`coalesce(sum(l.cantidad * l.precio), 0)::int`.as('t')).as('total'),
          jsonArrayFrom(lineasDe(eb).select(['x.nombre as producto', 'l.cantidad'])
            .orderBy('x.nombre')).as('lineas'),
        ])
        .$if(clienteId !== undefined, (q) => q.where('p.cliente_id', '=', clienteId))
        .$if(id !== undefined, (q) => q.where('p.id', '=', id))
        .orderBy('p.id', 'desc').limit(cuantos).execute();
      return filas.map((p) => ({ ...p, creado: p.creado.toISOString() }));
    },
    crear: ({ clienteId, lineas }) => db.transaction().execute(async (tx) => {
      const { id } = await tx.insertInto('pedidos').values({ cliente_id: clienteId }).returning('id').executeTakeFirstOrThrow();
      const productos = await tx.selectFrom('productos').select(['id', 'precio']).where('id', 'in', lineas.map((l) => l.productoId)).execute();
      const precio = new Map(productos.map((x) => [x.id, x.precio]));
      if (precio.size !== lineas.length) throw new Error('Un producto no existe');
      await tx.insertInto('lineas').values(lineas.map((l) => ({ pedido_id: id, producto_id: l.productoId, cantidad: l.cantidad, precio: precio.get(l.productoId) }))).execute();
      return id;
    }),
    cerrar: () => db.destroy(),
  };
}
