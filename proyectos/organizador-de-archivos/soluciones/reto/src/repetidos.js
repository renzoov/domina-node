// Archivos con el mismo contenido, aunque se llamen distinto.
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { pipeline } from 'node:stream/promises';

async function resumen(ruta) {
  const sha = createHash('sha256');
  await pipeline(createReadStream(ruta), sha);
  return sha.digest('hex');
}

const orden = (a, b) => (a < b ? -1 : 1);

export async function repetidos(carpeta) {
  const porTamano = new Map();
  for (const e of await readdir(carpeta, { recursive: true, withFileTypes: true })) {
    if (!e.isFile() || e.name.startsWith('.')) continue;
    const ruta = join(e.parentPath, e.name), { size } = await stat(ruta);
    if (size) porTamano.set(size, [...(porTamano.get(size) ?? []), ruta]);
  }
  const grupos = [];
  // Leer es lo lento: solo los que comparten tamaño con otro
  for (const rutas of porTamano.values()) {
    if (rutas.length < 2) continue;
    const iguales = new Map();
    for (const ruta of rutas) {
      const r = await resumen(ruta), nombre = relative(carpeta, ruta).replaceAll('\\', '/');
      iguales.set(r, [...(iguales.get(r) ?? []), nombre]);
    }
    for (const g of iguales.values()) if (g.length > 1) grupos.push(g.sort(orden));
  }
  return grupos.sort((a, b) => orden(a[0], b[0]));
}
