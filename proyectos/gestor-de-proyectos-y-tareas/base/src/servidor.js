// Abre la base, pone unos datos y enciende la API en http://localhost:3000
import { crearApp } from './app.js';
import { Persona } from './entidades.js';
import { abrir } from './orm.js';
import * as tablero from './tablero.js';

const orm = await abrir(process.env.DATABASE_URL);
await orm.em.fork().transactional(async (em) => {
  if (await em.count(Persona)) return;
  const ana = em.create(Persona, { nombre: 'Ana' }), luis = em.create(Persona, { nombre: 'Luis' });
  if (!tablero.crearEquipo || !tablero.crearProyecto) return;
  tablero.crearProyecto(em, { nombre: 'La web nueva', equipo: tablero.crearEquipo(em, { nombre: 'Web', miembros: [ana, luis] }) });
});
crearApp({ orm }).listen(3000, () => console.log('Abre http://localhost:3000/proyectos/1'));
