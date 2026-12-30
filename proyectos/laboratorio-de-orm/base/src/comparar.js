// «npm start»: llena las tablas y compara lo que tengas hecho. No es una página: escribe una tabla y termina.
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import pg from 'pg';

const url = process.env.DATABASE_URL, db = new pg.Client(url);
await db.connect();
await db.query(await readFile('tablas.sql', 'utf8'));
if (!(await db.query('SELECT 1 FROM pedidos LIMIT 1')).rowCount) {
  console.log('Creando 20 000 pedidos…');
  await db.query(`
    INSERT INTO clientes (nombre) SELECT 'Cliente ' || i FROM generate_series(1, 200) i;
    INSERT INTO productos (nombre, precio) SELECT 'Producto ' || i, 100 + i * 7 FROM generate_series(1, 300) i;
    INSERT INTO pedidos (cliente_id) SELECT 1 + i % 200 FROM generate_series(1, 20000) i;
    INSERT INTO lineas SELECT p, 1 + (p * 7 + n * 31) % 300, 1 + n % 3, 100 FROM generate_series(1, 20000) p, generate_series(1, 4) n;
    ANALYZE;`);
}
await db.end();

const herramientas = {};
for (const nombre of ['sql', 'kysely', 'drizzle', 'prisma', 'typeorm']) {
  if (existsSync(new URL(`con-${nombre}.js`, import.meta.url))) herramientas[nombre] = (await import(`./con-${nombre}.js`)).abrir;
}
if (!existsSync(new URL('medir.js', import.meta.url))) {
  console.log('Tienes hechas:', Object.keys(herramientas).join(', '), '· Para compararlas falta src/medir.js: es el paso 6');
} else {
  const { compara } = await import('./medir.js');
  const ms = (n) => n?.toFixed(2);
  console.table((await compara(url, herramientas)).map((f) => ({ ...f, mediana: ms(f.mediana), p95: ms(f.p95) })));
}
process.exit();
