// Aplica las migraciones que falten y enciende la tienda en http://localhost:3000. Ya está hecho.
import express from 'express';
import { sql } from 'drizzle-orm';
import { crearApp } from './app.js';
import { abrir, migrar } from './db.js';
import * as inventario from './inventario.js';

const db = abrir(process.env.DATABASE_URL);
await migrar(db);
const EJEMPLO = [                                  // código, nombre, precio en céntimos, mínimo y cuántos llegan
  ['ACEI', 'Aceite de oliva', 895, 6, 14], ['ARRO', 'Arroz', 165, 10, 32], ['CAFE', 'Café molido', 420, 8, 5], ['GALL', 'Galletas', 210, 6, 18],
  ['LECH', 'Leche', 115, 12, 40], ['MIEL', 'Miel', 640, 4, 1], ['PAST', 'Macarrones', 135, 10, 26], ['TOMA', 'Tomate frito', 98, 10, 9],
];
try {
  const hechos = [];
  for (const [sku, nombre, precio, minimo] of inventario.alta ? EJEMPLO : []) hechos.push(await inventario.alta(db, { sku, nombre, precio, minimo }));
  // La primera vez llega el camión. Hasta que escribas comprar(), las estanterías están vacías
  if (inventario.comprar && hechos.every((p) => !p.hay)) for (const [sku, , , , llegan] of EJEMPLO) await inventario.comprar(db, sku, llegan);
} catch (error) { console.log('Sin datos de ejemplo:', error.cause?.message ?? error.message); }

const app = express();
app.use(express.static('public'));
// Solo para la página: qué códigos hay. Lo demás se lo pide a tu API
app.get('/codigos', async (req, res) => {
  const { rows } = await db.execute(sql`SELECT sku FROM productos ORDER BY nombre`).catch(() => ({ rows: [] }));
  res.json(rows.map((p) => p.sku));
});
app.use(crearApp({ db }));
app.listen(3000, () => console.log('Abre http://localhost:3000'));
