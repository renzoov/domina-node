// El mostrador de la biblioteca. Ya está hecha: habla con tu API y enseña lo que vaya funcionando.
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

const COLORES = ['#a63d2f', '#2b5c8a', '#7a4a86', '#8f6212', '#1f7a6d', '#b0426a', '#4a5568'], ALTOS = [250, 226, 206, 238, 258, 214, 244];
const fecha = (f) => new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
let m, elegido = null, salen = null;                // salen: lo que encontró la búsqueda, o null si se ve todo
const lector = () => Number($('#quien').value);
const nombre = (id) => m.lectores.find((l) => l.id === id)?.nombre;

function estante() {
  const libros = m.libros.filter((l) => !salen || salen.includes(l.id));
  $('#estante').replaceChildren(...(libros.length ? libros.map((l) => {
    const suyos = m.ejemplares.filter((e) => e.libro === l.id), libres = suyos.filter((e) => !m.prestamos.some((p) => p.ejemplar === e.id));
    const x = h('button', { className: 'lomo', ariaPressed: String(l.id === elegido), title: l.titulo, onclick: () => { elegido = l.id; pinta(); } }, l.titulo, h('small', {}, `${libres.length}/${suyos.length}`));
    x.style.background = COLORES[l.id % COLORES.length];
    x.style.height = `${ALTOS[l.id % ALTOS.length]}px`;
    return x;
  }) : [h('p', { className: 'falta' }, salen ? 'Ningún libro se llama así.' : 'La estantería está vacía. Los libros llegan en el paso 1.')]));
}
// Hace algo con tu API, lo cuenta y vuelve a mirar cómo está todo
const hace = (accion) => intenta(async () => { const dice = await accion(); await todo(); avisa(dice); });
const presta = (codigo) => hace(async () => `Para ${nombre(lector())}, hasta el ${fecha((await pide('/prestamos', 'POST', { codigo, lectorId: lector() })).hasta)}`);
const devuelve = (codigo) => hace(async () => {
  const { tarde, avisar } = await pide(`/ejemplares/${codigo}/devolver`, 'POST', {});
  return [tarde ? `Llega ${tarde} días tarde.` : 'Devuelto a tiempo.', avisar && `Avisa a ${avisar}.`].filter(Boolean).join(' ');
});
const renueva = (id) => hace(async () => { const r = await pide(`/prestamos/${id}/renovar`, 'POST', {}); return `Renovado hasta el ${fecha(r.hasta)}`; });
const reserva = (id) => hace(async () => `${nombre(lector())} tiene el puesto ${await pide(`/libros/${id}/reservas`, 'POST', { lectorId: lector() })} de la cola`);

function libro() {
  const l = m.libros.find((x) => x.id === elegido);
  if (!l) return $('#libro').replaceChildren(h('h1', {}, 'Elige un libro'));
  const cola = m.reservas.filter((r) => r.libro === l.id).map((r) => nombre(r.lector));
  $('#libro').replaceChildren(h('h1', {}, l.titulo), h('p', { className: 'autor' }, l.autor), ...m.ejemplares.filter((e) => e.libro === l.id).map((e) => {
    const p = m.prestamos.find((x) => x.ejemplar === e.id), tarde = p && new Date(p.hasta) < new Date();
    return h('div', { className: 'ejemplar' }, h('b', {}, e.codigo),
      p ? h('span', { className: tarde ? 'tarde' : '' }, `Lo tiene ${nombre(p.lector)}, ${tarde ? 'y debía volver' : 'hasta'} el ${fecha(p.hasta)}`) : h('span', {}, 'En la estantería'),
      h('div', {}, ...(p ? [h('button', { className: 'suave', onclick: () => renueva(p.id) }, 'Renovar'), h('button', { onclick: () => devuelve(e.codigo) }, 'Devolver')] : [h('button', { onclick: () => presta(e.codigo) }, 'Prestar')])));
  }), h('div', { className: 'reserva' }, h('button', { className: 'suave', onclick: () => reserva(l.id) }, `Reservar para ${nombre(lector())}`), cola.length > 0 && h('p', {}, `En la cola: ${cola.join(', ')}`)));
}
async function listas() {
  const pon = (donde, ruta, fila, nada) => pide(ruta).then((l) => $(donde).replaceChildren(l.length ? h('ul', {}, ...l.slice(0, 5).map((x) => h('li', {}, ...fila(x).map((t) => h('span', {}, t))))) : h('p', {}, nada)), (e) => $(donde).replaceChildren(vacio(e)));
  $('#de').textContent = `Los libros de ${nombre(lector())}`;
  await Promise.all([
    pon('#historial', `/lectores/${lector()}/historial`, (x) => [x.titulo, x.devuelto ? `Devuelto el ${fecha(x.devuelto)}` : 'En casa'], 'Todavía ninguno.'),
    pon('#mas', '/informes/mas-prestados', (x) => [x.titulo, x.veces === 1 ? '1 vez' : `${x.veces} veces`], 'Todavía no hay préstamos.'),
    pon('#mismo', '/informes/con-el-mismo?dias=30', (x) => [`${x.lector}, con ${x.titulo}`, `${x.dias} días`], 'Nadie.'),
  ]);
}
function pinta() { estante(); libro(); }
async function todo() {
  m = await pide('/mostrador');
  elegido ??= m.libros[0]?.id ?? null;
  pinta();
  await listas();
}
$('#busca').onsubmit = (e) => {
  e.preventDefault();
  const q = e.target.q.value.trim();
  intenta(async () => {
    salen = q ? (await pide(`/libros?q=${encodeURIComponent(q)}`)).map((l) => l.id) : null;
    if (salen?.length) elegido = salen[0];
    pinta();
  });
};
$('#quien').onchange = () => { libro(); listas(); };
m = await pide('/mostrador');
$('#quien').replaceChildren(...m.lectores.map((l) => h('option', { value: l.id }, l.nombre)));
await todo();
