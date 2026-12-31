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
