// Las entidades. EntitySchema es lo mismo que los decoradores de las lecciones, sin necesitar un compilador.
import { EntitySchema, type EntitySchemaColumnOptions } from 'typeorm';

// Lo que hay en cada objeto. Las relaciones solo están si las pides con `relations`
export interface Lector { id: number; nombre: string; correo: string }
export interface Libro { id: number; titulo: string; autor: string; isbn: string; ejemplares: Ejemplar[]; reservas: Reserva[] }
export interface Ejemplar { id: number; codigo: string; libro: Libro; prestamos: Prestamo[] }
export interface Prestamo {
  id: number;
  desde: Date;
  hasta: Date;
  devuelto: Date | null;                    // null: todavía lo tiene
  renovaciones: number;
  ejemplar: Ejemplar;
  lector: Lector;
}
export interface Reserva { id: number; creada: Date; libro: Libro; lector: Lector }

const id = (): EntitySchemaColumnOptions => ({ type: 'integer', primary: true, generated: 'increment' });

export const Lector = new EntitySchema<Lector>({
  name: 'Lector', tableName: 'lectores',
  columns: { id: id(), nombre: { type: 'text' }, correo: { type: 'text', unique: true } },
});

/** El libro es la obra. Lo que hay en la estantería son ejemplares. */
export const Libro = new EntitySchema<Libro>({
  name: 'Libro', tableName: 'libros',
  columns: { id: id(), titulo: { type: 'text' }, autor: { type: 'text' }, isbn: { type: 'text', unique: true } },
  relations: {
    ejemplares: {
      type: 'one-to-many', target: 'Ejemplar', inverseSide: 'libro', cascade: ['insert'],
    },
    reservas: { type: 'one-to-many', target: 'Reserva', inverseSide: 'libro' },
  },
});
export const Ejemplar = new EntitySchema<Ejemplar>({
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

export const Prestamo = new EntitySchema<Prestamo>({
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

export const Reserva = new EntitySchema<Reserva>({
  name: 'Reserva', tableName: 'reservas',
  columns: { id: id(), creada: { type: 'timestamptz' } },
  relations: {
    libro: { type: 'many-to-one', target: 'Libro', inverseSide: 'reservas', joinColumn: { name: 'libro_id' }, nullable: false, onDelete: 'CASCADE' },
    lector: { type: 'many-to-one', target: 'Lector', joinColumn: { name: 'lector_id' }, nullable: false, onDelete: 'CASCADE' },
  },
  uniques: [{ name: 'una_por_lector', columns: ['libro', 'lector'] }],
});

export const entidades = [Lector, Libro, Ejemplar, Prestamo, Reserva];
