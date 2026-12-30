// Los proyectos, en orden y por línea. Lista aceptada el 2026-12-30 (docs/decisiones.md · Proyectos).
export interface Proyecto {
  /** Tiene guía en src/content/proyectos/<slug>.yaml y código en proyectos/<slug>. Sin él, sale «En camino» */ slug?: string;
  titulo: string; resumen: string; temas: string[];
  /** Sección que conviene haber leído: de ella sale también la línea */ antes: number;
  /** Cuánto ocupa su tarjeta: la grande enseña además una muestra de la terminal */ talla?: 'gran' | 'ancha';
  /** Dibujo de 240 × 130. Clases en proyectos.astro: l vía, c color de la línea, r relleno, b blanco, ok, no, an (grueso) y mv (se mueve al señalar) */ dibujo: string;
  muestra?: { codigo: string; dice: string };
}
const caja = (x: number, y: number, w: number, h: number, c = 'c') => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>`;
const t = (x: number, y: number, s: string, c = '') => `<text class="${c}" x="${x}" y="${y}">${s}</text>`;
const via = (d: string, c = 'l') => `<path class="${c}" d="${d}"/>`;
const punto = (x: number, y: number, r = 7, c = 'c') => `<circle class="${c}" cx="${x}" cy="${y}" r="${r}"/>`;
/** Un cilindro: una base de datos */
const base = (x: number, y: number, c = 'c') => `<path class="${c}" d="M${x} ${y}v38c0 14 46 14 46 0v-38"/><ellipse class="${c}" cx="${x + 23}" cy="${y}" rx="23" ry="9"/>`;
export const PROYECTOS: Proyecto[] = [
  // Línea 1
  { slug: 'enrutador-http', titulo: 'Tu propio enrutador HTTP', antes: 8, talla: 'gran', temas: ['`node:http`', 'Rutas con parámetros', 'Middleware'], resumen: 'Un mini Express en un solo archivo: decide qué función atiende cada dirección, saca los parámetros y responde bien cuando algo falla.',
    dibujo: `${via('M10 65h56M66 65C100 65 96 24 134 24h94M66 65h162M66 65c34 0 30 41 68 41h94')}${punto(66, 65, 9, 'r')}${t(132, 16, '/notas')}${t(132, 57, '/notas/:id', 'k')}${t(132, 98, '404')}<g class="mv">${caja(14, 53, 34, 24, 'r')}</g>`,
    muestra: { codigo: "const app = crearApp();\n\napp.usa(cuentaTiempo);\napp.get('/notas/:id', (req, res) => {\n  res.json(notas.get(req.params.id));\n});\n\napp.escucha(3000);", dice: 'Así se usará el tuyo. Por dentro, solo `node:http`.' } },
  { slug: 'organizador-de-archivos', titulo: 'Organizador de archivos', antes: 9, temas: ['`fs/promises`', '`parseArgs`', 'Deshacer'], resumen: 'Una orden que ordena tu carpeta de descargas por tipo o por fecha. Ensaya antes, no pisa nada y sabe deshacer.',
    dibujo: `${[[12, 16], [30, 50], [8, 86]].map(([x, y]) => caja(x, y, 30, 26, 'l')).join('')}${via('M74 64h40M104 54l10 10-10 10', 'c')}${[14, 54, 94].map((y, i) => `<path class="c" d="M134 ${y}h20l6 6h64v22h-90z"/>${t(144, y + 23, ['fotos', 'pdf', 'audio'][i])}`).join('')}<g class="mv">${caja(82, 20, 26, 22, 'r')}</g>` },
  { slug: 'analizador-de-registros', titulo: 'Analizador de registros enormes', antes: 6, temas: ['Streams', 'Contrapresión', '`zlib`'], resumen: 'Lee un registro más grande que tu memoria y dice qué falla, qué tarda y qué se pide más. Línea a línea.',
    dibujo: `${[20, 42, 64, 86, 108].map((y, i) => via(`M10 ${y}h${[74, 52, 80, 44, 66][i]}`, i === 2 ? 'no an' : 'l an')).join('')}${via('M104 30l40 26v18l-40 26z', 'c')}<g class="mv">${caja(166, 78, 16, 36, 'r')}${caja(188, 54, 16, 60, 'r')}${caja(210, 24, 16, 90, 'r')}</g>` },
  { slug: 'servidor-desde-tcp', titulo: 'Un servidor HTTP desde TCP', antes: 8, temas: ['`node:net`', '`Buffer`', 'El protocolo'], resumen: 'Sin `node:http`. Recibes bytes sueltos, los conviertes en una petición y contestas a un navegador de verdad.',
    dibujo: `${via('M8 40h224M8 90h224')}${[12, 48, 84].map((x, i) => caja(x, 28, 30, 24, 'c') + t(x + 6, 45, ['47', '45', '54'][i])).join('')}<g class="mv">${caja(140, 26, 78, 28, 'r')}${t(152, 45, 'GET /', 's')}</g>${caja(20, 78, 82, 24, 'c')}${t(32, 95, '200 OK')}${via('M126 90l-12-7v14z', 'c')}` },
  { slug: 'miniaturas-en-paralelo', titulo: 'Miniaturas en paralelo', antes: 7, temas: ['*Worker threads*', 'Un grupo de hilos', 'Medir'], resumen: 'Reduce cientos de imágenes repartiendo el trabajo entre los núcleos de tu equipo. Y mide si de verdad compensa.',
    dibujo: `${caja(8, 32, 74, 62, 'c')}${via('M14 84l20-24 14 15 10-11 18 20', 'b')}${punto(62, 48, 6, 'b')}${via('M90 63C112 63 112 22 136 22h20M90 63h66M90 63c22 0 22 42 46 42h20')}${[10, 51, 93].map((y, i) => caja(170, y, 34, 26, i === 1 ? 'r mv' : 'c')).join('')}` },
  { slug: 'paquete-en-npm', titulo: 'Tu paquete, en npm', antes: 3, temas: ['ESM y tipos', '`exports`', 'Versiones'], resumen: 'De una función útil a un paquete que cualquiera instala: pruebas, tipos, una sola entrada y nada de más dentro.',
    dibujo: `${via('M120 10l52 24v52l-52 26-52-26V34zM68 34l52 24 52-24M120 58v54', 'c')}${t(8, 122, 'npm publish')}<g class="mv">${caja(172, 88, 60, 28, 'r')}${t(180, 107, '1.0.0', 's')}</g>` },
  // Línea 2
  { slug: 'blog-con-administracion', titulo: 'Blog con administración', antes: 17, talla: 'gran', temas: ['Express', 'EJS', 'Sesiones', 'Formularios'], resumen: 'Un blog que se lee sin JavaScript y se escribe desde un panel privado: borradores, imágenes, etiquetas y comentarios moderados.',
    dibujo: `${caja(12, 12, 124, 106, 'c')}${via('M26 34h60', 'r an')}${via('M26 56h94M26 72h94M26 88h64', 'l')}<g class="mv">${caja(150, 30, 78, 72, 'c')}${via('M172 62v-8a17 17 0 0 1 34 0v8', 'b')}${caja(166, 62, 46, 30, 'r')}</g>`,
    muestra: { codigo: "<% for (const a of articulos) { %>\n  <article>\n    <h2><%= a.titulo %></h2>\n    <p><%= a.resumen %></p>\n  </article>\n<% } %>", dice: 'Con EJS. `<%=` escapa el texto: nadie cuela una etiqueta.' } },
  { slug: 'tienda-pequena', titulo: 'Tienda pequeña', antes: 17, temas: ['Express', 'Pug', 'Carrito'], resumen: 'Catálogo, carrito y pedido. Con páginas que heredan unas de otras y un carrito que sobrevive a cerrar la pestaña.',
    dibujo: `${via('M20 24h26l20 62h92l20-44H54', 'c')}${punto(80, 106, 9)}${punto(144, 106, 9)}<g class="mv">${caja(84, 14, 30, 26, 'r')}${caja(120, 14, 30, 26, 'c')}</g>` },
  { slug: 'panel-de-gastos', titulo: 'Panel de gastos', antes: 15, temas: ['Express', 'Handlebars', 'Informes'], resumen: 'Apunta en qué se va el dinero y míralo por mes y por tipo, con *helpers* propios para fechas e importes.',
    dibujo: `${via('M20 112h200')}${[[34, 40], [72, 62], [110, 30], [148, 84], [186, 52]].map(([x, h], i) => caja(x, 110 - h, 24, h, i === 3 ? 'r mv' : 'c')).join('')}` },
  { slug: 'acortador-de-enlaces', titulo: 'Acortador de enlaces', antes: 16, talla: 'ancha', temas: ['Redirecciones', 'Límite de uso', 'Caché'], resumen: 'Una dirección larga entra y sale una de seis letras. Cuenta visitas, caduca y frena a quien abusa.',
    dibujo: `${caja(8, 20, 224, 30, 'l')}${t(18, 40, 'https://…/muy/largo')}${via('M120 58v16M110 66l10 10 10-10', 'c')}<g class="mv">${caja(66, 84, 108, 32, 'r')}${t(82, 105, 'corto/a7x', 's')}</g>` },
  { slug: 'api-de-reservas', titulo: 'API de reservas', antes: 23, temas: ['PostgreSQL', 'Transacciones', 'Roles', 'OpenAPI'], resumen: 'Dos personas piden la última mesa en el mismo segundo. Solo una la consigue, y la otra lo sabe al momento.',
    dibujo: `${caja(20, 18, 130, 96, 'c')}${via('M20 42h130M52 42v72M85 42v72M118 42v72M20 66h130M20 90h130')}<g class="mv">${caja(86, 67, 31, 22, 'r')}</g>${via('M176 60l12 12 24-28', 'ok')}${via('M184 92l18 18M202 92l-18 18', 'no')}` },
  { slug: 'chat-en-tiempo-real', titulo: 'Chat en tiempo real', antes: 21, temas: ['`ws`', 'Socket.IO', 'Redis', 'Salas'], resumen: 'Primero con WebSockets a mano, para ver lo que falta. Después con salas, «está escribiendo», historial y dos servidores.',
    dibujo: `<path class="c" d="M14 18h112v44H54l-18 16V62H14z"/>${via('M30 40h78', 'b')}<g class="mv"><path class="r" d="M226 52H116v44h68l18 16V96h24z"/>${[146, 168, 190].map((x) => `<circle class="b" cx="${x}" cy="74" r="3"/>`).join('')}</g>` },
  { slug: 'cola-de-correos', titulo: 'Cola de correos', antes: 18, temas: ['Redis', 'Segundo plano', 'Reintentos'], resumen: 'Mil correos sin hacer esperar a nadie. Si el proveedor falla, se reintenta, y ninguno sale dos veces.',
    dibujo: `${via('M8 100h224')}${[16, 74, 132].map((x) => `${caja(x, 56, 46, 32, 'c')}${via(`M${x} 58l23 17 23-17`, 'b')}`).join('')}<g class="mv">${caja(186, 26, 46, 32, 'r')}<path class="s" d="M186 28l23 17 23-17"/></g>` },
  { slug: 'cambiar-de-framework', titulo: 'Cambiar de framework', antes: 19, temas: ['Fastify', 'Hono', 'Migrar con pruebas'], resumen: 'La misma API pasa de Express a Fastify o a Hono, ruta por ruta y sin parar. Las pruebas no cambian ni una línea.',
    dibujo: `${via('M10 34h70C124 34 116 96 160 96h70M10 96h40')}${caja(12, 20, 60, 28, 'c')}${t(20, 39, 'antes')}<g class="mv">${caja(166, 82, 62, 28, 'r')}${t(172, 101, 'ahora', 's')}</g>${via('M150 30l10 10 20-24', 'ok')}` },
  { slug: 'foro-de-preguntas', titulo: 'Foro de preguntas y respuestas', antes: 24, talla: 'ancha', temas: ['GraphQL', 'Apollo Server', 'DataLoader', 'PostgreSQL'], resumen: 'Preguntas, respuestas, etiquetas y votos: datos muy conectados. Aquí GraphQL luce, y el N+1 también.',
    dibujo: `${via('M120 26L56 92M120 26l64 66M56 92h128M120 26v66')}${punto(120, 24, 15, 'r mv')}${punto(56, 94, 13)}${punto(120, 94, 13)}${punto(184, 94, 13)}${t(116, 29, '?', 's')}` },
  { slug: 'tienda-y-almacen', titulo: 'Tienda y almacén', antes: 22, temas: ['gRPC', '`.proto`', 'Dos servicios'], resumen: 'La tienda habla REST con la gente y gRPC con el almacén. ¿Y si el almacén no contesta a tiempo?',
    dibujo: `<path class="c" d="M10 112V52l36-26 36 26v60z"/>${caja(158, 44, 72, 68, 'c')}${via('M158 66h72M158 88h72', 'l')}${via('M90 70h60M90 96h60')}<circle class="r mv" cx="112" cy="70" r="9"/>${via('M102 90l-10 6 10 6', 'c')}` },
  // Línea 3
  { slug: 'una-api-dos-bases', titulo: 'Una API, dos bases de datos', antes: 31, talla: 'gran', temas: ['PostgreSQL', 'MongoDB', 'Las mismas pruebas'], resumen: 'Los mismos pedidos guardados en tablas y en documentos. Las rutas y las pruebas no cambian: solo la capa de datos. ¿Cuál se te hace más fácil?',
    dibujo: `${caja(90, 10, 60, 30, 'r mv')}${t(106, 30, 'API', 's')}${via('M112 44C108 64 60 56 53 72M128 44c4 20 52 12 59 28')}${base(30, 82)}${via('M164 76c-12 0-2 20-14 24 12 4 2 24 14 24M210 76c12 0 2 20 14 24-12 4-2 24-14 24', 'c')}${t(172, 105, '{ }')}`,
    muestra: { codigo: "for (const almacen of [postgres, mongo]) {\n  test('no vende lo que no hay', async () => {\n    await assert.rejects(\n      almacen.pedir({ taza: 99 }),\n      SinExistencias,\n    );\n  });\n}", dice: 'Un mismo contrato y dos formas de cumplirlo.' } },
  { slug: 'plataforma-de-cursos', titulo: 'Plataforma de cursos', antes: 26, temas: ['Prisma', 'Relaciones', 'Migraciones'], resumen: 'Cursos, lecciones, alumnos y avance. El esquema crece en cada paso, y las migraciones van con él.',
    dibujo: `${[0, 1, 2].map((i) => caja(14 + i * 72, 22, 60, 40, i === 1 ? 'r mv' : 'c')).join('')}${via('M44 66v24h144V66M116 66v24')}${via('M20 108h200', 'l an')}${via('M20 108h118', 'ok an')}` },
  { slug: 'inventario-de-una-tienda', titulo: 'Inventario de una tienda', antes: 27, temas: ['Drizzle', 'Transacciones', 'SQL con tipos'], resumen: 'Entradas, salidas y existencias que siempre cuadran, aunque dos cajas vendan lo último a la vez.',
    dibujo: `${via('M12 112h216M12 66h216')}${[18, 56, 94, 170].map((x) => caja(x, 36, 32, 28, 'c')).join('')}${[18, 94, 132].map((x) => caja(x, 82, 32, 28, 'c')).join('')}<g class="mv">${caja(132, 36, 32, 28, 'r')}</g>` },
  { slug: 'recetario-con-comentarios', titulo: 'Recetario con comentarios', antes: 31, temas: ['Mongoose', 'Documentos', '`populate`'], resumen: 'Una receta con sus pasos y sus ingredientes cabe entera en un documento. ¿Y mil comentarios?',
    dibujo: `${caja(30, 10, 92, 110, 'c')}${via('M44 32h40', 'r an')}${via('M44 54h62M44 70h62M44 86h40')}<g class="mv"><path class="r" d="M144 40h76v38h-46l-14 13V78h-16z"/><path class="s" d="M156 59h50"/></g>` },
  { slug: 'citas-de-una-clinica', titulo: 'Citas de una clínica', antes: 28, temas: ['Sequelize', 'Asociaciones', 'Corregir N+1'], resumen: 'Pacientes, médicos y horarios. La agenda hace 201 consultas y tú la dejas en dos.',
    dibujo: `${caja(16, 20, 88, 94, 'c')}${via('M16 44h88M40 12v16M80 12v16', 'c')}${via('M60 62v34M43 79h34', 'ok an')}${[30, 46, 62].map((y) => via(`M126 ${y}h96`, 'no')).join('')}<g class="mv">${via('M126 96h96', 'ok')}</g>` },
  { slug: 'laboratorio-de-orm', titulo: 'Laboratorio de ORM', antes: 32, temas: ['SQL, Kysely y Prisma', 'Drizzle y TypeORM', 'Medir'], resumen: 'La misma consulta con cinco herramientas: qué SQL escribe cada una y cuánto tarda.',
    dibujo: `${via('M96 12h48M106 12v38L64 112c-3 6 1 8 6 8h100c5 0 9-2 6-8l-42-62V12', 'c')}<path class="r mv" d="M88 88h64l14 22H74z"/>${punto(108, 72, 4, 'b')}${punto(128, 60, 4, 'b')}` },
  { slug: 'biblioteca-con-prestamos', titulo: 'Biblioteca con préstamos', antes: 29, temas: ['TypeORM', 'Entidades', '`QueryBuilder`'], resumen: 'Libros, ejemplares, lectores y fechas de devolución. ¿Quién lleva más de un mes con el mismo?',
    dibujo: `${via('M14 116h212')}${[[24, 80, 'c'], [50, 92, 'c'], [76, 70, 'c'], [150, 88, 'c'], [176, 76, 'c']].map(([x, h, c]) => caja(x as number, 114 - (h as number), 22, h as number, c as string)).join('')}<g class="mv">${caja(110, 20, 24, 88, 'r')}</g>` },
  { slug: 'gestor-de-proyectos-y-tareas', titulo: 'Gestor de proyectos y tareas', antes: 30, temas: ['MikroORM', 'Unidad de trabajo', 'Equipos'], resumen: 'Equipos, proyectos y tareas que se mueven. Cambias diez cosas y se guardan todas, o ninguna.',
    dibujo: `${[10, 86, 162].map((x) => caja(x, 10, 68, 110, 'c')).join('')}${[[18, 22], [18, 50], [170, 22], [170, 50], [170, 78]].map(([x, y]) => caja(x, y, 52, 20, 'l')).join('')}<g class="mv">${caja(94, 22, 52, 20, 'r')}</g>` },
  { slug: 'reportes-de-ventas', titulo: 'Reportes de ventas', antes: 39, temas: ['Knex o Kysely', 'PDF y Excel', 'Gráficos'], resumen: 'De miles de ventas a una hoja que se entiende: en PDF para leer y en Excel para seguir trabajando.',
    dibujo: `<path class="c" d="M24 10h66l22 22v88H24z"/>${via('M40 98V74M58 98V56M76 98V66M94 98V44', 'r an')}<g class="mv">${caja(136, 26, 90, 82, 'c')}${via('M136 48h90M136 68h90M136 88h90M166 26v82M196 26v82', 'l')}${caja(167, 69, 28, 18, 'r')}</g>` },
];
/** A qué línea pertenece cada uno. El de reportes necesita la 39, pero es de datos */
export const lineaDe = (i: number) => (i < 6 ? 0 : i < 16 ? 1 : 2);
