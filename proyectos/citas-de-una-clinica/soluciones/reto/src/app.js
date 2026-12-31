// Las rutas. Ya están todas: llaman a src/clinica.js, y lo que aún no has escrito responde 501.
import express from 'express';
import * as clinica from './clinica.js';

const ESTADOS = { SequelizeValidationError: 400, NoExiste: 404, Ocupada: 409, NoSePuede: 409 };

export function crearApp({ modelos }) {
  const app = express();
  app.use(express.static('public'));                  // la página, ya hecha
  app.use(express.json());
  const usa = (nombre, args, listo = (x) => x ?? { listo: true }) => async (req, res) => {
    if (!modelos.Cita) return res.status(501).json({ error: 'Faltan los modelos: son el paso 1' });
    if (!clinica[nombre]) return res.status(501).json({ error: `Falta escribir ${nombre}()` });
    res.json(listo(await clinica[nombre](modelos, ...args(req))));
  };
  const n = (v) => (/^\d{1,9}$/.test(v) ? Number(v) : 0), dia = (req) => (/^\d{4}-\d\d-\d\d$/.test(req.query.dia) ? req.query.dia : new Date().toISOString().slice(0, 10));

  app.get('/nombres', async (req, res) => {
    if (!modelos.Paciente) return res.status(501).json({ error: 'Faltan los modelos: son el paso 1' });
    const [medicos, pacientes] = await Promise.all([
      modelos.Medico.findAll({ attributes: ['id', 'nombre', 'especialidad'], where: { activo: true }, order: ['id'] }),
      modelos.Paciente.findAll({ attributes: ['id', 'nombre'], order: ['nombre'] }),
    ]);
    res.json({ medicos, pacientes });
  });
  app.get('/agenda', usa('agenda', (req) => [dia(req)]));
  app.get('/medicos', usa('porMedico', (req) => [dia(req)]));
  app.get('/medicos/:id/libres', usa('libres', (req) => [n(req.params.id), dia(req)]));
  app.post('/medicos/:id/enfermo', usa('cancelarDia', (req) => [n(req.params.id), dia(req)], (avisar) => ({ avisar })));
  app.post('/citas', usa('pedir', (req) => [req.body], (id) => ({ id })));
  app.put('/citas/:id/estado', usa('cambiar', (req) => [n(req.params.id), req.body.estado]));
  app.put('/citas/:id/hora', usa('mover', (req) => [n(req.params.id), req.body]));
  app.get('/citas/:id/historia', usa('historia', (req) => [n(req.params.id)]));
  app.get('/informes/resumen', usa('resumen', (req) => [{ desde: req.query.desde ?? '2000-01-01', hasta: req.query.hasta ?? '2100-01-01' }]));
  app.get('/informes/faltas', usa('faltones', () => []));

  app.use((error, req, res, next) => {
    const estado = ESTADOS[error.name] ?? ESTADOS[error.constructor.name] ?? 500;
    if (estado === 500) console.error(error);
    res.status(estado).json({ error: estado === 500 ? 'Algo falló' : error.errors?.map((e) => e.message) ?? error.message });
  });
  return app;
}
