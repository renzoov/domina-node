// Las rutas. Ya están todas: cada petición tiene su em y su transacción. Lo que aún no has escrito responde 501.
import express from 'express';
import { Persona } from './entidades.js';
import * as tablero from './tablero.js';

const ESTADOS = { NoExiste: 404, NoSePuede: 409 };

export function crearApp({ orm }) {
  const app = express();
  app.use(express.static('public'));                  // la página, ya hecha
  app.use(express.json());
  // Al terminar bien, transactional() hace flush y confirma. Si algo lanza, deshace
  const usa = (nombre, args, forma = (x) => x) => async (req, res) => {
    if (!tablero[nombre]) return res.status(501).json({ error: `Falta escribir ${nombre}()` });
    const sale = await orm.em.fork().transactional(async (em) => { const x = await tablero[nombre](em, ...args(req)); await em.flush(); return x && forma(x); });
    sale === null ? res.status(404).json({ error: 'No existe' }) : res.json(sale);
  };
  const n = (v) => (/^\d{1,9}$/.test(v) ? Number(v) : 0), conId = ({ id }) => ({ id });

  app.get('/personas', async (req, res) => res.json(await orm.em.fork().find(Persona, {}, { orderBy: { nombre: 'asc' } })));
  app.post('/equipos', usa('crearEquipo', (req) => [req.body], conId));
  app.get('/equipos/:id/carga', usa('carga', (req) => [n(req.params.id)]));
  app.post('/proyectos', usa('crearProyecto', (req) => [req.body], conId));
  app.get('/personas/:id/proyectos', usa('misProyectos', (req) => [n(req.params.id)]));
  app.get('/proyectos/:id', usa('tablero', (req) => [n(req.params.id)]));
  app.patch('/proyectos/:id', usa('aplicar', (req) => [n(req.params.id), req.body], (hechos) => ({ hechos })));
  app.post('/tareas', usa('crearTarea', (req) => [req.body], conId));
  app.post('/tareas/:id/mover', usa('mover', (req) => [n(req.params.id), req.body], conId));
  app.post('/tareas/:id/comentarios', usa('comentar', (req) => [n(req.params.id), req.body], conId));
  app.get('/tareas/:id/comentarios', usa('comentarios', (req) => [n(req.params.id)]));
  app.get('/tareas/:id/historial', usa('historial', (req) => [n(req.params.id)]));

  app.use((error, req, res, next) => {
    const estado = ESTADOS[error.constructor.name] ?? 500;
    if (estado === 500) console.error(error);
    res.status(estado).json({ error: estado === 500 ? 'Algo falló' : error.message });
  });
  return app;
}
