// Abre la base, pone unos datos y enciende la API en http://localhost:3000
import { crearApp } from './app.js';
import * as e from './entidades.js';
import { abrir } from './orm.js';
import * as tablero from './tablero.js';

const orm = await abrir(process.env.DATABASE_URL);
// Cada parte de los datos aparece cuando ya has escrito lo que necesita
await orm.em.fork().transactional(async (em) => {
  if (!(await em.count(e.Persona))) for (const nombre of ['Ana', 'Luis', 'Eva']) em.create(e.Persona, { nombre });
  await em.flush();
  if (!tablero.crearEquipo || !tablero.crearProyecto) return;
  if (!(await em.count(e.Proyecto))) {
    const equipo = tablero.crearEquipo(em, { nombre: 'Web', miembros: await em.find(e.Persona, {}) });
    tablero.crearProyecto(em, { nombre: 'La web nueva', equipo });
    await em.flush();
  }
  if (!tablero.crearTarea || (await em.count(e.Tarea))) return;
  const [hacer, curso, hecho] = await em.find(e.Columna, {}, { orderBy: { id: 'asc' }, limit: 3 });
  const [ana, eva, luis] = await em.find(e.Persona, {}, { orderBy: { nombre: 'asc' } });
  for (const [columna, titulo, quien] of [
    [hacer, 'Elegir los colores', ana], [hacer, 'Escribir la página de contacto', null], [hacer, 'Pedir las fotos al estudio', luis],
    [curso, 'Dibujar la portada', eva], [curso, 'Probarla en un teléfono viejo', ana],
    [hecho, 'Comprar el dominio', luis],
  ]) {
    await tablero.crearTarea(em, { columna: columna.id, titulo, asignada: quien?.id });
    await em.flush();
  }
});
crearApp({ orm }).listen(3000, () => console.log('Abre http://localhost:3000'));
