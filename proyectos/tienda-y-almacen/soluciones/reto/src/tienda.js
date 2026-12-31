// La cara de la tienda: REST por fuera y gRPC por dentro.
import { randomUUID } from 'node:crypto';
import express from 'express';
import grpc from '@grpc/grpc-js';
import { z } from 'zod';
import { crearCortacircuitos } from './cortacircuitos.js';

const { status } = grpc;
const ESTADOS = {
  [status.INVALID_ARGUMENT]: 400, [status.NOT_FOUND]: 404, [status.FAILED_PRECONDITION]: 409,
  [status.UNAVAILABLE]: 503, [status.DEADLINE_EXCEEDED]: 504,
};

const Linea = z.strictObject({
  producto: z.string().min(1).max(50), cantidad: z.int().min(1).max(99),
});
const Pedido = z.strictObject({ lineas: z.array(Linea).min(1).max(20) });
const SIN_RESPUESTA = new Set([status.UNAVAILABLE, status.DEADLINE_EXCEEDED]);
const espera = (ms) => new Promise((listo) => setTimeout(listo, ms));

/** Repite solo si no hubo respuesta. Vale porque llamar dos veces es como llamar una. */
async function insiste(hacer, veces = 3, pausa = 50) {
  for (let i = 1; ; i++) {
    try { return await hacer(); } catch (error) {
      if (i === veces || error.cortado || !SIN_RESPUESTA.has(error.code)) throw error;
      await espera(pausa * 2 ** (i - 1));
    }
  }
}

export function crearTienda({ cliente, cobrar, vigia, fallos = 5, descanso = 10_000 }) {
  const app = express();
  const conCuidado = crearCortacircuitos({
    fallos, descanso, esFallo: (error) => SIN_RESPUESTA.has(error.code),
    corta: () => Object.assign(new Error('El almacén está descansando'), { code: status.UNAVAILABLE, cortado: true }),
  });
  app.use(express.json());

  // Sale de la copia: contesta aunque el almacén esté apagado, y dice si está al día
  app.get('/productos', (req, res) => res.json(vigia.lista()));
  app.get('/productos/:producto', async (req, res) => {
    const { producto, hay } = await conCuidado(() => cliente.ver(req.params.producto));
    res.json({ producto, hay });
  });

  const pedidos = new Map();
  // Si tampoco se puede cancelar, caducará sola
  const suelta = (id) => insiste(() => cliente.cancelar(id), 5, 200).catch(() => {});

  app.post('/pedidos', async (req, res) => {
    const r = Pedido.safeParse(req.body);
    if (!r.success) {
      const mensaje = z.prettifyError(r.error);
      return res.status(400).json({ error: { codigo: 'datos_incorrectos', mensaje } });
    }
    const id = randomUUID();
    try {
      await insiste(() => conCuidado(() => cliente.reservar(id, r.data.lineas)));
    } catch (error) {
      if (SIN_RESPUESTA.has(error.code)) suelta(id);       // quizá sí la apartó: que no se quede ahí
      throw error;
    }
    try {
      await cobrar({ pedido: id, lineas: r.data.lineas });
    } catch {
      suelta(id);
      const error = { codigo: 'sin_cobrar', mensaje: 'No se ha podido cobrar' };
      return res.status(402).json({ error });
    }
    // Ya está cobrado: el pedido vale, aunque el almacén tarde en enterarse
    let estado = 'confirmado';
    try { await insiste(() => cliente.confirmar(id)); } catch { estado = 'pendiente'; }
    pedidos.set(id, { id, estado, lineas: r.data.lineas });
    res.status(estado === 'confirmado' ? 201 : 202).location(`/pedidos/${id}`).json(pedidos.get(id));
  });
  app.get('/pedidos/:id', (req, res) => {
    const p = pedidos.get(req.params.id);
    p ? res.json(p) : res.status(404).json({ error: { codigo: 'no_existe', mensaje: 'Ese pedido no existe' } });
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
