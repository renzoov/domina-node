// Las pruebas de tu paquete: las escribes tú en el paso 5.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aMs } from '../src/index.js';

test('una hora y media', () => {
  assert.equal(aMs('1h 30m'), 5_400_000);
});
