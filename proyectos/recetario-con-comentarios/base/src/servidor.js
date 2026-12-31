// Enciende el recetario en http://localhost:3000. «npm start» pone la dirección de MongoDB en MONGODB_URI.
import { crearApp } from './app.js';
import { abrir } from './modelos.js';
import * as recetas from './recetas.js';

const modelos = await abrir(process.env.MONGODB_URI);
if (!(await modelos.Persona.exists({}))) await modelos.Persona.create([{ nombre: 'Ana' }, { nombre: 'Luis' }, { nombre: 'Eva' }]);
// En cuanto escribas crear(), aparecen unas recetas
if (recetas.crear && modelos.Receta && !(await modelos.Receta.exists({}))) {
  const [ana, luis, eva] = await modelos.Persona.find().sort('_id');
  await recetas.crear(modelos, {
    titulo: 'Arroz con tomate', autor: ana._id, raciones: 2,
    ingredientes: [{ nombre: 'arroz', cantidad: 200, unidad: 'g' }, { nombre: 'tomate', cantidad: 3 }, { nombre: 'aceite', cantidad: 2, unidad: 'cucharada' }],
    pasos: ['Sofríe el tomate picado hasta que pierda el agua.', 'Añade el arroz y dale dos vueltas.', 'Cubre con el doble de agua y espera 18 minutos.'],
  });
  await recetas.crear(modelos, {
    titulo: 'Tortilla de patatas', autor: luis._id, raciones: 4,
    ingredientes: [{ nombre: 'huevo', cantidad: 6 }, { nombre: 'patata', cantidad: 800, unidad: 'g' }, { nombre: 'cebolla', cantidad: 1 }, { nombre: 'aceite', cantidad: 200, unidad: 'ml' }],
    pasos: ['Fríe la patata y la cebolla, a fuego bajo.', 'Escúrrelas y mézclalas con el huevo batido.', 'Cuájala por un lado, dale la vuelta y termina.'],
  });
  await recetas.crear(modelos, {
    titulo: 'Crema de calabaza', autor: eva._id, raciones: 4,
    ingredientes: [{ nombre: 'calabaza', cantidad: 1000, unidad: 'g' }, { nombre: 'patata', cantidad: 200, unidad: 'g' }, { nombre: 'cebolla', cantidad: 1 }],
    pasos: ['Asa la calabaza 40 minutos.', 'Cuece la patata con la cebolla.', 'Tritura todo con un poco del agua de cocer.'],
  });
}
crearApp({ modelos }).listen(3000, () => console.log('Abre http://localhost:3000'));
