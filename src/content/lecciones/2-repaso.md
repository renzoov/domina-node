---
minutos: 10
intro: Ya sabes qué pasa dentro de Node cuando tu programa parece no hacer nada. Vamos a comprobarlo.
resumen: Autoevaluación y reto sobre el event loop de Node.js, las colas de nextTick y promesas, el grupo de hilos y los bloqueos.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Qué pieza ejecuta tu JavaScript?'
    opciones: ['libuv', 'V8', 'El grupo de hilos']
    correcta: 1
    bien: 'Y libuv se ocupa de esperar.'
    mal: 'Es la misma que usa Chrome.'
  - id: p2
    tipo: elige
    enunciado: '10 000 conexiones abiertas sin enviar nada. ¿Cuántos hilos ocupan en Node?'
    opciones: ['10 000', '4', 'Ninguno más']
    correcta: 2
    bien: 'El sistema operativo avisa si alguna trae datos.'
    mal: 'La red no usa el grupo de hilos.'
  - id: p3
    tipo: elige
    enunciado: '¿Qué deja pasar a las demás peticiones durante un cálculo largo?'
    opciones: ['`await cede()` con `setImmediate`', 'Poner `async`', '`process.nextTick`']
    correcta: 0
    bien: 'Deja girar el bucle antes de seguir.'
    mal: '`async` no suelta el hilo, y `nextTick` se cuela por delante.'
  - id: p4
    tipo: orden
    rotulo: Sé el event loop
    enunciado: 'Ordena la salida.'
    codigo: |
      fs.readFile('notas.txt', () => {
        setTimeout(() => console.log('A'), 0);
        setImmediate(() => console.log('B'));
        Promise.resolve().then(() => console.log('C'));
        console.log('D');
      });
      console.log('E');
    pasos: ['`E`', '`D`', '`C`', '`B`', '`A`']
    bien: '¡Perfecto! Ya piensas como el event loop.'
    mal: 'El archivo tarda. ¿Qué se escribe mientras tanto?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: el vigilante.** Escribe `trabajar(tareas)`: ejecuta cada función de la lista en orden y cede el turno entre una y otra, para que los latidos se cuelen.'
    inicio: |
      async function trabajar(tareas) {
        for (const tarea of tareas) tarea();
      }
    solucion: |
      import { setImmediate as cede } from 'node:timers/promises';

      async function trabajar(tareas) {
        for (const tarea of tareas) {
          tarea();
          await cede();
        }
      }
    prueba: |
      let latidos = 0;
      const latir = () => { if (latidos < 2) { latidos++; console.log('latido'); setImmediate(latir); } };
      setImmediate(latir);
      await trabajar([() => console.log('uno'), () => console.log('dos'), () => console.log('tres')]);
      console.log('fin');
    salida: "uno\nlatido\ndos\nlatido\ntres\nfin"
    pistas: ['Después de cada tarea hay que dejar girar el bucle.', 'Importa `setImmediate` desde `node:timers/promises`.', 'Dentro del `for`: `tarea(); await cede();`']
    bien: '¡Reto superado! Con ese patrón se procesan listas enormes sin congelar un servidor.'
---
## Lo que ya sabes

```fichas
- ['Esperar no ocupa', 'Miles de esperas caben en un hilo.']
- ['Trabajar sí', 'Mientras tu función corre, nadie más avanza.']
- ['Hay un orden', 'Código, `nextTick`, promesas y la siguiente fase.']
```

## El reto

Tienes una lista de tareas pesadas y un servidor que no puede quedarse mudo. Entre tarea y tarea, suelta el hilo.

## Llévalo más lejos

- Mide cuánto tarda cada tarea con `performance.now()` y avisa si alguna pasa de 50 ms.
- Cede solo cuando hayan pasado 10 ms desde la última vez. Así no pagas una vuelta completa por cada tarea diminuta.
