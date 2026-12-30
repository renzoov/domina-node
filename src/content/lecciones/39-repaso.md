---
minutos: 15
intro: 'El último repaso de la línea. Cuatro decisiones y el reto que lo junta todo: de unas filas sueltas a un reporte que se entiende.'
resumen: 'Repaso de reportes en Node.js: datos con SQL, PDF, gráficos, Excel, colas y permisos, con un reto final: convertir ventas en un resumen que cuadra.'
ejercicios:
  - id: herramienta
    tipo: elige
    enunciado: 'Un certificado con el diseño exacto que ya existe en HTML, veinte al día. ¿Con qué?'
    opciones: ['PDFKit, colocando cada punto', 'Un navegador sin ventana', 'Excel']
    correcta: 1
    bien: 'El diseño ya está hecho, y veinte al día no justifican repetirlo.'
    mal: '¿Qué tienes ya, y cuántos hay que hacer?'
  - id: cuadra
    tipo: elige
    enunciado: 'El total del PDF y el del Excel difieren en 3 céntimos. ¿Dónde miras primero?'
    opciones: ['En la letra del PDF', 'En si uno suma valores ya redondeados', 'En la zona horaria']
    correcta: 1
    bien: 'Suma céntimos enteros, una vez, y que los dos usen ese total.'
    mal: 'Céntimos sueltos, no pedidos enteros.'
  - id: vias
    tipo: orden
    rotulo: 'Ponlo en orden'
    enunciado: '¿En qué orden construyes un reporte nuevo?'
    pasos: ['Escribir la pregunta que contesta', 'La consulta, con sus pruebas', 'El resumen en palabras', 'El gráfico y la tabla', 'El archivo, los permisos y el envío']
    bien: 'El formato es lo último. Si los datos están mal, un PDF bonito solo lo empeora.'
    mal: '¿De qué sirve el diseño si aún no sabes qué dice?'
  - id: vacio
    tipo: elige
    enunciado: 'El reporte semanal sale sin ninguna venta. ¿Qué envías?'
    opciones: ['Nada', 'El reporte, diciendo que no hubo ventas', 'Un error']
    correcta: 1
    bien: 'El silencio no distingue «no hubo ventas» de «se rompió el envío».'
    mal: 'Si no llega nada, ¿qué piensa quien lo espera?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** Escribe `reporte(ventas, { desde, meses })`. `ventas` es `[{ fecha: ''AAAA-MM-DD'', producto, centimos }]` y `desde`, `''AAAA-MM''`. Devuelve: `meses`, con **todos** los del periodo como `[mes, centimos]`, también los vacíos; `productos`, `[nombre, centimos, parte]` de más a menos (si empatan, por nombre), con los que pasen del tercero juntos en `Otros` al final, y `parte` en porcentaje entero, de forma que **sumen 100**: redondea hacia abajo y reparte lo que falte, de uno en uno, a los de mayor resto (si empatan, al primero); `total`; y `titulo`: `Sin ventas`, o `<mejor producto>: <parte> % de <total> €`, con el total en euros, dos decimales, coma y sin separar los miles. Lo que quede fuera del periodo no cuenta.'
    inicio: |
      function reporte(ventas, { desde, meses }) {
        return { meses: [], productos: [], total: 0, titulo: '' };
      }
    solucion: |
      function calendario(desde, cuantos) {
        const [a, m] = desde.split('-').map(Number);
        return Array.from({ length: cuantos }, (_, i) => new Date(Date.UTC(a, m - 1 + i, 1)).toISOString().slice(0, 7));
      }

      const sumar = (filas) => filas.reduce((t, f) => t + f.centimos, 0);

      function repartir(valores, total) {
        const exactas = valores.map((v) => (v * 100) / total);
        const partes = exactas.map(Math.floor);
        const falta = 100 - partes.reduce((a, b) => a + b, 0);
        const porResto = exactas.map((x, i) => [x - partes[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
        for (const [, i] of porResto.slice(0, falta)) partes[i]++;
        return partes;
      }

      function reporte(ventas, { desde, meses }) {
        const periodo = calendario(desde, meses);
        const dentro = ventas.filter((v) => periodo.includes(v.fecha.slice(0, 7)));
        const total = sumar(dentro);
        const porMes = Map.groupBy(dentro, (v) => v.fecha.slice(0, 7));
        const orden = [...Map.groupBy(dentro, (v) => v.producto)]
          .map(([nombre, filas]) => [nombre, sumar(filas)])
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
        const productos = orden.slice(0, 3);
        if (orden.length > 3) productos.push(['Otros', orden.slice(3).reduce((t, [, c]) => t + c, 0)]);
        const partes = total ? repartir(productos.map(([, c]) => c), total) : [];
        return {
          meses: periodo.map((m) => [m, sumar(porMes.get(m) ?? [])]),
          productos: productos.map(([n, c], i) => [n, c, partes[i]]),
          total,
          titulo: total ? `${productos[0][0]}: ${partes[0]} % de ${(total / 100).toFixed(2).replace('.', ',')} €` : 'Sin ventas',
        };
      }
    prueba: |
      const v = (fecha, producto, centimos) => ({ fecha, producto, centimos });
      const r = reporte([v('2025-11-30', 'Pan', 999999), v('2025-12-31', 'Pan', 40000), v('2026-02-01', 'Tarta', 40000), v('2026-02-28', 'Cruasán', 30050), v('2025-12-01', 'Té', 5000), v('2026-02-10', 'Café', 4950), v('2026-03-01', 'Pan', 1)], { desde: '2025-12', meses: 3 });
      console.log(r); console.log(r.productos.reduce((t, p) => t + p[2], 0), r.meses.reduce((t, m) => t + m[1], 0) === r.total);
      console.log(reporte([v('2026-01-05', 'A', 1), v('2026-01-05', 'B', 1), v('2026-01-05', 'C', 1)], { desde: '2026-01', meses: 1 }).productos, reporte([], { desde: '2026-01', meses: 2 }));
    salida: "{\n  meses: [ [ '2025-12', 45000 ], [ '2026-01', 0 ], [ '2026-02', 75000 ] ],\n  productos: [\n    [ 'Pan', 40000, 34 ],\n    [ 'Tarta', 40000, 33 ],\n    [ 'Cruasán', 30050, 25 ],\n    [ 'Otros', 9950, 8 ]\n  ],\n  total: 120000,\n  titulo: 'Pan: 34 % de 1200,00 €'\n}\n100 true\n[ [ 'A', 1, 34 ], [ 'B', 1, 33 ], [ 'C', 1, 33 ] ] {\n  meses: [ [ '2026-01', 0 ], [ '2026-02', 0 ] ],\n  productos: [],\n  total: 0,\n  titulo: 'Sin ventas'\n}"
    pistas: ['Primero el calendario: `new Date(Date.UTC(a, m - 1 + i, 1))` pasa solo de diciembre a enero.', 'Filtra por el periodo **antes** de sumar nada: así todo cuadra.', 'Reparto: la parte exacta, su entero hacia abajo, y lo que falta hasta 100 para los de mayor resto.', 'Sin ventas, no dividas entre 0.']
    bien: 'Meses completos, un «Otros», porcentajes que suman 100 y un título que contesta. Ponle un SVG y pdfmake, y es un reporte de verdad.'
---
## Lo que ya sabes

- Primero la pregunta; arriba, la respuesta.
- Que sume la base, con el calendario completo y en su zona horaria.
- pdfmake para reportes, el navegador para diseños que ya existen, PDFKit para el milímetro.
- Cada hoja se entiende sola.
- Barras para comparar, línea para el tiempo, y desde cero.
- Excel con tipos, fórmulas y gráficos vivos.
- Lo pesado, en la cola; lo privado, con permiso al pedir y al descargar.

## El reto

Los porcentajes que suman 101 son la queja más antigua de los reportes. El reparto que has escrito es el que se usa para dar escaños en muchas elecciones: se llama método del **resto mayor**.

## Llévalo más lejos

1. Pinta `productos` con la función `barras` de 39.7.
2. Llévalo a un PDF con tu `tabla` de 39.3, y a un Excel con las mismas columnas.
3. Añade la comparación con los mismos meses del año anterior.

## Final de línea

Empezaste la primera línea preguntando qué era Node. Ahora sabes escribir una aplicación, probarla, vigilarla, defenderla, hacerla rápida, ponerla en internet y contar lo que pasa dentro.

Lo que sigue no está en ninguna lección: elige algo que **tú** necesites, constrúyelo pequeño y ponlo a funcionar. Todo lo demás se aprende manteniéndolo.
