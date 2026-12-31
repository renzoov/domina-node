/** Deja de llamar a quien no contesta. `esFallo` dice qué errores cuentan; `corta` crea el que se da mientras tanto. */
export function crearCortacircuitos({ fallos, descanso, esFallo, corta, ahora = Date.now }) {
  let seguidos = 0, hasta = 0, probando = false;
  return async (hacer) => {
    const abierto = seguidos >= fallos;
    if (abierto && (probando || ahora() < hasta)) throw corta();
    if (abierto) probando = true;                     // solo esta llamada va a probar
    try {
      const sale = await hacer();
      seguidos = 0;
      return sale;
    } catch (error) {
      if (!esFallo(error)) seguidos = 0;              // contestó: está vivo
      else if (++seguidos >= fallos) hasta = ahora() + descanso;
      throw error;
    } finally {
      if (abierto) probando = false;
    }
  };
}
