// Prepara las tablas, pone unos datos y enciende la API en http://localhost:3000
import { readFile } from 'node:fs/promises';
import { crearApp } from './app.js';
import { abrir } from './modelos.js';

const modelos = abrir(process.env.DATABASE_URL);
await modelos.db.query(await readFile('tablas.sql', 'utf8'));
await modelos.db.query(`
  INSERT INTO medicos (id, nombre, especialidad) OVERRIDING SYSTEM VALUE VALUES (1, 'Dra. Vega', 'General'), (2, 'Dr. Soto', 'Piel'), (3, 'Dra. Lima', 'Corazón') ON CONFLICT DO NOTHING;
  INSERT INTO pacientes (id, nombre, correo) OVERRIDING SYSTEM VALUE VALUES (1, 'Ana', 'ana@correo.dev'), (2, 'Luis', 'luis@correo.dev'), (3, 'Eva', 'eva@correo.dev'), (4, 'Marcos', 'marcos@correo.dev') ON CONFLICT DO NOTHING;
  INSERT INTO citas (medico_id, paciente_id, inicio, estado)
    SELECT m, p, i::timestamptz, e FROM (VALUES
      (1, 1, '2030-03-11T09:00:00Z', 'hecha'), (1, 2, '2030-03-11T09:30:00Z', 'falta'), (1, 3, '2030-03-11T11:00:00Z', 'pedida'),
      (2, 4, '2030-03-11T10:00:00Z', 'pedida'), (2, 1, '2030-03-11T10:30:00Z', 'pedida'), (3, 2, '2030-03-11T09:00:00Z', 'pedida'),
      (3, 2, '2030-02-04T09:00:00Z', 'falta'), (2, 3, '2030-02-05T12:00:00Z', 'hecha'), (1, 4, '2030-02-06T12:30:00Z', 'hecha')) AS v (m, p, i, e)
    WHERE NOT EXISTS (SELECT 1 FROM citas);`);
crearApp({ modelos }).listen(3000, () => console.log('Abre http://localhost:3000'));
