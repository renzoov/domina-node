// La cola, en Redis. Las tareas son objetos y viajan como texto.
import { randomUUID } from 'node:crypto';

const ESPERA = 'cola:espera';

export function crearCola(redis) {
  const cola = {
    /** Añade tareas al final. Todas en un solo viaje. */
    async pon(tareas) {
      if (!tareas.length) return;
      const textos = tareas.map((t) => JSON.stringify({ id: randomUUID(), intento: 1, ...t }));
      await redis.rPush(ESPERA, textos);
    },
    cuantas: () => redis.lLen(ESPERA),
  };
  return cola;
}
