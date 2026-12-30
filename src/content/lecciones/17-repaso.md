---
minutos: 16
intro: Cookie, sesión, huella, pase, permiso. Ya sabes quién está al otro lado y qué le dejas hacer.
resumen: 'Autoevaluación y reto de autenticación en Express: registro, inicio de sesión con scrypt, sesiones propias, dueños, permisos y cierre en todos los equipos.'
ejercicios:
  - id: p1
    tipo: elige
    enunciado: 'Una web con su servidor y una base de datos. ¿Cómo recuerdas quién entró?'
    opciones: ['JWT en `localStorage`', 'Sesión con cookie `HttpOnly`', 'El correo en la dirección']
    correcta: 1
    bien: 'Sencillo, y lo puedes cerrar cuando quieras.'
    mal: '¿Cuál puedes anular al momento?'
  - id: p2
    tipo: elige
    enunciado: '¿Cómo guardas una contraseña?'
    opciones: ['Cifrada con AES', 'Con SHA-256', 'Con Argon2id o scrypt, y sal']
    correcta: 2
    bien: 'Lento, y sin camino de vuelta.'
    mal: 'Lo cifrado se descifra y lo rápido se adivina.'
  - id: p3
    tipo: elige
    enunciado: 'Luis pide `/notas/41`, que es de Ana. Está conectado. ¿Qué respondes?'
    opciones: ['401', '404', '200']
    correcta: 1
    bien: 'Ni siquiera confirmas que existe.'
    mal: 'Sabes quién es, pero no es suya.'
  - id: p4
    tipo: elige
    enunciado: '¿Qué frena mejor a una página falsa que imita la tuya?'
    opciones: ['Una contraseña larga', 'Un código de seis cifras', 'Una *passkey*']
    correcta: 2
    bien: 'El navegador ata la clave al dominio.'
    mal: 'Las otras dos se pueden escribir en la página equivocada.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: un diario privado.** `POST /registro` y `POST /entrar` con `{ correo, clave }`: 201 y 200, y cookie `sid` nueva; correo repetido 409; datos que no coinciden 401; clave de menos de 8, 400. Con sesión: `POST /paginas` `{ texto }` → 201 con `{ id, texto }`; `GET /paginas` → solo las suyas; `GET /paginas/:id` ajena → 404. `POST /salir-de-todo` → 204 y cierra **todas** sus sesiones. Sin sesión, 401. El correo no distingue mayúsculas. Usa `guardar` y `comprobar`, ya escritas.'
    archivos: { 'claves.mjs': "import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';\nimport { promisify } from 'node:util';\nconst derivar = promisify(scrypt);\n\nexport async function guardar(clave) {\n  const sal = randomBytes(16);\n  return `${sal.toString('base64url')}$${(await derivar(clave, sal, 32)).toString('base64url')}`;\n}\nexport async function comprobar(clave, guardada) {\n  const [sal, huella] = guardada.split('$').map((x) => Buffer.from(x, 'base64url'));\n  return timingSafeEqual(await derivar(clave, sal, 32), huella);\n}\n" }
    inicio: |
      import express from 'express';
      import cookieParser from 'cookie-parser';
      import { randomBytes } from 'node:crypto';
      import { guardar, comprobar } from './claves.mjs';

      const personas = new Map();
      const sesiones = new Map();
      const paginas = new Map();

      const app = express();
      app.use(express.json(), cookieParser());

      app.listen(3000);
    solucion: |
      import express from 'express';
      import cookieParser from 'cookie-parser';
      import { randomBytes } from 'node:crypto';
      import { guardar, comprobar } from './claves.mjs';

      const personas = new Map();
      const sesiones = new Map();
      const paginas = new Map();

      const app = express();
      app.use(express.json(), cookieParser());

      function abrirSesion(req, res, correo) {
        sesiones.delete(req.cookies.sid);
        const sid = randomBytes(32).toString('base64url');
        sesiones.set(sid, correo);
        res.cookie('sid', sid, { httpOnly: true, sameSite: 'lax' });
      }

      const limpiar = ({ correo, clave } = {}) =>
        ({ correo: String(correo ?? '').trim().toLowerCase(), clave: String(clave ?? '') });

      app.post('/registro', async (req, res) => {
        const { correo, clave } = limpiar(req.body);
        if (!correo.includes('@') || clave.length < 8) return res.status(400).json({ error: 'Datos incorrectos' });
        const huella = await guardar(clave);
        if (personas.has(correo)) return res.status(409).json({ error: 'Ya existe' });
        personas.set(correo, huella);
        abrirSesion(req, res, correo);
        res.status(201).json({ correo });
      });

      const RELLENO = await guardar('nadie usa esto');

      app.post('/entrar', async (req, res) => {
        const { correo, clave } = limpiar(req.body);
        const vale = await comprobar(clave, personas.get(correo) ?? RELLENO);
        if (!vale || !personas.has(correo)) return res.status(401).json({ error: 'No coinciden' });
        abrirSesion(req, res, correo);
        res.json({ correo });
      });

      app.use((req, res, next) => {
        req.persona = sesiones.get(req.cookies.sid);
        req.persona ? next() : res.status(401).json({ error: 'Inicia sesión' });
      });

      app.post('/salir-de-todo', (req, res) => {
        for (const [sid, correo] of sesiones) if (correo === req.persona) sesiones.delete(sid);
        res.clearCookie('sid').sendStatus(204);
      });

      app.post('/paginas', (req, res) => {
        const id = paginas.size + 1;
        paginas.set(id, { id, texto: req.body.texto, persona: req.persona });
        res.status(201).json({ id, texto: req.body.texto });
      });

      const ver = ({ id, texto }) => ({ id, texto });

      app.get('/paginas', (req, res) => {
        res.json([...paginas.values()].filter((p) => p.persona === req.persona).map(ver));
      });

      app.get('/paginas/:id', (req, res) => {
        const p = paginas.get(Number(req.params.id));
        if (p?.persona !== req.persona) return res.status(404).json({ error: 'No existe' });
        res.json(ver(p));
      });

      app.listen(3000);
    prueba: |
      await new Promise((r) => setTimeout(r, 200));
      const pide = async (method, ruta, body, cookie = '') => { const r = await fetch('http://localhost:3000' + ruta, { method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json', cookie } }); const t = await r.text(); let x = t; try { x = JSON.parse(t); } catch {} console.log(method, ruta, r.status, x?.error ? '{ error }' : t); return r.headers.getSetCookie().find((c) => c.startsWith('sid='))?.split(';')[0]; };
      const ana = { correo: 'Ana@x.com', clave: 'girasol amarillo' };
      await pide('GET', '/paginas');
      await pide('POST', '/registro', { correo: 'ana@x.com', clave: 'corta' });
      const c1 = await pide('POST', '/registro', ana);
      await pide('POST', '/registro', { ...ana, correo: 'ana@X.com' });
      await pide('POST', '/entrar', { ...ana, clave: 'otra clave larga' });
      const c2 = await pide('POST', '/entrar', ana);
      const l = await pide('POST', '/registro', { correo: 'luis@x.com', clave: 'margarita azul' });
      console.log('cookies distintas:', new Set([c1, c2, l]).size === 3);
      await pide('POST', '/paginas', { texto: 'querido diario' }, c1);
      await pide('GET', '/paginas', null, c2);
      await pide('GET', '/paginas', null, l);
      await pide('GET', '/paginas/1', null, l);
      await pide('GET', '/paginas/1', null, c2);
      await pide('POST', '/salir-de-todo', {}, c1);
      await pide('GET', '/paginas', null, c2);
      await pide('GET', '/paginas', null, l);
      process.exit();
    salida: "GET /paginas 401 { error }\nPOST /registro 400 { error }\nPOST /registro 201 {\"correo\":\"ana@x.com\"}\nPOST /registro 409 { error }\nPOST /entrar 401 { error }\nPOST /entrar 200 {\"correo\":\"ana@x.com\"}\nPOST /registro 201 {\"correo\":\"luis@x.com\"}\ncookies distintas: true\nPOST /paginas 201 {\"id\":1,\"texto\":\"querido diario\"}\nGET /paginas 200 [{\"id\":1,\"texto\":\"querido diario\"}]\nGET /paginas 200 []\nGET /paginas/1 404 { error }\nGET /paginas/1 200 {\"id\":1,\"texto\":\"querido diario\"}\nPOST /salir-de-todo 204 \nGET /paginas 401 { error }\nGET /paginas 200 []"
    pistas: ['Tres `Map`: correo a huella, `sid` a correo, y las páginas con su dueño. El `sid`, 32 bytes al azar.', 'Registro y entrada van antes; después, un `app.use` que busca la sesión y responde 401. Lo de abajo queda protegido.', 'Salir de todo: recorre `sesiones` y borra las que tengan el correo de `req.persona`.']
    bien: '¡Reto superado! Quince peticiones, dos personas y ni una página en manos ajenas.'
---
## Lo que ya sabes

```fichas
- ['Recordar', 'Cookies con sus atributos y sesiones en el servidor.']
- ['Comprobar', 'Huellas lentas, códigos de un uso, segundo factor y *passkeys*.']
- ['Delegar', 'JWT y «Entrar con…».']
- ['Permitir', 'Rol, dueño y cerrado por defecto.']
```

## El reto

Un diario es el ejemplo perfecto: **nadie más** debe leerlo. Las pruebas entran como dos personas distintas e intentan cruzar la línea.

## Llévalo más lejos

- Muestra la lista de equipos conectados y cierra uno solo.
- Añade el segundo factor de 17.10.
- Guarda las sesiones en SQLite para que sobrevivan a un reinicio.

## En resumen

- La cookie lleva un número al azar; lo demás es tuyo.
- Las contraseñas no se guardan.
- Cada dato tiene dueño, y se pregunta siempre.
