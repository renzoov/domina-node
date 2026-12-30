import { cierto, igual, trae } from './ayuda.mjs';
import { conBase } from './postgres.mjs';
import { con } from './web.mjs';
process.env.NODE_ENV = 'test';     // Apollo y Express no llenan la terminal
/** El foro con sus datos de ejemplo. `pide(consulta, variables, quien)` devuelve { data, errors } */
export const foro = (usa) => conBase(async ({ pool, sql }) => {
  const { crearTablas, deEjemplo } = await import('../src/tablas.js'), crearApp = await trae('src/app.js', 'crearApp'); await crearTablas(pool); await deEjemplo(pool);
  const cuenta = { n: 0, hechas: [] }, suya = pool.query.bind(pool), espiada = Object.assign(Object.create(pool), { query: (q, v) => { cuenta.n++; cuenta.hechas.push(String(q?.text ?? q).replace(/\s+/g, ' ').trim()); return suya(q, v); }, connect: () => pool.connect() });
  return con(crearApp({ db: espiada }), (v) => usa(async (query, variables, quien) => { const r = await v.manda('POST', '/graphql', { query, variables }, quien ? { Authorization: `Bearer ${quien}-secreto` } : {}); cierto(r.json, `/graphql responde ${r.estado}: ${r.texto.slice(0, 200)}`); return r.json; }, { sql, cuenta, v }));
});
/** Los datos, y si hay errores, lo dice */
export const bien = (r) => { cierto(!r.errors, `La consulta falla: ${r.errors?.map((e) => e.message).join(' · ')}`); return r.data; };
export const codigo = (r) => r.errors?.[0]?.extensions?.code;
export const falla = (r, c) => igual(codigo(r), c, `El código del error («${r.errors?.[0]?.message ?? 'no hay error'}»)`);
