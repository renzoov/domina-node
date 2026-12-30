// El almacén de datos, con PostgreSQL.
export function abrirPostgres(url, { ahora = () => new Date() } = {}) {
  return {
    async prepara() {},
    async productos() { return []; },
    async ponProducto(producto) {},
    async cierra() {},
  };
}
