import { cierto, trae } from './ayuda.mjs';
import { con } from './web.mjs';
export const tienda = async (usa) => { const [crearApp, abrirDatos] = await Promise.all([trae('src/app.js', 'crearApp'), trae('src/datos.js', 'abrirDatos')]), db = abrirDatos(); return con(crearApp({ db }), (v, otro) => usa(v, { db, otro, hay: (s) => db.prepare('SELECT hay FROM productos WHERE slug = ?').get(s).hay })); };
export const llena = async (v, cosas) => { for (const [producto, cantidad] of Object.entries(cosas)) { const r = await v.envia('/carrito', { producto, cantidad }); cierto(r.estado === 303, `Añadir ${producto} responde ${r.estado}, y se espera 303`); } };
/** El texto, con los espacios normales: Intl separa el € con uno que no se parte */
export const texto = (r) => r.texto.replaceAll('\u00a0', ' ').replaceAll('&nbsp;', ' ');
