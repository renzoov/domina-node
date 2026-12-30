---
minutos: 15
intro: 'Cuatro situaciones de un equipo real. Y un reto al revés: el código ya está escrito, y tú escribes las pruebas que descubren cuál está mal.'
resumen: 'Repaso de pruebas en Node.js: qué probar y con qué tamaño, dobles, tiempo y cobertura, con un reto: escribir las pruebas que descubren seis versiones rotas.'
ejercicios:
  - id: tamano
    tipo: elige
    enunciado: 'El cálculo del descuento tiene 14 casos. ¿Cómo los pruebas?'
    opciones: ['14 pruebas en el navegador', '14 filas en una tabla que llama a la función, y una prueba de la API que la usa', '14 peticiones a la API']
    correcta: 1
    bien: 'Los casos, donde es barato. Y una arriba, para saber que está conectado.'
    mal: '¿Dónde cuesta menos añadir el caso 15?'
  - id: rojo
    tipo: orden
    rotulo: 'Ponlo en orden'
    enunciado: 'Un cliente avisa de un error. ¿En qué orden trabajas?'
    pasos: ['Escribir una prueba que repita el error', 'Verla fallar, y por el motivo esperado', 'Corregir el código', 'Verla pasar, y con ella todas las demás']
    bien: 'Una prueba que nunca viste en rojo podría no estar probando nada.'
    mal: 'Si corriges primero, ¿cómo sabes que la prueba sirve?'
  - id: intermitente
    tipo: elige
    enunciado: 'Una prueba falla una de cada diez veces. ¿Qué haces hoy?'
    opciones: ['Añadir `retries: 3`', 'Apartarla con un aviso y una fecha, y buscar qué comparte o qué espera', 'Borrarla']
    correcta: 1
    bien: 'Mientras falle al azar, nadie creerá a las demás. Y puede ser un error de verdad.'
    mal: '¿Qué hace el equipo cuando se acostumbra a ver rojo?'
  - id: doble
    tipo: elige
    enunciado: '¿Qué **no** deberías sustituir por un doble?'
    opciones: ['El reloj', 'El servicio de pagos', 'La función que calcula el total del pedido']
    correcta: 2
    bien: 'Es tu código, es rápida y no sale de tu programa. Que se ejecute.'
    mal: '¿Cuál de los tres es tuyo?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** `paginar(lista, { pagina = 1, porPagina = 10 })` devuelve `{ datos, pagina, paginas }`. `pagina` se ajusta al intervalo de 1 a `paginas`, y una lista vacía tiene `paginas: 1`. No modifica la lista. Escribe `probar(paginar)`: lanza un error si la función está mal, y no lanza si está bien. Hay una correcta y **seis rotas**.'
    inicio: |
      import assert from 'node:assert/strict';

      const lista = (n) => Array.from({ length: n }, (_, i) => i + 1);

      function probar(paginar) {
        assert.deepEqual(paginar(lista(3), { porPagina: 2 }).datos, [1, 2]);
      }
    solucion: |
      import assert from 'node:assert/strict';

      const lista = (n) => Array.from({ length: n }, (_, i) => i + 1);

      function probar(paginar) {
        assert.deepEqual(paginar(lista(5), { pagina: 2, porPagina: 2 }), { datos: [3, 4], pagina: 2, paginas: 3 });
        assert.deepEqual(paginar(lista(5), { pagina: 3, porPagina: 2 }), { datos: [5], pagina: 3, paginas: 3 });
        assert.equal(paginar(lista(4), { porPagina: 2 }).paginas, 2);
        assert.deepEqual(paginar([], {}), { datos: [], pagina: 1, paginas: 1 });
        assert.equal(paginar(lista(5), { pagina: 99, porPagina: 2 }).pagina, 3);
        assert.equal(paginar(lista(5), { pagina: 0, porPagina: 2 }).pagina, 1);
        assert.equal(paginar(lista(25), {}).datos.length, 10);
        const original = lista(5);
        paginar(original, { pagina: 2, porPagina: 2 });
        assert.deepEqual(original, lista(5));
      }
    prueba: |
      const hacer = ({ total = (n, p) => Math.max(1, Math.ceil(n / p)), arriba = true, abajo = true, corta = (l, a, b) => l.slice(a, b), defecto = 10 } = {}) => (l, { pagina = 1, porPagina = defecto } = {}) => {
        const paginas = total(l.length, porPagina); if (arriba) pagina = Math.min(pagina, paginas); if (abajo) pagina = Math.max(pagina, 1);
        return { datos: corta(l, (pagina - 1) * porPagina, pagina * porPagina), pagina, paginas };
      };
      const versiones = {
        'la correcta': hacer(),
        'pierde la última página': hacer({ total: (n, p) => Math.max(1, Math.floor(n / p)) }),
        'inventa una página de más': hacer({ total: (n, p) => Math.floor(n / p) + 1 }),
        'lista vacía con 0 páginas': hacer({ total: (n, p) => Math.ceil(n / p), arriba: false }),
        'acepta la página 99': hacer({ arriba: false }),
        'acepta la página 0': hacer({ abajo: false }),
        'vacía la lista original': hacer({ corta: (l, a, b) => l.splice(a, b - a) }),
      };
      for (const [n, f] of Object.entries(versiones)) { let r = 'pasa'; try { probar(f); } catch (e) { r = e.code === 'ERR_ASSERTION' ? 'descubierta' : 'error raro: ' + e.message; } console.log(`${n}: ${r}`); }
    salida: "la correcta: pasa\npierde la última página: descubierta\ninventa una página de más: descubierta\nlista vacía con 0 páginas: descubierta\nacepta la página 99: descubierta\nacepta la página 0: descubierta\nvacía la lista original: descubierta"
    pistas: ['Piensa en los bordes: una lista que se reparte justa (4 de 2 en 2) y otra que no (5).', 'Comprueba el objeto entero, no solo `datos`. `paginas` también es una promesa.', 'Para la última: guarda la lista, llama a la función y compara la lista después.']
    bien: 'Ocho comprobaciones que descubren seis errores. Eso vale más que cualquier porcentaje.'
---
## Lo que ya sabes

- Preparar, actuar, comprobar; un nombre que diga la promesa.
- Se **dobla** lo de fuera y se ejecuta lo tuyo.
- El tiempo se finge, y toda promesa lleva `await`.
- La prueba que más rinde es la de la **API entera**, con sus cuatro casos.
- La base de datos, la de verdad, deshaciendo cada prueba.
- La cobertura enseña lo que falta. No mide lo que vale.

## El reto

Normalmente las pruebas se escriben para un código que crees correcto. Aquí sabes que seis están mal. Es el mejor entrenamiento que hay: pensar **cómo podría fallar esto** en vez de comprobar que funciona.

## Llévalo más lejos

1. Escribe una séptima versión rota que tus pruebas no descubran. Después, la prueba que la caza.
2. Toma una función de tu proyecto y estropéala de tres formas. ¿Cuántas ven tus pruebas?
3. Mide cuánto tardan todas. Busca la más lenta y pregúntate qué está esperando.

## En resumen

- Prueba lo que duele, en el tamaño más pequeño que lo descubra.
- Una prueba que nunca falló no ha demostrado nada.
- Con esta red puedes cambiar lo que quieras. Lo que aún no sabes es qué pasa ahí fuera, en producción: toca **observar**.
