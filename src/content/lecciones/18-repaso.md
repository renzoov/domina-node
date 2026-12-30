---
minutos: 15
intro: Archivos, correos, colas, relojes y avisos. Todo lo que ocurre alrededor de una petición, y sobre todo después.
resumen: Autoevaluación y reto de tareas en segundo plano en Node.js, con webhook firmado, cola con reintentos, idempotencia y correos sin duplicar.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Cómo sabes que un archivo es de verdad un PNG?'
    opciones: ['Por la extensión', 'Por `mimetype`', 'Por sus primeros bytes']
    correcta: 2
    bien: 'Los otros dos los escribe quien lo envía.'
    mal: '¿Cuál no se puede inventar con cambiarle el nombre?'
  - id: p2
    tipo: elige
    enunciado: '¿Dónde guardas los archivos de tus usuarios en producción?'
    opciones: ['En la carpeta del proyecto', 'En un almacén de objetos', 'En la base, como texto']
    correcta: 1
    bien: 'Sobreviven a cada despliegue y los ven todas las copias.'
    mal: 'El contenedor se tira en cada actualización.'
  - id: p3
    tipo: elige
    enunciado: 'Una cola promete «al menos una vez». ¿Qué te exige?'
    opciones: ['Que la tarea se pueda repetir sin daño', 'Más memoria', 'Nada']
    correcta: 0
    bien: 'Tarde o temprano se repetirá.'
    mal: '«Al menos» quiere decir una… o más.'
  - id: p4
    tipo: elige
    enunciado: 'La firma de un *webhook* nunca coincide. ¿Qué miras primero?'
    opciones: ['El puerto', 'Si `express.json()` leyó el cuerpo antes', 'La versión de Node']
    correcta: 1
    bien: 'Hacen falta los bytes originales.'
    mal: '¿Quién toca el cuerpo antes que tú?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: del pago al correo.** `POST /avisos` llega con la cabecera `X-Firma`: HMAC SHA-256 en hexadecimal del cuerpo, con `SECRETO`. Firma mala: 401. Buena: responde **202** enseguida y encola. Un `id` repetido también responde 202 y **no** encola otra vez. El obrero llama a `enviar(pedido)`, que puede fallar: máximo **3** intentos por aviso, sin parar a los demás. Al acabar, `estado` guarda `id → "enviado"` o `"fallido"`. Escribe `crearApp({ enviar })`, que devuelve `{ app, estado, vacia }`; `vacia()` es una promesa que se cumple cuando no queda trabajo.'
    inicio: |
      import express from 'express';
      import { createHmac, timingSafeEqual } from 'node:crypto';

      const SECRETO = 'compartido';

      function crearApp({ enviar }) {
        const estado = new Map();
        const app = express();
        return { app, estado, vacia: async () => {} };
      }
    solucion: |
      import express from 'express';
      import { createHmac, timingSafeEqual } from 'node:crypto';

      const SECRETO = 'compartido';

      function esBuena(cuerpo, firma) {
        const buena = createHmac('sha256', SECRETO).update(cuerpo).digest();
        const suya = Buffer.from(firma ?? '', 'hex');
        return suya.length === buena.length && timingSafeEqual(suya, buena);
      }

      function crearApp({ enviar }) {
        const estado = new Map();
        const cola = [];
        let trabajando = null;

        async function obrero() {
          while (cola.length) {
            const t = cola.shift();
            t.intentos++;
            try {
              await enviar(t.pedido);
              estado.set(t.id, 'enviado');
            } catch {
              if (t.intentos < 3) cola.push(t);
              else estado.set(t.id, 'fallido');
            }
          }
          trabajando = null;
        }

        const app = express();
        app.post('/avisos', express.raw({ type: '*/*' }), (req, res) => {
          if (!Buffer.isBuffer(req.body) || !esBuena(req.body, req.get('X-Firma'))) return res.sendStatus(401);
          const { id, pedido } = JSON.parse(req.body);
          if (!estado.has(id)) {
            estado.set(id, 'pendiente');
            cola.push({ id, pedido, intentos: 0 });
            trabajando ??= obrero();
          }
          res.sendStatus(202);
        });

        return { app, estado, vacia: async () => { while (trabajando) await trabajando; } };
      }
    prueba: |
      const llamadas = [], fallos = { 7: 1, 8: 99 };
      const enviar = async (pedido) => { llamadas.push(pedido); await new Promise((r) => setTimeout(r, 5)); if (fallos[pedido]-- > 0) throw new Error('caído'); };
      const { app, estado, vacia } = crearApp({ enviar });
      const s = app.listen(0); await new Promise((r) => setTimeout(r, 30));
      const avisa = async (x, secreto = SECRETO) => { const body = JSON.stringify(x, null, 1); const r = await fetch(`http://localhost:${s.address().port}/avisos`, { method: 'POST', body, headers: { 'content-type': 'application/json', 'x-firma': createHmac('sha256', secreto).update(body).digest('hex') } }); return r.status; };
      console.log(await avisa({ id: 'a', pedido: 6 }), await avisa({ id: 'b', pedido: 7 }), await avisa({ id: 'c', pedido: 8 }), await avisa({ id: 'd', pedido: 9 }, 'adivino'), await avisa({ id: 'a', pedido: 6 }));
      await vacia();
      console.log(await avisa({ id: 'b', pedido: 7 })); await vacia();
      console.log(estado);
      const veces = (p) => llamadas.filter((x) => x === p).length;
      console.log('envíos:', veces(6), veces(7), veces(8), veces(9));
      process.exit();
    salida: "202 202 202 401 202\n202\nMap(3) { 'a' => 'enviado', 'b' => 'enviado', 'c' => 'fallido' }\nenvíos: 1 2 3 0"
    pistas: ['`express.raw({ type: "*/*" })` en la ruta. Comprueba la firma **antes** de `JSON.parse`.', 'Apunta el `id` en `estado` como `pendiente` antes de encolar: eso reconoce los repetidos.', 'Un solo obrero: `trabajando ??= obrero();`. Si falla y quedan intentos, vuelve a ponerla al final; al vaciarse, `trabajando = null`.']
    bien: '¡Reto superado! Avisos falsos fuera, repetidos ignorados y ni un correo de más.'
---
## Lo que ya sabes

```fichas
- ['Recibir', 'Archivos con límites y avisos con firma.']
- ['Guardar', 'Los bytes, fuera del servidor.']
- ['Trabajar después', 'Colas, reintentos y tareas que se pueden repetir.']
- ['A su hora', 'Cron con zona, sin solaparse ni duplicarse.']
```

## El reto

El recorrido más común de una tienda: te avisan de un pago y envías un correo. Tres cosas saldrán mal, y las tres a la vez: un impostor, un aviso repetido y un servicio de correo que se cae.

## Llévalo más lejos

- Guarda la cola en SQLite para que sobreviva a un reinicio.
- Añade esperas crecientes entre intentos.
- Programa cada noche un resumen de los fallidos.

## En resumen

- Apunta, responde y trabaja.
- Todo llegará repetido: que no importe.
- Lo que viene de fuera se comprueba.
