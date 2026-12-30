process.on('exit', (c) => console.log('sale con', c)); setTimeout(() => console.log('no llega'), 50);
async function guarda() { throw new RangeError('disco lleno'); } guarda(); console.log('sigue');
