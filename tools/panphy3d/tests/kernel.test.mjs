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

// The index of the straight edge from a to b, read from a display mesh's edge lines.
function edgeBetween(mesh, a, b) {
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-3;
  for (let i = 0; i * 2 < mesh.edgeGroups.length; i++) {
    const [start, count] = [mesh.edgeGroups[i * 2], mesh.edgeGroups[i * 2 + 1]];
    if (!count) continue;
    const at = (k) => Array.from(mesh.edgeLines.slice(k * 3, k * 3 + 3));
    const ends = [at(start), at(start + count - 1)];
    if ((near(ends[0], a) && near(ends[1], b)) || (near(ends[0], b) && near(ends[1], a))) return i;
  }
  return -1;
}

kernelTest('an edge alone tapers, centered over the edge across the face toward the viewer', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [] });
  // The top front edge, seen from the front: the front face becomes a trapezoid.
  const edge = edgeBetween(box, [-10, -10, 20], [10, -10, 20]);
  assert.ok(edge >= 0);
  const longer = await run('resizeEdge', { key: box.key, edge, value: 30, taper: [0, -1, 0] });
  close(longer.volume, ((30 + 20) / 2) * 20 * 20);
  assert.equal(longer.facePlanar.length, 6, 'still six faces, with no seams where it grew');
  assert.deepEqual(longer.bbox.map((v) => Math.round(v * 1000) / 1000), [-15, -10, 0, 15, 10, 20]);
  assert.ok(edgeBetween(longer, [-15, -10, 20], [15, -10, 20]) >= 0, 'the edge is 30 long, centered');
  assert.ok(edgeBetween(longer, [-10, -10, 0], [10, -10, 0]) >= 0, 'the edge across the face is left alone');
  const shorter = await run('resizeEdge', { key: box.key, edge, value: 10, taper: [0, -1, 0] });
  close(shorter.volume, ((10 + 20) / 2) * 20 * 20);
  assert.equal(shorter.facePlanar.length, 6);
  assert.ok(edgeBetween(shorter, [-5, -10, 20], [5, -10, 20]) >= 0);
  // Seen from above, the top face becomes the trapezoid instead.
  const above = await run('resizeEdge', { key: box.key, edge, value: 30, taper: [0, 0, 1] });
  close(above.volume, ((30 + 20) / 2) * 20 * 20);
  assert.ok(edgeBetween(above, [-10, 10, 20], [10, 10, 20]) >= 0);
  assert.ok(edgeBetween(above, [-15, -10, 0], [15, -10, 0]) >= 0);
  // Without taper the end face moves, as before.
  close((await run('resizeEdge', { key: box.key, edge, value: 30 })).volume, 30 * 20 * 20);
});

const drawn = (profile, wall) => ({ profile, ...(wall ? { wall } : {}) });
const loft = (a, b, h = 20) => run('prim', { kind: 'loft', p: { a, b, h }, steps: [] });
const sweep = (p) => run('prim', { kind: 'sweep', p, steps: [] });
const triangle = { kind: 'poly', pts: [[10, 0], [-5, 8.66], [-5, -8.66]] };

kernelTest('a loft joins two drawings with straight sides', async () => {
  // Two circles make a cone with its top cut off.
  const cone = await loft(drawn(circle(0, 0, 10)), drawn(circle(0, 0, 5)), 30);
  close(cone.volume, (Math.PI * 30 * (100 + 50 + 25)) / 3);
  assert.deepEqual([cone.bbox[2], cone.bbox[5]], [0, 30]);
  // A circle to a triangle, and to a freehand outline, whichever way round they were drawn.
  const mixed = await loft(drawn(circle(0, 0, 20)), drawn(triangle));
  assert.ok(mixed.volume > 20 * 130 && mixed.volume < 20 * Math.PI * 400);
  const turned = await loft(drawn(circle(0, 0, 20)), drawn({ kind: 'poly', pts: [...triangle.pts].reverse() }));
  close(turned.volume, mixed.volume);
  const blob = { kind: 'free', pts: Array.from({ length: 16 }, (_, i) => [(8 + 2 * (i % 2)) * Math.cos(i * Math.PI / 8), (8 + 2 * (i % 2)) * Math.sin(i * Math.PI / 8)]) };
  assert.ok((await loft(drawn(rect(0, 0, 30, 30)), drawn(blob))).volume > 0);
});

kernelTest('a loft between two walls is hollow, and unlike drawings are refused', async () => {
  const solid = await loft(drawn(circle(0, 0, 10)), drawn(circle(0, 0, 5)), 30);
  const funnel = await loft(drawn(circle(0, 0, 10), { t: 1 }), drawn(circle(0, 0, 5), { t: 1 }), 30);
  close(funnel.volume, solid.volume - (Math.PI * 30 * (81 + 36 + 16)) / 3);
  await assert.rejects(loft(drawn(circle(0, 0, 10), { t: 1 }), drawn(circle(0, 0, 5))), /NO_LOFT/);
  await assert.rejects(loft(drawn(combo('merge', circle(-20, 0, 5), circle(20, 0, 5))), drawn(circle(0, 0, 5))), /NO_LOFT/);
});

kernelTest('a sweep carries a cross-section along lines, corners, arcs and curves', async () => {
  const round = Math.PI * 9;
  // Corners are mitered, so the volume is the cross-section times the length of the path.
  close((await sweep({ path: { pts: [[0, 0], [40, 0], [40, 30]] }, dia: 6 })).volume, round * 70);
  // An arc that bows 10 mm over 40 mm has a radius of 25 mm.
  const arc = await sweep({ path: { pts: [[0, 0], [40, 0]], bulges: [10] }, dia: 6 });
  close(arc.volume, round * 50 * Math.asin(0.8));
  assert.deepEqual([arc.bbox[2], arc.bbox[5]], [-3, 3]);
  const wave = Array.from({ length: 13 }, (_, i) => [i * 5, 6 * Math.sin(i * Math.PI / 6)]);
  const curve = await sweep({ path: { pts: [[-20, 0], ...wave], runs: [[1, 13]] }, dia: 4 });
  assert.ok(curve.volume > Math.PI * 4 * 80);
  // A drawing as the cross-section stands upright on the path, centered, wherever it was drawn.
  const bar = await sweep({ path: { pts: [[0, 0], [40, 0]] }, profile: rect(100, 50, 6, 2) });
  close(bar.volume, 480);
  assert.deepEqual(bar.bbox, [0, -3, -1, 40, 3, 1]);
  // A wall makes a pipe.
  close((await sweep({ path: { pts: [[0, 0], [40, 0], [40, 30]] }, profile: circle(0, 0, 3), wall: { t: 1 } })).volume, Math.PI * 5 * 70);
});

kernelTest('a sweep refuses a path that bends more tightly than its cross-section is wide', async () => {
  await assert.rejects(sweep({ path: { pts: [[0, 0], [4, 0]], bulges: [2] }, dia: 6 }), /TIGHT_PATH/);
  assert.ok((await sweep({ path: { pts: [[0, 0], [4, 0]], bulges: [2] }, dia: 3 })).volume > 0);
});

kernelTest('a sweep rounds the outside of a corner at a curve, and goes all the way round a closed path', async () => {
  // An arc that ends in a corner, and a line after it: the kernel cannot miter this.
  const turn = { pts: [[0, 0], [30, 0], [42, -15]], bulges: [-8, 0, 0] };
  const bar = await sweep({ path: turn, dia: 6 });
  const length = 2 * 18.0625 * Math.asin(15 / 18.0625) + Math.hypot(12, 15);
  close(bar.volume, Math.PI * 9 * length, 0.02);
  assert.ok((await sweep({ path: turn, profile: rect(0, 0, 6, 1) })).volume > 0);
  assert.ok((await sweep({ path: turn, profile: circle(0, 0, 3), wall: { t: 1 } })).volume < bar.volume);
  // A frame, and a loop that is one curve.
  close((await sweep({ path: { pts: [[0, 0], [40, 0], [40, 30], [0, 30]], closed: true }, dia: 6 })).volume, Math.PI * 9 * 140);
  const round = Array.from({ length: 12 }, (_, i) => [20 * Math.cos(i * Math.PI / 6), 20 * Math.sin(i * Math.PI / 6)]);
  close((await sweep({ path: { pts: round, runs: [[0, 12]], closed: true }, dia: 4 })).volume, Math.PI * 4 * 2 * Math.PI * 20, 0.03);
});
