---
minutos: 14
intro: Ya sabes repartir trabajo entre procesos e hilos. Ahora, a poner cuatro a contar primos.
resumen: Autoevaluación y reto sobre procesos e hilos en Node.js, con spawn, señales, worker threads, transferencia de memoria y grupos.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Cómo pasas a otro programa el nombre de archivo que escribió una persona?'
    opciones: ['``exec(`cat ${nombre}`)``', '`execFile("cat", [nombre])`', 'Con `eval`']
    correcta: 1
    bien: 'Sin terminal de por medio, el texto es solo texto.'
    mal: 'Eso permitiría ejecutar cualquier cosa.'
  - id: p2
    tipo: elige
    enunciado: '¿Qué señal envía tu plataforma para pedirte que termines?'
    opciones: ['`SIGKILL`', '`SIGTERM`', '`SIGINT`']
    correcta: 1
    bien: 'Y si no respondes, después llega `SIGKILL`.'
    mal: '`SIGINT` es Ctrl+C, y `SIGKILL` no pide nada.'
  - id: p3
    tipo: elige
    enunciado: 'Envías 500 MB a un worker y no los vuelves a usar. ¿Cómo?'
    opciones: ['`postMessage(b)`', '`postMessage(b, [b])`', 'Convertidos en JSON']
    correcta: 1
    bien: 'Cambian de dueño sin copiarse.'
    mal: 'Eso copia medio giga.'
  - id: p4
    tipo: elige
    enunciado: 'Una consulta a la base de datos tarda 2 segundos. ¿Ayuda un worker?'
    opciones: ['Sí', 'No']
    correcta: 1
    bien: 'Es una espera: tu hilo ya está libre.'
    mal: '¿Quién trabaja durante esos 2 segundos?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: contar primos en equipo.** Reparte los números del 1 al `hasta` entre `cuantos` workers y suma lo que cuente cada uno. `contar.mjs` recibe `{ desde, hasta }`, los dos incluidos. No dejes huecos ni repitas números.'
    archivos: { contar.mjs: "import { parentPort, workerData } from 'node:worker_threads';\n\nlet total = 0;\nfor (let n = Math.max(2, workerData.desde); n <= workerData.hasta; n++) {\n  let primo = true;\n  for (let i = 2; i * i <= n; i++) if (n % i === 0) { primo = false; break; }\n  if (primo) total++;\n}\nparentPort.postMessage(total);\n" }
    inicio: |
      import { Worker } from 'node:worker_threads';
      import { once } from 'node:events';

      async function primos(hasta, cuantos) {
        const w = new Worker('./contar.mjs', { workerData: { desde: 1, hasta } });
        const [total] = await once(w, 'message');
        return { total, workers: 1 };
      }
    solucion: |
      import { Worker } from 'node:worker_threads';
      import { once } from 'node:events';

      async function primos(hasta, cuantos) {
        const parte = Math.ceil(hasta / cuantos);
        const cuentas = await Promise.all(Array.from({ length: cuantos }, async (_, i) => {
          const w = new Worker('./contar.mjs', {
            workerData: { desde: i * parte + 1, hasta: Math.min((i + 1) * parte, hasta) },
          });
          const [n] = await once(w, 'message');
          return n;
        }));
        return { total: cuentas.reduce((a, b) => a + b, 0), workers: cuentas.length };
      }
    prueba: |
      console.log(await primos(200000, 4));
      console.log(await primos(100, 3));
    salida: "{ total: 17984, workers: 4 }\n{ total: 25, workers: 3 }"
    pistas: ['Cada worker se ocupa de un tramo de `Math.ceil(hasta / cuantos)` números.', 'El tramo `i` va de `i * parte + 1` a `(i + 1) * parte`, sin pasar de `hasta`.', 'Lánzalos juntos con `Promise.all` y suma sus respuestas con `reduce`.']
    bien: '¡Reto superado! Prueba con diez millones en tu computadora y mira todos los núcleos trabajar.'
---
## Lo que ya sabes

```fichas
- ['Procesos', '`spawn`, `fork`, mensajes, señales y códigos.']
- ['Hilos', 'Workers, transferencia y un grupo con cola.']
- ['Decidir', 'Esperar, calcular o aislar.']
```

## El reto

Entre 1 y 200 000 hay 17 984 primos. Cuatro workers, un tramo cada uno:

```texto reparto
worker 1:       1 …  50 000
worker 2:  50 001 … 100 000
worker 3: 100 001 … 150 000
worker 4: 150 001 … 200 000
```

El error más común está en los bordes: un número contado dos veces, o ninguno.

## Llévalo más lejos

- El último tramo tarda más, porque los números grandes cuestan más. Reparte tramos pequeños con un grupo.
- Mide con 1, 2, 4 y 8 workers y dibuja el resultado.
- Cancela todo si alguien pulsa Ctrl+C.
