// La cara de la tienda: REST por fuera y gRPC por dentro.
import express from 'express';
import grpc from '@grpc/grpc-js';

const { status } = grpc;
const ESTADOS = {
  [status.INVALID_ARGUMENT]: 400, [status.NOT_FOUND]: 404, [status.FAILED_PRECONDITION]: 409,
  [status.UNAVAILABLE]: 503, [status.DEADLINE_EXCEEDED]: 504,
};

export function crearTienda({ cliente }) {
  const app = express();
  app.use(express.json());

  app.get('/productos/:producto', async (req, res) => {
    const { producto, hay } = await cliente.ver(req.params.producto);
    res.json({ producto, hay });
  });

  app.use((error, req, res, next) => {
    const estado = ESTADOS[error.code] ?? error.status ?? 500;
    if (estado >= 500) console.error(`almacén: ${status[error.code] ?? error.message}`);
    const mensaje = estado < 500 ? error.details ?? 'La petición no vale'
      : 'Ahora mismo no podemos mirarlo. Prueba en un momento';
    const codigo = status[error.code] ?? (estado < 500 ? 'peticion' : 'interno');
    res.status(estado).json({ error: { codigo: codigo.toLowerCase(), mensaje } });
  });
  return app;
}
