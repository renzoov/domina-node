// Páginas de apoyo: sus datos están en YAML, y cada ficha enlaza con la lección que lo explica.
import { parse } from 'yaml';
import { paginas } from '../datos/temario';
import { publicadas } from './publicadas';
export const datos = <T>(texto: string) => parse(texto.replace(/\r\n/g, '\n')) as T;
/** La lección que explica algo. Si su línea aún no se publica, no hay enlace; si no existe en el temario, la construcción para. */
export function leccion(id: string, donde: string) {
  const l = publicadas.find((x) => x.id === id);
  if (!l && (import.meta.env.DEV || !paginas.some((x) => x.id === id))) throw new Error(`${donde}: no existe la lección ${id}`);
  return l;
}
export const ancla = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
