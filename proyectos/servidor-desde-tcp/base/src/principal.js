// El programa que se arranca. Prohibido usar node:http.
import net from 'node:net';

// Mira qué envía tu navegador: abre http://localhost:3000. La página se quedará esperando.
// En el paso 3, cambia todo esto por tu servidor:
//   import { crearServidor } from './servidor.js';
//   crearServidor((peticion) => ({ cuerpo: `Has pedido ${peticion.ruta}` })).listen(3000);
net.createServer((conexion) => {
  conexion.on('error', () => {});
  conexion.on('data', (bytes) => console.log(bytes.toString('latin1')));
}).listen(3000, () => console.log('Abre http://localhost:3000'));
