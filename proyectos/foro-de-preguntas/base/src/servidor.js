// Enciende el foro en http://localhost:3000/graphql. Ábrelo en el navegador para escribir consultas.
import pg from 'pg';
import { crearApp } from './app.js';
import { crearTablas, deEjemplo } from './tablas.js';

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
await crearTablas(db);
await deEjemplo(db);
(await crearApp({ db })).listen(3000, () => console.log('Abre http://localhost:3000/graphql'));
