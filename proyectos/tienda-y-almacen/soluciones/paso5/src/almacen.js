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

export function crearAlmacen({ existencias, vive = 60_000, ahora = Date.now }) {
  const hay = new Map(Object.entries(existencias));
  const ver = (producto) => {
    if (!hay.has(producto)) throw new ErrorRpc(status.NOT_FOUND, `No existe el producto ${producto}`);
    return { producto, hay: hay.get(producto) };
  };
  const vigilan = new Set();

  // --- Reservas: pedido → { estado, lineas, hasta } ---
  const reservas = new Map();
  const mueve = (lineas, signo) => {
    for (const l of lineas) {
      hay.set(l.producto, hay.get(l.producto) + signo * l.cantidad);
      for (const call of vigilan) call.write(ver(l.producto));
    }
  };
  // Lo apartado que nadie confirmó a tiempo vuelve a la estantería
  const caducan = () => {
    for (const r of reservas.values()) {
      if (r.estado !== 'APARTADA' || r.hasta > ahora()) continue;
      r.estado = 'CANCELADA';
      mueve(r.lineas, 1);
    }
  };
  const da = (pedido) => {
    const r = reservas.get(pedido);
    if (!r) throw new ErrorRpc(status.NOT_FOUND, 'No existe esa reserva');
    return r;
  };

  function reservar({ pedido, lineas }) {
    caducan();
    if (!pedido || !lineas.length || lineas.some((l) => l.cantidad < 1)) {
      throw new ErrorRpc(status.INVALID_ARGUMENT, 'Falta el pedido, o una cantidad no vale');
    }
    const antes = reservas.get(pedido);
    if (antes?.estado === 'CANCELADA') {
      throw new ErrorRpc(status.FAILED_PRECONDITION, 'Ese pedido ya se canceló');
    }
    if (antes) return { pedido, estado: antes.estado };                     // la misma llamada, otra vez
    const juntas = new Map();
    for (const l of lineas) juntas.set(l.producto, (juntas.get(l.producto) ?? 0) + l.cantidad);
    const suyas = [...juntas].map(([producto, cantidad]) => ({ producto, cantidad }));
    const falta = suyas.find((l) => ver(l.producto).hay < l.cantidad);
    if (falta) {
      throw new ErrorRpc(status.FAILED_PRECONDITION, `No quedan suficientes: ${falta.producto}`);
    }
    mueve(suyas, -1);
    reservas.set(pedido, { estado: 'APARTADA', lineas: suyas, hasta: ahora() + vive });
    return { pedido, estado: 'APARTADA' };
  }
  function confirmar({ pedido }) {
    caducan();
    const r = da(pedido);
    if (r.estado === 'CANCELADA') {
      throw new ErrorRpc(status.FAILED_PRECONDITION, 'Ese pedido ya se canceló');
    }
    r.estado = 'CONFIRMADA';
    return { pedido, estado: r.estado };
  }
  function cancelar({ pedido }) {
    caducan();
    const r = reservas.get(pedido);
    if (r?.estado === 'CONFIRMADA') {
      throw new ErrorRpc(status.FAILED_PRECONDITION, 'Ese pedido ya está confirmado');
    }
    if (r?.estado === 'APARTADA') mueve(r.lineas, 1);
    // Aunque no lo conozca, queda cancelado: si la reserva llega tarde, ya no aparta nada
    reservas.set(pedido, { ...r, estado: 'CANCELADA' });
    return { pedido, estado: 'CANCELADA' };
  }

  const servidor = new grpc.Server();
  servidor.addService(Almacen.service, {
    Ver: atiende(({ producto }) => { caducan(); return ver(producto); }),
    Reservar: atiende(reservar),
    Confirmar: atiende(confirmar),
    Cancelar: atiende(cancelar),
    Vigilar(call) {
      caducan();
      for (const producto of hay.keys()) call.write(ver(producto));
      vigilan.add(call);
      for (const fin of ['cancelled', 'close', 'error']) call.on(fin, () => vigilan.delete(call));
    },
  });
  return servidor;
}

/** Empieza a escuchar. Devuelve el puerto. */
export const escucha = (servidor, direccion) => new Promise((listo, no) => {
  const permisos = grpc.ServerCredentials.createInsecure();
  servidor.bindAsync(direccion, permisos, (error, puerto) => (error ? no(error) : listo(puerto)));
});
