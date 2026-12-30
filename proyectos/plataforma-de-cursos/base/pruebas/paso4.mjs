import { cierto, igual } from './ayuda.mjs';
import { L, aula } from './aula.mjs';
import { consultas } from './postgres.mjs';
const llena = async (c) => { const x = await c.crearCurso({ titulo: 'Node', lecciones: L('A', 'B') }), y = await c.crearCurso({ titulo: 'Arroz al 100%', lecciones: L('C') }), z = await c.crearCurso({ titulo: 'Zen', lecciones: [] }); for (const p of [1, 2, 3]) await c.apuntar(p, y.id); await c.apuntar(1, x.id); return { x, y, z }; };
export default [
  ['`catalogo` cuenta lecciones y personas, y ordena por gente', () => aula(async (c) => { const { x, y, z } = await llena(c); igual(await c.catalogo(), [{ id: y.id, titulo: 'Arroz al 100%', lecciones: 1, personas: 3 }, { id: x.id, titulo: 'Node', lecciones: 2, personas: 1 }, { id: z.id, titulo: 'Zen', lecciones: 0, personas: 0 }]); })],
  ['Busca por el título, sin mirar mayúsculas', () => aula(async (c) => { await llena(c); const b = async (texto) => (await c.catalogo({ texto })).map((x) => x.titulo); igual([await b('ARROZ'), await b('no'), await b('nada'), await b('0%'), await b('_')], [['Arroz al 100%'], ['Node'], [], ['Arroz al 100%'], []], 'Un % o un _ que escribe la persona son letras. Los títulos'); })],
  ['Con veinte cursos, una o dos consultas', () => aula(async (c) => { for (let i = 0; i < 20; i++) await c.crearCurso({ titulo: `C${i}`, lecciones: L('A') }); const { sale, hechas } = await consultas(() => c.catalogo()); igual(sale.length, 20); cierto(hechas.length <= 3, `Hace ${hechas.length} consultas: cuenta dentro de include`); })],
  ['`sinEmpezar`: quien se apuntó y no ha abierto nada **de ese curso**', () => aula(async (c) => { const { x, y } = await llena(c); await c.marcar(2, y.lecciones[0].id); await c.marcar(1, x.lecciones[0].id); igual(await c.sinEmpezar(y.id), ['Ana', 'Eva']); igual(await c.sinEmpezar(x.id), []); })],
];
