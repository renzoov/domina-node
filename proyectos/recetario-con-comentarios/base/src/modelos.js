// Los modelos, y la conexión. abrir(url) devuelve { conexion, Persona, Receta… }
import mongoose from 'mongoose';

const { Schema } = mongoose;
mongoose.set('strictQuery', 'throw');               // un campo mal escrito en un filtro es un error, no «nada»

const persona = new Schema({ nombre: { type: String, required: true, trim: true } });

export async function abrir(url) {
  const conexion = await mongoose.createConnection(url).asPromise();
  const modelos = {
    Persona: conexion.model('Persona', persona, 'personas'),
  };
  await Promise.all(Object.values(modelos).map((m) => m.init()));   // espera a que estén los índices
  return { conexion, ...modelos };
}
