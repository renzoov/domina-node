// Una foto, de principio a fin.
import { readFile, writeFile } from 'node:fs/promises';
import { escribirPng, leerPng } from './png.js';
import { reducir } from './reducir.js';

export async function hacerMiniatura(de, a, ancho) {
  const foto = leerPng(await readFile(de));                 // si no es un PNG, falla aquí, antes de escribir
  await writeFile(a, escribirPng(reducir(foto, ancho)));
}
