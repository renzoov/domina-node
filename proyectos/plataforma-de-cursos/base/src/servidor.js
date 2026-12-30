// Aplica las migraciones que falten y enciende la API en http://localhost:3000
import { spawnSync } from 'node:child_process';
import { crearApp } from './app.js';
import { abrir } from './prisma/db.js';
import * as cursos from './cursos.js';

const { status } = spawnSync(process.execPath, ['herramienta/prisma.js', 'db', 'migrate', '--no-advance-ref'], { stdio: 'inherit' });
if (status) process.exit(status);

const db = abrir(process.env.DATABASE_URL);
const { Persona, Curso } = db.orm.public;
if (!(await Persona.first())) await Persona.createAll([{ nombre: 'Ana' }, { nombre: 'Luis' }]);
if (Curso && cursos.crearCurso && !(await Curso.select('id').first())) {
  await cursos.crearCurso(db, { titulo: 'Cocina para empezar', lecciones: ['El cuchillo', 'El arroz', 'La salsa'].map((titulo) => ({ titulo, texto: '…', contenido: '…' })) });
}
crearApp({ db }).listen(3000, () => console.log('Abre http://localhost:3000/cursos/1'));
