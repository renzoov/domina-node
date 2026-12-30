// Enciende la tienda en http://localhost:3000
import { crearApp } from './app.js';
import { abrirDatos } from './datos.js';

const app = crearApp({ db: abrirDatos('tienda.db') });
app.listen(3000, () => console.log('Abre http://localhost:3000'));
