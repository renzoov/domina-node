// Las tablas de la tienda. Los precios, en céntimos.
import { sql } from 'drizzle-orm';
import { check, index, integer, pgEnum, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';

export const productos = pgTable('productos', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  sku: text().notNull().unique(),                    // el código de la etiqueta
  nombre: text().notNull(),
  precio: integer().notNull(),
  minimo: integer().notNull().default(0),            // por debajo, hay que reponer
  hay: integer().notNull().default(0),
}, (t) => [
  check('productos_hay_no_negativo', sql`${t.hay} >= 0`),
  check('productos_precio_no_negativo', sql`${t.precio} >= 0`),
]);

export const ventas = pgTable('ventas', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  total: integer().notNull(),
  creada: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
export const lineasVenta = pgTable('lineas_venta', {
  ventaId: integer('venta_id').notNull().references(() => ventas.id),
  productoId: integer('producto_id').notNull().references(() => productos.id),
  cantidad: integer().notNull(),
  precio: integer().notNull(),                       // el de aquel día
  devueltas: integer().notNull().default(0),
}, (t) => [
  primaryKey({ columns: [t.ventaId, t.productoId] }),
  check('lineas_devueltas_validas', sql`${t.devueltas} between 0 and ${t.cantidad}`),
]);

export const motivo = pgEnum('motivo', ['compra', 'venta', 'devolucion', 'ajuste']);
// Cada unidad que entra o sale deja una línea aquí. Nunca se cambian ni se borran
export const movimientos = pgTable('movimientos', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  productoId: integer('producto_id').notNull().references(() => productos.id),
  cantidad: integer().notNull(),                     // con signo: +5 entran, -2 salen
  motivo: motivo().notNull(),
  ventaId: integer('venta_id').references(() => ventas.id),
  creado: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check('movimientos_no_cero', sql`${t.cantidad} <> 0`),
  index('movimientos_producto_idx').on(t.productoId, t.id),
]);

// Los tipos salen de las tablas. Si cambia una columna, cambian ellos
export type Producto = typeof productos.$inferSelect;
export type Motivo = (typeof motivo.enumValues)[number];
