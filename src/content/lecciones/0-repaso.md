---
minutos: 6
intro: Cuatro preguntas y un reto para cerrar el viaje de 2009 a hoy.
resumen: Autoevaluación y reto de la historia de Node.js, desde el problema C10K hasta las versiones LTS de hoy.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Qué hace especial a Node frente a un servidor con un hilo por conexión?'
    opciones: ['Usa muchos más hilos', 'No se detiene mientras espera', 'No necesita memoria']
    correcta: 1
    bien: 'Encarga y sigue. Es la idea central de todo el curso.'
    mal: 'Recuerda en qué se les iba el tiempo a los servidores de 2009.'
  - id: p2
    tipo: elige
    enunciado: '¿De quién es Node hoy?'
    opciones: ['De Google', 'De Microsoft', 'De una fundación neutral']
    correcta: 2
    bien: 'De la OpenJS Foundation.'
    mal: 'La separación de io.js cambió justamente eso.'
  - id: p3
    tipo: elige
    enunciado: '¿Qué significan las siglas LTS para tu proyecto?'
    opciones: ['Arreglos asegurados durante años', 'La versión más nueva', 'Una versión de prueba']
    correcta: 0
    bien: '*Long-term support*: soporte largo.'
    mal: 'La más nueva es Current y la de prueba, Alpha.'
  - id: p4
    tipo: elige
    enunciado: 'Instalas un paquete y aparecen doce carpetas. ¿Por qué?'
    opciones: ['Es un virus', 'Son sus dependencias', 'npm se equivocó']
    correcta: 1
    bien: 'Cada paquete trae lo que necesita, y así en cadena.'
    mal: 'Recuerda lo que pasó con `left-pad`.'
  - id: reto
    tipo: orden
    enunciado: '**Reto:** arma la línea de tiempo completa, sin mirar.'
    pasos: ['El problema C10K', 'Google publica V8', 'Presentación de Node', 'Primera versión de npm', 'Nace io.js', 'Node 4 une los dos proyectos', 'Se anuncia Deno', 'Nace la OpenJS Foundation', 'Deno 2 acepta npm']
    bien: '¡Línea completa! De 1999 a 2024, en orden.'
    mal: 'Ese hecho ocurrió más tarde.'
---
## Lo que ya sabes

```hitos
hitos:
  - { fecha: '1999', titulo: 'C10K', texto: 'Diez mil clientes a la vez: el reto.' }
  - { fecha: '2009', titulo: 'Node', texto: 'Un hilo que no se queda esperando.' }
  - { fecha: '2010', titulo: 'npm', texto: 'Compartir código con una orden.' }
  - { fecha: '2015', titulo: 'Node 4', texto: 'La separación termina y empieza la LTS.' }
  - { fecha: '2019', titulo: 'OpenJS', texto: 'Una fundación neutral.' }
  - { fecha: '2026', titulo: 'Node 26 LTS', texto: 'La versión que usarás en este curso.' }
```

## Antes de seguir

Si alguna pregunta de la derecha te cuesta, vuelve a su lección: las respuestas están en los resúmenes.

Lo que viene es práctico. Instalarás Node, escribirás tu primer script y aprenderás a leer un error sin asustarte.
