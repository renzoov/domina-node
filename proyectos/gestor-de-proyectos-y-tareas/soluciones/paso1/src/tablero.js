// Todo lo que se puede hacer. Cada función recibe un «em», cambia objetos, y NO llama a flush: eso lo decide quien la usa.
import { Columna, Equipo, Proyecto } from './entidades.js';

export const crearEquipo = (em, { nombre, miembros = [] }) => em.create(Equipo, { nombre, miembros });

/** Un proyecto nace con sus tres columnas. */
export function crearProyecto(em, { nombre, equipo, columnas = ['Por hacer', 'En curso', 'Hecho'] }) {
  const proyecto = em.create(Proyecto, { nombre, equipo });
  columnas.forEach((c, puesto) => em.create(Columna, { nombre: c, puesto, proyecto }));
  return proyecto;
}
