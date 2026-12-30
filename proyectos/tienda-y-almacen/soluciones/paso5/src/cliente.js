// Cómo se habla con el almacén desde fuera: promesas y siempre un tiempo límite.
import grpc from '@grpc/grpc-js';
import { Almacen } from './contrato.js';

export function crearCliente(direccion, { ms = 1000 } = {}) {
  const c = new Almacen(direccion, grpc.credentials.createInsecure(), { 'grpc.max_reconnect_backoff_ms': 1000 });
  const llama = (nombre, datos) => new Promise((listo, no) => {
    c[nombre](datos, { deadline: Date.now() + ms }, (error, dato) => (error ? no(error) : listo(dato)));
  });
  return {
    ver: (producto) => llama('Ver', { producto }),
    reservar: (pedido, lineas) => llama('Reservar', { pedido, lineas }),
    confirmar: (pedido) => llama('Confirmar', { pedido }),
    cancelar: (pedido) => llama('Cancelar', { pedido }),
    vigilar: () => c.Vigilar({}),              // sin límite: es una llamada que no acaba
    cerrar: () => c.close(),
  };
}
