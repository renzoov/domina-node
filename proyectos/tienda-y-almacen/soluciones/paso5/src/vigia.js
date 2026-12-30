/** Una copia de las existencias, siempre al día mientras el almacén conteste. */
export function crearVigia(cliente, { ahora = Date.now } = {}) {
  const copia = new Map();
  let conectado = false, cerrado = false, llamada, reloj, espera = 100;

  function conecta() {
    llamada = cliente.vigilar();
    llamada.on('data', ({ producto, hay }) => { conectado = true; espera = 100; copia.set(producto, { producto, hay, visto: ahora() }); });
    let ya = false;
    const cae = () => {
      if (ya) return;
      ya = true;
      conectado = false;
      if (!cerrado) { reloj = setTimeout(conecta, espera); espera = Math.min(espera * 2, 5000); }
    };
    llamada.on('error', cae);
    llamada.on('end', cae);
  }
  conecta();

  return {
    lista: () => ({ alDia: conectado, productos: [...copia.values()].map(({ producto, hay, visto }) => ({ producto, hay, visto: new Date(visto).toISOString() })) }),
    cierra() { cerrado = true; clearTimeout(reloj); llamada.cancel(); },
  };
}
