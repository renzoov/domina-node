// Lo que comparten las dos páginas: quién eres, las salas y cómo se dibuja un mensaje.
export const $ = (q) => document.querySelector(q);
const q = new URLSearchParams(location.search);
export const nombre = q.get('nombre'), sala = q.get('sala') ?? 'casa';
export const nota = (texto) => { $('#nota').textContent = texto; };

const crea = (etiqueta, clase, texto = '') => Object.assign(document.createElement(etiqueta), { className: clase, textContent: texto });
// Cada nombre tiene siempre el mismo color
const color = (n) => `tono-${[...n].reduce((s, l) => s + l.codePointAt(0), 0) % 5}`;
const cara = (n) => { const c = crea('span', `cara ${color(n)}`, n[0].toUpperCase()); c.ariaHidden = 'true'; return c; };

export function mensaje({ de = '', texto }) {
  const m = crea('div', de === nombre ? 'mensaje mio' : 'mensaje'), globo = crea('div', 'globo');
  if (de) globo.append(crea('b', '', de));
  globo.append(crea('p', '', texto));
  if (de) m.append(cara(de));
  m.append(globo);
  $('#hilo').append(m);
  $('#hilo').scrollTop = 1e9;
}
export const gente = (nombres) => $('#gente').replaceChildren(...nombres.map((n) => { const li = crea('li', ''); li.append(cara(n), n); return li; }));

$('#sala').textContent = sala;
for (const s of ['casa', 'trabajo', 'viaje']) {
  const a = Object.assign(crea('a', '', s), { href: `?${new URLSearchParams({ nombre: nombre ?? '', sala: s })}` });
  if (s === sala) a.setAttribute('aria-current', 'page');
  $('#salas').append(a);
}
if (!nombre) $('#entrar').showModal();
