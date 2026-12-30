// Inventa fotos para practicar: node src/crear-fotos.js [carpeta] [cuántas] [ancho]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { escribirPng } from './png.js';

export function foto(n, ancho, alto = Math.round(ancho * 0.75)) {
  const pixeles = new Uint8Array(ancho * alto * 4), sol = { x: ancho * (0.2 + (n % 7) * 0.1), y: alto * 0.3, r: alto * 0.12 };
  for (let y = 0, i = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++, i += 4) {
      const monte = alto * (0.62 + 0.12 * Math.sin((x / ancho) * 6 + n) + 0.04 * Math.sin((x / ancho) * 31 + n));
      const c = (x - sol.x) ** 2 + (y - sol.y) ** 2 < sol.r ** 2 ? [255, 214, 90] : y > monte ? [20, 90 + (n * 23) % 90, 80] : [40 + (n * 37) % 120, 90 + (y / alto) * 120, 220];
      pixeles[i] = c[0]; pixeles[i + 1] = c[1]; pixeles[i + 2] = c[2]; pixeles[i + 3] = 255;
    }
  }
  return { ancho, alto, pixeles };
}

if (import.meta.main) {
  const [carpeta = 'fotos', cuantas = '24', ancho = '1600'] = process.argv.slice(2);
  mkdirSync(carpeta, { recursive: true });
  for (let n = 1; n <= Number(cuantas); n++) writeFileSync(join(carpeta, `foto-${String(n).padStart(3, '0')}.png`), escribirPng(foto(n, Number(ancho))));
  console.log(`${cuantas} fotos en ${carpeta}/`);
}
