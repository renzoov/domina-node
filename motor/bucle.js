// Bucle de eventos: temporizadores -> E/S -> setImmediate -> cierres.
// Tras cada callback: primero nextTick, despues las microtareas (las del navegador), y se repite.
const real = { ahora: performance.now.bind(performance), fecha: Date.now.bind(Date), espera: globalThis.setTimeout.bind(globalThis) };
const canal = new MessageChannel(); let alSeguir = [];
canal.port1.onmessage = () => alSeguir.shift()();
const cede = () => new Promise((r) => { alSeguir.push(r); canal.port2.postMessage(0); });

export class Salida extends Error { constructor(codigo) { super('salida'); this.codigo = codigo; } }

export const contexto = { actual: undefined };
const conContexto = (fn) => { const c = contexto.actual; return (...a) => { contexto.actual = c; return fn(...a); }; };

export class Bucle {
  ticks = []; temporizadores = []; inmediatos = []; listos = []; enCurso = []; cierres = [];
  retenidos = 0; vuelta = 0; id = 0; salto = 0; fase = 'inicio'; muerto = false; rastro = [];
  constructor({ alFallar, rapido = true }) { this.alFallar = alFallar; this.rapido = rapido; this.hora = this.tiempo(); }
  // La hora de los temporizadores: solo suma lo que tarda el codigo del alumno y las esperas.
  usado = 0; desde = null; tiempo() { return this.usado + (this.desde === null ? 0 : real.ahora() - this.desde); }
  abre() { this.desde ??= real.ahora(); } cierra() { this.usado = this.tiempo(); this.desde = null; }
  async cede() { const a = real.ahora(); await cede(); const d = real.ahora() - a; if (d >= 25) this.usado += d; }
  ahora() { return real.ahora() + this.salto; }
  fecha() { return real.fecha() + Math.floor(this.salto); }
  nextTick(fn, ...a) { if (typeof fn !== 'function') throw tipo('callback', 'of type function', fn); const f = conContexto(fn); this.ticks.push(() => f(...a)); }
  temporizador(fn, ms, a, repite) {
    if (typeof fn !== 'function') throw tipo('callback', 'of type function', fn);
    ms = +ms; if (!(ms >= 1 && ms <= 2147483647)) ms = 1; ms = Math.trunc(ms);
    const b = this, f = conContexto(fn);
    const t = new Timeout(); Object.defineProperty(t, '_', { // setTimeout(0) frente a setImmediate desde el programa principal: Node no garantiza el orden; aqui gana siempre setImmediate.
      value: { id: ++b.id, minima: b.vuelta === 0 && ms === 1 ? 2 : 0, vence: b.tiempo() + ms, ms, repite, vivo: true, ref: true, corre: () => f(...a), b } });
    b.temporizadores.push(t); return t;
  }
  quita(t) { if (typeof t !== 'object' && t != null) t = this.temporizadores.find((x) => x._.id === +t); if (t?._) { t._.vivo = false; this.temporizadores = this.temporizadores.filter((x) => x !== t); } }
  inmediato(fn, a) { const f = conContexto(fn); const i = new Immediate(); Object.defineProperty(i, '_', { value: { vivo: true, corre: () => f(...a) } }); this.inmediatos.push(i); return i; }
  // Una operacion de E/S termina `vueltas` vueltas despues.
  es(fn, vueltas = 1) { this.enCurso.push({ en: this.vuelta + vueltas, fn: conContexto(fn) }); }
  cierre(fn) { this.cierres.push(conContexto(fn)); }
  // `externa`: depende de verdad del navegador (cargar un modulo). El resto lo resuelve el propio simulador.
  externas = 0; quieto = 0;
  retiene(promesa, externa = false) { this.retenidos++; if (externa) this.externas++; const s = () => { this.retenidos--; if (externa) this.externas--; }; promesa.then(s, s); return promesa; }
  vacia() { while (this.ticks.length) { this.ticks.shift()(); if (this.muerto) return; } }
  async asienta() { do { await this.cede(); if (this.muerto) return; this.intenta(() => this.vacia()); } while (this.ticks.length && !this.muerto); await this.cede(); if (this.ticks.length) await this.asienta(); }
  intenta(fn) { try { fn(); } catch (e) { if (!(e instanceof Salida)) this.alFallar(e); } }
  async llama(fase, fn) { if (this.muerto) return; this.quieto = 0; this.fase = fase; this.rastro.push(fase); this.abre(); this.intenta(() => { fn(); this.vacia(); }); this.cierra(); contexto.actual = undefined; await this.asienta(); }
  vivo() { return this.inmediatos.length || this.enCurso.length || this.cierres.length || this.retenidos || this.temporizadores.some((t) => t._.ref); }
  async corre() {
    await this.asienta();
    while (!this.muerto && this.vivo()) {
      this.vuelta++; this.hora = this.tiempo();
      for (;;) {
        const t = this.temporizadores.filter((x) => x._.vence <= this.hora && x._.minima <= this.vuelta).sort((a, b) => a._.vence - b._.vence || a._.id - b._.id)[0];
        if (!t || this.muerto) break;
        if (!t._.repite) this.quita(t);
        await this.llama('temporizadores', t._.corre);
        if (t._.repite && t._.vivo) { t._.vence = this.tiempo() + t._.ms; }
      }
      const listas = this.enCurso.filter((x) => x.en <= this.vuelta); this.enCurso = this.enCurso.filter((x) => x.en > this.vuelta);
      for (const x of listas) await this.llama('E/S', x.fn);
      const inm = this.inmediatos; this.inmediatos = [];
      for (const i of inm) if (i._.vivo) await this.llama('setImmediate', i._.corre);
      const c = this.cierres; this.cierres = [];
      for (const f of c) await this.llama('cierres', f);
      if (this.muerto) return;
      if (!this.inmediatos.length && !this.enCurso.length && !this.cierres.length) {
        const hay = this.temporizadores.some((t) => t._.ref || this.retenidos);
        if (this.retenidos && !(this.rapido && hay && ++this.quieto > (this.externas ? 40 : 4))) { const a = real.ahora(); await new Promise((r) => real.espera(r, 0)); this.usado += real.ahora() - a; await this.asienta(); }
        else if (hay) {
          const falta = Math.min(...this.temporizadores.map((t) => t._.vence)) - this.tiempo();
          if (falta > 0) { this.usado += falta; if (this.rapido) this.salto += falta; else await new Promise((r) => real.espera(r, falta)); }
        }
      }
    }
  }
}
class Timeout {
  ref() { this._.ref = true; return this; } unref() { this._.ref = false; return this; } hasRef() { return this._.ref; }
  refresh() { this._.vence = this._.b.tiempo() + this._.ms; return this; } close() { this._.b.quita(this); return this; }
  [Symbol.toPrimitive]() { return this._.id; } [Symbol.dispose]() { this.close(); }
}
class Immediate { ref() { return this; } unref() { return this; } hasRef() { return true; } }
export function conCodigo(E, code, msg) { const e = new E(msg); e.code = code; Object.defineProperty(e, 'code', { enumerable: true }); e.stack = (e.stack || '').replace(/^(\w*Error)(?=: )/, `$1 [${code}]`); Object.defineProperty(e, '__codigo', { value: code }); return e; }
export function tipo(nombre, espera, v) {
  const r = v == null ? ` Received ${v}` : typeof v === 'object' ? ` Received an instance of ${v.constructor?.name}` : ` Received type ${typeof v} (${typeof v === 'string' ? `'${v}'` : String(v)})`;
  return conCodigo(TypeError, 'ERR_INVALID_ARG_TYPE', `The "${nombre}" argument must be ${espera}.${r}`);
}
