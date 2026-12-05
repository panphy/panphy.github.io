// Runs the geometry operations in kernel-core.js against the real CAD kernel. It needs the npm
// packages replicad and replicad-opencascadejs, at the versions kernel.worker.js loads, in a
// node_modules folder named by CDN_DIR; without them every test here is skipped.
//   CDN_DIR=/path/to/node_modules node --test tools/panphy3d/tests/kernel.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { createKernel } from '../js/kernel-core.js';

const dir = process.env.CDN_DIR ? path.resolve(process.env.CDN_DIR) : '';
const wasm = path.join(dir, 'replicad-opencascadejs/dist/replicad_single.wasm');
const have = Boolean(dir) && fs.existsSync(wasm);

let kernel = null;
async function run(op, args) {
  if (!kernel) {
    const { default: opencascade } = await import(pathToFileURL(path.join(dir, 'replicad-opencascadejs/dist/replicad_single.js')).href);
    const replicad = await import(pathToFileURL(path.join(dir, 'replicad/dist/replicad.js')).href);
    replicad.setOC(await opencascade({ wasmBinary: fs.readFileSync(wasm), print() {}, printErr() {} }));
    kernel = createKernel(replicad);
  }
  return (await kernel.run(op, args)).result;
}

const FLAT = { o: [0, 0, 0], x: [1, 0, 0], n: [0, 0, 1] };
const rect = (cx, cy, w, h) => ({ kind: 'rect', cx, cy, w, h });
const circle = (cx, cy, r, ry) => ({ kind: 'circle', cx, cy, r, ...(ry ? { ry } : {}) });
const combo = (op, ...parts) => ({ kind: 'combo', op, parts: parts.map((part) => (part.profile ? part : { profile: part })) });
const close = (got, want, by = 1e-3) => assert.ok(Math.abs(got - want) <= by * Math.abs(want), `${got} is not ${want}`);
const spin = (p) => run('prim', { kind: 'revolve', p: { angle: 360, ...p }, steps: [] });
const kernelTest = (name, body) => test(name, { skip: !have && 'set CDN_DIR to run it' }, body);

kernelTest('combined drawings are pulled into one solid', async () => {
  const plate = combo('subtract', rect(0, 0, 40, 20), circle(-10, 0, 3), circle(10, 0, 3));
  const { parts } = await run('outline', { profile: plate });
  assert.deepEqual([parts.length, parts[0].holes.length], [1, 2]);
  close((await run('extrude', { profile: plate, plane: FLAT, dist: 5 })).volume, (800 - 2 * Math.PI * 9) * 5);
  assert.ok((await run('extrude', { profile: plate, plane: FLAT, dist: 5, taper: 5 })).volume < (800 - 2 * Math.PI * 9) * 5);
  close((await run('extrude', { profile: combo('merge', rect(0, 0, 20, 10), circle(10, 0, 4)), plane: FLAT, dist: 2 })).volume, (200 + 8 * Math.PI) * 2);
  close((await run('extrude', { profile: combo('intersect', rect(0, 0, 20, 10), circle(10, 0, 4)), plane: FLAT, dist: 2 })).volume, 16 * Math.PI);
  // Shapes that do not touch stay two areas of one drawing.
  const apart = combo('merge', rect(0, 0, 10, 10), circle(30, 0, 4));
  assert.equal((await run('outline', { profile: apart })).parts.length, 2);
  close((await run('extrude', { profile: apart, plane: FLAT, dist: 2 })).volume, (100 + 16 * Math.PI) * 2);
});

kernelTest('a combined drawing with nothing left is refused', async () => {
  await assert.rejects(run('outline', { profile: combo('intersect', rect(0, 0, 10, 10), circle(30, 0, 4)) }), /EMPTY/);
  await assert.rejects(run('outline', { profile: combo('subtract', circle(0, 0, 2), rect(0, 0, 10, 10)) }), /EMPTY/);
});

kernelTest('combined drawings take walls, curves and other combined drawings', async () => {
  const free = { kind: 'free', pts: Array.from({ length: 24 }, (_, k) => [5 + 4 * Math.cos((k / 24) * 2 * Math.PI), 5 + 3 * Math.sin((k / 24) * 2 * Math.PI)]) };
  const cut = combo('subtract', { kind: 'poly', pts: [[0, 0], [20, 0], [20, 10], [0, 10]], bulges: [0, 3, 0, 0] }, free);
  const profile = combo('merge', cut, { profile: circle(0, 0, 6), wall: { t: 1, out: false } });
  assert.ok((await run('extrude', { profile, plane: FLAT, dist: 3 })).volume > 0);
});

kernelTest('a combined drawing on a face cuts into its object', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 40, d: 40, h: 10 }, steps: [] });
  const cross = combo('merge', rect(0, 0, 20, 4), rect(0, 0, 4, 20));
  close((await run('extrude', { profile: cross, plane: { ...FLAT, o: [0, 0, 10] }, dist: -3, host: box.key })).volume, 16000 - 144 * 3);
});

kernelTest('drawings beside the axis are revolved', async () => {
  const cylinder = await spin({ profile: rect(5, 10, 10, 20) });
  close(cylinder.volume, Math.PI * 100 * 20);
  assert.deepEqual(cylinder.bbox, [-10, -10, 0, 10, 10, 20]);
  // One drawn above the bed is lowered onto it.
  const tube = await spin({ profile: rect(8, 15, 4, 10) });
  close(tube.volume, Math.PI * (100 - 36) * 10);
  assert.deepEqual([tube.bbox[2], tube.bbox[5]], [0, 10]);
  close((await spin({ profile: circle(15, 4, 4) })).volume, 2 * Math.PI * Math.PI * 15 * 16);
  // Half a turn starts on the +x side and goes counterclockwise seen from above.
  const half = await spin({ profile: rect(5, 10, 10, 20), angle: 180 });
  close(half.volume, Math.PI * 100 * 10);
  assert.deepEqual(half.bbox.slice(0, 2), [-10, 0]);
  assert.ok((await spin({ profile: { kind: 'poly', pts: [[0, 0], [10, 0], [14, 20], [0, 20]] }, wall: { t: 1, out: false } })).volume > 0);
});

kernelTest('what lies across the axis is left out', async () => {
  close((await spin({ profile: circle(0, 10, 10) })).volume, (4 / 3) * Math.PI * 1000);
  close((await spin({ profile: circle(0, 12, 8, 12) })).volume, (4 / 3) * Math.PI * 8 * 8 * 12, 1e-2);
  const { parts } = await run('outline', { profile: circle(0, 10, 10), axis: true });
  assert.ok(Math.min(...parts[0].outer.map((p) => p[0])) > -1e-6);
  await assert.rejects(run('outline', { profile: rect(-20, 5, 10, 10), axis: true }), /EMPTY/);
});

kernelTest('a combined drawing beside the axis is revolved', async () => {
  // A wheel with a groove: by Pappus, each area times the way its middle goes round.
  const wheel = combo('subtract', rect(10, 5, 20, 10), circle(20, 5, 3));
  close((await spin({ profile: wheel })).volume, 2 * Math.PI * (200 * 10 - ((Math.PI * 9) / 2) * (20 - 4 / Math.PI)));
});

kernelTest('a solid revolved from an outline, as older files have them, is still made', async () => {
  close((await spin({ pts: [[0, 0], [10, 0], [10, 20], [0, 20]], closed: false, smooth: false })).volume, Math.PI * 100 * 20);
});
