const formato = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

/** 1250 → «12,50 €» */
export const euros = (centimos) => formato.format(centimos / 100);
