---
minutos: 13
intro: La fila, `next`, las fábricas y el alcance. Con eso se entiende casi cualquier proyecto con Express.
resumen: 'Autoevaluación y reto de la sección de middleware en Express: orden, next, fábricas con opciones, lectura del cuerpo y límite de peticiones.'
ejercicios:
  - id: p1
    tipo: elige
    enunciado: 'Una petición se queda cargando y no hay errores. ¿Qué buscas primero?'
    opciones: ['Un puerto ocupado', 'Un middleware que no llama a `next()` ni responde', 'Falta de memoria']
    correcta: 1
    bien: 'Es la causa habitual.'
    mal: 'El servidor recibió la petición. ¿Quién la retiene?'
  - id: p2
    tipo: elige
    enunciado: '¿Dónde va `cors()` respecto al control de sesión?'
    opciones: ['Antes', 'Después', 'Da igual']
    correcta: 0
    bien: 'La pregunta `OPTIONS` llega sin sesión.'
    mal: '¿Lleva cookies la pregunta previa del navegador?'
  - id: p3
    tipo: elige
    enunciado: '¿Cuántos parámetros tiene un manejador de errores?'
    opciones: ['Dos', 'Tres', 'Cuatro']
    correcta: 2
    bien: '`(error, req, res, next)`, siempre los cuatro.'
    mal: 'Uno más que un middleware normal.'
  - id: p4
    tipo: elige
    enunciado: 'Quieres que toda ruta nueva de `/api` nazca protegida. ¿Qué haces?'
    opciones: ['Añadir el control en cada ruta', 'Un router privado con el control en su primera línea', 'Un comentario que lo recuerde']
    correcta: 1
    bien: 'Lo que se olvida queda cerrado, no abierto.'
    mal: '¿Qué ocurre el día que alguien se olvida?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: tu propio límite de peticiones.** Escribe `limitar({ max, ventana })`: cada `x-cliente` puede hacer `max` peticiones por `ventana` de milisegundos. En cada respuesta, la cabecera `X-Quedan`. Al pasarse, **429** con `{ "error": "Demasiadas peticiones" }` y la cabecera `Retry-After` en segundos, redondeada hacia arriba. Al terminar la ventana, vuelve a empezar.'
    inicio: |
      import express from 'express';

      function limitar({ max, ventana }) {
        return (req, res, next) => {
          next();
        };
      }

      const app = express();
      app.use(limitar({ max: 2, ventana: 200 }));
      app.get('/', (req, res) => res.json({ ok: true }));
      app.listen(3000);
    solucion: |
      import express from 'express';

      function limitar({ max, ventana }) {
        const clientes = new Map();
        return (req, res, next) => {
          const quien = req.get('x-cliente') ?? req.ip;
          const ahora = Date.now();
          let c = clientes.get(quien);
          if (!c || ahora >= c.hasta) {
            c = { n: 0, hasta: ahora + ventana };
            clientes.set(quien, c);
          }
          c.n++;
          res.set('X-Quedan', String(Math.max(0, max - c.n)));
          if (c.n > max) {
            res.set('Retry-After', String(Math.ceil((c.hasta - ahora) / 1000)));
            return res.status(429).json({ error: 'Demasiadas peticiones' });
          }
          next();
        };
      }

      const app = express();
      app.use(limitar({ max: 2, ventana: 200 }));
      app.get('/', (req, res) => res.json({ ok: true }));
      app.listen(3000);
    prueba: |
      const espera = (ms) => new Promise((r) => setTimeout(r, ms));
      await espera(30);
      const pide = async (c) => { const r = await fetch('http://localhost:3000', { headers: { 'x-cliente': c } }); console.log(c, r.status, r.headers.get('x-quedan'), r.headers.get('retry-after'), await r.text()); };
      await pide('ana'); await pide('ana'); await pide('ana'); await pide('luis');
      await espera(250); await pide('ana');
      process.exit();
    salida: "ana 200 1 null {\"ok\":true}\nana 200 0 null {\"ok\":true}\nana 429 0 1 {\"error\":\"Demasiadas peticiones\"}\nluis 200 1 null {\"ok\":true}\nana 200 1 null {\"ok\":true}"
    pistas: ['Guarda en un `Map`, **fuera** de la función interior, cuántas lleva cada cliente y hasta cuándo dura su ventana.', 'Si no hay datos del cliente o su ventana terminó (`ahora >= c.hasta`), empieza de cero.', 'Suma una, pon `X-Quedan` con `Math.max(0, max - c.n)` y, si se pasó, `Retry-After` con `Math.ceil((c.hasta - ahora) / 1000)` y un `return` con el 429.']
    bien: '¡Reto superado! El paquete `express-rate-limit` hace esto, y además guarda los números fuera del proceso.'
---
## Lo que ya sabes

```fichas
- ['La fila', 'Seguir, responder o fallar.']
- ['Las fábricas', 'Opciones una vez; trabajo en cada petición.']
- ['El alcance', 'Aplicación, router o ruta.']
- ['Los habituales', '`json`, `cors`, `helmet`, `compression`.']
```

## El reto

Un límite de peticiones protege de quien prueba mil contraseñas por minuto y de un cliente con un bucle mal escrito. Escribirás el tuyo, con las cabeceras que un buen cliente sabe leer.

## Llévalo más lejos

- El `Map` crece sin fin. Borra cada minuto a los clientes cuya ventana terminó, sin impedir que el proceso termine (`unref`).
- Pon un límite estricto en `/entrar` y otro amplio en el resto.
- Compáralo con [`express-rate-limit`](https://www.npmjs.com/package/express-rate-limit).

## En resumen

- El orden de las líneas es parte del programa.
- Lo que olvides debe quedar cerrado, no abierto.
- Express ya no tiene misterio: es una lista y un índice.
