// Progreso: solo en este navegador. { hechas: { '2-3': fecha }, ejercicios: { '2-3': ['id'] }, ultima: '/direccion' }
interface Progreso { hechas: Record<string, number>; ejercicios: Record<string, string[]>; ultima?: string }
const K = 'domina-node:progreso';
/** Aviso para la página: el progreso cambió, aquí o en otra pestaña */
export const CAMBIO = 'domina:progreso';
export function lee(): Progreso { try { const p = JSON.parse(localStorage.getItem(K) ?? '{}'); return { ...p, hechas: p.hechas ?? {}, ejercicios: p.ejercicios ?? {} }; } catch { return { hechas: {}, ejercicios: {} }; } }
export function guarda(f: (p: Progreso) => void) { const p = lee(); f(p); try { localStorage.setItem(K, JSON.stringify(p)); } catch { /* sin permiso para guardar: se sigue sin progreso */ } pinta(); }
/** Pone en el menú lo que ya está hecho, y avisa a la página */
export function pinta() {
  const p = lee(); let n = 0;
  document.querySelectorAll<HTMLElement>('.secs > li').forEach((li) => { const ids = (li.dataset.ids ?? '').split(' ').filter(Boolean), h = ids.filter((i) => p.hechas[i]).length; n += h; li.querySelector('small')!.textContent = `${h}/${li.dataset.total}`; li.querySelector('summary')!.classList.toggle('hecha', h === Number(li.dataset.total)); });
  document.querySelectorAll<HTMLElement>('.sub [data-id]').forEach((a) => a.classList.toggle('ok', !!p.hechas[a.dataset.id!]));
  const a = document.querySelector<HTMLElement>('.avance'); if (a) { const t = Number(a.dataset.total); a.querySelector('span')!.textContent = `${n} de ${t} lecciones`; a.querySelector<HTMLElement>('i')!.style.width = `${(n / t) * 100}%`; }
  // Arriba, lo leído de cada línea
  document.querySelectorAll<HTMLElement>('a.lin').forEach((l) => { const t = Number(l.dataset.total), h = Object.keys(p.hechas).filter((k) => /^\d+-\d+$/.test(k) && Number(k.split('-')[0]) >= Number(l.dataset.de) && Number(k.split('-')[0]) <= Number(l.dataset.a)).length; l.querySelector('[data-van-linea]')!.textContent = String(h); l.querySelector<HTMLElement>('u')!.style.width = `${(h / t) * 100}%`; });
  document.dispatchEvent(new Event(CAMBIO));
}
