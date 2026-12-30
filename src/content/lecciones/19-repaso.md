---
minutos: 15
intro: La misma API en cuatro formas. Ya no conoces un framework, conoces lo que todos tienen en común.
resumen: Autoevaluación y reto de Fastify y Hono, con esquemas, encapsulación, contexto, middleware de ida y vuelta y una misma lógica con dos bordes.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: 'En Fastify, `app.datos` no existe dentro de otro *plugin*. ¿Qué falta?'
    opciones: ['`fastify-plugin`', '`await`', 'Un esquema']
    correcta: 0
    bien: 'Sin él, lo decorado se queda en su habitación.'
    mal: 'Cada `register` tiene paredes.'
  - id: p2
    tipo: elige
    enunciado: '¿Qué protege de que una huella salga en el JSON?'
    opciones: ['El esquema de `body`', 'El esquema de `response`', 'El prefijo']
    correcta: 1
    bien: 'Solo se escribe lo descrito.'
    mal: 'La huella **sale**. ¿Qué esquema mira la salida?'
  - id: p3
    tipo: elige
    enunciado: 'En Hono, ¿dónde mides cuánto tardó la ruta?'
    opciones: ['En la ruta', 'En un middleware, antes y después de `await next()`', 'No se puede']
    correcta: 1
    bien: 'La misma función ve la ida y la vuelta.'
    mal: '¿Qué hace un middleware después de `next()`?'
  - id: p4
    tipo: elige
    enunciado: '¿Qué hace barato cambiar de framework?'
    opciones: ['Que se parezcan', 'Que la lógica no sepa de HTTP', 'Usar TypeScript']
    correcta: 1
    bien: 'Cambias un borde.'
    mal: '¿Qué archivo no tocaste en las cuatro versiones?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: una votación, dos bordes.** Escribe `crearVotos(opciones)`, sin HTTP: `votar(opcion, persona)` devuelve el recuento; lanza un error con `codigo` `no_existe` si la opción no está y `repetido` si esa persona ya votó. Después `conFastify(votos)` y `conHono(votos)`, que devuelven la app con `GET /votos` → `{ recuento }` y `POST /votos` `{ opcion, persona }` → **201** `{ recuento }`. Errores: `{ error: codigo }` con 404, 409, y **400** `datos` si falta algo o no es texto.'
    inicio: |
      import Fastify from 'fastify';
      import { Hono } from 'hono';
      import { zValidator } from '@hono/zod-validator';
      import { z } from 'zod';

      function crearVotos(opciones) {
      }

      function conFastify(votos) {
        const app = Fastify();
        return app;
      }

      function conHono(votos) {
        const app = new Hono();
        return app;
      }
    solucion: |
      import Fastify from 'fastify';
      import { Hono } from 'hono';
      import { zValidator } from '@hono/zod-validator';
      import { z } from 'zod';

      const fallo = (codigo) => Object.assign(new Error(codigo), { codigo });
      const ESTADOS = { no_existe: 404, repetido: 409, datos: 400 };

      function crearVotos(opciones) {
        const recuento = Object.fromEntries(opciones.map((o) => [o, 0]));
        const votaron = new Set();
        return {
          recuento: () => ({ ...recuento }),
          votar(opcion, persona) {
            if (!Object.hasOwn(recuento, opcion)) throw fallo('no_existe');
            if (votaron.has(persona)) throw fallo('repetido');
            votaron.add(persona);
            recuento[opcion]++;
            return { ...recuento };
          },
        };
      }

      function conFastify(votos) {
        const app = Fastify({ ajv: { customOptions: { coerceTypes: false } } });
        const texto = { type: 'string', minLength: 1 };
        const body = { type: 'object', required: ['opcion', 'persona'], properties: { opcion: texto, persona: texto } };

        app.setErrorHandler((error, req, reply) => {
          const codigo = error.validation ? 'datos' : error.codigo ?? 'interno';
          reply.code(ESTADOS[codigo] ?? error.statusCode ?? 500).send({ error: codigo });
        });
        app.get('/votos', async () => ({ recuento: votos.recuento() }));
        app.post('/votos', { schema: { body } }, async (req, reply) => {
          reply.code(201);
          return { recuento: votos.votar(req.body.opcion, req.body.persona) };
        });
        return app;
      }

      function conHono(votos) {
        const texto = z.string().min(1);
        const revisa = zValidator('json', z.object({ opcion: texto, persona: texto }), (r) => {
          if (!r.success) throw fallo('datos');
        });

        const app = new Hono();
        app.onError((error, c) => {
          const codigo = error.codigo ?? 'interno';
          return c.json({ error: codigo }, ESTADOS[codigo] ?? error.status ?? 500);
        });
        app.get('/votos', (c) => c.json({ recuento: votos.recuento() }));
        app.post('/votos', revisa, (c) => {
          const { opcion, persona } = c.req.valid('json');
          return c.json({ recuento: votos.votar(opcion, persona) }, 201);
        });
        return app;
      }
    prueba: |
      const bordes = { fastify: (v) => { const a = conFastify(v); return async (method, x) => { const r = await a.inject({ method, url: '/votos', payload: x }); return `${r.statusCode} ${r.body}`; }; }, hono: (v) => { const a = conHono(v); return async (method, x) => { const r = await a.request('/votos', { method, body: x && JSON.stringify(x), headers: x ? { 'Content-Type': 'application/json' } : {} }); return `${r.status} ${await r.text()}`; }; } };
      const vistos = {};
      for (const [n, crea] of Object.entries(bordes)) {
        const pide = crea(crearVotos(['té', 'café'])), l = vistos[n] = [];
        l.push(await pide('GET'));
        for (const x of [{ opcion: 'té', persona: 'ana' }, { opcion: 'café', persona: 'luis' }, { opcion: 'té', persona: 'ana' }, { opcion: 'agua', persona: 'eva' }, { opcion: 'toString', persona: 'eva' }, { opcion: 'té' }, { opcion: 'té', persona: 7 }, { opcion: 'té', persona: 'eva' }]) l.push(await pide('POST', x));
      }
      console.log(vistos.fastify.join('\n'));
      console.log('¿Hono igual?', JSON.stringify(vistos.fastify) === JSON.stringify(vistos.hono));
    salida: "200 {\"recuento\":{\"té\":0,\"café\":0}}\n201 {\"recuento\":{\"té\":1,\"café\":0}}\n201 {\"recuento\":{\"té\":1,\"café\":1}}\n409 {\"error\":\"repetido\"}\n404 {\"error\":\"no_existe\"}\n404 {\"error\":\"no_existe\"}\n400 {\"error\":\"datos\"}\n400 {\"error\":\"datos\"}\n201 {\"recuento\":{\"té\":2,\"café\":1}}\n¿Hono igual? true"
    pistas: ['Empieza por `crearVotos`: un objeto con el recuento y un `Set` con quienes votaron. Para saber si la opción existe usa `Object.hasOwn`: `toString` está en todos los objetos.', 'Una tabla `{ no_existe: 404, repetido: 409, datos: 400 }` sirve para los dos bordes.', 'Fastify convierte `7` en `"7"` por su cuenta. Para que lo rechace: `Fastify({ ajv: { customOptions: { coerceTypes: false } } })`.']
    bien: '¡Reto superado! Dos frameworks y las mismas nueve respuestas, letra por letra.'
---
## Lo que ya sabes

```fichas
- ['Fastify', 'Esquemas que validan, filtran y documentan. *Plugins* con paredes.']
- ['Hono', '`Request` entra, `Response` sale. Corre donde haya `fetch`.']
- ['Tipos compartidos', '`hc`, para cuando todo es TypeScript.']
- ['Elegir', 'Dónde corre, qué existe, quién lo mantiene.']
```

## El reto

Escribe la votación **una vez** y ponle dos bordes. La prueba envía las mismas nueve peticiones a cada uno y compara las respuestas.

## Llévalo más lejos

- Añade un tercer borde con Express.
- Usa `app.inject` y `app.request` con `node:test`.
- Genera el documento OpenAPI de la versión de Fastify.

## En resumen

- Los frameworks cambian; la forma de una API, no.
- Lógica en el centro, HTTP en el borde.
- Elige, separa y sigue.
