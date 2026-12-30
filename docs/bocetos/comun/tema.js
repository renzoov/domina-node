// Elegidos el 2026-12-29: paleta 1, Vía libre, y letra 4, Unbounded (son los valores por defecto).
// Ronda de colores y letras: ?paleta=N&letra=N. Se carga antes que todo y traduce los colores y letras del diseño (HTML, SVG y canvas).
window.TEMA = (() => {
  // base: tono y saturación que reemplazan al azul · a: verde, ámbar y coral del diseño original
  const paletas = [
    { nombre: 'Vía libre', idea: 'La del boceto: azul noche con verde señal, ámbar y coral.', a: ['#17e88f', '#ffb800', '#ff5468'] },
    { nombre: 'Hora violeta', idea: 'Noche violeta, con amarillo y rosa intenso.', tono: 263, sat: .95, a: ['#a974ff', '#ffd21f', '#ff4fa3'] },
    { nombre: 'Último tren', idea: 'Casi negro, sin tinte, con lima, naranja y rojo.', tono: 220, sat: .16, a: ['#c2ff1f', '#ff9500', '#ff4256'] },
    { nombre: 'Estación central', idea: 'Petróleo oscuro, con ámbar como color principal.', tono: 188, sat: .9, a: ['#ffb400', '#1fe5c9', '#ff6242'] },
    { nombre: 'Expreso', idea: 'Vino oscuro, con celeste, amarillo y rojo.', tono: 338, sat: .72, a: ['#35c9ff', '#ffc400', '#ff4a55'] },
    { nombre: 'Bosque', idea: 'Verde muy oscuro, con amarillo, lima y naranja.', tono: 152, sat: .72, a: ['#ffe11f', '#4dff88', '#ff7a2e'] },
  ];
  const letras = [
    { nombre: 'Overpass', idea: 'La del boceto. Nace de las señales de carretera.', fh: 'Overpass', peso: 900, ft: 'Overpass', fm: 'Overpass Mono', e: 1 },
    { nombre: 'Big Shoulders', idea: 'Alta y estrecha, inspirada en el Chicago ferroviario.', fh: 'Big Shoulders Display', peso: 900, ft: 'Figtree', fm: 'Sometype Mono', e: 1.14 },
    { nombre: 'Hammersmith', idea: 'Recuerda los carteles del metro de Londres.', fh: 'Hammersmith One', peso: 400, ft: 'Gantari', fm: 'Azeret Mono', e: .98 },
    { nombre: 'Unbounded', idea: 'Muy ancha y redonda, moderna.', fh: 'Unbounded', peso: 800, ft: 'Figtree', fm: 'Martian Mono', e: .76 },
    { nombre: 'Barlow', idea: 'Recta y clara, como las señales de autopista.', fh: 'Barlow', peso: 800, ft: 'Barlow', fm: 'Spline Sans Mono', e: 1.04 },
    { nombre: 'Sora', idea: 'Geométrica y limpia.', fh: 'Sora', peso: 800, ft: 'Sora', fm: 'Sometype Mono', e: .88 },
  ];
  const q = new URLSearchParams(location.search), P = paletas[(q.get('paleta') || 1) - 1] || paletas[0], L = letras[(q.get('letra') || 4) - 1] || letras[0], O = paletas[0], cambiaP = P !== O, cambiaL = L !== letras[0], memo = new Map();
  const hsl = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [0, 0, l]; return [60 * (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4), d / (1 - Math.abs(2 * l - 1)), l]; };
  const hex = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  const uno = (c) => { const k = c.toLowerCase(); if (memo.has(k)) return memo.get(k); const b = k.slice(0, 7), i = O.a.indexOf(b), [h, s, l] = hsl(b); let r = b; if (i >= 0) r = P.a[i]; else if (b === '#0fbf75' || b === '#1b7a63') { const [H, S] = hsl(P.a[0]); r = hex(H, S * .85, b === '#0fbf75' ? .42 : .3); } else if (b === '#00190e') r = '#0a0a0e'; else if (s > .05 && h > 195 && h < 262) r = hex(P.tono, s * P.sat, l); r += k.slice(7); memo.set(k, r); return r; };
  const c = (s) => cambiaP && typeof s === 'string' ? s.replace(/#[0-9a-f]{6}([0-9a-f]{2})?\b/gi, uno) : s;
  const f = (s) => cambiaL && typeof s === 'string' ? s.replace(/\b[789]00( \d[\d.]*px '?Overpass)/g, L.peso + '$1').replace(/'?Overpass Mono'?/g, `"${L.fm}"`).replace(/'?Overpass'?(?! Mono)/g, `"${L.fh}"`) : s;
  const parche = (O, k, g) => { const d = Object.getOwnPropertyDescriptor(O, k); Object.defineProperty(O, k, { ...d, set(v) { d.set.call(this, g(v)); } }); };
  if (cambiaP) { parche(CanvasRenderingContext2D.prototype, 'fillStyle', c); parche(CanvasRenderingContext2D.prototype, 'strokeStyle', c); const a = CanvasGradient.prototype.addColorStop; CanvasGradient.prototype.addColorStop = function (n, v) { a.call(this, n, c(v)); }; }
  if (cambiaL) { parche(CanvasRenderingContext2D.prototype, 'font', f); const cargar = FontFaceSet.prototype.load; FontFaceSet.prototype.load = function (s, t) { return hoja.then(() => cargar.call(this, f(s), t)); }; const k = document.createElement('link'), hoja = new Promise((r) => { k.onload = k.onerror = r; }), fam = (n, p) => 'family=' + n.replaceAll(' ', '+') + (p ? ':wght@' + p : ''); k.rel = 'stylesheet'; k.href = 'https://fonts.googleapis.com/css2?' + [...new Set([L.peso === 400 ? fam(L.fh) : L.fh === L.ft ? '' : fam(L.fh, L.peso), fam(L.ft, L.fh === L.ft ? '400;600;700;800' : '400;600;700;800'), fam(L.fm, '400;700')])].filter(Boolean).join('&') + '&display=swap'; document.head.append(k); }
  /** Se llama cuando ya están el logo, los estilos y el pie: traduce lo que no pasa por el canvas. */
  const aplica = () => { if (typeof LOGOS !== 'undefined') for (const l of LOGOS) { l.svg = c(l.svg); l.mini = c(l.mini); } if (cambiaP || cambiaL) document.querySelectorAll('style').forEach((s) => { s.textContent = f(c(s.textContent)); }); const r = document.documentElement.style; r.setProperty('--mal', '#ff5468'); if (cambiaL) { r.setProperty('--fh', `"${L.fh}",sans-serif`); r.setProperty('--ft', `"${L.ft}",sans-serif`); r.setProperty('--fm', `"${L.fm}",monospace`); r.setProperty('--peso', L.peso); const s = document.createElement('style'), e = L.e; s.textContent = `.hero h1{font-size:clamp(${44 * e}px,${5.4 * e}vw,${86 * e}px)}.lec h1{font-size:clamp(${36 * e}px,${4 * e}vw,${60 * e}px)}.zona>h2{font-size:clamp(${30 * e}px,${3.2 * e}vw,${48 * e}px)}.blo>h2{font-size:${30 * e}px}.autor .nom{font-size:clamp(${40 * e}px,${4.6 * e}vw,${70 * e}px)}.tar h3{font-size:${23 * e}px}.marca b{font-size:${22 * e}px}.pi,.pi *{font-family:"${L.ft}",sans-serif}.pi strong{font-family:"${L.fh}",sans-serif;font-weight:${L.peso};font-size:${21 * e}px}${L.fm === 'Martian Mono' || L.fm === 'Azeret Mono' ? '.cod,.sal,.cola,.err{font-size:13px!important}.blo code,.prac code{font-size:.78em!important}' : ''}`; document.head.append(s); } };
  return { paletas, letras, aplica, c, P, L };
})();
