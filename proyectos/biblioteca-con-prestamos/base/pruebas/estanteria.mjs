import { cierto, igual, lanza } from './ayuda.mjs';
import { conBase } from './postgres.mjs';
export const DIA = 86_400_000, HOY = new Date('2026-03-01T10:00:00Z'), en = (dias) => new Date(+HOY + dias * DIA);
/** Una biblioteca con lectores 1 Ana, 2 Luis, 3 Eva y 4 Iván, y tus funciones */
export const estanteria = (usa) => conBase(async ({ url, sql }) => {
  const b = await import('../src/biblioteca.js').catch((e) => { throw new Error(`src/biblioteca.js: ${e.message}`); }), { abrir } = await import('../src/datos.js'), datos = await abrir(url);
  const t = new Proxy(b, { get: (o, n) => { cierto(typeof o[n] === 'function', `Falta escribir y exportar ${String(n)}() en src/biblioteca.js`); return (...a) => o[n](datos, ...a); } });
  try { await sql("INSERT INTO lectores (nombre, correo) VALUES ('Ana', 'ana@correo.dev'), ('Luis', 'luis@correo.dev'), ('Eva', 'eva@correo.dev'), ('Iván', 'ivan@correo.dev')"); return await usa(t, { datos, sql }); } finally { await datos.destroy(); }
});
export const rayuela = (o = {}) => ({ titulo: 'Rayuela', autor: 'Julio Cortázar', isbn: '1', codigos: ['R-2', 'R-1'], ...o });
export const falla = async (f, nombre) => { const e = await lanza(f); igual(e?.constructor.name, nombre, `La clase del error («${e?.message}»)`); return e; };
