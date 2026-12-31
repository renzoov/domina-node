import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { ErrorApi, aRespuesta, exigeClave } from './servicio.js';

const lee = (c) => c.req.json().catch(() => {
  throw new ErrorApi(400, 'json_incorrecto', 'El JSON está mal escrito');
});

export function crearHono({ servicio }) {
  const app = new Hono();

  app.use(async (c, sigue) => {
    exigeClave(c.req.method, c.req.header('X-Clave'));
    const esJson = /^application\/json\b/i.test(c.req.header('Content-Type') ?? '');
    if (['POST', 'PATCH'].includes(c.req.method) && !esJson) {
      throw new ErrorApi(415, 'tipo', 'El cuerpo debe ser application/json');
    }
    await sigue();
  });
  const muyGrande = () => { throw new ErrorApi(413, 'muy_grande', 'El cuerpo pasa de 100 KB'); };
  app.use(bodyLimit({ maxSize: 100 * 1024, onError: muyGrande }));

  app.get('/tareas', (c) => c.json(servicio.listar(c.req.query())));
  app.get('/tareas/:id', (c) => c.json(servicio.ver(c.req.param('id'))));
  app.post('/tareas', async (c) => {
    const t = servicio.crear(await lee(c));
    return c.json(t, 201, { Location: `/tareas/${t.id}` });
  });
  app.patch('/tareas/:id', async (c) => c.json(servicio.cambiar(c.req.param('id'), await lee(c))));
  app.delete('/tareas', (c) => c.json(servicio.borrarHechas(c.req.query())));
  app.delete('/tareas/:id', (c) => {
    servicio.borrar(c.req.param('id'));
    return c.body(null, 204);
  });

  app.notFound((c) => { throw new ErrorApi(404, 'no_existe', `No existe ${c.req.method} ${c.req.path}`); });
  app.onError((error, c) => {
    const [estado, cuerpo] = aRespuesta(error);
    return c.json(cuerpo, estado);
  });
  return app;
}
