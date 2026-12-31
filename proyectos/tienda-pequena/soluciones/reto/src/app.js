import path from 'node:path';
import express from 'express';
import { z } from 'zod';
import { anadir, daCarrito, leeCarrito, poner, ver } from './carrito.js';
import { euros } from './euros.js';
import { SinExistencias, pedir, verPedido } from './pedidos.js';

const raiz = path.join(import.meta.dirname, '..');
const Unidades = z.coerce.number().int().min(1).max(99);
const Cantidad = z.coerce.number().int().min(0).max(99);
const Datos = z.object({
  nombre: z.string('Escribe tu nombre').trim().min(1, 'Escribe tu nombre').max(100),
  correo: z.string('Escribe un correo').trim().toLowerCase()
    .pipe(z.email('Ese correo no parece válido')),
  direccion: z.string('Escribe la dirección').trim()
    .min(5, 'Escribe la dirección completa').max(300),
});

/** «Lámpara» → «lampara» */
const llano = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** «12,50» → 1250, o null si no se entiende */
const aCentimos = (t) => (/^\d+([.,]\d{1,2})?$/.test(t) ? Math.round(Number(t.replace(',', '.')) * 100) : null);

export function crearApp({ db }) {
  const app = express();
  app.set('views', path.join(raiz, 'views'));
  app.set('view engine', 'pug');
  app.use(express.static(path.join(raiz, 'public')));
  app.locals.euros = euros;                 // todas las vistas la tienen
  const producto = (slug) => db.prepare('SELECT * FROM productos WHERE slug = ?').get(slug);

  const formulario = express.urlencoded();
  app.use(leeCarrito, (req, res, next) => {
    res.locals.cuantos = ver(db, req.carrito).cuantos;
    next();
  });

  app.get('/', (req, res) => {
    const busca = String(req.query.busca ?? '').trim(), hasta = String(req.query.hasta ?? '').trim();
    const maximo = aCentimos(hasta), palabras = llano(busca);
    const productos = db.prepare('SELECT * FROM productos ORDER BY nombre').all()
      .filter((p) => llano(`${p.nombre} ${p.descripcion}`).includes(palabras))
      .filter((p) => maximo === null || p.precio <= maximo);
    res.render('catalogo', { productos, busca, hasta });
  });
  app.get('/productos/:slug', (req, res, next) => {
    const p = producto(req.params.slug);
    p ? res.render('producto', { p }) : next();
  });

  const enseña = (req, res, mas = {}) => res.render('carrito', {
    ...ver(db, req.carrito), valores: {}, errores: {}, aviso: null, ...mas,
  });
  app.get('/carrito', (req, res) => enseña(req, res));
  app.post('/carrito', formulario, (req, res) => {
    const p = producto(String(req.body?.producto));
    const n = Unidades.safeParse(req.body?.cantidad ?? 1);
    if (!p || !n.success) return res.status(400).render('mensaje', { titulo: 'Eso no se puede añadir' });
    if (!p.hay) return res.status(409).render('mensaje', { titulo: 'Está agotado' });
    anadir(db, daCarrito(req, res), p.slug, n.data);
    res.redirect(303, '/carrito');
  });
  app.post('/carrito/:slug', formulario, (req, res, next) => {
    const p = producto(req.params.slug);
    const n = Cantidad.safeParse(req.body?.cantidad || undefined);  // «» no es 0
    if (!p) return next();
    if (!n.success) return res.status(400).render('mensaje', { titulo: 'Escribe una cantidad entre 0 y 99' });
    if (req.carrito) poner(db, req.carrito, p.slug, n.data);
    res.redirect(303, '/carrito');
  });

  app.post('/pedidos', formulario, (req, res) => {
    const r = Datos.safeParse(req.body ?? {});
    if (!r.success) {
      const errores = z.flattenError(r.error).fieldErrors;
      return enseña(req, res.status(400), { valores: req.body ?? {}, errores });
    }
    try {
      const id = pedir(db, req.carrito, r.data);
      if (!id) return res.redirect(303, '/carrito');
      res.redirect(303, `/pedidos/${id}`);
    } catch (error) {
      if (!(error instanceof SinExistencias)) throw error;
      enseña(req, res.status(409), { valores: req.body, aviso: error.message });
    }
  });
  app.get('/pedidos/:id', (req, res, next) => {
    const pedido = verPedido(db, req.params.id);
    if (!pedido) return next();
    res.set('Cache-Control', 'no-store').render('pedido', { pedido });
  });

  app.use((req, res) => res.status(404).render('mensaje', { titulo: 'No está aquí' }));
  return app;
}
