const a = setTimeout(() => console.log('nunca'), 20); clearTimeout(a);
setTimeout((x, y) => console.log('30', x, y), 30, 'a', 'b'); setTimeout(() => console.log('10'), 10); setTimeout(() => console.log('20'), 20);
let n = 0; const i = setInterval(() => { console.log('vez', ++n); if (n === 3) clearInterval(i); }, 50);
setTimeout(() => console.log('no me esperes'), 5000).unref();
console.log(typeof a, a.hasRef());
