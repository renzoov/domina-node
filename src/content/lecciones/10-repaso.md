---
minutos: 20
intro: Última parada de la línea. Una API completa, escrita por ti, de principio a fin.
resumen: Autoevaluación y reto final de la línea Fundamentos, una API completa solo con Node.js, con rutas, validación, errores y datos.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: 'Creaste una nota. ¿Qué respondes?'
    opciones: ['200', '201 con `Location`', '204']
    correcta: 1
    bien: 'Se creó, y está aquí.'
    mal: 'Hay un estado especial para «creado».'
  - id: p2
    tipo: elige
    enunciado: '¿Dónde va el SQL?'
    opciones: ['En cada ruta', 'En un solo archivo de datos', 'En el enrutador']
    correcta: 1
    bien: 'Las rutas no deben saber de dónde salen los datos.'
    mal: 'Piensa en el día que cambies de base.'
  - id: p3
    tipo: elige
    enunciado: '`PATCH` con `{ "hecha": false }` no desmarca la nota. ¿Qué sospechas?'
    opciones: ['Un `||` donde iba `??`', 'Falta `utf8`', 'El puerto']
    correcta: 0
    bien: '`false || true` es `true`.'
    mal: '¿Qué operador se come los `false`?'
  - id: p4
    tipo: elige
    enunciado: '¿Qué recibe el cliente si falla la base de datos?'
    opciones: ['El mensaje de SQLite', '500 con un mensaje fijo', '400']
    correcta: 1
    bien: 'Y tú, el detalle completo en los registros.'
    mal: 'No es culpa suya, y no debe conocer tus tablas.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto final: una API de libros.** `GET /libros` → `{ datos, total }`; `GET /libros/:id`; `POST /libros` con `titulo` (obligatorio) → 201 y `Location`; `DELETE /libros/:id` → 204. Errores: `{ error }` con 400 si falta el título o el JSON está mal, y 404 si no existe.'
    inicio: |
      import http from 'node:http';

      const libros = new Map();
      let ultimo = 0;

      http.createServer((pedido, respuesta) => {
        respuesta.end();
      }).listen(3000);
    solucion: |
      import http from 'node:http';

      const libros = new Map();
      let ultimo = 0;

      const fallo = (estado, mensaje) => Object.assign(new Error(mensaje), { estado });

      function json(respuesta, estado, datos, cabeceras = {}) {
        respuesta.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8', ...cabeceras });
        respuesta.end(JSON.stringify(datos));
      }

      async function leerJson(pedido) {
        const trozos = [];
        for await (const t of pedido) trozos.push(t);
        try {
          return JSON.parse(Buffer.concat(trozos).toString());
        } catch {
          throw fallo(400, 'El cuerpo no es JSON');
        }
      }

      async function atender(pedido, respuesta) {
        const { pathname } = new URL(pedido.url, 'http://localhost');

        if (pathname === '/libros' && pedido.method === 'GET') {
          return json(respuesta, 200, { datos: [...libros.values()], total: libros.size });
        }
        if (pathname === '/libros' && pedido.method === 'POST') {
          const cuerpo = await leerJson(pedido);
          const titulo = typeof cuerpo?.titulo === 'string' ? cuerpo.titulo.trim() : '';
          if (!titulo) throw fallo(400, 'Falta el título');
          const libro = { id: ++ultimo, titulo };
          libros.set(libro.id, libro);
          return json(respuesta, 201, libro, { Location: `/libros/${libro.id}` });
        }

        const id = Number(pathname.match(/^\/libros\/(\d+)$/)?.[1]);
        const libro = libros.get(id);
        if (!libro) throw fallo(404, 'No existe');
        if (pedido.method === 'GET') return json(respuesta, 200, libro);
        if (pedido.method === 'DELETE') {
          libros.delete(id);
          return respuesta.writeHead(204).end();
        }
        throw fallo(404, 'No existe');
      }

      http.createServer(async (pedido, respuesta) => {
        try {
          await atender(pedido, respuesta);
        } catch (error) {
          json(respuesta, error.estado ?? 500, { error: error.estado ? error.message : 'Error interno' });
        }
      }).listen(3000);
    prueba: |
      await new Promise((r) => setTimeout(r, 30));
      const pide = async (method, ruta, body) => {
        const r = await fetch('http://localhost:3000' + ruta, { method, body, signal: AbortSignal.timeout(1000) }).catch(() => null);
        if (!r) return console.log(method, ruta, 'sin respuesta');
        const t = await r.text(); let x = t && 'no es JSON'; try { x = JSON.parse(t); } catch {}
        console.log(method, ruta, r.status, r.headers.get('location') ?? '', x?.error ? '{ error }' : JSON.stringify(x));
      };
      await pide('GET', '/libros');
      await pide('POST', '/libros', '{"titulo":" Momo ","id":99}');
      await pide('POST', '/libros', '{"titulo":"Rayuela"}');
      await pide('POST', '/libros', '{"titulo":7}');
      await pide('POST', '/libros', 'null');
      await pide('POST', '/libros', '{"tit');
      await pide('GET', '/libros/1');
      await pide('DELETE', '/libros/1');
      await pide('DELETE', '/libros/1');
      await pide('GET', '/libros');
      await pide('GET', '/otra');
      process.exit();
    salida: "GET /libros 200  {\"datos\":[],\"total\":0}\nPOST /libros 201 /libros/1 {\"id\":1,\"titulo\":\"Momo\"}\nPOST /libros 201 /libros/2 {\"id\":2,\"titulo\":\"Rayuela\"}\nPOST /libros 400  { error }\nPOST /libros 400  { error }\nPOST /libros 400  { error }\nGET /libros/1 200  {\"id\":1,\"titulo\":\"Momo\"}\nDELETE /libros/1 204  \"\"\nDELETE /libros/1 404  { error }\nGET /libros 200  {\"datos\":[{\"id\":2,\"titulo\":\"Rayuela\"}],\"total\":1}\nGET /otra 404  { error }"
    pistas: ['Empieza por las ayudas: `json(respuesta, estado, datos)`, `leerJson(pedido)` y una función que cree errores con su `estado`.', 'Pon toda la lógica en una función `async` y llámala con `await` dentro de un solo `try/catch`.', 'Tres trampas del examen: el título se guarda sin espacios a los lados, el `id` que envíen se ignora, y el cuerpo puede ser `null`.']
    bien: '¡Terminaste la línea Fundamentos! Empezaste preguntando qué es Node y acabas de escribir una API completa sin ayuda de nadie.'
---
## Lo que ya sabes

```fichas
- ['Diseñar', 'Rutas, métodos, estados y una sola forma de responder.']
- ['Construir', 'Enrutador, validación, errores, datos y páginas.']
- ['Confiar', 'Pruebas que se ejecutan en medio segundo.']
```

## El reto

Once peticiones, y todas deben responder lo prometido:

```texto acuerdo
GET    /libros       200  { datos, total }
POST   /libros       201  Location: /libros/1
GET    /libros/:id   200  o 404
DELETE /libros/:id   204  o 404
```

Tómate tu tiempo. Puedes usar todo lo que escribiste en esta sección.

## Llévalo más lejos

- Guarda los libros en SQLite, en `datos.mjs`.
- Agrega `PATCH`, la búsqueda `?q=` y las páginas.
- Escribe sus pruebas con `node:test`.
- Haz una página en `/` con la lista y un formulario.
- Publica la API con lo que aprenderás en la línea 6.
