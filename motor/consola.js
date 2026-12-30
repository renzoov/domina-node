// Lo que `console` tiene además de log y error: tablas, grupos, cuentas y cronómetros.
export function creaConsola(c, util, bucle, mueve) {
  const ancho = (s) => util.getStringWidth?.(s) ?? [...s].length;
  function dibuja(cab, filas) {
    const w = cab.map((h, i) => Math.max(ancho(h), ...filas.map((f) => ancho(f[i]))) + 2), fila = (f) => '│' + f.map((x, i) => ` ${x}${' '.repeat(w[i] - ancho(x) - 1)}`).join('│') + '│', raya = (a, b, d) => a + w.map((n) => '─'.repeat(n)).join(b) + d;
    return [raya('┌', '┬', '┐'), fila(cab), raya('├', '┼', '┤'), ...filas.map(fila), raya('└', '┴', '┘')].join('\n');
  }
  c.table = (datos, columnas) => {
    if (datos === null || typeof datos !== 'object') return c.log(datos);
    const ver = (v) => util.inspect(v, { maxArrayLength: 3, breakLength: Infinity, depth: v !== null && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 2 ? -1 : 0 });
    const mapa = datos instanceof Map, lista = mapa || datos instanceof Set, entradas = mapa ? [...datos].map(([k, v], i) => [i, v, k]) : datos instanceof Set ? [...datos].map((v, i) => [i, v]) : Object.entries(datos);
    if (mapa) return c.log(dibuja(['(iteration index)', 'Key', 'Values'], entradas.map(([i, v, k]) => [String(i), ver(k), ver(v)])));
    const claves = columnas ? [...columnas] : [], sueltos = entradas.some(([, v]) => v === null || (typeof v !== 'object' && typeof v !== 'function'));
    if (!columnas) for (const [, v] of entradas) if (v !== null && typeof v === 'object') for (const k of Object.keys(v)) if (!claves.includes(k)) claves.push(k);
    c.log(dibuja([lista ? '(iteration index)' : '(index)', ...claves, ...(sueltos ? ['Values'] : [])], entradas.map(([i, v]) => { const o = v !== null && typeof v === 'object'; return [String(i), ...claves.map((k) => (o && Object.hasOwn(v, k) ? ver(v[k]) : '')), ...(sueltos ? [o ? '' : ver(v)] : [])]; })));
  };
  c.group = c.groupCollapsed = (...a) => { if (a.length) c.log(...a); mueve(2); }; c.groupEnd = () => mueve(-2);
  c.dir = (x, o) => c.log(util.inspect(x, { customInspect: false, ...o })); c.assert = (v, ...a) => { if (!v) typeof a[0] === 'string' ? c.warn(`Assertion failed: ${a[0]}`, ...a.slice(1)) : c.warn(a.length ? 'Assertion failed:' : 'Assertion failed', ...a); };
  const cuentas = new Map(), relojes = new Map(); c.count = (n = 'default') => { cuentas.set(n, (cuentas.get(n) ?? 0) + 1); c.log(`${n}: ${cuentas.get(n)}`); }; c.countReset = (n = 'default') => { cuentas.delete(n); };
  const va = (n) => { const ms = performance.now() - relojes.get(n); return `${n}: ${ms >= 1000 ? (ms / 1000).toFixed(3) + 's' : Number(ms.toFixed(3)) + 'ms'}`; }; c.time = (n = 'default') => { relojes.set(n, performance.now()); }; c.timeLog = (n = 'default', ...a) => c.log(va(n), ...a); c.timeEnd = (n = 'default') => { if (relojes.has(n)) { c.log(va(n)); relojes.delete(n); } };
}
