// @ts-nocheck: dibujos aprobados en docs/bocetos, sin tipos
// Ayudas para dibujar en canvas y el modelo de la portada: un hilo y muchas esperas.
const FT = "'Figtree Variable',sans-serif", TAU = Math.PI * 2, mez = (a, b, k) => a + (b - a) * k, lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), suave = (k) => k * k * (3 - 2 * k), az = (a, b) => a + Math.random() * (b - a), QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const cp = (x, X, Y, r) => { x.beginPath(); x.arc(X, Y, Math.max(0, r), 0, TAU); }, rr = (x, a, b, c, d, r) => { x.beginPath(); x.roundRect(a, b, c, d, r); };
const luz = (x, X, Y, r, c, a = 1) => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, c); g.addColorStop(1, c + '00'); x.globalAlpha *= a; x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); x.globalAlpha /= a || 1; };
const letra = (x, t, X, Y, px, c, al = 'center', peso = 700) => { x.font = `${peso} ${px}px ${FT}`; x.textAlign = al; x.textBaseline = 'middle'; x.fillStyle = c; x.fillText(t, X, Y); };
// Lienzo que solo se dibuja cuando se ve
function lienzo(c, dibuja) { const x = c.getContext('2d'); let w = 0, h = 0, ver = false, t0 = 0; const mide = () => { const d = Math.min(devicePixelRatio || 1, 1.6); w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); pinta(performance.now(), true); };
  const pinta = (t, una) => { if (!w || !h) return; const dt = Math.min(.05, (t - t0) / 1000 || .016); t0 = t; x.save(); x.clearRect(0, 0, w, h); dibuja(x, w, h, QUIETO ? 3 : t / 1000, dt); x.restore(); if (!una && ver && !QUIETO) requestAnimationFrame(pinta); };
  new ResizeObserver(mide).observe(c); new IntersectionObserver(([e]) => { const a = ver; ver = e.isIntersecting; if (ver && !a) requestAnimationFrame(pinta); }).observe(c); document.fonts.ready.then(mide); return { otra: () => QUIETO && pinta(performance.now(), true) }; }
// Dibuja una textura recortada con la forma de un texto
const _tx = document.createElement('canvas'); function enTexto(x, w, h, txt, fuente, pinta, ancho = .96) { const e = x.getTransform().a; _tx.width = w * e; _tx.height = h * e; const y = _tx.getContext('2d'); y.setTransform(e, 0, 0, e, 0, 0); let p = h; y.font = `${fuente.replace('$', p + 'px')}`; p = Math.min(h * .98, p * w * ancho / y.measureText(txt).width); pinta(y, w, h); y.globalCompositeOperation = 'destination-in'; y.globalAlpha = 1; y.shadowBlur = 0; y.font = fuente.replace('$', p + 'px'); y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillStyle = '#fff'; y.fillText(txt, w / 2, h * .53); x.drawImage(_tx, 0, 0, w, h); return p; }
const trazo = (x, w, h, txt, fuente, p) => { x.font = fuente.replace('$', p + 'px'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText(txt, w / 2, h * .53); };

// ---- Peticiones: un solo hilo, muchas esperas ----
class Modelo { p = []; id = 0; hechas = 0; bloq = 0; sig = 1; cola = []; lista = [];
  constructor(n = 6) { this.n = n; this.sitios = Array(n).fill(null); for (let i = 0; i < 3; i++) this.entra(); }
  entra() { if (this.p.length < 22) this.p.push({ id: this.id, c: this.id++ % 3, e: 'llega', k: 0, dur: az(2.4, 5.5), r: Math.random() }); }
  bloquea() { this.bloq = 3; }
  get hilo() { return this.p.find((q) => q.e === 'hilo'); } de(e) { return this.p.filter((q) => q.e === e); }
  paso(dt) { this.sig -= dt; if (this.sig < 0) { this.sig = az(.7, 1.5); if (this.p.length < 13) this.entra(); }
    this.bloq = Math.max(0, this.bloq - dt); const T = { llega: .9, va: .55, vuelve: .55, sale: 1 };
    for (const q of this.p) { if (q.e === 'espera') { q.k += dt / q.dur; if (q.k >= 1) { q.k = 0; q.e = 'listo'; this.lista.push(q); } } else if (T[q.e]) { q.k += dt / T[q.e]; if (q.k >= 1) { q.k = 0; if (q.e === 'llega') { q.e = 'cola'; this.cola.push(q); } else if (q.e === 'va') q.e = 'espera'; else if (q.e === 'vuelve') q.e = 'cola'; else { q.e = 'fin'; this.hechas++; } } } else if (q.e === 'hilo' && !this.bloq) { q.k += dt / .42; if (q.k >= 1) { q.k = 0; if (q.f2) q.e = 'sale'; else { q.e = 'va'; q.f2 = true; } } } }
    this.p = this.p.filter((q) => q.e !== 'fin');
    if (!this.hilo) { const l = this.lista[0]; if (l) { this.lista.shift(); this.sitios[l.s] = null; l.e = 'hilo'; l.k = 0; l.des = 'sitio'; } else { const s = this.sitios.indexOf(null); if (s >= 0 && this.cola.length) { const q = this.cola.shift(); q.s = s; this.sitios[s] = q; q.e = 'hilo'; q.k = 0; q.des = 'cola'; } } }
    this.cola.forEach((q, i) => { q.i = q.i === undefined ? i : mez(q.i, i, lim(dt * 7)); }); }
  // A: {entrada, cola(i), hilo, sitio(i), salida} devuelve [x, y]
  donde(q, A) { const M = (a, b, k, arco = 0) => { k = lim(k); if (A.via) return A.via(a, b, suave(k)); k = suave(k); return [mez(a[0], b[0], k), mez(a[1], b[1], k) - Math.sin(k * Math.PI) * arco]; }; const ar = A.arco ?? 0;
    switch (q.e) { case 'llega': return M(A.entrada, A.cola(this.cola.length), q.k); case 'cola': return A.cola(q.i ?? 0); case 'hilo': return M(q.des === 'cola' ? A.cola(0) : A.sitio(q.s), A.hilo, q.k * 2.4, ar); case 'va': return M(A.hilo, A.sitio(q.s), q.k, ar); case 'espera': case 'listo': return A.sitio(q.s); default: return M(A.hilo, A.salida, q.k); } }
  get frase() { const w = this.de('espera').length + this.de('va').length; if (this.bloq) return `El hilo está ocupado con un cálculo largo: ${this.cola.length + this.lista.length} peticiones esperan sin que nadie las atienda.`; if (this.lista.length > 1) return 'Varias respuestas llegaron a la vez. El hilo las recoge de una en una.'; return `Un solo hilo y ${w} ${w === 1 ? 'espera' : 'esperas'} a la vez. Mientras la base de datos responde, él atiende a otros.`; } }

export { TAU, mez, lim, suave, az, QUIETO, $, $$, cp, rr, luz, letra, lienzo, enTexto, trazo, Modelo };
