// Todo lo que hace la biblioteca. Cada función recibe primero la conexión, y al final la hora, para poder probarla.
import { Ejemplar, Libro } from './entidades.js';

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
