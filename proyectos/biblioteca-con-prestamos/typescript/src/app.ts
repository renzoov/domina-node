// Las rutas. Cada una saca lo que hace falta de la petición y llama a src/biblioteca.ts.
import express, { type ErrorRequestHandler, type Express, type Request, type RequestHandler } from 'express';
import pg from 'pg';
import { QueryFailedError, type DataSource } from 'typeorm';
import * as biblioteca from './biblioteca.ts';

type ConId = { id: string };

export function crearApp({ datos }: { datos: DataSource }): Express {
  const app = express();
  app.use(express.json());
  const usa = <Params>(hace: (req: Request<Params>) => Promise<unknown>): RequestHandler<Params> => async (req, res) => {
    const sale = await hace(req);
    if (sale === null) res.status(404).json({ error: 'No existe' });
    else res.json(sale);
  };
  // Un número de fuera puede ser cualquier cosa. Lo que no vale es 0, que no existe en ninguna tabla
  const n = (v: unknown) => (/^\d{1,9}$/.test(String(v)) ? Number(v) : 0);

  app.get('/libros', usa((req) => biblioteca.buscar(datos, String(req.query.q ?? ''))));
  app.post('/libros', usa((req) => biblioteca.alta(datos, req.body)));
  app.get('/libros/:id', usa<ConId>((req) => biblioteca.ficha(datos, n(req.params.id))));
  app.post('/libros/:id/ejemplares', usa<ConId>((req) => biblioteca.sumarEjemplar(datos, n(req.params.id), req.body.codigo)));
  app.post('/libros/:id/reservas', usa<ConId>((req) => biblioteca.reservar(datos, { libroId: n(req.params.id), lectorId: n(req.body.lectorId) })));
  app.post('/prestamos', usa((req) => biblioteca.prestar(datos, { codigo: String(req.body.codigo), lectorId: n(req.body.lectorId) })));
  app.post('/prestamos/:id/renovar', usa<ConId>((req) => biblioteca.renovar(datos, n(req.params.id))));
  app.post('/ejemplares/:codigo/devolver', usa<{ codigo: string }>((req) => biblioteca.devolver(datos, req.params.codigo)));
  app.get('/lectores/:id/historial', usa<ConId>((req) => biblioteca.historial(datos, n(req.params.id))));
  app.get('/informes/con-el-mismo', usa((req) => biblioteca.conElMismo(datos, n(req.query.dias) || 30)));
  app.get('/informes/mas-prestados', usa(() => biblioteca.masPrestados(datos, new Date(Date.now() - 365 * 86_400_000))));

  const alFallar: ErrorRequestHandler = (error: unknown, req, res, next) => {
    const di = (estado: number, mensaje: string) => { res.status(estado).json({ error: mensaje }); };
    if (error instanceof biblioteca.NoExiste) return di(404, error.message);
    if (error instanceof biblioteca.NoSePuede) return di(409, error.message);
    const deLaBase = error instanceof QueryFailedError ? error.driverError : null;
    if (deLaBase instanceof pg.DatabaseError && deLaBase.code === '23505') return di(409, 'Eso ya existe');
    console.error(error);
    di(500, 'Algo falló');
  };
  app.use(alFallar);
  return app;
}
