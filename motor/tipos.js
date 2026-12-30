// TypeScript en el simulador. Como Node, borra los tipos dejando espacios, para que las líneas no se muevan. Además entiende los decoradores de `experimentalDecorators`, como tsx.
import { Parser } from 'acorn';
import { tsPlugin } from '@sveltejs/acorn-typescript';
const TS = Parser.extend(tsPlugin());
const AYUDA = 'const __decora=(ds,o,k,d)=>{const c=k===undefined;let r=c?o:d;for(let i=ds.length-1;i>=0;i--)r=(c?ds[i](r):ds[i](o,k,r))||r;if(!c&&r)Object.defineProperty(o,k,r);return r};';
export function sinTipos(src, { decoradores = true } = {}) {
  const arbol = TS.parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, locations: true }), cambios = []; let ayuda = false; const conDecoradores = decoradores && /^\s*@[A-Z]\w*\(/m.test(src), sobra = [];
  const borra = (a, b) => { if (b > a) cambios.push([a, b, src.slice(a, b).replace(/[^\n]/g, ' ')]); }, pon = (i, s) => cambios.push([i, i, s]);
  const noVa = (m, n) => { throw Object.assign(new SyntaxError(m), { code: 'ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX', loc: n.loc.start }); };
  // Quita una palabra (`readonly`, `?`…) entre dos posiciones
  const palabra = (a, b, re) => { for (const m of src.slice(a, b).matchAll(re)) borra(a + m.index, a + m.index + m[0].length); };
  const ve = (x, padre) => {
    if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach((y) => ve(y, padre)); if (typeof x.type !== 'string') return;
    switch (x.type) {
      case 'TSInterfaceDeclaration': case 'TSTypeAliasDeclaration': case 'TSDeclareFunction': return borra(x.start, x.end);
      case 'TSTypeAnnotation': case 'TSTypeParameterDeclaration': case 'TSTypeParameterInstantiation': return borra(x.start, x.end);
      // La expresión puede ir entre paréntesis, que el árbol no cuenta: `(await f())!`, `(a ?? b) as T`
      case 'TSNonNullExpression': ve(x.expression); return borra(x.end - 1, x.end);
      case 'TSAsExpression': case 'TSSatisfiesExpression': { ve(x.expression); const i = x.expression.end; return borra(i + src.slice(i, x.end).search(/\b(?:as|satisfies)\b/), x.end); }
      case 'TSEnumDeclaration': return x.declare ? borra(x.start, x.end) : noVa('TypeScript enum is not supported in strip-only mode', x);
      case 'TSModuleDeclaration': return borra(x.start, x.end);
      case 'ImportDeclaration': if (x.importKind === 'type') return borra(x.start, x.end); return sueltos(x);
      case 'ExportNamedDeclaration': if (x.exportKind === 'type' || /^TS(Interface|TypeAlias)/.test(x.declaration?.type) || x.declaration?.declare) return borra(x.start, x.end); if (x.specifiers?.length) sueltos(x); break;
      case 'ClassDeclaration': case 'ClassExpression': if (x.declare) return borra(x.start, x.end); return clase(x, padre);
      case 'VariableDeclaration': if (x.declare) return borra(x.start, x.end); break;
      case 'Identifier': if (x.optional && x.typeAnnotation) palabra(x.start + x.name.length, x.typeAnnotation.start, /\?/g); else if (x.optional) palabra(x.start + x.name.length, x.end, /\?/g); break;
      case 'TSParameterProperty': return noVa('TypeScript parameter property is not supported in strip-only mode', x);
    }
    for (const [k, v] of Object.entries(x)) if (k !== 'loc' && k !== 'parent' && v && typeof v === 'object') ve(v, x);
    if (x.type === 'VariableDeclarator' && x.definite) palabra(x.id.start, x.id.end, /!/g);
  };
  const sueltos = (x) => { const van = x.specifiers.filter((e) => (e.importKind ?? e.exportKind) === 'type'); for (const e of van) { let f = e.end; const m = src.slice(f).match(/^\s*,/); if (m) f += m[0].length; borra(e.start, f); } };
  const clase = (x, padre) => {
    if (x.abstract) palabra(x.start, x.body.start, /\babstract\b/g); if (x.implements?.length) { const i = src.slice(x.start, x.body.start).search(/\bimplements\b/); borra(x.start + i, x.body.start); }
    ve(x.typeParameters); ve(x.superClass); ve(x.superTypeParameters); const trasClase = [];
    for (const m of x.body.body) {
      if (m.type === 'TSIndexSignature' || m.type === 'TSDeclareMethod' || m.declare || (m.type === 'MethodDefinition' && !m.value.body) || (m.abstract && m.type !== 'StaticBlock')) { borra(m.start, m.end); continue; }
      if (conDecoradores && m.type === 'PropertyDefinition' && !m.value && !m.static) sobra.push(m); // con `useDefineForClassFields: false`, un campo sin valor no existe
      const ds = m.decorators ?? []; let ini = m.start; if (ds.length) { ini = Math.max(...ds.map((d) => d.end)); if (decoradores) { ayuda = true; trasClase.push(`__decora([${ds.map((d) => limpio(d.expression)).join(',')}],${x.id.name}.prototype,${m.computed ? src.slice(m.key.start, m.key.end) : JSON.stringify(m.key.name ?? m.key.value)},${m.type === 'MethodDefinition' ? `Object.getOwnPropertyDescriptor(${x.id.name}.prototype,${JSON.stringify(m.key.name)})` : 'null'})`); borra(Math.min(...ds.map((d) => d.start)), ini); } }
      if (m.key) { palabra(ini, m.key.start, /\b(?:public|private|protected|readonly|override|abstract)\b/g); const f = m.typeAnnotation?.start ?? (m.value ? (m.type === 'MethodDefinition' ? m.value.start : m.value.start) : m.end); if (m.optional || m.definite) palabra(m.key.end, f, /[?!]/g); if (m.computed) ve(m.key); }
      ve(m.typeAnnotation); if (m.type === 'StaticBlock') ve(m.body); else ve(m.value);
    }
    const dc = x.decorators ?? []; if (!decoradores || !(dc.length || trasClase.length)) return; ayuda = true; const n = x.id.name; if (dc.length) borra(Math.min(...dc.map((d) => d.start)), Math.max(...dc.map((d) => d.end)));
    const exporta = padre?.type === 'ExportNamedDeclaration' || padre?.type === 'ExportDefaultDeclaration', i = src.slice(x.start).search(/\bclass\b/); void i; const donde = x.start + src.slice(x.start, x.body.start).search(/\b(?:abstract\s+)?class\s/);
    if (exporta) { const a = padre.start + src.slice(padre.start, donde).search(/\bexport\b/); const e = src.slice(a).match(/^export(\s+default)?/)[0]; const real = dc.some((d) => a >= d.start && a < d.end) ? null : [a, a + e.length]; if (real) borra(...real); }
    pon(donde, `let ${n}=`); pon(x.end, `;${trasClase.join(';')}${trasClase.length ? ';' : ''}${dc.length ? `${n}=__decora([${dc.map((d) => limpio(d.expression)).join(',')}],${n});` : ''}${exporta ? (padre.type === 'ExportDefaultDeclaration' ? `export default ${n};` : `export{${n}};`) : ''}`);
  };
  const limpio = (e) => sinTiposDe(src.slice(e.start, e.end));
  ve(arbol.body); for (const m of sobra) { for (let i = cambios.length - 1; i >= 0; i--) if (cambios[i][0] >= m.start && cambios[i][1] <= m.end) cambios.splice(i, 1); borra(m.start, m.end); } let js = src; for (const [a, b, s] of cambios.sort((p, q) => q[0] - p[0] || q[1] - p[1])) js = js.slice(0, a) + s + js.slice(b);
  return (ayuda ? AYUDA : '') + js;
}
const sinTiposDe = (t) => { const r = sinTipos(`(${t})`, {}); return r; };
globalThis.__sinTipos = sinTipos;
