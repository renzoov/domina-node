// Crea la carpeta «desorden», para practicar sin tocar tus archivos. Si ya existe, solo añade lo que falte.
import { existsSync, mkdirSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ARCHIVOS = {
  'playa.JPG': '2026-07-12', 'factura-julio.pdf': '2026-07-31', 'cancion.mp3': '2026-06-02',
  'notas.txt': '2026-06-15', 'captura.png': '2026-07-12', 'copia.tar.gz': '2026-05-20', 'sin-extension': '2026-05-01',
};
mkdirSync('desorden', { recursive: true });
for (const [nombre, dia] of Object.entries(ARCHIVOS)) {
  const ruta = join('desorden', nombre);
  if (existsSync(ruta)) continue;
  writeFileSync(ruta, `Archivo de prueba: ${nombre}\n`);
  utimesSync(ruta, new Date(`${dia}T12:00`), new Date(`${dia}T12:00`));
}
console.log('Listo: mira la carpeta «desorden».');
