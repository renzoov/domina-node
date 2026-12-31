// La página del restaurante. Ya está hecha: solo habla con tu API, y enseña lo que le contestas.
const $ = (que) => document.querySelector(que);
// Crea un elemento: h('p', { className: 'nota' }, 'Hola')
const h = (etiqueta, datos = {}, ...dentro) => {
  const x = Object.assign(document.createElement(etiqueta), datos);
  x.append(...dentro.filter((y) => y != null && y !== false));
  return x;
};
// Habla con tu API. Si responde mal, lanza un error con lo que dijo
async function pide(ruta, metodo = 'GET', cuerpo, cabeceras = {}) {
  const r = await fetch(ruta, {
    method: metodo, headers: { ...(cuerpo && { 'Content-Type': 'application/json' }), ...cabeceras },
    body: cuerpo && JSON.stringify(cuerpo),
  });
  if (r.status === 204) return null;
  const datos = await r.json().catch(() => null), dice = datos?.error?.mensaje ?? datos?.error;
  if (r.ok && datos !== null) return datos;
  // Sin JSON, o con un 501, es que esa parte todavía no está escrita
  const falta = r.status === 501 || datos === null;
  throw Object.assign(new Error([dice ?? 'Esta parte todavía no está escrita'].flat().join('. ')), { falta });
}
let reloj;
function avisa(texto, mal = false) {
  $('#aviso').replaceChildren(h('p', { className: mal ? 'mal' : '' }, texto));
  clearTimeout(reloj);
  reloj = setTimeout(() => $('#aviso').replaceChildren(), 6000);
}
// Hace algo que cambia datos, y enseña el error si lo hay
const intenta = async (hacer) => {
  try { return await hacer(); } catch (error) { avisa(error.message, true); }
};
const vacio = (error) => h('p', { className: error.falta ? 'falta' : 'nada' }, error.message);

// Las cuatro mesas de migraciones/001-inicio.sql, y dónde están en la sala
const MESAS = [
  { id: 1, sillas: 2, x: 110, y: 110 }, { id: 2, sillas: 2, x: 110, y: 290 },
  { id: 3, sillas: 4, x: 300, y: 200 }, { id: 4, sillas: 6, x: 510, y: 200 },
];
const form = $('#pide'), datos = () => {
  const { dia, hora, personas } = Object.fromEntries(new FormData(form));
  return { dia, hora, personas: Number(personas) };
};
const token = () => ({ Authorization: `Bearer ${$('#quien').value}-secreto` });

const opciones = (donde, nombre, lista, elegida) => $(donde).append(...lista.map((x) => h('label', {},
  h('input', { type: 'radio', name: nombre, value: x, checked: x === elegida }), h('span', {}, x))));
opciones('#comer', 'hora', ['13:00', '13:30', '14:00', '14:30', '15:00', '15:30']);
opciones('#cenar', 'hora', ['20:00', '20:30', '21:00', '21:30', '22:00', '22:30'], '21:00');
opciones('#personas', 'personas', ['1', '2', '3', '4', '5', '6'], '2');
const manana = new Date(Date.now() + 86_400_000);
form.dia.value = new URLSearchParams(location.search).get('dia') ?? manana.toISOString().slice(0, 10);

function dibuja({ id, sillas, x, y }, estado) {
  const ancho = 30 + sillas * 15, porLado = sillas / 2;
  const deLado = (dy) => Array.from({ length: porLado }, (_, i) => {
    const cx = x + (i - (porLado - 1) / 2) * 38;
    return `<rect class="silla" x="${cx - 13}" y="${y + dy}" width="26" height="16" rx="6"/>`;
  }).join('');
  return `<g class="${estado}">${deLado(-52)}${deLado(36)}
    <rect class="mesa" x="${x - ancho / 2}" y="${y - 32}" width="${ancho}" height="64" rx="8"/>
    <text x="${x}" y="${y + 5}">${id}</text></g>`;
}
async function plano() {
  const { dia, hora, personas } = datos();
  try {
    const libres = await pide(`/disponibilidad?dia=${dia}&hora=${hora}&personas=${personas}`);
    const ids = libres.map((m) => m.id);
    const dice = ids.length ? `La mesa ${ids[0]} es la más ajustada. Libres: ${ids.length}.` : 'A esa hora no queda ninguna mesa.';
    $('#plano').innerHTML = `<p></p><svg viewBox="0 0 620 400" role="img" aria-label="Las cuatro mesas">
      <rect class="suelo" x="5" y="5" width="610" height="390"/><path class="pared" d="M5 5h610v390H350M270 395H5z"/>
      ${MESAS.map((m) => dibuja(m, m.id === ids[0] ? 'tuya' : ids.includes(m.id) ? 'libre' : '')).join('')}</svg>`;
    $('#plano p').textContent = dice;
  } catch (error) { $('#plano').replaceChildren(vacio(error)); }
}
async function lista() {
  try {
    const suyas = await pide('/reservas', 'GET', undefined, token());
    $('#lista').replaceChildren(...suyas.map((r) => h('article', { className: `reserva ${r.estado}` },
      h('strong', {}, r.hora),
      h('span', {}, `${r.de[0].toUpperCase()}${r.de.slice(1)}, el ${r.dia.split('-').reverse().join('/')}, para ${r.personas}. Mesa ${r.mesa}, hasta las ${r.hasta}.`),
      r.estado === 'activa' ? h('div', {},
        h('button', { onclick: () => cambia(r.id) }, 'Pasarla a lo elegido'),
        h('button', { onclick: () => cancela(r.id) }, 'Cancelar')) : h('em', {}, 'Cancelada'))));
    if (!suyas.length) $('#lista').append(h('p', {}, 'Todavía no hay ninguna. Elige hora y pulsa «Reservar».'));
  } catch (error) { $('#lista').replaceChildren(vacio(error)); }
}
const todo = () => Promise.all([plano(), lista()]);
const cambia = (id) => intenta(async () => {
  const r = await pide(`/reservas/${id}`, 'PUT', datos(), token());
  avisa(`Hecho: a las ${r.hora}, en la mesa ${r.mesa}`);
}).then(todo);
const cancela = (id) => intenta(async () => {
  await pide(`/reservas/${id}`, 'DELETE', undefined, token());
  avisa('Reserva cancelada');
}).then(todo);
form.onsubmit = (e) => {
  e.preventDefault();
  intenta(async () => {
    const r = await pide('/reservas', 'POST', datos(), token());
    avisa(`Reservada la mesa ${r.mesa}, de ${r.hora} a ${r.hasta}`);
  }).then(todo);
};
form.onchange = plano;
$('#quien').onchange = lista;
todo();
