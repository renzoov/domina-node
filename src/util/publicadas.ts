// Las lecciones escritas, en el orden del temario
import { getCollection } from 'astro:content';
import { paginas, deLinea, direccion } from '../datos/temario';
const todas = await getCollection('lecciones');
const porId = new Map(todas.map((e) => [e.id, e]));
for (const e of todas) if (!paginas.some((l) => l.id === e.id)) throw new Error(`La lección ${e.id} no está en el temario`);
// Una línea se publica completa: al construir, la que está a medias queda fuera. En `astro dev` se ve lo que haya.
const lista = (i: number) => deLinea(i).flatMap((s) => [...s.lecciones, s.repaso]).every((l) => porId.has(l.id));
const abiertas = [0, 1, 2, 3].map((i) => (import.meta.env.DEV ? true : deLinea(i).length > 0 && lista(i)));
export const publicadas = paginas.filter((l) => porId.has(l.id) && abiertas[l.seccion.linea]).map((l) => ({ ...l, url: direccion(l), entrada: porId.get(l.id)! }));
const van = new Set(publicadas.map((l) => l.id));
export const esta = (id: string) => van.has(id);
/** La primera página de una línea, si ya se puede leer */
export const entrada = (linea: number) => publicadas.find((l) => l.seccion.linea === linea)?.url;
