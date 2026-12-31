// Para las herramientas que devuelven objetos anidados: { id, creado, cliente: { nombre }, lineas: [{ cantidad, precio, producto: { nombre } }] }
/** Un pedido, o null. Sin un id entero no se pregunta: un filtro vacío los daría todos. */
export const unPedido = async (x, id) => (
  Number.isInteger(id) ? (await x.pedidos({ id, cuantos: 1 }))[0] ?? null : null);

const porNombre = (a, b) => (a.producto < b.producto ? -1 : 1);
export const aPedido = (p) => ({
  id: p.id, cliente: p.cliente.nombre, creado: p.creado.toISOString(),
  total: p.lineas.reduce((n, l) => n + l.cantidad * l.precio, 0),
  lineas: p.lineas.map((l) => ({ producto: l.producto.nombre, cantidad: l.cantidad })).sort(porNombre),
});
