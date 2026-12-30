// Enciende la tienda. «npm start» prepara las dos bases y pone sus direcciones en DATABASE_URL y MONGODB_URI.
import { PRODUCTOS } from './ejemplo.js';
import { abrirPostgres } from './postgres.js';

async function estrena(almacen) {
  await almacen.prepara();
  if (!(await almacen.productos()).length) for (const p of PRODUCTOS) await almacen.ponProducto(p);
  return almacen;
}

const postgres = await estrena(abrirPostgres(process.env.DATABASE_URL));
console.log('En PostgreSQL:', await postgres.productos());
