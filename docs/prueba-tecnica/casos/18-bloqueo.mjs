setTimeout(() => console.log('debia salir a los 10 ms'), 10); const t0 = Date.now(); setImmediate(() => console.log('inmediato'));
while (Date.now() - t0 < 80); console.log('bloqueado', Date.now() - t0 >= 80); setTimeout(() => console.log(Date.now() - t0 >= 80), 0);
