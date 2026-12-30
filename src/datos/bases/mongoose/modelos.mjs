import mongoose from 'mongoose';
const { Schema, model } = mongoose;

// Enseña cada operación que sale hacia MongoDB
mongoose.set('debug', (coleccion, operacion, ...datos) => console.log(`Mongo: ${coleccion}.${operacion}(${datos.slice(0, 2).map((d) => JSON.stringify(d, (k, v) => (k === 'session' ? undefined : v))).join(', ')})`));
mongoose.set('autoIndex', false);

export const Persona = model('Persona', new Schema({
  _id: Number,
  nombre: { type: String, required: true },
  correo: { type: String, required: true, unique: true },
}, { versionKey: false }), 'personas');

export const Nota = model('Nota', new Schema({
  _id: Number,
  texto: { type: String, required: true },
  hecha: { type: Boolean, default: false },
  etiquetas: [String],
  creada: { type: Date, default: Date.now },
  persona: { type: Number, ref: 'Persona' },
}, { versionKey: false }), 'notas');

await mongoose.connect(process.env.MONGODB_URI);
export const cerrar = () => mongoose.disconnect();
