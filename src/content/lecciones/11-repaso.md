---
minutos: 12
intro: Ya sabes qué pone Express y qué pone Node. Vamos a comprobarlo con un servidor completo.
resumen: Autoevaluación y reto de la sección Express desde cero, con rutas, respuestas, archivos estáticos y configuración en Express 5.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Qué hace `app.listen(3000)` por dentro?'
    opciones: ['Crea un servidor de `node:http` y le entrega `app`', 'Arranca un proceso nuevo', 'Conecta con internet']
    correcta: 0
    bien: 'Debajo siempre está Node.'
    mal: '`app` es una función `(req, res)`. ¿Quién la llama?'
  - id: p2
    tipo: elige
    enunciado: 'Envías `res.status(404)` y nada más. ¿Qué pasa?'
    opciones: ['Llega un 404', 'La petición queda esperando', 'Express lanza un error']
    correcta: 1
    bien: '`status` prepara, pero no responde.'
    mal: '¿Quién terminó la respuesta?'
  - id: p3
    tipo: elige
    enunciado: 'Una ruta y un archivo de `static` tienen la misma dirección. ¿Cuál gana?'
    opciones: ['Siempre el archivo', 'Siempre la ruta', 'El que esté escrito antes']
    correcta: 2
    bien: 'Express recorre todo en orden.'
    mal: 'No hay prioridades: hay una lista.'
  - id: p4
    tipo: elige
    enunciado: '¿Dónde guardas el nombre de quien hizo **esta** petición?'
    opciones: ['En `app.locals`', 'En `res.locals`', 'En una variable global']
    correcta: 1
    bien: 'Vive solo lo que dura la petición.'
    mal: 'Eso lo comparten todas las visitas a la vez.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: una tienda diminuta.** Sin `X-Powered-By`: `GET /` envía `publico/index.html`; `GET /productos` da la lista en JSON, y con `?max=5` solo los de ese precio o menos; `GET /productos/:id` da uno o un **404** con `{ "error": "No existe" }`; `GET /tienda` redirige a `/` con un **301**.'
    archivos: { 'publico/index.html': "<h1>La tienda</h1>\n" }
    inicio: |
      import express from 'express';
      import path from 'node:path';

      const productos = [
        { id: 1, nombre: 'pan', precio: 2 },
        { id: 2, nombre: 'queso', precio: 9 },
        { id: 3, nombre: 'té', precio: 4 },
      ];

      const app = express();

      app.listen(3000);
    solucion: |
      import express from 'express';
      import path from 'node:path';

      const productos = [
        { id: 1, nombre: 'pan', precio: 2 },
        { id: 2, nombre: 'queso', precio: 9 },
        { id: 3, nombre: 'té', precio: 4 },
      ];

      const app = express();
      app.disable('x-powered-by');
      app.use(express.static(path.join(import.meta.dirname, 'publico')));

      app.get('/productos', (req, res) => {
        const max = Number(req.query.max ?? Infinity);
        res.json(productos.filter((p) => p.precio <= max));
      });

      app.get('/productos/:id', (req, res) => {
        const producto = productos.find((p) => p.id === Number(req.params.id));
        if (!producto) return res.status(404).json({ error: 'No existe' });
        res.json(producto);
      });

      app.get('/tienda', (req, res) => res.redirect(301, '/'));

      app.listen(3000);
    prueba: |
      await new Promise((r) => setTimeout(r, 30));
      for (const ruta of ['/', '/productos', '/productos?max=5', '/productos/2', '/productos/9', '/tienda']) {
        const r = await fetch('http://localhost:3000' + ruta, { redirect: 'manual' });
        const texto = r.status === 301 ? '→ ' + r.headers.get('location') : (await r.text()).trim();
        console.log(r.status, r.headers.get('x-powered-by'), texto);
      }
      process.exit();
    salida: "200 null <h1>La tienda</h1>\n200 null [{\"id\":1,\"nombre\":\"pan\",\"precio\":2},{\"id\":2,\"nombre\":\"queso\",\"precio\":9},{\"id\":3,\"nombre\":\"té\",\"precio\":4}]\n200 null [{\"id\":1,\"nombre\":\"pan\",\"precio\":2},{\"id\":3,\"nombre\":\"té\",\"precio\":4}]\n200 null {\"id\":2,\"nombre\":\"queso\",\"precio\":9}\n404 null {\"error\":\"No existe\"}\n301 null → /"
    pistas: ['Empieza por `app.disable("x-powered-by")` y `express.static` con una ruta completa.', 'La consulta y los parámetros llegan como texto: conviértelos con `Number`. Si no hay `max`, usa `Infinity`.', 'En el 404 no olvides `return`. La redirección: `res.redirect(301, "/")`.']
    bien: '¡Reto superado! Con `node:http` eran unas ochenta líneas.'
---
## Lo que ya sabes

```fichas
- ['Crear', '`express()`, rutas y `listen`.']
- ['Leer', '`params`, `query` y `body`, sobre el `req` de Node.']
- ['Responder', '`json`, `sendFile`, `redirect` y un solo final.']
- ['Ajustar', '`NODE_ENV`, `trust proxy` y archivos estáticos.']
```

## El reto

Vas a escribir una tienda diminuta: una página, un catálogo con filtro, una ficha y una redirección. No necesitas nada que no hayas visto en esta sección.

Antes de escribir, decide **en qué orden** van las líneas.

## Llévalo más lejos

- Añade `GET /productos/:id/foto`, que envíe una imagen de la carpeta `fotos`.
- Haz que `?max=barato` responda 400 en lugar de una lista vacía.
- Pon el puerto en una variable de entorno y arráncalo con `NODE_ENV=production`.

## En resumen

- Express recorre una lista en orden y para en quien responde.
- Una petición, una respuesta.
- Lo público, en su propia carpeta.
