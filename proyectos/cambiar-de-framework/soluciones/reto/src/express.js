// Express, y nada más que Express: traduce peticiones a llamadas del servicio.
import express from 'express';
import { ErrorApi, aRespuesta, exigeClave } from './servicio.js';

export function crearExpress({ servicio }) {
  const app = express();
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    exigeClave(req.method, req.get('X-Clave'));
    if (['POST', 'PATCH'].includes(req.method) && !req.is('application/json')) {
      throw new ErrorApi(415, 'tipo', 'El cuerpo debe ser application/json');
    }
    next();
  });
  app.use(express.json({ limit: '100kb', strict: false }));

  app.get('/tareas', (req, res) => res.json(servicio.listar(req.query)));
  app.get('/tareas/:id', (req, res) => res.json(servicio.ver(req.params.id)));
  app.post('/tareas', (req, res) => {
    const t = servicio.crear(req.body);
    res.status(201).location(`/tareas/${t.id}`).json(t);
  });
  app.patch('/tareas/:id', (req, res) => res.json(servicio.cambiar(req.params.id, req.body)));
  app.delete('/tareas', (req, res) => res.json(servicio.borrarHechas(req.query)));
  app.delete('/tareas/:id', (req, res) => {
    servicio.borrar(req.params.id);
    res.status(204).end();
  });

  app.use((req) => { throw new ErrorApi(404, 'no_existe', `No existe ${req.method} ${req.path}`); });
  app.use((error, req, res, next) => {
    if (error.type === 'entity.too.large') error = new ErrorApi(413, 'muy_grande', 'El cuerpo pasa de 100 KB');
    else if (error.status === 400) error = new ErrorApi(400, 'json_incorrecto', 'El JSON está mal escrito');
    const [estado, cuerpo] = aRespuesta(error);
    res.status(estado).json(cuerpo);
  });
  return app;
}
