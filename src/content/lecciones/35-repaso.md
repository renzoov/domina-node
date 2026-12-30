---
minutos: 15
intro: 'Cuatro momentos de guardia, y un reto: con los datos en bruto de una mañana, encuentra tú qué ruta va mal y desde qué versión.'
resumen: 'Repaso de observación en Node.js: registros, métricas, trazas, errores y salud, con un reto: analizar los registros de una mañana y encontrar la versión culpable.'
ejercicios:
  - id: herramienta
    tipo: elige
    enunciado: 'Quieres saber si **hoy** se tarda más que la semana pasada. ¿Dónde miras?'
    opciones: ['En los registros', 'En las métricas', 'En una traza']
    correcta: 1
    bien: 'Una tendencia es un número en el tiempo.'
    mal: '¿Cuál de las tres se dibuja como una línea a lo largo de los días?'
  - id: dato
    tipo: elige
    enunciado: '¿Dónde pones el identificador del usuario?'
    opciones: ['En la etiqueta de una métrica', 'En los registros y las trazas', 'En ninguna parte']
    correcta: 1
    bien: 'Allí cada línea es un caso. En una métrica, cada usuario sería una serie nueva.'
    mal: 'Recuerda qué pasaba con las etiquetas de muchos valores.'
  - id: camino
    tipo: orden
    rotulo: 'Ponlo en orden'
    enunciado: 'Del aviso a la causa. ¿En qué orden usas lo que tienes?'
    pasos: ['Métrica: el p99 de `/pedidos` se triplicó a las 11:00', 'Traza: el tiempo se va en el servicio de envíos', 'Registro: «tarifa no encontrada, se calcula de nuevo»', 'Corregir, y mirar otra vez la métrica']
    bien: 'Qué, dónde y por qué. Y comprobar que se arregló.'
    mal: 'De lo general a lo concreto.'
  - id: salud
    tipo: elige
    enunciado: 'El proveedor de correo no responde. ¿Qué debe decir `/listo`?'
    opciones: ['503: falta una pieza', '200: se puede atender, y los correos esperan en la cola', 'Nada']
    correcta: 1
    bien: 'Un servicio secundario no debe apagar el principal.'
    mal: '¿Se puede seguir usando la web sin enviar correos ahora mismo?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** Cada línea es `{ ruta, version, estado, ms }`. Escribe `informe(texto)`: agrupa por `ruta` y `version`, y da `{ ruta, version, total, errores, p95 }`, con `errores` como porcentaje entero de respuestas 5xx y `p95` como en 35.4. Orden: por ruta y, dentro, por versión (son textos; compara con `localeCompare` numérico). Ignora las líneas que no sean JSON y la ruta `/vivo`. Después, `culpables(filas)`: las que tienen más de un 5 % de errores **y** al menos el doble que la versión anterior de su ruta (o que no tienen anterior).'
    inicio: |
      function informe(texto) {
        return [];
      }

      function culpables(filas) {
        return [];
      }
    solucion: |
      const compara = (a, b) => a.localeCompare(b, 'es', { numeric: true });

      function informe(texto) {
        const lineas = texto.split('\n').flatMap((l) => {
          try { return [JSON.parse(l)]; } catch { return []; }
        }).filter((l) => l.ruta !== '/vivo');
        const grupos = Map.groupBy(lineas, (l) => `${l.ruta} ${l.version}`);
        return [...grupos.values()].map((g) => {
          const ms = g.map((l) => l.ms).sort((a, b) => a - b);
          return {
            ruta: g[0].ruta, version: g[0].version, total: g.length,
            errores: Math.round((100 * g.filter((l) => l.estado >= 500).length) / g.length),
            p95: ms[Math.ceil(0.95 * ms.length) - 1],
          };
        }).sort((a, b) => compara(a.ruta, b.ruta) || compara(a.version, b.version));
      }

      function culpables(filas) {
        return filas.filter((f, i) => {
          const antes = filas[i - 1]?.ruta === f.ruta ? filas[i - 1] : undefined;
          return f.errores > 5 && (!antes || f.errores >= antes.errores * 2);
        });
      }
    prueba: |
      const l = [], pon = (n, ruta, version, f) => { for (let i = 0; i < n; i++) l.push(JSON.stringify({ ruta, version, ...f(i) })); };
      pon(20, '/pedidos', '1.10.0', (i) => ({ estado: i % 5 ? 201 : 500, ms: 100 + i })); pon(40, '/pedidos', '1.9.0', (i) => ({ estado: i ? 201 : 500, ms: 50 + i }));
      pon(10, '/notas', '1.9.0', (i) => ({ estado: i > 7 ? 503 : 200, ms: 10 })); pon(10, '/notas', '1.10.0', (i) => ({ estado: i > 7 ? 503 : 404, ms: i === 3 ? 900 : 12 }));
      pon(99, '/vivo', '1.10.0', () => ({ estado: 500, ms: 1 })); l.splice(3, 0, '(node:1) Warning: algo', '');
      const filas = informe(l.join('\n')); console.table(filas); console.log(culpables(filas).map((f) => `${f.ruta} ${f.version}`));
    salida: "┌─────────┬────────────┬──────────┬───────┬─────────┬─────┐\n│ (index) │ ruta       │ version  │ total │ errores │ p95 │\n├─────────┼────────────┼──────────┼───────┼─────────┼─────┤\n│ 0       │ '/notas'   │ '1.9.0'  │ 10    │ 20      │ 10  │\n│ 1       │ '/notas'   │ '1.10.0' │ 10    │ 20      │ 900 │\n│ 2       │ '/pedidos' │ '1.9.0'  │ 40    │ 3       │ 87  │\n│ 3       │ '/pedidos' │ '1.10.0' │ 20    │ 20      │ 118 │\n└─────────┴────────────┴──────────┴───────┴─────────┴─────┘\n[ '/notas 1.9.0', '/pedidos 1.10.0' ]"
    pistas: ['`Map.groupBy` con la clave `ruta versión` hace casi todo.', '`''1.10.0''` va después de `''1.9.0''`: `a.localeCompare(b, ''es'', { numeric: true })`.', 'Como las filas ya están ordenadas, la versión anterior es `filas[i - 1]`, si es de la misma ruta.', 'Un 404 no es un error tuyo: cuenta desde 500.']
    bien: '`/notas` ya fallaba en la primera versión que ves: es un problema viejo, y la 1.10.0 no lo empeoró. `/pedidos` se rompió con la 1.10.0: vuelve atrás **esa**.'
---
## Lo que ya sabes

- Depurar es **partir por la mitad**, con o sin inspector.
- Registros con campos, y un **identificador** que une los de una petición.
- Métricas para saber **que** pasa; trazas, para saber **dónde**; registros, para saber **por qué**.
- Percentiles, no medias; etiquetas, con pocos valores.
- Un problema, un aviso. Y primero se vuelve atrás.
- Vivo y listo son preguntas distintas.

## El reto

Es lo que hace por dentro cualquier panel de observación. La parte interesante es `culpables`: un 20 % de errores no significa lo mismo si ya estaba ayer que si llegó con la última versión.

## Llévalo más lejos

1. Añade el p50. ¿Qué ruta lo tiene bien y el p95 mal?
2. Si una versión tiene solo 3 peticiones, un fallo es el 33 %. Pide un mínimo antes de acusar.
3. Haz que lea de la entrada estándar y úsalo así: `cat registros.txt | node informe.mjs`.

## En resumen

- Si no lo puedes ver, no lo puedes arreglar.
- Cada dato, en su sitio.
- Ya sabes qué ocurre en tu servidor. Ahora, a que nadie haga en él lo que no debe: **seguridad**.
