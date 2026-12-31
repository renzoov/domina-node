/** Cuenta en memoria y escribe de golpe cada cierto tiempo: mil visitas, una sola escritura. */
export function crearContador({ db, ahora, cada = 2000 }) {
  let porEscribir = new Map();
  const sube = db.prepare(`INSERT INTO visitas VALUES (?, ?, ?)
    ON CONFLICT DO UPDATE SET cuantas = cuantas + excluded.cuantas`);

  function vuelca() {
    if (!porEscribir.size) return;
    const lote = porEscribir;
    porEscribir = new Map();
    db.exec('BEGIN');
    try {
      for (const [clave, n] of lote) {
        const [codigo, dia] = clave.split(' ');
        sube.run(codigo, dia, n);
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      // No se pierden: vuelven a la cuenta
      for (const [clave, n] of lote) porEscribir.set(clave, (porEscribir.get(clave) ?? 0) + n);
      throw error;
    }
  }
  const reloj = setInterval(vuelca, cada).unref();

  return {
    suma(codigo) {
      const clave = `${codigo} ${new Date(ahora()).toISOString().slice(0, 10)}`;
      porEscribir.set(clave, (porEscribir.get(clave) ?? 0) + 1);
    },
    vuelca,
    cierra() { clearInterval(reloj); vuelca(); },
  };
}
