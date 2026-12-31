import express, { type ErrorRequestHandler, type Express, type Request, type RequestHandler, type Response } from 'express';
import type { Pool } from 'pg';
import { z } from 'zod';
import { documento } from './openapi.ts';
import { quienEs, type Persona } from './personas.ts';
import { ErrorApi, cancelar, libres, listar, mover, reservar, verUna, type Hueco } from './reservas.ts';

// Se come de 13:00 a 15:30 y se cena de 20:00 a 22:30, cada media hora. Con «as const», cada hora es un tipo
const HORAS = [
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
  '20:00', '20:30', '21:00', '21:30', '22:00', '22:30',
] as const;
const Cuando = { dia: z.iso.date(), hora: z.enum(HORAS) };
const Consulta = z.object({ ...Cuando, personas: z.coerce.number().int().min(1).max(6) });
const NuevaReserva = z.strictObject({ ...Cuando, personas: z.int().min(1).max(6) });
const Dia = z.object({ dia: z.iso.date().optional() });
const Reserva = z.object({ id: z.int(), mesa: z.int(), personas: z.int(), estado: z.enum(['activa', 'cancelada']), dia: z.iso.date(), hora: z.string(), hasta: z.string(), de: z.string() });

const relojDelRestaurante = () => new Date()
  .toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' }).replace(' ', 'T');

/** `ahora` da la hora del restaurante: 2026-03-09T12:00:00 */
export function crearApp({ db, ahora = relojDelRestaurante }: { db: Pool; ahora?: () => string }): Express {
  const app = express();
  app.use(express.json());

  // Entra algo desconocido y sale con el tipo del esquema. Así no se escriben los tipos dos veces
  const lee = <T>(esquema: z.ZodType<T>, datos: unknown): T => {
    const r = esquema.safeParse(datos ?? {});
    if (!r.success) throw new ErrorApi(400, 'datos_incorrectos', z.prettifyError(r.error));
    return r.data;
  };
  const leeReserva = (datos: unknown): Hueco => {
    const { dia, hora, personas } = lee(NuevaReserva, datos), inicio = `${dia}T${hora}:00`;
    if (inicio <= ahora()) throw new ErrorApi(400, 'pasado', 'Esa hora ya pasó');
    return { inicio, personas };
  };
  // Quien escribe una ruta recibe a la persona ya comprobada: no se puede olvidar
  type Hace<Params> = (req: Request<Params>, res: Response, persona: Persona) => Promise<unknown>;
  const conPersona = <Params = {}>(hace: Hace<Params>): RequestHandler<Params> => async (req, res) => {
    const persona = await quienEs(db, req.get('Authorization'));
    if (!persona) throw new ErrorApi(401, 'sin_token', 'Falta el token, o no vale');
    await hace(req, res, persona);
  };
  type ConId = { id: string };
  app.param('id', (req, res, next, id: string) => next(/^\d{1,9}$/.test(id) ? undefined : new ErrorApi(404, 'no_existe', 'Esa reserva no existe')));

  const api = documento({ Consulta, NuevaReserva, Reserva, Dia });
  app.get('/openapi.json', (req, res) => { res.json(api); });

  app.get('/disponibilidad', async (req, res) => {
    const { dia, hora, personas } = lee(Consulta, req.query);
    res.json(await libres(db, { inicio: `${dia}T${hora}:00`, personas }));
  });

  app.post('/reservas', conPersona(async (req, res, persona) => {
    const r = await reservar(db, leeReserva(req.body), persona);
    res.status(201).location(`/reservas/${r.id}`).json(r);
  }));
  app.get('/reservas', conPersona(async (req, res, persona) => res.json(await listar(db, persona, lee(Dia, req.query).dia))));
  app.get('/reservas/:id', conPersona<ConId>(async (req, res, persona) => res.json(await verUna(db, req.params.id, persona))));
  app.delete('/reservas/:id', conPersona<ConId>(async (req, res, persona) => {
    await cancelar(db, req.params.id, persona, ahora());
    res.status(204).end();
  }));
  app.put('/reservas/:id', conPersona<ConId>(async (req, res, persona) => res.json(await mover(db, req.params.id, leeReserva(req.body), persona))));

  app.use((req) => { throw new ErrorApi(404, 'no_existe', `No existe ${req.method} ${req.path}`); });
  const alFallar: ErrorRequestHandler = (error: unknown, req, res, next) => {
    const malJson = error instanceof Error && 'type' in error && error.type === 'entity.parse.failed';
    const previsto = malJson ? new ErrorApi(400, 'json_incorrecto', 'El JSON está mal escrito') : error;
    if (previsto instanceof ErrorApi) {
      res.status(previsto.estado).json({ error: { codigo: previsto.codigo, mensaje: previsto.message } });
      return;
    }
    console.error(error);
    res.status(500).json({ error: { codigo: 'interno', mensaje: 'Algo falló' } });
  };
  app.use(alFallar);
  return app;
}
