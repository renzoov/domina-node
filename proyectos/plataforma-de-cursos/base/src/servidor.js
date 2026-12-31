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
  const CURSOS = {
    'Cocina para empezar': [
      ['El cuchillo', 'Uno solo, pero afilado. Curva los dedos de la otra mano: la hoja se apoya en los nudillos.'],
      ['El arroz', 'Dos partes de agua por una de arroz. Cuando hierva, baja el fuego y no lo toques en 18 minutos.'],
      ['La salsa', 'Empieza siempre por la cebolla, y dale tiempo. Con prisa sale cruda por dentro y quemada por fuera.'],
      ['Probar y corregir', 'Si está soso, sal. Si está plano, unas gotas de limón. Prueba antes de cada cambio.'],
    ],
    'Fotos con el teléfono': [
      ['Limpia la lente', 'Va todo el día en el bolsillo. Pasa la manga de la camiseta: es la mejora más barata que hay.'],
      ['Busca la ventana', 'Con la luz de lado se ven las formas. Con la luz detrás de ti, todo sale plano.'],
      ['Acércate', 'No uses el zum: da dos pasos.'],
    ],
    'Coser un botón': [['Hilo doble', 'Corta medio metro, dóblalo y haz un nudo al final.'], ['Un palillo debajo', 'Deja sitio para la tela. Al terminar, sácalo.']],
  };
  for (const [titulo, lista] of Object.entries(CURSOS)) {
    await cursos.crearCurso(db, { titulo, lecciones: lista.map(([l, texto]) => ({ titulo: l, texto, contenido: texto })) });
  }
}
crearApp({ db }).listen(3000, () => console.log('Abre http://localhost:3000'));
