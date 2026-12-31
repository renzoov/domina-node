// Aplica las migraciones que falten y enciende la tienda en http://localhost:3000.
import express from 'express';
import { sql } from 'drizzle-orm';
import { crearApp } from './app.ts';
import { abrir, migrar } from './db.ts';
import * as inventario from './inventario.ts';

const db = abrir(process.env.DATABASE_URL ?? '');
await migrar(db);
// Código, nombre, precio en céntimos, mínimo y cuántos llegan
const EJEMPLO: [sku: string, nombre: string, precio: number, minimo: number, llegan: number][] = [
  ['ACEI', 'Aceite de oliva', 895, 6, 14], ['ARRO', 'Arroz', 165, 10, 32], ['CAFE', 'Café molido', 420, 8, 5], ['GALL', 'Galletas', 210, 6, 18],
  ['LECH', 'Leche', 115, 12, 40], ['MIEL', 'Miel', 640, 4, 1], ['PAST', 'Macarrones', 135, 10, 26], ['TOMA', 'Tomate frito', 98, 10, 9],
];
let vacia = true;
for (const [sku, nombre, precio, minimo] of EJEMPLO) {
  const { hay } = await inventario.alta(db, { sku, nombre, precio, minimo });
  if (hay) vacia = false;
}
// La primera vez llega el camión
if (vacia) for (const [sku, , , , llegan] of EJEMPLO) await inventario.comprar(db, sku, llegan);

const app = express();
app.use(express.static('public'));
// Solo para la página: qué códigos hay. Lo demás se lo pide a tu API
app.get('/codigos', async (req, res) => {
  const { rows } = await db.execute<{ sku: string }>(sql`SELECT sku FROM productos ORDER BY nombre`);
  res.json(rows.map((p) => p.sku));
});
app.use(crearApp({ db }));
app.listen(3000, () => console.log('Abre http://localhost:3000'));
