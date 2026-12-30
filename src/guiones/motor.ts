import { usados, archivoDe, basesDe, DIRECCIONES } from '../util/paquetes.mjs';
// Ejecuta el código en un Worker dentro de un marco aislado: sin acceso a la página, a lo guardado ni a la red.
export interface Trabajo { archivos: Record<string, string>; principal: string; argv?: string[]; entrada?: string; env?: Record<string, string>; rapido?: boolean }
export interface Resultado { salida: string; error: string; codigo: number | string; /** Segundos que se esperó, si se cortó */ tope?: number }
const MARCO = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; connect-src blob:"><script>
let w; onmessage = ({ data }) => { if (data.corta) { w?.terminate(); return; }
 w = new Worker(URL.createObjectURL(new Blob([data.obrero], { type: 'text/javascript' })));
 w.onerror = (e) => parent.postMessage({ tipo: 'roto', texto: e.message }, '*');
 w.onmessage = (e) => { if (e.data.tipo === 'listo') { parent.postMessage({ tipo: 'listo' }, '*'); w.postMessage(data.trabajo); } else parent.postMessage(e.data, '*'); }; };
<\/script>`;
let obrero: Promise<string> | undefined;
const pideObrero = () => (obrero ??= fetch('/motor.js').then((r) => { if (!r.ok) throw new Error('motor'); return r.text(); }).catch((e) => { obrero = undefined; throw e; }));
/** `tope`: cuánto se espera a un programa que no termina. `alEscribir` recibe la salida según llega. */
let base: Promise<{ js: string; wasm: ArrayBuffer }> | undefined;
const pideBase = () => (base ??= Promise.all([fetch('/sqlite.js').then((r) => r.text()), fetch('/sqlite.wasm').then((r) => r.arrayBuffer())]).then(([js, wasm]) => ({ js, wasm })).catch((e) => { base = undefined; throw e; }));
const bajados = new Map<string, Promise<string | ArrayBuffer>>();
const baja = (f: string) => bajados.get(f) ?? bajados.set(f, fetch('/bases/' + f).then((r): Promise<string | ArrayBuffer> => { if (!r.ok) throw new Error(f); return f.endsWith('.js') ? r.text() : r.arrayBuffer(); }).catch((e) => { bajados.delete(f); throw e; })).get(f)!;
/** Los archivos de las bases de datos que usa un programa */
async function pideBases(que: string[]) {
  const b: Record<string, unknown> = {};
  if (que.includes('postgres')) { const [js, wasm, initdb, data, copia] = await Promise.all(['postgres.js', 'postgres.wasm', 'initdb.wasm', 'postgres.data', 'postgres.tgz'].map(baja)); b.postgres = { js, wasm, initdb, data, copia }; }
  if (que.includes('mongo') || que.includes('redis')) { b.datos = await baja('datos.js'); for (const x of ['mongo', 'redis']) if (que.includes(x)) b[x] = true; }
  return b;
}
const paquetes = new Map<string, Promise<string>>();
const pidePaquete = (n: string) => paquetes.get(n) ?? paquetes.set(n, fetch('/paquetes/' + archivoDe(n)).then((r) => { if (!r.ok) throw new Error(n); return r.text(); }).catch((e) => { paquetes.delete(n); throw e; })).get(n)!;
export async function ejecuta(t: Trabajo, tope = 3000, alEscribir?: (texto: string, canal: 'stdout' | 'stderr') => void): Promise<Resultado> {
  const r: Resultado = { salida: '', error: '', codigo: 0 }; let js: string, npm: Record<string, string> = {}, sqlite: { js: string; wasm: ArrayBuffer } | undefined, bases: Record<string, unknown> = {}, tipos: unknown;
  const que = basesDe(t.archivos); /* Un ORM tarda en cargar, y más en un equipo lento u ocupado */ if (que.length) tope = Math.max(tope, 10000); const env = { ...Object.fromEntries(que.map((q) => DIRECCIONES[q as 'postgres'])), ...t.env };
  try { js = await pideObrero(); if (Object.values(t.archivos).some((x) => /node:sqlite/.test(x))) sqlite = await pideBase(); if (que.length) bases = await pideBases(que); if (Object.keys(t.archivos).some((x) => /\.[mc]?ts$/.test(x))) tipos = await baja('tipos.js'); npm = Object.fromEntries(await Promise.all(usados(t.archivos).map(async (n) => [n, await pidePaquete(n)]))); } catch { return { salida: '', error: 'No se pudo descargar el simulador. Revisa tu conexión y vuelve a intentarlo.', codigo: 'roto' }; }
  return new Promise((si) => {
    const m = document.createElement('iframe'); m.setAttribute('sandbox', 'allow-scripts'); m.srcdoc = MARCO; m.hidden = true; m.title = 'Simulador'; let reloj: ReturnType<typeof setTimeout>;
    const acaba = (c: number | string) => { clearTimeout(reloj); removeEventListener('message', oye); m.contentWindow?.postMessage({ corta: 1 }, '*'); r.codigo = c; r.tope = tope / 1000; setTimeout(() => m.remove(), 20); si(r); };
    const oye = (e: MessageEvent) => { if (e.source !== m.contentWindow) return; const d = e.data; if (d.tipo === 'empieza') { clearTimeout(reloj); reloj = setTimeout(() => acaba('corte'), tope); } else if (d.tipo === 'stdout' || d.tipo === 'stderr') { r[d.tipo === 'stdout' ? 'salida' : 'error'] += d.texto; alEscribir?.(d.texto, d.tipo); if (r.salida.length + r.error.length > 200000) acaba('mucho'); } else if (d.tipo === 'fin') acaba(d.codigo); else if (d.tipo === 'roto') { r.error += d.texto; acaba('roto'); } };
    addEventListener('message', oye); reloj = setTimeout(() => acaba('roto'), que.length ? 40000 : 12000); m.onload = () => m.contentWindow!.postMessage({ obrero: js, trabajo: { rapido: true, sqlite, paquetes: npm, bases, tipos, ...t, env } }, '*'); document.body.append(m);
  });
}
