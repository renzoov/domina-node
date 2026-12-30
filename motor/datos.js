// MongoDB y Redis del simulador: se cargan solo si un programa los usa
import { creaMongo } from './mongo.js';
import { creaRedis } from './redis.js';
Object.assign(globalThis, { __creaMongo: creaMongo, __creaRedis: creaRedis });
