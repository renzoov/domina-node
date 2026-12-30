# domina-node: temario

Sale de `ideas/domina-node.md` (2026-12-29). Cada sección cierra con un Reto.

**4 líneas, 40 secciones y 361 lecciones.** Cada sección cierra con un Reto.

**Añadido el 2026-12-29 (propuesta de Claude, a pedido del usuario):** 16 lecciones para cubrir huecos; antes eran 345. No cambia el número de ninguna sección.

| Lección | Tema | Por qué |
|---|---|---|
| 1.4 | Leer un error: el mensaje y la pila de llamadas | Es lo primero que frena a quien empieza |
| 4.2 | Temporizadores: `setTimeout` y `timers/promises` | Solo aparecían dentro del event loop |
| 7.7 | Código nativo y WebAssembly desde Node | Explica los paquetes que se compilan al instalar |
| 8.2 | DNS: del nombre a la dirección | Paso previo a toda conexión |
| 8.10 | Reutilizar conexiones y poner tiempos límite | Causa habitual de fallos en producción |
| 9.6 | `node:util`: inspeccionar, dar color y convertir callbacks | Reemplaza varios paquetes |
| 12.7 | Repetir sin duplicar: idempotencia | Necesario para pagos, reintentos y *webhooks* |
| 17.5 | Verificar el correo y recuperar la contraseña | Todo registro real lo necesita |
| 17.10 | Segundo factor: códigos de un solo uso | Faltaba entre la contraseña y las *passkeys* |
| 18.2 | Guardar archivos fuera del servidor: S3 y compatibles | El disco del servidor no sirve con varias copias |
| 23.8 | Dos personas cambian lo mismo: bloqueos y versiones | Las transacciones solas no lo explican |
| 23.13 | Buscar texto | Un buscador con `LIKE` se queda corto |
| 36.3 | Permisos rotos: ver los datos de otra persona | Uno de los fallos más comunes en las API |
| 36.5 | Rutas de archivo manipuladas y SSRF | Afecta a servir archivos, *webhooks* y `fetch` |
| 38.8 | Cambiar la base de datos sin caídas | Las migraciones se enseñaban, pero no su despliegue |
| 38.9 | Copias de seguridad, y cómo restaurarlas | No aparecía en ninguna sección |

### Línea 1 · Node.js a fondo

**0. De 2009 a hoy** (7 lecciones)
1. 2009: el problema de las miles de conexiones
2. Ryan Dahl y la primera demostración
3. npm: compartir código lo cambia todo
4. io.js: la separación y el reencuentro
5. La OpenJS Foundation: quién decide hoy
6. Deno y Bun: los que vinieron después
7. Alpha, Current y LTS: cómo leer las versiones

*Gráfico:* Línea de tiempo con los hitos de Node.

**1. Primeros pasos** (8 lecciones)
1. Qué es Node y qué no es
2. Instalar y cambiar de versión
3. La consola y tu primer script
4. Leer un error: el mensaje y la pila de llamadas
5. `process`: argumentos, entorno y salida
6. Variables con `--env-file` y recarga con `--watch`
7. Lo que comparte con el navegador y lo que no
8. TypeScript directo en Node

*Gráfico:* Del archivo al proceso que corre.

**2. Node por dentro** (7 lecciones)
1. V8, libuv y las piezas de Node
2. Un hilo y muchas esperas a la vez
3. El event loop, fase por fase
4. `nextTick`, microtareas y `setImmediate`
5. El grupo de hilos oculto
6. Bloquear el event loop: qué pasa
7. Cuándo elegir Node y cuándo no

*Gráfico:* El event loop girando, fase por fase.

**3. Módulos y paquetes** (9 lecciones)
1. ESM y CommonJS
2. Usar uno desde el otro: `require(esm)`
3. Cómo encuentra Node un módulo
4. `package.json` a fondo
5. Versiones semánticas y el *lockfile*
6. Scripts: `npm run` y `node --run`
7. npm, pnpm y Yarn
8. *Workspaces*
9. Crear y publicar un paquete

*Gráfico:* El árbol de dependencias que se arma solo.

**4. Asincronía y eventos** (8 lecciones)
1. Del callback a `async`/`await` en Node
2. Temporizadores: `setTimeout` y `timers/promises`
3. `EventEmitter`
4. Esperar eventos con promesas
5. Cancelar con `AbortController`
6. Limitar cuántas tareas corren a la vez
7. `AsyncLocalStorage`: recordar de quién es la petición
8. Errores que nadie atrapó

*Gráfico:* Quien emite y quienes escuchan.

**5. Archivos** (7 lecciones)
1. Leer y escribir con `fs/promises`
2. Rutas con `path` y `URL`
3. Carpetas y búsqueda con patrones
4. Permisos y datos de un archivo
5. Vigilar cambios
6. Escribir sin dañar el archivo
7. Errores comunes: `ENOENT` y compañía

*Gráfico:* Un archivo que se abre, se lee y se cierra.

**6. Buffers y streams** (10 lecciones)
1. Bytes y `Buffer`
2. Codificaciones: texto, base64 y hexadecimal
3. Por qué no cargar todo en memoria
4. Streams de lectura
5. Streams de escritura
6. Contrapresión: cuando uno va más rápido
7. Transformar sobre la marcha
8. `pipeline`: unir sin fugas
9. Recorrerlos con `for await`
10. Web Streams

*Gráfico:* Agua que pasa por tuberías, con un tanque que se llena.

**7. Procesos e hilos** (8 lecciones)
1. Ejecutar otros programas: `spawn` y `exec`
2. Comunicarse con un proceso hijo
3. Señales y códigos de salida
4. *Worker threads*
5. Compartir memoria entre hilos
6. Un grupo de *workers*
7. Código nativo y WebAssembly desde Node
8. ¿Proceso, *worker* o servicio aparte?

*Gráfico:* El trabajo pesado sale del hilo principal.

**8. Red y HTTP** (11 lecciones)
1. TCP: dos programas que conversan
2. DNS: del nombre a la dirección
3. HTTP por dentro: escribirlo a mano
4. `node:http`: tu primer servidor
5. Leer la URL y el método
6. Leer el cuerpo
7. Responder: estado, cabeceras y JSON
8. Servir archivos
9. Pedir datos con `fetch`
10. Reutilizar conexiones y poner tiempos límite
11. HTTPS y HTTP/2

*Gráfico:* Una petición abierta en dos: cabeceras y cuerpo.

**9. Lo que Node ya trae** (7 lecciones)
1. SQLite incluido: `node:sqlite`
2. Cifrar y resumir con `crypto`
3. Comprimir
4. Programas de consola con `parseArgs`
5. Preguntar en la terminal
6. `node:util`: inspeccionar, dar color y convertir callbacks
7. Un solo ejecutable

*Gráfico:* Una caja de herramientas sin instalar nada.

**10. Una API solo con Node** (10 lecciones)
1. Qué vamos a construir: una API de notas
2. Un enrutador a mano
3. Listar y buscar
4. Crear: leer y validar el cuerpo
5. Actualizar y borrar
6. Errores con una sola forma
7. Guardar en SQLite
8. Probarla con `node:test`
9. Una página HTML con una plantilla hecha a mano
10. Lo que duele: por qué nacieron los frameworks

*Gráfico:* La API crece pieza por pieza.


### Línea 2 · Express y sus alternativas

**11. Express desde cero** (7 lecciones)
1. De dónde sale Express
2. Tu primera aplicación
3. `req` y `res`: lo de Node y lo añadido
4. Responder: JSON, HTML, archivos y redirecciones
5. Archivos estáticos
6. Configurar la aplicación
7. Express 5: qué cambió y cómo pasar desde el 4

*Gráfico:* Lo que Express agrega encima de `node:http`.

**12. Rutas** (8 lecciones)
1. Métodos y rutas
2. Parámetros
3. La consulta: `req.query`
4. Comodines y partes opcionales en Express 5
5. Dividir con `Router`
6. Diseñar buenas rutas para una API
7. Repetir sin duplicar: idempotencia
8. Versionar una API

*Gráfico:* Una dirección que encaja en su ruta.

**13. Middleware** (7 lecciones)
1. La idea: una fila de funciones
2. `next()` y el orden
3. Escribir el tuyo
4. Leer JSON y formularios
5. Middleware por ruta y por router
6. Los más usados: `cors`, `helmet` y `compression`
7. Construye un mini Express

*Gráfico:* La petición cruza capas, y cualquiera puede detenerla.

**14. Errores y validación** (6 lecciones)
1. El manejador de errores
2. Errores en funciones `async`
3. Crear errores propios
4. Página 404
5. Validar con un esquema
6. Mensajes de error útiles y seguros

*Gráfico:* El error salta las capas hasta quien lo atiende.

**15. Motores de plantillas** (12 lecciones)
1. Qué es un motor y cuándo usarlo
2. Cómo lo conecta Express: `views` y `res.render`
3. EJS: HTML con JavaScript
4. EJS: partes reutilizables y *layouts*
5. Pug: HTML sin etiquetas de cierre
6. Pug: herencia, bloques y *mixins*
7. Handlebars: plantillas con poca lógica
8. `hbs` y `express-handlebars`: partes, *layouts* y *helpers*
9. Escapar datos y evitar XSS
10. Formularios, errores y mensajes
11. La misma página en los tres, lado a lado
12. ¿Cuál elijo? ¿O React y compañía?

*Gráfico:* Datos y plantilla que se funden en HTML.

**16. La misma API, ahora en Express** (7 lecciones)
1. Del enrutador a mano a `Router`
2. El cuerpo y la validación
3. Los errores, en un solo lugar
4. Separar rutas, lógica y datos
5. Páginas con un motor de plantillas
6. Documentarla con OpenAPI
7. Antes y después: qué ganaste y qué no

*Gráfico:* Node y Express lado a lado, línea con línea.

**17. Sesiones y autenticación** (11 lecciones)
1. Cookies
2. Sesiones
3. Guardar contraseñas
4. Registro e inicio de sesión
5. Verificar el correo y recuperar la contraseña
6. JWT: cuándo sí y cuándo no
7. Renovar y cerrar sesión
8. Entrar con Google o GitHub
9. Roles y permisos
10. Segundo factor: códigos de un solo uso
11. *Passkeys*

*Gráfico:* La llave que se entrega al entrar y se revisa en cada visita.

**18. Más allá de pedir y responder** (6 lecciones)
1. Subir archivos
2. Guardar archivos fuera del servidor: S3 y compatibles
3. Enviar correos
4. Tareas en segundo plano: colas
5. Tareas programadas
6. Recibir avisos de otros: *webhooks*

*Gráfico:* Tareas que siguen solas después de responder.

**19. Fastify y Hono** (8 lecciones)
1. Por qué hay vida después de Express
2. Fastify: esquemas que validan y aceleran
3. Fastify: *plugins* y encapsulación
4. La API de notas en Fastify
5. Hono: estándares web y cualquier entorno
6. Hono: un cliente que conoce tu API
7. La API de notas en Hono
8. ¿Cuál elijo? Y cuándo mirar NestJS

*Gráfico:* La misma API, en cuatro versiones.

**20. GraphQL con Node y con Express** (14 lecciones)
1. GraphQL: qué es y cuándo conviene
2. Tu primer esquema, solo con el paquete `graphql`
3. Solo con Node: `node:http` y GraphQL Yoga
4. Con Express: Apollo Server
5. Yoga o Apollo: cuál elegir
6. La API de notas en GraphQL: consultas y variables
7. Crear y editar: mutaciones y errores
8. Relaciones y paginación
9. El problema N+1 y DataLoader
10. Quién pide: contexto, sesión y permisos
11. Avisar de los cambios: suscripciones
12. Frenar consultas demasiado costosas
13. Consumir una API GraphQL desde Node, con tipos generados
14. Probarla, y comparar con la versión REST

*Gráfico:* Una consulta en árbol que recoge justo los campos pedidos.

**21. Tiempo real: SSE, WebSockets y Socket.IO** (12 lecciones)
1. Cuatro caminos: preguntar cada rato, espera larga, SSE y WebSockets
2. Eventos del servidor (SSE), solo con Node
3. Cómo nace un WebSocket: el saludo por HTTP
4. Solo con Node: un servidor con `ws`
5. Detectar conexiones muertas y reconectar
6. Compartir el puerto con Express
7. Socket.IO: eventos y confirmaciones
8. Socket.IO: salas y espacios
9. Quién se conecta: sesión y permisos
10. Varias copias del servidor, con Redis
11. Límites y seguridad
12. Probarlo, y elegir: ¿SSE, `ws` o Socket.IO?

*Gráfico:* Mensajes que van y vienen por una conexión abierta.

**22. gRPC con Node y con Express** (12 lecciones)
1. Qué es gRPC y cuándo conviene
2. El contrato: un archivo `.proto`
3. Protocol Buffers: por qué los mensajes pesan menos
4. Solo con Node: tu primer servidor con `@grpc/grpc-js`
5. Un cliente en Node
6. Cuatro formas de llamar: una respuesta, o flujos de ida, vuelta y ambos
7. Errores, tiempos límite y cancelación
8. Metadatos, interceptores y conexión segura
9. Con Express: una API REST por fuera y gRPC por dentro
10. Tipos de TypeScript a partir del contrato
11. Llamarlo desde el navegador: Connect y gRPC-Web
12. Cambiar el contrato sin romper a nadie, y probarlo

*Gráfico:* El mismo contrato genera los dos extremos de la llamada.


### Línea 3 · Datos y ORM

**23. Bases de datos: PostgreSQL y MongoDB** (14 lecciones)
1. Tablas o documentos: dos maneras de guardar
2. Tener PostgreSQL y MongoDB en tu máquina con Docker
3. Conectarse: una conexión o un grupo
4. PostgreSQL: crear, leer, actualizar y borrar
5. Consultas seguras: parámetros, nunca texto pegado
6. PostgreSQL: relaciones y `JOIN`
7. Transacciones: todo o nada
8. Dos personas cambian lo mismo: bloqueos y versiones
9. MongoDB: crear, leer, actualizar y borrar
10. MongoDB: ¿anidar o referenciar?
11. Índices: por qué una consulta es lenta
12. Paginar y filtrar
13. Buscar texto
14. Caché con Redis

*Gráfico:* El mismo pedido guardado en tablas y en un documento, lado a lado.

**24. ORM: la idea antes de la herramienta** (6 lecciones)
1. Qué es un ORM: qué te da y qué te quita
2. Cuatro caminos: SQL a mano, constructor de consultas, ORM y ODM
3. Active Record y Data Mapper: dos formas de pensar
4. Ver y entender el SQL que genera
5. El problema N+1: cien consultas sin darte cuenta
6. Migraciones sin perder datos

*Gráfico:* Un objeto que se convierte en SQL, y las filas que vuelven como objetos.

**25. Knex y Kysely** (8 lecciones)
1. Para qué sirve un constructor de consultas
2. Knex: conectarse y configurar
3. Knex: leer, crear, actualizar y borrar
4. Knex: uniones y agrupaciones
5. Knex: migraciones y datos de prueba
6. Kysely: consultas que conocen tus tablas
7. Kysely: uniones y subconsultas con tipos
8. Transacciones en los dos

*Gráfico:* La consulta se arma por piezas, y el SQL aparece al lado.

**26. Prisma** (12 lecciones)
1. Cómo funciona: esquema, cliente y motor
2. Instalar y conectar (y qué versión fijar)
3. Definir modelos
4. Crear, leer, actualizar y borrar
5. Filtrar, ordenar y paginar
6. Relaciones: uno a uno, uno a muchos y muchos a muchos
7. Traer solo lo que necesitas: `select` e `include`
8. Migraciones
9. Transacciones
10. SQL a mano cuando hace falta
11. Prisma Studio y datos de prueba
12. Probar e integrar con Express

*Gráfico:* El esquema genera el cliente, y el cliente autocompleta.

**27. Drizzle** (11 lecciones)
1. Cómo funciona: si sabes SQL, sabes Drizzle
2. Instalar y conectar
3. Definir tablas en TypeScript
4. Crear, leer, actualizar y borrar
5. Filtros, orden y paginación
6. Uniones y agregaciones
7. Relaciones y consultas anidadas
8. Migraciones con `drizzle-kit`
9. Transacciones
10. Consultas preparadas y SQL a mano
11. Probar e integrar con Express

*Gráfico:* La consulta en TypeScript y su SQL, casi iguales.

**28. Sequelize** (11 lecciones)
1. Cómo funciona: un modelo por tabla
2. Instalar y conectar
3. Definir modelos y tipos de datos
4. Crear, leer, actualizar y borrar
5. Operadores, orden y paginación
6. Asociaciones: uno a muchos y muchos a muchos
7. Traer relaciones con `include`
8. Validaciones y *hooks*
9. Migraciones con su CLI
10. Transacciones
11. Probar, integrar con Express y mirar la versión 7

*Gráfico:* El modelo y su tabla, conectados campo por campo.

**29. TypeORM** (12 lecciones)
1. Cómo funciona: entidades y decoradores
2. Preparar TypeScript y conectar con `DataSource`
3. Definir entidades
4. Repositorios: crear, leer, actualizar y borrar
5. Filtrar, ordenar y paginar
6. Relaciones
7. Cargar relaciones sin caer en N+1
8. QueryBuilder
9. Migraciones automáticas y a mano
10. Transacciones
11. *Subscribers* y eventos
12. Probar, integrar con Express y lo que cambió en la 1.0

*Gráfico:* Una clase con decoradores que se vuelve tabla.

**30. MikroORM** (10 lecciones)
1. Cómo funciona: la unidad de trabajo
2. Instalar y conectar
3. Definir entidades
4. El `EntityManager`: crear, leer, actualizar y borrar
5. `flush`: guardar todo junto
6. El mapa de identidad y un contexto por petición
7. Relaciones y colecciones
8. Filtrar, paginar y QueryBuilder
9. Migraciones y datos de prueba
10. Transacciones, pruebas e integración con Express

*Gráfico:* Los cambios se acumulan y se guardan de una sola vez.

**31. Mongoose** (12 lecciones)
1. Cómo funciona: esquema, modelo y documento
2. Instalar y conectar
3. Definir esquemas y tipos
4. Validar datos
5. Crear, leer, actualizar y borrar
6. Filtrar, ordenar y paginar
7. Subdocumentos: datos anidados
8. Referencias y `populate`
9. *Hooks*, métodos y campos virtuales
10. Índices y `lean`
11. Agregaciones
12. Transacciones, pruebas e integración con Express

*Gráfico:* Un documento que pasa por su esquema antes de guardarse.

**32. Elegir con criterio** (5 lecciones)
1. La misma API en todos, lado a lado
2. Comparar velocidad y número de consultas
3. Cambiar de ORM sin tocar las rutas
4. Señales de que el ORM te estorba
5. ¿Cuál elijo? La tabla para decidir

*Gráfico:* La misma consulta en todos, con su SQL y su tiempo.


### Línea 4 · Node en producción

**33. Organizar el proyecto** (5 lecciones)
1. Por capas o por funcionalidad
2. Configuración y secretos
3. Estilo y revisión automática
4. TypeScript en un proyecto real
5. Dependencias: elegir, actualizar y quitar

*Gráfico:* Carpetas que se ordenan según crece la aplicación.

**34. Pruebas** (9 lecciones)
1. `node:test` y `assert`
2. Dobles de prueba
3. Probar el tiempo y lo asíncrono
4. Probar una API completa
5. Probar con una base de datos real
6. Probar lo que llama a otros servicios
7. Probar plantillas y páginas
8. Cobertura
9. Vitest y Jest: cuándo

*Gráfico:* La prueba llama a la API sin abrir un puerto.

**35. Depurar y observar** (7 lecciones)
1. Depurar con el inspector y el editor
2. Registros con estructura: Pino
3. Seguir una petición por su identificador
4. Métricas
5. Trazas con OpenTelemetry
6. Errores en producción
7. Comprobar la salud del servicio

*Gráfico:* El rastro de una petición, de punta a punta.

**36. Seguridad** (11 lecciones)
1. Pensar como atacante
2. Inyección SQL y NoSQL
3. Permisos rotos: ver los datos de otra persona
4. XSS y CSRF
5. Rutas de archivo manipuladas y SSRF
6. CORS bien entendido
7. Cabeceras con `helmet`
8. Limitar peticiones
9. Contaminación de prototipos y expresiones lentas
10. Paquetes maliciosos en npm
11. El modelo de permisos de Node

*Gráfico:* Cada ataque choca contra su defensa.

**37. Rendimiento y escala** (7 lecciones)
1. Medir con carga
2. Encontrar lo lento: gráficos de llama
3. Fugas de memoria
4. Caché HTTP y compresión
5. Usar todos los núcleos: `cluster`
6. Varias copias y un balanceador
7. Reintentos, límites y cortacircuitos

*Gráfico:* De un proceso a varios, con el tráfico repartido.

**38. Desplegar** (9 lecciones)
1. Preparar la aplicación
2. Apagar sin cortar a nadie
3. Docker para Node
4. Dónde desplegar: servidor, contenedor o sin servidor
5. Proxy inverso y HTTPS
6. Integración y entrega continua
7. Publicar sin caídas
8. Cambiar la base de datos sin caídas
9. Copias de seguridad, y cómo restaurarlas

*Gráfico:* Del repositorio al servidor, paso a paso.

**39. Reportes en PDF y Excel** (10 lecciones)
1. Qué lleva un buen reporte
2. Los datos: agrupar, sumar y comparar con SQL
3. PDF desde código: pdfmake o PDFKit
4. PDF desde tus plantillas, con un navegador sin ventana
5. Tablas largas: encabezados, saltos y número de página
6. Elegir el gráfico: barras, líneas o circular
7. Dibujar gráficos en el servidor y ponerlos en el PDF
8. Excel con formato, fórmulas y gráficos
9. Reportes pesados: en cola, programados y por correo
10. Quién puede verlos, y cómo probar un PDF

*Gráfico:* Miles de filas se convierten en un reporte con gráficos.

Sección pedida por el usuario el 2026-12-21; va al final para no renumerar. **Por decidir al construir:** la librería de Excel. ExcelJS es muy conocida, pero no publica versión desde 2023, y hay que comprobar si permite crear gráficos.

