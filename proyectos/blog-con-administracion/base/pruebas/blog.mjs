// Un blog con tres artículos (uno en borrador) y una persona que lo administra.
import { cierto, enCarpeta, trae } from './ayuda.mjs';
import { con, rellena } from './web.mjs';
export const CLAVE = 'girasol amarillo', CORREO = 'ana@blog.local';
let huella;
export const blog = (usa, llena = true) => enCarpeta(async (subidas) => {
  const [crearApp, crearDatos, guardar] = await Promise.all([trae('src/app.js', 'crearApp'), trae('src/datos.js', 'crearDatos'), trae('src/claves.js', 'guardar')]), datos = crearDatos(); huella ??= await guardar(CLAVE);
  if (llena) { for (const [titulo, cuerpo] of [['Primer viaje', 'Fui al mar.\n\nHacía viento.'], ['Pan en casa', 'Harina, agua y sal.'], ['Secreto a medias', 'Nadie debe leerlo.']]) datos.guardar({ titulo, cuerpo }); datos.publicar(1); datos.publicar(2); }
  return con(crearApp({ datos, admin: { correo: CORREO, huella }, secreto: 'solo-para-probar', subidas }), (v, otro) => usa(v, { datos, otro, subidas }));
});
export async function entra(v, campos = {}) { const r = await rellena(v, '/entrar', '/entrar', { correo: CORREO, clave: CLAVE, ...campos }); return r; }
export const dentro = async (v) => { const r = await entra(v); cierto(r.estado === 303, `Al entrar con la contraseña buena se espera un 303, y sale ${r.estado}`); };
