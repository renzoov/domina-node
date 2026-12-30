// Convierte el cuerpo de una lección en HTML. Los bloques ```tipo se vuelven piezas de la página (ver docs/escribir-lecciones.md).
import { marked, Renderer } from 'marked';
import { parse } from 'yaml';
import { basesDe } from './paquetes.mjs';
import salidas from '../datos/salidas.json';
import { cabecera, archivosDe, conBase, programa, clave, conPrueba } from './bloques.mjs';
import { limpio, consultas, lineas, pinta, terminal } from './color';
import type { Ejercicio } from '../content.config';

interface Salida { salida: string; error: string; codigo: number | string }
const real = salidas as Record<string, Salida>;
/** Lo que respondió Node 26 real. En `astro dev` avisa si falta; al construir, para. */
function deNode(p: Parameters<typeof clave>[0], donde: string): Salida {
  const r = real[clave(p)]; if (r) return r; const m = `${donde}: falta la salida de Node. Ejecuta «npm run salidas».`;
  if (import.meta.env.PROD) throw new Error(m); console.warn(m); return { salida: '(ejecuta «npm run salidas»)', error: '', codigo: 0 };
}
const dato = (o: unknown) => limpio(JSON.stringify(o)).replace(/"/g, '&quot;');
export const enLinea = (t: string) => marked.parseInline(t, { async: false }) as string;
const caja = (t: string, cuerpo: string, x = '') => `<div class="ed"${x}>${t ? `<header>${t}</header>` : ''}${cuerpo}</div>`;
export const solo = (c: string, archivo = '') => `<div class="cod"><pre tabindex="0">${lineas(pinta(c.trimEnd(), archivo))}</pre></div>`;
const pestañas = (a: Record<string, string>, p: string) => Object.entries(a).map(([n, c]) => (n === p || n.endsWith('contract.json') ? '' : `<details class="otro"${/\.(ejs|pug|hbs|handlebars|graphql|proto)$/.test(n) ? ' open' : ''} data-archivo="${limpio(n)}"><summary>${limpio(n)}</summary>${solo(c, n)}</details>`)).join('');
// El nombre del archivo principal. Si hay más archivos, es un botón que lo oculta, como en los demás
const nombre = (a: Record<string, string>, p: string, args = '') => (pestañas(a, p) ? `<button class="pliega" data-pliega aria-expanded="true">${limpio(p)}${args}</button>` : `<span>${limpio(p)}${args}</span>`);
// Las tres primeras líneas útiles de un error: el mensaje y dónde ocurrió
function errorCorto(e: string) { const l = e.split('\n').filter((x) => x.trim() && !/^Node\.js v|^\s*\^+\s*$/.test(x)); const i = Math.max(0, l.findIndex((x) => /^(\w*(?:Error|Rejection|Warning)\b|Uncaught|\[?\w*Error\b)/.test(x))); return l.slice(i).join('\n').replace(/ \{\n(?:  (?:errno|code|syscall|path|dest|url|address|port|filename): .*\n)+\}/, (m, i, t) => { const c = m.match(/code: '(\w+)'/)?.[1]; return !c || t.slice(0, i).includes(c) ? '' : ` {\n  code: '${c}'\n}`; }).replace(/^([^{]*)\n\}\s*$/, '$1'); }
const conNombre = (e: string) => limpio(e).replace(/^([\w.]*(?:Error|Rejection|Warning)\b(?: \[\w+\])?|Uncaught)/m, '<b>$1</b>');

const piezas: Record<string, (texto: string, c: ReturnType<typeof cabecera>, donde: string, info: string) => string> = {
  sh: (t, c) => caja(c.nombre ?? 'terminal', `<div class="sal term"><pre tabindex="0">${terminal(t)}</pre></div>`),
  texto: (t, c) => caja(c.nombre ?? '', `<div class="cod"><pre tabindex="0">${limpio(t)}</pre></div>`),
  js: (t, c) => caja(c.nombre ?? '', solo(t, c.nombre)),
  graphql: (t, c) => caja(c.nombre ?? '', solo(t, 'x.graphql')),
  sql: (t, c) => caja(c.nombre ?? '', solo(t, 'x.sql')),
  prisma: (t, c) => caja(c.nombre ?? '', solo(t, 'x.prisma')),
  ts: (t, c) => caja(c.nombre ?? '', solo(t, 'x.ts')),
  proto: (t, c) => caja(c.nombre ?? '', solo(t, 'x.proto')),
  json: (t, c) => caja(c.nombre ?? '', solo(t, c.nombre ?? 'x.json')),
  html: (t, c) => caja(c.nombre ?? '', solo(t, c.nombre ?? 'x.html')),
  editor(t, c, d, info) {
    const p = c.nombre ?? 'programa.mjs', a = conBase(archivosDe(t, p), c.op.base), datos = basesDe(a).map((b) => ({ postgres: 'PostgreSQL', mongo: 'MongoDB', redis: 'Redis' })[b]).join(' y '); deNode(programa(info, t), d); const [, metodo = 'GET', ruta = '/', cuerpo = ''] = (c.op.pide ?? '').match(/^(\w+) (\S+)(?: ([\s\S]*))?$/) ?? [];
    const pide = c.op.pide ? `<form class="url"><select aria-label="Método">${['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => `<option${m === metodo ? ' selected' : ''}>${m}</option>`).join('')}</select><input value="${limpio(ruta)}" aria-label="Dirección" autocapitalize="off" spellcheck="false"><button class="bt p">Enviar</button><textarea class="cu" aria-label="Cuerpo de la petición" placeholder="Cuerpo en JSON (opcional)" rows="1"${cuerpo ? '' : ' hidden'}>${limpio(cuerpo)}</textarea></form>` : '';
    return `<div class="ed vivo" data-vivo="${dato({ principal: p, archivos: a, args: c.args, pide: !!c.op.pide, entrada: c.op.entrada?.replaceAll('\\n', '\n') })}"><header>${nombre(a, p, c.args.length ? ' ' + limpio(c.args.join(' ')) : '')}<button class="bt p b" data-otra hidden>Volver al original</button>${pide ? '' : '<button class="bt p" data-corre>Ejecutar</button>'}</header><div class="cod">${`<pre>${pinta(a[p].trimEnd(), p)}\n</pre>`}</div>${pestañas(a, p)}${pide}${c.op.entrada ? `<label class="teclas"><span>Lo que se escribe en la terminal</span><textarea rows="${c.op.entrada.split('\\n').length}" autocapitalize="off" spellcheck="false">${limpio(c.op.entrada.replaceAll('\\n', '\n'))}</textarea></label>` : ''}<div class="sal" aria-live="polite">${pide ? 'Pulsa «Enviar» para ver la respuesta.' : datos ? `Pulsa «Ejecutar»: ${datos} arranca${datos.includes(' y ') ? 'n' : ''} en esta página.` : 'Pulsa «Ejecutar» para ver la salida.'}</div></div>`;
  },
  real(t, c, d, info) { const p = c.nombre ?? 'programa.mjs', a = conBase(archivosDe(t, p), c.op.base), r = deNode(programa(info, t), d); return caja(`${nombre(a, p)}<small>Node 26</small>`, `${solo(a[p], p)}${pestañas(a, p)}<div class="sal"><pre tabindex="0"><b>$</b> node ${c.op.con ? limpio(c.op.con) + ' ' : ''}${limpio(p)}${c.args.length ? ' ' + limpio(c.args.join(' ')) : ''}\n${consultas(limpio(r.salida.trimEnd()))}${r.error && 'error' in c.op ? `\n<span class="mal">${limpio(errorCorto(r.error))}</span>` : ''}</pre></div>`); },
  falla(t, c, d, info) { const p = c.nombre ?? 'programa.mjs', a = conBase(archivosDe(t, p), c.op.base), r0 = deNode(programa(info, t), d), r = { ...r0, salida: r0.salida.replace(/^@@.*$/m, '') }; return `${caja(nombre(a, p), solo(a[p], p) + pestañas(a, p))}<div class="err" role="group" aria-label="El error"><pre tabindex="0">${r.salida.trim() ? `<span class="antes">${consultas(limpio(r.salida.trimEnd()))}</span>\n` : ''}${conNombre(errorCorto(r.error).split('\n').slice(0, Number(c.op.corto ?? 99)).join('\n').replace(/ \{$/, ''))}</pre></div>`; },
  predice(t, _c, d) { const y = parse(t), r = y.codigo && y.corre !== false ? deNode(programa(`editor ${y.archivo ?? 'programa.mjs'}`, y.codigo), d) : null; return `<div class="predice" data-correcta="${y.correcta}"><p class="preg">${enLinea(y.pregunta)}</p>${y.codigo ? caja('', solo(archivosDe(y.codigo, 'p').p, 'p.mjs')) : ''}<div class="ops">${y.opciones.map((o: string) => `<button class="op">${enLinea(String(o))}</button>`).join('')}</div><div class="rev" hidden>${r ? `<div class="sal"><pre>${consultas(limpio((r.salida || errorCorto(r.error)).trimEnd()))}</pre></div>` : ''}<p>${enLinea(y.porque)}</p></div></div>`; },
  fichas: (t) => `<ul class="fas">${(parse(t) as [string, string][]).map(([a, b], i) => `<li style="--c:var(--a${(i % 3) + 1})"><b>${enLinea(a)}</b>${enLinea(b)}</li>`).join('')}</ul>`,
  barras: (t) => { const y = parse(t) as { unidad?: string; igual?: string; filas: [string, number, string?][] }, m = Math.max(...y.filas.map((f) => f[1])); return `<div class="mide">${y.filas.map(([n, v, x], i) => `<span>${enLinea(n)}</span><div style="--c:var(--a${y.igual ? 1 : (i % 3) + 1})"><i style="width:${Math.max(1.2, (v / m) * 100).toFixed(1)}%"></i></div><b>${x ?? v}${y.unidad ? ` <small>${y.unidad}</small>` : ''}</b>`).join('')}</div>`; },
  mensaje: (t) => { const y = parse(t) as { titulo: string; lineas: [string, string][] }; return `<div class="msj panel"><header>${enLinea(y.titulo)}</header><ol>${y.lineas.map(([a, b], i) => `<li><button aria-expanded="${i === 0}"><code>${limpio(a) || '<i>(línea vacía)</i>'}</code></button><p${i ? ' hidden' : ''}>${enLinea(b)}</p></li>`).join('')}</ol></div>`; },
  nota: (t) => `<aside class="nota">${marked.parse(t, { async: false })}</aside>`,
};
// Animaciones: los datos viajan a la página y los dibuja src/guiones/escenas.ts. Debajo queda el relato para quien no ve el dibujo.
for (const k of ['vias', 'bucle', 'tiempos', 'tanque', 'hitos', 'bytes']) piezas[k] = (t) => {
  const y = parse(t) ?? {}, pasos: { dice?: string; texto?: string; titulo?: string }[] = y.pasos ?? y.hitos ?? [];
  const codigo = y.codigo ? caja(limpio(y.archivo ?? ''), solo(y.codigo, 'x.mjs')) : ''; for (const p of pasos) { if (p.dice) p.dice = enLinea(p.dice); if (p.texto) p.texto = enLinea(p.texto); }
  return `<div class="escena" data-escena="${k}" data-d="${dato(y)}"><div class="panel"><div class="lz"></div></div>${codigo}<noscript><ol>${pasos.map((p) => `<li>${p.titulo ?? ''} ${p.dice ?? p.texto ?? ''}</li>`).join('')}</ol></noscript></div>`;
};

export function lee(cuerpo: string, donde: string): string {
  const r = new Renderer();
  r.code = ({ text, lang }) => { const c = cabecera(lang), f = piezas[c.tipo]; if (!f) throw new Error(`${donde}: no existe el bloque «${c.tipo}»`); try { return f(text, c, donde, lang ?? ''); } catch (e) { throw new Error(`${donde}, bloque «${lang}»: ${(e as Error).message}`, { cause: e }); } };
  let n = 0; r.heading = ({ tokens, depth }) => { const t = r.parser.parseInline(tokens); return depth === 2 ? `${n++ ? '</section>' : ''}<section class="blo"><h2 data-n="${n}">${t}</h2>` : `<h${depth}>${t}</h${depth}>`; };
  const t0 = r.table.bind(r); r.table = (x) => `<div class="tabla" tabindex="0">${t0(x)}</div>`;
  return marked.parse(cuerpo.replace(/\r\n/g, '\n'), { renderer: r, async: false }) + (n ? '</section>' : '');
}

/** Lo que necesita la página para cada ejercicio. La solución viaja también: se enseña cuando la persona la pide. */
export function ejercicios(es: Ejercicio[], donde: string) {
  return es.map((e) => {
    const b = { id: e.id, tipo: e.tipo, enunciado: enLinea(e.enunciado), bien: enLinea(e.bien), mal: enLinea(e.mal) };
    if (e.tipo === 'elige') return { ...b, codigo: e.codigo && solo(e.codigo, 'x.mjs'), opciones: e.opciones.map(enLinea), correcta: e.correcta };
    if (e.tipo === 'orden') return { ...b, rotulo: e.rotulo, codigo: e.codigo && solo(e.codigo, 'x.mjs'), pasos: e.pasos.map(enLinea) };
    if (e.tipo === 'funciona') { deNode(conPrueba(e, e.solucion), `${donde}, ejercicio ${e.id}`); return { ...b, inicio: e.inicio, solucion: e.solucion, prueba: e.prueba, salida: e.salida, archivo: e.archivo, archivos: conBase(e.archivos ?? {}, e.base), args: e.args, entrada: e.entrada, pistas: e.pistas.map(enLinea), veto: e.veto, aviso: e.aviso && enLinea(e.aviso) }; }
    if (e.tipo === 'detective') return { ...b, codigo: pinta(e.codigo.trimEnd(), 'x.mjs').split('\n'), linea: e.linea };
    return { ...b, piezas: e.piezas, sobran: e.sobran };
  });
}
