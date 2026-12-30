import path from 'node:path';
import express from 'express';
import session from 'express-session';
import { comprobar, guardar } from './claves.js';

const raiz = path.join(import.meta.dirname, '..');

export async function crearApp({ datos, admin, secreto, subidas }) {
  const relleno = await guardar('nadie usa esta clave');
  const app = express();
  app.set('views', path.join(raiz, 'views'));
  app.set('view engine', 'ejs');
  app.use(express.static(path.join(raiz, 'public')));
  // Lo que está en app.locals lo ven todas las plantillas: <%= fecha(a.publicado) %>
  app.locals.fecha = (ms) => new Date(ms).toLocaleDateString('es', { dateStyle: 'long' });

  app.use(session({
    name: 'sid', secret: secreto, resave: false, saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: 'auto' },
  }));
  app.use((req, res, next) => {
    res.locals.dentro = Boolean(req.session.dentro);
    next();
  });

  const formulario = express.urlencoded();
  const exigeSesion = (req, res, next) => {
    if (req.session.dentro) return next();
    res.redirect(303, '/entrar');
  };

  app.get('/', (req, res) => {
    res.render('portada', { titulo: 'Mi blog', articulos: datos.publicados() });
  });

  app.get('/articulos/:slug', (req, res, next) => {
    const a = datos.porSlug(req.params.slug);
    if (!a?.publicado) return next();               // un borrador no existe para los demás
    res.render('articulo', { titulo: a.titulo, a });
  });

  // --- Entrar y salir ---
  app.get('/entrar', (req, res) => {
    res.render('entrar', { titulo: 'Entrar', correo: '', error: null });
  });

  app.post('/entrar', formulario, async (req, res, next) => {
    const correo = String(req.body?.correo ?? '').trim().toLowerCase();
    const clave = String(req.body?.clave ?? '');
    const existe = correo === admin.correo;
    const vale = await comprobar(clave, existe ? admin.huella : relleno);  // siempre tarda igual
    if (!existe || !vale) {
      const error = 'El correo o la contraseña no coinciden';
      return res.status(401).render('entrar', { titulo: 'Entrar', correo, error });
    }
    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.dentro = true;
      res.redirect(303, '/panel');
    });
  });

  app.post('/salir', (req, res, next) => {
    req.session.destroy((error) => (error ? next(error) : res.clearCookie('sid').redirect(303, '/')));
  });

  // --- El panel ---
  app.get('/panel', exigeSesion, (req, res) => {
    res.render('panel', { titulo: 'Panel', articulos: datos.todos() });
  });

  app.use((req, res) => res.status(404).render('404', { titulo: 'No está aquí' }));
  return app;
}
