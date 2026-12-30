---
minutos: 15
intro: De los bytes de TCP a una API que no se deja hundir por las demás. Vamos a comprobarlo.
resumen: Autoevaluación y reto de red y HTTP en Node.js, con TCP, estados, cuerpos, archivos estáticos, fetch y tiempos límite.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Qué separa las cabeceras del cuerpo en HTTP?'
    opciones: ['Un punto y coma', 'Una línea vacía', 'La palabra `BODY`']
    correcta: 1
    bien: '`\r\n\r\n`.'
    mal: 'Repasa la lección 3.'
  - id: p2
    tipo: elige
    enunciado: 'Tu base de datos no responde. ¿Qué estado envías?'
    opciones: ['404', '400', '503']
    correcta: 2
    bien: 'El problema es tuyo y es pasajero.'
    mal: '4xx culpa a quien hizo la petición.'
  - id: p3
    tipo: elige
    enunciado: '`fetch` devolvió un 500. ¿Lanzó un error?'
    opciones: ['Sí', 'No, hay que mirar `r.ok`']
    correcta: 1
    bien: 'Solo falla si no hay respuesta.'
    mal: 'Hubo respuesta, aunque mala.'
  - id: p4
    tipo: elige
    enunciado: '¿Qué comprobación evita que lean `/../.env`?'
    opciones: ['Que la ruta no tenga `..`', 'Que la ruta **final** empiece por tu carpeta', 'Que termine en `.html`']
    correcta: 1
    bien: 'Buscar `..` falla con `%2e%2e` y otros trucos.'
    mal: 'Hay muchas formas de escribir `..`.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: el tablero.** `GET /tablero` debe consultar `/clima` y `/noticias` **a la vez**, con un límite de 200 ms cada una, y responder JSON con las dos. Si una falla o tarda, pon `null` en su lugar: el tablero siempre responde 200.'
    inicio: |
      import http from 'node:http';

      const API = 'http://localhost:4000';

      http.createServer(async (pedido, respuesta) => {
        const clima = await (await fetch(`${API}/clima`)).json();
        const noticias = await (await fetch(`${API}/noticias`)).json();
        respuesta.end(JSON.stringify({ clima, noticias }));
      }).listen(3000);
    solucion: |
      import http from 'node:http';

      const API = 'http://localhost:4000';

      async function pedir(ruta) {
        try {
          const r = await fetch(API + ruta, { signal: AbortSignal.timeout(200) });
          return r.ok ? await r.json() : null;
        } catch {
          return null;
        }
      }

      http.createServer(async (pedido, respuesta) => {
        if (pedido.url !== '/tablero') return respuesta.writeHead(404).end();
        const [clima, noticias] = await Promise.all([pedir('/clima'), pedir('/noticias')]);
        respuesta.setHeader('Content-Type', 'application/json; charset=utf-8');
        respuesta.end(JSON.stringify({ clima, noticias }));
      }).listen(3000);
    prueba: |
      let modo = 'bien';
      http.createServer((q, r) => {
        if (q.url === '/calienta') return r.end();
        if (q.url === '/noticias' && modo === 'roto') return r.writeHead(500).end('<h1>Error</h1>');
        if (q.url === '/noticias' && modo === 'lento') return void setTimeout(() => r.end('["tarde"]'), 600);
        setTimeout(() => r.end(q.url === '/clima' ? '{"grados":19}' : '["Sale Node 26"]'), 80);
      }).listen(4000, async () => {
        await fetch('http://localhost:4000/calienta').then((r) => r.text());
        for (modo of ['bien', 'roto', 'lento']) {
          const r = await fetch('http://localhost:3000/tablero').catch(() => null);
          console.log(modo, r?.status, await r?.text());
        }
        process.exit();
      });
    salida: "bien 200 {\"clima\":{\"grados\":19},\"noticias\":[\"Sale Node 26\"]}\nroto 200 {\"clima\":{\"grados\":19},\"noticias\":null}\nlento 200 {\"clima\":{\"grados\":19},\"noticias\":null}"
    pistas: ['Escribe una función `pedir(ruta)` que **nunca falle**: devuelve los datos o `null`.', 'Dentro: `fetch` con `AbortSignal.timeout(200)`, mira `r.ok` y rodea todo con `try/catch`.', 'Lanza las dos con `Promise.all([pedir("/clima"), pedir("/noticias")])`.']
    bien: '¡Reto superado! Tu tablero sigue en pie aunque los demás se caigan.'
---
## Lo que ya sabes

```fichas
- ['El camino', 'DNS, TCP, HTTP y HTTPS.']
- ['Tu servidor', 'Método, ruta, cuerpo, estado y archivos.']
- ['Tus peticiones', '`fetch`, límites y reintentos.']
```

## El reto

Tres situaciones, y el tablero siempre responde:

```texto resultado
todo bien      → { clima: {…}, noticias: […] }
noticias rota  → { clima: {…}, noticias: null }
noticias lenta → { clima: {…}, noticias: null }, en unos 200 ms
```

A esto se le llama **degradar con elegancia**: enseñar lo que hay en vez de una página de error.

## Llévalo más lejos

- Guarda la última respuesta buena de cada API y úsala en vez de `null`.
- Agrega al JSON una lista `avisos` con lo que falló.
- Si la persona cierra la página, cancela las dos peticiones.
