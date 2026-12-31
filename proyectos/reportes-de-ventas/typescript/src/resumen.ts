import type { Producto } from './consultas.ts';
import { eurosRedondos, nombreMes } from './formato.ts';

/** Lo que se puede sumar de un producto. El nombre, no. */
export type Cifra = Exclude<keyof Producto, 'producto'>;
export interface Resumen { total: number; titulo: string; destacado: string; pie: string }

export const suma = (lista: Producto[], que: Cifra) => lista.reduce((t, x) => t + x[que], 0);
const porciento = (n: number) => `${Math.abs(Math.round(n * 100))} %`;

/** Las frases del reporte. Entran números, salen textos: se prueba sin abrir un PDF. */
export function resumir({ mes, productos }: { mes: string; productos: Producto[] }): Resumen {
  const total = suma(productos, 'centimos'), antes = suma(productos, 'antes');
  const vendidos = productos.filter((p) => p.centimos > 0);
  const base = `Ventas de ${nombreMes(mes)}: ${eurosRedondos(total)}`;
  const cambio = antes ? (total - antes) / antes : null;
  let compara = '';
  if (cambio !== null) {
    compara = Math.round(cambio * 100) === 0 ? ', igual que el mes anterior'
      : `, un ${porciento(cambio)} ${cambio > 0 ? 'más' : 'menos'} que el mes anterior`;
  }
  const [mejor] = vendidos.toSorted((a, b) => b.centimos - a.centimos);
  return {
    total, titulo: base + compara,
    destacado: mejor ? `${mejor.producto} es el ${porciento(mejor.centimos / total)} de lo vendido.` : 'No hubo ventas.',
    pie: `${nombreMes(mes)}, hora de Madrid. IVA incluido, sin devoluciones.`,
  };
}

/** Los primeros, y el resto junto. El total no cambia. */
export function agrupar(productos: Producto[], cuantos = 6): Producto[] {
  const orden = productos.filter((p) => p.centimos > 0).toSorted((a, b) => b.centimos - a.centimos);
  if (orden.length <= cuantos) return orden;
  const resto = orden.slice(cuantos - 1);
  return [...orden.slice(0, cuantos - 1), {
    producto: `Otros (${resto.length})`, unidades: suma(resto, 'unidades'),
    centimos: suma(resto, 'centimos'), antes: suma(resto, 'antes'),
  }];
}
