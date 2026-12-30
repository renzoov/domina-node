import { cierto, igual } from './ayuda.mjs';
import { L, aula, migra, migraciones, prisma } from './aula.mjs';
import { conBase } from './postgres.mjs';
export default [
  ['`texto` pasa a ser `contenido`, **con lo que había dentro**', () => conBase(async ({ url, sql }) => {
    const m = migraciones(); cierto(m.length >= 4, 'Falta la migración del cambio de nombre'); await migra(url, '--to', m[2]);
    await sql("INSERT INTO cursos (titulo) VALUES ('Node')"); await sql("INSERT INTO lecciones (titulo, texto, orden, curso_id) VALUES ('A', 'Lo que escribí ayer', 1, 1)"); await migra(url);
    igual(await sql('SELECT contenido, minutos FROM lecciones'), [{ contenido: 'Lo que escribí ayer', minutos: 5 }]);
  })],
  ['El contrato y las migraciones van juntos', () => prisma('migration', 'check')],
  ['El código usa los nombres nuevos', () => aula(async (c) => { const x = await c.crearCurso({ titulo: 'Node', lecciones: [{ titulo: 'A', contenido: 'Hola', minutos: 12 }, { titulo: 'B', contenido: 'Adiós' }] }); igual(x.lecciones.map((l) => [l.titulo, l.minutos]), [['A', 12], ['B', 5]]); const { titulo, contenido, minutos } = await c.leer(x.lecciones[0].id); igual({ titulo, contenido, minutos }, { titulo: 'A', contenido: 'Hola', minutos: 12 }); })],
  ['Y lo demás sigue igual', () => aula(async (c) => { const x = await c.crearCurso({ titulo: 'Node', lecciones: L('A', 'B') }); await c.apuntar(1, x.id); await c.marcar(1, x.lecciones[0].id); igual((await c.avance(1))[0].porcentaje, 50); igual((await c.mover(x.lecciones[1].id, 1)).lecciones.map((l) => l.titulo), ['B', 'A']); })],
];
