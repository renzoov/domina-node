// Todo lo que se puede hacer con el almacén. Cada función recibe la base primero.
import { and, eq, gte, sql } from 'drizzle-orm';
import { NoExiste, NoVale, SinExistencias } from './errores.js';
import { movimientos, productos } from './esquema.js';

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

// La única puerta para cambiar lo que hay: mueve las unidades y lo apunta. Siempre dentro de una transacción
async function mueve(tx, { sku, cantidad, motivo, ventaId }) {
  const [p] = await tx.update(productos).set({ hay: sql`${productos.hay} + ${cantidad}` })
    .where(and(eq(productos.sku, sku), gte(productos.hay, -cantidad))).returning();
  if (!p) {
    await ver(tx, sku);                       // si no existe, lanza NoExiste
    throw new SinExistencias(`No quedan suficientes: ${sku}`);
  }
  await tx.insert(movimientos).values({ productoId: p.id, cantidad, motivo });
  return p;
}
const entero = (n, min = 1) => {
  const vale = Number.isSafeInteger(n) && n >= min && n <= 1_000_000;
  if (!vale) throw new NoVale(`La cantidad no vale: ${n}`);
};

/** Llega mercancía. */
export async function comprar(db, sku, cantidad) {
  entero(cantidad);
  await db.transaction((tx) => mueve(tx, { sku, cantidad, motivo: 'compra' }));
  return ver(db, sku);
}
/** Sale mercancía. */
export async function sacar(db, sku, cantidad) {
  entero(cantidad);
  await db.transaction((tx) => mueve(tx, { sku, cantidad: -cantidad, motivo: 'venta' }));
  return ver(db, sku);
}
