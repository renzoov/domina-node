// Todo lo que se puede hacer con las recetas. Cada función recibe primero lo que devuelve abrir().
import mongoose from 'mongoose';

const esId = (id) => mongoose.isValidObjectId(id);
const texto = (x) => String(x);
export class Anticuada extends Error {}
export class NoExiste extends Error {}

const publica = (r) => ({
  id: texto(r._id), titulo: r.titulo, autor: r.autor?.nombre ?? 'anónimo', raciones: r.raciones,
  ingredientes: r.ingredientes.map(({ nombre, cantidad, unidad }) => ({ nombre, cantidad, unidad })), pasos: [...r.pasos],
  version: r.__v,
});

/** Guarda una receta. Si algo no vale, lanza el ValidationError de Mongoose. */
export async function crear(m, { titulo, autor, raciones, ingredientes, pasos }) {
  const { _id } = await m.Receta.create({ titulo, autor, raciones, ingredientes, pasos });
  return ver(m, _id);
}
export async function ver(m, id) {
  if (!esId(id)) return null;
  const r = await m.Receta.findById(id).populate('autor', 'nombre').lean();
  return r && publica(r);
}
/** La misma receta para otras raciones. No se guarda. */
export async function para(m, id, raciones) {
  const r = await ver(m, id);
  if (!r) return null;
  const veces = raciones / r.raciones;
  const ingredientes = r.ingredientes.map((i) => (
    { ...i, cantidad: Math.round(i.cantidad * veces * 100) / 100 }));
  return { ...r, raciones, ingredientes };
}

/** Cambia una receta, si nadie la cambió desde que leíste la versión que dices. */
export async function cambiar(m, id, version, cambios) {
  const r = esId(id) ? await m.Receta.findById(id) : null;
  if (!r) throw new NoExiste('Esa receta no existe');
  if (r.__v !== version) throw new Anticuada('Alguien la cambió antes: vuelve a leerla');
  for (const campo of ['titulo', 'raciones', 'ingredientes', 'pasos']) {
    if (cambios[campo] !== undefined) r[campo] = cambios[campo];
  }
  try {
    await r.save();                                   // comprueba la versión otra vez, en la base
  } catch (error) {
    if (error.name === 'VersionError') throw new Anticuada('Alguien la cambió antes: vuelve a leerla');
    throw error;
  }
  return ver(m, id);
}
