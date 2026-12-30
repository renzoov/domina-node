---
minutos: 14
intro: Datos, plantilla, HTML. Tres motores que se leen distinto y piensan igual. Es momento de hacer una web completa.
resumen: 'Autoevaluación y reto de motores de plantillas en Express: EJS, Pug y Handlebars, layouts, escape de datos y formularios con errores.'
ejercicios:
  - id: p1
    tipo: elige
    enunciado: 'Muestras un comentario escrito por otra persona. ¿Qué usas?'
    opciones: ['`<%- c %>`', '`{{{c}}}`', '`p= c`']
    correcta: 2
    bien: 'Es Pug, y el igual escapa.'
    mal: 'Dos de las tres dejan pasar etiquetas.'
  - id: p2
    tipo: elige
    enunciado: '`Failed to lookup view "inicio" in views directory "/srv/views"`. ¿Qué miras?'
    opciones: ['La carpeta de `views` y si arrancaste Node desde otro sitio', 'El puerto', 'La versión de Node']
    correcta: 0
    bien: 'El mensaje dice justo dónde buscó.'
    mal: 'Lee la última parte del mensaje.'
  - id: p3
    tipo: elige
    enunciado: 'Un formulario se guarda bien. ¿Qué respondes?'
    opciones: ['200 con la página', '303 a la lista', '204']
    correcta: 1
    bien: 'Así recargar no lo envía otra vez.'
    mal: '¿Qué pasa si la persona recarga?'
  - id: p4
    tipo: elige
    enunciado: '¿Dónde pones «quién está conectado» para que lo vean todas las vistas?'
    opciones: ['`app.locals`', '`res.locals`', 'Una variable global']
    correcta: 1
    bien: 'Es de esta petición, no de todos.'
    mal: 'Eso lo vería todo el mundo a la vez.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: un libro de visitas.** Con las vistas que ya están escritas: `GET /` dibuja `inicio` con `mensajes`, `valores` y `errores`. `POST /` valida `nombre` (1 a 20 letras) y `texto` (1 a 100), sin espacios sobrantes. Con errores: **400**, la misma vista, lo que la persona escribió y `errores` con `true` en cada campo malo. Si va bien: el mensaje nuevo va **el primero** y redirige con **303** a `/`. Nada de lo escrito debe ejecutarse.'
    archivos: { 'views/inicio.ejs': "<h1>Visitas: <%= mensajes.length %></h1>\n<form method=\"post\"><input name=\"nombre\" value=\"<%= valores.nombre ?? '' %>\"<% if (errores.nombre) { %> class=\"mal\"<% } %>><input name=\"texto\" value=\"<%= valores.texto ?? '' %>\"<% if (errores.texto) { %> class=\"mal\"<% } %>></form>\n<% for (const m of mensajes) { -%>\n<%- include('mensaje', m) %>\n<% } -%>\n", 'views/mensaje.ejs': "<p><b><%= nombre %></b> <%= texto %></p>" }
    inicio: |
      import express from 'express';
      import path from 'node:path';

      const mensajes = [];
      const app = express();

      app.listen(3000);
    solucion: |
      import express from 'express';
      import path from 'node:path';

      const mensajes = [];
      const app = express();
      app.set('views', path.join(import.meta.dirname, 'views'));
      app.set('view engine', 'ejs');
      app.use(express.urlencoded());

      const mal = (texto, max) => texto.length < 1 || texto.length > max;

      app.get('/', (req, res) => res.render('inicio', { mensajes, valores: {}, errores: {} }));

      app.post('/', (req, res) => {
        const nombre = String(req.body?.nombre ?? '').trim();
        const texto = String(req.body?.texto ?? '').trim();

        const errores = {};
        if (mal(nombre, 20)) errores.nombre = true;
        if (mal(texto, 100)) errores.texto = true;

        if (Object.keys(errores).length) {
          return res.status(400).render('inicio', { mensajes, valores: { nombre, texto }, errores });
        }
        mensajes.unshift({ nombre, texto });
        res.redirect(303, '/');
      });

      app.listen(3000);
    prueba: |
      await new Promise((r) => setTimeout(r, 30));
      const envia = async (datos) => { const r = await fetch('http://localhost:3000', { method: 'POST', body: new URLSearchParams(datos), redirect: 'manual' }); console.log(r.status, r.headers.get('location') ?? (await r.text()).split('\n')[1]); };
      await envia({ nombre: 'Ana', texto: '' });
      await envia({ nombre: ' Ana ', texto: '¡Qué bonito!' });
      await envia({ nombre: 'Luis', texto: '<script>alert(1)</script>' });
      console.log((await (await fetch('http://localhost:3000')).text()).split('\n').filter((l) => /<p>|<h1>/.test(l)).join('\n'));
      process.exit();
    salida: "400 <form method=\"post\"><input name=\"nombre\" value=\"Ana\"><input name=\"texto\" value=\"\" class=\"mal\"></form>\n303 /\n303 /\n<h1>Visitas: 2</h1>\n<p><b>Luis</b> &lt;script&gt;alert(1)&lt;/script&gt;</p>\n<p><b>Ana</b> ¡Qué bonito!</p>"
    pistas: ['Conecta EJS (`views` y `view engine`) y añade `express.urlencoded()`.', 'Limpia primero: `String(req.body?.nombre ?? "").trim()`. Después llena un objeto `errores` solo con los campos malos.', 'Con errores, `res.status(400).render("inicio", { mensajes, valores, errores })`. Si no, `mensajes.unshift(…)` y `res.redirect(303, "/")`.']
    bien: '¡Reto superado! Una web entera, sin una línea de JavaScript en el navegador.'
---
## Lo que ya sabes

```fichas
- ['Conectar', '`views`, `view engine` y `res.render`.']
- ['Escribir', 'EJS, Pug o Handlebars, con partes y *layouts*.']
- ['Proteger', 'Escapar siempre lo que escribió otra persona.']
- ['Conversar', 'Formularios que explican y redirigen.']
```

## El reto

Un libro de visitas como los de los años noventa, pero bien hecho. Las vistas ya están; te toca el servidor. Fíjate en qué datos piden antes de empezar.

## Llévalo más lejos

- Escribe las mismas vistas en Pug o en Handlebars sin tocar las rutas.
- Añade un «Gracias, Ana» después de guardar, usando un código en la dirección.
- Pagina los mensajes de diez en diez.

## En resumen

- La ruta prepara los datos; la vista solo los enseña.
- Escapa al mostrar.
- Error: misma página. Éxito: redirección.
