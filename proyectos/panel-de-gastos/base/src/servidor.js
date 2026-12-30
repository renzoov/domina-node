// Enciende el panel en http://localhost:3000, con gastos de ejemplo la primera vez.
import { crearApp } from './app.js';
import { abrirDatos, deEjemplo } from './datos.js';

const db = abrirDatos('gastos.db');
if (!db.prepare('SELECT count(*) AS n FROM gastos').get().n) deEjemplo(db);

crearApp({ db }).listen(3000, () => console.log('Abre http://localhost:3000'));
