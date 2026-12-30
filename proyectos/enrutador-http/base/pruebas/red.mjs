// Arranca tu app en un puerto libre, le hace peticiones y la cierra.
import http from 'node:http';
import { abre, cierto, trae } from './ayuda.mjs';
export async function con(prepara, usa) {
  const crearApp = await trae('src/app.js', 'crearApp'), app = crearApp();
  for (const m of ['get', 'post', 'put', 'patch', 'delete']) cierto(typeof app[m] === 'function', `La app no tiene el método «${m}»`);
  prepara(app);
  const s = http.createServer((q, r) => app.atiende(q, r)); await abre(s);
  const pide = async (ruta, opciones = {}) => {
    const r = await fetch(`http://127.0.0.1:${s.address().port}${ruta}`, { signal: AbortSignal.timeout(3000), ...opciones }).catch((e) => { throw new Error(e.name === 'TimeoutError' ? `${opciones.method ?? 'GET'} ${ruta}: nadie responde` : `${opciones.method ?? 'GET'} ${ruta}: la conexión se cortó`); });
    const texto = await r.text(); let json; try { json = JSON.parse(texto); } catch { /* no es JSON */ }
    return { estado: r.status, texto, json, cabeceras: r.headers };
  };
  try { return await usa(pide, s.address().port); } finally { s.close(); s.closeAllConnections(); }
}
export const enviar = (cuerpo, tipo = 'application/json') => ({ method: 'POST', headers: { 'Content-Type': tipo }, body: cuerpo });
