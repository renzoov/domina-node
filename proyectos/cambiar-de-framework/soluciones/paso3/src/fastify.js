import Fastify from 'fastify';
import { ErrorApi, aRespuesta, exigeClave } from './servicio.js';

// Los nombres que Fastify da a sus errores, y los que promete esta API
const SUYOS = {
  FST_ERR_CTP_BODY_TOO_LARGE: () => new ErrorApi(413, 'muy_grande', 'El cuerpo pasa de 100 KB'),
  FST_ERR_CTP_INVALID_MEDIA_TYPE: () => new ErrorApi(415, 'tipo', 'El cuerpo debe ser application/json'),
  FST_ERR_CTP_INVALID_JSON_BODY: () => new ErrorApi(400, 'json_incorrecto', 'El JSON está mal escrito'),
  FST_ERR_CTP_EMPTY_JSON_BODY: () => new ErrorApi(400, 'datos_incorrectos', 'Falta el cuerpo'),
};

export function crearFastify({ servicio, viejo }) {
  const app = Fastify({ bodyLimit: 100 * 1024 });

  // Lo que aún no está aquí lo atiende la app vieja. En onRequest, antes de que nadie lea el cuerpo
  app.addHook('onRequest', async (req, reply) => {
    if (!req.is404) return;
    reply.hijack();
    viejo(req.raw, reply.raw);
  });
  app.addHook('onRequest', async (req) => exigeClave(req.method, req.headers['x-clave']));
  app.removeContentTypeParser('text/plain');            // sin esto, aceptaría texto
  app.addHook('preValidation', async (req) => {          // un POST sin cuerpo no trae tipo, y nadie se queja
    if (['POST', 'PATCH'].includes(req.method) && !req.headers['content-type']) {
      throw new ErrorApi(415, 'tipo', 'El cuerpo debe ser application/json');
    }
  });

  app.setErrorHandler((error, req, reply) => {
    const [estado, cuerpo] = aRespuesta(SUYOS[error.code]?.() ?? error);
    reply.code(estado).send(cuerpo);
  });

  app.get('/tareas', async (req) => servicio.listar(req.query));
  app.get('/tareas/:id', async (req) => servicio.ver(req.params.id));
  app.post('/tareas', async (req, reply) => {
    const t = servicio.crear(req.body);
    reply.code(201).header('Location', `/tareas/${t.id}`);
    return t;
  });
  app.patch('/tareas/:id', async (req) => servicio.cambiar(req.params.id, req.body));
  app.delete('/tareas/:id', async (req, reply) => {
    servicio.borrar(req.params.id);
    return reply.code(204).send();
  });
  return app;
}
