// Decide a dónde va cada archivo, y lo mueve.
import { readdir, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';

export const TIPOS = {
  imagenes: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'],
  documentos: ['.pdf', '.txt', '.md', '.docx', '.xlsx'],
  audio: ['.mp3', '.wav', '.ogg'],
  video: ['.mp4', '.mov', '.webm'],
  comprimidos: ['.zip', '.gz', '.7z', '.rar'],
};

/** 'playa.JPG' → 'imagenes' */
export function tipoDe(nombre) {
  const extension = extname(nombre).toLowerCase();
  return Object.keys(TIPOS).find((tipo) => TIPOS[tipo].includes(extension)) ?? 'otros';
}

const FORMAS = {
  tipo: (nombre) => tipoDe(nombre),
  async fecha(nombre, carpeta) {
    const { mtime } = await stat(join(carpeta, nombre));
    return join(String(mtime.getFullYear()), String(mtime.getMonth() + 1).padStart(2, '0'));
  },
};

/** Qué se movería: [{ de: 'playa.JPG', a: 'imagenes/playa.JPG' }]. No toca nada. */
export async function planear(carpeta, { por = 'tipo' } = {}) {
  if (!Object.hasOwn(FORMAS, por)) {
    const valen = Object.keys(FORMAS).join(', ');
    throw new RangeError(`No sé ordenar por «${por}». Vale: ${valen}`);
  }
  const entradas = await readdir(carpeta, { withFileTypes: true });
  const nombres = entradas
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  const plan = [];
  for (const nombre of nombres) {
    plan.push({ de: nombre, a: join(await FORMAS[por](nombre, carpeta), nombre) });
  }
  return plan;
}
