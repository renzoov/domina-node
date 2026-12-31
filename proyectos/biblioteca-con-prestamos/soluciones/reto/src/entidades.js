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
    reservas: { type: 'one-to-many', target: 'Reserva', inverseSide: 'libro' },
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
    prestamos: { type: 'one-to-many', target: 'Prestamo', inverseSide: 'ejemplar' },
  },
});

export const Prestamo = new EntitySchema({
  name: 'Prestamo', tableName: 'prestamos',
  columns: {
    id: id(),
    desde: { type: 'timestamptz' },
    hasta: { type: 'timestamptz' },
    devuelto: { type: 'timestamptz', nullable: true },
    renovaciones: { type: 'integer', default: 0 },
  },
  relations: {
    ejemplar: { type: 'many-to-one', target: 'Ejemplar', inverseSide: 'prestamos', joinColumn: { name: 'ejemplar_id' }, nullable: false },
    lector: { type: 'many-to-one', target: 'Lector', joinColumn: { name: 'lector_id' }, nullable: false },
  },
  // Un ejemplar no puede estar en dos casas: solo un préstamo sin devolver
  indices: [
    { name: 'un_prestamo_abierto', columns: ['ejemplar'], unique: true, where: 'devuelto IS NULL' },
  ],
});

export const Reserva = new EntitySchema({
  name: 'Reserva', tableName: 'reservas',
  // avisada: cuándo se le dijo que ya puede venir. Sin aviso, no hay plazo
  columns: { id: id(), creada: { type: 'timestamptz' }, avisada: { type: 'timestamptz', nullable: true } },
  relations: {
    libro: { type: 'many-to-one', target: 'Libro', inverseSide: 'reservas', joinColumn: { name: 'libro_id' }, nullable: false, onDelete: 'CASCADE' },
    lector: { type: 'many-to-one', target: 'Lector', joinColumn: { name: 'lector_id' }, nullable: false, onDelete: 'CASCADE' },
  },
  uniques: [{ name: 'una_por_lector', columns: ['libro', 'lector'] }],
});

export const entidades = [Lector, Libro, Ejemplar, Prestamo, Reserva];
