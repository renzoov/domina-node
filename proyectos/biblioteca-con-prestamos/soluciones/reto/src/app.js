// Las rutas. Ya están todas: llaman a src/biblioteca.js, y lo que aún no has escrito responde 501.
import express from 'express';
import * as biblioteca from './biblioteca.js';

const ESTADOS = { NoExiste: 404, NoSePuede: 409 };

export function crearApp({ datos }) {
  const app = express();
  app.use(express.json());
  const usa = (nombre, args) => async (req, res) => {
    if (!biblioteca[nombre]) return res.status(501).json({ error: `Falta escribir ${nombre}()` });
    const sale = await biblioteca[nombre](datos, ...args(req));
    sale === null ? res.status(404).json({ error: 'No existe' }) : res.json(sale);
  };
  const n = (v) => (/^\d{1,9}$/.test(v) ? Number(v) : 0);

  app.get('/libros', usa('buscar', (req) => [String(req.query.q ?? '')]));
  app.post('/libros', usa('alta', (req) => [req.body]));
  app.get('/libros/:id', usa('ficha', (req) => [n(req.params.id)]));
  app.post('/libros/:id/ejemplares', usa('sumarEjemplar', (req) => [n(req.params.id), req.body.codigo]));
  app.post('/libros/:id/reservas', usa('reservar', (req) => [{ libroId: n(req.params.id), lectorId: n(req.body.lectorId) }]));
  app.post('/reservas/caducar', usa('caducar', () => []));
  app.post('/prestamos', usa('prestar', (req) => [{ codigo: String(req.body.codigo), lectorId: n(req.body.lectorId) }]));
  app.post('/prestamos/:id/renovar', usa('renovar', (req) => [n(req.params.id)]));
  app.post('/ejemplares/:codigo/devolver', usa('devolver', (req) => [req.params.codigo]));
  app.get('/lectores/:id/historial', usa('historial', (req) => [n(req.params.id)]));
  app.get('/informes/con-el-mismo', usa('conElMismo', (req) => [n(req.query.dias) || 30]));
  app.get('/informes/mas-prestados', usa('masPrestados', () => [new Date(Date.now() - 365 * 86_400_000)]));

  app.use((error, req, res, next) => {
    const repetido = error.driverError?.code === '23505';
    const estado = ESTADOS[error.constructor.name] ?? (repetido ? 409 : 500);
    if (estado === 500) console.error(error);
    res.status(estado).json({ error: estado === 500 ? 'Algo falló' : repetido ? 'Eso ya existe' : error.message });
  });
  return app;
}
