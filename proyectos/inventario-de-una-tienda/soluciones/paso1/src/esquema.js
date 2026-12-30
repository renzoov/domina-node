// Las tablas de la tienda. Los precios, en céntimos.
import { sql } from 'drizzle-orm';
import { check, integer, pgTable, text } from 'drizzle-orm/pg-core';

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
