---
minutos: 15
intro: Una subasta en directo. Todos ven la puja más alta, nadie puja de más y quien llega tarde se pone al día.
resumen: Autoevaluación y reto de tiempo real en Node.js, una subasta con WebSockets que valida pujas, difunde a todos y se cierra con orden.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: 'Barra de progreso de una tarea larga. ¿Qué eliges?'
    opciones: ['SSE', 'Socket.IO', 'Recargar']
    correcta: 0
    bien: 'Un solo sentido y HTTP normal.'
    mal: '¿Quién habla?'
  - id: p2
    tipo: elige
    enunciado: 'En una sala hay 30 personas y `wss.clients.size` dice 412. ¿Qué falta?'
    opciones: ['Más memoria', 'Ping y `terminate`', 'Redis']
    correcta: 1
    bien: 'Son conexiones muertas que nadie enterró.'
    mal: '¿Quién detecta a los que se fueron sin despedirse?'
  - id: p3
    tipo: elige
    enunciado: '¿Cuándo se comprueba si Ana puede borrar la nota 9?'
    opciones: ['En el saludo', 'En cada mensaje', 'En la página']
    correcta: 1
    bien: 'El saludo dice quién es, no qué puede hacer en cada momento.'
    mal: 'Entre el saludo y ese mensaje pueden pasar horas.'
  - id: p4
    tipo: elige
    enunciado: 'Dos copias del servidor y la mitad de las personas no ve los mensajes.'
    opciones: ['Falta un canal común', 'Falta CORS', 'Falta un ping']
    correcta: 0
    bien: 'Cada copia solo conoce a los suyos.'
    mal: 'Si depende de en qué copia caes…'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: la subasta.** Completa `crearSubasta(wss, { inicial, ms })`. Al conectar, envía `{ tipo: "estado", precio, de }` (`de` es `null` si nadie pujó). Mensaje `{ tipo: "pujar", de, precio }`: el precio debe ser un número entero **mayor** que el actual y `de`, un texto no vacío; si vale, difunde a todos `{ tipo: "puja", precio, de }`; si no, responde solo a esa persona `{ tipo: "error", codigo }` con `baja` (precio insuficiente) o `datos` (todo lo demás, incluido un JSON roto). Cada puja válida **reinicia** el plazo de `ms`. Cuando vence, difunde `{ tipo: "vendido", precio, de }` y cierra a todos con 1000; si nadie pujó, el plazo no empieza.'
    inicio: |
      import { WebSocketServer } from 'ws';

      function crearSubasta(wss, { inicial, ms }) {
      }
    solucion: |
      import { WebSocketServer } from 'ws';

      function crearSubasta(wss, { inicial, ms }) {
        let precio = inicial;
        let de = null;
        let reloj;

        const envia = (ws, dato) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(dato));
        const difunde = (dato) => { for (const ws of wss.clients) envia(ws, dato); };

        function vende() {
          difunde({ tipo: 'vendido', precio, de });
          for (const ws of wss.clients) ws.close(1000);
        }

        function puja(crudo) {
          let m;
          try { m = JSON.parse(crudo); } catch { return 'datos'; }
          const vale = m?.tipo === 'pujar' && Number.isInteger(m.precio) && typeof m.de === 'string' && m.de.trim();
          if (!vale) return 'datos';
          if (m.precio <= precio) return 'baja';
          ({ precio, de } = m);
          clearTimeout(reloj);
          reloj = setTimeout(vende, ms);
          difunde({ tipo: 'puja', precio, de });
        }

        wss.on('connection', (ws) => {
          envia(ws, { tipo: 'estado', precio, de });
          ws.on('message', (crudo) => {
            const codigo = puja(crudo);
            if (codigo) envia(ws, { tipo: 'error', codigo });
          });
        });
      }
    prueba: |
      const wss = new WebSocketServer({ port: 3000 }); crearSubasta(wss, { inicial: 100, ms: 150 });
      const espera = (n) => new Promise((r) => setTimeout(r, n)), oye = {};
      const abre = async (n) => { const ws = new WebSocket('ws://localhost:3000'); oye[n] = []; ws.onmessage = (e) => { const { tipo, codigo, precio, de } = JSON.parse(e.data); oye[n].push(codigo ?? `${tipo} ${precio} ${de}`); }; ws.onclose = (e) => oye[n].push('cierre ' + e.code); await new Promise((r) => { ws.onopen = r; }); return (x) => { ws.send(typeof x === 'string' ? x : JSON.stringify({ tipo: 'pujar', ...x })); return espera(25); }; };
      const ana = await abre('ana'), luis = await abre('luis'); await espera(25);
      await ana({ de: 'Ana', precio: 100 }); await ana({ de: 'Ana', precio: 120 }); await luis({ de: 'Luis', precio: '999' }); await luis('{{{'); await luis({ de: ' ', precio: 500 });
      await luis({ de: 'Luis', precio: 130 }); await espera(60); await abre('eva'); await espera(25); await ana({ de: 'Ana', precio: 131 }); await espera(90); console.log('sigue:', !oye.ana.some((x) => x.startsWith('vendido'))); await espera(140);
      for (const [n, l] of Object.entries(oye)) console.log(n + ':', l.join(' | ')); process.exit();
    salida: "sigue: true\nana: estado 100 null | baja | puja 120 Ana | puja 130 Luis | puja 131 Ana | vendido 131 Ana | cierre 1000\nluis: estado 100 null | puja 120 Ana | datos | datos | datos | puja 130 Luis | puja 131 Ana | vendido 131 Ana | cierre 1000\neva: estado 130 Luis | puja 131 Ana | vendido 131 Ana | cierre 1000"
    pistas: ['Tres variables para toda la subasta: `precio`, `de` y `reloj`. El estado se envía a cada quien al conectar.', 'Una función que revise la puja y devuelva el código del error, o nada si valió. Primero el JSON, luego los datos y al final el precio.', 'El plazo: `clearTimeout(reloj); reloj = setTimeout(vende, ms);` en cada puja válida.']
    bien: '¡Reto superado! Eva llegó tarde y vio el precio correcto desde el primer momento.'
---
## Lo que ya sabes

```fichas
- ['SSE', 'Una respuesta que no termina. Se reconecta sola.']
- ['WebSocket', 'Un saludo HTTP y después dos sentidos.']
- ['Socket.IO', 'Eventos, respuestas, salas y reconexión.']
- ['Lo que no perdona', 'Conexiones muertas, sesiones viejas, clientes lentos y copias que no se hablan.']
```

## El reto

Una subasta con `ws`. El servidor manda: la página solo propone. Fíjate en el detalle de quien llega tarde: el **estado completo** al conectar, y después solo los cambios. Es la forma de casi todas las aplicaciones en tiempo real.

## Llévalo más lejos

- Añade el tiempo que queda a cada aviso, y que la página lo cuente.
- Pon la sesión en el saludo y quita `de` del mensaje.
- Haz una versión con SSE para mirar y `fetch` para pujar. ¿Cuál quedó más sencilla?

## En resumen

- Estado al entrar y cambios después.
- El servidor decide; la página propone.
- El camino más simple que sirva.
