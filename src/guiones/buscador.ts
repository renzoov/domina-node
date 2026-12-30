// El buscador de todo el sitio: tienen que estar todas las palabras; pesa más lo que está en el título.
export interface Entrada { t: string; u: string; k: string; d: string; b: string }
const llano = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const VACIAS = new Set('a al como con de del el en es la las lo los para por que se sin su un una y'.split(' '));
const PESO: Record<string, number> = { Lección: 3, Error: 2, '¿Cuál uso?': 1 }, preparadas = new WeakMap<Entrada[], [string, string, string][]>();
/** Empieza una palabra con `p`. Así «ruta» encuentra «rutas», y «api» no encuentra «rápido» */
const empieza = (t: string, p: string) => { for (let i = t.indexOf(p); i >= 0; i = t.indexOf(p, i + 1)) if (!i || !/[a-z0-9]/.test(t[i - 1])) return true; return false; };
export function busca(todo: Entrada[], texto: string): Entrada[] {
  const q = llano(texto).trim(), dichas = q.split(/[^a-z0-9_.]+/).filter(Boolean), utiles = dichas.filter((p) => !VACIAS.has(p)), ps = utiles.length ? utiles : dichas; if (!ps.length) return [];
  if (!preparadas.has(todo)) preparadas.set(todo, todo.map((e) => [llano(e.t), llano(e.d), llano(e.b)])); const pre = preparadas.get(todo)!;
  // Singular y plural valen lo mismo
  const raiz = (p: string) => (p.length > 4 ? p.replace(/(?<=[^aeious])es$|s$/, '') : p);
  return todo.map((e, i) => {
    const [t, d, b] = pre[i]; let n = 0;
    for (const p of ps.map(raiz)) { const v = empieza(t, p) ? 10 : empieza(d, p) ? 4 : empieza(b, p) ? 2 : 0; if (!v) return { e, n: 0 }; n += v; }
    if (t === q) n += 30; else if (t.startsWith(q)) n += 8; else if (t.includes(q)) n += 5;
    return { e, n: n + (PESO[e.k] ?? 0) };
  }).filter((x) => x.n).sort((a, b) => b.n - a.n).map((x) => x.e);
}
