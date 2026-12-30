// Enciende la tienda. «npm start» prepara las dos bases y pone sus direcciones en DATABASE_URL y MONGODB_URI.
import { PRODUCTOS } from './ejemplo.js';
import { abrirPostgres } from './postgres.js';
import { crearApp } from './app.js';
import { abrirMongo } from './mongo.js';

async function estrena(almacen) {
  await almacen.prepara();
  if (!(await almacen.productos()).length) for (const p of PRODUCTOS) await almacen.ponProducto(p);
  return almacen;
}

const postgres = await estrena(abrirPostgres(process.env.DATABASE_URL));
crearApp({ almacen: postgres }).listen(3000, () => console.log('Con PostgreSQL: http://localhost:3000/productos'));
const mongo = await estrena(abrirMongo(process.env.MONGODB_URI));
crearApp({ almacen: mongo }).listen(3001, () => console.log('Con MongoDB:    http://localhost:3001/productos'));
