// Abre la base, pone unos datos y enciende la biblioteca en http://localhost:3000. Ya está hecho.
import express from 'express';
import { crearApp } from './app.js';
import * as biblioteca from './biblioteca.js';
import { abrir } from './datos.js';
import { Lector } from './entidades.js';

const datos = await abrir(process.env.DATABASE_URL);
const hay = async (tabla) => (await datos.query('SELECT to_regclass($1) AS x', [tabla]))[0].x !== null;
if (!(await datos.getRepository(Lector).count())) {
  await datos.getRepository(Lector).insert(['Ana', 'Luis', 'Eva'].map((nombre) => ({ nombre, correo: `${nombre.toLowerCase()}@correo.dev` })));
}
const LIBROS = [
  ['Rayuela', 'Julio Cortázar', '9788437604572', ['R-1', 'R-2']], ['Pedro Páramo', 'Juan Rulfo', '9788437604183', ['P-1']],
  ['Nada', 'Carmen Laforet', '9788423342792', ['N-1', 'N-2']], ['Ficciones', 'Jorge Luis Borges', '9788420633121', ['F-1']],
  ['La casa de los espíritus', 'Isabel Allende', '9788401352898', ['E-1', 'E-2', 'E-3']], ['El túnel', 'Ernesto Sabato', '9788432248368', ['T-1']],
  ['Cien años de soledad', 'Gabriel García Márquez', '9788437604947', ['C-1', 'C-2']],
];
try {
  const { count } = await hay('libros') ? (await datos.query('SELECT count(*)::int AS count FROM libros'))[0] : {};
  if (biblioteca.alta && count === 0) for (const [titulo, autor, isbn, codigos] of LIBROS) await biblioteca.alta(datos, { titulo, autor, isbn, codigos });
  // Unos préstamos de hace días. El de Luis ya va tarde
  const nuevos = await hay('prestamos') && (await datos.query('SELECT 1 FROM prestamos LIMIT 1')).length === 0;
  if (biblioteca.prestar && biblioteca.devolver && nuevos) {
    const hace = (dias) => new Date(Date.now() - dias * 86_400_000);
    await biblioteca.prestar(datos, { codigo: 'C-1', lectorId: 1 }, hace(80));
    await biblioteca.devolver(datos, 'C-1', hace(65));
    await biblioteca.prestar(datos, { codigo: 'C-1', lectorId: 3 }, hace(60));
    await biblioteca.devolver(datos, 'C-1', hace(45));
    await biblioteca.prestar(datos, { codigo: 'P-1', lectorId: 2 }, hace(33));
    await biblioteca.prestar(datos, { codigo: 'R-1', lectorId: 1 }, hace(5));
  }
} catch (error) { console.log('Sin datos de ejemplo:', error.message); }

const app = express();
app.use(express.static('public'));
// Solo para la página: cómo está todo ahora. Lo que cambia algo lo hace tu API
app.get('/mostrador', async (req, res) => {
  const trae = async (tabla, consulta) => (await hay(tabla) ? datos.query(consulta) : []);
  res.json({
    lectores: await trae('lectores', 'SELECT id, nombre FROM lectores ORDER BY id'),
    libros: await trae('libros', 'SELECT id, titulo, autor FROM libros ORDER BY id'),
    ejemplares: await trae('ejemplares', 'SELECT codigo, id, libro_id AS libro FROM ejemplares ORDER BY codigo'),
    prestamos: await trae('prestamos', 'SELECT id, ejemplar_id AS ejemplar, lector_id AS lector, hasta FROM prestamos WHERE devuelto IS NULL'),
    reservas: await trae('reservas', 'SELECT libro_id AS libro, lector_id AS lector FROM reservas ORDER BY id'),
  });
});
app.use(crearApp({ datos }));
app.listen(3000, () => console.log('Abre http://localhost:3000'));
