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
