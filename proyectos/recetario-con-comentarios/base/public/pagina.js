// La página del recetario. Ya está hecha: solo habla con tu API, y enseña lo que le contestas.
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

const TODO = $('#todo'), quien = () => $('#quien').value;
const estrellas = (n) => h('span', { className: 'estrellas', ariaLabel: `${n} de 5 estrellas`, role: 'img' }, '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n)));
const cuantos = (n) => (n === 1 ? '1 comentario' : `${n} comentarios`);
const ficha = (r, ...mas) => h('a', { className: 'ficha', href: `#${r.id}` }, h('h3', {}, r.titulo), ...mas);
const fichas = (lista) => h('div', { className: 'fichas' }, ...lista);
// Una parte de la página que puede fallar sin estropear las demás
const zona = async (titulo, hacer) => {
  const x = await hacer().catch(vacio);
  return h('section', {}, h('h2', {}, titulo), x);
};

async function inicio() {
  const mejores = await zona('Las que más gustan', async () => {
    const l = await pide('/portada');
    return l.length ? fichas(l.map((r) => ficha(r, h('p', {}, estrellas(r.media), ` ${r.media}, ${cuantos(r.comentarios)}`), ...r.ultimos.map((t) => h('p', {}, t))))) : h('p', {}, 'Todavía no hay comentarios. Abre una receta y deja el primero.');
  });
  const todas = await zona('Todas', async () => {
    const l = await pide('/recetas');
    return l.length ? fichas(l.map((r) => ficha(r))) : h('p', {}, 'No hay ninguna. Escribe la primera.');
  });
  const casa = h('form', { className: 'cocina', onsubmit: cocina }, h('h2', {}, '¿Qué cocino hoy?'),
    h('label', {}, 'Lo que tienes, con comas', h('input', { name: 'tengo', placeholder: 'huevo, aceite, patata', required: true })), h('button', {}, 'A ver'));
  TODO.replaceChildren(h('h1', {}, 'Recetas de casa'), casa, h('div', { id: 'salen' }), mejores, todas);
}
async function cocina(e) {
  e.preventDefault();
  const l = await pide(`/cocinar?tengo=${encodeURIComponent(e.target.tengo.value)}`).catch((error) => $('#salen').replaceChildren(vacio(error)));
  if (l) $('#salen').replaceChildren(h('h2', {}, l.length ? 'Puedes hacer' : 'Con eso no sale ninguna'), fichas(l.map((r) => ficha(r, h('p', {}, r.falta.length ? `Te falta: ${r.falta.join(', ')}` : 'Lo tienes todo')))));
}
async function busca() {
  const q = $('#busca').q.value;
  if (!q.trim()) return inicio();
  TODO.replaceChildren(h('h1', {}, `«${q}»`), await pide(`/buscar?q=${encodeURIComponent(q)}`).then((l) => (l.length ? fichas(l.map((r) => ficha(r))) : h('p', {}, 'Ninguna receta lleva eso.'))).catch(vacio));
}
const cantidad = ({ cantidad: n, unidad }) => {
  const cuanto = n.toLocaleString('es');
  return unidad === 'unidad' ? cuanto : `${cuanto} ${unidad}${unidad === 'cucharada' && n !== 1 ? 's' : ''}`;
};
async function receta(id, raciones) {
  const r = await pide(`/recetas/${id}${raciones ? `?raciones=${raciones}` : ''}`), otra = (n) => intenta(() => receta(id, n));
  const comentarios = await zona('Comentarios', async () => {
    const l = await pide(`/recetas/${id}/comentarios`);
    const form = h('form', { className: 'escribe', onsubmit: (e) => comenta(e, id) },
      h('label', {}, 'Tu comentario', h('textarea', { name: 'texto', rows: 2, required: true })),
      h('label', {}, 'Estrellas', h('select', { name: 'estrellas' }, ...[5, 4, 3, 2, 1].map((n) => h('option', { value: n }, '★'.repeat(n))))),
      h('button', {}, 'Comentar'));
    return h('div', {}, ...l.map((c) => h('div', { className: 'comentario' }, h('strong', {}, c.autor), ' ', estrellas(c.estrellas), h('p', {}, c.texto))), form);
  });
  TODO.replaceChildren(h('h1', {}, r.titulo),
    h('p', { className: 'datos' }, `De ${r.autor}. `, r.media ? estrellas(r.media) : '', r.media ? ` ${r.media}, ${cuantos(r.comentarios)}` : ''),
    h('div', { className: 'partes' },
      h('div', { className: 'cosas' }, h('h2', {}, 'Ingredientes'),
        h('div', { className: 'raciones' },
          h('button', { className: 'otro', ariaLabel: 'Una ración menos', disabled: r.raciones < 2, onclick: () => otra(r.raciones - 1) }, '−'),
          h('strong', {}, r.raciones === 1 ? '1 ración' : `${r.raciones} raciones`),
          h('button', { className: 'otro', ariaLabel: 'Una ración más', onclick: () => otra(r.raciones + 1) }, '+')),
        h('ul', {}, ...r.ingredientes.map((i) => h('li', {}, h('label', {}, h('input', { type: 'checkbox' }), h('span', {}, i.nombre), h('b', {}, cantidad(i))))))),
      h('div', {}, h('h2', {}, 'Cómo se hace'), h('ol', { className: 'pasos' }, ...r.pasos.map((t) => h('li', {}, t))))),
    h('div', { className: 'botones' },
      h('button', { className: 'otro', onclick: async () => escribe(await pide(`/recetas/${id}`)) }, 'Cambiar la receta'),
      h('button', { className: 'otro', onclick: () => borra(id) }, 'Borrar')),
    comentarios);
}
const comenta = (e, id) => {
  e.preventDefault();
  const f = e.target;
  return intenta(async () => {
    await pide(`/recetas/${id}/comentarios`, 'POST', { autor: quien(), texto: f.texto.value, estrellas: Number(f.estrellas.value) });
    avisa('Gracias por tu comentario');
    await receta(id);
  });
};
const borra = (id) => intenta(async () => {
  await pide(`/recetas/${id}`, 'DELETE');
  location.hash = '';
});
// Una por línea: «200 g arroz», «3 tomate»
const leeLinea = (t) => {
  const [, n, unidad, nombre] = /^([\d.,]+)\s+(?:(g|ml|cucharada)s?\s+)?(?:de\s+)?(.+)$/.exec(t.trim()) ?? [];
  if (!n) throw new Error(`No entiendo «${t}». Escribe algo como «200 g arroz»`);
  return { cantidad: Number(n.replace(',', '.')), nombre, ...(unidad && { unidad }) };
};
function escribe(r) {
  const lineas = (t) => t.split('\n').filter((x) => x.trim());
  const guarda = (e) => {
    e.preventDefault();
    const f = e.target;
    return intenta(async () => {
      const datos = { titulo: f.titulo.value, raciones: Number(f.raciones.value), ingredientes: lineas(f.ingredientes.value).map(leeLinea), pasos: lineas(f.pasos.value) };
      const sale = r ? await pide(`/recetas/${r.id}`, 'PATCH', { ...datos, version: r.version }) : await pide('/recetas', 'POST', { ...datos, autor: quien() });
      avisa('Receta guardada');
      if (r) await receta(r.id); else location.hash = sale.id;
    });
  };
  TODO.replaceChildren(h('h1', {}, r ? 'Cambiar la receta' : 'Una receta nueva'), h('form', { className: 'escribe', onsubmit: guarda },
    h('label', {}, 'Título', h('input', { name: 'titulo', required: true, value: r?.titulo ?? '' })),
    h('label', {}, 'Raciones', h('input', { name: 'raciones', type: 'number', min: 1, value: r?.raciones ?? 4 })),
    h('label', {}, 'Ingredientes, uno por línea', h('textarea', { name: 'ingredientes', rows: 5, placeholder: '200 g arroz\n3 tomate', value: r?.ingredientes.map((i) => `${i.cantidad} ${i.unidad === 'unidad' ? '' : `${i.unidad} `}${i.nombre}`).join('\n') ?? '' })),
    h('label', {}, 'Pasos, uno por línea', h('textarea', { name: 'pasos', rows: 5, value: r?.pasos.join('\n') ?? '' })),
    h('button', {}, 'Guardar')));
}
const va = async () => {
  const id = location.hash.slice(1);
  try { await (id === 'nueva' ? escribe() : id ? receta(id) : inicio()); } catch (error) { TODO.replaceChildren(vacio(error)); }
};
$('#busca').onsubmit = (e) => { e.preventDefault(); busca(); };
onhashchange = va;
const personas = await pide('/personas');
$('#quien').append(...personas.map((p) => h('option', { value: p._id }, p.nombre)));
await va();
