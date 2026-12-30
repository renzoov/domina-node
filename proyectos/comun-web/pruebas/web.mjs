// Enciende tu app en un puerto libre y la visita como lo haría un navegador: recuerda las cookies y no sigue las redirecciones.
import http from 'node:http';
import { abre, cierto } from './ayuda.mjs';
export function visitante(raiz) {
  const cookies = new Map();
  const pide = async (ruta, { headers = {}, ...o } = {}) => {
    const que = `${o.method ?? 'GET'} ${ruta}`, r = await fetch(raiz + ruta, { redirect: 'manual', signal: AbortSignal.timeout(8000), ...o, headers: { ...(cookies.size && { cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; ') }), ...headers } }).catch((e) => { throw new Error(e.name === 'TimeoutError' ? `${que}: nadie responde` : `${que}: la conexión se cortó`); });
    for (const c of r.headers.getSetCookie()) { const [k, ...v] = c.split(';')[0].split('='); if (/expires=Thu, 01 Jan 1970|max-age=0/i.test(c)) cookies.delete(k); else cookies.set(k, v.join('=')); }
    const texto = await r.text(); let json; try { json = JSON.parse(texto); } catch { /* no es JSON */ }
    return { estado: r.status, texto, json, cabeceras: r.headers, a: r.headers.get('location') };
  };
  return { pide, cookies, raiz,
    /** Envía un formulario */ envia: (ruta, campos = {}, o = {}) => pide(ruta, { method: 'POST', body: new URLSearchParams(campos), ...o }),
    /** Envía JSON */ manda: (metodo, ruta, datos, headers = {}) => pide(ruta, { method: metodo, headers: { ...(datos !== undefined && { 'Content-Type': 'application/json' }), ...headers }, body: datos === undefined ? undefined : JSON.stringify(datos) }) };
}
/** Recibe una app de Express o un servidor de node:http. `usa` recibe un visitante, y `otro()` para crear más. */
export async function con(app, usa) {
  app = await app; cierto(app && (typeof app === 'function' || typeof app.listen === 'function'), 'crearApp debe devolver la aplicación');
  const s = app instanceof http.Server ? app : http.createServer(app); if (!s.listening) await abre(s);
  const raiz = `http://127.0.0.1:${s.address().port}`;
  try { return await usa(visitante(raiz), () => visitante(raiz)); } finally { s.close(); s.closeAllConnections(); }
}
/** Lo que se lee en una página, sin etiquetas */
export const leido = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&#34;', '"').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();
export const contiene = (r, ...textos) => { for (const t of textos) cierto((r.texto ?? r).includes(t), `En la página falta ${JSON.stringify(t)}\nSe lee: ${leido(r.texto ?? r).slice(0, 300)}`); };
export const noContiene = (r, ...textos) => { for (const t of textos) cierto(!(r.texto ?? r).includes(t), `En la página no debe estar ${JSON.stringify(t)}`); };
/** Abre una página, busca el formulario que envía a `accion`, lo rellena y lo envía, con sus campos ocultos. */
export async function rellena(v, pagina, accion, campos = {}) {
  const p = await v.pide(pagina), atr = (t, n) => new RegExp(`\\s${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(t)?.slice(1).find((x) => x !== undefined)?.replaceAll('&amp;', '&').replaceAll('&#x3D;', '=').replaceAll('&#34;', '"');
  cierto(p.estado === 200, `GET ${pagina} responde ${p.estado}, y debe enseñar un formulario`);
  const f = (p.texto.match(/<form[\s\S]*?<\/form>/gi) ?? []).find((x) => (atr(x.slice(0, x.indexOf('>')), 'action') || pagina) === accion); cierto(f, `En ${pagina} no hay ningún formulario con action="${accion}"`);
  const cabeza = f.slice(0, f.indexOf('>')); cierto(/post/i.test(atr(cabeza, 'method') ?? ''), `El formulario de ${accion} debe usar method="post"`);
  const datos = {}; for (const i of f.match(/<input[^>]*>/gi) ?? []) if (atr(i, 'type') === 'hidden' && atr(i, 'name')) datos[atr(i, 'name')] = atr(i, 'value') ?? '';
  for (const c of Object.keys(campos)) cierto(new RegExp(`name\\s*=\\s*["']?${c}["'\\s>]`).test(f), `Al formulario de ${accion} le falta el campo «${c}»`);
  Object.assign(datos, campos); if (!/multipart/i.test(atr(cabeza, 'enctype') ?? '')) return v.envia(accion, datos);
  const cuerpo = new FormData(); for (const [k, x] of Object.entries(datos)) x instanceof Blob ? cuerpo.append(k, x, x.name) : cuerpo.append(k, x); return v.pide(accion, { method: 'POST', body: cuerpo });
}
