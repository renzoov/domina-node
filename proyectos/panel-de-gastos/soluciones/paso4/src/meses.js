export const esMes = (t) => /^\d{4}-(0[1-9]|1[0-2])$/.test(t);

/** masMeses('2026-01', -1) → '2025-12' */
export function masMeses(mes, cuantos) {
  const [a, m] = mes.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1 + cuantos, 1)).toISOString().slice(0, 7);
}

export const mesDe = (fecha) => `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
