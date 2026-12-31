// Todo lo que hace la biblioteca. Cada función recibe primero la conexión, y al final la hora, para poder probarla.
import { IsNull, QueryFailedError } from 'typeorm';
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
