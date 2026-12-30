import { readFileSync } from 'node:fs';
import { cierto, igual, lanza } from './ayuda.mjs';
import { conBase } from './postgres.mjs';
export const DIA = '2030-03-11';
/** La clínica: médicos 1 Vega, 2 Soto y 3 Ríos (que ya no trabaja), pacientes 1 Ana, 2 Luis y 3 Eva, y tus funciones */
export const clinica = (usa) => conBase(async ({ url, sql }) => {
  await sql(readFileSync('tablas.sql', 'utf8'));
  await sql("INSERT INTO medicos (nombre, especialidad, activo) VALUES ('Vega', 'General', true), ('Soto', 'Piel', true), ('Ríos', 'General', false)"); await sql("INSERT INTO pacientes (nombre, correo, nota_privada) VALUES ('Ana', 'ana@correo.dev', 'le dan miedo las agujas'), ('Luis', 'luis@correo.dev', NULL), ('Eva', 'eva@correo.dev', NULL)");
  const c = await import('../src/clinica.js').catch((e) => { throw new Error(`src/clinica.js: ${e.message}`); }), { abrir } = await import('../src/modelos.js'), m = abrir(url);
  const t = new Proxy(c, { get: (o, n) => { cierto(typeof o[n] === 'function', `Falta escribir y exportar ${String(n)}() en src/clinica.js`); return (...a) => o[n](m, ...a); } });
  const pon = async (medico, paciente, inicio, estado = 'pedida') => (await sql('INSERT INTO citas (medico_id, paciente_id, inicio, estado) VALUES ($1, $2, $3, $4) RETURNING id', [medico, paciente, inicio.includes('T') ? inicio : `${DIA}T${inicio}:00Z`, estado]))[0].id;
  try { return await usa(t, { m, sql, pon }); } finally { await m.db.close(); }
});
export const falla = async (f, nombre) => { const e = await lanza(f); igual(e && (e.name === 'Error' ? e.constructor.name : e.name), nombre, `La clase del error («${e?.message}»)`); return e; };
