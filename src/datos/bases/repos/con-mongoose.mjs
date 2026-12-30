import mongoose from 'mongoose';
const { Schema } = mongoose;

export async function abrir(mirar = () => {}) {
  const db = await mongoose.createConnection(process.env.MONGODB_URI, { autoIndex: false }).asPromise();
  db.set('debug', (coleccion, operacion, ...datos) => mirar(`${coleccion}.${operacion}(${JSON.stringify(datos[0])})`));
  db.model('Persona', new Schema({ _id: Number, nombre: String }), 'personas');
  const Nota = db.model('Nota', new Schema({
    _id: Number, texto: { type: String, required: true }, hecha: { type: Boolean, default: false },
    etiquetas: [String], persona: { type: Number, ref: 'Persona' },
  }, { versionKey: false }), 'notas');
  return {
    async listar({ hecha, etiqueta } = {}) {
      const filtro = { ...(hecha !== undefined && { hecha }), ...(etiqueta && { etiquetas: etiqueta }) };
      const filas = await Nota.find(filtro).sort('_id').populate('persona', 'nombre').lean();
      return filas.map((n) => ({ id: n._id, texto: n.texto, persona: n.persona?.nombre ?? null, etiquetas: n.etiquetas.toSorted() }));
    },
    async crear({ texto, personaId }) {
      const ultima = await Nota.findOne().sort('-_id').select('_id').lean();      // solo en este ejemplo: usa un ObjectId
      const { _id } = await Nota.create({ _id: (ultima?._id ?? 0) + 1, texto, persona: personaId });
      return _id;
    },
    cerrar: () => db.close(),
  };
}
