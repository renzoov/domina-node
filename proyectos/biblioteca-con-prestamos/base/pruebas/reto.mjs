import { igual, trae } from './ayuda.mjs';
import { HOY, en, estanteria, falla, rayuela } from './estanteria.mjs';
import { con } from './web.mjs';
/** Rayuela, con sus dos ejemplares en casa de Ana y de Luis. Eva e Iván la reservan */
const lleno = async (t) => { const libroId = await t.alta(rayuela()); await t.prestar({ codigo: 'R-1', lectorId: 1 }, HOY); await t.prestar({ codigo: 'R-2', lectorId: 2 }, HOY); for (const lectorId of [3, 4]) await t.reservar({ libroId, lectorId }, HOY); return libroId; };
const quedan = async (sql) => (await sql('SELECT lector_id FROM reservas ORDER BY id')).map((r) => r.lector_id);
export default [
  ['A los tres días justos vale; después, le toca a la siguiente', () => estanteria(async (t, { sql }) => { await lleno(t); await t.devolver('R-1', en(1)); igual([await t.caducar(en(4)), await quedan(sql)], [[], [3, 4]], 'A los tres días justos'); igual([await t.caducar(en(4.01)), await quedan(sql)], [['ivan@correo.dev'], [4]], 'Un rato después'); await falla(() => t.prestar({ codigo: 'R-1', lectorId: 3 }, en(5)), 'NoSePuede'); await t.prestar({ codigo: 'R-1', lectorId: 4 }, en(5)); })],
  ['Sin ejemplar que recoger, no caduca', () => estanteria(async (t, { sql }) => { await lleno(t); igual([await t.caducar(en(20)), await quedan(sql)], [[], [3, 4]]); await t.devolver('R-1', en(20)); igual([await t.caducar(en(22)), await quedan(sql)], [[], [3, 4]], 'Dos días después de avisar a Eva'); })],
  ['No se avisa dos veces, y los días empiezan con el aviso', () => estanteria(async (t, { sql }) => { await lleno(t); await t.devolver('R-1', en(1)); await t.caducar(en(10)); igual([await t.caducar(en(10)), await t.caducar(en(12)), await quedan(sql)], [[], [], [4]]); igual([await t.caducar(en(13.01)), await quedan(sql)], [[], []], 'Tres días después de avisar a Iván'); })],
  ['Dos ejemplares, dos plazos', () => estanteria(async (t, { sql }) => { await lleno(t); await t.devolver('R-1', en(1)); await t.devolver('R-2', en(3)); igual([await t.caducar(en(5)), await quedan(sql)], [[], [4]], 'Eva pierde el suyo; Iván ya estaba avisado'); await t.prestar({ codigo: 'R-1', lectorId: 1 }, en(5)); await t.prestar({ codigo: 'R-2', lectorId: 4 }, en(5)); })],
  ['Si nadie espera, es para quien llegue', () => estanteria(async (t) => { await lleno(t); await t.devolver('R-1', en(1)); await t.caducar(en(5)); await t.caducar(en(9)); await t.prestar({ codigo: 'R-1', lectorId: 1 }, en(9)); })],
  ['En la web, `POST /reservas/caducar`', () => estanteria(async (t, { datos }) => { await lleno(t); await t.devolver('R-1', en(1)); await con((await trae('src/app.js', 'crearApp'))({ datos }), async (v) => { const r = await v.manda('POST', '/reservas/caducar'); igual([r.estado, r.json], [200, Date.now() > +en(4) ? ['ivan@correo.dev'] : []]); }); })],
];
