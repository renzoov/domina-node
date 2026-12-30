import { igual } from './ayuda.mjs';
import { L, aula, nombres } from './aula.mjs';
const curso = (c) => c.crearCurso({ titulo: 'Node', lecciones: L('A', 'B', 'C', 'D') });
export default [
  ['Subir, bajar y dejar igual', () => aula(async (c) => { const x = await curso(c), id = (t) => x.lecciones.find((l) => l.titulo === t).id; igual(nombres(await c.mover(id('D'), 1)), ['D', 'A', 'B', 'C']); igual(nombres(await c.mover(id('D'), 3)), ['A', 'B', 'D', 'C']); igual(nombres(await c.mover(id('B'), 2)), ['A', 'B', 'D', 'C']); igual(nombres(await c.verCurso(x.id)), ['A', 'B', 'D', 'C']); })],
  ['Un puesto que se pasa es el último, y los números quedan seguidos', () => aula(async (c, { sql }) => { const x = await curso(c); igual(nombres(await c.mover(x.lecciones[0].id, 99)), ['B', 'C', 'D', 'A']); igual(nombres(await c.mover(x.lecciones[0].id, -5)), ['A', 'B', 'C', 'D']); igual((await sql('SELECT orden FROM lecciones ORDER BY orden')).map((f) => f.orden), [1, 2, 3, 4]); })],
  ['No toca los demás cursos', () => aula(async (c) => { const x = await curso(c), y = await c.crearCurso({ titulo: 'Otro', lecciones: L('1', '2') }); await c.mover(x.lecciones[3].id, 1); igual(nombres(await c.verCurso(y.id)), ['1', '2']); })],
  ['Ocho personas moviendo a la vez no lo rompen', () => aula(async (c, { sql }) => { const x = await curso(c); await Promise.all(Array.from({ length: 8 }, (_, i) => c.mover(x.lecciones[i % 4].id, (i % 3) + 1))); igual((await sql('SELECT orden FROM lecciones ORDER BY orden')).map((f) => f.orden), [1, 2, 3, 4]); })],
  ['Una lección que no existe: `null`', () => aula(async (c) => igual(await c.mover(99, 1), null))],
];
