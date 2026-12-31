import { defineEntity, p } from '@mikro-orm/postgresql';

export const Persona = defineEntity({
  name: 'Persona', tableName: 'personas',
  properties: { id: p.integer().primary(), nombre: p.text().unique() },
});

export const Equipo = defineEntity({
  name: 'Equipo', tableName: 'equipos',
  properties: {
    id: p.integer().primary(),
    nombre: p.text(),
    miembros: () => p.manyToMany(Persona).pivotTable('equipos_personas'),
  },
});
export const Proyecto = defineEntity({
  name: 'Proyecto', tableName: 'proyectos',
  properties: {
    id: p.integer().primary(),
    nombre: p.text(),
    equipo: () => p.manyToOne(Equipo),
    columnas: () => p.oneToMany(Columna).mappedBy('proyecto'),
  },
  // Un filtro con nombre: solo los proyectos de los equipos de esa persona
  filters: { mios: { name: 'mios', cond: ({ persona }) => ({ equipo: { miembros: persona } }), default: false } },
});
export const Columna = defineEntity({
  name: 'Columna', tableName: 'columnas',
  properties: {
    id: p.integer().primary(),
    nombre: p.text(),
    puesto: p.integer(),
    limite: p.integer().nullable(),
    proyecto: () => p.manyToOne(Proyecto).deleteRule('cascade'),
    tareas: () => p.oneToMany(Tarea).mappedBy('columna'),
  },
});
export const Tarea = defineEntity({
  name: 'Tarea', tableName: 'tareas',
  properties: {
    id: p.integer().primary(),
    titulo: p.text(),
    puesto: p.integer(),
    columna: () => p.manyToOne(Columna).deleteRule('cascade'),
    asignada: () => p.manyToOne(Persona).nullable().deleteRule('set null'),
  },
});
export const Apunte = defineEntity({
  name: 'Apunte', tableName: 'apuntes',
  properties: {
    id: p.integer().primary(),
    texto: p.text(),
    cuando: p.datetime().onCreate(() => new Date()),
    tarea: () => p.manyToOne(Tarea).deleteRule('cascade'),
  },
});

export const Comentario = defineEntity({
  name: 'Comentario', tableName: 'comentarios',
  properties: {
    id: p.integer().primary(),
    texto: p.text(),
    cuando: p.datetime().onCreate(() => new Date()),
    persona: () => p.manyToOne(Persona),
    tarea: () => p.manyToOne(Tarea).deleteRule('cascade'),
  },
});

export const entidades = [Persona, Equipo, Proyecto, Columna, Tarea, Apunte, Comentario];
