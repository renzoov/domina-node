// El programa que se arranca. Prohibido usar node:http.
import { join } from 'node:path';
import { servirArchivos } from './archivos.js';
import { crearServidor } from './servidor.js';

crearServidor(servirArchivos(join(import.meta.dirname, '../publico')))
  .listen(3000, () => console.log('Abre http://localhost:3000'));
