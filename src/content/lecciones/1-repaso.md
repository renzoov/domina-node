---
minutos: 10
intro: Ya puedes escribir, ejecutar y arreglar un programa de Node. Compruébalo.
resumen: Autoevaluación de los primeros pasos con Node.js y reto final, un programa de consola que resume una lista de gastos.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Dónde van las opciones de Node, como `--watch`?'
    opciones: ['Después del archivo', 'Antes del archivo', 'En `package.json`']
    correcta: 1
    bien: '`node --watch app.mjs`.'
    mal: 'Después del archivo, serían datos para tu programa.'
  - id: p2
    tipo: elige
    enunciado: 'En la pila de un error, ¿qué línea miras primero?'
    opciones: ['La última', 'La primera que nombra un archivo tuyo', 'La que dice `node:internal`']
    correcta: 1
    bien: 'Ahí ocurrió el fallo.'
    mal: 'Las de `node:internal` son código de Node.'
  - id: p3
    tipo: elige
    enunciado: '`process.env.TOPE` vale `"10"`. ¿Cuánto da `process.env.TOPE + 5`?'
    opciones: ['15', '105', '`NaN`']
    correcta: 1
    bien: 'Texto más número une los dos como texto.'
    mal: 'Las variables de entorno son textos.'
  - id: p4
    tipo: elige
    enunciado: '¿Qué hace Node con los tipos de un archivo `.ts`?'
    opciones: ['Los comprueba', 'Los borra', 'Los guarda en otro archivo']
    correcta: 1
    bien: 'Para comprobarlos necesitas `tsc`.'
    mal: 'Recuerda: `const edad: number = "treinta"` se ejecuta sin avisos.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: el resumen de gastos.** El programa recibe pares como `pan=3`. Suma los importes válidos, avisa de los que no lo son con `console.log("Ignorado:", dato)` y escribe el total al final.'
    args: ['pan=3', 'luz=40', 'regalo', 'cine=doce', 'taxi=7']
    inicio: |
      const datos = process.argv.slice(2);

      // recorre los datos
    solucion: |
      const datos = process.argv.slice(2);
      let total = 0;

      for (const dato of datos) {
        const [nombre, importe] = dato.split('=');
        const numero = Number(importe);
        if (!nombre || Number.isNaN(numero)) console.log('Ignorado:', dato);
        else total += numero;
      }

      console.log('Total:', total);
    salida: "Ignorado: regalo\nIgnorado: cine=doce\nTotal: 50"
    pistas: ['Separa cada dato con `dato.split("=")`.', 'Convierte la segunda parte con `Number` y revisa si es válida con `Number.isNaN`.', 'Suma si es válido; si no, escribe `Ignorado:` y el dato. El total va fuera del bucle.']
    bien: '¡Reto superado! Recibe datos, los revisa y responde: es un programa de verdad.'
---
## Lo que ya sabes

```fichas
- ['Ejecutar', '`node archivo.mjs`, con las opciones antes del archivo.']
- ['Recibir datos', '`process.argv.slice(2)` y `process.env`. Siempre son textos.']
- ['Leer un error', 'Qué pasó, dónde y cómo llegó ahí.']
```

## El reto

El editor de la derecha ejecuta esto:

```sh terminal
$ node gastos.mjs pan=3 luz=40 regalo cine=doce taxi=7
```

`regalo` no tiene importe y `doce` no es un número. Un buen programa no se rompe por eso: lo dice y sigue.

## Llévalo más lejos

En tu computadora, guárdalo como `gastos.mjs` y agrégale dos cosas:

- Un tope en la variable `TOPE`. Si el total lo supera, escribe un aviso con `console.error` y deja el código de salida en 1.
- Un mensaje de uso cuando no llega ningún dato.
