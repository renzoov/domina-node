import { cierto, igual } from './ayuda.mjs';
import { DIA, clinica } from './consulta.mjs';
import { consultas } from './postgres.mjs';
const cien = (sql) => sql("INSERT INTO citas (medico_id, paciente_id, inicio) SELECT 1 + i % 2, 1 + i % 3, timestamptz '2030-03-11T00:00:00Z' + i * interval '5 minutes' FROM generate_series(1, 100) i");
export default [
  ['Cien citas, dos consultas como mucho', () => clinica(async (t, { sql }) => { await cien(sql); const { sale, hechas } = await consultas(() => t.agenda(DIA)); igual(sale.length, 100); cierto(hechas.length <= 2, `Hace ${hechas.length} consultas`); igual([sale[0].medico, sale[0].paciente, sale[0].hora], ['Soto', 'Luis', '00:05']); })],
  ['Sin traer lo que nadie va a mirar', () => clinica(async (t, { sql }) => { await cien(sql); const { hechas } = await consultas(() => t.agenda(DIA)); cierto(!/correo|nota_privada|motivo|especialidad/.test(hechas.join(' ')), 'La consulta trae columnas de más: usa attributes también dentro de include'); })],
  ['`porMedico`: todos los que trabajan, también sin citas', () => clinica(async (t, { pon }) => { await pon(1, 2, '10:00'); await pon(1, 1, '09:00'); await pon(1, 3, '11:00', 'cancelada'); igual(await t.porMedico(DIA), [{ medico: 'Soto', citas: [] }, { medico: 'Vega', citas: ['09:00 Ana', '10:00 Luis'] }]); })],
  ['También en pocas consultas', () => clinica(async (t, { sql }) => { await cien(sql); const { sale, hechas } = await consultas(() => t.porMedico(DIA)); igual(sale.map((x) => x.citas.length), [50, 50]); cierto(hechas.length <= 3, `Hace ${hechas.length} consultas`); })],
];
