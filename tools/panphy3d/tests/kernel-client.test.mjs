// The page's side of the geometry worker (js/kernel.js), with workers that only say what they are given.
//   node --test tools/panphy3d/tests/kernel-client.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { createKernelClient } from '../js/kernel.js';

test('a worker started after Stop numbers its shapes where none before it did', async () => {
  const names = [];
  globalThis.Worker = class {
    constructor(url, { name }) { names.push(name); }
    postMessage() {}
    terminate() {}
  };
  const client = createKernelClient({ early: { engine: Promise.resolve(null), part: 0 } });
  const waiting = client.call('ping');
  client.restart();
  await assert.rejects(waiting, /STOPPED/);
  client.restart();
  // Only the first waits for the page's engine; each begins a thousand million on from the last.
  assert.deepEqual(names, ['panphy3d-engine-1', 'panphy3d-alone-1000000001', 'panphy3d-alone-2000000001']);
});
