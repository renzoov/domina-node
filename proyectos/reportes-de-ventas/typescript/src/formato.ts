// Cómo se escriben las cosas. Un mes es un texto: '2026-03'.
const dinero = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
const redondo = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
const nombre = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const limpio = (t: string) => t.replace(/[\u00a0\u202f]/g, ' ');

export const euros = (centimos: number) => limpio(dinero.format(centimos / 100));
export const eurosRedondos = (centimos: number) => limpio(redondo.format(centimos / 100));
export const nombreMes = (mes: string) => nombre.format(new Date(`${mes}-01T00:00:00Z`));
