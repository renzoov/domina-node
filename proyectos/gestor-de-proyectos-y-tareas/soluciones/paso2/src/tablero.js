// Todo lo que se puede hacer. Cada función recibe un «em», cambia objetos, y NO llama a flush: eso lo decide quien la usa.
import { Columna, Equipo, Persona, Proyecto, Tarea } from './entidades.js';

export class NoSePuede extends Error {}
export class NoExiste extends Error {}

export const crearEquipo = (em, { nombre, miembros = [] }) => em.create(Equipo, { nombre, miembros });

/** Un proyecto nace con sus tres columnas. */
export function crearProyecto(em, { nombre, equipo, columnas = ['Por hacer', 'En curso', 'Hecho'] }) {
  const proyecto = em.create(Proyecto, { nombre, equipo });
  columnas.forEach((c, puesto) => em.create(Columna, { nombre: c, puesto, proyecto }));
  return proyecto;
}

const trae = async (em, Que, id, opciones) => {
  const x = Number.isInteger(id) ? await em.findOne(Que, id, opciones) : null;
  if (!x) throw new NoExiste(`No existe: ${Que.meta.className.toLowerCase()} ${id}`);
  return x;
};
/** Solo se asigna a quien está en el equipo. */
async function delEquipo(em, columna, personaId) {
  if (personaId == null) return null;
  const { proyecto } = await em.populate(columna, ['proyecto']);
  const esta = await em.count(Equipo, { id: proyecto.equipo.id, miembros: personaId });
  if (!esta) throw new NoSePuede('Esa persona no está en el equipo');
  return trae(em, Persona, personaId);
}

/** Una tarea nueva, al final de su columna. */
export async function crearTarea(em, { columna: id, titulo, asignada }) {
  if (!titulo?.trim()) throw new NoSePuede('Falta el título');
  const columna = await trae(em, Columna, id);
  const persona = await delEquipo(em, columna, asignada);
  const [ultima] = await em.find(Tarea, { columna: id }, { orderBy: { puesto: 'desc' }, limit: 1 });
  return em.create(Tarea, { titulo: titulo.trim(), columna, asignada: persona, puesto: (ultima?.puesto ?? -1) + 1 });
}

const porPuesto = (a, b) => a.puesto - b.puesto;
/** El proyecto entero, listo para pintar. */
export async function tablero(em, id) {
  const p = await em.findOne(Proyecto, id, { populate: ['equipo', 'columnas.tareas.asignada'] });
  return p && {
    nombre: p.nombre, equipo: p.equipo.nombre,
    columnas: p.columnas.getItems().sort(porPuesto).map((c) => ({
      id: c.id, nombre: c.nombre,
      tareas: c.tareas.getItems().sort(porPuesto).map((t) => (
        { id: t.id, titulo: t.titulo, asignada: t.asignada?.nombre ?? null })),
    })),
  };
}
