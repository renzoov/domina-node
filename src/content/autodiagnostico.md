## 1. Funciones que recuerdan

```predice
pregunta: '¿Qué escribe?'
codigo: |
  function contador() {
    let n = 0;
    return () => ++n;
  }
  const a = contador();
  const b = contador();
  a();
  a();
  console.log(a(), b());
opciones: ['3 1', '3 4', '1 1']
correcta: 0
porque: 'Cada llamada a `contador` crea su propia `n`, y la función que devuelve la recuerda. Si fallaste, repasa **clausuras** (*closures*).'
```

## 2. Copias y referencias

```predice
pregunta: '¿Qué escribe?'
codigo: |
  const original = { texto: 'pan', etiquetas: ['casa'] };
  const copia = { ...original, texto: 'leche' };
  copia.etiquetas.push('hoy');
  console.log(original.texto, original.etiquetas.length);
opciones: ['pan 1', 'leche 2', 'pan 2']
correcta: 2
porque: 'Los tres puntos copian solo el primer nivel: la lista de etiquetas es la misma en los dos objetos. Si fallaste, repasa **referencias** y **desestructuración**.'
```

## 3. Recorrer listas

```predice
pregunta: '¿Qué escribe?'
codigo: |
  const precios = [5, 20, 12];
  const total = precios
    .filter((p) => p > 10)
    .map((p) => p * 2)
    .reduce((suma, p) => suma + p, 0);
  console.log(total);
opciones: ['74', '64', '37']
correcta: 1
porque: 'Quedan 20 y 12, se duplican y suman 64. Si fallaste, repasa `map`, `filter` y `reduce`.'
```

## 4. Qué espera y qué no

```predice
pregunta: '¿En qué orden sale?'
codigo: |
  console.log('a');
  setTimeout(() => console.log('b'), 0);
  console.log('c');
opciones: ['a b c', 'a c b', 'b a c']
correcta: 1
porque: 'Aunque sean 0 ms, el temporizador espera a que termine el código que ya está corriendo. No te preocupes por el porqué exacto: es la sección 2.'
```

## 5. Promesas

```predice
pregunta: '¿Qué escribe?'
codigo: |
  async function precio() {
    return 5;
  }
  const p = precio();
  console.log(p instanceof Promise, await p);
opciones: ['false 5', 'true 5', 'true Promise']
correcta: 1
porque: 'Una función `async` devuelve siempre una promesa, y `await` saca el valor. Si fallaste, repasa **promesas** y `async/await`: las usarás en casi todas las lecciones.'
```

## 6. Errores en lo asíncrono

```predice
pregunta: '¿Qué escribe?'
codigo: |
  async function leer() {
    throw new Error('no se pudo');
  }
  try {
    await leer();
    console.log('leído');
  } catch (error) {
    console.log('atrapado:', error.message);
  }
opciones: ['leído', 'atrapado: no se pudo', 'El programa se detiene con un error']
correcta: 1
porque: 'Con `await`, el rechazo se convierte en un error que `catch` atrapa. Sin el `await`, se escaparía. Si fallaste, repasa `try/catch` con funciones `async`.'
```
