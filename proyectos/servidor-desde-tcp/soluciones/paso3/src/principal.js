// El programa que se arranca. Prohibido usar node:http.
import { crearServidor } from './servidor.js';

crearServidor((peticion) => ({
  cabeceras: { 'Content-Type': 'text/plain; charset=utf-8' },
  cuerpo: `Has pedido ${peticion.ruta}`,
})).listen(3000, () => console.log('Abre http://localhost:3000'));
