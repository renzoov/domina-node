import pdfmake from 'pdfmake';
import Roboto from 'pdfmake/fonts/Roboto.js';
import type { Content, TableCell } from 'pdfmake/interfaces.js';
import type { Mes, Producto } from './consultas.ts';
import { euros } from './formato.ts';
import { barras, linea } from './graficos.ts';
import { agrupar, resumir } from './resumen.ts';

interface Reporte { mes: string; meses: Mes[]; productos: Producto[]; generado?: Date }

pdfmake.addFonts(Roboto);
// Un nombre de producto no puede pedir direcciones, ni leer archivos
pdfmake.setUrlAccessPolicy(() => false);
pdfmake.setLocalAccessPolicy((ruta) => /[\\/]pdfmake[\\/]/.test(ruta));

const derecha = (text: string, mas: { bold?: boolean } = {}) => ({ text, alignment: 'right' as const, ...mas });
const cambio = ({ centimos, antes }: Producto) => {
  if (!antes) return 'nuevo';
  const parte = Math.abs(Math.round(((centimos - antes) / antes) * 100));
  return `${centimos >= antes ? '+' : '−'}${parte} %`;
};

/** El reporte de un mes. `generado` es la fecha en que se hizo. Devuelve un Buffer. */
export async function crearPdf({ mes, meses, productos, generado = new Date() }: Reporte): Promise<Buffer> {
  const r = resumir({ mes, productos }), vendidos = productos.filter((p) => p.centimos > 0);
  const cuando = generado.toISOString().slice(0, 16).replace('T', ' ');
  const conVentas: Content[] = vendidos.length ? [
    { svg: barras({ titulo: r.destacado, datos: agrupar(productos).map((p) => ({ nombre: p.producto, valor: p.centimos })) }), margin: [0, 0, 0, 14] },
    {
      layout: 'lightHorizontalLines',
      table: {
        headerRows: 1, dontBreakRows: true, keepWithHeaderRows: 1,
        widths: ['*', 'auto', 'auto', 'auto'],
        body: [
          ['Producto', 'Unidades', 'Importe', 'Cambio'].map((text, i): TableCell => (
            { text, bold: true, alignment: i ? 'right' : 'left' })),
          ...vendidos.map((p) => [
            p.producto, derecha(String(p.unidades)), derecha(euros(p.centimos)), derecha(cambio(p)),
          ]),
          [{ text: 'Total', bold: true }, '', derecha(euros(r.total), { bold: true }), ''],
        ],
      },
    },
  ] : [{ text: r.destacado }];
  return pdfmake.createPdf({
    info: { title: r.titulo }, pageSize: 'A4', pageMargins: [40, 50, 40, 50], defaultStyle: { fontSize: 10 },
    header: { text: r.pie, margin: [40, 22], fontSize: 8, color: '#666666' },
    footer: (pagina, paginas) => ({
      margin: [40, 15], fontSize: 8, color: '#666666',
      columns: [`Generado el ${cuando} UTC`, derecha(`Página ${pagina} de ${paginas}`)],
    }),
    content: [
      { text: r.titulo, fontSize: 18, bold: true, margin: [0, 0, 0, 14] },
      { svg: linea({ titulo: 'Los últimos meses', datos: meses.map((m) => ({ nombre: `${m.mes.slice(5)}/${m.mes.slice(2, 4)}`, valor: m.centimos })) }), margin: [0, 0, 0, 14] },
      ...conVentas,
    ],
  }).getBuffer();
}
