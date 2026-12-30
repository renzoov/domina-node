import viejo, { sumar } from './lib/viejo.cjs';
console.log(sumar(2, 3), viejo.sumar === sumar, Object.keys(viejo));
