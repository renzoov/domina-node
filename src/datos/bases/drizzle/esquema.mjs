import { boolean, integer, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const personas = pgTable('personas', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  nombre: text().notNull(),
  correo: text().notNull().unique(),
});

export const notas = pgTable('notas', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  texto: text().notNull(),
  hecha: boolean().notNull().default(false),
  creada: timestamp({ withTimezone: true }).notNull().defaultNow(),
  personaId: integer('persona_id').references(() => personas.id, { onDelete: 'cascade' }),
});

export const etiquetas = pgTable('etiquetas', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  nombre: text().notNull().unique(),
});

export const notasEtiquetas = pgTable('notas_etiquetas', {
  notaId: integer('nota_id').references(() => notas.id, { onDelete: 'cascade' }),
  etiquetaId: integer('etiqueta_id').references(() => etiquetas.id, { onDelete: 'cascade' }),
}, (t) => [primaryKey({ columns: [t.notaId, t.etiquetaId] })]);

export const relacionesPersona = relations(personas, ({ many }) => ({ notas: many(notas) }));
export const relacionesNota = relations(notas, ({ one, many }) => ({
  persona: one(personas, { fields: [notas.personaId], references: [personas.id] }),
  etiquetas: many(notasEtiquetas),
}));
export const relacionesUnion = relations(notasEtiquetas, ({ one }) => ({
  nota: one(notas, { fields: [notasEtiquetas.notaId], references: [notas.id] }),
  etiqueta: one(etiquetas, { fields: [notasEtiquetas.etiquetaId], references: [etiquetas.id] }),
}));
