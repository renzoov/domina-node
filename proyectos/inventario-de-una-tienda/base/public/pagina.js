// La caja y el almacén. Ya está hecha: habla con tu API y enseña lo que vaya funcionando.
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

const euros = (c) => (c / 100).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
const DE = (sku) => `/productos/${encodeURIComponent(sku)}`;
let lista = [], lineas = new Map(), venta = null;
const nombre = (sku) => lista.find((p) => p.sku === sku)?.nombre ?? sku;

function tabla(cabeza, filas) {
  return h('table', {}, h('thead', {}, h('tr', {}, ...cabeza.map((t) => h('th', {}, t)))), h('tbody', {}, ...filas.map((f) => h('tr', {}, ...f.map((t) => h('td', {}, t))))));
}
async function estante() {
  try {
    lista = await Promise.all((await pide('/codigos')).map((sku) => pide(DE(sku))));
  } catch (error) { return $('#estante').replaceChildren(vacio(error)); }
  if (!lista.length) return $('#estante').replaceChildren(h('p', { className: 'falta' }, 'Aquí saldrán los productos cuando tengas la primera migración y alta().'));
  $('#estante').replaceChildren(...lista.map((p) => h('article', { className: 'producto' },
    h('button', { disabled: p.hay === 0, onclick: () => pone(p.sku) }, h('b', {}, p.nombre), h('span', { className: 'precio' }, euros(p.precio))),
    h('div', { className: 'pie' }, h('span', { className: p.hay < p.minimo ? 'poco' : '' }, p.hay ? `Quedan ${p.hay}` : 'No queda'),
      h('button', { className: 'suave', ariaLabel: `Almacén de ${p.nombre}`, onclick: () => abre(p) }, 'Almacén')))));
}
function pone(sku) {
  if (venta) { venta = null; lineas = new Map(); }
  lineas.set(sku, (lineas.get(sku) ?? 0) + 1);
  ticket();
}
function ticket() {
  const T = $('#ticket');
  if (venta) {
    const devuelve = (l) => intenta(async () => {
      const { dinero } = await pide(`/ventas/${venta.id}/devoluciones`, 'POST', { lineas: [{ sku: l.sku, cantidad: 1 }] });
      l.devueltas = (l.devueltas ?? 0) + 1;
      avisa(`Devuelve ${euros(dinero)}`);
      await todo();
    });
    return T.replaceChildren(h('h2', {}, `Venta ${venta.id}`), ...venta.lineas.map((l) => h('div', { className: 'linea' },
      h('span', {}, `${l.cantidad} × ${nombre(l.sku)}`), h('span', {}, euros(l.cantidad * l.precio)),
      l.devueltas > 0 && h('span', {}, `Devueltos: ${l.devueltas}`), (l.devueltas ?? 0) < l.cantidad && h('button', { className: 'suave', onclick: () => devuelve(l) }, 'Devolver uno'))),
    h('div', { className: 'total' }, h('span', {}, 'Cobrado'), h('span', {}, euros(venta.total))), h('button', { onclick: () => { venta = null; lineas = new Map(); ticket(); } }, 'Otra venta'));
  }
  if (!lineas.size) return T.replaceChildren(h('h2', {}, 'Caja'), h('p', {}, 'Pulsa un producto para pasarlo por caja.'));
  const quita = (sku) => { const n = lineas.get(sku) - 1; if (n) lineas.set(sku, n); else lineas.delete(sku); ticket(); };
  const precio = (sku) => lista.find((p) => p.sku === sku).precio;
  T.replaceChildren(h('h2', {}, 'Caja'), ...[...lineas].map(([sku, n]) => h('div', { className: 'linea' },
    h('span', {}, `${n} × ${nombre(sku)}`), h('span', {}, euros(n * precio(sku))), h('button', { className: 'suave', onclick: () => quita(sku) }, 'Quitar uno'))),
  h('div', { className: 'total' }, h('span', {}, 'Total'), h('span', {}, euros([...lineas].reduce((t, [sku, n]) => t + n * precio(sku), 0)))), h('button', { onclick: cobra }, 'Cobrar'));
}
const cobra = () => intenta(async () => {
  venta = await pide('/ventas', 'POST', { lineas: [...lineas].map(([sku, cantidad]) => ({ sku, cantidad })) });
  await todo();
});

const MOTIVOS = { compra: 'Llegó', venta: 'Venta', devolucion: 'Devolución', ajuste: 'Recuento' };
async function abre({ sku }) {
  const p = await pide(DE(sku)), D = $('dialog');
  const movimientos = await pide(`${DE(sku)}/historial`).then((l) => tabla(['Qué pasó', 'Unidades', 'Quedaban'], l.slice(-6).reverse().map((m) => [MOTIVOS[m.motivo] ?? m.motivo, m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad, m.queda])), vacio);
  const forma = (texto, boton, valor, min, hace) => h('form', { onsubmit: (e) => {
    e.preventDefault();
    intenta(async () => { await hace(Number(e.target.n.value)); await todo(); await abre(p); });
  } }, h('label', {}, texto, h('input', { name: 'n', type: 'number', min, value: valor, required: true })), h('button', {}, boton));
  D.replaceChildren(h('h2', {}, p.nombre), h('p', {}, `Código ${sku}. Quedan ${p.hay ?? 0}, y el mínimo es ${p.minimo}.`),
    forma('Ha llegado mercancía', 'Sumar', 10, 1, (cantidad) => pide(`${DE(sku)}/compras`, 'POST', { cantidad })),
    forma('He contado la estantería', 'Corregir', p.hay ?? 0, 0, async (contado) => {
      const { diferencia } = await pide(`${DE(sku)}/recuento`, 'POST', { contado });
      avisa(diferencia ? `Se apunta la diferencia: ${diferencia}` : 'Cuadraba');
    }), movimientos, h('p', {}, h('button', { className: 'suave', onclick: () => D.close() }, 'Cerrar')));
  if (!D.open) D.showModal();
}
async function informes() {
  const pon = (donde, ruta, cabeza, fila, nada) => pide(ruta).then((l) => $(donde).replaceChildren(l.length ? tabla(cabeza, l.map(fila)) : h('p', {}, nada)), (e) => $(donde).replaceChildren(vacio(e)));
  await Promise.all([
    pon('#reponer', '/informes/reponer', ['Producto', 'Hay', 'Mínimo', 'Faltan'], (p) => [nombre(p.sku), p.hay, p.minimo, p.faltan], 'No falta nada.'),
    pon('#vendidos', '/informes/vendidos', ['Producto', 'Unidades', 'Dinero'], (p) => [nombre(p.sku), p.unidades, euros(p.dinero)], 'Todavía no se ha vendido nada.'),
    pide('/informes/descuadres').then((l) => { $('#cuadra').textContent = l.length ? `No cuadra: ${l.map((p) => p.sku).join(', ')}` : '✓ Todo cuadra'; }, () => {}),
  ]);
}
async function todo() { await estante(); ticket(); await informes(); }
await todo();
