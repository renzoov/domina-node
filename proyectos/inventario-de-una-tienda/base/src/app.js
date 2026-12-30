// Las rutas. Ya están todas: llaman a src/inventario.js, y lo que aún no has escrito responde 501.
import express from 'express';
import * as inventario from './inventario.js';

export function crearApp({ db }) {
  const app = express();
  app.use(express.json());
  const usa = (nombre, args, estado = 200) => async (req, res) => {
    if (!inventario[nombre]) return res.status(501).json({ error: `Falta escribir ${nombre}()` });
    res.status(estado).json(await inventario[nombre](db, ...args(req)));
  };
  app.put('/productos/:sku', usa('alta', (req) => [{ ...req.body, sku: req.params.sku }]));
  app.get('/productos/:sku', usa('ver', (req) => [req.params.sku]));
  app.get('/productos/:sku/historial', usa('historial', (req) => [req.params.sku]));
  app.post('/productos/:sku/compras', usa('comprar', (req) => [req.params.sku, req.body.cantidad]));
  app.post('/productos/:sku/recuento', usa('contar', (req) => [req.params.sku, req.body.contado]));
  app.post('/ventas', usa('vender', (req) => [req.body.lineas], 201));
  app.post('/ventas/:id/devoluciones', usa('devolver', (req) => [Number(req.params.id), req.body.lineas]));
  app.get('/informes/reponer', usa('porReponer', () => []));
  app.get('/informes/vendidos', usa('masVendidos', (req) => [{ desde: req.query.desde ?? '2000-01-01', hasta: req.query.hasta ?? '2100-01-01' }]));
  app.get('/informes/descuadres', usa('descuadres', () => []));

  app.use((error, req, res, next) => {
    const estado = error.estado ?? 500;
    if (estado === 500) console.error(error.cause ?? error);
    res.status(estado).json({ error: estado === 500 ? 'Algo falló' : error.message });
  });
  return app;
}
