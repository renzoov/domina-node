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
