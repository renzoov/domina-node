setTimeout(() => {
  process.nextTick(() => { console.log('t1'); Promise.resolve().then(() => { console.log('p desde t1'); process.nextTick(() => console.log('t desde p')); }); });
  process.nextTick(() => { console.log('t2'); process.nextTick(() => console.log('t3 anidado')); });
  Promise.resolve().then(() => console.log('p1')).then(() => console.log('p2'));
  (async () => { console.log('async antes'); await null; console.log('async despues'); process.nextTick(() => console.log('t final')); await null; console.log('async 2'); })();
}, 1);
setTimeout(() => console.log('otro temporizador'), 30);
