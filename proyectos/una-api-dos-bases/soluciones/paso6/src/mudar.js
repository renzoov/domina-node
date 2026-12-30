/** Copia los productos y los pedidos de un almacén a otro. Se puede repetir: no duplica nada. */
export async function mudar(de, a) {
  let pedidos = 0;
  await a.prepara();
  for await (const p of de.todos()) { await a.guarda(p); pedidos++; }
  // Los productos, al final: son lo que más cambia mientras copias
  for (const p of await de.productos()) await a.ponProducto(p);
  return { pedidos };
}
