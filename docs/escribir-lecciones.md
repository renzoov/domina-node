# Cómo escribir una lección

Cada lección es un archivo `src/content/lecciones/<sección>-<lección>.md` (`5-3.md`), y cada cierre, `<sección>-repaso.md`. Los títulos salen de `src/datos/temario.ts`.

## Cabecera

`minutos`, `intro`, `resumen` (hasta 170 caracteres: es la descripción para buscadores) y `ejercicios`, tres como mínimo, cada uno con un `id` único. En YAML, usa comillas simples y duplica las de dentro (`''`).

| `tipo` | Campos |
|---|---|
| `elige` | `enunciado`, `codigo?`, `opciones`, `correcta` (desde 0), `bien`, `mal` |
| `orden` | `rotulo?`, `enunciado`, `codigo?`, `pasos` en el orden correcto, `bien`, `mal` |
| `funciona` | `inicio`, `solucion`, `prueba?`, `salida`, `archivo?` (`programa.mjs`; con decoradores, `programa.ts`), `archivos?`, `args?`, `entrada?`, `pistas`, `veto?` con `aviso?`, `bien` |
| `detective` | `codigo`, `linea`, `bien`, `mal` |
| `comando` | `piezas`, `sobran`, `bien`, `mal` |

`veto` es una expresión regular: si el código la cumple, no se acepta aunque la salida coincida.

## Secciones

El problema, Míralo por dentro, La idea, El código, Predice, Cuando falla, En tu computadora y En resumen. En los cierres: Lo que ya sabes, El reto y Llévalo más lejos.

## Bloques

| Bloque | Para |
|---|---|
| `editor nombre.mjs` | Código que se edita y se ejecuta en la página |
| `real nombre.mjs` | Código con la salida de Node 26, sin ejecutar en la página |
| `falla nombre.mjs` | Código con su error real |
| `predice` | `pregunta`, `codigo?`, `corre?`, `opciones`, `correcta`, `porque` |
| `js`, `ts`, `json`, `html`, `sql`, `prisma`, `graphql`, `proto`, `sh`, `texto` | Código que no se ejecuta |
| `fichas`, `barras`, `mensaje`, `nota` | Ideas cortas, medidas, un mensaje por líneas y avisos |
| `vias`, `bucle`, `tiempos`, `tanque`, `hitos`, `bytes` | Animaciones (`src/guiones/escenas.ts`) |

Opciones de `editor`, `real` y `falla`:

- `args="a b"`: argumentos.
- `pide="POST /notas {'texto':'pan'}"`: petición inicial a un servidor. El JSON va con comillas simples.
- `entrada="Ana\n23"`: lo que se escribe en la terminal.
- `con="--trace-warnings"`: opciones de Node.
- `base=notas`: empieza con las tablas de `src/datos/bases/notas.sql`; `base=notas.json`, con las colecciones de MongoDB. `base=prisma`, `drizzle`, `sequelize`, `typeorm`, `mikro` o `mongoose` añaden además la conexión y los modelos de esa carpeta. En un ejercicio `funciona`, el campo `base`.
- `linux=si`: rutas como en Linux. `linux=barras`: solo cambia `\` por `/` en la salida (para `glob`).
- `corto=3`: en `falla`, solo las primeras líneas del error.
- `error=si`: en `real`, enseña también el error.
- Más archivos: después de una línea `--- nombre.mjs ---`. En la página también se pueden editar.
- `pide` admite formularios (`POST /entrar nombre=Ana&clave=1`) y también vale en `falla`.

Los programas pueden importar los paquetes de `src/util/paquetes.mjs`. Para añadir otro: `npm install`, una línea en esa lista y `npm run motor`.

Las direcciones están en `process.env.DATABASE_URL`, `MONGODB_URI` y `REDIS_URL`. Las líneas de la salida que empiezan por `SQL:` o `Mongo:` se colorean y se parten.

Consejos para que la salida sea siempre igual:

- En SQL, siempre `ORDER BY`. No enseñes `now()`, tiempos ni costes: `EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF, BUFFERS OFF)`.
- En `vias`, las alturas son porcentajes: con tres filas, 15, 50 y 85.

- GraphQL Yoga, con `logging: false`.
- Los programas que abren un puerto terminan solos: `process.exit()` o cerrando el servidor.
- Con gRPC, `real`; y en el servidor de un flujo doble, `data` y `end`, no `for await`.
- `bytes` solo muestra un texto (`texto`), y `tanque`, solo `hwm`, `entra`, `sale` y `respeta`. Para lo demás, `vias`.

El simulador no imita Brotli, zstd, `SharedArrayBuffer`, `http2`, `https` ni los ejecutables únicos: usa `real`, `js` o `texto`. Tampoco `cluster` ni una terminal de verdad en `exec`. Sí imita el reloj de `node:test` (`mock.timers`), `t.plan`, `t.waitFor` y `net.BlockList`.

`barras` pinta cada una de un color; con `igual: si`, todas del mismo. YAML, CSS y Dockerfile van en `texto nombre`.

## Comprobar

```sh
npm run salidas            # ejecuta lo nuevo con Node 26 y guarda src/datos/salidas.json
npm run salidas -- 5-3     # y enseña lo que responde esa lección
npm run simulador -- 5     # con `astro dev` encendido: simulador contra Node, y páginas en teléfono y computadora
node herramientas/referencias.mjs 24   # a qué lección apunta cada «(23.8)»
node herramientas/base-viva.mjs "<orden>" src/datos/bases/notas.sql   # deja PostgreSQL encendido mientras corre una orden; con notas.json, MongoDB. No a la vez que `salidas`
npm run chuleta            # ejecuta los trozos de las chuletas, «Node ya lo trae» y Novedades, y revisa los de «¿Cuál uso?»
npm run fichas             # tras construir: los PDF de las secciones cuyo «En resumen» cambió
npm run apoyo              # tras construir: prueba en un navegador las páginas de apoyo
npm run build              # tipos y construcción
npm run enlaces            # después de construir: enlaces rotos, y títulos y descripciones repetidos
```

`salidas.json` se guarda en el repositorio: la construcción falla si a un programa le falta su salida.
