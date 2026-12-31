// Todas las fotos de una carpeta, repartidas entre varios hilos.
import { mkdir, open, readdir } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { Grupo } from './grupo.js';

/** La fecha y el ancho, leyendo solo el principio y el final. Null si no está, o si no es un PNG entero. */
async function mira(ruta) {
  try {
    await using f = await open(ruta);
    const { mtimeMs, size } = await f.stat(), cabeza = Buffer.alloc(24), cola = Buffer.alloc(8);
    await f.read(cabeza, 0, 24, 0);
    await f.read(cola, 0, 8, Math.max(0, size - 8));
    const entero = cabeza.toString('latin1', 12, 16) === 'IHDR' && cola.toString('latin1', 0, 4) === 'IEND';
    return entero ? { mtimeMs, ancho: cabeza.readUInt32BE(16) } : null;
  } catch {
    return null;
  }
}
async function yaEsta(de, a, ancho) {
  const [foto, mini] = await Promise.all([mira(de), mira(a)]);
  return Boolean(foto && mini) && mini.mtimeMs > foto.mtimeMs && mini.ancho === Math.min(ancho, foto.ancho);
}

export async function hacerTodas(carpeta, destino, { ancho = 200, hilos = availableParallelism(), siempre = false } = {}) {
  const todos = await readdir(carpeta);
  const pngs = todos.filter((f) => f.toLowerCase().endsWith('.png')).sort(), archivos = [];
  await mkdir(destino, { recursive: true });
  for (const f of pngs) {
    if (siempre || !(await yaEsta(join(carpeta, f), join(destino, f), ancho))) archivos.push(f);
  }
  const saltadas = pngs.length - archivos.length;
  if (!archivos.length) return { hechas: 0, saltadas, fallos: [] };
  const cuantos = Math.max(1, Math.min(hilos, archivos.length));
  const grupo = new Grupo(new URL('./obrero.js', import.meta.url), cuantos);
  try {
    const respuestas = await Promise.all(archivos.map((archivo) => grupo
      .pedir({ de: join(carpeta, archivo), a: join(destino, archivo), ancho })
      .catch((error) => ({ bien: false, motivo: error.message }))));
    const fallos = respuestas
      .map((r, i) => ({ ...r, archivo: archivos[i] }))
      .filter((r) => !r.bien)
      .map(({ archivo, motivo }) => ({ archivo, motivo }));
    return { hechas: archivos.length - fallos.length, saltadas, fallos };
  } finally {
    await grupo.cerrar();
  }
}
