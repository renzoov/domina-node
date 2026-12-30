// Todas las fotos de una carpeta, repartidas entre varios hilos.
import { mkdir, readdir } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { Grupo } from './grupo.js';

export async function hacerTodas(carpeta, destino, { ancho = 200, hilos = availableParallelism() } = {}) {
  const archivos = (await readdir(carpeta)).filter((f) => f.toLowerCase().endsWith('.png')).sort();
  await mkdir(destino, { recursive: true });
  const grupo = new Grupo(new URL('./obrero.js', import.meta.url), Math.max(1, Math.min(hilos, archivos.length)));
  try {
    const respuestas = await Promise.all(archivos.map((archivo) => grupo
      .pedir({ de: join(carpeta, archivo), a: join(destino, archivo), ancho })
      .catch((error) => ({ bien: false, motivo: error.message }))));
    const fallos = respuestas.flatMap((r, i) => (r.bien ? [] : [{ archivo: archivos[i], motivo: r.motivo }]));
    return { hechas: archivos.length - fallos.length, fallos };
  } finally {
    await grupo.cerrar();
  }
}
