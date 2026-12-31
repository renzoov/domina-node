// Todo lo que se puede hacer. Cada función recibe un «em», cambia objetos, y NO llama a flush: eso lo decide quien la usa.
import { LockMode } from '@mikro-orm/postgresql';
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
  await bloquea(em, columna.proyecto.id);
  const persona = await delEquipo(em, columna, asignada);
  const [ultima] = await em.find(Tarea, { columna: id }, { orderBy: { puesto: 'desc' }, limit: 1 });
  const hay = await em.count(Tarea, { columna: id });
  if (columna.limite && hay >= columna.limite) throw new NoSePuede(`«${columna.nombre}» está llena`);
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

/** Quien va a tocar el orden de un proyecto espera su turno aquí. Necesita una transacción. */
const bloquea = (em, proyectoId) => em.findOneOrFail(Proyecto, proyectoId, { lockMode: LockMode.PESSIMISTIC_WRITE });

/** Lleva una tarea a un puesto de una columna del mismo proyecto. Las demás se apartan. */
export async function mover(em, id, { columna: destinoId, puesto = Infinity }) {
  const vista = await trae(em, Tarea, id, { populate: ['columna'] });
  const proyectoId = vista.columna.proyecto.id;
  await bloquea(em, proyectoId);
  await em.flush();                                     // lo apuntado hasta ahora, a la base: se va a leer de nuevo
  // Mientras esperábamos, otra persona pudo mover algo: se vuelve a leer
  const fresco = { populate: ['tareas'], refresh: true };
  const columnas = await em.find(Columna, { proyecto: proyectoId }, fresco);
  const destino = columnas.find((c) => c.id === destinoId);
  const origen = columnas.find((c) => c.tareas.getItems().some((t) => t.id === id));
  if (!destino) throw new NoExiste('Esa columna no es de este proyecto');
  if (!origen) throw new NoExiste('Esa tarea ya no está');
  const tarea = origen.tareas.getItems().find((t) => t.id === id);
  if (origen !== destino && destino.limite && destino.tareas.length >= destino.limite) {
    throw new NoSePuede(`«${destino.nombre}» está llena`);
  }

  const quedan = (c) => c.tareas.getItems().filter((t) => t !== tarea).sort(porPuesto);
  const deja = quedan(origen), llega = origen === destino ? deja : quedan(destino);
  llega.splice(Math.max(0, puesto), 0, tarea);
  tarea.columna = destino;
  // Solo se escriben los que cambian
  for (const lista of new Set([deja, llega])) lista.forEach((t, i) => { t.puesto = i; });
  return tarea;
}

const HACER = {
  crear: (em, { columna, titulo, asignada }) => crearTarea(em, { columna, titulo, asignada }),
  mover: (em, { tarea, columna, puesto }) => mover(em, tarea, { columna, puesto }),
  async titulo(em, { tarea, titulo }) {
    if (!titulo?.trim()) throw new NoSePuede('Falta el título');
    (await trae(em, Tarea, tarea)).titulo = titulo.trim();
  },
  async asignar(em, { tarea, persona }) {
    const t = await trae(em, Tarea, tarea, { populate: ['columna'] });
    t.asignada = await delEquipo(em, t.columna, persona);
  },
  async borrar(em, { tarea }) { em.remove(await trae(em, Tarea, tarea)); },
};

/** Varios cambios en un proyecto: todos, o ninguno. Si uno falla, dice cuál. */
export async function aplicar(em, proyectoId, cambios) {
  await trae(em, Proyecto, proyectoId);
  const suyas = new Set((await em.find(Columna, { proyecto: proyectoId })).map((c) => c.id));
  for (const [i, cambio] of cambios.entries()) {
    try {
      if (!Object.hasOwn(HACER, cambio.hacer)) throw new NoSePuede(`no sé hacer «${cambio.hacer}»`);
      if (cambio.columna !== undefined && !suyas.has(cambio.columna)) {
        throw new NoExiste('esa columna no es de este proyecto');
      }
      if (cambio.tarea !== undefined && !suyas.has((await trae(em, Tarea, cambio.tarea)).columna.id)) {
        throw new NoExiste('esa tarea no es de este proyecto');
      }
      await HACER[cambio.hacer](em, cambio);
      await em.flush();                                 // el siguiente cambio ya cuenta con este. Nada se confirma aún
    } catch (error) {
      const mio = error instanceof NoSePuede || error instanceof NoExiste;
      if (mio) error.message = `Cambio ${i + 1}: ${error.message}`;
      throw error;
    }
  }
  return cambios.length;
}
