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
