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
}, { timestamps: { createdAt: 'creada', updatedAt: 'cambiada' }, optimisticConcurrency: true });

export async function abrir(url) {
  const conexion = await mongoose.createConnection(url).asPromise();
  const modelos = {
    Persona: conexion.model('Persona', persona, 'personas'),
    Receta: conexion.model('Receta', receta, 'recetas'),
  };
  await Promise.all(Object.values(modelos).map((m) => m.init()));   // espera a que estén los índices
  return { conexion, ...modelos };
}
