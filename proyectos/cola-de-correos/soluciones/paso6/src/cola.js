// La cola, en Redis. Las tareas son objetos y viajan como texto.
import { randomUUID } from 'node:crypto';

const ESPERA = 'cola:espera';
const MANOS = 'cola:manos', PLAZOS = 'cola:plazos';
const LUEGO = 'cola:luego', FALLIDAS = 'cola:fallidas';

export function crearCola(redis, { ahora = Date.now, intentos = 5, base = 1000, plazo = 30_000 } = {}) {
  const cola = {
    /** Añade tareas al final. Todas en un solo viaje. */
    async pon(tareas) {
      if (!tareas.length) return;
      const m = redis.multi().rPush(ESPERA, tareas.map((t) => JSON.stringify({ id: randomUUID(), intento: 1, ...t })));
      for (const [envio, suyas] of Map.groupBy(tareas, (t) => t.envio)) m.hIncrBy(`envio:${envio}`, 'total', suyas.length);
      await m.exec();
    },
    cuantas: () => redis.lLen(ESPERA),

    /** La siguiente tarea, o null. Pasa de una lista a la otra en una sola orden: nunca está en ninguna. */
    async toma() {
      const texto = await redis.lMove(ESPERA, MANOS, 'LEFT', 'RIGHT');
      if (!texto) return null;
      const t = { ...JSON.parse(texto), texto };
      await redis.zAdd(PLAZOS, { value: t.id, score: ahora() + plazo });
      return t;
    },
    enCurso: () => redis.lLen(MANOS),
    termina: (t) => redis.multi().lRem(MANOS, 1, t.texto).zRem(PLAZOS, t.id).hIncrBy(`envio:${t.envio}`, 'enviados', 1).exec(),

    /** Salió mal: otra vez, cada vez más tarde, o al montón de las fallidas. */
    async falla(t, error) {
      const { texto, ...limpia } = t;
      const agotada = error.permanente || t.intento >= intentos;
      const m = redis.multi();
      if (agotada) m.rPush(FALLIDAS, JSON.stringify({ ...limpia, error: error.message }));
      else {
        const pausa = base * 2 ** (t.intento - 1) * (1 + Math.random() / 2);    // algo de azar, para que no vuelvan todas a la vez
        m.zAdd(LUEGO, { value: JSON.stringify({ ...limpia, intento: t.intento + 1 }), score: ahora() + pausa });
      }
      if (agotada && t.envio) m.hIncrBy(`envio:${t.envio}`, 'fallidos', 1);
      await m.lRem(MANOS, 1, texto).zRem(PLAZOS, t.id).exec();
    },
    /** Devuelve a la fila las que ya han esperado bastante. */
    async despierta() {
      for (const texto of await redis.zRangeByScore(LUEGO, '-inf', ahora())) {
        if (await redis.zRem(LUEGO, texto)) await redis.rPush(ESPERA, texto);     // si otro obrero llegó antes, zRem da 0
      }
    },
    pendientes: async () => (await redis.lLen(ESPERA)) + (await redis.lLen(MANOS)) + (await redis.zCard(LUEGO)),
    fallidas: async () => (await redis.lRange(FALLIDAS, 0, -1)).map((t) => JSON.parse(t)),

    /** Lo que tenía en las manos un obrero que murió vuelve a la fila. */
    async rescata() {
      for (const texto of await redis.lRange(MANOS, 0, -1)) {
        const { id } = JSON.parse(texto), hasta = await redis.zScore(PLAZOS, id);
        if (hasta === null) await redis.zAdd(PLAZOS, { value: id, score: ahora() + plazo });   // murió antes de apuntar el plazo
        else if (hasta <= ahora() && (await redis.zRem(PLAZOS, id))) await redis.multi().rPush(ESPERA, texto).lRem(MANOS, 1, texto).exec();
      }
    },

    /** Cómo va un envío */
    async progreso(envio) {
      const { total, enviados = 0, fallidos = 0 } = await redis.hGetAll(`envio:${envio}`);
      return total === undefined ? null : { total: +total, enviados: +enviados, fallidos: +fallidos, pendientes: total - enviados - fallidos };
    },
    /** Las fallidas de un envío, otra vez a la fila y desde el primer intento */
    async reintenta(envio) {
      let cuantas = 0;
      for (const texto of await redis.lRange(FALLIDAS, 0, -1)) {
        const { error, ...t } = JSON.parse(texto);
        if (t.envio !== envio || !(await redis.lRem(FALLIDAS, 1, texto))) continue;
        await redis.multi().rPush(ESPERA, JSON.stringify({ ...t, intento: 1 })).hIncrBy(`envio:${envio}`, 'fallidos', -1).exec();
        cuantas++;
      }
      return cuantas;
    },
  };
  return cola;
}
