// Enciende los dos servicios: el almacén en el 50051 (gRPC) y la tienda en http://localhost:3000 (REST).
import { crearAlmacen, escucha } from './almacen.js';
import { crearCliente } from './cliente.js';
import { crearTienda } from './tienda.js';

const almacen = crearAlmacen({ existencias: { taza: 8, libreta: 20, lampara: 1 } });
await escucha(almacen, 'localhost:50051');
const cliente = crearCliente('localhost:50051');
const cobrar = async ({ pedido }) => console.log(`Cobrado el pedido ${pedido}`);
crearTienda({ cliente, cobrar }).listen(3000, () => console.log('Abre http://localhost:3000/productos/taza'));
