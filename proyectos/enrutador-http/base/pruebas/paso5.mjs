import { cierto, igual, trae } from './ayuda.mjs';
import { con, enviar } from './red.mjs';
const calla = async (f) => { const de = console.error, dicho = []; console.error = (...a) => dicho.push(a); try { await f(); } finally { console.error = de; } return dicho; };
const conCuerpo = async (usa) => { const cuerpoJson = await trae('src/app.js', 'cuerpoJson'); return con((a) => { a.usa(cuerpoJson({ limite: 100 })); a.post('/', (req, res) => res.json({ llega: req.cuerpo ?? null })); a.get('/', (req, res) => res.json('ok')); }, usa); };
export default [
  ['Un error de la ruta responde 500 y no enseña el mensaje', async () => { const dicho = await calla(() => con((a) => { a.get('/', () => { throw new Error('clave=1234'); }); a.get('/lenta', async () => { await null; throw new Error('clave=1234'); }); }, async (pide) => { for (const u of ['/', '/lenta']) { const r = await pide(u); igual(r.estado, 500); cierto(r.json?.error && !r.texto.includes('1234'), 'La respuesta enseña el mensaje del error'); } })); igual(dicho.length, 2, 'Los errores inesperados van a console.error. Debe haber'); }],
  ['Un error con `estado` responde ese, con su mensaje', () => con((a) => a.get('/', () => { throw Object.assign(new Error('No existe esa nota'), { estado: 404 }); }), async (pide) => { const r = await pide('/'); igual([r.estado, r.json], [404, { error: 'No existe esa nota' }]); })],
  ['`cuerpoJson` deja el JSON en `req.cuerpo`', () => conCuerpo(async (pide) => { igual((await pide('/', enviar('{"texto":"café"}'))).json, { llega: { texto: 'café' } }); igual((await pide('/')).json, 'ok'); })],
  ['Un JSON roto responde 400', () => conCuerpo(async (pide) => igual((await pide('/', enviar('{"texto":'))).estado, 400))],
  ['Si no dice que es JSON, 415', () => conCuerpo(async (pide) => igual((await pide('/', enviar('texto=pan', 'application/x-www-form-urlencoded'))).estado, 415))],
  ['Si pasa del límite, 413', () => conCuerpo(async (pide) => { igual((await pide('/', enviar(JSON.stringify({ texto: 'x'.repeat(200) })))).estado, 413); igual((await pide('/', enviar('{}'))).estado, 200); })],
  ['Si falla con la respuesta a medias, corta la conexión', async () => { await calla(() => con((a) => a.get('/', (req, res) => { res.write('mitad'); throw new Error('uf'); }), async (pide) => { const e = await pide('/').then(() => null, (x) => x); cierto(e, 'La respuesta parece completa, y no lo está'); })); }],
];
