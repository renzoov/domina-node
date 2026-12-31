// Todo lo que se puede hacer con el almacén. Cada función recibe la base primero.
import { and, asc, desc, eq, gte, lt, sql, sum } from 'drizzle-orm';
import { NoExiste, NoVale, SinExistencias } from './errores.js';
import { lineasVenta, movimientos, productos, ventas } from './esquema.js';

// Lo que se enseña de un producto: todo menos su id
const { sku, nombre, precio, minimo, hay } = productos;
const publico = { sku, nombre, precio, minimo, hay };

/** Da de alta un producto. Si el código ya existe, le cambia el nombre, el precio y el mínimo, nunca lo que hay. */
export async function alta(db, { sku, nombre, precio, minimo = 0 }) {
  const [p] = await db.insert(productos).values({ sku, nombre, precio, minimo })
    .onConflictDoUpdate({ target: productos.sku, set: { nombre, precio, minimo } }).returning(publico);
  return p;
}
/** Pone o quita la oferta «llévate tres y paga dos». */
export async function ponerOferta(db, sku, activa) {
  const { rowCount } = await db.update(productos).set({ tresPorDos: Boolean(activa) }).where(eq(productos.sku, sku));
  if (!rowCount) throw new NoExiste(`No existe ${sku}`);
}
/** Lo que cuestan n unidades iguales en una venta. */
const cuestan = (n, { precio, tresPorDos }) => (tresPorDos ? n - Math.floor(n / 3) : n) * precio;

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
  await tx.insert(movimientos).values({ productoId: p.id, cantidad, motivo, ventaId });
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
/** Sale mercancía: una venta de una sola cosa. */
export async function sacar(db, sku, cantidad) {
  await vender(db, [{ sku, cantidad }]);
  return ver(db, sku);
}

// El mismo producto en dos líneas cuenta junto. Y siempre en el mismo orden: así dos cajas no se bloquean la una a la otra
function juntar(lineas) {
  if (!Array.isArray(lineas) || !lineas.length) throw new NoVale('Faltan las líneas');
  const suma = new Map();
  for (const { sku, cantidad } of lineas) {
    entero(cantidad);
    suma.set(sku, (suma.get(sku) ?? 0) + cantidad);
  }
  return [...suma]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([sku, cantidad]) => ({ sku, cantidad }));
}

/** Una venta en caja: todo, o nada. */
export async function vender(db, lineas) {
  const juntas = juntar(lineas);
  return db.transaction(async (tx) => {
    const [venta] = await tx.insert(ventas).values({ total: 0 }).returning();
    const hechas = [];
    let total = 0;
    for (const { sku, cantidad } of juntas) {
      const p = await mueve(tx, { sku, cantidad: -cantidad, motivo: 'venta', ventaId: venta.id });
      hechas.push({ sku, cantidad, precio: p.precio });
      const { precio, tresPorDos } = p;
      await tx.insert(lineasVenta).values({ ventaId: venta.id, productoId: p.id, cantidad, precio, tresPorDos });
      total += cuestan(cantidad, p);
    }
    await tx.update(ventas).set({ total }).where(eq(ventas.id, venta.id));
    return { id: venta.id, total, lineas: hechas };
  });
}

/** Devuelven parte de una venta. Nunca más de lo que se llevaron. Dice cuánto dinero hay que dar. */
export async function devolver(db, ventaId, lineas) {
  const juntas = juntar(lineas);
  return db.transaction(async (tx) => {
    let dinero = 0;
    for (const { sku, cantidad } of juntas) {
      const { id } = await conId(tx, sku);
      const quedan = sql`${lineasVenta.cantidad} - ${lineasVenta.devueltas}`;
      const [l] = await tx.update(lineasVenta)
        .set({ devueltas: sql`${lineasVenta.devueltas} + ${cantidad}` })
        .where(and(
          eq(lineasVenta.ventaId, ventaId), eq(lineasVenta.productoId, id), gte(quedan, cantidad),
        )).returning();
      if (!l) throw new NoVale(`En esa venta no quedan ${cantidad} de ${sku} por devolver`);
      await mueve(tx, { sku, cantidad, motivo: 'devolucion', ventaId });
      const queda = l.cantidad - l.devueltas;            // la línea ya viene con esta devolución
      dinero += cuestan(queda + cantidad, l) - cuestan(queda, l);
    }
    return { dinero };
  });
}
async function conId(tx, sku) {
  const [p] = await tx.select().from(productos).where(eq(productos.sku, sku)).for('update');
  if (!p) throw new NoExiste(`No existe ${sku}`);
  return p;
}

/** Has contado la estantería. Si no coincide, se apunta la diferencia. */
export async function contar(db, sku, contado) {
  entero(contado, 0);
  return db.transaction(async (tx) => {
    const { hay } = await conId(tx, sku);              // bloqueado: nadie vende mientras se calcula
    if (contado !== hay) await mueve(tx, { sku, cantidad: contado - hay, motivo: 'ajuste' });
    return { antes: hay, ahora: contado, diferencia: contado - hay };
  });
}

/** Lo que está por debajo de su mínimo, y cuánto falta. Primero, lo más urgente. */
export const porReponer = (db) => {
  const faltan = sql`${productos.minimo} - ${productos.hay}`.mapWith(Number);
  return db.select({ sku: productos.sku, hay: productos.hay, minimo: productos.minimo, faltan }).from(productos)
    .where(lt(productos.hay, productos.minimo)).orderBy(desc(faltan), asc(productos.sku));
};

/** Unidades y dinero por producto entre dos fechas (la segunda no entra), sin lo devuelto. */
export const masVendidos = (db, { desde, hasta }) => {
  const quedan = sql`${lineasVenta.cantidad} - ${lineasVenta.devueltas}`;
  const gratis = sql`case when ${lineasVenta.tresPorDos} then (${quedan}) / 3 else 0 end`;
  const unidades = sum(quedan).mapWith(Number), dinero = sum(sql`((${quedan}) - ${gratis}) * ${lineasVenta.precio}`).mapWith(Number);
  return db.select({ sku: productos.sku, unidades, dinero }).from(lineasVenta)
    .innerJoin(ventas, eq(ventas.id, lineasVenta.ventaId)).innerJoin(productos, eq(productos.id, lineasVenta.productoId))
    .where(and(gte(ventas.creada, new Date(desde)), lt(ventas.creada, new Date(hasta))))
    .groupBy(productos.id).having(sql`${unidades} > 0`).orderBy(desc(dinero), asc(productos.sku));
};

/** Cada movimiento, con lo que quedaba después. */
export async function historial(db, sku) {
  await ver(db, sku);
  const queda = sql`sum(${movimientos.cantidad}) over (order by ${movimientos.id})`.mapWith(Number);
  const { cantidad, motivo } = movimientos;
  return db.select({ cantidad, motivo, queda }).from(movimientos)
    .innerJoin(productos, eq(productos.id, movimientos.productoId))
    .where(eq(productos.sku, sku)).orderBy(movimientos.id);
}

/** Productos cuyo «hay» no es la suma de sus movimientos. Tiene que estar siempre vacía. */
export const descuadres = (db) => {
  const suma = sql`coalesce(${sum(movimientos.cantidad)}, 0)`.mapWith(Number);
  return db.select({ sku: productos.sku, hay: productos.hay, suma }).from(productos)
    .leftJoin(movimientos, eq(movimientos.productoId, productos.id))
    .groupBy(productos.id).having(sql`${productos.hay} <> ${suma}`).orderBy(productos.sku);
};
