// Editores de la lección: escribir, ejecutar y, si hay servidor, enviarle peticiones.
import { pinta, limpio, consultas } from '../util/color';
import { basesDe } from '../util/paquetes.mjs';
import { cartero } from '../util/cartero.mjs';
import { ejecuta, type Resultado } from './motor';
import './pliega';

export function editor(caja: HTMLElement, texto: string, archivo = 'x.mjs') {
  caja.innerHTML = '<pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Código"></textarea>';
  const pre = caja.querySelector('pre')!, ta = caja.querySelector('textarea')!; const pon = () => { pre.innerHTML = pinta(ta.value, archivo) + '\n'; caja.dispatchEvent(new Event('cambia')); };
  ta.value = texto; pon(); ta.oninput = pon; ta.onscroll = () => { pre.scrollLeft = ta.scrollLeft; }; let salir = false;
  // Tab escribe dos espacios; con Escape antes, Tab vuelve a mover el foco
  ta.onkeydown = (e) => { if (e.key === 'Escape') { salir = true; return; } if (e.key === 'Tab' && !e.shiftKey && !salir) { e.preventDefault(); ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); pon(); } else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); const l = ta.value.slice(0, ta.selectionStart).split('\n').at(-1)!, s = l.match(/^\s*/)![0] + (/[{([]\s*$/.test(l) ? '  ' : ''); ta.setRangeText('\n' + s, ta.selectionStart, ta.selectionEnd, 'end'); pon(); } if (e.key !== 'Tab' && e.key !== 'Shift') salir = false; };
  return { get valor() { return ta.value; }, set valor(t: string) { ta.value = t; pon(); } };
}
/** El error como lo enseñaría Node, sin sus líneas internas */
export const errorCorto = (e: string) => { const l = e.split('\n').filter((x) => x.trim() && !/^Node\.js v/.test(x)); const i = l.findIndex((x) => /^(\[?\w*(?:Error|Rejection|Warning)\b|Uncaught)/.test(x)); return l.slice(Math.max(0, i)).slice(0, 8).join('\n'); };
/** Los colores de la terminal, como en Node */
const color = (t: string) => { let n = 0; return t.replace(/\x1b\[(\d+)m/g, (_, c) => { if (/^(0|2[2-9]|39|49)$/.test(c)) return n ? (n--, '</span>') : ''; n++; return `<span class="t${c}">`; }) + '</span>'.repeat(n); };
export function cuenta(r: Resultado, tope = r.tope ?? 3) {
  const fin = r.codigo === 'corte' ? `El programa no terminó: se detuvo a los ${tope} segundos.` : r.codigo === 'mucho' ? 'Escribió demasiado y se detuvo. ¿Hay un bucle sin fin?' : '';
  return (color(consultas(limpio(r.salida))) + (r.error ? `<span class="mal">${limpio(errorCorto(r.error))}</span>\n` : '') + (fin ? `<span class="mal">${fin}</span>` : '')).trimEnd() || '<i>(no escribió nada)</i>';
}
const espera = (a: Record<string, string>) => { const b = basesDe(a); return b.includes('postgres') ? 'Arrancando PostgreSQL… La primera vez tarda unos segundos.' : b.includes('mongo') ? 'Arrancando MongoDB…' : 'Ejecutando…'; };
document.querySelectorAll<HTMLElement>('[data-vivo]').forEach((d) => {
  const v = JSON.parse(d.dataset.vivo!) as { principal: string; archivos: Record<string, string>; args: string[]; pide: boolean; entrada?: string }, original = v.archivos[v.principal].trimEnd(), caja = d.querySelector<HTMLElement>('.cod')!, e = editor(caja, original, v.principal), sal = d.querySelector<HTMLElement>('.sal')!, otra = d.querySelector<HTMLButtonElement>('[data-otra]')!; let turno = 0;
  // Los demás archivos también se editan
  const mas = [...d.querySelectorAll<HTMLElement>('[data-archivo]')].map((x) => { const n = x.dataset.archivo!, texto = v.archivos[n].trimEnd(), c = x.querySelector<HTMLElement>('.cod')!; return { n, texto, c, e: editor(c, texto, n) }; }), revisa = () => { otra.hidden = e.valor === original && mas.every((m) => m.e.valor === m.texto); };
  for (const c of [caja, ...mas.map((m) => m.c)]) c.addEventListener('cambia', revisa); otra.onclick = () => { e.valor = original; mas.forEach((m) => { m.e.valor = m.texto; }); };
  const archivos = () => ({ ...v.archivos, ...Object.fromEntries(mas.map((m) => [m.n, m.e.valor + '\n'])), [v.principal]: e.valor + '\n' });
  const corre = async () => { const yo = ++turno; sal.textContent = espera(archivos()); const r = await ejecuta({ archivos: archivos(), principal: v.principal, argv: v.args, entrada: d.querySelector<HTMLTextAreaElement>('.teclas textarea')?.value ?? v.entrada }); if (yo === turno) sal.innerHTML = cuenta(r); };
  d.querySelector<HTMLButtonElement>('[data-corre]')?.addEventListener('click', corre);
  const f = d.querySelector<HTMLFormElement>('.url'); if (f) {
    const m = f.querySelector('select')!, i = f.querySelector('input')!, c = f.querySelector('textarea')!; m.onchange = () => { c.hidden = /GET|DELETE/.test(m.value); };
    f.onsubmit = async (ev) => { ev.preventDefault(); const yo = ++turno, ruta = i.value.startsWith('/') ? i.value : '/' + i.value; sal.textContent = basesDe(archivos()).length ? espera(archivos()) : 'Enviando…';
      const r = await ejecuta({ archivos: { ...archivos(), '_pide.mjs': cartero(v.principal, `${m.value} ${encodeURI(decodeURI(ruta)).replace(/ /g, '%20')}${!c.hidden && c.value.trim() ? ' ' + c.value.trim() : ''}`) }, principal: '_pide.mjs' }); if (yo !== turno) return;
      const [antes, x] = r.salida.split('@@'); if (!x) { sal.innerHTML = r.codigo === 'corte' ? `${limpio(antes)}<span class="mal">El servidor no respondió. ¿Falta un respuesta.end()?</span>` : cuenta(r); return; }
      const o = JSON.parse(x.split('\n')[0]); sal.innerHTML = `${antes || r.error ? `<small class="con">consola del servidor</small>\n${limpio(antes)}${r.error ? `<span class="mal">${limpio(errorCorto(r.error))}</span>\n` : ''}` : ''}<small class="con">respuesta</small>\n<b class="e${String(o.estado)[0]}">${o.estado} ${limpio(o.nombre)}</b>${o.tipo ? `\n<span class="m">content-type: ${limpio(o.tipo)}</span>` : ''}${o.lugar ? `\n<span class="m">location: ${limpio(o.lugar)}</span>` : ''}\n${limpio(o.texto)}`;
      if (/text\/html/.test(o.tipo ?? '') && o.texto.trim()) { const v = document.createElement('div'); v.className = 'vista'; v.innerHTML = '<small class="con">así se ve</small><iframe sandbox title="La página que respondió el servidor"></iframe>'; v.querySelector('iframe')!.srcdoc = o.texto; sal.append(v); } };
  }
  caja.addEventListener('keydown', (k) => { if (k.key === 'Enter' && (k.ctrlKey || k.metaKey)) { k.preventDefault(); if (f) f.requestSubmit(); else corre(); } }, true);
});
document.querySelectorAll<HTMLElement>('.predice').forEach((d) => { const bs = [...d.querySelectorAll<HTMLButtonElement>('.op')], ok = Number(d.dataset.correcta); bs.forEach((b, i) => { b.onclick = () => { bs.forEach((x, j) => { x.disabled = true; if (j === ok) x.classList.add('ok'); }); if (i !== ok) b.classList.add('no'); d.querySelector<HTMLElement>('.rev')!.hidden = false; }; }); });
document.querySelectorAll<HTMLElement>('.msj').forEach((d) => { const bs = [...d.querySelectorAll('button')]; bs.forEach((b) => { b.onclick = () => bs.forEach((x) => { const si = x === b; x.setAttribute('aria-expanded', String(si)); (x.nextElementSibling as HTMLElement).hidden = !si; }); }); });
