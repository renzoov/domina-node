// Las entidades. EntitySchema es lo mismo que los decoradores de las lecciones, sin necesitar un compilador.
import { EntitySchema } from 'typeorm';

const id = () => ({ type: 'integer', primary: true, generated: 'identity', generatedIdentity: 'ALWAYS' });

export const Lector = new EntitySchema({
  name: 'Lector', tableName: 'lectores',
  columns: { id: id(), nombre: { type: 'text' }, correo: { type: 'text', unique: true } },
});

/** El libro es la obra. Lo que hay en la estantería son ejemplares. */
export const Libro = new EntitySchema({
  name: 'Libro', tableName: 'libros',
  columns: { id: id(), titulo: { type: 'text' }, autor: { type: 'text' }, isbn: { type: 'text', unique: true } },
  relations: {
    ejemplares: {
      type: 'one-to-many', target: 'Ejemplar', inverseSide: 'libro', cascade: ['insert'],
    },
  },
});
export const Ejemplar = new EntitySchema({
  name: 'Ejemplar', tableName: 'ejemplares',
  columns: { id: id(), codigo: { type: 'text', unique: true } },
  relations: {
    libro: {
      type: 'many-to-one', target: 'Libro', inverseSide: 'ejemplares',
      joinColumn: { name: 'libro_id' }, nullable: false, onDelete: 'CASCADE',
    },
  },
});

export const entidades = [Lector, Libro, Ejemplar];
