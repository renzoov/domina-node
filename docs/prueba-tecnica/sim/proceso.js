// readable-stream pide 'process/': se le da el nuestro.
import EventEmitter from 'events';
const p = new EventEmitter(); p.setMaxListeners(0);
export default p;
export const nextTick = (...a) => p.nextTick(...a);
