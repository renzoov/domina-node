// Enciende la web y un obrero en http://localhost:3000. El «proveedor» de correo es de mentira: tarda, y falla una de cada cinco veces.
import { setTimeout as espera } from 'node:timers/promises';
import { createClient } from 'redis';
import { crearApp } from './app.js';
import { crearCola } from './cola.js';
import { enviador } from './correos.js';
import { crearObrero } from './obrero.js';

const redis = createClient({ url: process.env.REDIS_URL });
redis.on('error', (e) => console.error('redis:', e.message));
await redis.connect();

const proveedor = {
  async envia({ para }) {
    await espera(200 + Math.random() * 300);
    if (Math.random() < 0.2) throw new Error('el proveedor no contesta');
    console.log(`✉ enviado a ${para}`);
  },
};

const cola = crearCola(redis);
crearApp({ cola }).listen(3000, () => console.log('Abre http://localhost:3000'));
crearObrero({ cola, trabaja: enviador({ redis, proveedor }), aLaVez: 5 });
