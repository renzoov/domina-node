import path from 'node:path';
import express from 'express';

const raiz = path.join(import.meta.dirname, '..');

export async function crearApp({ datos, admin, secreto, subidas }) {
  const app = express();
  app.set('views', path.join(raiz, 'views'));
  app.set('view engine', 'ejs');
  app.use(express.static(path.join(raiz, 'public')));
  // Lo que está en app.locals lo ven todas las plantillas: <%= fecha(a.publicado) %>
  app.locals.fecha = (ms) => new Date(ms).toLocaleDateString('es', { dateStyle: 'long' });

  app.get('/', (req, res) => {
    res.render('portada', { titulo: 'Mi blog', articulos: datos.publicados() });
  });

  app.get('/articulos/:slug', (req, res, next) => {
    const a = datos.porSlug(req.params.slug);
    if (!a?.publicado) return next();               // un borrador no existe para los demás
    res.render('articulo', { titulo: a.titulo, a });
  });

  app.use((req, res) => res.status(404).render('404', { titulo: 'No está aquí' }));
  return app;
}
