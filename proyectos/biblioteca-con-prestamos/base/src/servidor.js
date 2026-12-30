// Abre la base, pone unos datos y enciende la API en http://localhost:3000
import { crearApp } from './app.js';
import * as biblioteca from './biblioteca.js';
import { abrir } from './datos.js';
import { Lector } from './entidades.js';

const datos = await abrir(process.env.DATABASE_URL);
if (!(await datos.getRepository(Lector).count())) {
  await datos.getRepository(Lector).insert([{ nombre: 'Ana', correo: 'ana@correo.dev' }, { nombre: 'Luis', correo: 'luis@correo.dev' }]);
}
if (biblioteca.alta) {
  await biblioteca.alta(datos, { titulo: 'Rayuela', autor: 'Julio Cortázar', isbn: '9788437604572', codigos: ['R-1', 'R-2'] }).catch(() => {});   // ya estaba
}
crearApp({ datos }).listen(3000, () => console.log('Abre http://localhost:3000/libros/1'));
