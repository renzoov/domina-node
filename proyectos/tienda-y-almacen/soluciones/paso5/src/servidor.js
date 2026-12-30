// Enciende los dos servicios: el almacén en el 50051 (gRPC) y la tienda en http://localhost:3000 (REST).
import { crearAlmacen, escucha } from './almacen.js';
import { crearCliente } from './cliente.js';
import { crearTienda } from './tienda.js';
import { crearVigia } from './vigia.js';

const almacen = crearAlmacen({ existencias: { taza: 8, libreta: 20, lampara: 1 } });
await escucha(almacen, 'localhost:50051');
const cliente = crearCliente('localhost:50051');
const cobrar = async ({ pedido }) => console.log(`Cobrado el pedido ${pedido}`);
crearTienda({ cliente, cobrar, vigia: crearVigia(cliente) }).listen(3000, () => console.log('Abre http://localhost:3000/productos'));

// Prueba a apagar el almacén: escribe «a» y pulsa Enter. Con «e» se enciende otra vez
let vivo = almacen;
process.stdin.on('data', async (t) => {
  if (String(t).trim() === 'a') { vivo.forceShutdown(); console.log('Almacén apagado'); }
  if (String(t).trim() === 'e') { vivo = crearAlmacen({ existencias: { taza: 5, libreta: 20, lampara: 1 } }); await escucha(vivo, 'localhost:50051'); console.log('Almacén encendido'); }
});
