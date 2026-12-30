import { cierto, igual, lanza } from './ayuda.mjs';
import { L, aula, migraciones, prisma } from './aula.mjs';
import { consultas } from './postgres.mjs';
const falla = async (f, nombre) => igual((await lanza(f))?.constructor.name, nombre, 'La clase del error');
export default [
  ['Otra migración, y las de antes siguen igual', async () => { cierto(migraciones().length >= 3, 'Falta la migración de las tablas nuevas'); await prisma('migration', 'check'); }],
  ['Apuntarse dos veces es estar apuntada', () => aula(async (c) => { const x = await c.crearCurso({ titulo: 'Node', lecciones: L('A', 'B', 'C') }); await c.apuntar(1, x.id); await c.apuntar(1, x.id); igual(await c.avance(1), [{ id: x.id, titulo: 'Node', total: 3, vistas: 0, porcentaje: 0 }]); igual(await c.avance(2), []); })],
  ['Marcar lecciones mueve el porcentaje, una sola vez cada una', () => aula(async (c) => { const x = await c.crearCurso({ titulo: 'Node', lecciones: L('A', 'B', 'C') }); await c.apuntar(1, x.id); await c.apuntar(2, x.id); await Promise.all([1, 2, 3].map(() => c.marcar(1, x.lecciones[0].id))); await c.marcar(1, x.lecciones[2].id); const [a] = await c.avance(1), [l] = await c.avance(2); igual([a.vistas, a.porcentaje, l.vistas], [2, 67, 0]); })],
  ['Un curso sin lecciones va al 0 %, no a `NaN`', () => aula(async (c) => { const x = await c.crearCurso({ titulo: 'Vacío', lecciones: [] }); await c.apuntar(1, x.id); igual((await c.avance(1))[0].porcentaje, 0); })],
  ['`NoExiste` y `NoApuntada`', () => aula(async (c) => { const x = await c.crearCurso({ titulo: 'Node', lecciones: L('A') }); await falla(() => c.apuntar(99, x.id), 'NoExiste'); await falla(() => c.apuntar(1, 99), 'NoExiste'); await falla(() => c.marcar(1, 99), 'NoExiste'); await falla(() => c.marcar(1, x.lecciones[0].id), 'NoApuntada'); })],
  ['Con treinta cursos, `avance` no hace treinta consultas', () => aula(async (c) => { for (let i = 0; i < 30; i++) await c.apuntar(1, (await c.crearCurso({ titulo: `C${i}`, lecciones: L('A') })).id); const { sale, hechas } = await consultas(() => c.avance(1)); igual(sale.length, 30); cierto(hechas.length <= 3, `Hace ${hechas.length} consultas. Bastan dos`); })],
];
