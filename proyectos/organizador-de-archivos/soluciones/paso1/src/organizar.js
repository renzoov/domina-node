// Decide a dónde va cada archivo, y lo mueve.
import { readdir } from 'node:fs/promises';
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

/** Qué se movería: [{ de: 'playa.JPG', a: 'imagenes/playa.JPG' }]. No toca nada. */
export async function planear(carpeta, { por = 'tipo' } = {}) {
  const entradas = await readdir(carpeta, { withFileTypes: true });
  return entradas
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort()
    .map((nombre) => ({ de: nombre, a: join(tipoDe(nombre), nombre) }));
}
