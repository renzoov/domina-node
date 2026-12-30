// Enciende los dos servicios: el almacén en el 50051 (gRPC) y la tienda en http://localhost:3000 (REST).
import { crearAlmacen, escucha } from './almacen.js';
import { crearCliente } from './cliente.js';

const almacen = crearAlmacen({ existencias: { taza: 8, libreta: 20, lampara: 1 } });
await escucha(almacen, 'localhost:50051');
const cliente = crearCliente('localhost:50051');
console.log('El almacén dice:', await cliente.ver('taza'));
