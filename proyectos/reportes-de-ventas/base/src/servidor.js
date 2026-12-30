// Prepara unas ventas inventadas y enciende los reportes en http://localhost:3000
import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { crearApp } from './app.js';
import { abrir } from './db.js';

const url = process.env.DATABASE_URL, inicio = new pg.Client(url);
await inicio.connect();
await inicio.query(await readFile('tablas.sql', 'utf8'));
if (!(await inicio.query('SELECT 1 FROM productos LIMIT 1')).rowCount) {
  await inicio.query(`
    INSERT INTO productos (nombre) SELECT unnest(ARRAY['Pan de molde', 'Cruasán', 'Tarta de queso', 'Magdalenas', 'Barra', 'Empanada', 'Galletas', 'Roscón']);
    INSERT INTO ventas (producto_id, cantidad, centimos, devuelta, creado)
      SELECT 1 + (n * n) % 8, 1 + n % 4, (1 + n % 4) * (150 + 90 * ((n * n) % 8)), n % 40 = 0, timestamptz '2025-04-01T08:00:00Z' + n * interval '1 hour 27 minutes'
      FROM generate_series(0, 6000) n;`);
}
await inicio.end();
crearApp({ db: abrir(url) }).listen(3000, () => console.log('Abre http://localhost:3000/reportes/2026-03\nY después /reportes/2026-03/ventas.pdf y /reportes/2026-03/ventas.xlsx'));
