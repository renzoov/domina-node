// Las rutas. Reciben un almacén y no saben qué base hay detrás.
import express from 'express';
import { z } from 'zod';
import { NoExiste, SinExistencias } from './errores.js';

const Pedido = z.strictObject({
  cliente: z.string().trim().min(1).max(50),
  lineas: z.array(z.strictObject({ producto: z.string().min(1).max(50), cantidad: z.int().min(1).max(99) })).min(1).max(20)
    .refine((l) => new Set(l.map((x) => x.producto)).size === l.length, 'Un producto está dos veces'),
});
const Lista = z.object({ cliente: z.string().min(1), cuantos: z.coerce.number().int().min(1).max(50).default(10), despues: z.string().optional() });
const Entre = z.object({ desde: z.iso.date(), hasta: z.iso.date() });

export function crearApp({ almacen }) {
  const app = express();
  app.use(express.json());
  const mal = (res, estado, codigo, mensaje) => res.status(estado).json({ error: { codigo, mensaje } });
  const lee = (esquema, datos, res) => {
    const r = esquema.safeParse(datos ?? {});
    if (!r.success) mal(res, 400, 'datos_incorrectos', z.prettifyError(r.error));
    return r.data;
  };

  app.get('/productos', async (req, res) => res.json(await almacen.productos()));
  app.post('/pedidos', async (req, res) => {
    const datos = lee(Pedido, req.body, res);
    if (!datos) return;
    const p = await almacen.pedir(datos);
    res.status(201).location(`/pedidos/${p.id}`).json(p);
  });
  app.get('/pedidos/:id', async (req, res) => {
    const p = await almacen.pedido(req.params.id);
    if (!p) throw new NoExiste('Ese pedido no existe');
    res.json(p);
  });
  app.get('/pedidos', async (req, res) => {
    const datos = lee(Lista, req.query, res);
    if (datos) res.json(await almacen.pedidosDe(datos.cliente, datos));
  });
  app.delete('/pedidos/:id', async (req, res) => res.json(await almacen.cancelar(req.params.id)));
  app.get('/ventas', async (req, res) => {
    const datos = lee(Entre, req.query, res);
    if (datos) res.json(await almacen.ventas({ desde: `${datos.desde}T00:00:00Z`, hasta: `${datos.hasta}T00:00:00Z` }));
  });

  app.use((error, req, res, next) => {
    if (error instanceof SinExistencias) return mal(res, 409, 'sin_existencias', error.message);
    if (error instanceof NoExiste) return mal(res, 404, 'no_existe', error.message);
    if (error.status < 500) return mal(res, error.status, 'peticion', 'La petición no vale');
    console.error(error);
    mal(res, 500, 'interno', 'Algo falló');
  });
  return app;
}
