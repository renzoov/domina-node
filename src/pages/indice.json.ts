// Lo que encuentra el buscador. Cada entrada: t título, u dirección, k tipo, d una frase, b más palabras.
import type { APIRoute } from 'astro';
import cNode from '../datos/chuleta-node.yaml?raw';
import cExpress from '../datos/chuleta-express.yaml?raw';
import cCual from '../datos/cual-uso.yaml?raw';
import { plano } from '../datos/temario';
import { ancla, datos } from '../util/apoyo';
import { errores, glosario, ideas, reemplazos } from '../util/fuentes';
import { entrada, publicadas } from '../util/publicadas';
type Grupo = { t: string; notas: { t: string }[] };
const liso = (t: string) => plano(t).replace(/\*\*?|\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ');
const trozos = (c: string, u: string, k: string) => datos<Grupo[]>(c).flatMap((g) => g.notas.map((n) => ({ t: n.t, u: `${u}#${ancla(g.t)}`, k, d: g.t, b: '' })));
const todo = [
  ...publicadas.map((l) => ({ t: l.id.endsWith('repaso') ? `Repaso y reto: ${l.seccion.titulo}` : plano(l.titulo), u: l.url, k: 'Lección', d: `${l.id.replace('-', '.').replace('.repaso', '')} · ${l.seccion.titulo}`, b: liso(`${l.entrada.data.resumen} ${[...l.entrada.body!.matchAll(/^### (.+)$/gm)].map((m) => m[1]).join(' ')} ${ideas(l.entrada.body!).join(' ')}`) })),
  ...errores.map((e) => ({ t: e.c, u: `/errores/${e.id}`, k: 'Error', d: liso(e.que), b: e.busca })),
  ...glosario.map((g) => ({ t: g.t, u: `/glosario#${g.id}`, k: 'Glosario', d: liso(g.d), b: g.busca })),
  ...reemplazos.flatMap((g) => g.notas.map((n) => ({ t: n.p.join(', '), u: `/ya-lo-trae#${n.id}`, k: 'Node ya lo trae', d: `Se reemplaza con ${plano(n.t)}`, b: liso(n.que) }))),
  ...trozos(cNode, '/chuleta-node', 'Chuleta de Node'),
  ...(entrada(1) ? [...trozos(cExpress, '/chuleta-express', 'Chuleta de Express'), ...datos<{ id: string; t: string; dice: string }[]>(cCual).map((d) => ({ t: plano(d.t), u: `/cual-uso#${d.id}`, k: '¿Cuál uso?', d: liso(d.dice), b: '' }))] : []),
];
export const GET: APIRoute = () => new Response(JSON.stringify(todo), { headers: { 'Content-Type': 'application/json' } });
