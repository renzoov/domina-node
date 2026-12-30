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
  throw new Error('Por hacer');
}
