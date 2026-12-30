import { cierto, igual } from './ayuda.mjs';
import { CLAVE, CORREO, blog, dentro, entra } from './blog.mjs';
import { contiene, rellena } from './web.mjs';
export default [
  ['Sin entrar, el panel te lleva a `/entrar`', () => blog(async (v) => { const r = await v.pide('/panel'); igual([r.estado, r.a], [303, '/entrar']); })],
  ['Con la contraseña buena entras, y el panel enseña también los borradores', () => blog(async (v) => { await dentro(v); const r = await v.pide('/panel'); igual(r.estado, 200); contiene(r, 'Secreto a medias', 'Pan en casa'); })],
  ['Correo o contraseña malos: 401 y el mismo mensaje', () => blog(async (v) => { const a = await entra(v, { clave: 'otra' }), b = await entra(v, { correo: 'nadie@blog.local' }); igual([a.estado, b.estado], [401, 401]); igual(a.texto.replaceAll(CORREO, ''), b.texto.replaceAll('nadie@blog.local', ''), 'Las dos páginas deben ser iguales'); igual((await v.pide('/panel')).estado, 303); })],
  ['Si falla, el correo sigue escrito y la contraseña no', () => blog(async (v) => { const r = await entra(v, { clave: 'casi-casi' }); contiene(r, `value="${CORREO}"`); cierto(!r.texto.includes('casi-casi'), 'La contraseña no debe volver en la página'); })],
  ['La cookie es `HttpOnly` y `SameSite`', () => blog(async (v) => { const r = await entra(v), c = r.cabeceras.getSetCookie().join(); cierto(/httponly/i.test(c) && /samesite=(lax|strict)/i.test(c), `La cookie: ${c || 'ninguna'}`); })],
  ['Entrar cambia el número de sesión', () => blog(async (v) => { await dentro(v); const antes = v.cookies.get('sid'); cierto(antes, 'La cookie debe llamarse «sid»'); await v.envia('/entrar', { correo: CORREO, clave: CLAVE }); cierto(v.cookies.get('sid') !== antes, 'Usa req.session.regenerate al entrar'); })],
  ['Al salir, la sesión deja de valer', () => blog(async (v) => { await dentro(v); const copia = v.cookies.get('sid'); const r = await rellena(v, '/panel', '/salir'); igual(r.estado, 303); v.cookies.set('sid', copia); igual((await v.pide('/panel')).estado, 303, 'Con la cookie vieja'); })],
];
