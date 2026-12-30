---
minutos: 15
intro: 'Hoy revisas código ajeno. Cuatro preguntas y un reto: una API pequeña con seis agujeros que alguien ya está explotando.'
resumen: 'Repaso de seguridad en Node.js: inyección, permisos, XSS, CSRF, rutas, SSRF, límites y paquetes, con un reto: cerrar los seis agujeros de una API.'
ejercicios:
  - id: capa
    tipo: elige
    enunciado: '¿Qué defensa impide que un XSS **se ejecute** aunque se te olvide escapar un campo?'
    opciones: ['La cookie `HttpOnly`', 'Una política de contenido con *nonce*', 'CORS']
    correcta: 1
    bien: 'Es la segunda barrera. La primera sigue siendo escapar.'
    mal: '¿Cuál decide qué scripts corren?'
  - id: incidente
    tipo: orden
    rotulo: 'Ponlo en orden'
    enunciado: 'Descubres que subiste una clave de la nube a un repositorio público, hace una hora.'
    pasos: ['Anular la clave y crear otra', 'Mirar en los registros de la nube qué se hizo con ella', 'Quitarla del código y pasarla a una variable de entorno', 'Activar un aviso que busque claves antes de cada commit']
    bien: 'Lo primero es que deje de funcionar. Borrar el commit no sirve: ya la copiaron.'
    mal: 'Hay programas que encuentran claves en GitHub en menos de un minuto.'
  - id: respuesta
    tipo: elige
    enunciado: 'En «recuperar contraseña», el correo no existe. ¿Qué respondes?'
    opciones: ['404: no hay ninguna cuenta con ese correo', '«Si hay una cuenta, te hemos enviado un mensaje»', '400']
    correcta: 1
    bien: 'Siempre lo mismo, y tardando lo mismo. Si no, sirve para averiguar quién tiene cuenta.'
    mal: '¿Qué aprende un atacante con cada respuesta?'
  - id: prioridad
    tipo: elige
    enunciado: 'Tienes una tarde para mejorar la seguridad de una aplicación que ya funciona. ¿Por dónde empiezas?'
    opciones: ['Por sacar una «A+» en cabeceras', 'Por revisar cada ruta: ¿pide sesión y comprueba el dueño?', 'Por cambiar todas las contraseñas']
    correcta: 1
    bien: 'Es el fallo más común, el más grave y el que ninguna herramienta encuentra por ti.'
    mal: '¿Cuál es el primero de la lista de OWASP?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** Esta API tiene **seis** agujeros. Ciérralos sin cambiar lo que funciona: (1) `GET /notas/:id` da notas ajenas; (2) `PATCH` deja cambiar `de`; (3) `orden` es inyectable: solo `id` y `texto`, y `id` por defecto; (4) `/archivo` sale de `/publico`: 404; (5) un `POST` de otra web (`Sec-Fetch-Site: cross-site`) debe dar 403; (6) los errores enseñan detalles: 500 con `{ error: ''Algo salió mal'' }`.'
    base: notas
    inicio: |
      import express from 'express';
      import path from 'node:path';

      export function crearApp(db, archivos) {
        const app = express();
        app.use(express.json());
        app.use((req, res, next) => { req.yo = Number(req.get('X-Soy')); next(); });

        app.get('/notas', async (req, res) => {
          const r = await db.query(`SELECT texto FROM notas WHERE persona_id = $1 ORDER BY ${req.query.orden ?? 'id'}`, [req.yo]);
          res.json(r.rows.map((n) => n.texto));
        });
        app.get('/notas/:id', async (req, res) => {
          const r = await db.query('SELECT texto FROM notas WHERE id = $1', [req.params.id]);
          r.rows[0] ? res.json(r.rows[0]) : res.sendStatus(404);
        });
        app.patch('/notas/:id', async (req, res) => {
          const { texto, de = req.yo } = req.body;
          const r = await db.query('UPDATE notas SET texto = $1, persona_id = $2 WHERE id = $3 AND persona_id = $4 RETURNING persona_id AS de', [texto, de, req.params.id, req.yo]);
          r.rows[0] ? res.json(r.rows[0]) : res.sendStatus(404);
        });
        app.post('/salir', (req, res) => res.sendStatus(204));
        app.get('/archivo', (req, res) => {
          const contenido = archivos.get(path.posix.join('/publico', req.query.nombre));
          contenido ? res.send(contenido) : res.sendStatus(404);
        });
        app.use((err, req, res, next) => res.status(500).json({ error: err.message }));
        return app;
      }
    solucion: |
      import express from 'express';
      import path from 'node:path';

      const ORDEN = new Map([['id', 'id'], ['texto', 'texto']]);

      export function crearApp(db, archivos) {
        const app = express();
        app.use(express.json());
        app.use((req, res, next) => {
          const sitio = req.get('Sec-Fetch-Site');
          if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && sitio && sitio !== 'same-origin') return res.sendStatus(403);
          next();
        });
        app.use((req, res, next) => { req.yo = Number(req.get('X-Soy')); next(); });

        app.get('/notas', async (req, res) => {
          const orden = ORDEN.get(req.query.orden) ?? 'id';
          const r = await db.query(`SELECT texto FROM notas WHERE persona_id = $1 ORDER BY ${orden}`, [req.yo]);
          res.json(r.rows.map((n) => n.texto));
        });
        app.get('/notas/:id', async (req, res) => {
          const r = await db.query('SELECT texto FROM notas WHERE id = $1 AND persona_id = $2', [req.params.id, req.yo]);
          r.rows[0] ? res.json(r.rows[0]) : res.sendStatus(404);
        });
        app.patch('/notas/:id', async (req, res) => {
          const { texto } = req.body;
          const r = await db.query('UPDATE notas SET texto = $1 WHERE id = $2 AND persona_id = $3 RETURNING persona_id AS de', [texto, req.params.id, req.yo]);
          r.rows[0] ? res.json(r.rows[0]) : res.sendStatus(404);
        });
        app.post('/salir', (req, res) => res.sendStatus(204));
        app.get('/archivo', (req, res) => {
          const ruta = path.posix.join('/publico', String(req.query.nombre));
          const contenido = ruta.startsWith('/publico/') && archivos.get(ruta);
          contenido ? res.send(contenido) : res.sendStatus(404);
        });
        app.use((err, req, res, next) => res.status(500).json({ error: 'Algo salió mal' }));
        return app;
      }
    prueba: |
      import pg from 'pg';
      const db = new pg.Client(process.env.DATABASE_URL); await db.connect();
      const app = crearApp(db, new Map([['/publico/a.txt', 'hola'], ['/.env', 'CLAVE=1']]));
      const s = app.listen(0, async () => {
        const pide = async (que, yo, metodo, ruta, cuerpo, h = {}) => { const r = await fetch(`http://localhost:${s.address().port}${ruta}`, { method: metodo, headers: { 'X-Soy': yo, 'Content-Type': 'application/json', ...h }, body: cuerpo && JSON.stringify(cuerpo) }); console.log(que, r.status, await r.text()); };
        await pide('mía', 1, 'GET', '/notas/1'); await pide('1 ajena', 2, 'GET', '/notas/1');
        await pide('2 dueño', 1, 'PATCH', '/notas/1', { texto: 'Comprar té', de: 2 });
        await pide('orden', 1, 'GET', '/notas?orden=texto'); await pide('3 inyección', 1, 'GET', '/notas?orden=' + encodeURIComponent('(SELECT 1/0)'));
        await pide('archivo', 1, 'GET', '/archivo?nombre=a.txt'); await pide('4 fuera', 1, 'GET', '/archivo?nombre=../.env');
        await pide('salir', 1, 'POST', '/salir', undefined, { 'Sec-Fetch-Site': 'same-origin' }); await pide('5 otra web', 1, 'POST', '/salir', undefined, { 'Sec-Fetch-Site': 'cross-site' });
        await pide('6 error', 1, 'GET', '/notas/abc'); await db.end(); s.close(); s.closeAllConnections();
      });
    salida: "mía 200 {\"texto\":\"Comprar pan\"}\n1 ajena 404 Not Found\n2 dueño 200 {\"de\":1}\norden 200 [\"Comprar té\",\"Leer un capítulo\",\"Llamar al banco\"]\n3 inyección 200 [\"Comprar té\",\"Llamar al banco\",\"Leer un capítulo\"]\narchivo 200 hola\n4 fuera 404 Not Found\nsalir 204 \n5 otra web 403 Forbidden\n6 error 500 {\"error\":\"Algo salió mal\"}"
    pistas: ['(1) y (2) se arreglan en el SQL: `AND persona_id = …`, y no escribir ese campo.', '(3) Un `Map` con los nombres permitidos: `ORDEN.get(req.query.orden) ?? ''id''`.', '(4) `path.posix.join` ya resuelve los `..`. Mira si el resultado sigue empezando por `/publico/`.', '(5) Un `app.use` antes de las rutas, como en 36.4. (6) El detalle va al registro, no a la respuesta.']
    bien: 'Seis agujeros, y ningún paquete nuevo. Casi toda la seguridad es así: pocas líneas en el sitio correcto.'
---
## Lo que ya sabes

- Todo valor lo decide alguien. Pregúntate **quién**.
- Las órdenes y los datos viajan por separado.
- Quién eres no es lo mismo que qué puedes.
- XSS es código ajeno en tu página; CSRF, tu cookie en manos de otra.
- Mira dónde **acaba** una ruta o una dirección.
- Un límite por acción, y una segunda defensa detrás de cada una.

## El reto

Lee primero las rutas sin tocar nada y escribe tu lista. Después compárala con la del enunciado. En una revisión de verdad nadie te dice cuántos hay.

## Llévalo más lejos

1. Falta un séptimo: `/notas/abc` debería ser un 400, no un 500. ¿Dónde lo comprobarías para todas las rutas?
2. Convierte las comprobaciones de este reto en pruebas de tu proyecto (34.4), con dos personas.
3. Haz la tabla de 36.1 con las rutas de una aplicación tuya.

## En resumen

- La seguridad no se añade al final: es una pregunta en cada ruta.
- Varias capas sencillas valen más que una perfecta.
- Tu aplicación ya aguanta a los malos. Ahora, a que aguante a **muchos buenos**: rendimiento.
