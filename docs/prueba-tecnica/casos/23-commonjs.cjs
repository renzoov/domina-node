const { sumar } = require('./lib/viejo.cjs'); const os = require('./lib/viejo.cjs'); const fs = require('node:fs'); const { basename } = require('path');
console.log(sumar(1, 2), os.veces(), os.veces(), basename(__filename), typeof module.exports, require('./lib/datos.json'));
try { require('./lib/no'); } catch (e) { console.log(e.code); } try { require('no-instalado'); } catch (e) { console.log(e.code, e.message.split('\n')[0]); }
process.nextTick(() => console.log('tick')); Promise.resolve().then(() => console.log('promesa')); console.log(typeof fs.readFile, this === module.exports);
