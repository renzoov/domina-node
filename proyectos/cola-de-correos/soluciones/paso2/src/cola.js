// La cola, en Redis. Las tareas son objetos y viajan como texto.
import { randomUUID } from 'node:crypto';

const ESPERA = 'cola:espera';
const MANOS = 'cola:manos', PLAZOS = 'cola:plazos';

export function crearCola(redis) {
  const cola = {
    /** Añade tareas al final. Todas en un solo viaje. */
    async pon(tareas) {
      if (!tareas.length) return;
      const textos = tareas.map((t) => JSON.stringify({ id: randomUUID(), intento: 1, ...t }));
      await redis.rPush(ESPERA, textos);
    },
    cuantas: () => redis.lLen(ESPERA),

    /** La siguiente tarea, o null. Pasa de una lista a la otra en una sola orden: nunca está en ninguna. */
    async toma() {
      const texto = await redis.lMove(ESPERA, MANOS, 'LEFT', 'RIGHT');
      return texto && { ...JSON.parse(texto), texto };
    },
    enCurso: () => redis.lLen(MANOS),
    termina: (t) => redis.lRem(MANOS, 1, t.texto),
  };
  return cola;
}
