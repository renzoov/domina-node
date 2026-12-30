/** Cuánto se fue en cada tipo, de más a menos, con su tanto por ciento. */
export function porTipo(db, mes) {
  const filas = db.prepare(`
    SELECT tipo, SUM(importe) AS total, COUNT(*) AS cuantos FROM gastos
    WHERE fecha LIKE ? || '-%' GROUP BY tipo ORDER BY total DESC, tipo`).all(mes);
  const todo = filas.reduce((s, f) => s + f.total, 0);
  // Se reparten 100 puntos: primero los enteros, y lo que falta, a quien más decimales perdió
  const partes = filas.map((f, i) => ({ i, exacto: (f.total * 100) / todo }));
  let faltan = 100 - partes.reduce((s, p) => s + Math.floor(p.exacto), 0);
  const extra = new Set([...partes].sort((a, b) => (b.exacto % 1) - (a.exacto % 1)).slice(0, faltan).map((p) => p.i));
  return filas.map((f, i) => ({ ...f, porciento: Math.floor(partes[i].exacto) + (extra.has(i) ? 1 : 0) }));
}

/** Una celda de CSV. Excel ejecuta lo que empieza por = + - @, así que se le quita la fuerza. */
export function celda(valor) {
  let t = String(valor);
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return /[";\r\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
}

/** Un mes en CSV: punto y coma, coma decimal y una marca al principio para que Excel lea los acentos. */
export function enCsv(gastos) {
  const filas = gastos.map((g) => [g.fecha, g.tipo, g.concepto].map(celda).concat((g.importe / 100).toFixed(2).replace('.', ',')).join(';'));
  return `\uFEFF${['fecha;tipo;concepto;importe', ...filas].join('\r\n')}\r\n`;
}
