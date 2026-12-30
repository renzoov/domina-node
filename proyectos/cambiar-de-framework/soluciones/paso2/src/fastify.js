import Fastify from 'fastify';
import { ErrorApi, aRespuesta } from './servicio.js';

export function crearFastify({ servicio, viejo }) {
  const app = Fastify();

  // Lo que aún no está aquí lo atiende la app vieja. En onRequest, antes de que nadie lea el cuerpo
  app.addHook('onRequest', async (req, reply) => {
    if (!req.is404) return;
    reply.hijack();
    viejo(req.raw, reply.raw);
  });

  app.setErrorHandler((error, req, reply) => {
    const [estado, cuerpo] = aRespuesta(error);
    reply.code(estado).send(cuerpo);
  });

  app.get('/tareas', async (req) => servicio.listar(req.query));
  app.get('/tareas/:id', async (req) => servicio.ver(req.params.id));
  return app;
}
