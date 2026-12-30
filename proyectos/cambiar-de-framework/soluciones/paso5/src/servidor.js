// La API de tareas, en http://localhost:3000/tareas. Para escribir hace falta la cabecera X-Clave: secreta
// CON=hono npm start la enciende con Hono
import { serve } from '@hono/node-server';
import { crearFastify } from './fastify.js';
import { crearHono } from './hono.js';
import { crearServicio } from './servicio.js';

const servicio = crearServicio();
if (process.env.CON === 'hono') serve({ fetch: crearHono({ servicio }).fetch, port: 3000 });
else await crearFastify({ servicio }).listen({ port: 3000 });
console.log(`Con ${process.env.CON === 'hono' ? 'Hono' : 'Fastify'}, en http://localhost:3000/tareas`);
