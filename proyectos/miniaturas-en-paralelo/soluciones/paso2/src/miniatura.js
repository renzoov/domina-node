// Una foto, de principio a fin.
import { readFile, writeFile } from 'node:fs/promises';
import { escribirPng, leerPng } from './png.js';
import { reducir } from './reducir.js';

export async function hacerMiniatura(de, a, ancho) {
  // Si no es un PNG, falla aquí, antes de escribir
  const foto = leerPng(await readFile(de));
  await writeFile(a, escribirPng(reducir(foto, ancho)));
}
