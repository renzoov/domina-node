// Los modelos de las tablas de tablas.sql. abrir(url) devuelve { db, Medico, Paciente… }
import { Sequelize } from 'sequelize';

export function abrir(url) {
  const db = new Sequelize(url, { logging: false });
  return { db };
}
