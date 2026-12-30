process.exitCode = 3; process.on('beforeExit', () => console.log('beforeExit')); process.on('exit', (c) => { console.log('exit', c); setTimeout(() => console.log('nunca'), 0); });
process.on('uncaughtException', (e, o) => console.log('atrapado', e.message, o)); setTimeout(() => { throw new Error('ups'); }, 5); setTimeout(() => console.log('sigo vivo'), 20);
process.stdout.write('sin salto|'); console.error('a stderr'); console.log(process.argv.length, typeof process.uptime());
