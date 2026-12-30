console.log(new Promise(() => {}), (async () => { await null; })());
console.log(Promise.resolve(4));
