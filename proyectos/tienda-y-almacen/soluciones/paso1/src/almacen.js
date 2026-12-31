// El servicio del almacén. No sabe nada de HTTP ni de la tienda.
import grpc from '@grpc/grpc-js';
import { Almacen } from './contrato.js';

const { status } = grpc;
class ErrorRpc extends Error {
  constructor(code, mensaje) { super(mensaje); this.code = code; }
}

/** De una función normal a un manejador de gRPC. Lo inesperado no cuenta detalles. */
const atiende = (funcion) => (call, callback) => {
  try {
    callback(null, funcion(call.request));
  } catch (error) {
    if (error instanceof ErrorRpc) return callback({ code: error.code, details: error.message });
    console.error(error);
    callback({ code: status.INTERNAL, details: 'Algo falló en el almacén' });
  }
};

export function crearAlmacen({ existencias }) {
  const hay = new Map(Object.entries(existencias));
  const ver = (producto) => {
    if (!hay.has(producto)) throw new ErrorRpc(status.NOT_FOUND, `No existe el producto ${producto}`);
    return { producto, hay: hay.get(producto) };
  };

  const servidor = new grpc.Server();
  servidor.addService(Almacen.service, {
    Ver: atiende(({ producto }) => ver(producto)),
  });
  return servidor;
}

/** Empieza a escuchar. Devuelve el puerto. */
export const escucha = (servidor, direccion) => new Promise((listo, no) => {
  const permisos = grpc.ServerCredentials.createInsecure();
  servidor.bindAsync(direccion, permisos, (error, puerto) => (error ? no(error) : listo(puerto)));
});
