# domina.node

**Nadie espera en la vía principal.** Un curso gratis, en español y sin cuentas para aprender Node.js a fondo: del event loop a desplegar una aplicación con su base de datos. Un simulador de Node funciona en tu navegador: cambias un servidor, le envías una petición y ves lo que responde, sin instalar nada.

**Sitio:** https://domina-node.pages.dev

![Portada de domina.node: el título «Nadie espera en la vía principal» y, a la derecha, un hilo que reparte trenes en varias vías](docs/imagenes/portada.webp)

## Contenido

- [Qué tiene el curso](#qué-tiene-el-curso)
- [Qué necesitas saber](#qué-necesitas-saber)
- [Cómo es una lección](#cómo-es-una-lección)
- [El temario](#el-temario)
- [Proyectos](#proyectos)
- [Páginas de apoyo](#páginas-de-apoyo)
- [Cómo está hecho](#cómo-está-hecho)
- [Trabajar en el proyecto](#trabajar-en-el-proyecto)
- [Comprobaciones](#comprobaciones)
- [Reportar un error](#reportar-un-error)
- [Licencia](#licencia)

## Qué tiene el curso

| | |
|---|---|
| **4 líneas** | Node.js a fondo, Express y sus alternativas, Datos y ORM, y Node en producción |
| **40 secciones** | Cada una termina con un repaso, un reto y una ficha en PDF |
| **361 lecciones** | Cortas, con un problema real y una animación para verlo por dentro |
| **1286 ejercicios** | 723 de elegir, 381 de hacer que funcione, 83 de detective, 67 de ordenar y 32 de armar un comando |
| **25 proyectos** | Se descargan y se hacen paso a paso en tu computadora, con sus comprobaciones |
| **49 errores** | De Node y de npm, con su causa y su arreglo |
| **101 términos** | En un glosario que también busca por el nombre en inglés |

El curso está al día con **Node 26** y **Express 5**. La salida que ves en los ejemplos no está escrita a mano: es la que da Node 26 al ejecutarlos.

## Qué necesitas saber

Solo JavaScript. La terminal, HTTP, SQL y lo demás se explican cuando aparecen. Si dudas, la página [¿Tu JavaScript alcanza?](https://domina-node.pages.dev/autodiagnostico) lo comprueba con seis preguntas y te dice qué repasar.

## Cómo es una lección

1. **El problema:** algo que falla o sorprende.
2. **Míralo por dentro:** una animación que avanzas paso a paso.
3. **La idea:** la explicación, en párrafos cortos.
4. **El código:** un ejemplo que puedes cambiar y ejecutar ahí mismo.
5. **Predice:** ¿qué sale primero?
6. **Cuando falla:** un error de verdad, qué significa y cómo se arregla.
7. **En tu computadora:** cómo repetirlo con Node.
8. **En resumen:** lo que conviene recordar.

A la derecha, siempre a mano, el cuadro **«¡A practicar!»** tiene ejercicios que se corrigen solos. Vale cualquier solución que funcione, no solo la nuestra.

![La lección «Bloquear el event loop»: la explicación en el centro y los ejercicios a la derecha](docs/imagenes/leccion.webp)

### El editor

Los ejemplos se ejecutan en la página. Si el programa es un servidor, eliges el método y la dirección, envías la petición y ves la respuesta. Funciona también con Express, Fastify, GraphQL, PostgreSQL, MongoDB y varios ORM. No hay ningún servidor detrás: todo ocurre en tu navegador.

![El editor con un servidor de Node: el código, la petición GET /hola y la respuesta 200 OK](docs/imagenes/editor.webp)

## El temario

**Línea 1 · Node.js a fondo** (92 lecciones)

Cómo funciona Node por dentro y todo lo que ya trae, hasta una API sin instalar nada.

| # | Sección | Lecciones | # | Sección | Lecciones |
|---|---|---|---|---|---|
| 0 | De 2009 a hoy | 7 | 6 | Buffers y streams | 10 |
| 1 | Primeros pasos | 8 | 7 | Procesos e hilos | 8 |
| 2 | Node por dentro | 7 | 8 | Red y HTTP | 11 |
| 3 | Módulos y paquetes | 9 | 9 | Lo que Node ya trae | 7 |
| 4 | Asincronía y eventos | 8 | 10 | Una API solo con Node | 10 |
| 5 | Archivos | 7 |  |  |  |

**Línea 2 · Express y sus alternativas** (110 lecciones)

Express de principio a fin, y cuándo conviene Fastify, Hono, GraphQL, WebSockets o gRPC.

| # | Sección | Lecciones | # | Sección | Lecciones |
|---|---|---|---|---|---|
| 11 | Express desde cero | 7 | 17 | Sesiones y autenticación | 11 |
| 12 | Rutas | 8 | 18 | Más allá de pedir y responder | 6 |
| 13 | Middleware | 7 | 19 | Fastify y Hono | 8 |
| 14 | Errores y validación | 6 | 20 | GraphQL con Node y con Express | 14 |
| 15 | Motores de plantillas | 12 | 21 | Tiempo real: SSE, WebSockets y Socket.IO | 12 |
| 16 | La misma API, ahora en Express | 7 | 22 | gRPC con Node y con Express | 12 |

**Línea 3 · Datos y ORM** (101 lecciones)

PostgreSQL y MongoDB desde Node, con siete herramientas comparadas en la práctica.

| # | Sección | Lecciones | # | Sección | Lecciones |
|---|---|---|---|---|---|
| 23 | Bases de datos: PostgreSQL y MongoDB | 14 | 28 | Sequelize | 11 |
| 24 | ORM: la idea antes de la herramienta | 6 | 29 | TypeORM | 12 |
| 25 | Knex y Kysely | 8 | 30 | MikroORM | 10 |
| 26 | Prisma | 12 | 31 | Mongoose | 12 |
| 27 | Drizzle | 11 | 32 | Elegir con criterio | 5 |

**Línea 4 · Node en producción** (58 lecciones)

Pruebas, seguridad, rendimiento y despliegue de una aplicación real.

| # | Sección | Lecciones | # | Sección | Lecciones |
|---|---|---|---|---|---|
| 33 | Organizar el proyecto | 5 | 37 | Rendimiento y escala | 7 |
| 34 | Pruebas | 9 | 38 | Desplegar | 9 |
| 35 | Depurar y observar | 7 | 39 | Reportes en PDF y Excel | 10 |
| 36 | Seguridad | 11 |  |  |  |

La misma API de notas se construye primero solo con Node y después con Express, Fastify y Hono, para ver qué resuelve cada uno. La lista de todas las lecciones está en [`docs/temario.md`](docs/temario.md).

## Proyectos

![La página de proyectos: cada tarjeta con su dibujo, su resumen y la sección que conviene haber leído](docs/imagenes/proyectos.webp)

**Línea 1 · Node.js a fondo**

| # | Proyecto | De qué va | Con qué |
|---|---|---|---|
| 1 | [Tu propio enrutador HTTP](https://domina-node.pages.dev/proyectos/enrutador-http) | Un mini Express en un solo archivo: decide qué función atiende cada dirección, saca los parámetros y responde bien cuando algo falla. | `node:http`, Rutas con parámetros, Middleware |
| 2 | [Organizador de archivos](https://domina-node.pages.dev/proyectos/organizador-de-archivos) | Una orden que ordena tu carpeta de descargas por tipo o por fecha. Ensaya antes, no pisa nada y sabe deshacer. | `fs/promises`, `parseArgs`, Deshacer |
| 3 | [Analizador de registros enormes](https://domina-node.pages.dev/proyectos/analizador-de-registros) | Lee un registro más grande que tu memoria y dice qué falla, qué tarda y qué se pide más. Línea a línea. | Streams, Contrapresión, `zlib` |
| 4 | [Un servidor HTTP desde TCP](https://domina-node.pages.dev/proyectos/servidor-desde-tcp) | Sin `node:http`. Recibes bytes sueltos, los conviertes en una petición y contestas a un navegador de verdad. | `node:net`, `Buffer`, El protocolo |
| 5 | [Miniaturas en paralelo](https://domina-node.pages.dev/proyectos/miniaturas-en-paralelo) | Reduce cientos de imágenes repartiendo el trabajo entre los núcleos de tu equipo. Y mide si de verdad compensa. | *Worker threads*, Un grupo de hilos, Medir |
| 6 | [Tu paquete, en npm](https://domina-node.pages.dev/proyectos/paquete-en-npm) | De una función útil a un paquete que cualquiera instala: pruebas, tipos, una sola entrada y nada de más dentro. | ESM y tipos, `exports`, Versiones |

**Línea 2 · Express y sus alternativas**

| # | Proyecto | De qué va | Con qué |
|---|---|---|---|
| 7 | [Blog con administración](https://domina-node.pages.dev/proyectos/blog-con-administracion) | Un blog que se lee sin JavaScript y se escribe desde un panel privado: borradores, imágenes, etiquetas y comentarios moderados. | Express, EJS, Sesiones, Formularios |
| 8 | [Tienda pequeña](https://domina-node.pages.dev/proyectos/tienda-pequena) | Catálogo, carrito y pedido. Con páginas que heredan unas de otras y un carrito que sobrevive a cerrar la pestaña. | Express, Pug, Carrito |
| 9 | [Panel de gastos](https://domina-node.pages.dev/proyectos/panel-de-gastos) | Apunta en qué se va el dinero y míralo por mes y por tipo, con *helpers* propios para fechas e importes. | Express, Handlebars, Informes |
| 10 | [Acortador de enlaces](https://domina-node.pages.dev/proyectos/acortador-de-enlaces) | Una dirección larga entra y sale una de seis letras. Cuenta visitas, caduca y frena a quien abusa. | Redirecciones, Límite de uso, Caché |
| 11 | [API de reservas](https://domina-node.pages.dev/proyectos/api-de-reservas) | Dos personas piden la última mesa en el mismo segundo. Solo una la consigue, y la otra lo sabe al momento. | PostgreSQL, Transacciones, Roles, OpenAPI |
| 12 | [Chat en tiempo real](https://domina-node.pages.dev/proyectos/chat-en-tiempo-real) | Primero con WebSockets a mano, para ver lo que falta. Después con salas, «está escribiendo», historial y dos servidores. | `ws`, Socket.IO, Redis, Salas |
| 13 | [Cola de correos](https://domina-node.pages.dev/proyectos/cola-de-correos) | Mil correos sin hacer esperar a nadie. Si el proveedor falla, se reintenta, y ninguno sale dos veces. | Redis, Segundo plano, Reintentos |
| 14 | [Cambiar de framework](https://domina-node.pages.dev/proyectos/cambiar-de-framework) | La misma API pasa de Express a Fastify o a Hono, ruta por ruta y sin parar. Las pruebas no cambian ni una línea. | Fastify, Hono, Migrar con pruebas |
| 15 | [Foro de preguntas y respuestas](https://domina-node.pages.dev/proyectos/foro-de-preguntas) | Preguntas, respuestas, etiquetas y votos: datos muy conectados. Aquí GraphQL luce, y el N+1 también. | GraphQL, Apollo Server, DataLoader, PostgreSQL |
| 16 | [Tienda y almacén](https://domina-node.pages.dev/proyectos/tienda-y-almacen) | La tienda habla REST con la gente y gRPC con el almacén. ¿Y si el almacén no contesta a tiempo? | gRPC, `.proto`, Dos servicios |

**Línea 3 · Datos y ORM**

| # | Proyecto | De qué va | Con qué |
|---|---|---|---|
| 17 | [Una API, dos bases de datos](https://domina-node.pages.dev/proyectos/una-api-dos-bases) | Los mismos pedidos guardados en tablas y en documentos. Las rutas y las pruebas no cambian: solo la capa de datos. ¿Cuál se te hace más fácil? | PostgreSQL, MongoDB, Las mismas pruebas |
| 18 | [Plataforma de cursos](https://domina-node.pages.dev/proyectos/plataforma-de-cursos) | Cursos, lecciones, alumnos y avance. El esquema crece en cada paso, y las migraciones van con él. | Prisma, Relaciones, Migraciones |
| 19 | [Inventario de una tienda](https://domina-node.pages.dev/proyectos/inventario-de-una-tienda) | Entradas, salidas y existencias que siempre cuadran, aunque dos cajas vendan lo último a la vez. | Drizzle, Transacciones, SQL con tipos |
| 20 | [Recetario con comentarios](https://domina-node.pages.dev/proyectos/recetario-con-comentarios) | Una receta con sus pasos y sus ingredientes cabe entera en un documento. ¿Y mil comentarios? | Mongoose, Documentos, `populate` |
| 21 | [Citas de una clínica](https://domina-node.pages.dev/proyectos/citas-de-una-clinica) | Pacientes, médicos y horarios. La agenda hace 201 consultas y tú la dejas en dos. | Sequelize, Asociaciones, Corregir N+1 |
| 22 | [Laboratorio de ORM](https://domina-node.pages.dev/proyectos/laboratorio-de-orm) | La misma consulta con cinco herramientas: qué SQL escribe cada una y cuánto tarda. | SQL, Kysely y Prisma, Drizzle y TypeORM, Medir |
| 23 | [Biblioteca con préstamos](https://domina-node.pages.dev/proyectos/biblioteca-con-prestamos) | Libros, ejemplares, lectores y fechas de devolución. ¿Quién lleva más de un mes con el mismo? | TypeORM, Entidades, `QueryBuilder` |
| 24 | [Gestor de proyectos y tareas](https://domina-node.pages.dev/proyectos/gestor-de-proyectos-y-tareas) | Equipos, proyectos y tareas que se mueven. Cambias diez cosas y se guardan todas, o ninguna. | MikroORM, Unidad de trabajo, Equipos |
| 25 | [Reportes de ventas](https://domina-node.pages.dev/proyectos/reportes-de-ventas) | De miles de ventas a una hoja que se entiende: en PDF para leer y en Excel para seguir trabajando. | Knex o Kysely, PDF y Excel, Gráficos |

### Cómo se hacen

1. Descargas el `.zip` desde la guía y lo abres en tu editor. Necesitas Node 24 o uno más nuevo.
2. Si el proyecto usa paquetes, `npm install`.
3. Sigues la guía, que enseña el código trozo a trozo y deja partes para que las escribas tú: **«Te toca»**.
4. `npm run paso 1` comprueba el primer paso y te dice qué falta. `npm run paso` los comprueba todos.
5. Al final está **«Ahora tú solo»**: un encargo como lo haría un cliente, sin código, pistas ni solución en la guía. Se comprueba con `npm run paso reto`.

### También en TypeScript

Los proyectos se hacen en JavaScript. Siete traen además una descarga ya resuelta **en TypeScript**, para compararla con la tuya al terminar: [el enrutador HTTP](https://domina-node.pages.dev/proyectos/enrutador-http#typescript), [la API de reservas](https://domina-node.pages.dev/proyectos/api-de-reservas#typescript), [el chat](https://domina-node.pages.dev/proyectos/chat-en-tiempo-real#typescript), [el foro](https://domina-node.pages.dev/proyectos/foro-de-preguntas#typescript), [el inventario](https://domina-node.pages.dev/proyectos/inventario-de-una-tienda#typescript), [la biblioteca](https://domina-node.pages.dev/proyectos/biblioteca-con-prestamos#typescript) y [los reportes de ventas](https://domina-node.pages.dev/proyectos/reportes-de-ventas#typescript). Node ejecuta los `.ts` directamente, y `npm run tipos` los revisa.

### Las bases de datos

Las bases de datos vienen dentro del proyecto, así que no hay que instalar PostgreSQL ni MongoDB. Usan otros puertos: si ya tienes una en tu equipo, no la tocan. La primera vez descargan bastante, más de 100 MB en el caso de PostgreSQL.

![El proyecto «API de reservas»: los pasos a la izquierda y, a la derecha, la descarga y las órdenes](docs/imagenes/pasos.webp)

## Páginas de apoyo

| Página | Para qué |
|---|---|
| **[Errores de Node](https://domina-node.pages.dev/errores)** | Pega el mensaje y mira qué significa y cómo se arregla |
| **[¿Cuál uso?](https://domina-node.pages.dev/cual-uso)** | 9 dudas de todos los días, como Express o Fastify y sesión o JWT, con unas preguntas de sí o no |
| **[Node ya lo trae](https://domina-node.pages.dev/ya-lo-trae)** | 61 paquetes que quizá ya no necesitas, y con qué se reemplazan |
| **Chuletas** de [Node](https://domina-node.pages.dev/chuleta-node) y de [Express](https://domina-node.pages.dev/chuleta-express) | 76 trozos de código para copiar, probados con Node 26 |
| **[Fichas](https://domina-node.pages.dev/fichas)** | 40 PDF, uno por sección, para imprimir o llevar sin conexión |
| **[Novedades](https://domina-node.pages.dev/novedades)** | Lo que cambia para ti en cada versión de Node |
| **[Glosario](https://domina-node.pages.dev/glosario)** | 101 palabras, en una o dos frases |

![La página de errores: un buscador y los errores agrupados por tema](docs/imagenes/errores.webp)

![La página «¿Cuál uso?»: una pregunta de sí o no y las opciones comparadas](docs/imagenes/cual-uso.webp)

Tu progreso se guarda solo en tu navegador.

## Cómo está hecho

- [Astro](https://astro.build) 7 genera páginas estáticas. No hay servidor ni base de datos.
- Un **simulador de Node** propio, en [`motor/`](motor), imita sus piezas en el navegador: archivos, streams, red, procesos e hilos. PostgreSQL va con [PGlite](https://pglite.dev), SQLite con [sql.js](https://sql.js.org) y MongoDB con [mingo](https://github.com/kofrasa/mingo).
- Lo que el simulador no imita, como HTTP/2 o Brotli, se enseña con la salida de Node ya guardada.
- Las letras son Unbounded, Figtree y Martian Mono.

## Trabajar en el proyecto

Necesitas Node.js 22.23.4 o más nuevo.

```bash
git clone https://github.com/renzoov/domina-node.git
cd domina-node
npm install
npm run dev       # la web, en http://localhost:4321
```

| Orden | Qué hace |
|---|---|
| `npm run dev` | Prepara el simulador y enciende la web mientras trabajas |
| `npm run build` | Comprueba los tipos y genera la web en `dist/` |
| `npm run preview` | Sirve `dist/` para revisarla |
| `npm run motor` | Une el simulador y los paquetes para el navegador. `dev` y `build` ya lo hacen |

```text
src/content/lecciones/   una lección por archivo: 5-3.md es la tercera de la sección 5
src/content/proyectos/   la guía de cada proyecto, en YAML
src/datos/               temario, proyectos, errores, glosario, chuletas y salidas guardadas
src/pages/               las páginas
src/guiones/             editor, ejercicios, animaciones y progreso
src/util/                lo que convierte el contenido en páginas y arma los .zip
motor/                   el simulador de Node
proyectos/comun*/        el comprobador y las piezas que se añaden a cada descarga
proyectos/<nombre>/      base/ es lo que se descarga; soluciones/, lo que cambia en cada paso;
                         typescript/, el proyecto terminado, en los siete que lo tienen
herramientas/            las comprobaciones y lo que se genera
docs/                    temario, decisiones y cómo escribir
```

Antes de cambiar contenido, lee:

- [`docs/escribir-lecciones.md`](docs/escribir-lecciones.md): el formato de una lección, sus bloques y sus ejercicios.
- [`docs/escribir-proyectos.md`](docs/escribir-proyectos.md): cómo se arma un proyecto y sus comprobaciones.
- [`docs/decisiones.md`](docs/decisiones.md): qué se decidió y por qué.

## Comprobaciones

| Orden | Qué comprueba |
|---|---|
| `npm run salidas` | Ejecuta con Node los programas nuevos de las lecciones y guarda lo que responden |
| `npm run simulador` | Que el simulador responde igual que Node, y que cada página se ve bien en teléfono y computadora. Con `npm run dev` encendido |
| `npm run proyectos` | Hace cada proyecto como un alumno: un paso falla antes de resolverlo y pasa después. Con `-- <nombre>`, solo uno |
| `npm run chuleta` | Ejecuta los trozos de las chuletas, de «¿Cuál uso?» y de «Node ya lo trae» |
| `npm run enlaces` | Enlaces rotos, títulos repetidos y fichas viejas, en `dist/` |
| `npm run apoyo` | Las páginas de apoyo, en un navegador, desde `dist/` |
| `npm run google` | Lo que mira un buscador: títulos, descripciones, datos y mapa del sitio, en `dist/` |
| `npm run fichas` | Genera de nuevo los PDF que cambiaron, desde `dist/` |
| `npm run capturas` | Repite las fotos de los proyectos. Usa el puerto 3000 |

Las que abren un navegador necesitan antes `npx playwright install chromium`.

La web no se construye si cambias un proyecto y no lo vuelves a probar.

Se publica en **Cloudflare Pages** desde la rama `main`. Los pasos, también los de Google, están en [`docs/publicar.md`](docs/publicar.md).

## Reportar un error

Al final de cada lección y de cada proyecto hay un enlace que abre el formulario con la página ya puesta. También puedes [abrir un _issue_](https://github.com/renzoov/domina-node/issues/new/choose) por un error, un problema del sitio o una sugerencia.

## Licencia

- **El código**, bajo licencia [MIT](LICENSE).
- **El contenido educativo**, bajo [CC BY 4.0](LICENSE-CONTENIDO.md): puedes copiarlo y adaptarlo si das crédito a domina.node.

## Otros cursos de la familia

- [domina.ts](https://github.com/renzoov/domina-ts): TypeScript.
- [domina.css](https://github.com/renzoov/domina-css): CSS.
