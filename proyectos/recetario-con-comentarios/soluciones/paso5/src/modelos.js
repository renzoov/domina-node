// Los modelos, y la conexión. abrir(url) devuelve { conexion, Persona, Receta… }
import mongoose from 'mongoose';

const { Schema } = mongoose;
mongoose.set('strictQuery', 'throw');               // un campo mal escrito en un filtro es un error, no «nada»

const persona = new Schema({ nombre: { type: String, required: true, trim: true } });

const ingrediente = new Schema({
  nombre: { type: String, required: [true, 'falta el ingrediente'], trim: true, lowercase: true },
  cantidad: {
    type: Number, required: [true, 'falta la cantidad'], min: [0.01, 'la cantidad no vale'],
  },
  unidad: {
    type: String, default: 'unidad',
    enum: { values: ['g', 'ml', 'unidad', 'cucharada'], message: '{VALUE} no es una unidad' },
  },
}, { _id: false });

const receta = new Schema({
  titulo: { type: String, required: [true, 'falta el título'], trim: true, maxlength: [100, 'el título es muy largo'] },
  autor: { type: Schema.Types.ObjectId, ref: 'Persona', required: true },
  raciones: { type: Number, default: 4, min: [1, 'al menos una ración'] },
  ingredientes: { type: [ingrediente], validate: [(l) => l.length > 0, 'faltan los ingredientes'] },
  pasos: { type: [{ type: String, trim: true }], validate: [(l) => l.length > 0, 'faltan los pasos'] },
  // Un resumen de los comentarios: enseñar la receta no obliga a contarlos
  cuantos: { type: Number, default: 0 },
  estrellas: { type: Number, default: 0 },           // la suma; la media se calcula al leer
  ultimos: [{ _id: false, nombre: String, texto: String, creado: Date }],
}, { timestamps: { createdAt: 'creada', updatedAt: 'cambiada' }, optimisticConcurrency: true });
receta.index({ 'ingredientes.nombre': 1 });
receta.index({ titulo: 'text', 'ingredientes.nombre': 'text' }, { default_language: 'spanish', weights: { titulo: 5 } });

// Los comentarios pueden ser miles: van en su colección, y cada uno sabe de qué receta es
const comentario = new Schema({
  receta: { type: Schema.Types.ObjectId, ref: 'Receta', required: true },
  autor: { type: Schema.Types.ObjectId, ref: 'Persona', required: true },
  texto: { type: String, required: [true, 'falta el texto'], trim: true, maxlength: [1000, 'el comentario es muy largo'] },
  estrellas: { type: Number, required: [true, 'faltan las estrellas'], enum: { values: [1, 2, 3, 4, 5], message: 'de 1 a 5 estrellas' } },
}, { timestamps: { createdAt: 'creado', updatedAt: false } });
comentario.index({ receta: 1, _id: -1 });
comentario.index({ receta: 1, autor: 1 }, { unique: true });      // uno por persona

export async function abrir(url) {
  const conexion = await mongoose.createConnection(url).asPromise();
  const modelos = {
    Persona: conexion.model('Persona', persona, 'personas'),
    Receta: conexion.model('Receta', receta, 'recetas'),
    Comentario: conexion.model('Comentario', comentario, 'comentarios'),
  };
  await Promise.all(Object.values(modelos).map((m) => m.init()));   // espera a que estén los índices
  return { conexion, ...modelos };
}
