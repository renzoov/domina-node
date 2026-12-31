import { writeXlsx } from 'hucre';
import { nombreMes } from './formato.js';
import { resumir } from './resumen.js';

const DINERO = '#,##0.00 "€"';
const cabeza = (...textos) => textos.map((value) => ({ value, style: { font: { bold: true } } }));
// Excel no sabe de zonas: se le da la hora de Madrid como si fuera UTC, que es lo que enseña
const reloj = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'medium',
});
const enMadrid = (fecha) => new Date(`${reloj.format(fecha).replace(' ', 'T')}Z`);
// SUBTOTAL(109) suma solo lo que deja ver el filtro. Sin filas, la fórmula se apuntaría a sí misma.
// `formulaResult` es lo que se ve en Vista protegida, donde Excel no calcula
const total = (columna, filas, suma) => (
  filas ? { formula: `SUBTOTAL(109,${columna}2:${columna}${filas + 1})`, formulaResult: suma } : 0);

/** El mismo reporte, para seguir trabajando. Devuelve un Buffer. */
export async function crearExcel({ mes, productos, ventas, generado = new Date() }) {
  const vendidos = productos.filter((p) => p.centimos > 0), r = resumir({ mes, productos });
  const n = vendidos.length, suma = (campo) => vendidos.reduce((s, p) => s + p[campo], 0);
  return Buffer.from(await writeXlsx({
    sheets: [
      {
        name: 'Productos', freezePane: { rows: 1 }, autoFilter: { range: `A1:D${vendidos.length + 1}` },
        columns: [{ width: 32 }, { width: 11 }, { width: 15, numFmt: DINERO }, { width: 15, numFmt: DINERO }],
        rows: [
          cabeza('Producto', 'Unidades', 'Importe', 'Mes anterior'),
          ...vendidos.map((p) => [p.producto, p.unidades, p.centimos / 100, p.antes / 100]),
          [...cabeza('Total'), total('B', n, suma('unidades')), total('C', n, suma('centimos') / 100), total('D', n, suma('antes') / 100)],
        ],
      },
      {
        name: 'Ventas', freezePane: { rows: 1 }, autoFilter: { range: `A1:E${ventas.length + 1}` },
        columns: [{ width: 9 }, { width: 18, numFmt: 'dd/mm/yyyy hh:mm' }, { width: 32 }, { width: 10 }, { width: 13, numFmt: DINERO }],
        rows: [cabeza('Número', 'Fecha', 'Producto', 'Unidades', 'Importe'), ...ventas.map((v) => [v.id, enMadrid(v.creado), v.producto, v.cantidad, v.centimos / 100])],
      },
      { name: 'Notas', columns: [{ width: 70 }], rows: [[r.titulo], [r.pie], [`Mes: ${nombreMes(mes)}`], [`Generado: ${generado.toISOString()}`]] },
    ],
  }));
}
