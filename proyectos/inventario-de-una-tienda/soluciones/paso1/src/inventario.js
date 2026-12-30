// Todo lo que se puede hacer con el almacén. Cada función recibe la base primero.
import { eq } from 'drizzle-orm';
import { NoExiste } from './errores.js';
import { productos } from './esquema.js';

const { id: _, ...publico } = { id: productos.id, sku: productos.sku, nombre: productos.nombre, precio: productos.precio, minimo: productos.minimo, hay: productos.hay };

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
