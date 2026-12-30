// Buscador de una página de apoyo: deja a la vista las fichas que tienen todas las palabras, sin distinguir tildes.
const llano = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function filtro([uno, varios]: [string, string]) {
  const campo = document.querySelector<HTMLInputElement>('[data-busca]')!, hay = document.querySelector('[data-hay]')!, fichas = [...document.querySelectorAll<HTMLElement>('[data-ficha]')], grupos = [...document.querySelectorAll<HTMLElement>('[data-grupo]')], textos = new Map(fichas.map((f) => [f, llano(f.dataset.ficha!)]));
  campo.addEventListener('input', () => {
    const ps = llano(campo.value).split(/\s+/).filter(Boolean); let n = 0;
    for (const f of fichas) { f.hidden = !ps.every((p) => textos.get(f)!.includes(p)); if (!f.hidden) n++; }
    for (const g of grupos) g.hidden = !g.querySelector('[data-ficha]:not([hidden])');
    hay.textContent = !ps.length ? '' : n ? `${n} ${n === 1 ? uno : varios}` : 'Nada tiene esas palabras. Prueba con una sola.';
  });
}
/** Botones «Copiar» de una ficha. Cada línea del código es un bloque: el salto entre líneas se escribe al copiar */
export function copia() {
  document.querySelectorAll<HTMLButtonElement>('[data-copia]').forEach((b) => {
    const t = b.firstChild!, antes = t.textContent!;
    b.onclick = async () => { const cods = b.closest('article')!.querySelectorAll('.cod'), c = [...cods[cods.length - 1].querySelectorAll('.l')].map((l) => l.textContent!.trimEnd()).join('\n'); try { await navigator.clipboard.writeText(c); t.textContent = 'Copiado'; } catch { t.textContent = 'Selecciona y copia'; } setTimeout(() => { t.textContent = antes; }, 1800); };
  });
}
/** Buscador de errores: vale una palabra o el mensaje entero. Gana el que nombra su código; si ninguno, los que comparten más palabras */
export function pega() {
  const campo = document.querySelector<HTMLInputElement>('[data-pega]')!, hay = document.querySelector('[data-hay]')!, grupos = [...document.querySelectorAll<HTMLElement>('[data-grupo]')];
  const palabras = (s: string) => llano(s).split(/[^a-z0-9_]+/).filter((p) => p.length > 1);
  const fs = [...document.querySelectorAll<HTMLElement>('[data-codigo]')].map((e) => ({ e, codigos: (e.dataset.buscaEn!.match(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b|\bE[A-Z]{4,}\b/g) ?? []).map(llano), texto: llano(e.dataset.buscaEn!), pal: new Set(palabras(e.dataset.buscaEn!)) }));
  const busca = () => {
    const q = campo.value.trim(), ps = [...new Set(palabras(q))]; let van = fs;
    if (q) {
      const porCodigo = fs.filter((f) => f.codigos.some((c) => ps.includes(c)));
      if (porCodigo.length) van = porCodigo;
      else { const todas = fs.filter((f) => ps.every((p) => f.texto.includes(p))); if (todas.length) van = todas; else { const n = fs.map((f) => ps.filter((p) => p.length > 3 && f.pal.has(p)).length), max = Math.max(...n); van = max > 1 ? fs.filter((_, i) => n[i] === max) : []; } }
    }
    for (const f of fs) f.e.hidden = !van.includes(f);
    for (const g of grupos) g.hidden = !g.querySelector('[data-codigo]:not([hidden])');
    hay.textContent = !q ? '' : van.length ? `${van.length} ${van.length === 1 ? 'error' : 'errores'}` : 'Ese no está. Prueba solo con el código, como ENOENT.';
  };
  campo.addEventListener('input', busca); if (campo.value) busca();
}
