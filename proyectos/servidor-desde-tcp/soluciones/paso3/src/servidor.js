// Une las conexiones con tu función: recibe una petición y devuelve una respuesta.
import net from 'node:net';
import { ErrorHttp, escribirRespuesta, leerPeticiones } from './mensajes.js';

async function responder(atiende, peticion) {
  try {
    return escribirRespuesta(await atiende(peticion));
  } catch (error) {
    console.error(error);
    return escribirRespuesta({ estado: 500, cuerpo: 'Algo falló' });
  }
}

export function crearServidor(atiende) {
  return net.createServer(async (conexion) => {
    conexion.on('error', () => {});                 // se fue: no pasa nada
    try {
      const trozos = conexion.iterator({ destroyOnReturn: false });
      for await (const peticion of leerPeticiones(trozos)) {
        conexion.write(await responder(atiende, peticion));
        break;                                      // de momento, una por conexión
      }
      conexion.end();
    } catch (error) {
      if (error instanceof ErrorHttp) {
        conexion.end(escribirRespuesta({ estado: error.estado, cuerpo: error.message }));
      } else {
        conexion.destroy();
      }
    }
  });
}
