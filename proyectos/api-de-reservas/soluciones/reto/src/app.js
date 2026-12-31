import express from 'express';
import { z } from 'zod';
import { quienEs } from './personas.js';
import { documento } from './openapi.js';
import { ErrorApi, cancelar, esperar, libres, listar, mover, reservar, verUna } from './reservas.js';

// Se come de 13:00 a 15:30 y se cena de 20:00 a 22:30, cada media hora
const HORAS = [
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
  '20:00', '20:30', '21:00', '21:30', '22:00', '22:30',
];
const Cuando = { dia: z.iso.date(), hora: z.enum(HORAS) };
const Consulta = z.object({ ...Cuando, personas: z.coerce.number().int().min(1).max(6) });
const NuevaReserva = z.strictObject({ ...Cuando, personas: z.int().min(1).max(6) });
const Dia = z.object({ dia: z.iso.date().optional() });
const Reserva = z.object({ id: z.int(), mesa: z.int(), personas: z.int(), estado: z.enum(['activa', 'cancelada']), dia: z.iso.date(), hora: z.string(), hasta: z.string(), de: z.string() });

const relojDelRestaurante = () => new Date()
  .toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' }).replace(' ', 'T');

/** `ahora` da la hora del restaurante: 2026-03-09T12:00:00 */
export function crearApp({ db, ahora = relojDelRestaurante }) {
  const app = express();
  app.use(express.json());

  const lee = (esquema, datos) => {
    const r = esquema.safeParse(datos ?? {});
    if (!r.success) throw new ErrorApi(400, 'datos_incorrectos', z.prettifyError(r.error));
    return r.data;
  };
  const leeReserva = (datos) => {
    const { dia, hora, personas } = lee(NuevaReserva, datos), inicio = `${dia}T${hora}:00`;
    if (inicio <= ahora()) throw new ErrorApi(400, 'pasado', 'Esa hora ya pasó');
    return { inicio, personas };
  };
  const exigePersona = async (req, res, next) => {
    req.persona = await quienEs(db, req.get('Authorization'));
    if (!req.persona) throw new ErrorApi(401, 'sin_token', 'Falta el token, o no vale');
    next();
  };
  app.param('id', (req, res, next, id) => next(/^\d{1,9}$/.test(id) ? undefined : new ErrorApi(404, 'no_existe', 'Esa reserva no existe')));

  const api = documento({ Consulta, NuevaReserva, Reserva, Dia });
  app.get('/openapi.json', (req, res) => res.json(api));

  app.get('/disponibilidad', async (req, res) => {
    const { dia, hora, personas } = lee(Consulta, req.query);
    res.json(await libres(db, { inicio: `${dia}T${hora}:00`, personas }));
  });

  app.post('/reservas', exigePersona, async (req, res) => {
    const r = await reservar(db, leeReserva(req.body), req.persona);
    res.status(201).location(`/reservas/${r.id}`).json(r);
  });
  app.post('/espera', exigePersona, async (req, res) => {
    res.status(201).json(await esperar(db, leeReserva(req.body), req.persona));
  });
  app.get('/reservas', exigePersona, async (req, res) => res.json(await listar(db, req.persona, lee(Dia, req.query).dia)));
  app.get('/reservas/:id', exigePersona, async (req, res) => res.json(await verUna(db, req.params.id, req.persona)));
  app.delete('/reservas/:id', exigePersona, async (req, res) => {
    await cancelar(db, req.params.id, req.persona, ahora());
    res.status(204).end();
  });
  app.put('/reservas/:id', exigePersona, async (req, res) => res.json(await mover(db, req.params.id, leeReserva(req.body), req.persona)));

  app.use((req) => { throw new ErrorApi(404, 'no_existe', `No existe ${req.method} ${req.path}`); });
  app.use((error, req, res, next) => {
    if (error.type === 'entity.parse.failed') error = new ErrorApi(400, 'json_incorrecto', 'El JSON está mal escrito');
    if (error instanceof ErrorApi) return res.status(error.estado).json({ error: { codigo: error.codigo, mensaje: error.message } });
    console.error(error);
    res.status(500).json({ error: { codigo: 'interno', mensaje: 'Algo falló' } });
  });
  return app;
}
