// Todo lo que se puede hacer con las recetas. Cada función recibe primero lo que devuelve abrir().
import mongoose from 'mongoose';

const esId = (id) => mongoose.isValidObjectId(id);
const texto = (x) => String(x);
export class Anticuada extends Error {}
export class NoExiste extends Error {}
export class YaComentaste extends Error {}

const media = (r) => (r.cuantos ? Math.round((r.estrellas / r.cuantos) * 10) / 10 : null);
const publica = (r) => ({
  id: texto(r._id), titulo: r.titulo, autor: r.autor?.nombre ?? 'anónimo', raciones: r.raciones,
  ingredientes: r.ingredientes.map(({ nombre, cantidad, unidad }) => ({ nombre, cantidad, unidad })), pasos: [...r.pasos],
  version: r.__v, comentarios: r.cuantos, media: media(r),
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

/** Un comentario por persona. La receta lleva la cuenta: las dos cosas, o ninguna. */
export async function comentar(m, id, { autor, texto: t, estrellas }) {
  if (!esId(id)) throw new NoExiste('Esa receta no existe');
  try {
    return await m.conexion.transaction(async (session) => {
      const [c] = await m.Comentario.create([{ receta: id, autor, texto: t, estrellas }], { session });
      // $inc, y no leer y sumar: pueden comentar muchas a la vez
      const suma = { $inc: { cuantos: 1, estrellas } }, sin = { session, timestamps: false };
      const { matchedCount } = await m.Receta.updateOne({ _id: id }, suma, sin);
      if (!matchedCount) throw new NoExiste('Esa receta no existe');
      return { id: texto(c._id), texto: c.texto, estrellas };
    });
  } catch (error) {
    if (error.code === 11000) throw new YaComentaste('Ya comentaste esta receta');
    throw error;
  }
}

/** Los comentarios, primero el último. `despues` es el id del último que viste. */
export async function comentarios(m, id, { cuantos = 20, despues } = {}) {
  if (!esId(id) || (despues && !esId(despues))) return [];
  const lista = await m.Comentario.find({ receta: id, ...(despues && { _id: { $lt: despues } }) })
    .sort({ _id: -1 }).limit(cuantos).populate('autor', 'nombre').lean();
  return lista.map((c) => ({ id: texto(c._id), autor: c.autor?.nombre ?? 'anónimo', texto: c.texto, estrellas: c.estrellas }));
}
