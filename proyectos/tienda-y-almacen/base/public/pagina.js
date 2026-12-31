// Las dos caras: la tienda, por REST, y los mandos del almacén. Ya está hecha: enseña lo que contestan tus programas.
const $ = (que) => document.querySelector(que);
// Crea un elemento: h('p', { className: 'nota' }, 'Hola')
const h = (etiqueta, datos = {}, ...dentro) => {
  const x = Object.assign(document.createElement(etiqueta), datos);
  x.append(...dentro.filter((y) => y != null && y !== false));
  return x;
};

const NOMBRES = { taza: 'Taza', libreta: 'Libreta', lampara: 'Lámpara' };
const DIBUJOS = {
  taza: '<path d="M18 26h50v42a14 14 0 0 1-14 14H32a14 14 0 0 1-14-14z" fill="#0a7ea4"/><path d="M68 36h8a11 11 0 0 1 0 26h-8" fill="none" stroke="#0a7ea4" stroke-width="7"/>',
  libreta: '<rect x="24" y="12" width="54" height="74" rx="5" fill="#e4572e"/><path d="M36 12v74" stroke="#fff" stroke-width="4"/><path d="M46 32h22M46 44h22" stroke="#fff" stroke-width="4"/>',
  lampara: '<path d="M34 12h32l14 36H20z" fill="#ffb703"/><path d="M50 48v32M32 84h36" stroke="#10243a" stroke-width="7"/>',
};
let ultimo = {};                                  // lo último que se supo de cada producto

async function productos() {
  const aviso = $('#aldia'), lista = await fetch('/productos');
  if (lista.ok) {
    // Desde el paso 5, la tienda tiene su propia copia
    const { alDia, productos: l } = await lista.json();
    for (const p of l) ultimo[p.producto] = p;
    aviso.textContent = alDia ? 'Al día con el almacén.' : 'El almacén no contesta. Esto es lo último que supimos.';
  } else {
    const respuestas = await Promise.all(Object.keys(NOMBRES).map((p) => fetch(`/productos/${p}`)));
    if (respuestas[0].status === 503 || respuestas[0].status === 504) {
      ultimo = {};
      aviso.textContent = (await respuestas[0].json()).error.mensaje;
    } else {
      for (const r of respuestas) { const p = await r.json(); ultimo[p.producto] = p; }
      aviso.textContent = 'Cada vez que miras, la tienda pregunta al almacén.';
    }
  }
  $('#productos').replaceChildren(...Object.entries(NOMBRES).map(([id, nombre]) => {
    const x = h('article', { className: 'producto' });
    x.innerHTML = `<svg viewBox="0 0 100 96" aria-hidden="true">${DIBUJOS[id]}</svg>`;
    const boton = h('button', { onclick: () => compra(id, boton) }, 'Comprar');
    x.append(h('strong', {}, nombre), h('span', {}, ultimo[id] ? `Quedan ${ultimo[id].hay}` : 'No se sabe'), boton);
    return x;
  }));
}
async function compra(producto, boton) {
  boton.disabled = true;
  const antes = performance.now();
  const r = await fetch('/pedidos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lineas: [{ producto, cantidad: 1 }] }) });
  const ms = Math.round(performance.now() - antes), datos = await r.json().catch(() => null);
  const dice = datos?.error?.mensaje ?? (datos?.estado && `Pedido ${datos.estado}`) ?? 'La ruta de los pedidos todavía no está escrita';
  $('#pedidos .nada')?.remove();
  $('#pedidos').prepend(h('li', { className: r.ok ? 'bien' : 'mal' }, h('b', {}, r.status), h('span', {}, `${NOMBRES[producto]}: ${dice}`), h('small', {}, `${ms} ms`)));
  await todo();
}
async function todo() {
  const r = await fetch('/mandos');
  if (!r.ok) {
    $('#estado').textContent = 'Todavía no hay almacén: es el paso 1';
    $('#productos').replaceChildren(h('p', { className: 'falta' }, 'La tienda llega en el paso 3.'));
    return;
  }
  const m = await r.json();
  document.body.classList.toggle('apagado', !m.encendido);
  document.body.classList.toggle('sin', !m.tienda);
  $('#estado').textContent = m.encendido ? 'Encendido' : 'Apagado';
  $('#corriente').textContent = m.encendido ? 'Apagar el almacén' : 'Encender el almacén';
  $('#cobro').checked = m.cobroRoto;
  if (m.encendido) $('#estantes').replaceChildren(...m.productos.map((p) => h('li', {}, NOMBRES[p.producto], h('b', {}, p.hay))));
  if (m.tienda) await productos();
  else $('#productos').replaceChildren(h('p', { className: 'falta' }, 'La tienda llega en el paso 3. El almacén ya contesta.'));
}
const manda = async (orden) => { await fetch(`/mandos/${orden}`, { method: 'POST' }); await todo(); };
$('#corriente').onclick = () => manda(document.body.classList.contains('apagado') ? 'encender' : 'apagar');
$('#cobro').onchange = () => manda('cobro');
await todo();
setInterval(todo, 3000);
