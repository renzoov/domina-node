class Punto { #s = 1; constructor() { this.x = 1; this.y = [1, 2, { z: { w: { v: 1 } } }]; } get suma() { return 1; } }
console.log(new Punto(), [undefined, null, -0, 1n, Symbol('s')], { f() {}, g: class A {}, h: () => 1 });
console.log(new Map([['a', { b: 1 }]]), new Set([1, 'x']), new Date(0), /a/g, Buffer.from('hola'), new Uint8Array(3));
const c = { n: 1 }; c.yo = c; console.log(c); console.log('%s tiene %d años %j %o', 'Ana', 30, { a: 1 }, [1]);
console.log(Array.from({ length: 120 }, (_, i) => i)); console.log({ largo: 'x'.repeat(60), otro: 'y'.repeat(60) }); console.log(new WeakMap(), [ , 1], "it's", ["it's"]);
console.log(Object.create(null), [['a', ['b', ['c', ['d']]]]], new Error('fallo', { cause: 'x' }).message, process.argv.length);
