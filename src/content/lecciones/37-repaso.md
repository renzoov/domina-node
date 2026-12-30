---
minutos: 15
intro: 'Cuatro diagnósticos rápidos. Y un reto que reúne media sección: una caché que protege a tu base de mil peticiones a la vez.'
resumen: 'Repaso de rendimiento en Node.js: medir, perfilar, memoria, caché, copias y cortacircuitos, con un reto: una caché que junta peticiones iguales.'
ejercicios:
  - id: sintoma
    tipo: elige
    enunciado: 'CPU al 100 % en un núcleo, y **todas** las rutas lentas a la vez. ¿Qué buscas?'
    opciones: ['Una consulta sin índice', 'Algo que calcula en el hilo: perfil de CPU', 'Una fuga de memoria']
    correcta: 1
    bien: 'Si el hilo está ocupado, nadie pasa.'
    mal: 'Una consulta lenta solo frena su ruta, y con la CPU tranquila.'
  - id: orden
    tipo: orden
    rotulo: 'Ponlo en orden'
    enunciado: 'La portada no aguanta. ¿Qué pruebas, de más barato a más caro?'
    pasos: ['Medir y mirar dónde se va el tiempo', 'Un `Cache-Control` y una CDN', 'Arreglar la consulta o el bucle que pesa', 'Más copias de tu programa', 'Repartir la base de datos']
    bien: 'Cada paso cuesta más que el anterior. Muchas webs no pasan del tercero.'
    mal: 'Añadir máquinas es caro, y no arregla una consulta sin índice.'
  - id: memoria
    tipo: elige
    enunciado: 'El contenedor muere con código 137 cada pocas horas. ¿Cuál es el primer paso?'
    opciones: ['Subirle la memoria', 'Mirar si los valles de la memoria suben con el tiempo', 'Reiniciarlo cada hora']
    correcta: 1
    bien: 'Si suben, es una fuga, y con más memoria solo tardará más.'
    mal: '¿Cómo distingues «necesita más» de «no suelta»?'
  - id: copias
    tipo: elige
    enunciado: 'De 2 a 8 copias, y va igual de lento. ¿Qué es lo más probable?'
    opciones: ['Node no escala', 'El límite está en algo común: la base', 'Faltan otras 8']
    correcta: 1
    bien: 'Y ahora recibe cuatro veces más conexiones.'
    mal: '¿Qué comparten las ocho?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** Escribe `crearCache(cargar, { fresco, viejo, ahora })`, que devuelve `leer(clave)`. Hasta `fresco` ms, da la copia. Hasta `fresco + viejo`, da la copia **al momento** y la renueva por detrás. Después, o si no hay, espera a `cargar(clave)`. Si llegan varias iguales a la vez, `cargar` se llama **una vez**. Si al renovar por detrás falla, se queda la vieja sin lanzar. Si falla sin copia, se lanza y no se guarda nada. `ahora()` da la hora.'
    inicio: |
      function crearCache(cargar, { fresco, viejo, ahora }) {
        return async (clave) => cargar(clave);
      }
    solucion: |
      function crearCache(cargar, { fresco, viejo, ahora }) {
        const copias = new Map();
        const enCurso = new Map();
        const pedir = (clave) => {
          if (!enCurso.has(clave)) {
            enCurso.set(clave, (async () => {
              try {
                const valor = await cargar(clave);
                copias.set(clave, { valor, desde: ahora() });
                return valor;
              } finally {
                enCurso.delete(clave);
              }
            })());
          }
          return enCurso.get(clave);
        };
        return async (clave) => {
          const copia = copias.get(clave);
          const edad = copia ? ahora() - copia.desde : Infinity;
          if (edad < fresco) return copia.valor;
          if (edad < fresco + viejo) {
            pedir(clave).catch(() => {});
            return copia.valor;
          }
          return pedir(clave);
        };
      }
    prueba: |
      let t = 0, n = 0, falla = false; const pausa = (ms) => new Promise((s) => setTimeout(s, ms));
      const leer = crearCache(async (k) => { const v = `${k}${++n}`; await pausa(10); if (falla) throw new Error('base caída'); return v; }, { fresco: 100, viejo: 200, ahora: () => t });
      console.log('juntas', (await Promise.all([leer('a'), leer('a'), leer('a'), leer('b')])).join(' '), n);
      t = 99; console.log('fresca', await leer('a'), n); t = 100; console.log('vieja', await leer('a'), await leer('a'), n); await pausa(30); console.log('renovada', await leer('a'), n);
      falla = true; t = 250; console.log('falla detrás', await leer('a')); await pausa(30); console.log('sigue', await leer('a')); await pausa(30);
      t = 400; for (const k of ['a', 'z']) console.log(k, await leer(k).catch((e) => e.message)); falla = false; console.log('vuelve', (await leer('z'))[0]);
    salida: "juntas a1 a1 a1 b2 2\nfresca a1 2\nvieja a1 a1 3\nrenovada a3 3\nfalla detrás a3\nsigue a3\na base caída\nz base caída\nvuelve z"
    pistas: ['Dos `Map`: uno con las copias y otro con las **promesas** en curso.', 'Si ya hay una promesa para esa clave, devuélvela en lugar de llamar otra vez.', 'Quítala en un `finally`, también si falla.', 'Al renovar por detrás no la esperes, pero ponle un `.catch`: si no, un fallo tumbaría el proceso.']
    bien: 'Es `stale-while-revalidate` hecho a mano, y además protege a la base de la avalancha. Le falta un tope de entradas: ya sabes ponerlo.'
---
## Lo que ya sabes

- Medir, cambiar **una** cosa, medir.
- Cerca del límite, la espera se dispara: deja margen.
- Un gráfico de llama enseña lo que calcula; una traza, lo que espera.
- Una fuga es algo de larga vida que sujeta algo de vida corta.
- La mejor petición es la que no llega.
- Una copia que no guarda nada se puede sustituir.
- Límite de tiempo, reintento, cortacircuitos y reserva.

## El reto

El peor momento de una caché es cuando **caduca**: mil personas descubren a la vez que no hay copia y las mil van a la base. Con las promesas en curso, va una y las otras 999 esperan esa respuesta.

## Llévalo más lejos

1. Añade el tope de la LRU de 37.3.
2. Suma un poco de azar a `fresco` para que mil claves no caduquen en el mismo segundo.
3. ¿Qué cambia si hay cuatro copias de tu programa? ¿Cuántas veces se llama a `cargar`?

## En resumen

- Rápido es una consecuencia: de medir y de quitar trabajo.
- Que falle una pieza no puede tumbar las demás.
- Tu programa está listo. Falta lo último: **ponerlo en internet** y poder cambiarlo sin miedo.
