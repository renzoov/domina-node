// Enciende cada proyecto terminado, lo usa como una persona y guarda cómo se ve, para su guía.
// Con --movil no guarda fotos en la web: usa un ancho de 390, avisa si algo se sale y las deja en node_modules/.proyectos/movil/.
// Uso: npm run capturas [-- slug…]. Escribe public/capturas/*.jpg y src/datos/capturas.json. Necesita libre el puerto 3000.
import { execFileSync, spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { chromium } from 'playwright';
import { descargable } from '../src/util/descargables.ts';
const RAIZ = 'http://localhost:3000', SALE = 'src/datos/capturas.json', MOVIL = process.argv.includes('--movil'), solo = process.argv.slice(2).filter((x) => x !== '--movil'), datos = fs.existsSync(SALE) ? JSON.parse(fs.readFileSync(SALE, 'utf8')) : {};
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
  'acortador-de-enlaces': {
    async usa({ foto, acorta }) { await acorta('aprende-node'); await foto('Una dirección larga, ya corta'); },
    pasos: [
      async ({ foto, acorta }) => { await acorta(); await foto('Al terminar este paso: el primer enlace corto'); },
      async ({ foto, acorta }) => { await acorta('aprende-node'); await foto('Al terminar este paso: con el nombre que tú elijas'); },
      null, null, null,
      async ({ p, foto, acorta }) => { await acorta(); for (let i = 0; i < 12; i++) await p.locator('form button').click(); await p.locator('.error').waitFor(); await foto('Al terminar este paso: quien va muy rápido, espera'); },
    ],
  },
  'chat-en-tiempo-real': {
    async usa({ foto, hablan }) {
      await hablan('/', [['Ana', '¿Alguien trae pan?'], ['Luis', 'Voy yo, salgo en cinco minutos'], ['Ana', '¡Gracias! Y leche, si te acuerdas']]); await foto('Dos personas en la misma sala');
      await hablan('/salas.html', [['Luis', 'Ya estoy en la puerta'], ['Ana', 'Bajo a abrirte']]); await foto('Las salas, con Socket.IO');
    },
    pasos: [
      async ({ foto, hablan }) => { await hablan('/', [['Ana', 'Hola'], ['Luis', '¿Quién eres?']]); await foto('Al terminar este paso: los mensajes llegan, todavía sin nombre'); },
      async ({ foto, hablan }) => { await hablan('/', [['Ana', '¿Alguien trae pan?'], ['Luis', 'Voy yo']]); await foto('Al terminar este paso: cada mensaje con su nombre, y quién está en línea'); },
      null, null,
      async ({ p, foto, hablan }) => { await hablan('/salas.html', [['Luis', 'Ya estoy en la puerta'], ['Ana', 'Bajo a abrirte']]); await p.reload(); await p.locator('.mensaje').nth(1).waitFor(); await foto('Al terminar este paso: al recargar, la conversación sigue ahí'); },
      null,
    ],
  },
  'cola-de-correos': {
    async usa({ p, foto, envia }) { await envia(60); await p.waitForFunction(() => Number(document.querySelector('#enviados').textContent) > 15); await foto('Los correos salen mientras miras'); },
    pasos: [async ({ foto, envia }) => { await envia(100); await foto('Al terminar este paso: cien correos apuntados al momento'); }],
  },
  'api-de-reservas': {
    async usa({ p, foto, reserva }) {
      await reserva('luis', '21:00', '4'); await reserva('ana', '21:30', '2'); await reserva('luis', '14:00', '5'); await reserva('ana', '21:00', '2');
      await p.evaluate(() => document.querySelector('#aviso').replaceChildren()); await foto('Elegir hora y ver qué mesas quedan'); await p.locator('#quien').selectOption('sala'); await p.locator('.reserva').nth(3).waitFor(); await p.evaluate(() => scrollTo(0, 1e5)); await foto('La sala ve todas las reservas');
    },
    pasos: [
      async ({ p, v, foto }) => { await v('/?dia=2030-03-09'); await p.locator('#plano svg').waitFor(); await foto('Al terminar este paso: las mesas libres, todavía sin poder reservar'); },
      async ({ foto, reserva }) => { await reserva('ana', '21:00', '2'); await foto('Al terminar este paso: la mesa 1 ya es de Ana'); },
      null,
      async ({ p, foto, reserva }) => { await reserva('ana', '21:00', '2'); await reserva('ana', '14:00', '4'); await p.evaluate(() => scrollTo(0, 1e5)); await foto('Al terminar este paso: cada persona ve las suyas, y las cancela'); },
      null, null,
    ],
  },
  'plataforma-de-cursos': {
    async usa({ p, v, foto, manda }) {
      for (const [r, ...x] of [['/personas/1/cursos/1', 'POST'], ['/personas/2/cursos/1', 'POST'], ['/personas/2/cursos/2', 'POST'], ['/personas/1/vistas/1', 'POST'], ['/personas/1/vistas/2', 'POST']]) await manda(r, ...x);
      await v('/'); await p.locator('.barra').waitFor(); await p.locator('.abre').nth(2).click(); await p.locator('.hoja').waitFor(); await foto('Un curso, con lo que lleva Ana y una lección abierta');
    },
    pasos: [
      async ({ p, v, foto }) => { await v('/'); await p.locator('.abre').first().click(); await p.locator('.hoja').waitFor(); await foto('Al terminar este paso: el primer curso y sus lecciones'); },
      null,
      async ({ p, v, foto, manda }) => { await manda('/personas/1/cursos/1', 'POST'); await manda('/personas/1/vistas/1', 'POST'); await v('/'); await p.locator('.barra').waitFor(); await foto('Al terminar este paso: apuntada, y con una lección vista'); },
      async ({ p, v, foto, manda }) => { await manda('/personas/2/cursos/1', 'POST'); await manda('/personas/1/cursos/2', 'POST'); await v('/'); await p.locator('.pie').waitFor(); await foto('Al terminar este paso: el catálogo, y quién no ha empezado'); },
      null,
    ],
  },
  'recetario-con-comentarios': {
    async usa({ p, v, foto, opina }) { await opina(); await v('/'); await p.locator('.estrellas').first().waitFor(); await foto('La portada del recetario'); await p.getByRole('link', { name: /Tortilla/ }).first().click(); await p.locator('.pasos').waitFor(); await foto('Una receta, para las raciones que tú digas'); },
    pasos: [
      async ({ p, v, foto }) => { await v('/'); await p.getByRole('link', { name: /Arroz/ }).click(); await p.locator('.pasos').waitFor(); await foto('Al terminar este paso: una receta'); },
      null,
      async ({ p, v, foto, opina }) => { await opina(); await v('/'); await p.getByRole('link', { name: /Tortilla/ }).click(); await p.locator('.comentario').first().waitFor(); await p.evaluate(() => scrollTo(0, 1e5)); await foto('Al terminar este paso: los comentarios, con sus estrellas'); },
      async ({ p, v, foto }) => { await v('/'); await p.locator('[name=tengo]').fill('arroz, tomate, huevo, patata, aceite'); await p.getByRole('button', { name: 'A ver' }).click(); await p.locator('#salen .ficha').first().waitFor(); await foto('Al terminar este paso: qué puedes cocinar con lo que tienes'); },
      async ({ p, v, foto, opina }) => { await opina(); await v('/'); await p.locator('.estrellas').first().waitFor(); await foto('Al terminar este paso: la portada, con los últimos comentarios'); },
    ],
  },
  'citas-de-una-clinica': {
    async usa({ p, v, foto }) { await v('/'); await p.locator('.cita').first().waitFor(); await foto('La agenda de un día'); await p.evaluate(() => scrollTo(0, 1e5)); await foto('Los números del mes, y quién falta'); },
    pasos: [
      async ({ p, v, foto }) => { await v('/'); await p.locator('.cita').first().waitFor(); await foto('Al terminar este paso: la agenda ya se abre'); },
      null,
      async ({ p, v, foto }) => { await v('/'); await p.locator('.libre').nth(6).click(); await p.locator('[name=motivo]').fill('Revisión anual'); await foto('Al terminar este paso: dar una cita en un hueco libre'); },
      async ({ p, v, foto }) => { await v('/'); await p.locator('.libre').nth(6).click(); await p.locator('dialog .si').click(); await p.locator('.cita').nth(6).waitFor(); await p.locator('.cita').nth(5).click(); await p.locator('.historia li').waitFor(); await p.locator('dialog .si').click(); await p.locator('.cita').nth(5).click(); await p.locator('.historia li').nth(1).waitFor(); await foto('Al terminar este paso: cada cita cuenta lo que le pasó'); },
      async ({ p, v, foto }) => { await v('/'); await p.locator('#resumen td').first().waitFor(); await p.evaluate(() => scrollTo(0, 1e5)); await foto('Al terminar este paso: los números, contados por la base'); },
    ],
  },
  'gestor-de-proyectos-y-tareas': {
    async usa({ p, v, foto, abreTarea, historia }) { await historia(); await v('/'); await p.locator('#carga li').first().waitFor(); await foto('El tablero del equipo'); await abreTarea(); await p.locator('.historial li').first().waitFor(); await foto('Una tarea, con todo lo que le pasó'); },
    pasos: [
      null,
      async ({ p, v, foto }) => { await v('/'); await p.locator('.tarea').first().waitFor(); await foto('Al terminar este paso: el tablero, con sus tareas'); },
      async ({ p, v, foto }) => { await v('/'); await p.locator('.tarea').first().dragTo(p.locator('.columna').nth(1).locator('.tarea').first()); await p.waitForFunction(() => document.querySelectorAll('.columna')[1].querySelectorAll('.tarea').length === 3); await foto('Al terminar este paso: «Elegir los colores», arrastrada a «En curso»'); },
      async ({ v, foto, abreTarea }) => { await v('/'); await abreTarea(); await foto('Al terminar este paso: título, persona y columna se guardan juntos'); },
      async ({ p, v, foto, abreTarea, historia }) => { await historia(); await v('/'); await p.locator('#carga li').first().waitFor(); await abreTarea(); await p.locator('.historial li').first().waitFor(); await foto('Al terminar este paso: la carga de cada persona, y el historial'); },
    ],
  },
  'reportes-de-ventas': {
    async usa({ p, v, foto }) { await v('/'); await p.locator('img').nth(1).waitFor(); await foto('El reporte de un mes, con su frase y sus gráficos'); },
    pasos: [
      null,
      async ({ p, v, foto }) => { await v('/'); await p.locator('h1').waitFor(); await foto('Al terminar este paso: la frase y las tablas, todavía sin gráficos'); },
      async ({ p, v, foto }) => { await v('/'); await p.locator('img').nth(1).waitFor(); await p.locator('.partes').evaluate((x) => x.scrollIntoView()); await foto('Al terminar este paso: tus dos gráficos'); },
      null, null,
    ],
  },
  'foro-de-preguntas': {
    async usa({ p, v, foto, vota }) { await vota(); await p.locator('.fila').first().waitFor(); await foto('Las preguntas, con sus votos y sus etiquetas'); await p.getByRole('link', { name: '¿Qué es un cierre?' }).click(); await p.getByRole('button', { name: 'Esta me sirvió' }).first().click(); await p.locator('.buena').waitFor(); await foto('Una pregunta, y la respuesta que sirvió'); },
    pasos: [
      async ({ p, v, foto }) => { await v('/'); await p.locator('.fila').first().waitFor(); await foto('Al terminar este paso: las preguntas y sus votos, nada más'); },
      async ({ p, v, foto }) => { await v('/'); await p.locator('.etiqueta').first().waitFor(); await foto('Al terminar este paso: de quién es cada una, sus etiquetas y sus respuestas'); },
      async ({ p, v, foto }) => { await v('/#3'); await p.locator('[name=texto]').waitFor(); await p.locator('#quien').selectOption('Luis'); await p.waitForLoadState('networkidle'); await espera(500); await p.locator('[name=texto]').fill('Compara los milisegundos: a.getTime() === b.getTime().'); await p.getByRole('button', { name: 'Responder' }).click(); await p.locator('.respuesta').waitFor(); await foto('Al terminar este paso: Luis ya puede responder'); },
      async ({ p, foto, vota }) => { await vota(); await p.getByRole('link', { name: '¿Qué es un cierre?' }).click(); await p.getByRole('button', { name: 'Esta me sirvió' }).first().click(); await p.locator('.buena').waitFor(); await foto('Al terminar este paso: votar, y aceptar una respuesta'); },
      async ({ p, foto, vota }) => { await vota(); await p.getByRole('button', { name: 'funciones' }).first().click(); await p.getByRole('button', { name: 'funciones ✕' }).waitFor(); await p.getByRole('button', { name: 'Las más votadas' }).click(); await p.locator('.orden [aria-pressed=true]').nth(1).waitFor(); await foto('Al terminar este paso: por etiqueta, y las más votadas primero'); },
      null,
    ],
  },
  'tienda-y-almacen': {
    async usa({ p, v, foto, compra1 }) { await v('/'); await compra1('Taza'); await compra1('Lámpara'); await compra1('Lámpara'); await foto('La tienda y el almacén, encendidos'); await p.locator('#corriente').click(); await p.locator('.apagado').waitFor(); await compra1('Libreta'); await p.getByText('lo último que supimos').waitFor(); await foto('El almacén, apagado: la tienda sigue en pie'); },
    pasos: [
      async ({ p, v, foto }) => { await v('/'); await p.locator('#estantes li').first().waitFor(); await foto('Al terminar este paso: el almacén contesta, todavía sin tienda'); },
      null,
      async ({ p, v, foto }) => { await v('/'); await p.locator('.producto').first().waitFor(); await foto('Al terminar este paso: la tienda pregunta al almacén'); },
      async ({ p, v, foto, compra1 }) => { await v('/'); await compra1('Taza'); await p.locator('#cobro').check(); await compra1('Taza'); await foto('Al terminar este paso: comprar, y qué pasa si falla el cobro'); },
      async ({ p, v, foto, compra1 }) => { await v('/'); await compra1('Taza'); await p.locator('#corriente').click(); await p.locator('.apagado').waitFor(); await p.getByText('lo último que supimos').waitFor(); await foto('Al terminar este paso: sin almacén, la tienda enseña su copia'); },
    ],
  },
  'inventario-de-una-tienda': {
    async usa({ p, foto, vende }) { await vende(['Leche', 'Leche', 'Arroz', 'Aceite']); await foto('La caja, con una venta hecha'); await p.evaluate(() => scrollTo(0, 1e5)); await foto('Qué hay que reponer, y lo más vendido'); },
    pasos: [
      async ({ p, v, foto }) => { await v('/'); await p.locator('.producto').first().waitFor(); await foto('Al terminar este paso: los productos y su precio, sin existencias'); },
      async ({ p, v, foto }) => { await v('/'); await p.getByRole('button', { name: 'Almacén de Miel' }).click(); await p.locator('dialog form').first().waitFor(); await p.locator('dialog button').first().click(); await p.getByText('Quedan 11,').waitFor(); await foto('Al terminar este paso: llega mercancía y se suma'); },
      async ({ foto, vende }) => { await vende(['Leche', 'Leche', 'Arroz']); await foto('Al terminar este paso: una venta, toda o nada'); },
      async ({ p, foto, vende }) => { await vende(['Leche', 'Leche', 'Arroz']); await p.getByRole('button', { name: 'Devolver uno' }).first().click(); await p.locator('#aviso p:not(.mal)').waitFor(); await foto('Al terminar este paso: devolver parte de una venta'); },
      async ({ p, foto, vende }) => { await vende(['Leche', 'Leche', 'Arroz']); await p.getByRole('button', { name: 'Almacén de Leche' }).click(); await p.locator('dialog td').first().waitFor(); await foto('Al terminar este paso: la historia de cada producto'); },
    ],
  },
  'biblioteca-con-prestamos': {
    async usa({ p, v, foto }) { await v('/'); await p.locator('#historial li').first().waitFor(); await foto('La estantería, y los libros de Ana'); await p.locator('.lomo').nth(1).click(); await p.getByRole('button', { name: 'Reservar' }).click(); await p.getByText('En la cola').waitFor(); await foto('Un libro que va tarde, y Ana en la cola'); },
    pasos: [
      async ({ p, v, foto }) => { await v('/'); await p.locator('.ejemplar').first().waitFor(); await foto('Al terminar este paso: los libros y sus ejemplares'); },
      async ({ p, v, foto }) => { await v('/'); await p.locator('.lomo').nth(4).click(); await p.getByRole('button', { name: 'Prestar' }).first().click(); await p.locator('#aviso p:not(.mal)').waitFor(); await foto('Al terminar este paso: prestar y devolver'); },
      async ({ p, v, foto }) => { await v('/'); await p.locator('[name=q]').fill('ju'); await p.getByRole('button', { name: 'Buscar' }).click(); await p.waitForFunction(() => document.querySelectorAll('.lomo').length < 7); await p.locator('#mas li').first().waitFor(); await foto('Al terminar este paso: buscar, y los dos informes'); },
      async ({ p, v, foto }) => { await v('/'); await p.getByRole('button', { name: 'Renovar' }).first().click(); await p.locator('#aviso p:not(.mal)').waitFor(); await foto('Al terminar este paso: renovar, y el historial de cada persona'); },
      async ({ p, v, foto }) => { await v('/'); await p.locator('.lomo').nth(1).click(); await p.getByRole('button', { name: 'Reservar' }).click(); await p.getByText('En la cola').waitFor(); await foto('Al terminar este paso: Ana espera el que tiene Luis'); },
    ],
  },
  'servidor-desde-tcp': { orden: ['src/principal.js'], async usa({ v, foto }) { await v('/'); await foto('Una página servida por tu servidor'); } },
};
const b = await chromium.launch(); fs.mkdirSync('public/capturas', { recursive: true });
/** Monta el proyecto con las soluciones hasta un paso, lo enciende, lo usa y devuelve sus fotos */
async function una(nombre, d, hasta, usa, orden) {
  const dir = `node_modules/.proyectos/capturas-${nombre}`, fotos = []; fs.rmSync(dir, { recursive: true, force: true });
  for (const [f, t] of Object.entries(Object.assign({}, d.base, ...d.pasos.slice(0, hasta)))) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), t); }
  // Las bases se encienden aquí y se les pide que cierren: matarlas dejaría procesos sueltos
  const env = { ...process.env }, apagan = []; for (const [archivo, variable] of [['postgres', 'DATABASE_URL'], ['mongo', 'MONGODB_URI']]) if (d.base[`pruebas/${archivo}.mjs`]) { const x = await (await import(pathToFileURL(path.resolve(dir, `pruebas/${archivo}.mjs`)).href)).enciende({ carpeta: `${dir}/datos/${archivo}` }); env[variable] = x.url; apagan.push(x.apaga); orden ??= ['src/servidor.js']; }
  const s = spawn(process.execPath, orden ?? JSON.parse(d.base['package.json']).scripts.start.split(' ').slice(1).filter((x) => x !== '--watch'), { cwd: dir, env }); let dice = ''; for (const c of [s.stdout, s.stderr]) c.on('data', (x) => { dice += x; });
  const c = await b.newContext({ viewport: MOVIL ? { width: 390, height: 780 } : { width: 1200, height: 768 }, deviceScaleFactor: 1.25, locale: 'es-ES' }), p = await c.newPage(); p.setDefaultTimeout(8000);
  const v = (r) => p.goto(RAIZ + r, { waitUntil: 'load' }), entra = async () => { await v('/entrar'); await p.locator('[name=correo]').fill('ana@blog.local'); await p.locator('[type=password]').fill('girasol amarillo'); await p.locator('main button').click(); await p.waitForURL('**/panel'); };
  const compra = async () => { for (const x of ['taza', 'lampara', 'botella']) { await v(`/productos/${x}`); await p.locator('main button').click(); await p.waitForURL('**/carrito'); } };
  const acorta = async (alias) => { await v('/'); await p.locator('[name=url]').fill('https://nodejs.org/en/learn/getting-started/introduction-to-nodejs'); if (alias) await p.locator('[name=alias]').fill(alias); await p.locator('form button').click(); await p.locator('output a').waitFor(); };
  const envia = async (n) => { await v('/'); await p.locator('[name=cuantas]').fill(String(n)); await p.locator('form button').click(); await p.waitForFunction(() => /Apuntados/.test(document.querySelector('#dice').textContent)); };
  let luis; const hablan = async (pagina, frases) => { luis ??= await c.newPage(); await v(`${pagina}?nombre=Ana&sala=casa`); await luis.goto(`${RAIZ}${pagina}?nombre=Luis&sala=casa`); await espera(600); for (const [quien, t] of frases) { const x = quien === 'Ana' ? p : luis; await x.locator('[name=texto]').fill(t); await x.locator('#envia button').click(); await espera(300); } };
  const manda = (r, metodo, cuerpo) => c.request.fetch(RAIZ + r, { method: metodo, data: cuerpo }).then(async (x) => { if (!x.ok()) throw new Error(`${metodo} ${r}: ${await x.text()}`); return x.json().catch(() => null); });
  const reserva = async (quien, hora, personas) => { if (!p.url().includes('dia=')) await v('/?dia=2030-03-09'); await p.locator('#quien').selectOption(quien); for (const [k, x] of [['hora', hora], ['personas', personas]]) await p.locator(`[name=${k}][value="${x}"] + span`).click(); await p.evaluate(() => document.querySelector('#aviso').replaceChildren()); await p.locator('.gordo').click(); await p.locator('#aviso p:not(.mal)').waitFor(); await espera(300); };
  const opina = async () => { const [ana, eva, luis] = await manda('/personas', 'GET'), l = await manda('/recetas', 'GET'), id = (t) => l.find((x) => x.titulo.startsWith(t)).id; for (const [r, quien, texto, estrellas] of [['Tortilla', ana, 'Con cebolla, siempre.', 5], ['Tortilla', eva, 'Me quedó un poco cruda, pero muy rica.', 4], ['Arroz', luis, 'Le puse un huevo frito encima.', 5], ['Arroz', eva, 'Fácil y barata.', 3], ['Crema', ana, 'En invierno, cada semana.', 5]]) await manda(`/recetas/${id(r)}/comentarios`, 'POST', { autor: quien._id, texto, estrellas }); };
  const historia = () => manda('/proyectos/1', 'PATCH', [{ hacer: 'asignar', tarea: 4, persona: 2 }, { hacer: 'mover', tarea: 4, columna: 1 }, { hacer: 'mover', tarea: 4, columna: 2, puesto: 0 }]);
  const abreTarea = async () => { await p.getByRole('button', { name: 'Dibujar la portada' }).click(); await p.locator('dialog form').waitFor(); };
  const vota = async () => { const x = async (quien, l) => { await p.locator('#quien').selectOption(quien); for (const t of l) { const f = p.locator('.fila', { hasText: t }), antes = await f.locator('.votos b').textContent(); await f.getByRole('button', { name: 'A favor' }).click(); await p.waitForFunction(([y, a]) => [...document.querySelectorAll('.fila')].find((q) => q.textContent.includes(y))?.querySelector('.votos b').textContent !== a, [t, antes]); } }; await v('/'); await x('Luis', ['¿Qué es un cierre?', '¿Cómo comparo']); await x('Eva', ['¿Qué es un cierre?', '¿Por qué await']); await x('Ana', ['¿Por qué await']); await p.locator('.votos [aria-pressed=true]').waitFor(); };
  const compra1 = async (cual) => { const n = await p.locator('#pedidos li:not(.nada)').count(); await p.locator('.producto', { hasText: cual }).getByRole('button').click(); await p.waitForFunction((a) => document.querySelectorAll('#pedidos li:not(.nada)').length > a, n); await espera(300); };
  const vende = async (cosas) => { await v('/'); for (const x of cosas) await p.locator('.producto', { hasText: x }).locator('button').first().click(); await p.getByRole('button', { name: 'Cobrar' }).click(); await p.getByText('Cobrado').waitFor(); await espera(400); };
  try {
    for (let i = 0; !dice.includes('http://localhost') && i < 200; i++) await espera(100);
    await usa({ p, v, entra, compra, acorta, envia, hablan, manda, reserva, opina, abreTarea, historia, vota, compra1, vende, async foto(texto) { const a = `/capturas/${nombre}-${fotos.length + 1}.jpg`; await p.evaluate(() => document.fonts.ready); const ancho = await p.evaluate(() => document.documentElement.scrollWidth); if (MOVIL && ancho > 390) { console.log(`✗ ${a}: mide ${ancho} de ancho`); process.exitCode = 1; } await p.screenshot(MOVIL ? { path: `node_modules/.proyectos/movil/${path.basename(a)}`, quality: 70, fullPage: true } : { path: `public${a}`, quality: 82 }); fotos.push({ archivo: a, texto }); } });
    console.log(`${nombre}: ${fotos.length} capturas`);
  } catch (e) { console.log(`✗ ${nombre}: ${e.message}\n${dice.slice(-600)}`); process.exitCode = 1; }
  await c.close(); if (process.platform === 'win32') try { execFileSync('taskkill', ['/PID', String(s.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ya terminó */ } else s.kill('SIGINT');
  for (const f of apagan) await f(); await espera(300); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 }); return fotos;
}
for (const [slug, q] of Object.entries(QUE)) {
  if (solo.length && !solo.includes(slug)) continue;
  const d = descargable(slug); datos[slug] = await una(slug, d, d.pasos.length, q.usa, q.orden);
  for (const [i, usa] of (q.pasos ?? []).entries()) if (usa) datos[`${slug}/${i + 1}`] = await una(`${slug}-paso-${i + 1}`, d, i + 1, usa, q.orden);
}
await b.close(); if (!MOVIL) fs.writeFileSync(SALE, JSON.stringify(datos, null, 1) + '\n');
