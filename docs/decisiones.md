# domina-node: decisiones

Acordadas el 2026-12-29 en una sesión de preguntas y respuestas (grill-me, una pregunta a la vez). El temario está en [`temario.md`](temario.md). Desde ahora este documento es la referencia; `ideas/domina-node.md` queda como historia.

## Producto

- Web de la familia domina-*, en español, para aprender **Node.js a fondo**, con Express, datos y producción en la misma web. Sin cuentas ni servidor.
- **Requisito:** solo JavaScript. Terminal, HTTP, SQL y lo demás se explican cuando aparecen, con enlaces a las webs hermanas.
- **Autodiagnóstico** antes de la sección 1: unas 6 preguntas, sobre todo de asincronía. Orienta, no bloquea.
- En la web se dice «línea», no «ruta»: en Express, «ruta» es otra cosa.
- Fuera: NestJS, React y compañía, y arquitectura de software.

## Publicación

- **Por líneas.** Primero la 1, Node.js a fondo (secciones 0 a 10), con sus seis proyectos y páginas de apoyo. Después, cada línea ya completa.
- Las líneas que faltan se ven con los nombres de sus secciones y «en construcción»: sin fecha y sin páginas vacías.
- Repositorio público `renzoov/domina-node` y dirección [domina-node.pages.dev](https://domina-node.pages.dev), publicada el 2026-12-30 con Cloudflare Pages: cada subida a `main` publica. Pasos en [`publicar.md`](publicar.md).
- Commits y subidas a GitHub, solo cuando el usuario los pida.
- MIT para el código ([`LICENSE`](../LICENSE)) y CC BY 4.0 para el contenido ([`LICENSE-CONTENIDO.md`](../LICENSE-CONTENIDO.md)), sin mencionarlas en el pie.
- Mapa del sitio, `robots.txt`, imagen para redes, código de Search Console y enlace en cada lección para reportar errores. Lo revisa `npm run google`.
- La dirección de una lección sale de su título: no se cambia un título ya publicado. Si Google lo corta, se le pone uno corto en `cortos`, en `src/datos/temario.ts`.

## Lecciones

Los bloques con (*) van siempre:

1. **El problema** (*): una situación real que falla o sorprende.
2. **Míralo por dentro** (*): una animación con controles.
3. **La idea** (*): la explicación a fondo, en párrafos cortos y con gráficos.
4. **El código** (*): editor con el simulador; muestra la consola y, si hay servidor, la petición y la respuesta.
5. **Predice:** ¿qué sale primero?, ¿qué responde el servidor?
6. **Cuando falla** (*): un error real de Node, qué significa y cómo se arregla.
7. **En tu computadora:** los comandos para repetirlo con Node real.
8. **En resumen** (*): de 3 a 5 ideas y un dibujo.

- **Historia (sección 0):** pregunta, gráfico, relato con fuentes y resumen.
- **Herramientas** (instalar Node, Docker…): terminal en lugar de editor.
- Los libros son solo un mapa de temas: nada se copia.

## Ejercicios

De 3 a 4 por lección, a la derecha. Al menos un «Haz que funcione» en cada lección con código.

1. **Elige la respuesta.**
2. **Sé el event loop:** ordenar qué se ejecuta primero.
3. **Haz que funcione:** completar o corregir hasta pasar las pruebas; en las API, las pruebas envían peticiones.
4. **Sigue la petición:** ordenar las capas o señalar dónde se detiene.
5. **Detective:** funciona, pero esconde un problema.
6. **Arma el comando:** una orden de terminal o un `package.json`.

- Cada sección cierra con una autoevaluación de 4 preguntas y un **Reto** que mezcla tipos y acaba en un «Haz que funcione» grande.
- Vale cualquier solución correcta. Pistas por pasos; la solución se ve después de intentarlo.

## Motor

- **Simulador propio** en el navegador, que imita las piezas de Node, y **proyectos en `.zip`** con `npm run paso N`.
- Al construir la web, la salida de cada ejemplo se compara con la de **Node 26 real**.
- WebContainers, solo como mejora posterior y opcional: si la prueba sale bien y la licencia queda clara para una web educativa gratuita.

## Datos de la línea 3 (2026-12-30)

- Se enseña **Prisma 8** (estable desde el 2026-12-22; una nota sobre la 7 en la 26.2) y **Drizzle 0.45** (la 1.0 sigue siendo candidata).
- En la página corre un PostgreSQL de verdad (PGlite, versión 19) detrás del puerto 5432 del simulador, y el paquete `pg` real habla con él. Todas las conexiones comparten una sesión: mientras una tiene una transacción abierta, las demás esperan. Lo que necesita dos transacciones a la vez va en un bloque `real`.
- MongoDB (`motor/mongo.js`, sobre `mingo`) y Redis (`motor/redis.js`) son imitaciones pequeñas. No imitan `$text`.
- Las salidas se comparan con PostgreSQL 19 beta y MongoDB 8.0 reales (`herramientas/bases.mjs`), en los puertos 55432 y 57017 y con sus datos en la carpeta temporal. **Nunca 5432 ni 27017**: en el equipo del usuario hay bases propias ahí. Redis se compara solo con la imitación: no tiene versión para Windows.
- Todos los ORM usan las mismas tablas: personas, notas y etiquetas (`src/datos/bases/`).
- Se escribe en JavaScript, para no enseñar dos cosas a la vez. Siete proyectos traen además su versión en TypeScript, para comparar al terminar (2026-12-31). Los 25 no: lo que se aprende se repite, y cada arreglo costaría el doble. En las lecciones, solo TypeORM va en TypeScript, por los decoradores (`motor/tipos.js`; en Node, con `tsx`).

**Lo que hizo falta al escribir las secciones 25 a 32:**

- **El mismo reto en cada ORM:** el cierre de cada sección pide la misma función, `panel({ hecha, etiqueta, pagina })`, con la misma salida. En la 32, `bases/repos/` tiene cinco versiones de un contrato, sobre PostgreSQL y MongoDB.
- **Tiempos de la 32.2:** medidos el 2026-12-30 con Node 26 y PostgreSQL en la misma máquina: 20 000 notas, mediana de 300 vueltas, dos pasadas. Son fijos en el texto; no se vuelven a medir al construir.
- **Contexto dentro de los paquetes:** `motor.mjs` reescribe `await` y `try` en Sequelize y MikroORM, para que `AsyncLocalStorage` no se pierda dentro de ellos.
- **Errores de Drizzle compartidos** entre sus paquetes, para que `instanceof` funcione en el navegador.
- **MongoDB simulado:** `explain` solo de `find`, con un plan sencillo, y `$facet` con el orden de campos real.
- **Una sola conexión** en el PostgreSQL del navegador: una consulta por fuera de una transacción abierta se queda esperando. Esos ejemplos van en bloques `real`.
- **`archivo: programa.ts`** en un ejercicio, para los que usan decoradores.

## Prueba técnica (2026-12-29)

24 programas ejecutados en Node 26.15.1 y en el simulador, dentro de un Worker en un marco aislado. Chromium 156, Firefox 157 y WebKit 27.2. Prototipo en [`prueba-tecnica/`](prueba-tecnica/README.md).

| Medida | Resultado |
|---|---|
| Iguales a Node 26 | 23 de 24, en los tres navegadores y en el teléfono del usuario |
| Descarga | 313 KB; 83 KB con brotli |
| Arranque (mediana) | de 41 a 114 ms |
| Programa completo (mediana / peor) | de 61 a 147 ms / 377 ms |
| Bucle infinito | se corta a los 1,5 s; la página sigue viva |
| Aislamiento | sin acceso al progreso guardado ni a la red |

- **Funciona:** event loop, `nextTick` y microtareas, temporizadores, eventos, archivos, streams con contrapresión, `node:http` y `fetch`, `console.log`, ESM y CommonJS, errores sin atrapar, códigos de salida, `AsyncLocalStorage` y Web Streams.
- **Límite conocido:** `console.log` de una promesa ya resuelta muestra `<pending>`, porque el navegador no deja consultar su estado. Los ejemplos lo evitan.
- **Fijado a propósito:** desde el programa principal, `setImmediate` gana siempre a `setTimeout(0)`. En Node el orden no está garantizado; la lección 2.3 debe decirlo.
- **Sin probar:** `node:net` (TCP), `worker_threads`, `child_process`, `zlib`, `crypto`, `node:sqlite`, `node:test` y `require()` de un módulo ESM. Se resuelven al llegar a su sección; si alguno no se puede imitar bien, su lección usa la terminal.
- **Depende del sistema:** el tamaño de cola de los streams es 16 KB en Windows y 64 KB en Linux y macOS. El simulador se presenta como Linux.
- **Resuelto al escribir las secciones 5 a 10:** TCP, hilos, procesos, `zlib` (gzip), `crypto`, `node:sqlite` y `node:test` ya se imitan, con `sql.js`, `@noble/hashes`, `@noble/ciphers` y `fflate` (licencia MIT). SQLite se descarga solo en las lecciones que lo usan. No se imitan Brotli, zstd, `SharedArrayBuffer`, HTTP/2, HTTPS ni los ejecutables únicos: esas lecciones enseñan la salida real.
- **Paquetes de npm en el simulador (línea 2):** 39, los de `src/util/paquetes.mjs` (Express, Fastify, Hono, plantillas, GraphQL, `ws`, Socket.IO, protobufjs…). Se unen con `npm run motor` en `public/paquetes/`, y cada página descarga solo los suyos. También se imitan los WebSockets. Los servidores gRPC necesitan HTTP/2: sus lecciones enseñan la salida real, y los ejercicios usan protobufjs y funciones sueltas.
- Chromium no abre un Worker de tipo `module` en un marco aislado: se usa uno clásico, que sí importa módulos.

## Código de los ejemplos

- **Nombres en español, sin tildes ni ñ**; en inglés, lo de Node y las librerías. Rutas de las API en español (`/notas/:id`).
- **ESM en todo** y **Node 26**. CommonJS se enseña en la sección 3 y no se usa en el resto.
- Errores en su inglés original, con la explicación en español.
- Insignia de versión en lo que dependa de una, como «desde Node 24».

## Páginas

- **Con la línea 1:** Glosario, Errores de Node (**una página por error**), Node ya lo trae, Novedades, chuleta de Node, fichas en PDF, buscador, progreso y 404.
- **Con la línea 2:** «¿Cuál uso?» y la chuleta de Express.

**Portada**, con el menú lateral de siempre:

1. **Entrada:** una petición animada recorre el servidor y vuelve con su respuesta. El texto va a la izquierda y el gráfico a la derecha (2026-12-30).
2. **¿Por qué Node?:** tres situaciones reales.
3. **Pruébalo aquí:** un servidor pequeño para cambiar y enviarle una petición.
4. **Quién lo creó:** Ryan Dahl, 2009, con el nombre animado. El bloque de Express (TJ Holowaychuk, 2010), más pequeño, se publica con la línea 2; los bocetos ya le reservan sitio.
5. **El camino:** las cuatro líneas y los proyectos.

**Página de cada línea** (2026-12-30): los botones de arriba llevan a `/node-js-a-fondo`, `/express-y-sus-alternativas`, `/datos-y-orm` y `/node-en-produccion`, con sus secciones, todas las lecciones y lo leído.

**Final de cada lección** (2026-12-30): «Avísame en GitHub», semáforo para marcarla como leída, y anterior y siguiente. El aviso abre `.github/ISSUE_TEMPLATE/1-error-leccion.yml` con la página puesta. Las plantillas usan las etiquetas `contenido`, `error` y `sugerencia`, ya creadas en el repositorio. En la práctica se avanza en orden: los números no se pulsan, el botón de seguir está cerrado hasta responder bien y el último ejercicio no lleva botón.

**Letras:** se piden antes de pintar y con `font-display: block`, para que nunca se vea otra (`astro.config.mjs` y `Base.astro`).

## Proyectos de la línea 1

Enrutador HTTP propio, organizador de archivos en consola, analizador de registros enormes, servidor HTTP desde TCP, miniaturas de imágenes en paralelo y publicar un paquete en npm. Solo para computadora.

## Diseño

- El nombre visible es **domina.node**, con «.node» en verde, como en las webs hermanas (2026-12-30). `domina-node` queda solo para la dirección, el repositorio y las claves guardadas.
- Solo modo oscuro, sin Impeccable, sin parecerse a ninguna web hermana y sin copiar el logo oficial.
- Líneas arriba, menú lateral siempre visible, contenido a la izquierda y práctica a la derecha.
- **10 bocetos con conceptos distintos basados en Node**, cada uno con portada y una lección completa, con textos y código reales. El concepto elegido sirve también para las animaciones.
- Rondas: diseño, logo y favicon, pie, imagen para redes, y tipografía y colores.
- Lecciones y ejercicios se pueden terminar en el teléfono. Se respeta «reducir movimiento».

## Fases

- [x] **1. Prueba técnica** del simulador. Hecha el 2026-12-29, también en un teléfono real.
- [x] **2. Diseño**, por rondas. Cerrado el 2026-12-29. **Elegido el boceto 2, Patio de trenes** (2026-12-29), en `docs/bocetos/02-trenes.html`, entre diez. **Logo elegido: 1, Desvío**, con su versión simple para el favicon (`docs/bocetos/comun/logos.js`). **Pie elegido: franja 2, Viaducto, con la firma 6, Salto al pasar** (`docs/bocetos/comun/pies.js`): franja animada de lado a lado, sin texto, y debajo logo, nombre, frase, «Creado por» con la firma pequeña y el botón redondo de GitHub, como en domina-css y domina-ts. **Imagen para redes elegida: 10, Mapa de líneas** (`docs/bocetos/redes.html?n=10`), exportada a `public/og.png`. **Colores: Vía libre**, los del boceto: fondo `#040917`, menú `#060d20`, caja `#0a1530`, línea `#26407a`, verde `#17e88f`, ámbar `#ffb800` y coral `#ff5468`. **Letras: Unbounded** 800 en títulos, **Figtree** en textos y **Martian Mono** en el código (`docs/bocetos/comun/tema.js`; se comparan en `docs/bocetos/estilo.html`). Logo y favicon en `public/`. Se ven con `node docs/bocetos/servidor.mjs`, en http://localhost:4391.
- [x] **3. Muestra.** El usuario pidió empezar directamente con todas las secciones de la línea 1 (2026-12-29).
- [x] **4. Lecciones de la línea 1**: 92 lecciones, 11 cierres y el autodiagnóstico. Falta que el usuario las revise. Cómo se escriben: [`escribir-lecciones.md`](escribir-lecciones.md).
- [x] **4b. Línea 2, Express y sus alternativas**: secciones 11 a 22, 110 lecciones y 12 cierres (2026-12-29). Con ella, «¿Cuál uso?» (`/cual-uso`), la chuleta de Express (`/chuleta-express`) y el bloque de Express en la portada. Falta que el usuario las revise.
- [x] **4c. Línea 3, Datos y ORM**: secciones 23 a 32, 101 lecciones y 10 cierres (2026-12-30). Falta que el usuario las revise.
- [x] **4d. Línea 4, Node en producción**: secciones 33 a 39, 58 lecciones y 7 cierres (2026-12-30). Falta que el usuario las revise. Excel con **hucre** (con fórmulas y gráficos; ExcelJS no publica versión estable desde octubre de 2023), y métricas con `@prometheus-io/client` (`prom-client` está obsoleto). **Sin ejecutar:** el `Dockerfile` y los ejemplos de Caddy, nginx, systemd, GitHub Actions, Testcontainers y el SDK de OpenTelemetry para Node.
- [x] **5. Páginas de apoyo** (2026-12-30): glosario (101 palabras), errores (49, una página por error), «Node ya lo trae» (61 paquetes), chuleta de Node (36 trozos), novedades (22 a 27), fichas en PDF (una por sección) y buscador. Falta que el usuario las revise.
  - Los datos están en `src/datos/*.yaml`. `npm run salidas` ejecuta los ejemplos de los errores, y `npm run chuleta`, los de las demás, con Node 26.
  - Las fichas salen de «En resumen» de cada lección. **Si cambia un resumen: `npm run build && npm run fichas`**; `npm run enlaces` avisa si un PDF quedó viejo.
  - `npm run apoyo` prueba en un navegador el buscador, los filtros, copiar y plegar, y que nada se desborde.
  - Novedades lleva la fecha de revisión en `novedades.yaml`: hay que repasarla con cada versión de Node. La próxima, la 27, el 22 de abril de 2027.
- [x] **6. Los proyectos**: 25 en `/proyectos`, por línea (6, 10 y 9). Hechos **los 25** (2026-12-30): los seis de la línea 1, sin ningún paquete de npm; los demás instalan los suyos con `npm install`. Falta que el usuario los revise. Cómo se hace uno: [`escribir-proyectos.md`](escribir-proyectos.md).
  - La página de proyectos usa la misma cabecera que las líneas, sin menú lateral. Un proyecto sin guía sale como «En camino».
  - Botones de línea de la cabecera: número en un círculo, nombre, lecciones leídas y una vía que se llena. Al lado, «Proyectos».
  - Los de datos traen su PostgreSQL, su MongoDB o su Redis dentro de la carpeta, en puertos al azar.
  - Las guías enseñan el código trozo a trozo, con retos «Te toca», y acaban en «Ahora tú solo»: un encargo sin código ni pistas, con sus comprobaciones.
  - Los que son una API traen una página ya hecha. Sin página, a propósito: 14, 17 y 22.
  - **Probados** en Windows y en Ubuntu 24.04, con Node 24 y 26 (2026-12-30). En Ubuntu, también instalando con los instaladores de npm bloqueados. Falta un Mac.
  - **Sin ejecutar:** el flujo de GitHub Actions del paquete de npm y su publicación real. Los tipos se comprueban leyendo el texto, no con TypeScript.
- [ ] **7. Revisión final y publicación.** Publicada el 2026-12-30. Falta que el usuario revise el contenido y dé de alta la web en Google Search Console.

## Para más adelante

WebContainers, y probar los proyectos en un Mac y la web en teléfonos reales.
