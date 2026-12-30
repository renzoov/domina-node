import { cierto, igual, lanza } from './ayuda.mjs';
import { cuadra, falla, hay, tienda } from './tienda.mjs';
export default [
  ['Comprar suma, sacar resta, y cada cosa deja su movimiento', () => tienda(async (t, { sql }) => { igual((await t.comprar('TAZA', 5)).hay, 15); igual((await t.sacar('TAZA', 3)).hay, 12); igual((await sql("SELECT cantidad, motivo::text FROM movimientos m JOIN productos p ON p.id = m.producto_id WHERE sku = 'TAZA' ORDER BY m.id")), [{ cantidad: 10, motivo: 'compra' }, { cantidad: 5, motivo: 'compra' }, { cantidad: -3, motivo: 'venta' }]); await cuadra(sql); })],
  ['No se saca lo que no hay, y no queda ningún apunte', () => tienda(async (t, { sql }) => { await falla(() => t.sacar('LAMP', 2), 'SinExistencias'); await falla(() => t.sacar('NADA', 1), 'NoExiste'); igual(await hay(t, 'LAMP'), [1]); igual((await sql('SELECT 1 FROM movimientos')).length, 3); })],
  ['Cantidades sin sentido: `NoVale`', () => tienda(async (t) => { for (const n of [0, -1, 1.5, '2', NaN, undefined, 1e9]) { await falla(() => t.comprar('TAZA', n), 'NoVale'); await falla(() => t.sacar('TAZA', n), 'NoVale'); } igual(await hay(t, 'TAZA'), [10]); })],
  ['Treinta a la vez por diez tazas: diez salen', () => tienda(async (t, { sql }) => { const r = await Promise.allSettled(Array.from({ length: 30 }, () => t.sacar('TAZA', 1))); igual(r.filter((x) => x.status === 'fulfilled').length, 10); igual(await hay(t, 'TAZA'), [0]); await cuadra(sql); })],
  ['Un movimiento de cero no entra en la base', () => tienda(async (t, { sql }) => cierto(await lanza(() => sql("INSERT INTO movimientos (producto_id, cantidad, motivo) VALUES (1, 0, 'ajuste')")), 'Falta un check en movimientos'))],
];
