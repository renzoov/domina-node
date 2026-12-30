Promise.resolve().then(() => console.log('promesa'));
process.nextTick(() => console.log('nextTick'));
await null; console.log('tras await');
