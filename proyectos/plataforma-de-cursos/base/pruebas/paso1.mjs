import { cierto, igual, lanza } from './ayuda.mjs';
import { L, aula, migraciones, nombres, prisma } from './aula.mjs';
export default [
  ['Hay una migración nueva, y va con el contrato', async () => { cierto(migraciones().length >= 2, 'Falta: npm run prisma -- contract emit, y después npm run prisma -- migration plan --name cursos'); await prisma('migration', 'check'); }],
  ['`crearCurso` guarda el curso y sus lecciones, en orden', () => aula(async (c) => { const x = await c.crearCurso({ titulo: 'Node', lecciones: L('Uno', 'Dos', 'Tres') }); igual([typeof x.id, x.titulo, nombres(x)], ['number', 'Node', ['Uno', 'Dos', 'Tres']]); igual(await c.verCurso(x.id), x); })],
  ['`verCurso` no trae los textos: pesan. `leer`, sí', () => aula(async (c) => { const x = await c.crearCurso({ titulo: 'Node', lecciones: L('Uno') }), [l] = x.lecciones; cierto(!('texto' in l) && !('contenido' in l), 'verCurso devuelve también el texto de cada lección'); const u = await c.leer(l.id); igual([u.titulo, u.texto ?? u.contenido], ['Uno', 'Texto de Uno']); })],
  ['Un curso puede empezar sin lecciones', () => aula(async (c) => igual((await c.crearCurso({ titulo: 'Pronto', lecciones: [] })).lecciones, []))],
  ['Lo que no existe es `null`', () => aula(async (c) => igual([await c.verCurso(99), await c.leer(99)], [null, null]))],
  ['Dos cursos no se llaman igual, y no queda nada a medias', () => aula(async (c, { sql }) => { await c.crearCurso({ titulo: 'Node', lecciones: L('Uno') }); const e = await lanza(() => c.crearCurso({ titulo: 'Node', lecciones: L('Dos') })); igual(e?.sqlState, '23505', 'El error de PostgreSQL'); igual((await sql('SELECT 1 FROM lecciones')).length, 1, 'Lecciones guardadas'); })],
  ['Dos lecciones no pueden tener el mismo puesto', () => aula(async (c, { sql }) => { const { id } = await c.crearCurso({ titulo: 'Node', lecciones: L('Uno', 'Dos') }); cierto(await lanza(() => sql('UPDATE lecciones SET orden = 1 WHERE curso_id = $1', [id])), 'Falta @@unique([cursoId, orden]) en Leccion'); })],
];
