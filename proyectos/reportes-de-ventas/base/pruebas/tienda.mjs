import { readFileSync } from 'node:fs';
import { cierto, trae } from './ayuda.mjs';
import { conBase } from './postgres.mjs';
/** Productos 1 Pan, 2 Tarta y 3 Café. `vende([producto, cantidad, céntimos, fecha, devuelta])` */
export const tienda = (usa) => conBase(async ({ url, sql }) => { await sql(readFileSync('tablas.sql', 'utf8')); await sql("INSERT INTO productos (nombre) VALUES ('Pan'), ('Tarta'), ('Café')"); const { abrir } = await import('../src/db.js'), db = abrir(url); try { return await usa(db, { sql, vende: async (...l) => { for (const [p, n, c, f, d = false] of l) await sql('INSERT INTO ventas (producto_id, cantidad, centimos, creado, devuelta) VALUES ($1, $2, $3, $4, $5)', [p, n, c, f, d]); } }); } finally { await db.destroy(); } });
export const pro = (producto, centimos, antes = 0, unidades = 1) => ({ producto, unidades, centimos, antes });
export const muchos = (n) => Array.from({ length: n }, (_, i) => pro(`Producto ${String(i + 1).padStart(3, '0')}`, 100_000 - i * 111, 50_000, i + 1));
export const anio = Array.from({ length: 12 }, (_, i) => ({ mes: `2025-${String(i + 1).padStart(2, '0')}`, centimos: 100_000 + i * 5000, ventas: 10, cambio: 5000 }));
export const de = trae;
/** Lee el texto de cada página de un PDF */
export async function lee(pdf) { cierto(pdf && Buffer.from(pdf).subarray(0, 5).toString() === '%PDF-', 'crearPdf() no devuelve un PDF'); const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs'), tarea = getDocument({ data: new Uint8Array(pdf), verbosity: 0 }), doc = await tarea.promise, hojas = []; for (let n = 1; n <= doc.numPages; n++) hojas.push((await (await doc.getPage(n)).getTextContent()).items.map((x) => x.str).join(' ').replace(/\s+/g, ' ')); const titulo = (await doc.getMetadata()).info.Title; await tarea.destroy(); return { titulo, hojas }; }
/** Las etiquetas de un SVG con ese nombre, como objetos */
export const etiquetas = (svg, nombre) => [...svg.matchAll(new RegExp(`<${nombre}\\b([^>]*)>`, 'g'))].map((m) => Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]])));
