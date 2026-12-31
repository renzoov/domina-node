// Una función para crearServidor que responde con los archivos de una carpeta.
import { readFile, realpath } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
};
const NO_ESTA = { estado: 404, cabeceras: { 'Content-Type': TIPOS['.txt'] }, cuerpo: 'No existe' };

export function servirArchivos(carpeta) {
  return async ({ metodo, ruta }) => {
    if (!['GET', 'HEAD'].includes(metodo)) return { estado: 405, cabeceras: { Allow: 'GET, HEAD' } };
    let camino;
    try {
      camino = decodeURIComponent(ruta.split('?')[0]);
    } catch {
      return { estado: 400, cuerpo: 'Dirección mal escrita' };
    }
    if (camino.endsWith('/')) camino += 'index.html';
    try {
      // realpath sigue los enlaces: se compara el sitio de verdad, no el que dicen
      const raiz = await realpath(carpeta);
      const archivo = await realpath(resolve(raiz, `.${sep}${camino}`));
      if (!archivo.startsWith(raiz + sep)) return NO_ESTA;
      const tipo = TIPOS[extname(archivo).toLowerCase()] ?? 'application/octet-stream';
      return { cabeceras: { 'Content-Type': tipo }, cuerpo: await readFile(archivo) };
    } catch (error) {
      const noEsta = ['ENOENT', 'EISDIR', 'ENOTDIR', 'ERR_INVALID_ARG_VALUE'];
      if (noEsta.includes(error.code)) return NO_ESTA;
      throw error;
    }
  };
}
