// Inventa un registro de un servidor: node src/crear-registro.js acceso.log 1000000
// Siempre sale igual: el azar es de mentira, con una semilla fija.
import { createWriteStream } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const RUTAS = ['/', '/', '/', '/productos', '/productos', '/carrito', '/pagar', '/café', '/api/buscar'];

export function* lineas(cuantas, semilla = 7) {
  let x = semilla;
  const azar = (n) => { x = (x * 48271) % 2147483647; return x % n; };
  const inicio = Date.UTC(2026, 6, 1);
  for (let i = 0; i < cuantas; i++) {
    const ruta = RUTAS[azar(RUTAS.length)];
    const lenta = ruta === '/api/buscar' && azar(10) === 0;
    const estado = ruta === '/pagar' && azar(20) === 0 ? 500 : azar(50) === 0 ? 404 : 200;
    const ms = lenta ? 900 + azar(2000) : 5 + azar(60);
    yield `${new Date(inicio + i * 250).toISOString()} 10.0.${azar(4)}.${azar(200)} GET ${ruta} ${estado} ${ms}ms\n`;
  }
}

if (import.meta.main) {
  const [archivo = 'acceso.log', cuantas = '1000000'] = process.argv.slice(2);
  function* bloques() {                    // de mil en mil: mucho más rápido que línea a línea
    let bloque = '', n = 0;
    for (const linea of lineas(Number(cuantas))) {
      bloque += linea;
      if (++n % 1000 === 0) { yield bloque; bloque = ''; }
    }
    if (bloque) yield bloque;
  }
  await pipeline(Readable.from(bloques()), createWriteStream(archivo));
  console.log(`${archivo}: ${cuantas} líneas`);
}
