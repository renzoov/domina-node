// Los datos de las páginas de apoyo que se usan en más de un sitio: su página, el buscador y las fichas.
import cErrores from '../datos/errores.yaml?raw';
import cGlosario from '../datos/glosario.yaml?raw';
import cTrae from '../datos/ya-lo-trae.yaml?raw';
import { ancla, datos, leccion } from './apoyo';
import { publicadas } from './publicadas';

interface Fallo { c: string; id: string; g: string; que: string; busca: string; l: string[]; cuerpo: string }
export const errores = datos<Fallo[]>(cErrores).map((e) => ({ ...e, lecciones: e.l.map((l) => leccion(l, `Errores, ${e.c}`)).filter((l) => !!l) }));
if (new Set(errores.map((e) => e.id)).size !== errores.length) throw new Error('Errores: hay dos con la misma dirección');

const orden = new Intl.Collator('es').compare;
export const glosario = datos<[string, string, string, string][]>(cGlosario).map(([t, d, l, busca]) => ({ t, d, id: ancla(t), busca, leccion: leccion(l, `Glosario, ${t}`) })).sort((a, b) => orden(a.t, b.t));

interface Reemplazo { p: string[]; t: string; d: string; que: string; antes?: string; ahora?: string; queda?: string; sh?: string; l: string }
export const reemplazos = datos<{ g: string; notas: Reemplazo[] }[]>(cTrae).map((g) => ({ ...g, notas: g.notas.map((n) => ({ ...n, id: ancla(n.p[0]), leccion: leccion(n.l, `Node ya lo trae, ${n.p[0]}`) })) }));

/** Las ideas de «En resumen» de una lección */
export const ideas = (cuerpo: string) => [...(cuerpo.replace(/\r\n/g, '\n').match(/^## En resumen\n([\s\S]*?)(?=\n## |$(?![\s\S]))/m)?.[1] ?? '').matchAll(/^- (.+(?:\n  .+)*)/gm)].map((m) => m[1].replace(/\n\s+/g, ' '));

/** Una ficha por sección publicada: sus lecciones con lo que resume cada una */
export const fichas = [...new Set(publicadas.map((l) => l.seccion))].map((s) => ({ seccion: s, lecciones: publicadas.filter((l) => l.seccion === s && !l.id.endsWith('repaso')).map((l) => ({ ...l, ideas: ideas(l.entrada.body!) })) }));
for (const f of fichas) for (const l of f.lecciones) if (!l.ideas.length) throw new Error(`Lección ${l.id}: falta «En resumen», y sin eso no hay ficha`);
export const pdf = (slug: string) => `/pdf/domina-node-${slug}.pdf`;
