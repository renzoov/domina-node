import { defineEntity, p } from '@mikro-orm/postgresql';

export const Persona = defineEntity({
  name: 'Persona', tableName: 'personas',
  properties: {
    id: p.integer().primary(),
    nombre: p.text(),
    correo: p.text().unique(),
    notas: () => p.oneToMany(Nota).mappedBy('persona'),
  },
});

export const Nota = defineEntity({
  name: 'Nota', tableName: 'notas',
  properties: {
    id: p.integer().primary(),
    texto: p.text(),
    hecha: p.boolean().default(false),
    creada: p.datetime().defaultRaw('now()'),
    persona: () => p.manyToOne(Persona).nullable().deleteRule('cascade'),
    etiquetas: () => p.manyToMany(Etiqueta).pivotTable('notas_etiquetas').joinColumn('nota_id').inverseJoinColumn('etiqueta_id'),
  },
});

export const Etiqueta = defineEntity({
  name: 'Etiqueta', tableName: 'etiquetas',
  properties: { id: p.integer().primary(), nombre: p.text().unique() },
});
