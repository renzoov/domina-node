// El contrato que cumplen las cinco: abrir(url, mirar) → { pedidos, crear, cerrar }. mirar(sql) recibe cada consulta que sale.
export function abrir(url, mirar = () => {}) {
  return {
    async pedidos({ clienteId, cuantos = 20 } = {}) {},
    async crear({ clienteId, lineas }) {},
    async cerrar() {},
  };
}
