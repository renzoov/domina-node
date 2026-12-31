// Todo lo que se puede hacer con el almacén. Cada función recibe la base primero.
import { eq } from 'drizzle-orm';
import { NoExiste } from './errores.js';
import { productos } from './esquema.js';

// Lo que se enseña de un producto: todo menos su id
const { sku, nombre, precio, minimo, hay } = productos;
const publico = { sku, nombre, precio, minimo, hay };

/** Da de alta un producto. Si el código ya existe, le cambia el nombre, el precio y el mínimo, nunca lo que hay. */
export async function alta(db, { sku, nombre, precio, minimo = 0 }) {
  const [p] = await db.insert(productos).values({ sku, nombre, precio, minimo })
    .onConflictDoUpdate({ target: productos.sku, set: { nombre, precio, minimo } }).returning(publico);
  return p;
}
export async function ver(db, sku) {
  const [p] = await db.select(publico).from(productos).where(eq(productos.sku, sku));
  if (!p) throw new NoExiste(`No existe ${sku}`);
  return p;
}
