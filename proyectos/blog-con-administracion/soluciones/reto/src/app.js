import path from 'node:path';
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import session from 'express-session';
import multer from 'multer';
import { z } from 'zod';
import { comprobar, guardar } from './claves.js';

const raiz = path.join(import.meta.dirname, '..');

const Articulo = z.object({
  titulo: z.string('Escribe un título').trim()
    .min(1, 'Escribe un título').max(120, 'Máximo 120 letras'),
  cuerpo: z.string('Escribe algo').trim().min(1, 'Escribe algo'),
  etiquetas: z.string().default('').transform((t) => {
    const partes = t.toLowerCase().split(',').map((x) => x.trim());
    return [...new Set(partes.filter(Boolean))];
  }),
});

const Comentario = z.object({
  nombre: z.string('Escribe tu nombre').trim().min(1, 'Escribe tu nombre').max(60, 'Máximo 60 letras'),
  texto: z.string('Escribe algo').trim().min(1, 'Escribe algo').max(2000, 'Máximo 2000 letras'),
});

// Lo que dice el navegador del archivo se puede inventar. Los primeros bytes, no tanto
const FIRMAS = { png: '89504e47', jpg: 'ffd8ff' };
const tipoDe = (bytes) => {
  const inicio = bytes.toString('hex', 0, 4);
  return Object.keys(FIRMAS).find((t) => inicio.startsWith(FIRMAS[t]));
};

export async function crearApp({ datos, admin, secreto, subidas }) {
  const relleno = await guardar('nadie usa esta clave');
  await mkdir(subidas, { recursive: true });
  const app = express();
  app.set('views', path.join(raiz, 'views'));
  app.set('view engine', 'ejs');
  app.use(express.static(path.join(raiz, 'public')));
  // Lo que está en app.locals lo ven todas las plantillas: <%= fecha(a.publicado) %>
  app.locals.fecha = (ms) => new Date(ms).toLocaleDateString('es', { dateStyle: 'long' });
  app.use('/subidas', express.static(subidas));

  app.use(session({
    name: 'sid', secret: secreto, resave: false, saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: 'auto' },
  }));
  app.use((req, res, next) => {
    res.locals.dentro = Boolean(req.session.dentro);
    if (req.session.dentro) req.session.csrf ??= randomBytes(24).toString('hex');
    res.locals.csrf = req.session.csrf;
    next();
  });

  const formulario = express.urlencoded();
  const exigeSesion = (req, res, next) => {
    if (req.session.dentro) return next();
    res.redirect(303, '/entrar');
  };
  const csrf = (req, res, next) => {
    const trae = Buffer.from(String(req.body?._csrf ?? ''));
    const espera = Buffer.from(req.session.csrf ?? '');
    const vale = espera.length && trae.length === espera.length && timingSafeEqual(trae, espera);
    if (!vale) return res.status(403).send('Vuelve a abrir el formulario y envíalo otra vez.');
    next();
  };
  const escribe = [exigeSesion, formulario, csrf];

  app.get('/', (req, res) => {
    res.render('portada', { titulo: 'Mi blog', articulos: datos.publicados() });
  });

  app.get('/rss.xml', (req, res) => {
    const raizWeb = `${req.protocol}://${req.host}`;
    res.type('application/rss+xml').render('rss', { raiz: raizWeb, articulos: datos.publicados() });
  });

  app.get('/etiquetas/:etiqueta', (req, res) => {
    const { etiqueta } = req.params;
    res.render('portada', { titulo: `Artículos sobre ${etiqueta}`, articulos: datos.publicados({ etiqueta }) });
  });

  const publicado = (req, res, next) => {
    req.a = datos.porSlug(req.params.slug);
    next(req.a?.publicado ? undefined : 'route');   // un borrador no existe para los demás
  };
  const enseña = (res, a, mas = {}) => res.render('articulo', {
    titulo: a.titulo, a, comentarios: datos.comentarios(a.id),
    valores: {}, errores: {}, gracias: false, ...mas,
  });

  app.get('/articulos/:slug', publicado, (req, res) => {
    enseña(res, req.a, { gracias: req.query.gracias === '1' });
  });

  const pocos = rateLimit({
    windowMs: 60_000, limit: 5, legacyHeaders: false,
    message: 'Demasiados comentarios seguidos. Espera un minuto.',
  });
  app.post('/articulos/:slug/comentarios', pocos, publicado, formulario, (req, res) => {
    const r = Comentario.safeParse(req.body ?? {});
    if (!r.success) {
      const errores = z.flattenError(r.error).fieldErrors;
      return enseña(res.status(400), req.a, { valores: req.body ?? {}, errores });
    }
    datos.comentar(req.a.id, r.data);
    res.redirect(303, `/articulos/${req.a.slug}?gracias=1`);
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

  app.post('/salir', escribe, (req, res, next) => {
    req.session.destroy((error) => (error ? next(error) : res.clearCookie('sid').redirect(303, '/')));
  });

  // --- El panel ---
  app.get('/panel', exigeSesion, (req, res) => {
    const articulos = datos.todos(), pendientes = datos.pendientes();
    res.render('panel', { titulo: 'Panel', articulos, pendientes });
  });

  const editor = (res, valores, errores = {}) => {
    const titulo = valores.id ? 'Editar' : 'Nuevo artículo';
    res.render('editor', { titulo, valores, errores });
  };
  app.param('id', (req, res, next, id) => {
    req.a = /^\d+$/.test(id) ? datos.porId(Number(id)) : undefined;
    next(req.a ? undefined : 'route');
  });

  app.get('/panel/articulos/nuevo', exigeSesion, (req, res) => editor(res, {}));
  app.get('/panel/articulos/:id', exigeSesion, (req, res) => {
    editor(res, { ...req.a, etiquetas: req.a.etiquetas.join(', ') });
  });

  const guarda = (req, res) => {
    const r = Articulo.safeParse(req.body ?? {}), id = req.a?.id;
    if (!r.success) {
      const errores = z.flattenError(r.error).fieldErrors;
      return editor(res.status(400), { ...req.a, ...req.body, id }, errores);
    }
    const { id: hecho } = datos.guardar({ id, ...r.data });
    res.redirect(303, `/panel/articulos/${hecho}`);
  };
  app.post('/panel/articulos', escribe, guarda);
  app.post('/panel/articulos/:id', escribe, guarda);
  app.post('/panel/articulos/:id/publicar', escribe, (req, res) => {
    datos.publicar(req.a.id);
    res.redirect(303, '/panel');
  });
  app.post('/panel/articulos/:id/retirar', escribe, (req, res) => {
    datos.retirar(req.a.id);
    res.redirect(303, '/panel');
  });
  app.post('/panel/articulos/:id/borrar', escribe, (req, res) => {
    datos.borrar(req.a.id);
    res.redirect(303, '/panel');
  });

  // El cuerpo llega en partes: hasta que multer no lo lee, no hay _csrf que mirar
  const subida = multer({
    storage: multer.memoryStorage(), limits: { fileSize: 1024 ** 2, files: 1 },
  });
  const recibe = [exigeSesion, subida.single('imagen'), csrf];
  app.post('/panel/articulos/:id/imagen', recibe, async (req, res) => {
    const tipo = req.file && tipoDe(req.file.buffer);
    if (!tipo) return res.status(415).send('Solo imágenes PNG o JPEG');
    const nombre = `${randomUUID()}.${tipo}`;       // nunca el nombre que trae
    await writeFile(path.join(subidas, nombre), req.file.buffer);
    datos.ponerImagen(req.a.id, nombre);
    res.redirect(303, `/panel/articulos/${req.a.id}`);
  });

  app.post('/panel/comentarios/:cual/aprobar', escribe, (req, res) => {
    datos.aprobar(Number(req.params.cual));
    res.redirect(303, '/panel');
  });
  app.post('/panel/comentarios/:cual/borrar', escribe, (req, res) => {
    datos.borrarComentario(Number(req.params.cual));
    res.redirect(303, '/panel');
  });

  app.use((req, res) => res.status(404).render('404', { titulo: 'No está aquí' }));
  app.use((error, req, res, next) => {
    if (!(error instanceof multer.MulterError)) return next(error);
    res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).send('La imagen puede pesar 1 MB como mucho');
  });
  return app;
}
