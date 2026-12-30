// Del archivo al resumen.
import { createReadStream } from 'node:fs';
import { open } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';
import { lineas, resumir } from './registro.js';

/** Todo gzip empieza por los bytes 1f 8b */
async function esGzip(ruta) {
  await using archivo = await open(ruta);
  const { buffer, bytesRead } = await archivo.read(Buffer.alloc(2), 0, 2, 0);
  return bytesRead === 2 && buffer[0] === 0x1f && buffer[1] === 0x8b;
}

export async function analizar(ruta, opciones) {
  const comprimido = await esGzip(ruta);              // si no existe, falla aquí, antes de abrir nada más
  const pasos = comprimido ? [createReadStream(ruta), createGunzip()] : [createReadStream(ruta)];
  // pipeline une, frena a quien va más rápido y, si algo falla, lo cierra todo
  return pipeline(...pasos, (trozos) => resumir(lineas(trozos), opciones));
}
