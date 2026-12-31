// Decide a dónde va cada archivo, y lo mueve.
import { readdir, stat } from 'node:fs/promises';
import { extname, join, parse } from 'node:path';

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

/** Un nombre que nadie usa: a.png, a (2).png, a (3).png… */
async function libre(carpeta, destino, nombre, ocupados) {
  if (!ocupados.has(destino)) {
    // Si aún no existe la carpeta, no hay nada dentro
    const hay = await readdir(join(carpeta, destino)).catch(() => []);
    ocupados.set(destino, new Set(hay.map((n) => n.toLowerCase())));
  }
  const usados = ocupados.get(destino), { name, ext } = parse(nombre);
  let elegido = nombre;
  for (let n = 2; usados.has(elegido.toLowerCase()); n++) elegido = `${name} (${n})${ext}`;
  usados.add(elegido.toLowerCase());
  return join(destino, elegido);
}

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
  const plan = [], ocupados = new Map();
  for (const nombre of nombres) {
    const destino = await FORMAS[por](nombre, carpeta);
    plan.push({ de: nombre, a: await libre(carpeta, destino, nombre, ocupados) });
  }
  return plan;
}
