// Aplica las migraciones que falten y enciende la API en http://localhost:3000
import { crearApp } from './app.js';
import { abrir, migrar } from './db.js';
import * as inventario from './inventario.js';

const db = abrir(process.env.DATABASE_URL);
await migrar(db);
for (const p of [{ sku: 'TAZA', nombre: 'Taza', precio: 890, minimo: 5 }, { sku: 'LIBR', nombre: 'Libreta', precio: 450, minimo: 10 }]) {
  if (inventario.alta) await inventario.alta(db, p).catch((error) => console.log('Sin datos de ejemplo:', error.cause?.message ?? error.message));
}
crearApp({ db }).listen(3000, () => console.log('Abre http://localhost:3000/productos/TAZA'));
