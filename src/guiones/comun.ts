// En todas las páginas: fondo, menú del teléfono, buscador del menú y progreso.
import { lienzo } from './lienzo.js';
import { dibujos } from './trenes.js';
import { pinta } from './progreso';
lienzo(document.querySelector('#fondo'), dibujos.fondo); pinta(); addEventListener('storage', pinta); addEventListener('pageshow', pinta);
// En Proyectos no hay menú
const lado = document.querySelector<HTMLElement>('.lado'); if (lado) menu(lado);
function menu(lado: HTMLElement) {
const abre = document.querySelector<HTMLButtonElement>('.abre')!, velo = document.querySelector<HTMLElement>('.velo')!;
const pon = (v: boolean) => { document.body.classList.toggle('menu', v); abre.setAttribute('aria-expanded', String(v)); if (v) lado.querySelector<HTMLElement>('.cierra')!.focus(); else if (lado.contains(document.activeElement)) abre.focus(); };
abre.onclick = () => pon(true); velo.onclick = () => pon(false); lado.querySelector<HTMLButtonElement>('.cierra')!.onclick = () => pon(false); addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu')) pon(false); });
const aqui = lado.querySelector<HTMLElement>('[aria-current]'); if (aqui) lado.scrollTop = Math.max(0, aqui.offsetTop - lado.clientHeight / 2);
// Buscar por título: deja a la vista solo lo que coincide
const b = lado.querySelector<HTMLInputElement>('.busca')!, plano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), abiertas = new Set([...lado.querySelectorAll('details[open]')]);
b.oninput = () => { const q = plano(b.value.trim()); lado.querySelector<HTMLElement>('.todo')!.hidden = !q; let n = 0; lado.querySelectorAll<HTMLElement>('.secs > li').forEach((s) => { const d = s.querySelector('details')!, todo = q && plano(d.querySelector('summary span')!.textContent!).includes(q); let hay = 0; s.querySelectorAll<HTMLElement>('.sub li').forEach((l) => { const si = !q || todo || plano(l.textContent!).includes(q); l.hidden = !si; if (si) hay++; }); s.hidden = !hay; n += hay; d.open = q ? true : abiertas.has(d); }); lado.querySelector<HTMLElement>('.nada')!.hidden = n > 0; };
}
