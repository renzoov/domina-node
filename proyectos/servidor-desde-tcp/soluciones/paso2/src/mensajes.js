// El idioma HTTP/1.1: de bytes a petición, y de respuesta a bytes.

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
    cabeceras.set(c[1].toLowerCase(), c[2]);
  }
  const [, metodo, ruta, version] = m;
  if (version === 'HTTP/1.1' && !cabeceras.has('host')) {
    throw new ErrorHttp(400, 'Falta Host');
  }
  return { metodo, ruta, version, cabeceras };
}

const FIN = Buffer.from('\r\n\r\n');

/** Junta los trozos que llegan y entrega las peticiones, enteras y de una en una. */
export async function* leerPeticiones(trozos) {
  let hay = Buffer.alloc(0), peticion = null;
  for await (const trozo of trozos) {
    hay = Buffer.concat([hay, trozo]);
    for (;;) {
      if (!peticion) {
        const fin = hay.indexOf(FIN);
        if (fin < 0) break;                                   // falta cabecera
        peticion = leerCabecera(hay.subarray(0, fin));
        peticion.largo = Number(peticion.cabeceras.get('content-length') ?? 0);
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
