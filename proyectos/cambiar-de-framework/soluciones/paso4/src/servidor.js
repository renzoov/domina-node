// La API de tareas, en http://localhost:3000/tareas. Para escribir hace falta la cabecera X-Clave: secreta
import { crearFastify } from './fastify.js';
import { crearServicio } from './servicio.js';

await crearFastify({ servicio: crearServicio() }).listen({ port: 3000 });
console.log('Con Fastify, en http://localhost:3000/tareas');
