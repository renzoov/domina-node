// Las rutas. Cada una saca lo que hace falta de la petición y llama a src/inventario.ts.
import express, { type ErrorRequestHandler, type Express, type Request, type RequestHandler } from 'express';
import type { Conexion } from './db.ts';
import { ErrorTienda } from './errores.ts';
import * as inventario from './inventario.ts';

type ConSku = { sku: string };

export function crearApp({ db }: { db: Conexion }): Express {
  const app = express();
  app.use(express.json());
  // `Params` son los trozos de la dirección que empiezan por dos puntos
  const usa = <Params>(hace: (req: Request<Params>) => Promise<unknown>, estado = 200): RequestHandler<Params> => (
    async (req, res) => { res.status(estado).json(await hace(req)); });

  app.put('/productos/:sku', usa<ConSku>((req) => inventario.alta(db, { ...req.body, sku: req.params.sku })));
  app.get('/productos/:sku', usa<ConSku>((req) => inventario.ver(db, req.params.sku)));
  app.get('/productos/:sku/historial', usa<ConSku>((req) => inventario.historial(db, req.params.sku)));
  app.post('/productos/:sku/compras', usa<ConSku>((req) => inventario.comprar(db, req.params.sku, req.body.cantidad)));
  app.post('/productos/:sku/recuento', usa<ConSku>((req) => inventario.contar(db, req.params.sku, req.body.contado)));
  app.post('/ventas', usa((req) => inventario.vender(db, req.body.lineas), 201));
  app.post('/ventas/:id/devoluciones', usa<{ id: string }>((req) => inventario.devolver(db, Number(req.params.id), req.body.lineas)));
  app.get('/informes/reponer', usa(() => inventario.porReponer(db)));
  app.get('/informes/vendidos', usa((req) => inventario.masVendidos(db, { desde: String(req.query.desde ?? '2000-01-01'), hasta: String(req.query.hasta ?? '2100-01-01') })));
  app.get('/informes/descuadres', usa(() => inventario.descuadres(db)));

  const alFallar: ErrorRequestHandler = (error: unknown, req, res, next) => {
    if (error instanceof ErrorTienda) { res.status(error.estado).json({ error: error.message }); return; }
    console.error(error instanceof Error ? error.cause ?? error : error);
    res.status(500).json({ error: 'Algo falló' });
  };
  app.use(alFallar);
  return app;
}
