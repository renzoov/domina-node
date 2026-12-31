// Todo lo que hace la biblioteca. Cada función recibe primero la conexión, y al final la hora, para poder probarla.
import { Brackets, IsNull, QueryFailedError } from 'typeorm';
import { Ejemplar, Lector, Libro, Prestamo } from './entidades.js';

const DIA = 86_400_000;
export const DIAS = 21, MAXIMO = 3;
export class NoSePuede extends Error {}
export class NoExiste extends Error {}

/** Da de alta un libro con sus ejemplares, de una vez. */
export async function alta(datos, { titulo, autor, isbn, codigos }) {
  const ejemplares = codigos.map((codigo) => ({ codigo }));
  const { id } = await datos.getRepository(Libro).save({ titulo, autor, isbn, ejemplares });
  return id;
}
export async function ficha(datos, id) {
  const libro = await datos.getRepository(Libro).findOne({ where: { id }, relations: { ejemplares: true }, order: { ejemplares: { codigo: 'ASC' } } });
  return libro && { id: libro.id, titulo: libro.titulo, autor: libro.autor, isbn: libro.isbn, codigos: libro.ejemplares.map((e) => e.codigo) };
}
/** Un ejemplar más de un libro que ya está. */
export const sumarEjemplar = (datos, libroId, codigo) => datos.getRepository(Ejemplar).insert({ codigo, libro: { id: libroId } }).then(() => true);

/** Presta un ejemplar por tres semanas. Devuelve el préstamo. */
export const prestar = (datos, { codigo, lectorId }, ahora = new Date()) => datos.transaction(async (m) => {
  // Bloquear al lector: dos préstamos suyos a la vez se cuentan de uno en uno
  const lock = { mode: 'pessimistic_write' };
  const lector = await m.findOne(Lector, { where: { id: lectorId }, lock });
  const ejemplar = await m.findOne(Ejemplar, { where: { codigo }, relations: { libro: true } });
  if (!lector || !ejemplar) throw new NoExiste(lector ? 'Ese ejemplar no existe' : 'Ese lector no existe');
  const suyos = await m.find(Prestamo, { where: { lector: { id: lectorId }, devuelto: IsNull() } });
  if (suyos.some((p) => p.hasta < ahora)) throw new NoSePuede('Tiene un libro fuera de plazo');
  if (suyos.length >= MAXIMO) throw new NoSePuede(`Ya tiene ${MAXIMO} libros`);
  try {
    const p = await m.save(Prestamo, { ejemplar, lector, desde: ahora, hasta: new Date(+ahora + DIAS * DIA) });
    return { id: p.id, titulo: ejemplar.libro.titulo, hasta: p.hasta.toISOString().slice(0, 10) };
  } catch (error) {
    const repetido = error instanceof QueryFailedError
      && error.driverError.constraint === 'un_prestamo_abierto';
    if (repetido) throw new NoSePuede('Ese ejemplar está prestado');
    throw error;
  }
});

/** Devuelve un ejemplar. Dice cuántos días tarde llega. */
export async function devolver(datos, codigo, ahora = new Date()) {
  const prestamos = datos.getRepository(Prestamo);
  const p = await prestamos.findOne({ where: { ejemplar: { codigo }, devuelto: IsNull() } });
  // El filtro se repite al escribir: si dos lo devuelven a la vez, solo cuenta una
  const { affected } = p
    ? await prestamos.update({ id: p.id, devuelto: IsNull() }, { devuelto: ahora })
    : { affected: 0 };
  if (!affected) throw new NoSePuede('Ese ejemplar no estaba prestado');
  return { tarde: Math.max(0, Math.ceil((ahora - p.hasta) / DIA)) };
}

/** Busca por título o autor, y dice cuántos ejemplares hay y cuántos están libres. */
export async function buscar(datos, texto, { cuantos = 20 } = {}) {
  const limpio = `%${texto.replace(/[\\%_]/g, '\\$&')}%`;
  const filas = await datos.getRepository(Libro).createQueryBuilder('l')
    .leftJoin('l.ejemplares', 'e')
    .leftJoin('e.prestamos', 'p', 'p.devuelto IS NULL')
    .select([
      'l.id AS id', 'l.titulo AS titulo', 'l.autor AS autor', 'COUNT(e.id)::int AS hay',
      'COUNT(e.id) FILTER (WHERE p.id IS NULL)::int AS libres',
    ])
    .where(new Brackets((q) => {
      q.where('l.titulo ILIKE :limpio', { limpio }).orWhere('l.autor ILIKE :limpio');
    }))
    .groupBy('l.id').orderBy('l.titulo').addOrderBy('l.id')
    .limit(cuantos).getRawMany();
  return filas;
}

/** ¿Quién lleva más de `dias` con el mismo libro? Primero, quien más. */
export async function conElMismo(datos, dias = 30, ahora = new Date()) {
  const lista = await datos.getRepository(Prestamo).createQueryBuilder('p')
    .innerJoinAndSelect('p.lector', 'r').innerJoinAndSelect('p.ejemplar', 'e').innerJoinAndSelect('e.libro', 'l')
    .where('p.devuelto IS NULL').andWhere('p.desde < :limite', { limite: new Date(+ahora - dias * DIA) })
    .orderBy('p.desde').addOrderBy('p.id').getMany();
  return lista.map((p) => ({ lector: p.lector.nombre, correo: p.lector.correo, titulo: p.ejemplar.libro.titulo, dias: Math.floor((ahora - p.desde) / DIA) }));
}

/** Los más prestados desde una fecha. */
export function masPrestados(datos, desde, cuantos = 10) {
  return datos.getRepository(Libro).createQueryBuilder('l')
    .innerJoin('l.ejemplares', 'e').innerJoin('e.prestamos', 'p', 'p.desde >= :desde', { desde })
    .select(['l.titulo AS titulo', 'COUNT(p.id)::int AS veces']).groupBy('l.id')
    .orderBy('veces', 'DESC').addOrderBy('l.titulo').limit(cuantos).getRawMany();
}

const RENOVACIONES = 2;
/** Tres semanas más, contadas desde la fecha en que acababa. */
export const renovar = (datos, id, ahora = new Date()) => datos.transaction(async (m) => {
  const p = await m.findOne(Prestamo, { where: { id }, lock: { mode: 'pessimistic_write' } });
  if (!p) throw new NoExiste('Ese préstamo no existe');
  if (p.devuelto) throw new NoSePuede('Ya está devuelto');
  if (p.hasta < ahora) throw new NoSePuede('Está fuera de plazo');
  if (p.renovaciones >= RENOVACIONES) throw new NoSePuede(`Ya se renovó ${RENOVACIONES} veces`);
  const hasta = new Date(+p.hasta + DIAS * DIA);
  await m.update(Prestamo, { id }, { hasta, renovaciones: p.renovaciones + 1 });
  return { hasta: hasta.toISOString().slice(0, 10), quedan: RENOVACIONES - p.renovaciones - 1 };
});

/** Lo que tiene un lector y lo que tuvo: primero lo abierto. */
export async function historial(datos, lectorId, { cuantos = 20 } = {}) {
  const lista = await datos.getRepository(Prestamo).find({
    where: { lector: { id: lectorId } }, relations: { ejemplar: { libro: true } }, relationLoadStrategy: 'join',
    order: { devuelto: { direction: 'DESC', nulls: 'FIRST' }, id: 'DESC' }, take: cuantos,
  });
  return lista.map((p) => ({ titulo: p.ejemplar.libro.titulo, desde: p.desde.toISOString().slice(0, 10), devuelto: p.devuelto?.toISOString().slice(0, 10) ?? null }));
}
