// Todo lo que se puede hacer con el almacén. Cada función recibe la base primero.
import { and, asc, desc, eq, gte, lt, sql, sum } from 'drizzle-orm';
import type { Base, Conexion } from './db.ts';
import { NoExiste, NoVale, SinExistencias } from './errores.ts';
import { lineasVenta, movimientos, productos, ventas, type Motivo, type Producto } from './esquema.ts';

/** Lo que se ve de un producto, y lo que hay que decir para darlo de alta. */
export type Publico = Omit<Producto, 'id'>;
export type Alta = Pick<Producto, 'sku' | 'nombre' | 'precio'> & { minimo?: number };
export interface Linea { sku: string; cantidad: number }

// Lo que se enseña de un producto: todo menos su id
const { sku, nombre, precio, minimo, hay } = productos;
const publico = { sku, nombre, precio, minimo, hay };

/** Da de alta un producto. Si el código ya existe, le cambia el nombre, el precio y el mínimo, nunca lo que hay. */
export async function alta(db: Base, { sku, nombre, precio, minimo = 0 }: Alta): Promise<Publico> {
  const filas = await db.insert(productos).values({ sku, nombre, precio, minimo })
    .onConflictDoUpdate({ target: productos.sku, set: { nombre, precio, minimo } }).returning(publico);
  return una(filas);
}
/** La fila que tiene que haber: un insert con returning siempre devuelve la suya. */
function una<Fila>([fila]: Fila[]): Fila {
  if (!fila) throw new Error('La consulta no devolvió ninguna fila');
  return fila;
}
export async function ver(db: Base, sku: string): Promise<Publico> {
  const [p] = await db.select(publico).from(productos).where(eq(productos.sku, sku));
  if (!p) throw new NoExiste(`No existe ${sku}`);
  return p;
}

// La única puerta para cambiar lo que hay: mueve las unidades y lo apunta. Siempre dentro de una transacción
interface Movimiento extends Linea { motivo: Motivo; ventaId?: number }
async function mueve(tx: Base, { sku, cantidad, motivo, ventaId }: Movimiento): Promise<Producto> {
  const [p] = await tx.update(productos).set({ hay: sql`${productos.hay} + ${cantidad}` })
    .where(and(eq(productos.sku, sku), gte(productos.hay, -cantidad))).returning();
  if (!p) {
    await ver(tx, sku);                       // si no existe, lanza NoExiste
    throw new SinExistencias(`No quedan suficientes: ${sku}`);
  }
  await tx.insert(movimientos).values({ productoId: p.id, cantidad, motivo, ventaId });
  return p;
}
const entero = (n: number, min = 1) => {
  const vale = Number.isSafeInteger(n) && n >= min && n <= 1_000_000;
  if (!vale) throw new NoVale(`La cantidad no vale: ${n}`);
};

/** Llega mercancía. */
export async function comprar(db: Conexion, sku: string, cantidad: number): Promise<Publico> {
  entero(cantidad);
  await db.transaction((tx) => mueve(tx, { sku, cantidad, motivo: 'compra' }));
  return ver(db, sku);
}
/** Sale mercancía: una venta de una sola cosa. */
export async function sacar(db: Conexion, sku: string, cantidad: number): Promise<Publico> {
  await vender(db, [{ sku, cantidad }]);
  return ver(db, sku);
}

// El mismo producto en dos líneas cuenta junto. Y siempre en el mismo orden: así dos cajas no se bloquean la una a la otra
function juntar(lineas: Linea[]): Linea[] {
  if (!Array.isArray(lineas) || !lineas.length) throw new NoVale('Faltan las líneas');
  const suma = new Map<string, number>();
  for (const { sku, cantidad } of lineas) {
    entero(cantidad);
    suma.set(sku, (suma.get(sku) ?? 0) + cantidad);
  }
  return [...suma]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([sku, cantidad]) => ({ sku, cantidad }));
}

/** Una venta en caja: todo, o nada. */
export async function vender(db: Conexion, lineas: Linea[]) {
  const juntas = juntar(lineas);
  return db.transaction(async (tx) => {
    const venta = una(await tx.insert(ventas).values({ total: 0 }).returning());
    const hechas: (Linea & { precio: number })[] = [];
    for (const { sku, cantidad } of juntas) {
      const p = await mueve(tx, { sku, cantidad: -cantidad, motivo: 'venta', ventaId: venta.id });
      hechas.push({ sku, cantidad, precio: p.precio });
      const linea = { ventaId: venta.id, productoId: p.id, cantidad, precio: p.precio };
      await tx.insert(lineasVenta).values(linea);
    }
    const total = hechas.reduce((n, l) => n + l.cantidad * l.precio, 0);
    await tx.update(ventas).set({ total }).where(eq(ventas.id, venta.id));
    return { id: venta.id, total, lineas: hechas };
  });
}

/** Devuelven parte de una venta. Nunca más de lo que se llevaron. Dice cuánto dinero hay que dar. */
export async function devolver(db: Conexion, ventaId: number, lineas: Linea[]): Promise<{ dinero: number }> {
  const juntas = juntar(lineas);
  return db.transaction(async (tx) => {
    let dinero = 0;
    for (const { sku, cantidad } of juntas) {
      const { id } = await conId(tx, sku);
      const quedan = sql<number>`${lineasVenta.cantidad} - ${lineasVenta.devueltas}`;
      const [l] = await tx.update(lineasVenta)
        .set({ devueltas: sql`${lineasVenta.devueltas} + ${cantidad}` })
        .where(and(
          eq(lineasVenta.ventaId, ventaId), eq(lineasVenta.productoId, id), gte(quedan, cantidad),
        )).returning();
      if (!l) throw new NoVale(`En esa venta no quedan ${cantidad} de ${sku} por devolver`);
      await mueve(tx, { sku, cantidad, motivo: 'devolucion', ventaId });
      dinero += cantidad * l.precio;
    }
    return { dinero };
  });
}
async function conId(tx: Base, sku: string): Promise<Producto> {
  const [p] = await tx.select().from(productos).where(eq(productos.sku, sku)).for('update');
  if (!p) throw new NoExiste(`No existe ${sku}`);
  return p;
}

/** Has contado la estantería. Si no coincide, se apunta la diferencia. */
export async function contar(db: Conexion, sku: string, contado: number) {
  entero(contado, 0);
  return db.transaction(async (tx) => {
    const { hay } = await conId(tx, sku);              // bloqueado: nadie vende mientras se calcula
    if (contado !== hay) await mueve(tx, { sku, cantidad: contado - hay, motivo: 'ajuste' });
    return { antes: hay, ahora: contado, diferencia: contado - hay };
  });
}

/** Lo que está por debajo de su mínimo, y cuánto falta. Primero, lo más urgente. */
export const porReponer = (db: Base) => {
  const faltan = sql`${productos.minimo} - ${productos.hay}`.mapWith(Number);
  return db.select({ sku: productos.sku, hay: productos.hay, minimo: productos.minimo, faltan }).from(productos)
    .where(lt(productos.hay, productos.minimo)).orderBy(desc(faltan), asc(productos.sku));
};

/** Unidades y dinero por producto entre dos fechas (la segunda no entra), sin lo devuelto. */
export const masVendidos = (db: Base, { desde, hasta }: { desde: string | Date; hasta: string | Date }) => {
  const quedan = sql`${lineasVenta.cantidad} - ${lineasVenta.devueltas}`;
  const unidades = sum(quedan).mapWith(Number), dinero = sum(sql`(${quedan}) * ${lineasVenta.precio}`).mapWith(Number);
  return db.select({ sku: productos.sku, unidades, dinero }).from(lineasVenta)
    .innerJoin(ventas, eq(ventas.id, lineasVenta.ventaId)).innerJoin(productos, eq(productos.id, lineasVenta.productoId))
    .where(and(gte(ventas.creada, new Date(desde)), lt(ventas.creada, new Date(hasta))))
    .groupBy(productos.id).having(sql`${unidades} > 0`).orderBy(desc(dinero), asc(productos.sku));
};

/** Cada movimiento, con lo que quedaba después. */
export async function historial(db: Base, sku: string) {
  await ver(db, sku);
  const queda = sql`sum(${movimientos.cantidad}) over (order by ${movimientos.id})`.mapWith(Number);
  const { cantidad, motivo } = movimientos;
  return db.select({ cantidad, motivo, queda }).from(movimientos)
    .innerJoin(productos, eq(productos.id, movimientos.productoId))
    .where(eq(productos.sku, sku)).orderBy(movimientos.id);
}

/** Productos cuyo «hay» no es la suma de sus movimientos. Tiene que estar siempre vacía. */
export const descuadres = (db: Base) => {
  const suma = sql`coalesce(${sum(movimientos.cantidad)}, 0)`.mapWith(Number);
  return db.select({ sku: productos.sku, hay: productos.hay, suma }).from(productos)
    .leftJoin(movimientos, eq(movimientos.productoId, productos.id))
    .groupBy(productos.id).having(sql`${productos.hay} <> ${suma}`).orderBy(productos.sku);
};
