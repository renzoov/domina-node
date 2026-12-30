---
minutos: 12
intro: Ya sabes cómo se arma un proyecto de Node por dentro. Ahora te toca ordenar uno.
resumen: Autoevaluación y reto de módulos y paquetes en Node.js, con ESM, CommonJS, package.json, versiones semánticas y dependencias.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Qué falta en `import { x } from "./caja"` dentro de un módulo ESM?'
    opciones: ['Nada', 'La terminación del archivo', 'La palabra `require`']
    correcta: 1
    bien: '`./caja.mjs` o `./caja.js`, completo.'
    mal: 'ESM no adivina nada en tus archivos.'
  - id: p2
    tipo: elige
    enunciado: '¿Qué archivo asegura que todo el equipo tenga las mismas versiones?'
    opciones: ['`package.json`', '`package-lock.json`', '`.gitignore`']
    correcta: 1
    bien: 'Uno pide rangos y el otro anota versiones exactas.'
    mal: '`package.json` solo pide un rango.'
  - id: p3
    tipo: elige
    enunciado: 'Node dice *Cannot find package "zod"*. ¿Qué haces?'
    opciones: ['Agregar `./`', '`npm install zod`', 'Cambiar a CommonJS']
    correcta: 1
    bien: '*Package* significa que no está instalado.'
    mal: 'Fíjate en la palabra: *package*, no *module*.'
  - id: p4
    tipo: elige
    enunciado: '`~1.4.2` acepta…'
    opciones: ['1.4.9', '1.5.0', '2.0.0']
    correcta: 0
    bien: 'La tilde solo deja subir el último número.'
    mal: '`~` es más estricto que `^`.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: el orden de instalación.** Dado un mapa de dependencias, escribe `orden(paquete)`: la lista de lo que hay que instalar, con cada dependencia **antes** que quien la usa y sin repetir.'
    inicio: |
      const necesita = {
        tienda: ['carrito', 'precios'],
        carrito: ['precios', 'fechas'],
        precios: ['moneda'],
        fechas: [],
        moneda: [],
      };

      function orden(paquete) {

      }
    solucion: |
      const necesita = {
        tienda: ['carrito', 'precios'],
        carrito: ['precios', 'fechas'],
        precios: ['moneda'],
        fechas: [],
        moneda: [],
      };

      function orden(paquete, hechos = new Set()) {
        for (const d of necesita[paquete]) {
          if (!hechos.has(d)) orden(d, hechos);
        }
        hechos.add(paquete);
        return [...hechos];
      }
    prueba: |
      const lista = orden('tienda');
      const bien = lista.every((p, i) => necesita[p].every((d) => lista.indexOf(d) !== -1 && lista.indexOf(d) < i));
      console.log(lista.length, bien ? 'en orden' : 'desordenado', 'y termina en', lista.at(-1));
      console.log(orden('precios').join(' → '));
    salida: "5 en orden y termina en tienda\nmoneda → precios"
    pistas: ['Para instalar un paquete, primero instala todo lo que necesita. La función puede llamarse a sí misma.', 'Guarda los ya instalados en un `Set` para no repetir, y pásalo en cada llamada.', 'Recorre `necesita[paquete]`, llama a `orden` con cada uno que falte y **después** agrega el paquete.']
    bien: '¡Reto superado! Así decide Node qué módulo se ejecuta primero.'
---
## Lo que ya sabes

```fichas
- ['Módulos', '`import` y `export`, con `./` y terminación.']
- ['Proyecto', '`package.json` pide y el *lockfile* fija.']
- ['Paquetes', 'Se buscan subiendo por `node_modules`.']
```

## El reto

Eres npm por un rato. Tienes este mapa y debes decidir el orden:

```vias
alto: 320
nodos:
  t: [14, 50, 'tienda']
  c: [40, 20, 'carrito']
  p: [58, 74, 'precios']
  f: [84, 20, 'fechas']
  m: [86, 74, 'moneda']
vias: [[t, c], [t, p], [c, p], [c, f], [p, m]]
pasos:
  - { on: [t], dice: '`tienda` necesita a `carrito` y a `precios`. No puede ir primero.' }
  - { tren: [c, p, 'necesita', 1], dice: '`carrito` también necesita a `precios`, que aparece dos veces en el mapa.' }
  - { on: [m, f], dice: '`moneda` y `fechas` no necesitan a nadie. Por ahí se empieza.' }
```

Hay más de un orden correcto. Tu solución vale si respeta las flechas.

## Llévalo más lejos

¿Qué pasa si `moneda` necesita a `tienda`? Es un ciclo. Haz que tu función lo detecte y escriba un mensaje claro.
