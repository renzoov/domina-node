// Enciende los dos servicios: el almacén en el 50051 (gRPC) y la tienda en http://localhost:3000 (REST).
// Ya está hecho: usa los archivos que vayas escribiendo, y pone delante la página de public/.
import { existsSync } from 'node:fs';
import express from 'express';

const trae = async (archivo) => (existsSync(new URL(`${archivo}.js`, import.meta.url)) ? import(`./${archivo}.js`) : {});
const { crearAlmacen, escucha } = await trae('almacen'), { crearCliente } = await trae('cliente');
const { crearTienda } = await trae('tienda'), { crearVigia } = await trae('vigia');
const listo = Boolean(crearAlmacen && escucha && crearCliente);

const DIRECCION = 'localhost:50051', existencias = { taza: 8, libreta: 20, lampara: 1 };
let almacen = null, cobroRoto = false;
const enciende = async () => {
  if (almacen) return;
  almacen = crearAlmacen({ existencias: { ...existencias } });
  await escucha(almacen, DIRECCION);
};
const apaga = () => { almacen?.forceShutdown(); almacen = null; };
const cobrar = async ({ pedido }) => {
  if (cobroRoto) throw new Error('El banco no contesta');
  console.log(`Cobrado el pedido ${pedido}`);
};

const app = express();
app.use(express.static('public'));
if (listo) {
  await enciende();
  const cliente = crearCliente(DIRECCION);
  // Los mandos de la página: no son parte de la tienda
  app.get('/mandos', async (req, res) => {
    const productos = await Promise.all(Object.keys(existencias).map((p) => cliente.ver(p).catch(() => null)));
    res.json({ encendido: Boolean(almacen), cobroRoto, productos: productos.filter(Boolean), tienda: Boolean(crearTienda) });
  });
  app.post('/mandos/:orden', async (req, res) => {
    const { orden } = req.params;
    if (orden === 'encender') await enciende();
    if (orden === 'apagar') apaga();
    if (orden === 'cobro') cobroRoto = !cobroRoto;
    res.status(204).end();
  });
  if (crearTienda) app.use(crearTienda({ cliente, cobrar, vigia: crearVigia?.(cliente) }));
}
app.listen(3000, () => console.log(listo ? 'Abre http://localhost:3000' : 'Abre http://localhost:3000. Todavía no hay almacén: es el paso 1.'));
