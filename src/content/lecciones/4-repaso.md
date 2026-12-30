---
minutos: 12
intro: Esperar, avisar, cancelar y limitar. Con esas cuatro cosas se construye casi todo en Node.
resumen: Autoevaluación y reto de asincronía en Node.js, con promesas, EventEmitter, cancelación, límites y errores sin atrapar.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Cuál deja que **un fallo no detenga** al resto y te cuenta cada resultado?'
    opciones: ['`Promise.all`', '`Promise.allSettled`', '`Promise.race`']
    correcta: 1
    bien: 'Espera a todas, vayan bien o mal.'
    mal: '`all` se rinde con el primer error y `race` se queda con la primera que responda.'
  - id: p2
    tipo: elige
    enunciado: 'Un emisor lanza `error` y nadie escucha. ¿Qué pasa?'
    opciones: ['Nada', 'El programa se cierra', 'Se guarda']
    correcta: 1
    bien: 'Es el único evento con ese comportamiento.'
    mal: '`error` es un evento especial.'
  - id: p3
    tipo: elige
    enunciado: '¿Qué vale `await once(em, "x")` tras `em.emit("x", 1, 2)`?'
    opciones: ['`1`', '`[1, 2]`', '`{ x: 1 }`']
    correcta: 1
    bien: 'Una lista con todos los datos emitidos.'
    mal: 'Un evento puede llevar varios datos.'
  - id: p4
    tipo: detective
    enunciado: 'Debe revisar **de uno en uno**, pero lanza todos a la vez. ¿Qué línea hay que cambiar?'
    codigo: |
      async function revisarTodo(lista) {
        lista.forEach(async (x) => {
          await revisar(x);
        });
        console.log('todo revisado');
      }
    linea: 2
    bien: '`forEach` ignora las promesas. Usa `for (const x of lista)`.'
    mal: 'El `await` está bien puesto. ¿Quién no lo espera?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: la cola de trabajos.** Completa la clase: `agregar(tarea)` guarda y ejecuta como máximo `limite` a la vez; emite `hecha` con cada resultado, `fallo` con cada mensaje de error y `vacia` cuando no queda nada.'
    inicio: |
      import { EventEmitter } from 'node:events';

      class Cola extends EventEmitter {
        constructor(limite) {
          super();
          this.limite = limite;
          this.pendientes = [];
          this.enMarcha = 0;
        }

        agregar(tarea) {
          this.pendientes.push(tarea);
          this.seguir();
        }

        seguir() {
          // mientras haya sitio y pendientes, ejecuta
        }
      }
    solucion: |
      import { EventEmitter } from 'node:events';

      class Cola extends EventEmitter {
        constructor(limite) {
          super();
          this.limite = limite;
          this.pendientes = [];
          this.enMarcha = 0;
        }

        agregar(tarea) {
          this.pendientes.push(tarea);
          this.seguir();
        }

        seguir() {
          while (this.enMarcha < this.limite && this.pendientes.length) {
            this.ejecutar(this.pendientes.shift());
          }
        }

        async ejecutar(tarea) {
          this.enMarcha++;
          try {
            this.emit('hecha', await tarea());
          } catch (error) {
            this.emit('fallo', error.message);
          }
          this.enMarcha--;
          if (!this.enMarcha && !this.pendientes.length) this.emit('vacia');
          this.seguir();
        }
      }
    prueba: |
      let ahora = 0, maximo = 0;
      const cola = new Cola(2);
      cola.on('hecha', (r) => console.log('hecha:', r));
      cola.on('fallo', (m) => console.log('fallo:', m));
      cola.on('vacia', () => console.log('vacía, máximo a la vez:', maximo));
      const trabajo = (nombre, ms, mal) => async () => { maximo = Math.max(maximo, ++ahora); await new Promise((s) => setTimeout(s, ms)); ahora--; if (mal) throw new Error(nombre); return nombre; };
      cola.agregar(trabajo('A', 100));
      cola.agregar(trabajo('B', 250, true));
      cola.agregar(trabajo('C', 50));
      cola.agregar(trabajo('D', 300));
    salida: "hecha: A\nhecha: C\nfallo: B\nhecha: D\nvacía, máximo a la vez: 2"
    pistas: ['En `seguir`, un `while`: si `enMarcha` es menor que `limite` y hay pendientes, saca una con `shift()` y ejecútala.', 'Crea un método `async ejecutar(tarea)` que sume a `enMarcha`, espere dentro de un `try/catch` y emita lo que corresponda.', 'Al terminar: resta, emite `vacia` si no queda nada y llama otra vez a `seguir()`.']
    bien: '¡Reto superado! Acabas de escribir el corazón de muchas bibliotecas de colas.'
---
## Lo que ya sabes

```fichas
- ['Esperar', '`await`, `Promise.all` y `timers/promises`.']
- ['Avisar', '`EventEmitter`, `once` y `on`.']
- ['Controlar', 'Señales para cancelar y obreros para limitar.']
```

## El reto

Una cola de trabajos junta toda la sección. Así debe repartirse el tiempo con un límite de dos:

```tiempos
total: 500
dura: 8000
carriles:
  - { nombre: 'Lugar 1', barras: [[0, 100, 'A', 1], [100, 150, 'C', 1], [150, 450, 'D', 1]] }
  - { nombre: 'Lugar 2', barras: [[0, 250, 'B (falla)', 3]] }
notas:
  - [0, 'A y B empiezan juntas. C y D esperan.']
  - [100, 'A termina: su lugar lo toma C.']
  - [150, 'C termina: entra D.']
  - [250, 'B falla. La cola avisa y no se detiene.']
  - [450, 'D termina. No queda nada: `vacia`.']
```

## Llévalo más lejos

- Agrega un método `detener()` que use un `AbortController`.
- Haz que las tareas que fallan se reintenten hasta tres veces.
