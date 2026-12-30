// Enciende el recetario en http://localhost:3000. «npm start» pone la dirección de MongoDB en MONGODB_URI.
import { crearApp } from './app.js';
import { abrir } from './modelos.js';
import * as recetas from './recetas.js';

const modelos = await abrir(process.env.MONGODB_URI);
if (!(await modelos.Persona.exists({}))) {
  const [ana] = await modelos.Persona.create([{ nombre: 'Ana' }, { nombre: 'Luis' }, { nombre: 'Eva' }]);
  if (recetas.crear) {
    await recetas.crear(modelos, { titulo: 'Arroz con tomate', autor: ana._id, raciones: 2, ingredientes: [{ nombre: 'arroz', cantidad: 200, unidad: 'g' }, { nombre: 'tomate', cantidad: 3 }], pasos: ['Sofríe el tomate.', 'Añade el arroz y el agua.', 'Espera 18 minutos.'] });
  }
}
crearApp({ modelos }).listen(3000, () => console.log('Abre http://localhost:3000/personas'));
