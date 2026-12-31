// Funciones que las plantillas usan por su nombre: {{euros importe}}
const dinero = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const diaLargo = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** 1250 → «12,50 €» */
export const euros = (centimos) => dinero.format(centimos / 100);
/** '2026-03-09' → «9 de marzo» */
export const dia = (texto) => diaLargo.format(new Date(`${texto}T00:00:00Z`));
/** {{#si a b}}iguales{{else}}distintos{{/si}} */
export function si(a, b, opciones) {
  return a === b ? opciones.fn(this) : opciones.inverse(this);
}
const mesLargo = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' });
/** '2026-03' → «marzo de 2026» */
export const nombreMes = (texto) => mesLargo.format(new Date(`${texto}-01T00:00:00Z`));
export const positivo = Math.abs;
