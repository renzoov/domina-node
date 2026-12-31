// La página de los cursos. Ya está hecha: solo habla con tu API, y enseña lo que le contestas.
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

let elegido = 1, abierta = null;
const quien = () => $('#quien').value;

async function cursos() {
  try {
    // El catálogo es del paso 4. Hasta entonces, se enseña el primer curso
    const lista = await pide(`/cursos?texto=${encodeURIComponent($('#busca').texto.value)}`)
      .catch(async (error) => { if (!error.falta) throw error; return [await pide('/cursos/1')]; });
    $('#cursos').replaceChildren(...lista.map((c) => {
      const cuantas = Array.isArray(c.lecciones) ? c.lecciones.length : c.lecciones;
      return h('button', { className: 'ficha', ariaCurrent: String(c.id === elegido), onclick: () => { elegido = c.id; abierta = null; todo(); } },
        h('strong', {}, c.titulo),
        h('small', {}, `${cuantas} lecciones${c.personas === undefined ? '' : `, ${c.personas} ${c.personas === 1 ? 'persona' : 'personas'}`}`));
    }));
    if (!lista.length) $('#cursos').append(h('p', {}, 'No hay cursos con ese título.'));
  } catch (error) { $('#cursos').replaceChildren(vacio(error)); }
}
async function avance() {
  try {
    const suyo = (await pide(`/personas/${quien()}/avance`)).find((c) => c.id === elegido);
    if (!suyo) return h('div', { className: 'avance' }, h('button', { className: 'si', onclick: apunta }, 'Apuntarme al curso'));
    const barra = h('i');
    barra.style.width = `${suyo.porcentaje}%`;
    return h('div', { className: 'avance' }, h('div', { className: 'barra' }, barra), h('span', {}, `${suyo.vistas} de ${suyo.total} lecciones, ${suyo.porcentaje} %`));
  } catch (error) { return vacio(error); }
}
async function hoja(id) {
  const l = await intenta(() => pide(`/lecciones/${id}`));
  return l && h('div', { className: 'hoja' }, h('p', {}, l.contenido ?? l.texto), h('button', { className: 'si', onclick: () => vista(id) }, 'Ya la vi'));
}
async function curso() {
  try {
    const c = await pide(`/cursos/${elegido}`), van = await avance(), n = c.lecciones.length;
    const lecciones = await Promise.all(c.lecciones.map(async (l, i) => h('li', { className: 'leccion' },
      h('b', {}, i + 1),
      h('button', { className: 'abre', ariaExpanded: String(l.id === abierta), onclick: () => { abierta = l.id === abierta ? null : l.id; curso(); } },
        l.titulo, l.minutos && h('small', {}, `${l.minutos} minutos`)),
      h('div', { className: 'mueve' },
        h('button', { ariaLabel: `Subir «${l.titulo}»`, disabled: !i, onclick: () => mueve(l.id, i) }, '↑'),
        h('button', { ariaLabel: `Bajar «${l.titulo}»`, disabled: i === n - 1, onclick: () => mueve(l.id, i + 2) }, '↓')),
      l.id === abierta && await hoja(l.id))));
    const sin = await pide(`/cursos/${elegido}/sin-empezar`).catch(() => []);
    $('#curso').replaceChildren(h('h1', {}, c.titulo), van, h('ol', {}, ...lecciones));
    if (sin.length) $('#curso').append(h('p', { className: 'pie' }, `Todavía no han empezado: ${sin.join(', ')}.`));
  } catch (error) { $('#curso').replaceChildren(vacio(error)); }
}
const todo = () => Promise.all([cursos(), curso()]);
const apunta = () => intenta(() => pide(`/personas/${quien()}/cursos/${elegido}`, 'POST')).then(todo);
const vista = (id) => intenta(async () => {
  await pide(`/personas/${quien()}/vistas/${id}`, 'POST');
  abierta = null;
}).then(curso);
const mueve = (id, puesto) => intenta(() => pide(`/lecciones/${id}/puesto`, 'PUT', { puesto })).then(curso);
$('#nuevo').onsubmit = (e) => {
  e.preventDefault();
  const f = e.target, lineas = f.lecciones.value.split('\n').map((x) => x.trim()).filter(Boolean);
  intenta(async () => {
    // «texto» hasta el paso 4, «contenido» desde el 5: van los dos
    const c = await pide('/cursos', 'POST', { titulo: f.titulo.value, lecciones: lineas.map((titulo) => ({ titulo, texto: 'Por escribir', contenido: 'Por escribir' })) });
    f.reset();
    elegido = c.id;
    avisa('Curso creado');
  }).then(todo);
};
$('#busca').onsubmit = (e) => e.preventDefault();
$('#busca').oninput = cursos;
$('#quien').onchange = curso;
const personas = await pide('/personas');
$('#quien').append(...personas.map((p) => h('option', { value: p.id }, p.nombre)));
await todo();
