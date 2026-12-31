// Todo lo que se puede hacer con los cursos. Cada función recibe la base primero.

/** Un curso y sus lecciones, en orden. O null. */
export const verCurso = (db, id) => db.orm.public.Curso.select('id', 'titulo')
  .include('lecciones', (l) => l.select('id', 'titulo').orderBy((x) => x.orden.asc()))
  .where({ id }).first();

export async function crearCurso(db, { titulo, lecciones }) {
  const { id } = await db.orm.public.Curso.select('id').create({
    titulo,
    // Prisma no acepta una lista vacía: sin lecciones, no se nombra
    ...(lecciones.length && {
      lecciones: (l) => l.create(lecciones.map((x, i) => (
        { titulo: x.titulo, texto: x.texto, orden: i + 1 }))),
    }),
  });
  return verCurso(db, id);
}
export const leer = (db, id) => db.orm.public.Leccion.select('id', 'titulo', 'texto').where({ id }).first();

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
