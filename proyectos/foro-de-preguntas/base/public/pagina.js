// La página del foro. Ya está hecha: habla con tu API GraphQL, y pide solo los campos que tu esquema ya tiene.
const $ = (que) => document.querySelector(que);
// Crea un elemento: h('p', { className: 'nota' }, 'Hola')
const h = (etiqueta, datos = {}, ...dentro) => {
  const x = Object.assign(document.createElement(etiqueta), datos);
  x.append(...dentro.filter((y) => y != null && y !== false));
  return x;
};
async function consulta(query, variables) {
  const quien = $('#quien').value.toLowerCase();
  const r = await fetch('/graphql', {
    method: 'POST', body: JSON.stringify({ query, variables }),
    headers: { 'Content-Type': 'application/json', ...(quien && { Authorization: `Bearer ${quien}-secreto` }) },
  });
  const { data, errors } = await r.json();
  if (errors) throw new Error(errors[0].message);
  return data;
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

const TODO = $('#todo');
let tipos = {}, orden = 'RECIENTES', etiqueta = null;
// GraphQL sabe contar qué ofrece: con eso, la página crece a la vez que tu esquema
const hay = (tipo, campo) => campo in (tipos[tipo] ?? {});
const pideSi = (tipo, campos) => Object.entries(campos).filter(([c]) => hay(tipo, c)).map(([c, dentro]) => c + dentro).join(' ');
const FALTA = { falta: true, message: 'Esta parte aparecerá cuando tu esquema la tenga' };

function votos(p) {
  const vota = (valor) => intenta(async () => {
    await consulta('mutation ($id: ID!, $valor: Int!) { votar(pregunta: $id, valor: $valor) { votos } }', { id: p.id, valor: p.miVoto === valor ? 0 : valor });
    await va();
  });
  const flecha = (valor, dibujo, dice) => hay('Mutation', 'votar') && h('button', { ariaLabel: dice, ariaPressed: String(p.miVoto === valor), onclick: () => vota(valor) }, dibujo);
  return h('div', { className: 'votos' }, flecha(1, '▲', 'A favor'), h('b', {}, p.votos), h('small', {}, p.votos === 1 ? 'voto' : 'votos'), flecha(-1, '▼', 'En contra'));
}
const etiquetas = (p) => p.etiquetas && h('div', { className: 'etiquetas' }, ...p.etiquetas.map((e) => h('button', { className: 'etiqueta', onclick: () => { etiqueta = e; if (location.hash) location.hash = ''; else va(); } }, e)));
const autor = (x) => (x.autor ? `De ${x.autor.nombre}` : '');

async function lista(despues) {
  const pagina = hay('Preguntas', 'siguiente');
  const { preguntas } = await consulta(`query ${pagina ? '($despues: String, $etiqueta: String, $orden: Orden)' : ''} {
    preguntas(primeras: 5 ${pagina ? 'despues: $despues etiqueta: $etiqueta orden: $orden' : ''}) {
      nodos { id titulo votos ${pideSi('Pregunta', { miVoto: '', etiquetas: '', autor: ' { nombre }', respuestas: ' { id }', aceptada: ' { id }' })} }
      ${pagina ? 'siguiente' : ''}
    }
  }`, pagina ? { despues, etiqueta, orden } : undefined);
  const filas = preguntas.nodos.map((p) => h('article', { className: 'fila' }, votos(p), h('div', {},
    h('h3', {}, h('a', { href: `#${p.id}` }, p.titulo)),
    p.respuestas && h('p', { className: 'datos' }, `${autor(p)}. ${p.respuestas.length === 1 ? '1 respuesta' : `${p.respuestas.length} respuestas`}${p.aceptada ? ', y una sirvió' : ''}`),
    etiquetas(p))));
  if (preguntas.siguiente) {
    const mas = h('button', { onclick: () => intenta(async () => mas.replaceWith(...await lista(preguntas.siguiente))) }, 'Ver más');
    filas.push(mas);
  }
  return filas;
}
async function inicio(pon) {
  if (!hay('Query', 'preguntas')) return pon(h('h1', {}, 'Todavía no hay foro'), vacio(FALTA));
  const elige = (valor, dice) => h('button', { ariaPressed: String(orden === valor), onclick: () => { orden = valor; va(); } }, dice);
  const barra = hay('Preguntas', 'siguiente') && h('div', { className: 'orden' }, elige('RECIENTES', 'Las últimas'), elige('VOTADAS', 'Las más votadas'),
    etiqueta && h('button', { ariaPressed: 'true', onclick: () => { etiqueta = null; va(); } }, `${etiqueta} ✕`));
  pon(...[h('h1', {}, '¿Qué quieres saber?'), barra, ...await lista()].filter(Boolean));
}
async function pregunta(pon, id) {
  const { pregunta: p } = await consulta(`query ($id: ID!) { pregunta(id: $id) {
    id titulo texto votos ${pideSi('Pregunta', { miVoto: '', etiquetas: '', autor: ' { nombre }', aceptada: ' { id }', respuestas: ' { id texto autor { nombre } }' })}
  } }`, { id });
  if (!p) return pon(h('h1', {}, 'Esa pregunta no existe'));
  const acepta = (r) => intenta(async () => {
    await consulta('mutation ($id: ID!) { aceptar(respuesta: $id) { id } }', { id: r.id });
    await va();
  });
  const mia = p.autor?.nombre === $('#quien').value;
  const respuestas = p.respuestas?.map((r) => h('div', { className: `respuesta ${r.id === p.aceptada?.id ? 'buena' : ''}` },
    h('p', {}, r.texto), h('p', { className: 'datos' }, autor(r)),
    mia && hay('Mutation', 'aceptar') && r.id !== p.aceptada?.id && h('button', { onclick: () => acepta(r) }, 'Esta me sirvió')));
  const responde = (e) => {
    e.preventDefault();
    intenta(async () => {
      await consulta('mutation ($id: ID!, $texto: String!) { responder(pregunta: $id, texto: $texto) { id } }', { id, texto: e.target.texto.value });
      await va();
    });
  };
  pon(...[h('h1', {}, p.titulo),
    h('div', { className: 'fila' }, votos(p), h('div', {}, h('div', { className: 'cuerpo' }, p.texto), h('p', { className: 'datos' }, autor(p)), etiquetas(p))),
    h('h2', {}, 'Respuestas'), ...(respuestas ?? [vacio(FALTA)]), respuestas?.length === 0 && h('p', {}, 'Todavía ninguna. ¿Sabes la respuesta?'),
    hay('Mutation', 'responder') && h('form', { onsubmit: responde }, h('label', {}, 'Tu respuesta', h('textarea', { name: 'texto', rows: 3, required: true })), h('button', {}, 'Responder'))].filter(Boolean));
}
function nueva(pon) {
  if (!hay('Mutation', 'preguntar')) return pon(h('h1', {}, 'Una pregunta nueva'), vacio(FALTA));
  const guarda = (e) => {
    e.preventDefault();
    const { titulo, texto, etiquetas: t } = Object.fromEntries(new FormData(e.target));
    intenta(async () => {
      const r = await consulta('mutation ($titulo: String!, $texto: String!, $e: [String!]) { preguntar(titulo: $titulo, texto: $texto, etiquetas: $e) { id } }',
        { titulo, texto, e: t.split(',').map((x) => x.trim()).filter(Boolean) });
      location.hash = r.preguntar.id;
    });
  };
  pon(h('h1', {}, 'Una pregunta nueva'), h('form', { onsubmit: guarda },
    h('label', {}, 'Título', h('input', { name: 'titulo', required: true })),
    h('label', {}, 'Cuéntalo', h('textarea', { name: 'texto', rows: 5, required: true })),
    h('label', {}, 'Etiquetas, con comas', h('input', { name: 'etiquetas' })), h('button', {}, 'Preguntar')));
}
let turno = 0;
async function va() {
  // Si mientras tanto se pide otra cosa, lo que llegue tarde ya no se enseña
  const mio = ++turno, pon = (...x) => { if (mio === turno) TODO.replaceChildren(...x); };
  const id = location.hash.slice(1);
  try { await (id === 'nueva' ? nueva(pon) : id ? pregunta(pon, id) : inicio(pon)); } catch (error) { pon(vacio(error)); }
}
onhashchange = va;
$('#quien').onchange = va;
const { __schema } = await consulta('{ __schema { types { name fields { name } } } }');
tipos = Object.fromEntries(__schema.types.map((t) => [t.name, Object.fromEntries((t.fields ?? []).map((f) => [f.name, true]))]));
await va();
