/** Cuánto se fue en cada tipo, de más a menos, con su tanto por ciento. */
export function porTipo(db, mes) {
  const filas = db.prepare(`
    SELECT tipo, SUM(importe) AS total, COUNT(*) AS cuantos FROM gastos
    WHERE fecha LIKE ? || '-%' GROUP BY tipo ORDER BY total DESC, tipo`).all(mes);
  const todo = filas.reduce((s, f) => s + f.total, 0);
  // Se reparten 100 puntos: primero los enteros, y lo que falta, a quien más decimales perdió
  const partes = filas.map((f, i) => ({ i, exacto: (f.total * 100) / todo }));
  const faltan = 100 - partes.reduce((s, p) => s + Math.floor(p.exacto), 0);
  const orden = [...partes].sort((a, b) => (b.exacto % 1) - (a.exacto % 1));
  const extra = new Set(orden.slice(0, faltan).map((p) => p.i));
  return filas.map((f, i) => {
    const porciento = Math.floor(partes[i].exacto) + (extra.has(i) ? 1 : 0);
    return { ...f, porciento };
  });
}

/** Cada presupuesto, con lo gastado ese mes y lo que queda. */
export function comoVan(db, mes) {
  return db.prepare(`
    SELECT p.tipo, p.importe, p.importe - COALESCE(SUM(g.importe), 0) AS queda
    FROM presupuestos p LEFT JOIN gastos g ON g.tipo = p.tipo AND g.fecha LIKE ? || '-%'
    GROUP BY p.tipo ORDER BY p.tipo`).all(mes).map((p) => ({ ...p, pasa: p.queda < 0 }));
}

/** Una celda de CSV. Excel ejecuta lo que empieza por = + - @, así que se le quita la fuerza. */
export function celda(valor) {
  let t = String(valor);
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return /[";\r\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
}

/** Un mes en CSV: punto y coma, coma decimal y una marca al principio para que Excel lea los acentos. */
export function enCsv(gastos) {
  const filas = gastos.map((g) => {
    const importe = (g.importe / 100).toFixed(2).replace('.', ',');
    return [celda(g.fecha), celda(g.tipo), celda(g.concepto), importe].join(';');
  });
  return `\uFEFF${['fecha;tipo;concepto;importe', ...filas].join('\r\n')}\r\n`;
}
