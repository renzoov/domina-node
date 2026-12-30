import { defineEntity, p } from '@mikro-orm/postgresql';

export const Persona = defineEntity({
  name: 'Persona', tableName: 'personas',
  properties: { id: p.integer().primary(), nombre: p.text().unique() },
});
export const entidades = [Persona];
