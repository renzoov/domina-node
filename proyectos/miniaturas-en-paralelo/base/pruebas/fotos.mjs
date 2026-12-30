import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { foto } from '../src/crear-fotos.js';
import { escribirPng, leerPng } from '../src/png.js';
/** Fotos pequeñas en una carpeta. «rotas» son archivos que no son PNG */
export function pon(d, cuantas, { ancho = 80, rotas = [] } = {}) { mkdirSync(d, { recursive: true }); const l = []; for (let n = 1; n <= cuantas; n++) { const f = `f${String(n).padStart(2, '0')}.png`; writeFileSync(join(d, f), rotas.includes(n) ? 'esto no es una foto' : escribirPng(foto(n, ancho))); l.push(f); } return l; }
export const mide = (f) => { const i = leerPng(readFileSync(f)); return [i.ancho, i.alto]; };
