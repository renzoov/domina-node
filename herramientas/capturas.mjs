// Enciende cada proyecto terminado, lo usa como una persona y guarda cómo se ve, para su guía.
// Uso: npm run capturas [-- slug…]. Escribe public/capturas/*.jpg y src/datos/capturas.json. Necesita libre el puerto 3000.
import { execFileSync, spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright';
import { descargable } from '../src/util/descargables.ts';
const RAIZ = 'http://localhost:3000', SALE = 'src/datos/capturas.json', solo = process.argv.slice(2), datos = fs.existsSync(SALE) ? JSON.parse(fs.readFileSync(SALE, 'utf8')) : {};
const espera = (ms) => new Promise((f) => setTimeout(f, ms));
// v(ruta) visita; foto(texto) guarda lo que se ve
const QUE = {
  'blog-con-administracion': {
    async usa({ v, foto, entra }) {
      await v('/'); await foto('La portada, para quien lee'); await v('/articulos/pan-de-masa-madre-sin-prisa'); await foto('Un artículo');
      await entra(); await foto('El panel privado'); await v('/panel/articulos/1'); await foto('Escribir un artículo');
    },
    // Cómo se ve al acabar cada paso
    pasos: [
      async ({ v, foto }) => { await v('/'); await foto('Al terminar este paso: la portada, todavía sin artículos'); },
      async ({ v, foto }) => { await v('/'); await foto('Al terminar este paso: la portada con sus tarjetas'); },
      async ({ foto, entra }) => { await entra(); await foto('Al terminar este paso: el panel'); },
      async ({ v, foto, entra }) => { await entra(); await v('/panel/articulos/1'); await foto('Al terminar este paso: el editor'); },
      async ({ foto, entra }) => { await entra(); await foto('Al terminar este paso: el panel, con el botón de borrar'); },
      async ({ p, v, foto }) => { await v('/articulos/pan-de-masa-madre-sin-prisa'); await p.locator('.etiquetas').scrollIntoViewIfNeeded(); await p.evaluate(() => scrollTo(0, 1e5)); await foto('Al terminar este paso: las etiquetas, al final del artículo'); },
      async ({ p, v, foto, entra }) => {
        const A = '/articulos/pan-de-masa-madre-sin-prisa'; await v(A); await p.locator('[name=nombre]').fill('Luis'); await p.locator('[name=texto]').fill('El mío también salió plano. El segundo, ya no.'); await p.getByRole('button', { name: 'Enviar' }).click(); await p.waitForURL('**gracias=1');
        await entra(); await p.getByRole('button', { name: 'Aprobar' }).click(); await v(A); await p.locator('.comentarios').evaluate((x) => x.scrollIntoView()); await foto('Al terminar este paso: un comentario ya aprobado');
      },
    ],
  },
  'tienda-pequena': {
    async usa({ v, foto, compra }) { await v('/'); await foto('El catálogo'); await v('/productos/lampara'); await foto('Un producto'); await compra(); await foto('El carrito, listo para pedir'); },
    pasos: [
      async ({ v, foto }) => { await v('/'); await foto('Al terminar este paso: el saludo, todavía sin productos'); },
      async ({ p, v, foto }) => { await v('/'); await p.evaluate(() => scrollTo(0, 330)); await foto('Al terminar este paso: el catálogo'); },
      async ({ foto, compra }) => { await compra(); await foto('Al terminar este paso: el carrito'); },
      async ({ foto, compra }) => { await compra(); await foto('Al terminar este paso: cada cantidad se puede cambiar'); },
      async ({ foto, compra }) => { await compra(); await foto('Al terminar este paso: el carrito, con el envío'); },
      async ({ p, foto, compra }) => { await compra(); for (const [k, t] of [['nombre', 'Ana'], ['correo', 'ana@correo.example'], ['direccion', 'Calle Mayor, 7']]) await p.locator(`[name=${k}]`).fill(t); await p.getByRole('button', { name: 'Hacer el pedido' }).click(); await p.waitForURL('**/pedidos/*'); await foto('Al terminar este paso: el recibo'); },
    ],
  },
  'panel-de-gastos': {
    async usa({ v, foto }) { await v('/'); await foto('Los gastos del mes'); await v('/informe'); await foto('El informe por tipo, y los seis últimos meses'); },
    pasos: [
      async ({ v, foto }) => { await v('/'); await foto('Al terminar este paso: el marco, todavía sin gastos'); },
      async ({ v, foto }) => { await v('/'); await foto('Al terminar este paso: todos los gastos y su total'); },
      async ({ v, foto }) => { await v('/'); await foto('Al terminar este paso: el formulario para apuntar'); },
      async ({ v, foto }) => { await v('/'); await foto('Al terminar este paso: solo un mes, con sus enlaces'); },
      async ({ v, foto }) => { await v('/informe'); await foto('Al terminar este paso: el informe por tipo'); },
      async ({ p, v, foto }) => { await v('/informe'); await p.evaluate(() => scrollTo(0, 1e5)); await foto('Al terminar este paso: los seis últimos meses'); },
    ],
  },
  'acortador-de-enlaces': { async usa({ p, v, foto }) { await v('/'); await p.locator('[name=url]').fill('https://nodejs.org/en/learn/getting-started/introduction-to-nodejs'); await p.locator('[name=alias]').fill('aprende-node'); await p.locator('button').click(); await p.locator('output a').waitFor(); await foto('Una dirección larga, ya corta'); } },
  'chat-en-tiempo-real': { async usa({ p, v, foto, otra }) {
    const [ana, luis] = [p, await otra()], hablan = async (pagina, frases) => { await v(`${pagina}?nombre=Ana&sala=casa`); await luis.goto(`${RAIZ}${pagina}?nombre=Luis&sala=casa`); await espera(600); for (const [quien, t] of frases) { await quien.locator('[name=texto]').fill(t); await quien.locator('button').click(); await espera(250); } };
    await hablan('/', [[ana, '¿Alguien trae pan?'], [luis, 'Voy yo, salgo en cinco minutos'], [ana, '¡Gracias! Y leche, si te acuerdas']]);
    await foto('Dos personas en la misma sala'); await hablan('/salas.html', [[luis, 'Ya estoy en la puerta'], [ana, 'Bajo a abrirte']]); await foto('Las salas, con Socket.IO');
  } },
  'cola-de-correos': { async usa({ p, v, foto }) { await v('/'); await p.locator('[name=cuantas]').fill('60'); await p.locator('button').click(); await espera(1600); await foto('Los correos salen mientras miras'); } },
  'servidor-desde-tcp': { orden: ['src/principal.js'], async usa({ v, foto }) { await v('/'); await foto('Una página servida por tu servidor'); } },
};
const b = await chromium.launch(); fs.mkdirSync('public/capturas', { recursive: true });
/** Monta el proyecto con las soluciones hasta un paso, lo enciende, lo usa y devuelve sus fotos */
async function una(nombre, d, hasta, usa, orden) {
  const dir = `node_modules/.proyectos/capturas-${nombre}`, fotos = []; fs.rmSync(dir, { recursive: true, force: true });
  for (const [f, t] of Object.entries(Object.assign({}, d.base, ...d.pasos.slice(0, hasta)))) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), t); }
  const s = spawn(process.execPath, orden ?? JSON.parse(d.base['package.json']).scripts.start.split(' ').slice(1).filter((x) => x !== '--watch'), { cwd: dir }); let dice = ''; for (const c of [s.stdout, s.stderr]) c.on('data', (x) => { dice += x; });
  const c = await b.newContext({ viewport: { width: 1200, height: 768 }, deviceScaleFactor: 1.25, locale: 'es-ES' }), p = await c.newPage(); p.setDefaultTimeout(8000);
  const v = (r) => p.goto(RAIZ + r, { waitUntil: 'load' }), entra = async () => { await v('/entrar'); await p.locator('[name=correo]').fill('ana@blog.local'); await p.locator('[type=password]').fill('girasol amarillo'); await p.locator('main button').click(); await p.waitForURL('**/panel'); };
  const compra = async () => { for (const x of ['taza', 'lampara', 'botella']) { await v(`/productos/${x}`); await p.locator('main button').click(); await p.waitForURL('**/carrito'); } };
  try {
    for (let i = 0; !dice.includes('http://localhost') && i < 200; i++) await espera(100);
    await usa({ p, v, entra, compra, otra: () => c.newPage(), async foto(texto) { const a = `/capturas/${nombre}-${fotos.length + 1}.jpg`; await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: `public${a}`, quality: 82 }); fotos.push({ archivo: a, texto }); } });
    console.log(`${nombre}: ${fotos.length} capturas`);
  } catch (e) { console.log(`✗ ${nombre}: ${e.message}\n${dice.slice(-600)}`); process.exitCode = 1; }
  await c.close(); if (process.platform === 'win32') try { execFileSync('taskkill', ['/PID', String(s.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ya terminó */ } else s.kill('SIGINT');
  await espera(300); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 }); return fotos;
}
for (const [slug, q] of Object.entries(QUE)) {
  if (solo.length && !solo.includes(slug)) continue;
  const d = descargable(slug); datos[slug] = await una(slug, d, d.pasos.length, q.usa, q.orden);
  for (const [i, usa] of (q.pasos ?? []).entries()) datos[`${slug}/${i + 1}`] = await una(`${slug}-paso-${i + 1}`, d, i + 1, usa);
}
await b.close(); fs.writeFileSync(SALE, JSON.stringify(datos, null, 1) + '\n');
