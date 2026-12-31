// Todo lo que hace la biblioteca. Cada función recibe primero la conexión, y al final la hora, para poder probarla.
import { Brackets, In, IsNull, LessThan, QueryFailedError } from 'typeorm';
import { Ejemplar, Lector, Libro, Prestamo, Reserva } from './entidades.js';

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
  // Los ejemplares libres menos los apartados para quien reservó antes
  await m.findOne(Libro, { where: { id: ejemplar.libro.id }, lock: { mode: 'pessimistic_write' } });
  const cola = await m.find(Reserva, {
    where: { libro: { id: ejemplar.libro.id } }, relations: { lector: true }, order: { id: 'ASC' },
  });
  const puesto = cola.findIndex((r) => r.lector.id === lectorId);
  const delante = puesto === -1 ? cola.length : puesto;
  if (delante && delante >= await libresDe(m, ejemplar.libro.id)) {
    throw new NoSePuede('Está reservado para otra persona');
  }
  if (puesto !== -1) await m.delete(Reserva, { id: cola[puesto].id });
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

/** Devuelve un ejemplar. Dice cuántos días tarde llega, y a quién hay que avisar. */
export async function devolver(datos, codigo, ahora = new Date()) {
  const prestamos = datos.getRepository(Prestamo);
  const p = await prestamos.findOne({
    where: { ejemplar: { codigo }, devuelto: IsNull() }, relations: { ejemplar: { libro: true } },
  });
  // El filtro se repite al escribir: si dos lo devuelven a la vez, solo cuenta una
  const { affected } = p
    ? await prestamos.update({ id: p.id, devuelto: IsNull() }, { devuelto: ahora })
    : { affected: 0 };
  if (!affected) throw new NoSePuede('Ese ejemplar no estaba prestado');
  const libroId = p.ejemplar.libro.id, libres = await libresDe(datos.manager, libroId);
  // Con dos libres, los dos primeros ya tienen el suyo: el aviso es para el último que alcanza
  const cola = await datos.getRepository(Reserva).find({ where: { libro: { id: libroId } }, relations: { lector: true }, order: { id: 'ASC' } });
  const toca = cola[libres - 1];
  if (toca) await datos.getRepository(Reserva).update({ id: toca.id, avisada: IsNull() }, { avisada: ahora });
  return { tarde: Math.max(0, Math.ceil((ahora - p.hasta) / DIA)), avisar: toca?.lector.correo ?? null };
}

const PLAZO = 3;
/** Quita las reservas de quien no vino a tiempo. Devuelve a quién hay que avisar ahora. */
export const caducar = (datos, ahora = new Date()) => datos.transaction(async (m) => {
  const viejas = await m.find(Reserva, {
    where: { avisada: LessThan(new Date(+ahora - PLAZO * DIA)) }, relations: { libro: true },
  });
  const libros = [...new Set(viejas.map((r) => r.libro.id))].sort((a, b) => a - b), nuevas = [];
  // Como en reservar y prestar: quien toca la cola de un libro, lo bloquea
  for (const id of libros) await m.findOne(Libro, { where: { id }, lock: { mode: 'pessimistic_write' } });
  if (viejas.length) await m.delete(Reserva, { id: In(viejas.map((r) => r.id)) });
  for (const id of libros) {
    const cola = await m.find(Reserva, { where: { libro: { id } }, relations: { lector: true }, order: { id: 'ASC' } });
    nuevas.push(...cola.slice(0, await libresDe(m, id)).filter((r) => !r.avisada));
  }
  if (nuevas.length) await m.update(Reserva, { id: In(nuevas.map((r) => r.id)) }, { avisada: ahora });
  return nuevas.sort((a, b) => a.id - b.id).map((r) => r.lector.correo);
});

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
  const p = await m.findOne(Prestamo, { where: { id }, relations: { ejemplar: { libro: true } }, lock: { mode: 'pessimistic_write', tables: ['prestamos'] } });
  if (!p) throw new NoExiste('Ese préstamo no existe');
  if (p.devuelto) throw new NoSePuede('Ya está devuelto');
  if (p.hasta < ahora) throw new NoSePuede('Está fuera de plazo');
  if (p.renovaciones >= RENOVACIONES) throw new NoSePuede(`Ya se renovó ${RENOVACIONES} veces`);
  if (await m.existsBy(Reserva, { libro: { id: p.ejemplar.libro.id } })) throw new NoSePuede('Otra persona lo espera');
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

/** Cuántos ejemplares de un libro están en la estantería. Recibe el manager: sirve dentro y fuera de una transacción. */
const libresDe = (m, libroId) => m.createQueryBuilder(Ejemplar, 'e')
  .leftJoin('e.prestamos', 'p', 'p.devuelto IS NULL')
  .where('e.libro = :libroId', { libroId }).andWhere('p.id IS NULL').getCount();

/** Se pone a la cola de un libro. Devuelve su puesto. */
export const reservar = (datos, { libroId, lectorId }, ahora = new Date()) => datos.transaction(async (m) => {
  if (!(await m.findOne(Libro, { where: { id: libroId }, lock: { mode: 'pessimistic_write' } })) || !(await m.existsBy(Lector, { id: lectorId }))) throw new NoExiste('Ese libro o ese lector no existe');
  if (await m.existsBy(Prestamo, { lector: { id: lectorId }, ejemplar: { libro: { id: libroId } }, devuelto: IsNull() })) throw new NoSePuede('Ya lo tienes en casa');
  const cola = await m.countBy(Reserva, { libro: { id: libroId } });
  if (await libresDe(m, libroId) > cola) throw new NoSePuede('Hay uno en la estantería: llévatelo');
  if (await m.existsBy(Reserva, { libro: { id: libroId }, lector: { id: lectorId } })) throw new NoSePuede('Ya lo tienes reservado');
  await m.insert(Reserva, { libro: { id: libroId }, lector: { id: lectorId }, creada: ahora });
  return cola + 1;
});
