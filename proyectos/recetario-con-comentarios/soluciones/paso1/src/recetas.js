// Todo lo que se puede hacer con las recetas. Cada función recibe primero lo que devuelve abrir().
import mongoose from 'mongoose';

const esId = (id) => mongoose.isValidObjectId(id);
const texto = (x) => String(x);

const publica = (r) => ({
  id: texto(r._id), titulo: r.titulo, autor: r.autor?.nombre ?? 'anónimo', raciones: r.raciones,
  ingredientes: r.ingredientes.map(({ nombre, cantidad, unidad }) => ({ nombre, cantidad, unidad })), pasos: [...r.pasos],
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
