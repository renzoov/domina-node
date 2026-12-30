// Las tablas de la tienda.
import { integer, pgTable, text } from 'drizzle-orm/pg-core';

export const productos = pgTable('productos', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  nombre: text().notNull(),
});
