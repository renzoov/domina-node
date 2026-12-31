// Todo lo que se puede hacer con los cursos. Cada función recibe la base primero.
export class NoExiste extends Error {}
export class NoApuntada extends Error {}
export class SinTerminar extends Error {}

/** Un curso y sus lecciones, en orden. O null. */
export const verCurso = (db, id) => db.orm.public.Curso.select('id', 'titulo')
  .include('lecciones', (l) => l.select('id', 'titulo', 'minutos').orderBy((x) => x.orden.asc()))
  .where({ id }).first();

export async function crearCurso(db, { titulo, lecciones }) {
  const { id } = await db.orm.public.Curso.select('id').create({
    titulo,
    // Prisma no acepta una lista vacía: sin lecciones, no se nombra
    ...(lecciones.length && {
      lecciones: (l) => l.create(lecciones.map((x, i) => (
        { titulo: x.titulo, contenido: x.contenido, orden: i + 1, minutos: x.minutos ?? 5 }))),
    }),
  });
  return verCurso(db, id);
}
export const leer = (db, id) => db.orm.public.Leccion.select('id', 'titulo', 'contenido', 'minutos').where({ id }).first();

/** Lleva una lección a otro puesto: 1 es el primero. Las demás se corren. */
export const mover = (db, leccionId, puesto) => db.transaction(async (tx) => {
  const { Curso, Leccion } = tx.orm.public;
  const suya = await Leccion.select('cursoId').where({ id: leccionId }).first();
  if (!suya) return null;
  await Curso.select('id').where({ id: suya.cursoId }).forUpdate().first();       // dos cambios a la vez, de uno en uno
  const lista = await Leccion.select('id').where({ cursoId: suya.cursoId })
    .orderBy((l) => l.orden.asc()).all();
  const ids = lista.map((l) => l.id);
  ids.splice(ids.indexOf(leccionId), 1);
  ids.splice(Math.max(0, puesto - 1), 0, leccionId);
  // Dos no pueden tener el mismo puesto ni un instante: primero, todas a un sitio donde no estorban
  for (const [i, id] of ids.entries()) await Leccion.where({ id }).updateAndCount({ orden: -(i + 1) });
  for (const [i, id] of ids.entries()) await Leccion.where({ id }).updateAndCount({ orden: i + 1 });
  return verCurso(tx, suya.cursoId);
});

/** Apunta a una persona. Si ya lo estaba, no pasa nada. */
export async function apuntar(db, personaId, cursoId) {
  try {
    await db.orm.public.Inscripcion.create({ personaId, cursoId });
  } catch (error) {
    if (error.sqlState === '23503') throw new NoExiste('Esa persona o ese curso no existe');
    if (error.sqlState !== '23505') throw error;
  }
}

/** Marca una lección como vista. Hay que estar en el curso. */
export async function marcar(db, personaId, leccionId) {
  const { Inscripcion, Leccion, Vista } = db.orm.public;
  const leccion = await Leccion.select('cursoId').where({ id: leccionId }).first();
  if (!leccion) throw new NoExiste('Esa lección no existe');
  const suya = await Inscripcion.select('personaId')
    .where({ personaId, cursoId: leccion.cursoId }).first();
  if (!suya) throw new NoApuntada('Primero apúntate al curso');
  await Vista.create({ personaId, leccionId }).catch((error) => {
    if (error.sqlState !== '23505') throw error;
  });
}

/** El certificado de quien ha visto todas las lecciones. */
export async function certificado(db, personaId, cursoId) {
  const { Curso, Inscripcion, Leccion, Persona } = db.orm.public;
  const [persona, curso, suya] = await Promise.all([
    Persona.select('nombre').where({ id: personaId }).first(),
    Curso.select('titulo').where({ id: cursoId }).first(),
    Inscripcion.select('personaId').where({ personaId, cursoId }).first(),
  ]);
  if (!persona || !curso) throw new NoExiste('Esa persona o ese curso no existe');
  if (!suya) throw new NoApuntada('Primero apúntate al curso');
  const [lecciones, sinVer] = await Promise.all([
    Leccion.select('minutos').where({ cursoId }).all(),
    Leccion.select('id').where({ cursoId }).where((l) => l.vistas.none({ personaId })).all(),
  ]);
  if (!lecciones.length) throw new SinTerminar('Este curso aún no tiene lecciones');
  const n = sinVer.length;
  if (n) throw new SinTerminar(n === 1 ? 'Falta 1 lección' : `Faltan ${n} lecciones`);
  return { persona: persona.nombre, curso: curso.titulo, lecciones: lecciones.length, minutos: lecciones.reduce((t, l) => t + l.minutos, 0) };
}

/** Cómo va una persona en cada uno de sus cursos. Dos consultas, tenga los que tenga. */
export async function avance(db, personaId) {
  const { Curso, Leccion } = db.orm.public;
  const cursos = await Curso.select('id', 'titulo').include('lecciones', (l) => l.count())
    .where((c) => c.inscripciones.some({ personaId })).orderBy((c) => c.id.asc()).all();
  const vistas = await Leccion.where((l) => l.vistas.some({ personaId }))
    .groupBy('cursoId').aggregate((a) => ({ n: a.count() }));
  const porCurso = new Map(vistas.map((v) => [v.cursoId, v.n]));
  return cursos.map(({ id, titulo, lecciones }) => {
    const van = porCurso.get(id) ?? 0;
    return { id, titulo, total: lecciones, vistas: van, porcentaje: lecciones ? Math.round((van / lecciones) * 100) : 0 };
  });
}

/** Todos los cursos, con cuántas lecciones y personas tienen. Primero, los que más gente tienen. */
export async function catalogo(db, { texto = '' } = {}) {
  const lista = await db.orm.public.Curso.select('id', 'titulo')
    .include('lecciones', (l) => l.count()).include('inscripciones', (i) => i.count())
    .with((q) => texto && q.where((c) => c.titulo.ilike(`%${texto.replace(/[\\%_]/g, '\\$&')}%`)))
    .orderBy((c) => c.titulo.asc()).all();
  return lista.map(({ inscripciones, ...c }) => ({ ...c, personas: inscripciones }))
    .sort((a, b) => b.personas - a.personas);
}

/** Quien está en el curso y no ha abierto ninguna lección. */
export const sinEmpezar = async (db, cursoId) => (await db.orm.public.Persona.select('nombre')
  .where((p) => p.inscripciones.some({ cursoId }))
  .where((p) => p.vistas.none((v) => v.leccion.some({ cursoId })))
  .orderBy((p) => p.nombre.asc()).all()).map((p) => p.nombre);
