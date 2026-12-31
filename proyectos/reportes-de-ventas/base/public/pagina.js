// El reporte en pantalla. Ya está hecho: solo habla con tu API. Los gráficos son los tuyos, de src/graficos.js.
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
const vacio = (error) => h('p', { className: error.falta ? 'falta' : 'nada' }, error.message);

const mes = () => $('#mes').value, euros = (c) => (c / 100).toLocaleString('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
const cambio = ({ centimos, antes }) => (antes ? `${centimos >= antes ? '+' : '−'}${Math.abs(Math.round(((centimos - antes) / antes) * 100))} %` : 'nuevo');
const tabla = (titulos, filas) => h('table', {}, h('tr', {}, ...titulos.map((t) => h('th', {}, t))), ...filas.map((f) => h('tr', {}, ...f.map((x) => h('td', {}, x)))));

async function grafico(ruta, alt) {
  const r = await fetch(ruta);
  if (!r.ok) return h('p', { className: 'falta' }, (await r.json()).error);
  return h('img', { src: URL.createObjectURL(await r.blob()), alt });
}
async function reporte() {
  const ruta = `/reportes/${mes()}`;
  try {
    const r = await pide(ruta), vendidos = r.productos.filter((p) => p.centimos);
    const [barras, linea] = await Promise.all([grafico(`${ruta}/grafico.svg`, 'Lo vendido de cada producto'), grafico(`${ruta}/meses.svg`, 'Lo vendido en los últimos meses')]);
    $('#reporte').replaceChildren(
      h('h1', {}, r.titulo), h('p', { className: 'entrada' }, r.destacado),
      h('div', { className: 'bajas' },
        h('a', { className: 'baja', href: `${ruta}/ventas.pdf`, target: '_blank' }, 'Abrir el PDF'),
        h('a', { className: 'baja', href: `${ruta}/ventas.xlsx` }, 'Descargar el Excel')),
      h('div', { className: 'partes' }, barras, linea,
        h('section', {}, h('h2', {}, 'Producto a producto'), tabla(['Producto', 'Unidades', 'Importe', 'Cambio'], vendidos.map((p) => [p.producto, p.unidades, euros(p.centimos), cambio(p)]))),
        h('section', {}, h('h2', {}, 'Mes a mes'), tabla(['Mes', 'Ventas', 'Importe'], r.meses.toReversed().map((m) => [m.mes, m.ventas, euros(m.centimos)])))),
      h('p', { className: 'pie' }, r.pie));
  } catch (error) { $('#reporte').replaceChildren(vacio(error)); }
}
const mueve = (n) => {
  const [a, m] = mes().split('-').map(Number);
  $('#mes').value = new Date(Date.UTC(a, m - 1 + n)).toISOString().slice(0, 7);
  reporte();
};
$('#mes').value = '2026-03';
$('#mes').onchange = reporte;
$('#antes').onclick = () => mueve(-1);
$('#luego').onclick = () => mueve(1);
await reporte();
