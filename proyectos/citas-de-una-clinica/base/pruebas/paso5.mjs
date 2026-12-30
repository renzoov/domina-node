import { igual } from './ayuda.mjs';
import { clinica } from './consulta.mjs';
import { consultas } from './postgres.mjs';
const llena = async (pon) => { let i = 0; for (const [me, pa, mes, estado] of [[1, 1, '03', 'hecha'], [1, 2, '03', 'falta'], [1, 2, '03', 'hecha'], [1, 3, '03', 'cancelada'], [1, 2, '04', 'falta'], [2, 2, '03', 'falta'], [2, 1, '03', 'falta'], [2, 1, '05', 'hecha']]) await pon(me, pa, `2030-${mes}-0${1 + (++i % 9)}T09:00:00Z`, estado); };
export default [
  ['El resumen por médico y mes, sin las canceladas', () => clinica(async (t, { pon }) => { await llena(pon); igual(await t.resumen({ desde: '2030-03-01', hasta: '2030-05-01' }), [{ medico: 'Soto', mes: '2030-03', total: 2, hechas: 0, faltaron: '100 %' }, { medico: 'Vega', mes: '2030-03', total: 3, hechas: 2, faltaron: '33 %' }, { medico: 'Vega', mes: '2030-04', total: 1, hechas: 0, faltaron: '100 %' }]); })],
  ['Quién falta más de la cuenta', () => clinica(async (t, { pon }) => { await llena(pon); igual(await t.faltones(), [{ nombre: 'Luis', faltas: 3 }]); igual(await t.faltones(1), [{ nombre: 'Luis', faltas: 3 }, { nombre: 'Ana', faltas: 1 }]); })],
  ['Suma la base: una consulta para cada informe', () => clinica(async (t, { pon }) => { await llena(pon); for (const [n, f] of [['resumen', () => t.resumen({ desde: '2030-01-01', hasta: '2031-01-01' })], ['faltones', () => t.faltones()]]) igual((await consultas(f)).hechas.length, 1, `Consultas de ${n}`); })],
  ['Sin datos, listas vacías', () => clinica(async (t) => igual([await t.resumen({ desde: '2030-01-01', hasta: '2031-01-01' }), await t.faltones()], [[], []]))],
];
