// PostgreSQL de verdad (PGlite, compilado a WebAssembly) detrás del puerto 5432 del simulador. Habla el protocolo real, así que `pg`, Knex, Prisma… no notan la diferencia.
// Hay una sola sesión para todas las conexiones: mientras una tiene una transacción abierta, las demás esperan su turno.
import { PGlite } from '@electric-sql/pglite';
const texto = new TextEncoder(), junta = (ps) => { const r = new Uint8Array(ps.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of ps) { r.set(p, i); i += p.length; } return r; };
const mensaje = (tipo, ...partes) => { const c = junta(partes.map((p) => (typeof p === 'string' ? texto.encode(p + '\0') : p))), r = new Uint8Array(c.length + 5); r[0] = tipo.charCodeAt(0); new DataView(r.buffer).setUint32(1, c.length + 4); r.set(c, 5); return r; };
const entero = (n) => { const b = new Uint8Array(4); new DataView(b.buffer).setInt32(0, n); return b; };
const PARAMETROS = { server_version: '19.0', server_encoding: 'UTF8', client_encoding: 'UTF8', DateStyle: 'ISO, MDY', IntervalStyle: 'postgres', TimeZone: 'UTC', integer_datetimes: 'on', standard_conforming_strings: 'on', in_hot_standby: 'off', is_superuser: 'on', session_authorization: 'postgres', application_name: '' };
// Cada conexión tiene sus consultas preparadas: como la sesión es una, su nombre lleva el número de la conexión
const propia = (m, tipo, pid) => {
  const corte = (i) => { while (m[i]) i++; return i; }; let i = 5; if (tipo === 'B') i = corte(5) + 1; else if (tipo !== 'P') { if (m[5] !== 83) return m; i = 6; }
  return m[i] ? mensaje(tipo, m.slice(5, i), texto.encode(`c${pid}_`), m.slice(i)) : m;
};
export async function creaPostgres({ sql, base = 'notas', ...op }) {
  const db = await PGlite.create({ database: base, ...op }); await db.exec("SET TIME ZONE 'UTC'"); if (sql) await db.exec(sql);
  let duena = null, numero = 100; const cola = [];
  /** Atiende una conexión de `node:net` */
  const atiende = (s) => {
    let b = new Uint8Array(0), saludo = true, lote = []; const yo = { nombres: new Set(), pid: ++numero, fuera: false };
    const corre = (bytes) => {
      if (yo.fuera) return; const r = db.execProtocolRawSync(bytes); s.write(r); duena = db.isInTransaction() ? yo : null;
    };
    const turno = (bytes) => { cola.push([yo, () => corre(bytes)]); reparte(); };
    s.on('data', (t) => {
      b = junta([b, t]);
      for (;;) {
        const v = new DataView(b.buffer, b.byteOffset, b.length);
        if (saludo) {
          if (b.length < 8) return; const n = v.getUint32(0), cod = v.getUint32(4); if (b.length < n) return; const c = b.slice(8, n); b = b.slice(n);
          if (cod === 80877103 || cod === 80877104) { s.write(texto.encode('N')); continue; } if (cod === 80877102) { s.end(); return; }
          const d = new TextDecoder().decode(c).split('\0'), usuario = d[d.indexOf('user') + 1], i = d.indexOf('database'); yo.base = i < 0 ? usuario : d[i + 1]; saludo = false; yo.clave = usuario; s.write(mensaje('R', entero(3))); continue;
        }
        if (yo.clave) { // pide la contraseña, como hace PostgreSQL
          if (b.length < 5) return; const n = v.getUint32(1) + 1; if (b.length < n) return; const dada = new TextDecoder().decode(b.slice(5, n - 1)), usuario = yo.clave; b = b.slice(n); yo.clave = null;
          const mal = dada !== 'secreto' || usuario !== 'postgres' ? ['28P01', `password authentication failed for user "${usuario}"`] : yo.base !== base ? ['3D000', `database "${yo.base}" does not exist`] : null;
          if (mal) { s.write(mensaje('E', `SFATAL`, `VFATAL`, `C${mal[0]}`, `M${mal[1]}`, new Uint8Array(1))); s.end(); return; }
          s.write(junta([mensaje('R', entero(0)), ...Object.entries(PARAMETROS).map(([k, x]) => mensaje('S', k, x)), mensaje('K', entero(yo.pid), entero(1)), mensaje('Z', texto.encode('I'))])); continue;
        }
        if (b.length < 5) return; const n = v.getUint32(1) + 1; if (b.length < n) return; let m = b.slice(0, n); b = b.slice(n); const tipo = String.fromCharCode(m[0]); if ('PBDC'.includes(tipo)) m = propia(m, tipo, yo.pid);
        if (tipo === 'X') { s.end(); return; }
        lote.push(m); if ('QSHFdcf'.includes(tipo)) { const todo = junta(lote); lote = []; turno(todo); }
      }
    });
    const acaba = () => { if (yo.fuera) return; yo.fuera = true; if (duena === yo) { db.execProtocolRawSync(mensaje('Q', 'ROLLBACK')); duena = null; reparte(); } };
    s.on('close', acaba); s.on('end', acaba); s.on('error', () => {});
  };
  const reparte = () => { for (let i = 0; i < cola.length; ) { const [q, f] = cola[i]; if (duena && duena !== q) { i++; continue; } cola.splice(i, 1); f(); i = 0; } };
  return { atiende, db, get esperan() { return cola.length; } };
}
globalThis.__creaPostgres = creaPostgres;
