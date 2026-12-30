// Prepara las tablas, pone unos datos y enciende la API en http://localhost:3000
import { readFile } from 'node:fs/promises';
import { crearApp } from './app.js';
import { abrir } from './modelos.js';

const modelos = abrir(process.env.DATABASE_URL);
await modelos.db.query(await readFile('tablas.sql', 'utf8'));
await modelos.db.query(`
  INSERT INTO medicos (id, nombre, especialidad) OVERRIDING SYSTEM VALUE VALUES (1, 'Dra. Vega', 'General'), (2, 'Dr. Soto', 'Piel') ON CONFLICT DO NOTHING;
  INSERT INTO pacientes (id, nombre, correo) OVERRIDING SYSTEM VALUE VALUES (1, 'Ana', 'ana@correo.dev'), (2, 'Luis', 'luis@correo.dev') ON CONFLICT DO NOTHING;
  INSERT INTO citas (medico_id, paciente_id, inicio) SELECT 1, 1, '2030-03-11T09:00:00Z' WHERE NOT EXISTS (SELECT 1 FROM citas);`);
crearApp({ modelos }).listen(3000, () => console.log('Abre http://localhost:3000/agenda?dia=2030-03-11'));
