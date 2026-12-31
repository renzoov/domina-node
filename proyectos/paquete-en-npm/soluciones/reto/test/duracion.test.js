import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aMs, aTexto } from '../src/index.js';

const PARES = [[5, '5ms'], [300_000, '5m'], [5_400_000, '1h 30m'], [93_600_000, '1d 2h']];

for (const [ms, texto] of PARES) {
  test(`${texto} son ${ms} ms, y al revés`, () => {
    assert.equal(aMs(texto), ms);
    assert.equal(aTexto(ms), texto);
  });
}

test('admite decimales', () => assert.equal(aMs('1.5h'), 5_400_000));
test('cero también es una duración', () => assert.equal(aTexto(0), '0ms'));

for (const texto of ['', 'hola', '5', '1h y pico']) {
  test(`rechaza «${texto}»`, () => assert.throws(() => aMs(texto), RangeError));
}
for (const ms of [-1, NaN, Infinity]) {
  test(`rechaza ${ms}`, () => assert.throws(() => aTexto(ms), RangeError));
}

test('en inglés, y con un idioma que no existe', () => {
  assert.equal(aTexto(5_400_000, { largo: true, idioma: 'en' }), '1 hour 30 minutes');
  assert.throws(() => aTexto(1, { idioma: 'kl' }), RangeError);
});
test('con { largo: true }, en palabras', () => {
  assert.equal(aTexto(5_400_000, { largo: true }), '1 hora 30 minutos');
});
