// La conexión con Redis. Su tipo se saca de aquí: escribirlo a mano sería mucho más largo.
import { createClient } from 'redis';

export async function conectar(url?: string) {
  const redis = createClient({ url });
  redis.on('error', (e: Error) => console.error('redis:', e.message));
  await redis.connect();
  return redis;
}
export type Redis = Awaited<ReturnType<typeof conectar>>;
