// El tablero. Ya está hecho: solo habla con tu API, y enseña lo que le contestas.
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

const PROYECTO = new URLSearchParams(location.search).get('proyecto') ?? 1, FICHA = $('#ficha');
let personas = [], columnas = [], vuela = null;

async function tablero() {
  try {
    const p = await pide(`/proyectos/${PROYECTO}`);
    columnas = p.columnas;
    $('#nombre').textContent = p.nombre;
    $('#equipo').textContent = `Equipo ${p.equipo}`;
    $('#tablero').replaceChildren(...columnas.map(columna));
  } catch (error) { $('#tablero').replaceChildren(vacio(error)); }
}
async function carga() {
  const l = await pide('/equipos/1/carga').catch(() => []);
  $('#carga').replaceChildren(...l.map((x) => h('li', {}, `${x.nombre} `, h('b', {}, x.tareas))));
}
const todo = () => Promise.all([tablero(), carga()]);

function columna(c) {
  const anade = (e) => {
    e.preventDefault();
    const titulo = e.target.titulo.value;
    intenta(() => pide('/tareas', 'POST', { columna: c.id, titulo })).then(todo);
  };
  const x = h('section', { className: 'columna' }, h('h2', {}, c.nombre, h('span', {}, c.tareas.length)),
    h('ol', {}, ...c.tareas.map((t, i) => tarea(t, c, i))),
    h('form', { className: 'anade', onsubmit: anade }, h('input', { name: 'titulo', placeholder: 'Otra tarea', ariaLabel: `Otra tarea en ${c.nombre}`, required: true }), h('button', { className: 'boton' }, 'Añadir')));
  x.ondragover = (e) => { e.preventDefault(); x.classList.add('encima'); };
  x.ondragleave = () => x.classList.remove('encima');
  x.ondrop = (e) => { e.preventDefault(); suelta(c, c.tareas.length); };
  return x;
}
function tarea(t, c, i) {
  const x = h('li', { className: 'tarea', draggable: true }, h('button', { onclick: () => abre(t, c) }, t.titulo), t.asignada && h('i', { title: t.asignada }, t.asignada[0]));
  x.ondragstart = (e) => { vuela = { id: t.id, columna: c.id, puesto: i }; e.dataTransfer.setData('text/plain', t.titulo); x.classList.add('vuela'); };
  x.ondragend = () => { vuela = null; tablero(); };
  x.ondragover = (e) => { e.preventDefault(); x.classList.add('aqui'); };
  x.ondragleave = () => x.classList.remove('aqui');
  x.ondrop = (e) => { e.preventDefault(); e.stopPropagation(); suelta(c, i); };
  return x;
}
function suelta(c, donde) {
  if (!vuela) return;
  const { id, columna: de, puesto: antes } = vuela;
  // Al salir de su sitio, las de abajo suben un puesto
  const puesto = de === c.id && antes < donde ? donde - 1 : donde;
  intenta(() => pide(`/tareas/${id}/mover`, 'POST', { columna: c.id, puesto })).then(todo);
}
async function abre(t, c) {
  const historial = await pide(`/tareas/${t.id}/historial`).then((l) => h('ol', { className: 'historial' }, ...l.map((x) => h('li', {}, x)))).catch(vacio);
  const cambia = (cambios) => intenta(async () => {
    if (cambios.length) await pide(`/proyectos/${PROYECTO}`, 'PATCH', cambios);
    FICHA.close();
  }).then(todo);
  const guarda = (e) => {
    e.preventDefault();
    const f = e.target, persona = Number(f.persona.value) || null, nombre = personas.find((p) => p.id === persona)?.nombre ?? null;
    // Todo lo que tocaste viaja junto: o entra entero, o no entra nada
    cambia([
      f.titulo.value !== t.titulo && { hacer: 'titulo', tarea: t.id, titulo: f.titulo.value },
      nombre !== t.asignada && { hacer: 'asignar', tarea: t.id, persona },
      Number(f.columna.value) !== c.id && { hacer: 'mover', tarea: t.id, columna: Number(f.columna.value) },
    ].filter(Boolean));
  };
  const elige = (lista, elegido) => lista.map(([value, texto]) => h('option', { value, selected: value === elegido }, texto));
  FICHA.replaceChildren(h('h2', {}, 'La tarea'), h('form', { onsubmit: guarda },
    h('label', {}, 'Título', h('input', { name: 'titulo', value: t.titulo })),
    h('label', {}, 'Quién la lleva', h('select', { name: 'persona' }, ...elige([['', 'Nadie'], ...personas.map((p) => [p.id, p.nombre])], personas.find((p) => p.nombre === t.asignada)?.id))),
    h('label', {}, 'Columna', h('select', { name: 'columna' }, ...elige(columnas.map((x) => [x.id, x.nombre]), c.id))),
    h('div', { className: 'botones' }, h('button', { className: 'si' }, 'Guardar'),
      h('button', { type: 'button', onclick: () => cambia([{ hacer: 'borrar', tarea: t.id }]) }, 'Borrar'),
      h('button', { type: 'button', onclick: () => FICHA.close() }, 'Cerrar'))), historial);
  FICHA.showModal();
}
personas = await pide('/personas');
await todo();
