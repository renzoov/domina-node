// Prepara unas ventas inventadas y enciende los reportes en http://localhost:3000
import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { crearApp } from './app.ts';
import { abrir } from './db.ts';

const url = process.env.DATABASE_URL ?? '', inicio = new pg.Client(url);
await inicio.connect();
await inicio.query(await readFile('tablas.sql', 'utf8'));
if (!(await inicio.query('SELECT 1 FROM productos LIMIT 1')).rowCount) {
  await inicio.query(`
    INSERT INTO productos (nombre) SELECT unnest(ARRAY['Pan de molde', 'Cruasán', 'Tarta de queso', 'Magdalenas', 'Barra', 'Empanada', 'Galletas', 'Roscón']);
    INSERT INTO ventas (producto_id, cantidad, centimos, devuelta, creado)
      SELECT p, 1 + n % 4, (1 + n % 4) * (60 + 90 * p), n % 40 = 0, timestamptz '2025-04-01T08:00:00Z' + n * interval '87 minutes' + sin(n / 350.0) * interval '9 days'
      FROM (SELECT n, 8 - floor(sqrt((n * 7919) % 64))::int AS p FROM generate_series(0, 6000) n) x;`);
}
await inicio.end();
crearApp({ db: abrir(url) }).listen(3000, () => console.log('Abre http://localhost:3000'));
