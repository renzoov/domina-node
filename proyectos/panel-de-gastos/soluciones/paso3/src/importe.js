/** «1.234,50», «1234.5» o «12» → céntimos. Si no se entiende, null. */
export function aCentimos(texto) {
  let t = String(texto ?? '').replace(/[\s€]/g, '');
  if (t.includes(',')) {
    if (!/^(\d+|\d{1,3}(\.\d{3})+),\d{1,2}$/.test(t)) return null;
    t = t.replaceAll('.', '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replaceAll('.', '');      // 1.234 son mil
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const [enteros, resto = ''] = t.split('.');
  const n = Number(enteros) * 100 + Number(resto.padEnd(2, '0'));            // sin pasar por decimales
  return n > 0 && Number.isSafeInteger(n) ? n : null;
}
