// Todas las fotos de una carpeta, repartidas entre varios hilos.
import { mkdir, readdir } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { Grupo } from './grupo.js';

export async function hacerTodas(carpeta, destino, { ancho = 200, hilos = availableParallelism() } = {}) {
  const todos = await readdir(carpeta);
  const archivos = todos.filter((f) => f.toLowerCase().endsWith('.png')).sort();
  await mkdir(destino, { recursive: true });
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
    return { hechas: archivos.length - fallos.length, fallos };
  } finally {
    await grupo.cerrar();
  }
}
