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
  ultimos: r.ultimos.map(({ nombre, texto: t, creado }) => ({ nombre, texto: t, creado })),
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

/** Todo lo que hay que comprar para cocinar varias recetas, sumado. */
export async function compra(m, pide) {
  if (!pide.every((x) => esId(x.receta))) throw new NoExiste('Una de esas recetas no existe');
  const ids = [...new Set(pide.map((x) => texto(x.receta)))];
  const lista = ids.length ? await m.Receta.find({ _id: { $in: ids } }, 'raciones ingredientes').lean() : [];
  const porId = new Map(lista.map((r) => [texto(r._id), r])), suma = new Map();
  for (const { receta, raciones } of pide) {
    const r = porId.get(texto(receta));
    if (!r) throw new NoExiste('Una de esas recetas no existe');
    for (const { nombre, cantidad, unidad } of r.ingredientes) {
      const clave = JSON.stringify([nombre, unidad]), va = suma.get(clave) ?? { nombre, cantidad: 0, unidad };
      va.cantidad += (cantidad * (raciones ?? r.raciones)) / r.raciones;
      suma.set(clave, va);
    }
  }
  return [...suma.values()]
    .map((i) => ({ ...i, cantidad: Math.round(i.cantidad * 100) / 100 }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es') || a.unidad.localeCompare(b.unidad));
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
      const quien = await m.Persona.findById(autor).session(session).lean();
      const nuevo = { nombre: quien?.nombre ?? 'anónimo', texto: c.texto, creado: c.creado };
      // Los tres últimos van también dentro de la receta: es lo que enseña la portada
      const { matchedCount } = await m.Receta.updateOne({ _id: id }, {
        $inc: { cuantos: 1, estrellas },
        $push: { ultimos: { $each: [nuevo], $position: 0, $slice: 3 } },
      }, { session, timestamps: false });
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

/** Busca por palabras, en el título y en los ingredientes. Primero, lo que más se parece. */
export async function buscar(m, palabras) {
  if (typeof palabras !== 'string' || !palabras.trim()) return [];
  const parecido = { $meta: 'textScore' };
  const lista = await m.Receta.find({ $text: { $search: palabras } }, { titulo: 1, parecido })
    .sort({ parecido, _id: 1 }).limit(20).lean();
  return lista.map((r) => ({ id: texto(r._id), titulo: r.titulo }));
}

/** Qué puedes cocinar con lo que tienes, y qué te falta (hasta `faltan` cosas). */
export async function conLoQueTengo(m, tengo, { faltan = 2 } = {}) {
  const casa = tengo.map((x) => x.trim().toLowerCase());
  const lista = await m.Receta.aggregate([
    { $match: { 'ingredientes.nombre': { $in: casa } } },                       // usa el índice, y descarta casi todo
    { $project: { titulo: 1, falta: { $setDifference: ['$ingredientes.nombre', casa] } } },
    { $match: { $expr: { $lte: [{ $size: '$falta' }, faltan] } } },
    { $sort: { titulo: 1 } },
  ]);
  return lista.map((r) => ({ id: texto(r._id), titulo: r.titulo, falta: r.falta.sort() }))
    .sort((a, b) => a.falta.length - b.falta.length);
}

/** Las mejores, con sus tres últimos comentarios. Una sola consulta. */
export async function portada(m, { minimo = 3, cuantas = 10 } = {}) {
  const lista = await m.Receta.aggregate([
    { $match: { cuantos: { $gte: minimo } } },
    { $set: { nota: { $divide: ['$estrellas', '$cuantos'] } } },
    { $sort: { nota: -1, cuantos: -1, titulo: 1 } },
    { $limit: cuantas },
    { $project: { titulo: 1, cuantos: 1, estrellas: 1, ultimos: 1 } },
  ]);
  return lista.map((r) => ({ id: texto(r._id), titulo: r.titulo, comentarios: r.cuantos, media: media(r), ultimos: r.ultimos.map((c) => `${c.nombre}: ${c.texto}`) }));
}

/** Borra la receta y sus comentarios. MongoDB no lo hace por ti. */
export async function borrar(m, id) {
  if (!esId(id)) return false;
  return m.conexion.transaction(async (session) => {
    const { deletedCount } = await m.Receta.deleteOne({ _id: id }, { session });
    await m.Comentario.deleteMany({ receta: id }, { session });
    return deletedCount === 1;
  });
}
