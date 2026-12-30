// La API de tareas, en http://localhost:3000/tareas. Para escribir hace falta la cabecera X-Clave: secreta
import { crearExpress } from './express.js';
import { crearFastify } from './fastify.js';
import { crearServicio } from './servicio.js';

const servicio = crearServicio();
await crearFastify({ servicio, viejo: crearExpress({ servicio }) }).listen({ port: 3000 });
console.log('Fastify delante y Express detrás, en http://localhost:3000/tareas');
