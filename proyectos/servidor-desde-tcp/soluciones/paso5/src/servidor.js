// Une las conexiones con tu función: recibe una petición y devuelve una respuesta.
import net from 'node:net';
import { ErrorHttp, escribirRespuesta, leerPeticiones } from './mensajes.js';

/** HTTP/1.1 mantiene la conexión si no se dice otra cosa. HTTP/1.0, al revés. */
function quiereCerrar({ version, cabeceras }) {
  const dice = (cabeceras.get('connection') ?? '').toLowerCase();
  return version === 'HTTP/1.0' ? dice !== 'keep-alive' : dice === 'close';
}

async function responder(atiende, peticion, cerrar) {
  const manda = (r) => {
    const cabeceras = { ...r.cabeceras, Connection: cerrar ? 'close' : 'keep-alive' };
    const bytes = escribirRespuesta({ ...r, cabeceras });
    // A un HEAD, todo menos el cuerpo
    return peticion.metodo === 'HEAD' ? bytes.subarray(0, bytes.indexOf('\r\n\r\n') + 4) : bytes;
  };
  try {
    return manda(await atiende(peticion));
  } catch (error) {
    console.error(error);
    return manda({ estado: 500, cuerpo: 'Algo falló' });
  }
}

/** Deja pasar los trozos, y lanza un error si tardan demasiado en llegar. */
async function* conPrisa(conexion, espera) {
  const trozos = conexion.iterator({ destroyOnReturn: false });
  let algo = false;                                 // ¿ha llegado algo desde la última respuesta?
  conexion.on('respondida', () => { algo = false; });
  try {
    for (;;) {
      let reloj;
      const tarde = new Promise((_, no) => {
        reloj = setTimeout(() => {
          no(algo ? new ErrorHttp(408, 'Tardas demasiado') : new Error('Nadie habla'));
        }, espera);
      });
      const { value, done } = await Promise.race([trozos.next(), tarde])
        .finally(() => clearTimeout(reloj));
      if (done) return;
      algo = true;
      yield value;
    }
  } finally {
    conexion.pause();
  }
}

export function crearServidor(atiende, { espera = 10_000, ...limites } = {}) {
  return net.createServer(async (conexion) => {
    conexion.on('error', () => {});                 // se fue: no pasa nada
    try {
      // De una en una: no se lee la siguiente hasta responder esta. Así salen en orden
      for await (const peticion of leerPeticiones(conPrisa(conexion, espera), limites)) {
        const cerrar = quiereCerrar(peticion);
        conexion.write(await responder(atiende, peticion, cerrar));
        if (cerrar) break;
        conexion.emit('respondida');
      }
      conexion.end();
    } catch (error) {
      if (error instanceof ErrorHttp) {
        const { estado, message: cuerpo } = error;
        conexion.end(escribirRespuesta({ estado, cabeceras: { Connection: 'close' }, cuerpo }));
      } else {
        conexion.destroy();
      }
    }
  });
}
