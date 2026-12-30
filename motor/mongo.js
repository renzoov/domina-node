// Un MongoDB pequeño detrás del puerto 27017 del simulador: habla su protocolo (OP_MSG con BSON), y las consultas las resuelve `mingo`. Cubre lo que usan las lecciones; las salidas se comparan con un MongoDB real.
import { serialize, deserialize, ObjectId, calculateObjectSize } from 'bson';
import { Query, Aggregator, updateOne } from 'mingo';
const copia = (d) => deserialize(serialize({ d }), { promoteBuffers: false }).d, llave = (v) => JSON.stringify(v instanceof ObjectId ? { $oid: v.toHexString() } : v instanceof Date ? { $date: +v } : v), igual = (a, b) => { const x = serialize({ a }), y = serialize({ a: b }); return x.length === y.length && x.every((n, i) => n === y[i]); };
class Fallo extends Error { constructor(code, codeName, m, x = {}) { super(m); Object.assign(this, { code, codeName, x }); } }
const de = (d, ruta) => ruta.split('.').reduce((v, k) => (Array.isArray(v) && !/^\d+$/.test(k) ? v.map((e) => e?.[k]) : v?.[k]), d);
const escrito = (v) => (typeof v === 'string' ? JSON.stringify(v) : v instanceof ObjectId ? `ObjectId('${v.toHexString()}')` : v instanceof Date ? `new Date(${+v})` : v === undefined || v === null ? 'null' : typeof v === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${k}: ${escrito(x)}`).join(', ')} }` : String(v));
// MongoDB conserva el orden de los campos del documento, y pone detrás los calculados en el orden en que se piden
const ordena = (v, d, p) => { if (!v || typeof v !== 'object' || Array.isArray(v) || !d) return v; const ks = [...new Set([...Object.keys(d), ...Object.keys(p).map((k) => k.split('.')[0])])].filter((k) => k in v); return Object.fromEntries([...ks, ...Object.keys(v).filter((k) => !ks.includes(k))].map((k) => [k, v[k]])); };
export function creaMongo({ datos = {}, base = 'notas' } = {}) {
  const bases = new Map(), cursores = new Map(), tratos = new Map(); let nCursor = 1000, nRespuesta = 1;
  const nueva = () => ({ docs: [], indices: [{ v: 2, key: { _id: 1 }, name: '_id_' }] });
  const deBase = (b) => bases.get(b) ?? bases.set(b, new Map()).get(b), col = (cx, n, crea) => { const m = cx.datos ?? deBase(cx.db); return m.get(n) ?? (crea ? m.set(n, nueva()).get(n) : nueva()); };
  for (const [n, ds] of Object.entries(datos)) { const c = nueva(); c.docs = ds.map((d) => (d._id === undefined ? { _id: new ObjectId(), ...d } : d)); deBase(base).set(n, c); }
  const mira = (cx, n, c, d, salvo) => { for (const i of c.indices) if (i.unique || i.name === '_id_') {
    const ks = Object.keys(i.key), v = ks.map((k) => de(d, k)); if (i.sparse && v.every((x) => x === undefined)) continue; if (i.partialFilterExpression && !new Query(i.partialFilterExpression).test(d)) continue;
    if (c.docs.some((o) => o !== salvo && (!i.partialFilterExpression || new Query(i.partialFilterExpression).test(o)) && ks.every((k, j) => llave(de(o, k) ?? null) === llave(v[j] ?? null)))) { const kv = Object.fromEntries(ks.map((k, j) => [k, v[j] ?? null])); throw new Fallo(11000, 'DuplicateKey', `E11000 duplicate key error collection: ${cx.db}.${n} index: ${i.name} dup key: ${escrito(kv)}`, { keyPattern: i.key, keyValue: kv }); }
  } };
  // Dentro de una transacción se trabaja sobre una copia. Tocar un documento que cambió fuera, o que otra tiene tomado, es un conflicto
  const toca = (cx, n, id) => { const t = cx.trato, k = n + llave(id); for (const o of tratos.values()) if (o !== t && o.db === cx.db && o.tocados.has(k)) throw new Fallo(112, 'WriteConflict', 'Caused by :: Write conflict during plan execution and yielding is disabled. :: Please retry your operation or multi-document transaction.', { errorLabels: ['TransientTransactionError'] }); if (!t) return; const busca = (m) => m.get(n)?.docs.find((d) => llave(d._id) === llave(id)); if (!t.tocados.has(k)) { const a = busca(deBase(cx.db)), b = busca(t.base); if (!igual(a ?? null, b ?? null)) throw new Fallo(112, 'WriteConflict', 'Caused by :: Write conflict during plan execution and yielding is disabled. :: Please retry your operation or multi-document transaction.', { errorLabels: ['TransientTransactionError'] }); t.tocados.set(k, [n, id]); } };
  const opciones = (cx) => ({ collectionResolver: (n) => col(cx, n).docs, processingMode: 'CLONE_INPUT', useStrictMode: true });
  const busca = (cx, docs, q = {}, { sort, skip, limit, projection } = {}) => { let c = new Query(q, opciones(cx)).find(docs); if (sort && Object.keys(sort).length) c = c.sort(sort); if (skip) c = c.skip(skip); if (limit) c = c.limit(Math.abs(limit)); const r = c.all(); return projection && Object.keys(projection).length ? r.map((d) => ordena(new Query({}, opciones(cx)).find([d], projection).all()[0], d, projection)) : r; };
  const etapas = (cx, ds, p) => { for (const e of p) { const a = ds; if (e.$facet) { ds = [Object.fromEntries(Object.entries(e.$facet).map(([k, sub]) => [k, etapas(cx, a, sub)]))]; continue; } ds = new Aggregator([e], opciones(cx)).run(ds); if (e.$project) ds = ds.map((v, i) => ordena(v, Object.fromEntries(Object.keys(a[i]).filter((k) => typeof (e.$project[k] ?? 1) !== 'object' && typeof (e.$project[k] ?? 1) !== 'string').map((k) => [k, 1])), e.$project)); } return ds; };
  const cambia = (d, u, q, filtros) => {
    if (Array.isArray(u)) return new Aggregator(u).run([copia(d)])[0]; const ks = Object.keys(u);
    if (!ks.length || ks[0][0] !== '$') return { _id: d._id, ...Object.fromEntries(Object.entries(u).filter(([k]) => k !== '_id')) };
    if (u.$set?._id !== undefined && llave(u.$set._id) !== llave(d._id)) throw new Fallo(66, 'ImmutableField', "Performing an update on the path '_id' would modify the immutable field '_id'");
    const n = copia(d); updateOne([n], q, u, { arrayFilters: filtros ?? [] }); return n;
  };
  const semilla = (q) => { const r = {}; for (const [k, v] of Object.entries(q)) { if (k === '$and') v.forEach((x) => Object.assign(r, semilla(x))); else if (k[0] !== '$') { const x = v && typeof v === 'object' && Object.keys(v)[0]?.[0] === '$' ? v.$eq : v; if (x !== undefined) { const ps = k.split('.'); let o = r; while (ps.length > 1) o = o[ps.shift()] ??= {}; o[ps[0]] = x; } } } return r; };
  const inserta = (cx, n, d) => { const c = col(cx, n, true); if (d._id === undefined) d = { _id: new ObjectId(), ...d }; if (calculateObjectSize(d) > 16777216) throw new Fallo(10334, 'BSONObjectTooLarge', 'BSONObj size is invalid (over 16MB)'); mira(cx, n, c, d); toca(cx, n, d._id); c.docs.push(d); return d; };
  const conUpsert = (cx, n, q, u, filtros) => { let d = semilla(q); if (Array.isArray(u)) d = new Aggregator(u).run([d])[0]; else if (Object.keys(u)[0]?.[0] !== '$') d = { ...(d._id !== undefined ? { _id: d._id } : {}), ...u }; else { const { $setOnInsert: s, ...r } = u; const x = { ...r, ...(s || r.$set ? { $set: { ...s, ...r.$set } } : {}) }; updateOne([d], {}, x, { arrayFilters: filtros ?? [] }); } return inserta(cx, n, d); };
  const sinAlta = (u) => { if (Array.isArray(u) || !u.$setOnInsert) return u; const { $setOnInsert: _, ...r } = u; return r; };
  const pon = (cx, n, c, d, u, q, filtros) => { u = sinAlta(u); if (!Array.isArray(u) && !Object.keys(u).length) return [d, false]; const nuevo = cambia(d, u, q, filtros); if (igual(nuevo, d)) return [d, false]; toca(cx, n, d._id); mira(cx, n, c, nuevo, d); c.docs[c.docs.indexOf(d)] = nuevo; return [nuevo, true]; };
  const quita = (cx, n, c, d) => { toca(cx, n, d._id); c.docs.splice(c.docs.indexOf(d), 1); };
  const porIds = (cx, c, q, o) => { const ids = new Set(busca(cx, c.docs, q, o).map((d) => llave(d._id))); return o?.sort ? [...ids].map((i) => c.docs.find((d) => llave(d._id) === i)) : c.docs.filter((d) => ids.has(llave(d._id))); };
  const cursor = (ns, docs, tanda = 101, clase = 'firstBatch') => { const van = docs.splice(0, tanda); let id = 0; if (docs.length) { id = ++nCursor; cursores.set(id, { ns, docs }); } return { cursor: { [clase]: van, id: BigInt(id), ns } }; };
  const cada = (ops, orden, f) => { const malos = []; for (const [index, o] of ops.entries()) try { f(o, index); } catch (e) { if (!(e instanceof Fallo) || e.code === 112) throw e; malos.push({ index, code: e.code, errmsg: e.message, ...e.x }); if (orden !== false) break; } return malos.length ? { writeErrors: malos } : {}; };
  const hola = () => ({ helloOk: true, isWritablePrimary: true, ismaster: true, setName: 'rs0', setVersion: 1, primary: 'localhost:27017', me: 'localhost:27017', hosts: ['localhost:27017'], maxBsonObjectSize: 16777216, maxMessageSizeBytes: 48000000, maxWriteBatchSize: 100000, localTime: new Date(), logicalSessionTimeoutMinutes: 30, connectionId: 1, minWireVersion: 0, maxWireVersion: 25, readOnly: false });
  const ordenes = {
    hello: hola, ismaster: hola, isMaster: hola, ping: () => ({}), endSessions: () => ({}), killCursors: (c) => { c.cursors.forEach((i) => cursores.delete(Number(i))); return {}; },
    buildInfo: () => ({ version: '8.0.17', versionArray: [8, 0, 17, 0] }), getParameter: () => ({}), connectionStatus: () => ({ authInfo: { authenticatedUsers: [], authenticatedUserRoles: [] } }),
    insert: (c, cx) => { let n = 0; const m = cada(c.documents, c.ordered, (d) => { inserta(cx, c.insert, d); n++; }); return { n, ...m }; },
    find: (c, cx) => { const ds = busca(cx, col(cx, c.find).docs, c.filter, c); return cursor(`${cx.db}.${c.find}`, ds, c.singleBatch ? Infinity : c.batchSize ?? 101); },
    // Un plan sencillo: usa el índice que más campos seguidos del filtro aprovecha; si además trae el orden pedido, no hay que ordenar
    explain: (c, cx) => {
      const f = c.explain; if (!f?.find) throw new Fallo(9, 'FailedToParse', 'solo se simula el explain de find');
      const x = col(cx, f.find), q = f.filter ?? {}, orden = Object.entries(f.sort ?? {}), sirve = (i) => { const ks = Object.entries(i.key); let n = 0; while (ks[n] && q[ks[n][0]] !== undefined) n++; const s = (g) => orden.every(([k, v], j) => ks[n + j]?.[0] === k && Math.sign(ks[n + j][1]) === Math.sign(v) * g); return { i, n, ordenado: orden.length > 0 && (s(1) || s(-1)) }; };
      const mejor = [{ name: '_id_', key: { _id: 1 } }, ...(x.indices ?? []).filter((i) => i.name !== '_id_')].map(sirve).filter((m) => m.n || m.ordenado).sort((a, b) => b.n - a.n || b.ordenado - a.ordenado)[0];
      const parte = mejor && Object.fromEntries(Object.keys(mejor.i.key).slice(0, mejor.n).map((k) => [k, q[k]])), vistos = busca(cx, x.docs, parte ?? {}).length, salen = busca(cx, x.docs, q, { skip: f.skip, limit: f.limit }).length;
      let plan = mejor ? { stage: 'FETCH', inputStage: { stage: 'IXSCAN', keyPattern: mejor.i.key, indexName: mejor.i.name, direction: 'forward' } } : { stage: 'COLLSCAN', direction: 'forward' };
      if (orden.length && !mejor?.ordenado) plan = { stage: 'SORT', sortPattern: f.sort, inputStage: plan };
      return { queryPlanner: { namespace: `${cx.db}.${f.find}`, parsedQuery: q, winningPlan: plan, rejectedPlans: [] }, ...(c.verbosity === 'queryPlanner' ? {} : { executionStats: { executionSuccess: true, nReturned: salen, executionTimeMillis: 0, totalKeysExamined: mejor ? vistos : 0, totalDocsExamined: vistos } }) };
    },
    getMore: (c) => { const k = cursores.get(Number(c.getMore)); if (!k) throw new Fallo(43, 'CursorNotFound', `cursor id ${c.getMore} not found`); cursores.delete(Number(c.getMore)); const r = cursor(k.ns, k.docs, c.batchSize ?? 1000, 'nextBatch'); if (Number(r.cursor.id)) { cursores.set(Number(c.getMore), k); cursores.delete(Number(r.cursor.id)); r.cursor.id = c.getMore; } return r; },
    update: (c, cx) => { let n = 0, nModified = 0; const upserted = []; const m = cada(c.updates, c.ordered, (o, index) => { const x = col(cx, c.update), ds = porIds(cx, x, o.q), van = o.multi ? ds : ds.slice(0, 1); for (const d of van) { n++; if (pon(cx, c.update, x, d, o.u, o.q, o.arrayFilters)[1]) nModified++; } if (!van.length && o.upsert) { upserted.push({ index, _id: conUpsert(cx, c.update, o.q, o.u, o.arrayFilters)._id }); n++; } }); return { n, nModified, ...(upserted.length ? { upserted } : {}), ...m }; },
    delete: (c, cx) => { let n = 0; const m = cada(c.deletes, c.ordered, (o) => { const x = col(cx, c.delete); for (const d of porIds(cx, x, o.q).slice(0, o.limit || Infinity)) { quita(cx, c.delete, x, d); n++; } }); return { n, ...m }; },
    findAndModify: (c, cx) => {
      const nom = c.findAndModify, x = col(cx, nom), d = porIds(cx, x, c.query, { sort: c.sort })[0], ver = (v) => (v && c.fields && Object.keys(c.fields).length ? busca(cx, [v], {}, { projection: c.fields })[0] : v ?? null);
      if (c.remove) { if (d) quita(cx, nom, x, d); return { lastErrorObject: { n: d ? 1 : 0 }, value: ver(d) }; }
      if (!d) { if (!c.upsert) return { lastErrorObject: { n: 0, updatedExisting: false }, value: null }; const y = conUpsert(cx, nom, c.query ?? {}, c.update, c.arrayFilters); return { lastErrorObject: { n: 1, updatedExisting: false, upserted: y._id }, value: c.new ? ver(y) : null }; }
      const [y] = pon(cx, nom, x, d, c.update, c.query ?? {}, c.arrayFilters); return { lastErrorObject: { n: 1, updatedExisting: true }, value: ver(c.new ? y : d) };
    },
    count: (c, cx) => ({ n: busca(cx, col(cx, c.count).docs, c.query, c).length }),
    distinct: (c, cx) => { const v = new Map(); for (const d of busca(cx, col(cx, c.distinct).docs, c.query)) for (const x of [de(d, c.key)].flat(9)) if (x !== undefined) v.set(llave(x), x); return { values: [...v.values()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)) }; },
    aggregate: (c, cx) => { const ult = c.pipeline.at(-1)?.$out, ds = etapas(cx, typeof c.aggregate === 'string' ? col(cx, c.aggregate).docs : [{}], ult ? c.pipeline.slice(0, -1) : c.pipeline); if (ult) { const x = nueva(); x.docs = ds; (cx.datos ?? deBase(cx.db)).set(ult, x); return cursor(`${cx.db}.${c.aggregate}`, []); } return cursor(`${cx.db}.${c.aggregate}`, ds, c.cursor?.batchSize ?? 101); },
    createIndexes: (c, cx) => { const x = col(cx, c.createIndexes, true), antes = x.indices.length; for (const { key, name, ...o } of c.indexes) { if (x.indices.some((i) => i.name === name)) continue; const i = { v: 2, key, name, ...o }; if (i.unique) { const v = new Map(); for (const d of x.docs) { if (i.sparse && Object.keys(key).every((k) => de(d, k) === undefined)) continue; const kv = Object.fromEntries(Object.keys(key).map((k) => [k, de(d, k) ?? null])), l = llave(kv); if (v.has(l)) throw new Fallo(11000, 'DuplicateKey', `Index build failed: E11000 duplicate key error collection: ${cx.db}.${c.createIndexes} index: ${name} dup key: ${escrito(kv)}`, { keyPattern: key, keyValue: kv }); v.set(l, 1); } } x.indices.push(i); } return { numIndexesBefore: antes, numIndexesAfter: x.indices.length, createdCollectionAutomatically: false }; },
    listIndexes: (c, cx) => { if (!deBase(cx.db).has(c.listIndexes)) throw new Fallo(26, 'NamespaceNotFound', `ns does not exist: ${cx.db}.${c.listIndexes}`); return cursor(`${cx.db}.${c.listIndexes}`, [...col(cx, c.listIndexes).indices]); },
    dropIndexes: (c, cx) => { const x = col(cx, c.dropIndexes), n = x.indices.length; x.indices = x.indices.filter((i) => i.name === '_id_' || (c.index !== '*' && i.name !== c.index)); return { nIndexesWas: n }; },
    create: (c, cx) => { if (deBase(cx.db).has(c.create)) throw new Fallo(48, 'NamespaceExists', `Collection ${cx.db}.${c.create} already exists.`); col(cx, c.create, true); return {}; },
    drop: (c, cx) => { deBase(cx.db).delete(c.drop); return { ns: `${cx.db}.${c.drop}` }; }, dropDatabase: (_c, cx) => { bases.delete(cx.db); return { dropped: cx.db }; },
    listCollections: (c, cx) => cursor(`${cx.db}.$cmd.listCollections`, busca(cx, [...deBase(cx.db).keys()].map((name) => ({ name, type: 'collection', options: {}, info: { readOnly: false } })), c.filter)),
    listDatabases: () => ({ databases: [...bases.keys()].map((name) => ({ name, sizeOnDisk: 8192, empty: false })), totalSize: 8192 }),
    commitTransaction: (_c, _x, id) => { const t = tratos.get(id); tratos.delete(id); if (t) for (const [n, i] of t.tocados.values()) { const k = llave(i), v = t.datos.get(n)?.docs.find((d) => llave(d._id) === k), m = col({ db: t.db }, n, true), j = m.docs.findIndex((d) => llave(d._id) === k); if (v && j >= 0) m.docs[j] = v; else if (v) m.docs.push(v); else if (j >= 0) m.docs.splice(j, 1); } return {}; },
    abortTransaction: (_c, _x, id) => { tratos.delete(id); return {}; },
  };
  const responde = (c) => {
    const n = Object.keys(c)[0], id = c.lsid && c.txnNumber !== undefined && c.autocommit === false ? llave(c.lsid.id.toString('hex')) + c.txnNumber : null, cx = { db: c.$db };
    try {
      if (!ordenes[n]) throw new Fallo(59, 'CommandNotFound', `no such command: '${n}'`);
      if (id && c.startTransaction) { const doble = () => new Map([...deBase(cx.db)].map(([k, v]) => [k, { docs: copia(v.docs), indices: v.indices }])); tratos.set(id, { db: cx.db, datos: doble(), base: doble(), tocados: new Map() }); }
      if (id && tratos.has(id)) { cx.trato = tratos.get(id); cx.datos = cx.trato.datos; } else if (id && !/Transaction$/.test(n)) throw new Fallo(251, 'NoSuchTransaction', 'Given transaction number does not match any in-progress transactions.', { errorLabels: ['TransientTransactionError'] });
      const antes = cx.db && !id && /^(insert|update|delete|findAndModify)$/.test(n) ? null : 1; void antes; return { ...ordenes[n](c, cx, id), ok: 1 };
    } catch (e) { if (id && !(n === 'commitTransaction')) tratos.delete(id); return { ok: 0, errmsg: /^unknown top level/.test(e.message) ? e.message + ". If you have a field name that starts with a '$' symbol, consider using $getField or $setField." : e.message, code: e.code ?? 2, codeName: e.codeName ?? 'BadValue', ...(e.x ?? {}) }; }
  };
  const atiende = (s) => {
    let b = new Uint8Array(0);
    s.on('data', (t) => {
      const j = new Uint8Array(b.length + t.length); j.set(b); j.set(t, b.length); b = j;
      while (b.length >= 16) {
        const v = new DataView(b.buffer, b.byteOffset, b.length), n = v.getInt32(0, true); if (b.length < n) return; const pet = v.getInt32(4, true), op = v.getInt32(12, true), m = b.slice(16, n); b = b.slice(n); const w = new DataView(m.buffer); let c = {}, marcas = 0;
        const doc = (i) => { const l = w.getInt32(i, true); return [deserialize(m.slice(i, i + l), { promoteBuffers: false }), i + l]; };
        if (op === 2013) { marcas = w.getUint32(0, true); const tope = m.length - (marcas & 1 ? 4 : 0); const listas = {}; for (let i = 4; i < tope; ) { const k = m[i++]; if (k === 0) { const [d, f] = doc(i); c = d; i = f; } else { const fin = i + w.getInt32(i, true); i += 4; let z = i; while (m[z]) z++; const nom = new TextDecoder().decode(m.slice(i, z)); i = z + 1; listas[nom] = []; while (i < fin) { const [d, f] = doc(i); listas[nom].push(d); i = f; } } } Object.assign(c, listas); }
        else if (op === 2004) { let i = 4; while (m[i]) i++; c = doc(i + 9)[0]; c = { ...c, $db: 'admin' }; } else { s.destroy(); return; }
        const r = responde(c); if (marcas & 2) continue; const d = serialize(r, { ignoreUndefined: true }), leg = op === 2004, sale = new Uint8Array(16 + (leg ? 20 : 5) + d.length), x = new DataView(sale.buffer); x.setInt32(0, sale.length, true); x.setInt32(4, nRespuesta++, true); x.setInt32(8, pet, true); x.setInt32(12, leg ? 1 : 2013, true); if (leg) x.setInt32(32, 1, true); sale.set(d, 16 + (leg ? 20 : 5)); s.write(sale);
      }
    });
    s.on('error', () => {});
  };
  return { atiende };
}
