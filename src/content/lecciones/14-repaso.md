---
minutos: 14
intro: Un solo lugar para los fallos, errores con nombre propio y datos revisados antes de entrar. Es lo que separa un ejemplo de una API de verdad.
resumen: Autoevaluación y reto de errores y validación en Express 5, con manejador único, clases de error, esquemas de Zod y mensajes seguros.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Cuál de estos fallos puede tirar el proceso en Express 5?'
    opciones: ['Un `await` que falla en una ruta', 'Una promesa sin `await` ni `.catch`', 'Un JSON mal escrito']
    correcta: 1
    bien: 'Nadie la mira.'
    mal: 'Los otros dos llegan solos al manejador.'
  - id: p2
    tipo: elige
    enunciado: 'Alguien envía `{"texto":"pan","esAdmin":true}` y tu esquema solo tiene `texto`. ¿Qué queda con `z.object`?'
    opciones: ['Los dos campos', 'Solo `texto`', 'Un error']
    correcta: 1
    bien: 'Lo que no describes se descarta. Con `z.strictObject` sería un error.'
    mal: '¿Qué hace `z.object` con lo que no conoce?'
  - id: p3
    tipo: elige
    enunciado: 'El manejador recibe un error y `res.headersSent` es `true`. ¿Qué haces?'
    opciones: ['Responder un 500', '`next(error)`', 'Ignorarlo']
    correcta: 1
    bien: 'Express corta la conexión, y el cliente sabe que está incompleto.'
    mal: 'El código de estado ya viajó.'
  - id: p4
    tipo: elige
    enunciado: 'Piden una nota de otra persona. ¿Qué respondes para no revelar que existe?'
    opciones: ['403', '404', '200 vacío']
    correcta: 1
    bien: 'Para quien pregunta, no existe.'
    mal: 'Un 403 dice «existe, pero no es tuya».'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: reservas a prueba de todo.** `POST /reservas` valida `{ nombre, personas, hora }`: nombre sin espacios sobrantes y no vacío, personas entero de 1 a 8, hora con la forma `20:30`. Responde **201** con la reserva y su `id`. Datos no válidos: **400** con `{ codigo: "datos", campos: [nombres de campo] }`. Hora ya ocupada: **409** con `codigo: "ocupada"`. Ruta desconocida: **404** con `codigo: "no_existe"`. JSON roto: **400** con `codigo: "json"`. Otro fallo: **500** con `codigo: "interno"`.'
    inicio: |
      import express from 'express';
      import { z } from 'zod';

      const reservas = new Map();

      const app = express();
      app.use(express.json());

      app.get('/falla', async () => { throw new Error('secreto'); });

      app.listen(3000);
    solucion: |
      import express from 'express';
      import { z } from 'zod';

      const reservas = new Map();

      class ErrorApi extends Error {
        constructor(status, codigo) {
          super(codigo);
          this.status = status;
          this.codigo = codigo;
        }
      }

      const Reserva = z.object({
        nombre: z.string().trim().min(1),
        personas: z.number().int().min(1).max(8),
        hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
      });

      const app = express();
      app.use(express.json());

      app.post('/reservas', (req, res) => {
        const datos = Reserva.parse(req.body);
        if (reservas.has(datos.hora)) throw new ErrorApi(409, 'ocupada');
        const reserva = { id: reservas.size + 1, ...datos };
        reservas.set(datos.hora, reserva);
        res.status(201).json(reserva);
      });

      app.get('/falla', async () => { throw new Error('secreto'); });

      app.use(() => { throw new ErrorApi(404, 'no_existe'); });

      app.use((error, req, res, next) => {
        if (error instanceof z.ZodError) {
          return res.status(400).json({ codigo: 'datos', campos: error.issues.map((i) => i.path.join('.')) });
        }
        if (error instanceof ErrorApi) return res.status(error.status).json({ codigo: error.codigo });
        if (error.type === 'entity.parse.failed') return res.status(400).json({ codigo: 'json' });
        res.status(500).json({ codigo: 'interno' });
      });

      app.listen(3000);
    prueba: |
      console.error = () => {};
      await new Promise((r) => setTimeout(r, 30));
      const pide = async (body, ruta = '/reservas', method = 'POST') => { const r = await fetch('http://localhost:3000' + ruta, { method, headers: { 'content-type': 'application/json' }, body }); let t = await r.text(); try { t = JSON.parse(t); if (/4|5/.test(String(r.status)[0])) t = { codigo: t.codigo, ...(t.campos ? { campos: t.campos } : {}) }; } catch { t = 'no es JSON'; } console.log(r.status, JSON.stringify(t)); };
      await pide('{"nombre":" Ana ","personas":4,"hora":"20:30"}');
      await pide('{"nombre":"Luis","personas":2,"hora":"20:30"}');
      await pide('{"nombre":"  ","personas":12,"hora":"25:00"}');
      await pide('{"nombre":"Eva"');
      await pide(undefined, '/nada', 'GET');
      await pide(undefined, '/falla', 'GET');
      process.exit();
    salida: "201 {\"id\":1,\"nombre\":\"Ana\",\"personas\":4,\"hora\":\"20:30\"}\n409 {\"codigo\":\"ocupada\"}\n400 {\"codigo\":\"datos\",\"campos\":[\"nombre\",\"personas\",\"hora\"]}\n400 {\"codigo\":\"json\"}\n404 {\"codigo\":\"no_existe\"}\n500 {\"codigo\":\"interno\"}"
    pistas: ['Empieza por el esquema. La hora se comprueba con una expresión: `/^([01]\d|2[0-3]):[0-5]\d$/`.', 'Lanza en las rutas y decide en el manejador: `ZodError`, tu `ErrorApi`, JSON roto (`error.type === "entity.parse.failed"`) y lo demás.', 'El 404 es un `app.use(() => { throw new ErrorApi(404, "no_existe"); })` después de las rutas y antes del manejador.']
    bien: '¡Reto superado! Seis situaciones, y ninguna ruta tiene un `try/catch`.'
---
## Lo que ya sabes

```fichas
- ['Un lugar', 'Un manejador de cuatro parámetros, al final.']
- ['Nombres propios', 'Clases para lo previsto; 500 para el resto.']
- ['Aduana', 'Un esquema que comprueba, limpia y completa.']
- ['Discreción', 'Útil fuera, completo dentro.']
```

## El reto

Un restaurante con ocho sillas por mesa y una mesa por hora. Lo difícil no es reservar: son las **cinco maneras** en que puede salir mal, y que todas respondan con la misma forma.

## Llévalo más lejos

- Añade un mensaje en español a cada código, para personas.
- Pon un número a cada petición y devuélvelo en los 500.
- Convierte las respuestas a `application/problem+json`.

## En resumen

- Lanza donde ocurre; responde en un solo sitio.
- Nada entra sin pasar por el esquema.
- Lo previsto se explica; lo imprevisto se anota.
