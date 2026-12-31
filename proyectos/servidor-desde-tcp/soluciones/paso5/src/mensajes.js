// El idioma HTTP/1.1: de bytes a petición, y de respuesta a bytes.
const NOMBRES = {
  200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 304: 'Not Modified',
  400: 'Bad Request', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed',
  408: 'Request Timeout', 413: 'Content Too Large', 431: 'Request Header Fields Too Large',
  500: 'Internal Server Error', 501: 'Not Implemented',
};

export class ErrorHttp extends Error {
  constructor(estado, mensaje) { super(mensaje); this.estado = estado; }
}

/**
 * La cabecera de una petición, sin la línea en blanco del final:
 * { metodo, ruta, version, cabeceras: Map con los nombres en minúsculas }
 * Si está mal escrita, lanza new ErrorHttp(400, '…').
 */
export function leerCabecera(bytes) {
  // latin1: un byte, una letra. Las cabeceras no llevan otra cosa
  const [primera, ...resto] = bytes.toString('latin1').split('\r\n');
  const m = /^([A-Z]+) (\S+) (HTTP\/1\.[01])$/.exec(primera);
  if (!m) throw new ErrorHttp(400, 'Primera línea mal escrita');
  const cabeceras = new Map();
  for (const linea of resto) {
    const c = /^([!#$%&'*+.^_`|~\w-]+):[ \t]*(.*?)[ \t]*$/.exec(linea);
    if (!c) throw new ErrorHttp(400, 'Cabecera mal escrita');
    const nombre = c[1].toLowerCase();
    // Dos largos distintos: dos programas leerían dos peticiones distintas. Es un ataque conocido
    const otro = nombre === 'content-length' && cabeceras.has(nombre) && cabeceras.get(nombre) !== c[2];
    if (otro) throw new ErrorHttp(400, 'Dos Content-Length');
    cabeceras.set(nombre, c[2]);
  }
  const [, metodo, ruta, version] = m;
  if (version === 'HTTP/1.1' && !cabeceras.has('host')) {
    throw new ErrorHttp(400, 'Falta Host');
  }
  return { metodo, ruta, version, cabeceras };
}

function largoDe(cabeceras, maximo) {
  if (cabeceras.has('transfer-encoding')) throw new ErrorHttp(501, 'No sé leer Transfer-Encoding');
  const dice = cabeceras.get('content-length') ?? '0';
  if (!/^\d+$/.test(dice)) throw new ErrorHttp(400, 'Content-Length mal escrito');
  if (Number(dice) > maximo) throw new ErrorHttp(413, 'El cuerpo es demasiado grande');
  return Number(dice);
}

const FIN = Buffer.from('\r\n\r\n');

/** Junta los trozos que llegan y entrega las peticiones, enteras y de una en una. */
export async function* leerPeticiones(trozos, { maxCabecera = 16_000, maxCuerpo = 1_000_000 } = {}) {
  let hay = Buffer.alloc(0), peticion = null;
  for await (const trozo of trozos) {
    hay = Buffer.concat([hay, trozo]);
    for (;;) {
      if (!peticion) {
        const fin = hay.indexOf(FIN);
        const mide = fin < 0 ? hay.length : fin;
        if (mide > maxCabecera) throw new ErrorHttp(431, 'La cabecera es demasiado grande');
        if (fin < 0) break;                                   // falta cabecera
        peticion = leerCabecera(hay.subarray(0, fin));
        peticion.largo = largoDe(peticion.cabeceras, maxCuerpo);
        hay = hay.subarray(fin + FIN.length);
      }
      if (hay.length < peticion.largo) break;                 // falta cuerpo
      const { largo, ...entera } = peticion;
      const cuerpo = hay.subarray(0, largo);
      hay = hay.subarray(largo);
      peticion = null;
      yield { ...entera, cuerpo };
    }
  }
}

/** { estado, cabeceras, cuerpo } → los bytes que se envían */
export function escribirRespuesta({ estado = 200, cabeceras = {}, cuerpo = '' }) {
  const bytes = Buffer.from(cuerpo);
  let cabeza = `HTTP/1.1 ${estado} ${NOMBRES[estado] ?? ''}\r\n`;
  for (const [nombre, valor] of Object.entries({ ...cabeceras, 'Content-Length': bytes.length })) {
    if (/[\r\n]/.test(`${nombre}${valor}`)) throw new TypeError(`La cabecera ${nombre} lleva un salto de línea`);
    cabeza += `${nombre}: ${valor}\r\n`;
  }
  return Buffer.concat([Buffer.from(`${cabeza}\r\n`, 'latin1'), bytes]);
}
