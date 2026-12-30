// Enciende el acortador en http://localhost:3000
import { crearApp } from './app.js';
import { abrirDatos } from './datos.js';

const db = abrirDatos('enlaces.db');
const app = crearApp({ db, publica: 'http://localhost:3000' });
const servidor = app.listen(3000, () => console.log('Abre http://localhost:3000'));
// Al cerrar con Ctrl+C, apunta las visitas que falten
process.on('SIGINT', () => servidor.close(() => { app.locals.cierra(); process.exit(); }));
