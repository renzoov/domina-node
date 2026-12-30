// Las entidades. EntitySchema es lo mismo que los decoradores de las lecciones, sin necesitar un compilador.
import { EntitySchema } from 'typeorm';

const id = () => ({ type: 'integer', primary: true, generated: 'identity', generatedIdentity: 'ALWAYS' });

export const Lector = new EntitySchema({
  name: 'Lector', tableName: 'lectores',
  columns: { id: id(), nombre: { type: 'text' }, correo: { type: 'text', unique: true } },
});
export const entidades = [Lector];

