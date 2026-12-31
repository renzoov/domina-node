# Cómo escribir un proyecto

Un proyecto se descarga y se hace en la computadora de quien aprende. Cada paso se comprueba con `npm run paso N`.

## Dónde va cada cosa

| Archivo | Qué es |
|---|---|
| `src/datos/proyectos.ts` | La tarjeta: título, resumen, temas y dibujo. Con `slug` y guía, deja de estar «En camino» |
| `src/content/proyectos/<slug>.yaml` | La guía: qué se explica, qué se hace, lecciones para repasar, pistas e ideas |
| `proyectos/comun/` | El comprobador y sus ayudas. Va en todas las descargas |
| `proyectos/comun-web/`, `comun-postgres/`, `comun-mongo/`, `comun-redis/`, `comun-bases/` | Piezas que se añaden solas según las `dependencies` del proyecto (`src/util/descargables.ts`) |
| `proyectos/<slug>/base/` | Lo que se descarga |
| `proyectos/<slug>/base/pruebas/pasoN.mjs` | `export default [['qué se comprueba', fn], …]`. El nombre se ve en la web |
| `proyectos/<slug>/soluciones/pasoN/` | Solo los archivos que cambian en ese paso, enteros |

## Reglas

- Cada paso falla antes de su solución y se supera después, y los pasos anteriores siguen pasando. Si un paso cambia la versión o un texto, los anteriores no pueden exigir el valor exacto.
- Las comprobaciones miran lo que hace el programa, no cómo está escrito. El mensaje de error dice qué falta.
- Puertos libres (`0`) y carpetas temporales (`enCarpeta`): nunca tocan nada de quien aprende.
- Valen con Node 24 y con el más nuevo.

## El código, trozo a trozo

- Cada paso enseña lo que aparece **por primera vez** y deja lo demás como reto (`reto: true`), con todo lo necesario para escribirlo. No se repite lo que explicó un proyecto anterior.
- Los primeros de cada línea explican casi todo; los últimos, solo lo difícil.
- Líneas de menos de unos 95 caracteres: en la guía no caben más.

## «Ahora tú solo»

Cada proyecto termina con un encargo: una mejora que se pide como la pediría un cliente.

- En la guía, `reto`: `titulo`, `cuenta` (por qué hace falta) y `pide` (qué se quiere). Sin código, pistas ni solución.
- `pide` fija todo lo que miran las comprobaciones: rutas, códigos, nombres, textos exactos. Si algo se comprueba y no está escrito ahí, sobra o falta una línea.
- `base/pruebas/reto.mjs` tiene la forma de un paso. Se lanza con `npm run paso reto`; `npm run paso` no lo incluye. Tiene que poder cargarse sin resolver.
- `soluciones/reto/` es la nuestra. No se enseña en la web: sirve para saber que se puede hacer.
- `npm run proyectos` comprueba que falla con los pasos hechos, que pasa con nuestra solución y que los pasos siguen bien. Por eso un paso no puede exigir que no haya nada más, como una lista exacta de rutas.
- Lo que pide el reto no se repite en `ideas`.

## Proyectos que son una API

- Llevan una página ya hecha en `public/` (`index.html`, `estilo.css`, `pagina.js`), con su propio diseño. No la escribe quien aprende: habla con su API y se va llenando.
- Tiene que abrirse desde el primer día. Lo que falta responde 501, y la página enseña ese mensaje.
- Lo que solo necesita la página (listas, mandos) va en `src/servidor.js`, ya hecho, y no en la API que se escribe.
- Los datos de ejemplo de `src/servidor.js` aparecen cuando ya está escrito lo que necesitan, no solo la primera vez.

## Proyectos con plantillas

- Las plantillas se descargan **vacías**, con un comentario que dice en qué paso se escriben. También las que se reutilizan (`partes/`). El CSS se da hecho.
- El primer paso enseña a escribir una página entera, a separar lo que se repite y a incluirlo.
- En la guía, `servidor` explica primero lo nuevo de Express. Lo que se parece a algo ya visto lleva `reto: true`, sin código, y su texto dice todo lo que hace falta para escribirlo.
- Después, `plantillas` la construye trozo a trozo y `clases` explica las del CSS. Cada línea tiene que estar en la solución de ese paso, o la web no se construye. Lo provisional lleva `boceto: true`.
- Modelo: `blog-con-administracion`.

## Bases de datos

- La base va dentro del proyecto: `embedded-postgres` y `mongodb-memory-server-core`. Nada que instalar aparte, y en puertos al azar: nunca 5432 ni 27017.
- `conBase(usa, prepara?)` da una base vacía a cada comprobación. Con `prepara(url)` la deja lista una vez y las demás son copias: úsalo si crear las tablas es lento.
- `consultas(f)` cuenta las consultas de `pg`. En Mongoose se cuentan con `conexion.set('debug', …)`.
- `npm start` guarda los datos en `datos/`. El arranque es `pruebas/arranca.mjs`.
- `src/app.js` se da hecho y responde 501 con lo que falta. Quien aprende escribe modelos, migraciones y funciones, que reciben la base como primer dato.

### Archivos generados

- `plataforma-de-cursos`: el contrato y las migraciones los escribe Prisma. `laboratorio-de-orm`: `src/prisma/contract.json` y `.d.ts`.
- `inventario-de-una-tienda`: `migraciones/` las escribe `drizzle-kit`, que no está en este repositorio.
- Si cambias un modelo, vuelve a generarlos con su herramienta para la base, para cada paso y para el reto. La web no los enseña en las soluciones.

## En TypeScript

Siete proyectos tienen una segunda descarga, con los pasos resueltos en TypeScript: `enrutador-http`, `api-de-reservas`, `chat-en-tiempo-real`, `foro-de-preguntas`, `inventario-de-una-tienda`, `biblioteca-con-prestamos` y `reportes-de-ventas`.

- El código está en `proyectos/<slug>/typescript/src`, un `.ts` por cada `.js`. Lo demás (comprobaciones, páginas, `package.json`) lo pone `descargable()`, cambiando los nombres. El `tsconfig.json` es el de `proyectos/comun-typescript`.
- **Si cambias la solución en JavaScript, cambia también la de TypeScript.** Las comprobaciones son las mismas para las dos.
- No lleva hecho «Ahora tú solo»: su solución no se enseña. `npm run proyectos` avisa si estuviera hecho.
- Node solo quita los tipos: nada de `enum`, `namespace` con código, decoradores ni `constructor(private x)`. Lo vigila `erasableSyntaxOnly`.
- La sección de la página sale de `ts`, en el YAML de la guía. Lo que enseña `cambios` tiene que estar en la descarga, y el mensaje de `rompe` lo saca `npm run proyectos` de TypeScript: tiene que ser un solo aviso.
- Se prueban en `.proyectos/`, fuera de `node_modules`: ahí dentro Node no quita los tipos.
- `typescript7` es el TypeScript que instala el alumno. La web usa el 6, porque lo pide `astro check`.

## Comprobar

```
npm run proyectos -- <slug> [otro…]                      # con Node 26, y guarda el resultado
CON="$(node -p process.execPath)" npm run proyectos     # con el Node del sistema; después, repite sin CON
npm run build && npm run enlaces && npm run apoyo
```

Nunca dos `npm run proyectos` a la vez: escriben el mismo archivo. Los 25 tardan más de 10 minutos; los que usan una base de datos son los más lentos.

La web no se construye si un proyecto cambió y no se volvió a probar.

Si el proyecto tiene páginas y cambian, `npm run capturas -- <slug>` repite sus fotos para la guía («Así queda»). Usa el puerto 3000. Con `--movil` no guarda nada en la web: avisa si algo se sale en un teléfono.

## Trampas conocidas

- En Windows, Node 24 falla si se llama a `process.exit()` justo después de usar `fetch`. El comprobador deja que el programa termine solo.
- Un *worker* hereda las opciones de Node: con `node --input-type=module -e` no arranca. Usa un archivo.
- Abrir un stream antes de saber si el archivo existe deja un error suelto.
- `fetch` rechaza algunos puertos, como el 6000 o el 6666. Las pruebas usan `abre()`, que elige entre 30000 y 49999.
- En Windows, matar PostgreSQL deja procesos sueltos: se cierra con `pg_ctl stop`.
- Los números de proceso se repiten: no sirven para dar nombre a una base. Usa letras al azar.
- Sequelize escribe dentro del objeto que describe una columna: no compartas el mismo entre dos campos.
- Dentro de `node_modules` Node no quita los tipos: los pasos van en JavaScript. TypeORM, con `EntitySchema`; MikroORM, con `defineEntity`.
- Un `Proxy` que se devuelve desde una función `async` recibe una pregunta por `then`: contesta `undefined`.
- En Linux, un servidor TCP que contesta en trozos cortos tarda 40 ms más por respuesta si no lleva `noDelay: true`. En Windows no se nota.
- Con una restricción de exclusión, dos `INSERT` que se cruzan se esperan y PostgreSQL corta uno (`40P01`). Se evita bloqueando antes la fila de la que dependen, con `FOR NO KEY UPDATE`.
