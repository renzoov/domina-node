// Con Drizzle: las tablas en JavaScript, y las relaciones para pedir datos anidados.
import { and, desc, eq, inArray, relations } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { integer, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';
import { aPedido, unPedido } from './forma.js';

const id = () => integer().primaryKey().generatedByDefaultAsIdentity();
const clientes = pgTable('clientes', { id: id(), nombre: text().notNull() });
const productos = pgTable('productos', { id: id(), nombre: text().notNull(), precio: integer().notNull() });
const pedidos = pgTable('pedidos', {
  id: id(), clienteId: integer('cliente_id').notNull().references(() => clientes.id),
  creado: timestamp({ withTimezone: true, precision: 3 }).notNull().defaultNow(),
});
const lineas = pgTable('lineas', {
  pedidoId: integer('pedido_id').notNull().references(() => pedidos.id),
  productoId: integer('producto_id').notNull().references(() => productos.id),
  cantidad: integer().notNull(), precio: integer().notNull(),
}, (t) => [primaryKey({ columns: [t.pedidoId, t.productoId] })]);

const schema = {
  clientes, productos, pedidos, lineas,
  dePedidos: relations(pedidos, ({ one, many }) => ({
    cliente: one(clientes, { fields: [pedidos.clienteId], references: [clientes.id] }),
    lineas: many(lineas),
  })),
  deLineas: relations(lineas, ({ one }) => ({
    pedido: one(pedidos, { fields: [lineas.pedidoId], references: [pedidos.id] }),
    producto: one(productos, { fields: [lineas.productoId], references: [productos.id] }),
  })),
};

export function abrir(url, mirar = () => {}) {
  const db = drizzle(url, { schema, logger: { logQuery: mirar } });
  return {
    pedido(n) { return unPedido(this, n); },
    async pedidos({ clienteId, id: uno, cuantos = 20 } = {}) {
      const filas = await db.query.pedidos.findMany({
        columns: { id: true, creado: true },
        with: {
          cliente: { columns: { nombre: true } },
          lineas: {
            columns: { cantidad: true, precio: true },
            with: { producto: { columns: { nombre: true } } },
          },
        },
        where: and(
          clienteId === undefined ? undefined : eq(pedidos.clienteId, clienteId),
          uno === undefined ? undefined : eq(pedidos.id, uno),
        ),
        orderBy: desc(pedidos.id), limit: cuantos,
      });
      return filas.map(aPedido);
    },
    crear: ({ clienteId, lineas: pide }) => db.transaction(async (tx) => {
      const [p] = await tx.insert(pedidos).values({ clienteId }).returning({ id: pedidos.id });
      const precio = new Map((await tx.select().from(productos).where(inArray(productos.id, pide.map((l) => l.productoId)))).map((x) => [x.id, x.precio]));
      if (precio.size !== pide.length) throw new Error('Un producto no existe');
      await tx.insert(lineas).values(pide.map((l) => ({ pedidoId: p.id, ...l, precio: precio.get(l.productoId) })));
      return p.id;
    }),
    cerrar: () => db.$client.end(),
  };
}
