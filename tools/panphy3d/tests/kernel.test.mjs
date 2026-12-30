// Runs the geometry operations in kernel-core.js against the real CAD kernel. It needs the npm
// packages replicad and replicad-opencascadejs, at the versions kernel.worker.js loads, in a
// node_modules folder named by CDN_DIR. Without CDN_DIR every test here is skipped; with it, missing
// packages fail the tests. .github/workflows/checks.yml installs them when these tests are chosen.
//   CDN_DIR=/path/to/node_modules node --test tools/panphy3d/tests/kernel.test.mjs
// KERNEL_PART=2/4 runs the second of four parts, every fourth test, so that the parts can run side by
// side (.github/scripts/run-tests.mjs). Every test stands alone, whatever ran before it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { createKernel } from '../js/kernel-core.js';
import { cleanSizes, FILE_LIMIT, meshShares, PRIM_DEFAULTS, stlTriangles, STL_LIMIT } from '../js/kernel-sizes.js';
import { stlBinary, threeMf } from '../js/files.js';
import { facingWalls, hingeOf, hingeThere, leafSizes, wallSizes } from '../js/hinge.js';
import { onTriangle } from '../js/low-poly.js';
import { openSides, uncollapsed } from '../js/mesh-simplify.js';
import { box2d, cornerPreview, faceToFace, gapFaces, isRodEnd, matchingPart, meshCentroid, meshGaps, outline2d, stretchAt, previewFolds, previewMesh, snapPoints, threadProfile, vec as G } from '../js/geom.js';

const dir = process.env.CDN_DIR ? path.resolve(process.env.CDN_DIR) : '';
const wasm = path.join(dir, 'replicad-opencascadejs/dist/replicad_single.wasm');
const have = Boolean(dir);

let kernel = null;
let engine = null; // replicad itself, once the kernel has started
async function run(op, args) {
  if (!kernel) {
    const { default: opencascade } = await import(pathToFileURL(path.join(dir, 'replicad-opencascadejs/dist/replicad_single.js')).href);
    const replicad = await import(pathToFileURL(path.join(dir, 'replicad/dist/replicad.js')).href);
    replicad.setOC(await opencascade({ wasmBinary: fs.readFileSync(wasm), print() {}, printErr() {} }));
    const fontFile = (name) => { const b = fs.readFileSync(new URL(`../fonts/${name}`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
    kernel = createKernel(replicad, { font: fontFile('figtree-800-latin.ttf') });
    engine = replicad;
    await kernel.run('font', { name: 'Noto Sans HK', data: fontFile('noto-sans-hk-700-common.ttf') });
  }
  return (await kernel.run(op, args)).result;
}

// The processor time this file's tests have used, in ms: unlike a clock, it stands still while they wait for
// others that run at the same time, as the four parts do on a small computer.
const worked = () => { const { user, system } = process.cpuUsage(); return (user + system) / 1000; };

const freed = (mesh) => run('free', { keys: [mesh.key] });
const FLAT = { o: [0, 0, 0], x: [1, 0, 0], n: [0, 0, 1] };
const rect = (cx, cy, w, h) => ({ kind: 'rect', cx, cy, w, h });
const circle = (cx, cy, r, ry) => ({ kind: 'circle', cx, cy, r, ...(ry ? { ry } : {}) });
const combo = (op, ...parts) => ({ kind: 'combo', op, parts: parts.map((part) => (part.profile ? part : { profile: part })) });
const close = (got, want, by = 1e-3) => assert.ok(Math.abs(got - want) <= by * Math.abs(want), `${got} is not ${want}`);
const spin = (p) => run('prim', { kind: 'revolve', p: { angle: 360, ...p }, steps: [] });
const [part, parts] = (process.env.KERNEL_PART || '1/1').split('/').map(Number);
if (!(part >= 1 && part <= parts)) throw new Error(`KERNEL_PART is ${process.env.KERNEL_PART}, not a part such as 2/4`);
let counted = 0;
const kernelTest = (name, body) => {
  if (counted++ % parts === part - 1) test(name, { skip: !have && 'set CDN_DIR to run it' }, body);
};

test('the sizes of a solid from a file keep an ISO thread, and nothing that is not a size', () => {
  const rod = { dia: 8, wire: 1.5, pitch: 1.25, turns: 12, shape: 'triangle', solid: true, iso: true };
  assert.deepEqual(cleanSizes('coil', { ...rod, clear: 0.3 }), { ...rod, clear: 0.3 });
  assert.deepEqual(cleanSizes('coil', { ...rod, clear: 0 }), { ...rod, clear: 0 }); // no clearance is one too
  const leaf = { ...PRIM_DEFAULTS.hinge, side: 1, wall: true };
  assert.deepEqual(cleanSizes('hinge', { ...leaf, other: 1 }), leaf);
  assert.deepEqual(cleanSizes('hinge', { ...leaf, lift: 1, inset: 2 }), { ...leaf, lift: 1, inset: 2 });
  assert.equal(cleanSizes('hinge', { ...leaf, side: 0.5 }), null);
  const hole = { dia: 20, h: 10, thread: 8, wire: 1.5, pitch: 1.25, clear: 0.2, iso: true };
  assert.deepEqual(cleanSizes('tapped', hole), hole);
  // Only a thread is ISO, and only where the file says just that.
  assert.deepEqual(cleanSizes('coil', { ...rod, solid: false }), { dia: 8, wire: 1.5, pitch: 1.25, turns: 12, shape: 'triangle' });
  assert.equal('iso' in cleanSizes('tapped', { ...hole, iso: 'yes' }), false);
  assert.deepEqual(cleanSizes('cylinder', { dia: 20, h: 10, top: 5, iso: true, extra: 1 }), { dia: 20, h: 10, top: 5 });
  assert.equal(cleanSizes('box', { w: 20, d: '20', h: 20 }), null);
  assert.equal(cleanSizes('box', null), null);
  assert.equal(cleanSizes('revolve', { angle: 360 }), null);
  // A twist is kept on the solids that have one, within a turn either way twice.
  assert.deepEqual(cleanSizes('box', { w: 20, d: 20, h: 20, twist: -90 }), { w: 20, d: 20, h: 20, twist: -90 });
  assert.equal('twist' in cleanSizes('box', { w: 20, d: 20, h: 20, twist: 800 }), false);
  assert.equal('twist' in cleanSizes('torus', { dia: 30, tube: 8, twist: 90 }), false);
  assert.equal('twist' in cleanSizes('cylinder', { dia: 20, h: 20, twist: 90 }), false); // round: it would look the same
});

kernelTest('a prism with a top diameter becomes a pyramid or a frustum', async () => {
  const prism = (p) => run('prim', { kind: 'prism', p, steps: [] });
  // A square across 20 mm corners has an area of 200 mm².
  close((await prism({ sides: 4, dia: 20, h: 10 })).volume, 2000);
  close((await prism({ sides: 4, dia: 20, top: 20, h: 10 })).volume, 2000);
  const pyramid = await prism({ sides: 4, dia: 20, top: 0, h: 10 });
  close(pyramid.volume, 2000 / 3);
  close(pyramid.bbox[5], 10);
  // A frustum: h/3 (A + a + √(Aa)), with the top's area a quarter of the base's.
  close((await prism({ sides: 4, dia: 20, top: 10, h: 10 })).volume, (10 / 3) * (200 + 50 + 100));
});

kernelTest('a twisted box, prism or pyramid keeps its volume and turns its top; text has no twist', async () => {
  const prim = (kind, p) => run('prim', { kind, p, steps: [] });
  const box = await prim('box', { w: 20, d: 10, h: 30, twist: 90 });
  close(box.volume, 6000, 1e-2); // the twisted sides are fitted surfaces, a little off
  close(box.bbox[5], 30);
  // Turned a quarter round, each corner sweeps past the y axis on the way: the box reaches its
  // half-diagonal out that way, where unturned it reached 5 mm.
  close(box.bbox[4], Math.hypot(10, 5), 1e-2);
  close((await prim('prism', { sides: 4, dia: 20, h: 10, twist: -45 })).volume, 2000, 1e-2);
  close((await prim('prism', { sides: 4, dia: 20, top: 10, h: 10, twist: 60 })).volume, (10 / 3) * (200 + 50 + 100), 1e-2);
  const pyramid = await prim('prism', { sides: 4, dia: 20, top: 0, h: 10, twist: 120 });
  close(pyramid.volume, 2000 / 3, 1e-2);
  close(pyramid.bbox[5], 10);
  // Text stands straight, whatever an older file says of a twist.
  const words = { text: 'Hi', size: 10, h: 4 };
  const [twisted, plain] = [await prim('text', { ...words, twist: 30 }), await prim('text', words)];
  close(twisted.volume, plain.volume, 1e-9);
  for (let k = 0; k < 6; k++) close(twisted.bbox[k] + 100, plain.bbox[k] + 100, 1e-9);
  assert.equal('twist' in cleanSizes('box', { w: 20, d: 20, h: 20, twist: 30 }), true);
});

kernelTest('a face pulled out with a twist turns as it goes, adding its area times the distance; pushed in, it goes straight', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 10 }, steps: [] });
  // The highest face that faces up.
  const up = (mesh) => {
    const z = (f, k) => mesh[k][3 * mesh.indices[mesh.faceGroups[2 * f]] + 2];
    const tops = Array.from(mesh.facePlanar, (flat, f) => (flat && z(f, 'normals') > 0.5 ? f : -1)).filter((f) => f >= 0);
    return tops.reduce((best, f) => (z(f, 'positions') > z(best, 'positions') ? f : best));
  };
  const pulled = await run('pushPull', { key: box.key, face: up(box), n: [0, 0, 1], dist: 10, twist: 45 });
  close(pulled.volume, 8000, 1e-2);
  close(pulled.bbox[5], 20);
  // Turned an eighth of a turn at the top, its corners stand out past the box's sides.
  close(pulled.bbox[3], 10 * Math.SQRT2, 1e-2);
  // Pushed in, it leaves the solid a push without a twist leaves: no fins round the edge.
  const plate = await run('prim', { kind: 'box', p: { w: 60, d: 60, h: 10 }, steps: [] });
  const block = await run('extrude', { profile: rect(0, 0, 20, 20), plane: { ...FLAT, o: [0, 0, 10] }, dist: 5, host: plate.key });
  for (const solid of [box, block]) {
    const push = { key: solid.key, face: up(solid), n: [0, 0, 1], dist: -7 };
    const [turned, plain] = [await run('pushPull', { ...push, twist: 90 }), await run('pushPull', push)];
    close(turned.volume, solid.volume - 400 * 7);
    assert.deepEqual([turned.bbox, turned.faceGroups.length], [plain.bbox, plain.faceGroups.length]);
  }
});

kernelTest('a cylinder or cone with a top diameter becomes a cone, a frustum or a cylinder', async () => {
  const round = (kind, p) => run('prim', { kind, p, steps: [] });
  const tube = 100 * Math.PI * 10;
  close((await round('cylinder', { dia: 20, h: 10 })).volume, tube, 1e-2);
  close((await round('cylinder', { dia: 20, top: 20, h: 10 })).volume, tube, 1e-2);
  close((await round('cylinder', { dia: 20, top: 0, h: 10 })).volume, tube / 3, 1e-2);
  // A frustum: πh/3 (R² + Rr + r²).
  const frustum = (Math.PI * 10 / 3) * (100 + 50 + 25);
  close((await round('cylinder', { dia: 20, top: 10, h: 10 })).volume, frustum, 1e-2);
  close((await round('cone', { dia: 20, top: 10, h: 10 })).volume, frustum, 1e-2);
  close((await round('cone', { dia: 20, top: 20, h: 10 })).volume, tube, 1e-2);
});

kernelTest('a cone shades smoothly up to its apex', async () => {
  // Each triangle's corners have normals within the angular tolerance of each other: the apex has
  // no one normal of its own, so it takes those of the triangles that meet there.
  for (const p of [{ dia: 20, top: 0, h: 20 }, { dia: 20, top: 0, h: 5 }]) {
    const mesh = await run('prim', { kind: 'cone', p, steps: [] });
    const n = mesh.normals;
    const dot = (a, b) => n[a * 3] * n[b * 3] + n[a * 3 + 1] * n[b * 3 + 1] + n[a * 3 + 2] * n[b * 3 + 2];
    let worst = 1;
    for (let t = 0; t < mesh.indices.length; t += 3) {
      const [a, b, c] = [mesh.indices[t], mesh.indices[t + 1], mesh.indices[t + 2]];
      worst = Math.min(worst, dot(a, b), dot(b, c), dot(a, c));
    }
    assert.ok(worst > 0.8, `${worst}`);
  }
  // A sphere's poles are smooth points: every normal still points straight out from its middle,
  // also on small spheres, whose few rows of triangles at a pole face far apart.
  for (const dia of [6, 15, 20]) {
    const ball = await run('prim', { kind: 'sphere', p: { dia }, steps: [] });
    const rad = dia / 2;
    for (let i = 0; i < ball.positions.length; i += 3) {
      const out = [ball.positions[i], ball.positions[i + 1], ball.positions[i + 2] - rad].map((v) => v / rad);
      const along = out[0] * ball.normals[i] + out[1] * ball.normals[i + 1] + out[2] * ball.normals[i + 2];
      assert.ok(along > 0.999, `${dia} mm: ${along}`);
    }
  }
});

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

kernelTest('a freehand outline drawn clockwise merges into one area', async () => {
  // Clockwise, its face faced the other way, and the merge was left in two faces.
  const blob = { kind: 'free', pts: Array.from({ length: 24 }, (_, k) => [60 + 25 * Math.cos((-k / 24) * 2 * Math.PI), 60 + 20 * Math.sin((-k / 24) * 2 * Math.PI)]) };
  for (const axis of [false, true]) {
    for (const parts of [[circle(65, 82, 14), blob], [blob, circle(65, 82, 14)]]) {
      const { parts: areas } = await run('outline', { profile: combo('merge', ...parts), axis });
      assert.deepEqual([areas.length, areas[0].holes.length], [1, 0]);
    }
  }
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

kernelTest('a turned rectangle or ellipse is the shape shown, alone, combined and beside the axis', async () => {
  const size = ({ bbox }) => [bbox[3] - bbox[0], bbox[4] - bbox[1]];
  const near = (got, want, by = 0.02) => got.forEach((value, i) => assert.ok(Math.abs(value - want[i]) <= by, `${got} is not ${want}`));
  for (const profile of [{ ...rect(5, 3, 30, 10), angle: 30 }, { ...circle(5, 3, 15, 6), angle: -50 }, { ...circle(5, 3, 6, 15), angle: 20 }]) {
    const box = box2d(outline2d(profile));
    const solid = await run('extrude', { profile, plane: FLAT, dist: 4 });
    near(size(solid), [box[2] - box[0], box[3] - box[1]], 0.1);
    close(solid.volume, (profile.kind === 'rect' ? 300 : Math.PI * 90) * 4, 0.01);
  }
  const slot = { ...rect(0, 0, 20, 4), angle: 45 };
  close((await run('extrude', { profile: combo('subtract', rect(0, 0, 40, 40), slot), plane: FLAT, dist: 2 })).volume, (1600 - 80) * 2);
  // A square ring on its corner: its area times the way round its middle.
  close((await spin({ profile: { ...rect(30, 20, 10, 10), angle: 45 } })).volume, 100 * 2 * Math.PI * 30, 0.01);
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

// Pulled on a face, it starts 0.01 mm inside (or above, for a cut), and was the size asked for there and not at the face.
kernelTest('a tapered or twisted drawing has its size at the face it is pulled on', async () => {
  const c = Math.SQRT1_2;
  for (const [turn, plane] of [[[], { ...FLAT, o: [0, 0, 10] }], [[{ r: { angle: 45, center: [0, 0, 0], axis: [1, 0, 0] } }], { o: [0, -10 * c, 10 * c], x: [1, 0, 0], n: [0, -c, c] }]]) {
    const box = await run('prim', { kind: 'box', p: { w: 60, d: 60, h: 10 }, steps: turn });
    for (const taper of [10, -10, 30]) {
      const lean = Math.tan((taper * Math.PI) / 180);
      for (const dist of [3, -3, -10.5]) {
        const deep = Math.min(10, Math.abs(dist)); // the last goes through
        const far = 7 - deep * lean;
        const pulls = [[circle(0, 0, 7), (Math.PI * deep * (49 + 7 * far + far * far)) / 3], [rect(0, 0, 14, 14), (4 * deep * (49 + 7 * far + far * far)) / 3]];
        for (const [profile, want] of pulls) {
          const out = await run('extrude', { profile, plane, dist, host: box.key, taper });
          assert.ok(Math.abs(Math.abs(out.volume - 36000) - want) < 1e-3, `${profile.kind} ${taper}° ${dist}: ${out.volume - 36000}, not ${want}`);
        }
      }
    }
  }
  const box = await run('prim', { kind: 'box', p: { w: 60, d: 60, h: 10 }, steps: [] });
  for (const taper of [0, 10]) {
    const out = await run('extrude', { profile: rect(0, 0, 20, 20), plane: { ...FLAT, o: [0, 0, 10] }, dist: 3, host: box.key, twist: 60, taper });
    const [{ positions: p }] = await run('fine', { keys: [out.key] });
    const corners = [];
    for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i + 2] - 10) < 1e-5 && Math.hypot(p[i], p[i + 1]) < 20) corners.push(Math.hypot(Math.abs(p[i]) - 10, Math.abs(p[i + 1]) - 10));
    assert.ok(corners.filter((off) => off < 1e-4).length >= 4 && corners.every((off, i) => off < 1e-4 || off > 0.1), `${Math.min(...corners)}`);
  }
});

// The kernel joined the drawing to its far outline the wrong way round, and a crumpled solid of 2 mm³ came of this one, not 166.
kernelTest('a freehand drawing pulled with a taper is whole', async () => {
  let checked = 0;
  for (let k = 0; k < 12; k++) {
    const pts = Array.from({ length: 12 }, (_, i) => { const t = (Math.PI * i) / 6; const far = 7.5 + 1.4 * Math.sin(3 * i * i + k); return [far * Math.cos(t), far * Math.sin(t)]; });
    const profile = { kind: 'free', pts, runs: [[0, 11]] };
    const straight = (await run('extrude', { profile, plane: FLAT, dist: 2 })).volume;
    for (const taper of [3, -5]) {
      const { volume } = await run('extrude', { profile, plane: FLAT, dist: 2, taper });
      const change = 48 * 2 * Math.tan((-taper * Math.PI) / 180); // about its outline's length, times half of how far it leans in all
      assert.ok(Math.abs(volume - straight - change) < 0.35 * Math.abs(change), `${k}, ${taper}°: ${volume} from ${straight}`);
      checked++;
    }
  }
  assert.equal(checked, 24);
});

// Cut together, these letters left only the middle of one of them, and could not be raised.
kernelTest('letters that the kernel cannot cut together are cut one by one', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 80, d: 80, h: 10 }, steps: [] });
  const [cut, raised] = [-1, 1].map((dist) => () => run('extrude', { profile: { kind: 'text', cx: 0, cy: 0, text: '4&A', size: 13.398208742961287 }, plane: { ...FLAT, o: [0, 0, 10] }, dist, host: box.key }));
  assert.ok(Math.abs(64000 - (await cut()).volume - 270.5) < 1);
  assert.ok(Math.abs((await raised()).volume - 64000 - 270.5) < 1);
});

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

kernelTest('a smooth outline lofted to corners gets one side per corner', async () => {
  // Top, bottom and one side for each corner: no extra side from where the circle starts.
  const faces = async (a, b) => (await loft(drawn(a), drawn(b))).faceGroups.length / 2;
  assert.equal(await faces(circle(0, 0, 20), rect(0, 0, 20, 20)), 6);
  assert.equal(await faces(rect(0, 0, 20, 20), circle(0, 0, 20)), 6);
  assert.equal(await faces(circle(0, 0, 20, 12), triangle), 5);
  close((await loft(drawn(circle(0, 0, 20)), drawn(rect(0, 0, 20, 20)))).volume, 15829, 1e-3);
  // An L's corners do not go round the middle of its box: still one side each, in order.
  const ell = { kind: 'poly', pts: [[0, 0], [20, 0], [20, 6], [6, 6], [6, 20], [0, 20]] };
  for (const [a, b] of [[circle(10, 10, 10), ell], [ell, circle(10, 10, 10, 7)], [{ ...ell, pts: [...ell.pts].reverse() }, circle(10, 10, 10)]]) {
    assert.equal(await faces(a, b), 8);
  }
});

kernelTest('straight outlines with different numbers of corners are joined by flat or untwisted sides', async () => {
  const sides = async (a, b, twist) => {
    const made = await run('prim', { kind: 'loft', p: { a: drawn(a), b: drawn(b), h: 20, ...(twist ? { twist } : {}) }, steps: [] });
    return { faces: made.faceGroups.length / 2, flat: made.facePlanar.every(Boolean), volume: made.volume };
  };
  // A rectangle to a triangle is the solid that wraps both, all of its faces flat: a triangle
  // for each side of either that faces a corner of the other, and one trapezoid where the two
  // bottom sides are parallel. Its volume is the prismatoid's, h/6 (A + a + 4M).
  const tri = { kind: 'poly', pts: [[0, 8], [-7, -6], [7, -6]] };
  const hull = { faces: 8, flat: true, volume: (20 / 6) * (560 + 98 + 4 * 332.5) };
  for (const made of [await sides(rect(0, 0, 20, 28), tri), await sides(tri, rect(0, 0, 20, 28))]) {
    assert.deepEqual([made.faces, made.flat], [hull.faces, hull.flat]);
    close(made.volume, hull.volume);
  }
  // A pentagon to a square: one face for each side of either, all flat.
  const pentagon = { kind: 'poly', pts: Array.from({ length: 5 }, (_, i) => [15 * Math.cos(0.3 + (i * 2 * Math.PI) / 5), 15 * Math.sin(0.3 + (i * 2 * Math.PI) / 5)]) };
  assert.deepEqual(Object.values(await sides(pentagon, rect(0, 0, 10, 10))).slice(0, 2), [11, true]);
  // Twisted, or with a corner pointing inward, each side of the one with more corners goes to a
  // side of the other: one side face for each.
  assert.equal((await sides(rect(0, 0, 20, 28), tri, 30)).faces, 6);
  const ell = { kind: 'poly', pts: [[-10, -10], [10, -10], [10, 0], [0, 0], [0, 10], [-10, 10]] };
  assert.equal((await sides(ell, { kind: 'poly', pts: [[0, 6], [-5, -4], [5, -4]] })).faces, 8);
});

kernelTest('smooth sides are one face, keeping both outlines', async () => {
  const smooth = (a, b, twist, h = 20) => run('prim', { kind: 'loft', p: { a: drawn(a), b: drawn(b), h, smooth: true, ...(twist ? { twist } : {}) }, steps: [] });
  const tri = { kind: 'poly', pts: [[0, 8], [-7, -6], [7, -6]] };
  // Bottom, top and one side, whichever outlines and twist.
  for (const [a, b, twist] of [[rect(0, 0, 20, 28), tri], [tri, rect(0, 0, 20, 28)], [rect(0, 0, 20, 28), tri, 60], [circle(0, 0, 12), tri],
    [{ kind: 'poly', pts: [[-10, -10], [10, -10], [10, 0], [0, 0], [0, 10], [-10, 10]] }, triangle]]) {
    const made = await smooth(a, b, twist);
    assert.equal(made.faceGroups.length / 2, 3);
    assert.deepEqual([made.bbox[2], made.bbox[5]].map((v) => Math.round(v * 1e6) / 1e6), [0, 20]);
  }
  // A corner with no corner to meet is rounded off a quarter of the way up: the solid holds a
  // little less than the straight sides would, and its mesh stays light.
  const rounded = await smooth(rect(0, 0, 20, 28), tri);
  assert.ok(rounded.volume < 5914 && rounded.volume > 5700, `${rounded.volume}`);
  assert.ok(rounded.indices.length / 3 < 30000, `${rounded.indices.length / 3} triangles`);
  // A rectangle to a rectangle is the same frustum either way.
  close((await smooth(rect(0, 0, 20, 20), rect(0, 0, 10, 10))).volume, (20 / 3) * (400 + 100 + 200));
  // Outlines of many arcs: the points along them are matched at once (it took four minutes).
  const petals = { kind: 'poly', pts: Array.from({ length: 8 }, (_, i) => [15 * Math.cos((i * Math.PI) / 4), 15 * Math.sin((i * Math.PI) / 4)]), bulges: Array(8).fill(0.2) };
  const from = performance.now();
  const petaled = await smooth(petals, circle(0, 0, 8));
  assert.ok(performance.now() - from < 10000);
  assert.equal(petaled.faceGroups.length / 2, 3);
  close(petaled.volume, 8069, 2e-3);
  // Smooth with walls: the hole has one side too.
  const funnel = await run('prim', { kind: 'loft', p: { a: drawn(rect(0, 0, 20, 28), { t: 1 }), b: drawn(tri, { t: 1 }), h: 20, smooth: true }, steps: [] });
  assert.equal(funnel.faceGroups.length / 2, 4);
});

kernelTest('a loft between two walls is hollow, and unlike drawings are refused', async () => {
  const solid = await loft(drawn(circle(0, 0, 10)), drawn(circle(0, 0, 5)), 30);
  const funnel = await loft(drawn(circle(0, 0, 10), { t: 1 }), drawn(circle(0, 0, 5), { t: 1 }), 30);
  close(funnel.volume, solid.volume - (Math.PI * 30 * (81 + 36 + 16)) / 3);
  await assert.rejects(loft(drawn(circle(0, 0, 10), { t: 1 }), drawn(circle(0, 0, 5))), /NO_LOFT/);
  await assert.rejects(loft(drawn(combo('merge', circle(-20, 0, 5), circle(20, 0, 5))), drawn(circle(0, 0, 5))), /NO_LOFT/);
});

kernelTest('a loft twists its sides as they rise, and its top ends turned', async () => {
  const twisted = (a, b, twist, h = 30) => run('prim', { kind: 'loft', p: { a, b, h, twist }, steps: [] });
  // Turning each cross-section about the middle keeps its area, so the volume of a frustum (as
  // near as the display mesh it is measured on for twisted sides).
  const frustum = (30 / 3) * (400 + 100 + 200);
  const straight = await twisted(drawn(rect(0, 0, 20, 20)), drawn(rect(0, 0, 10, 10)), 0);
  for (const twist of [45, 90, -90, 360]) {
    const made = await twisted(drawn(rect(0, 0, 20, 20)), drawn(rect(0, 0, 10, 10)), twist);
    close(made.volume, frustum, 1e-2);
    assert.equal(made.faceGroups.length / 2, 6);
    // The sides bow out past the bottom's corners on the way up, as a twisted square's do.
    assert.ok(made.bbox[3] > straight.bbox[3] + 0.2);
  }
  // A top square turned by 45 degrees has its corners on the axes: 5√2 out.
  const turned = await twisted(drawn(rect(0, 0, 20, 20)), drawn(rect(0, 0, 10, 10)), 45);
  const top = Array.from({ length: turned.positions.length / 3 }, (_, i) => turned.positions.slice(3 * i, 3 * i + 3)).filter((p) => Math.abs(p[2] - 30) < 1e-4);
  close(Math.max(...top.map((p) => p[0])), 5 * Math.SQRT2, 1e-3);
  // A circle to a square still gets one side per corner, and two walls still make a funnel.
  assert.equal((await twisted(drawn(circle(0, 0, 10)), drawn(rect(0, 0, 10, 10)), 90)).faceGroups.length / 2, 6);
  const funnel = await twisted(drawn(rect(0, 0, 20, 20), { t: 2 }), drawn(rect(0, 0, 10, 10), { t: 1 }), 90);
  close(funnel.volume, frustum - (30 / 3) * (256 + 64 + 128), 1e-2);
});

kernelTest('a drawing on a flat face is lofted from the face, on any side of the object', async () => {
  // A 40 mm cube on the bed, centered over the origin.
  const cube = await run('extrude', { profile: rect(0, 0, 40, 40), plane: FLAT, dist: 40 });
  const faceTo = (mesh, n) => mesh.facePlanar.findIndex((flat, f) => {
    const i = 3 * mesh.indices[mesh.faceGroups[2 * f]];
    return flat && mesh.normals[i] * n[0] + mesh.normals[i + 1] * n[1] + mesh.normals[i + 2] * n[2] > 0.999;
  });
  // Each face's plane, with the drawing's x across it and its origin in the face's middle.
  const sides = [
    { o: [0, 0, 40], x: [1, 0, 0], n: [0, 0, 1] },
    { o: [20, 0, 20], x: [0, 1, 0], n: [1, 0, 0] },
    { o: [0, -20, 20], x: [1, 0, 0], n: [0, -1, 0] },
    { o: [0, 20, 20], x: [0, 0, 1], n: [0, 1, 0] }
  ];
  const loftOn = (plane, profile, h = 20, wall) => run('loftFace', { key: cube.key, face: faceTo(cube, plane.n), plane, b: drawn(profile, wall), h });
  // A 40 mm square to a 20 mm one is a frustum, h/3 (A + a + √(Aa)), untwisted on every side.
  const frustum = (20 / 3) * (1600 + 400 + 800);
  for (const plane of sides) {
    const made = await loftOn(plane, rect(0, 0, 20, 20));
    close(made.volume - cube.volume, frustum);
    // The cube's five other faces, the four sides of the frustum and its top.
    assert.equal(made.faceGroups.length / 2, 10);
  }
  // A square face to a circle gets one side per corner.
  const round = await loftOn(sides[1], circle(0, 0, 10));
  assert.equal(round.faceGroups.length / 2, 10);
  // A square face to a triangle has flat sides on every side of the cube: h/6 (A + a + 4M).
  for (const plane of sides) {
    const made = await loftOn(plane, triangle);
    close(made.volume - cube.volume, (20 / 6) * (1600 + 129.9 + 4 * ((1600 + 129.9 + 40 * 15 + 40 * 17.32) / 4)), 1e-4);
    assert.equal(made.faceGroups.length / 2, 12);
    assert.ok(made.facePlanar.every(Boolean));
  }
  // Smooth, the sides from the face are one face: the cube's five other faces, the side and the top.
  for (const plane of sides.slice(0, 2)) {
    const made = await run('loftFace', { key: cube.key, face: faceTo(cube, plane.n), plane, b: drawn(triangle), h: 20, smooth: true });
    assert.equal(made.faceGroups.length / 2, 7);
  }
  // Twisted, from any side, it keeps the frustum's volume.
  for (const plane of sides.slice(0, 2)) {
    const twist = await run('loftFace', { key: cube.key, face: faceTo(cube, plane.n), plane, b: drawn(rect(0, 0, 20, 20)), h: 20, twist: 90 });
    close(twist.volume - cube.volume, frustum, 1e-2);
  }
  // Off the middle of the face, it leans.
  const leaning = await loftOn(sides[0], rect(10, 5, 20, 20));
  close(leaning.volume - cube.volume, frustum);
  close(leaning.bbox[5], 60);
  // A drawing with a wall needs a hole in the face to join it to.
  await assert.rejects(loftOn(sides[0], circle(0, 0, 10), 20, { t: 1 }), /NO_LOFT_FACE/);
  const tube = await run('extrude', { profile: circle(0, 0, 10), plane: FLAT, dist: 10, wall: { t: 2 } });
  const top = { o: [0, 0, 10], x: [1, 0, 0], n: [0, 0, 1] };
  const funnel = await run('loftFace', { key: tube.key, face: faceTo(tube, top.n), plane: top, b: drawn(circle(0, 0, 5), { t: 1 }), h: 30 });
  close(funnel.volume - tube.volume, (Math.PI * 30 * (100 + 50 + 25)) / 3 - (Math.PI * 30 * (64 + 32 + 16)) / 3, 1e-2);
});

kernelTest('a curved face measures its diameter, or its radius when it is part of a round', async () => {
  const sizes = async (mesh) => {
    const out = [];
    for (let face = 0; face < mesh.facePlanar.length; face++) {
      const size = await run('faceSize', { key: mesh.key, face });
      if (size) out.push(`${size.kind} ${size.value.toFixed(3)}`);
    }
    return out.sort();
  };
  assert.deepEqual(await sizes(await run('prim', { kind: 'cylinder', p: { dia: 20, h: 10 }, steps: [] })), ['diameter 20.000']);
  assert.deepEqual(await sizes(await run('prim', { kind: 'sphere', p: { dia: 12 }, steps: [] })), ['diameter 12.000']);
  assert.deepEqual(await sizes(await run('prim', { kind: 'torus', p: { dia: 30, tube: 6 }, steps: [] })), ['tube 6.000']);
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [] });
  const rounded = await run('fillet', { key: box.key, edges: [...Array(box.edgeGroups.length / 2).keys()], radius: 2 });
  assert.ok((await sizes(rounded)).every((size) => size === 'radius 2.000'));
  const rim = await run('prim', { kind: 'cylinder', p: { dia: 20, h: 10 }, steps: [] });
  const soft = await run('fillet', { key: rim.key, edges: [...Array(rim.edgeGroups.length / 2).keys()].filter((e) => rim.edgeFaces[e * 2 + 1] >= 0), radius: 3 });
  assert.ok((await sizes(soft)).includes('radius 3.000'));
  // Given a point on the face, the center of the round through it: on a cylinder's axis level
  // with the point, and in the middle of a ring's tube beside it.
  const centerAt = async (mesh, p) => {
    for (let face = 0; face < mesh.facePlanar.length; face++) {
      const size = !mesh.facePlanar[face] && await run('faceSize', { key: mesh.key, face, p });
      if (size && size.center) return size.center;
    }
    return null;
  };
  const post = await run('prim', { kind: 'cylinder', p: { dia: 20, h: 10 }, steps: [] });
  const [cx, cy] = [(post.bbox[0] + post.bbox[3]) / 2, (post.bbox[1] + post.bbox[4]) / 2];
  const onPost = await centerAt(post, [cx + 10, cy, post.bbox[2] + 4]);
  const near = (got, want) => assert.ok(Math.abs(got - want) < 1e-3, `${got} is not ${want}`);
  [cx, cy, post.bbox[2] + 4].forEach((value, i) => near(onPost[i], value));
  const ball = await run('prim', { kind: 'sphere', p: { dia: 12 }, steps: [] });
  const middle = [0, 1, 2].map((i) => (ball.bbox[i] + ball.bbox[i + 3]) / 2);
  const inBall = await centerAt(ball, [middle[0] + 6, middle[1], middle[2]]);
  middle.forEach((value, i) => near(inBall[i], value));
  const ring = await run('prim', { kind: 'torus', p: { dia: 30, tube: 6 }, steps: [] });
  const [rx, ry, rz] = [(ring.bbox[0] + ring.bbox[3]) / 2, (ring.bbox[1] + ring.bbox[4]) / 2, (ring.bbox[2] + ring.bbox[5]) / 2];
  const inTube = await centerAt(ring, [rx + 18, ry, rz]);
  [rx + 15, ry, rz].forEach((value, i) => near(inTube[i], value));
});

kernelTest('a ruler snaps to corners, the middles of straight edges and the centers of round ones', async () => {
  const count = (mesh) => snapPoints(mesh).reduce((n, s) => ({ ...n, [s.kind]: (n[s.kind] || 0) + 1 }), {});
  assert.deepEqual(count(await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [] })), { corner: 8, middle: 12 });
  const post = snapPoints(await run('prim', { kind: 'cylinder', p: { dia: 20, h: 10 }, steps: [] }));
  assert.deepEqual(post.map((s) => [s.kind, ...s.p.map((v) => Math.round(v * 1000) / 1000 + 0)]), [['center', 0, 0, 10], ['center', 0, 0, 0]]);
});

kernelTest('a coil stands on its flat ends, as tall as its pitch times its turns', async () => {
  const coil = await run('prim', { kind: 'coil', p: { dia: 20, wire: 2, pitch: 5, turns: 6 }, steps: [] });
  assert.ok(Math.abs(coil.bbox[2]) < 1e-3, `${coil.bbox[2]}`);
  close(coil.bbox[5], 30);
  close(coil.bbox[3] - coil.bbox[0], 20, 1e-2);
  // About the wire's length times its area, less what the flat ends cut off.
  const wire = 6 * Math.hypot(2 * Math.PI * 9, 5) * Math.PI;
  assert.ok(coil.volume > wire * 0.95 && coil.volume < wire, `${coil.volume}`);
  await assert.rejects(run('prim', { kind: 'coil', p: { dia: 20, wire: 6, pitch: 5, turns: 6 }, steps: [] }), /BAD_COIL/);
  await assert.rejects(run('prim', { kind: 'coil', p: { dia: 10, wire: 5, pitch: 8, turns: 6 }, steps: [] }), /BAD_COIL/);
});

kernelTest('a twisted drawing keeps its area all the way up', async () => {
  close((await run('extrude', { profile: rect(5, 0, 20, 10), plane: FLAT, dist: 30, twist: 90 })).volume, 6000, 5e-3);
  // A ring stays a ring, and a taper shrinks it as a cone would.
  const ring = { profile: circle(0, 0, 10), wall: { t: 2, out: false } };
  close((await run('extrude', { profile: ring.profile, wall: ring.wall, plane: FLAT, dist: 10, twist: 45 })).volume, Math.PI * 36 * 10, 5e-3);
  const lean = 20 * Math.tan(Math.PI / 18);
  const cone = (Math.PI * 20 / 3) * (100 + 10 * (10 - lean) + (10 - lean) ** 2);
  close((await run('extrude', { profile: circle(0, 0, 10), plane: FLAT, dist: 20, twist: 45, taper: 10 })).volume, cone, 5e-3);
  // On a tilted face it turns about the middle of the drawing, which stays on that face.
  const tilted = { o: [0, 0, 10], x: [1, 0, 0], n: [0, -Math.SQRT1_2, Math.SQRT1_2] };
  close((await run('extrude', { profile: rect(3, 2, 12, 8), plane: tilted, dist: 15, twist: 120 })).volume, 96 * 15, 5e-3);
});

kernelTest('a threaded hole is a block that the threaded rod of its thread screws into', async () => {
  const p = { dia: 20, h: 10, thread: 10, wire: 1.5, pitch: 1.75, clear: 0.2 };
  const hole = await run('prim', { kind: 'tapped', p, steps: [] });
  close(hole.bbox[3] - hole.bbox[0], 20, 1e-2);
  assert.ok(Math.abs(hole.bbox[2]) < 1e-3 && Math.abs(hole.bbox[5] - 10) < 1e-3, `${hole.bbox}`);
  // Less than the block round the rod's core, more than round its grown tips.
  const block = Math.PI * 100 * 10;
  const core = Math.PI * (4.25 + 0.2) ** 2 * 10;
  const tips = Math.PI * (5 + 0.2 * Math.SQRT2) ** 2 * 10;
  assert.ok(hole.volume < block - core && hole.volume > block - tips, `${hole.volume}`);
  // The Threaded rod tile's rod, through it, touches nothing.
  const rod = await run('prim', { kind: 'coil', p: { dia: 10, wire: 1.5, pitch: 1.75, turns: 8, shape: 'triangle', solid: true }, steps: [] });
  await assert.rejects(run('bool', { op: 'intersect', keys: [hole.key, rod.key] }), /EMPTY/);
  await assert.rejects(run('prim', { kind: 'tapped', p: { ...p, dia: 12 }, steps: [] }), /BAD_THREAD/);
});

kernelTest('a hole pulled down from the offset end of a threaded post is round, and the post is light to show and export', async () => {
  const thread = { dia: 20, wire: 1.6, pitch: 1.8, turns: 6 };
  const post = await run('prim', { kind: 'cylinder', p: { dia: 24, h: 10 }, steps: [] });
  const rod = await run('prim', { kind: 'coil', p: { ...thread, shape: 'triangle', solid: true }, steps: [{ t: [0, 0, 10] }] });
  const whole = await run('bool', { op: 'fuse', keys: [post.key, rod.key] });
  const high = 10 + 6 * 1.8;
  const plane = { o: [3, 2, high], x: [1, 0, 0], n: [0, 0, 1] };
  const top = whole.facePlanar.findIndex((flat, f) => flat && whole.normals[3 * whole.indices[whole.faceGroups[2 * f]] + 2] > 0.9 && whole.positions[3 * whole.indices[whole.faceGroups[2 * f]] + 2] > high - 0.01);
  const { parts } = await run('offsetFace', { key: whole.key, face: top, dist: -2, plane });
  // As far in from the thread's root all the way round: 9.2 mm less 2 mm.
  for (const side of parts[0].outer) close(Math.hypot(side.at(-2) + 3, side.at(-1) + 2), 7.2, 1e-4);
  const profile = { kind: 'shape', parts, offset: true };
  const holed = await run('extrude', { profile, plane, dist: -15, host: whole.key });
  assert.equal(holed.faceGroups.length, whole.faceGroups.length + 4, 'one round side and a floor');
  close(whole.volume - holed.volume, Math.PI * 7.2 ** 2 * 15, 5e-3);
  // Out from the crest, the other way.
  const out = await run('offsetFace', { key: whole.key, face: top, dist: 1, plane });
  for (const side of out.parts[0].outer) close(Math.hypot(side.at(-2) + 3, side.at(-1) + 2), 11, 1e-4);
  await assert.rejects(run('offsetFace', { key: whole.key, face: top, dist: -9.3, plane }), /NO_OFFSET/);
  // The kernel's own triangles for these came to 65,000 shown and 220,000 exported.
  assert.ok(holed.indices.length / 3 < 8000, `${holed.indices.length / 3} shown`);
  const [fine] = await run('fine', { keys: [holed.key], faces: true });
  assert.equal(fine.open, undefined);
  assert.ok(fine.indices.length / 3 < 10000, `${fine.indices.length / 3} exported`);
  assert.equal(new Set(fine.faceOf).size, holed.faceGroups.length / 2, 'every face has triangles');
  await run('free', { keys: [post, rod, whole, holed].map((m) => m.key) });
});

kernelTest('an exported thread keeps to its true shape', async () => {
  for (const p of [{ dia: 20, wire: 1.6, pitch: 1.8, turns: 4.4 }, { dia: 12, wire: 9, pitch: 10, turns: 2 }, { dia: 8, wire: 1.25, pitch: 1.25, turns: 5, iso: true, clear: 0.1 }]) {
    const rod = await run('prim', { kind: 'coil', p: { ...p, shape: 'triangle', solid: true }, steps: [] });
    const { reach } = threadProfile({ ...p, grow: p.iso ? -p.clear : 0 });
    const [mesh] = await run('fine', { keys: [rod.key] });
    assert.equal(mesh.open, undefined);
    for (const [name, { positions, indices }, most] of [['shown', rod, 0.05], ['exported', mesh, 0.025]]) {
      let far = 0;
      for (let t = 0; t < indices.length; t += 3) {
        const c = [0, 1, 2].map((k) => Array.from(positions.subarray(indices[t + k] * 3, indices[t + k] * 3 + 3)));
        if (c.every((q) => Math.abs(q[2] - c[0][2]) < 1e-6)) continue; // an end
        for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) {
          const [x, y, z] = [0, 1, 2].map((k) => (c[i][k] + c[j][k]) / 2);
          far = Math.max(far, Math.abs(Math.hypot(x, y) - reach(z - (p.pitch * Math.atan2(y, x)) / (2 * Math.PI))));
        }
      }
      assert.ok(far < most, `${p.dia} mm ${name}: ${far}`);
    }
  }
});

kernelTest('the offset of a round edge is one round face', async () => {
  const post = await run('prim', { kind: 'cylinder', p: { dia: 30, h: 10 }, steps: [] });
  const plane = { o: [0, 0, 10], x: [1, 0, 0], n: [0, 0, 1] };
  const top = post.facePlanar.findIndex((flat, f) => flat && post.normals[3 * post.indices[post.faceGroups[2 * f]] + 2] > 0.9);
  for (const dist of [-3, 2]) {
    const { parts } = await run('offsetFace', { key: post.key, face: top, dist, plane });
    const made = await run('extrude', { profile: { kind: 'shape', parts, offset: true }, plane, dist: 4 });
    assert.equal(made.facePlanar.length, 3);
    close(made.volume, Math.PI * (15 + dist) ** 2 * 4, 1e-2);
  }
});

kernelTest('the part made to fit a threaded rod or hole is whole, and the two screw together', async () => {
  // A plain rod, and an ISO one with its own clearance.
  for (const p of [{ dia: 10, wire: 1.5, pitch: 1.75 }, { dia: 3, wire: 1.5, pitch: 0.5, iso: true, clear: 0.2 }]) {
    const hole = matchingPart({ kind: 'coil', p: { ...p, turns: 6, shape: 'triangle', solid: true } });
    const rod = matchingPart(hole);
    const made = [await run('prim', { ...hole, steps: [] }), await run('prim', { ...rod, steps: [] })];
    await assert.rejects(run('bool', { op: 'intersect', keys: made.map((m) => m.key) }), /EMPTY/, `${p.dia} mm`);
    assert.ok(made[1].bbox[5] > hole.p.h, `${p.dia} mm: the rod is longer than the hole is deep`);
  }
});

kernelTest('a coil of diamond or triangle wire is as wide and tall as a round one', async () => {
  // [shape, area of the wire across the turns, radius of its middle] for wire 2 on a 20 mm coil.
  for (const [shape, area, middle] of [['diamond', 2, 9], ['triangle', 1, 9 + 1 / 3], ['triangle-in', 1, 10 - 1 / 3]]) {
    const coil = await run('prim', { kind: 'coil', p: { dia: 20, wire: 2, pitch: 5, turns: 6, shape }, steps: [] });
    close(coil.bbox[3] - coil.bbox[0], 20, 1e-2);
    close(coil.bbox[5], 30);
    const ideal = 6 * Math.hypot(2 * Math.PI * middle, 5) * area;
    assert.ok(coil.volume > ideal * 0.95 && coil.volume < ideal * 1.02, `${shape}: ${coil.volume}`);
  }
  // A triangle reaches in half as far, so it fits a coil a diamond does not.
  await assert.rejects(run('prim', { kind: 'coil', p: { dia: 4, wire: 2, pitch: 5, turns: 2, shape: 'diamond' }, steps: [] }), /BAD_COIL/);
  assert.ok((await run('prim', { kind: 'coil', p: { dia: 4.1, wire: 2, pitch: 5, turns: 2, shape: 'triangle' }, steps: [] })).volume > 0);
});

kernelTest('a threaded rod is solid to its thread, and a nut cut with a clearance clears it', async () => {
  const p = { dia: 10, wire: 1.5, pitch: 1.75, turns: 8, shape: 'triangle', solid: true };
  const rod = await run('prim', { kind: 'coil', p, steps: [] });
  close(rod.bbox[3] - rod.bbox[0], 10, 1e-2);
  close(rod.bbox[5], 14);
  // The core, and a triangle of thread 1.5 wide and 0.75 high per turn round its center.
  const ideal = Math.PI * 4.25 ** 2 * 14 + 0.75 ** 2 * 2 * Math.PI * (4.25 + 0.25) * 8;
  assert.ok(rod.volume > ideal * 0.98 && rod.volume < ideal * 1.002, `${rod.volume}`);
  // Where one turn meets the next, nothing is drawn: 7 joins, each of 3 faces.
  const seams = Array.from({ length: rod.edgeGroups.length / 2 }, (_, e) => rod.edgeFaces[e * 2 + 1]).filter((f) => f === -1).length;
  assert.ok(seams >= 21, `${seams}`);
  // Grown by 0.2 all over: the tip moves out by 0.2 * √2.
  const cutter = await run('prim', { kind: 'coil', p: { ...p, clear: 0.2 }, steps: [] });
  close(cutter.bbox[3] - cutter.bbox[0], 10 + 0.4 * Math.SQRT2, 1e-2);
  const block = await run('prim', { kind: 'box', p: { w: 16, d: 16, h: 8 }, steps: [] });
  const nut = await run('bool', { op: 'cut', keys: [block.key, cutter.key] });
  assert.equal(block.hasSplineSurface, false);
  assert.equal(nut.hasSplineSurface, true);
  await assert.rejects(run('bool', { op: 'intersect', keys: [nut.key, rod.key] }), /EMPTY/);
  // A part turn, and a solid middle on any other wire is ignored.
  close((await run('prim', { kind: 'coil', p: { ...p, turns: 0.5 }, steps: [] })).bbox[5], 0.875);
  const diamond = await run('prim', { kind: 'coil', p: { dia: 20, wire: 2, pitch: 5, turns: 6, shape: 'diamond', solid: true }, steps: [] });
  close(diamond.bbox[3] - diamond.bbox[0], 20, 1e-2);
});

kernelTest('both ends of a pulled, saved rod still accept an outward preview', async () => {
  const rod = await run('prim', { kind: 'coil', p: { dia: 20, wire: 2, pitch: 5, turns: 2.5, shape: 'triangle', solid: true },
    steps: [{ r: { angle: 35, center: [0, 0, 0], axis: [1, 0, 0] } }] });
  const face = rod.facePlanar.indexOf(1);
  const i = rod.indices[rod.faceGroups[face * 2]] * 3;
  const n = Array.from(rod.normals.subarray(i, i + 3));
  const pulled = await run('pushPull', { key: rod.key, face, n, dist: 3 });
  const [opened] = await run('load', { breps: await run('brep', { keys: [pulled.key] }) });
  for (const mesh of [rod, pulled, opened]) {
    assert.equal(mesh.hasSplineSurface, true);
    assert.equal(mesh.facePlanar.reduce((sum, flat) => sum + flat, 0), 2);
    mesh.facePlanar.forEach((flat, f) => assert.equal(isRodEnd(mesh, f), Boolean(flat)));
  }
  // A surface that projects in front of one cap rules out the visual extrusion there.
  const positions = Float32Array.from([...rod.positions, ...n.map((v, k) => rod.positions[i + k] + 2 * v)]);
  assert.equal(isRodEnd({ ...rod, positions }, face), false);
  await run('free', { keys: [rod.key, pulled.key, opened.key] });
});

kernelTest('pulling a freehand, ellipse or rod-end face again and again adds no seams', async () => {
  const wavy = { kind: 'free', pts: Array.from({ length: 40 }, (_, i) => [(15 + 4 * Math.sin(3 * i * Math.PI / 20)) * Math.cos(i * Math.PI / 20), (15 + 4 * Math.sin(3 * i * Math.PI / 20)) * Math.sin(i * Math.PI / 20)]) };
  const up = (mesh) => mesh.facePlanar.findIndex((flat, f) => flat && mesh.normals[3 * mesh.indices[mesh.faceGroups[2 * f]] + 2] > 0.5);
  const faces = (mesh) => mesh.faceGroups.length / 2;
  for (const profile of [wavy, circle(0, 0, 15, 8)]) {
    const made = await run('extrude', { profile, plane: FLAT, dist: 10 });
    let mesh = made;
    for (const dist of [5, 5, -3, 4]) mesh = await run('pushPull', { key: mesh.key, face: up(mesh), n: [0, 0, 1], dist });
    assert.equal(faces(mesh), faces(made));
    close(mesh.volume, (made.volume * 21) / 10, 2e-3);
  }
  // A threaded rod's end, pulled out from the thread, keeps one seam where the thread ends.
  const rod = await run('prim', { kind: 'coil', p: { dia: 20, wire: 2, pitch: 5, turns: 6, shape: 'triangle', solid: true } });
  const once = await run('pushPull', { key: rod.key, face: up(rod), n: [0, 0, 1], dist: 5 });
  let longer = once;
  for (let i = 0; i < 2; i++) longer = await run('pushPull', { key: longer.key, face: up(longer), n: [0, 0, 1], dist: 5 });
  assert.equal(faces(longer), faces(once));
  close(longer.volume - once.volume, 2 * (once.volume - rod.volume), 2e-3);
  // So does one with a screw hole through it, whose round side runs on past the thread.
  const high = once.bbox[5];
  const bored = await run('hole', { key: once.key, plane: { o: [0, 0, high], x: [1, 0, 0], n: [0, 0, 1] }, at: [4, 0], dia: 2, head: 0, depth: high + 1 });
  let screwed = bored;
  for (let i = 0; i < 2; i++) screwed = await run('pushPull', { key: screwed.key, face: up(screwed), n: [0, 0, 1], dist: 5 });
  assert.equal(faces(screwed), faces(bored));
  close(screwed.volume - bored.volume, 2 * (once.volume - rod.volume - Math.PI * 5), 2e-3);
  // A hole through the side comes first: the pull is fused on as before, and the hole is kept.
  const solid = await run('extrude', { profile: wavy, plane: FLAT, dist: 10 });
  const holed = await run('hole', { key: solid.key, plane: { o: [-30, 0, 5], x: [0, 1, 0], n: [-1, 0, 0] }, at: [0, 0], dia: 4, head: 0, depth: 60 });
  const pulled = await run('pushPull', { key: holed.key, face: up(holed), n: [0, 0, 1], dist: 5 });
  close(pulled.volume, holed.volume + (solid.volume / 10) * 5, 2e-3);
});

kernelTest('reselecting a rod cap can retract its straight extension all the way to the thread', async () => {
  const p = { dia: 20, wire: 2, pitch: 5, turns: 6, shape: 'triangle', solid: true };
  const rod = await run('prim', { kind: 'coil', p });
  const top = (mesh) => mesh.facePlanar.findIndex((flat, f) => flat && mesh.normals[3 * mesh.indices[mesh.faceGroups[2 * f]] + 2] > 0.5);
  const n = [0, 0, 1];
  const clearance = (mesh, face, normal) => run('wallBehind', { key: mesh.key, mesh, face, n: normal, straightCap: true });
  const original = await clearance(rod, top(rod), n);
  assert.equal(original.straight, 0);
  assert.ok(original.wall > 0 && original.wall < 0.1);
  // The rim sits on the thread and the middle runs the rod's length: no push opens a hole.
  assert.ok(original.deepest - original.wall > 0.1);
  const box = await run('prim', { kind: 'box', p: { w: 10, d: 10, h: 8 }, steps: [] });
  const level = await clearance(box, top(box), n);
  close(level.wall, 8);
  close(level.deepest, 8);
  // A freehand outline's curved side does not count as a thin wall near its rim, though its
  // solid has no spline surface, so the app does not treat its top as a straight cap.
  const wavy = { kind: 'free', pts: Array.from({ length: 40 }, (_, i) => [(15 + 4 * Math.sin(3 * i * Math.PI / 20)) * Math.cos(i * Math.PI / 20), (15 + 4 * Math.sin(3 * i * Math.PI / 20)) * Math.sin(i * Math.PI / 20)]) };
  const freehand = await run('extrude', { profile: wavy, plane: FLAT, dist: 10 });
  const flat = await run('wallBehind', { key: freehand.key, mesh: freehand, face: top(freehand), n, straightCap: false });
  close(flat.wall, 10);
  close(flat.deepest, 10);

  const extended = await run('pushPull', { key: rod.key, face: top(rod), n, dist: 5 });
  const cap = top(extended);
  const measured = await clearance(extended, cap, n);
  assert.equal(measured.straight, 5);
  close(measured.wall, 5 + original.wall, 1e-5);
  const restored = await run('pushPull', { key: extended.key, face: cap, n, dist: -measured.straight });
  assert.equal(restored.bbox[5], rod.bbox[5]);
  close(restored.volume, rod.volume);

  const tilted = await run('xform', { key: extended.key, steps: [{ r: { angle: 35, center: [0, 0, 0], axis: [1, 0, 0] } }] });
  const [reopened] = await run('load', { breps: await run('brep', { keys: [tilted.key] }) });
  const face = top(reopened);
  const i = 3 * reopened.indices[reopened.faceGroups[2 * face]];
  const tiltedNormal = Array.from(reopened.normals.subarray(i, i + 3));
  assert.ok(isRodEnd(reopened, face));
  const reopenedDepth = await clearance(reopened, face, tiltedNormal);
  close(reopenedDepth.straight, 5, 1e-5);
  assert.ok(reopenedDepth.wall >= 5 && reopenedDepth.wall < 5.1);
  await run('free', { keys: [rod.key, extended.key, restored.key, tilted.key, reopened.key, box.key] });
});

kernelTest('a coil merged with a post shows no seam down the post', async () => {
  const coil = await run('prim', { kind: 'coil', p: { dia: 20, wire: 2, pitch: 5, turns: 6 }, steps: [] });
  const post = await run('prim', { kind: 'cylinder', p: { dia: 18, h: 30 }, steps: [] });
  const merged = await run('bool', { op: 'fuse', keys: [post.key, coil.key] });
  for (let e = 0; e < merged.edgeGroups.length / 2; e++) {
    if (merged.edgeFaces[e * 2 + 1] === -1 || merged.edgeGroups[e * 2 + 1] < 2) continue;
    const at = merged.edgeGroups[e * 2] * 3;
    const span = (k) => {
      const values = Array.from({ length: merged.edgeGroups[e * 2 + 1] }, (_, i) => merged.edgeLines[at + i * 3 + k]);
      return Math.max(...values) - Math.min(...values);
    };
    assert.ok(!(span(0) < 1e-3 && span(1) < 1e-3 && span(2) > 1), `edge ${e} runs straight up the post`);
  }
  // A box keeps all twelve of its edges.
  const box = await run('prim', { kind: 'box', p: { w: 10, d: 10, h: 10 }, steps: [] });
  assert.equal(Array.from({ length: box.edgeGroups.length / 2 }, (_, e) => box.edgeFaces[e * 2 + 1]).filter((f) => f !== -1).length, 12);
});

// What a command triangulated in the kernel (meshed) and drew from a sweep without it (drawn).
async function work(command) {
  const before = await run('stats');
  const mesh = await command();
  const after = await run('stats');
  return { mesh, drawn: after.drawn - before.drawn, meshed: after.meshed - before.meshed, evened: after.evened - before.evened, faces: after.faces - before.faces };
}

kernelTest('the sides of coils, threaded rods and revolved outlines are drawn without the kernel', async () => {
  const steps = [{ r: { angle: 30, center: [0, 0, 0], axis: [1, 0, 0] } }, { t: [5, 6, 7] }];
  const coil = (shape, more = {}) => ({ kind: 'coil', p: { dia: 20, wire: 2, pitch: 5, turns: 3.3, shape, ...more }, steps });
  const vase = { kind: 'free', pts: Array.from({ length: 40 }, (_, k) => [15 + 8 * Math.cos((k / 40) * 2 * Math.PI), 20 + 15 * Math.sin((k / 40) * 2 * Math.PI)]) };
  // [what is made, the faces the kernel still triangulates: the flat ends].
  const cases = [
    [coil('round'), 4], [coil('diamond'), 4], [coil('triangle'), 4], [coil('triangle-in'), 4], [coil('triangle', { solid: true }), 2],
    [{ kind: 'revolve', p: { profile: vase, angle: 360 }, steps }, 0], [{ kind: 'revolve', p: { profile: vase, angle: 200 }, steps }, 1],
    [{ kind: 'revolve', p: { pts: [[5, 0], [10, 3], [12, 10], [6, 20], [9, 26]], closed: false, smooth: true, angle: 360 }, steps }, 0]
  ];
  for (const [args, flat] of cases) {
    const label = `${args.kind} ${args.p.shape || ''}`;
    const made = await work(() => run('prim', args));
    const count = made.mesh.faceGroups.length / 2;
    assert.ok(made.drawn > 0 && made.meshed <= flat, `${label}: ${made.drawn} drawn, ${made.meshed} triangulated of ${count}`);
    assert.ok(made.mesh.volume > 0);
    // Every face has triangles, its normals facing the way they wind.
    const { positions: p, normals: n, indices } = made.mesh;
    for (let f = 0; f < count; f++) {
      assert.ok(made.mesh.faceGroups[f * 2 + 1] > 0, `${label}: face ${f} is empty`);
      const i = made.mesh.faceGroups[f * 2];
      const [a, b, c] = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3];
      const [ab, ac] = [[0, 1, 2].map((k) => p[b + k] - p[a + k]), [0, 1, 2].map((k) => p[c + k] - p[a + k])];
      const out = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
      assert.ok(out[0] * n[a] + out[1] * n[a + 1] + out[2] * n[a + 2] > 0, `${label}: face ${f} is inside out`);
    }
    // Twice the size and turned over, it is still drawn, and measures up.
    const twin = await work(() => run('xform', { key: made.mesh.key, steps: [{ m: { normal: [1, 1, 0], origin: [1, 0, 0] } }, { s: { k: 2, center: [0, 0, 5] } }] }));
    assert.ok(twin.drawn === made.drawn && twin.meshed <= count - made.drawn, `${label}, mirrored: ${twin.drawn} drawn, ${twin.meshed} triangulated`);
    close(twin.mesh.volume, made.mesh.volume * 8, 5e-3);
    // Mirrored in x = y, its width and depth change places. (The kernel's box of a revolved
    // face that is turned is not a close one.)
    const size = (mesh) => [0, 1, 2].map((k) => mesh.bbox[k + 3] - mesh.bbox[k]);
    const [w, d, h] = size(made.mesh);
    if (args.kind === 'coil') size(twin.mesh).forEach((value, k) => close(value, 2 * [d, w, h][k], 1e-4));
    await run('free', { keys: [made.mesh.key, twin.mesh.key] });
  }
});

kernelTest('a moved shape keeps its triangles, which go with the last shape that shows them', async () => {
  const start = await run('stats');
  const coil = await run('prim', { kind: 'coil', p: { dia: 20, wire: 2, pitch: 5, turns: 2 }, steps: [] });
  const moved = await work(() => run('place', { key: coil.key, steps: [{ t: [3, -4, 5] }] }));
  assert.deepEqual([moved.drawn, moved.meshed, moved.faces], [0, 0, 0]);
  moved.mesh.bbox.forEach((value, k) => close(value + 100, coil.bbox[k] + [3, -4, 5][k % 3] + 100, 1e-7));
  // Turned, its box is that of the same coil made there.
  const turn = [{ r: { angle: 40, center: [1, 2, 3], axis: [1, 1, 0] } }, { t: [3, -4, 5] }];
  const turned = await work(() => run('place', { key: coil.key, steps: turn }));
  assert.deepEqual([turned.drawn, turned.meshed, turned.faces], [0, 0, 0]);
  const there = await run('prim', { kind: 'coil', p: { dia: 20, wire: 2, pitch: 5, turns: 2 }, steps: turn });
  turned.mesh.bbox.forEach((value, k) => assert.ok(Math.abs(value - there.bbox[k]) < 1e-4, `${value} is not ${there.bbox[k]}`));
  // A cut leaves the turns it misses as they were, and they are not triangulated again.
  const box = await run('prim', { kind: 'box', p: { w: 30, d: 30, h: 4 }, steps: [] });
  const cut = await work(() => run('bool', { op: 'cut', keys: [turned.mesh.key, box.key] }));
  assert.ok(cut.mesh.volume > 0 && cut.drawn === 0 && cut.meshed < cut.mesh.faceGroups.length / 2, `${cut.meshed} of ${cut.mesh.faceGroups.length / 2}`);
  await run('free', { keys: [coil.key, there.key, box.key, cut.mesh.key] });
  assert.ok((await run('stats')).faces > start.faces, 'the moved coils still hold their faces');
  await run('free', { keys: [moved.mesh.key, turned.mesh.key] });
  const end = await run('stats');
  assert.deepEqual([end.faces, end.edges], [start.faces, start.edges]);
});

kernelTest('a face is offered for a hollow only where it can be left open, with walls that fit', async () => {
  const can = (key, face, wall = 0.4) => run('canHollow', { key, face, wall });
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 } });
  assert.equal(await can(box.key, 0), true);
  assert.equal(await can(box.key, 0, 9), true);
  assert.equal(await can(box.key, 0, 10.5), false);
  assert.equal(await can(box.key, 99), false);
  // A tray open at the top has one wall across its height.
  const tray = await run('prim', { kind: 'box', p: { w: 60, d: 40, h: 5 } });
  const top = (await Promise.all(Array.from({ length: 6 }, (_, face) => can(tray.key, face, 3)))).filter(Boolean).length;
  assert.equal(top, 2);
  const cylinder = await run('prim', { kind: 'cylinder', p: { dia: 20, h: 20 } });
  const open = await Promise.all([0, 1, 2].map((face) => can(cylinder.key, face)));
  // Either flat end can be left open; the curved side cannot.
  assert.deepEqual(open.slice().sort(), [false, true, true]);
  const ball = await run('prim', { kind: 'sphere', p: { dia: 20 } });
  assert.equal(await can(ball.key, 0), false);
  // The page asks a second kernel, about a copy: its faces keep their numbers.
  const post = await run('prim', { kind: 'cylinder', p: { dia: 8, h: 40 }, steps: [{ t: [5, 0, -5] }] });
  const cut = await run('bool', { op: 'cut', keys: [box.key, post.key] });
  const [copy] = await run('adopt', { breps: await run('brep', { keys: [cut.key] }) });
  const faces = cut.faceGroups.length / 2;
  const answers = async (key) => Promise.all(Array.from({ length: faces }, (_, face) => can(key, face, 3)));
  assert.deepEqual(await answers(copy), await answers(cut.key));
  assert.equal(await can(copy, faces), false);
  // The hollow is made on the copy and loaded back as a BREP string.
  const opening = (await answers(copy)).findIndex(Boolean);
  const [shell] = await run('load', { breps: [await run('hollowBrep', { key: copy, face: opening, wall: 2 })] });
  assert.ok(shell.volume > 0 && shell.volume < cut.volume * 0.7, `${shell.volume} of ${cut.volume}`);
});

// Shells a solid through its flat face that lies at h along an axis (z unless given), and checks
// that it is open there and that its export mesh closes. Returns the walls' display mesh.
async function shelledAt(solid, h, wall, axis = 2, facets = false, within = 2e-3) {
  const at = (m, f) => m.indices[m.faceGroups[2 * f]] * 3 + axis;
  const flatAt = (m, level) => Array.from(m.facePlanar).flatMap((flat, f) => (flat && Math.abs(Math.abs(m.normals[at(m, f)]) - 1) < 1e-4 && Math.abs(m.positions[at(m, f)] - level) < 1e-3 ? [f] : []));
  const [face] = flatAt(solid, h);
  assert.notEqual(face, undefined);
  assert.equal(await run('canHollow', { key: solid.key, face, wall, facets }), true);
  const [walls] = await run('load', { breps: [await run('hollowBrep', { key: solid.key, face, wall, facets })] });
  const [fine] = await run('fine', { keys: [walls.key] });
  assert.equal(openSides(fine), 0);
  close(walls.volume, meshVolumeOf(fine), within);
  return walls;
}
const meshVolumeOf = ({ positions: p, indices }) => {
  let six = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => Array.from(p.slice(indices[i + j] * 3, indices[i + j] * 3 + 3)));
    six += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  return six / 6;
};
// Every edge rounded, or those whose box in space [low, high] passes the test.
async function roundEdges(m, radius, which = () => true) {
  const edges = Array.from({ length: m.edgeGroups.length / 2 }, (_, e) => e).filter((e) => {
    const from = m.edgeGroups[e * 2];
    const pts = Array.from({ length: m.edgeGroups[e * 2 + 1] }, (_, i) => Array.from(m.edgeLines.slice((from + i) * 3, (from + i) * 3 + 3)));
    return which(...[Math.min, Math.max].map((pick) => [0, 1, 2].map((k) => pick(...pts.map((q) => q[k])))));
  });
  return run('fillet', { key: m.key, edges, radius });
}
// The volume of a box with every edge rounded (none for a radius of 0 or less).
const roundedBox = (w, d, h, radius) => {
  const q = Math.max(0, radius);
  const [a, b, c] = [w - 2 * q, d - 2 * q, h - 2 * q];
  return a * b * c + 2 * q * (a * b + b * c + c * a) + Math.PI * q * q * (a + b + c) + (4 / 3) * Math.PI * q ** 3;
};

kernelTest('a box with every edge rounded opens at its flat top', async () => {
  // Its top's neighbors run level where they meet it, so the kernel's walls kept the top and had no
  // ceiling under it. Rounds as large as the wall or smaller leave sharp corners inside.
  for (const [w, d, h, radius, wall] of [[40, 40, 30, 6, 2], [40, 40, 30, 6, 1], [40, 40, 30, 3, 2], [60, 40, 30, 5, 2], [20, 20, 20, 2, 1], [40, 40, 30, 2, 2], [40, 40, 30, 1, 2]]) {
    const solid = await roundEdges(await run('prim', { kind: 'box', p: { w, d, h } }), radius);
    const walls = await shelledAt(solid, h, wall);
    // Inside is a box a wall smaller all round, its edges rounded by what is left of the radius,
    // and the opening straight up from its flat ceiling.
    const gap = Math.max(radius, wall);
    const inside = roundedBox(w - 2 * wall, d - 2 * wall, h - 2 * wall, radius - wall) + (w - 2 * gap) * (d - 2 * gap) * wall;
    close(walls.volume, roundedBox(w, d, h, radius) - inside, 1e-3);
  }
  // A wall with no room left inside is refused.
  const solid = await roundEdges(await run('prim', { kind: 'box', p: { w: 40, d: 40, h: 30 } }), 6);
  for (let face = 0; face < solid.facePlanar.length; face++) assert.equal(await run('canHollow', { key: solid.key, face, wall: 20 }), false);
});

kernelTest('a box opens when the rounds on some of its edges are as large as the wall', async () => {
  // Such a round leaves a sharp corner inside, which the kernel failed on: every one of these was
  // refused, though thicker and thinner walls were not.
  const box = await run('prim', { kind: 'box', p: { w: 40, d: 40, h: 30 } });
  const upright = (low, high) => high[2] - low[2] > 5;
  const picks = { upright, 'one upright': (low, high) => upright(low, high) && low[0] > 15 && low[1] > 15, bottom: (low, high) => high[2] < 1, top: (low) => low[2] > 29 };
  for (const [name, which] of Object.entries(picks)) {
    for (const wall of [2, 1]) {
      const solid = await roundEdges(box, wall, which);
      const walls = await shelledAt(solid, 30, wall);
      // Inside is a plain box, carried up to the open top.
      const side = 40 - 2 * wall;
      assert.ok(Math.abs(solid.volume - walls.volume - side * side * (30 - wall)) < 3, `${name} ${wall}: ${walls.volume} of ${solid.volume}`);
    }
  }
  // With a hole down through it, and with a step round its foot.
  const drill = await run('prim', { kind: 'cylinder', p: { dia: 8, h: 50 }, steps: [{ t: [0, 0, -5] }] });
  const foot = await run('prim', { kind: 'box', p: { w: 60, d: 60, h: 10 } });
  for (const [op, other] of [['cut', drill], ['fuse', foot]]) {
    const solid = await run('bool', { op, keys: [box.key, other.key] });
    await shelledAt(await roundEdges(solid, 2, upright), 30, 2);
  }
});

kernelTest('an L shape and a box on a wider foot open with small rounds on some edges', async () => {
  // The kernel cannot move these rounds in, so the hollow is that of the solid without them.
  const box = await run('prim', { kind: 'box', p: { w: 40, d: 40, h: 30 } });
  const corner = await run('prim', { kind: 'box', p: { w: 30, d: 30, h: 40 }, steps: [{ t: [15, 15, -5] }] });
  const bend = await run('bool', { op: 'cut', keys: [box.key, corner.key] });
  const rim = (level) => (low, high) => high[2] - low[2] < 0.1 && Math.abs(low[2] - level) < 0.1;
  for (const [level, radius] of [[30, 2], [0, 2], [30, 1], [0, 1]]) {
    const solid = await roundEdges(bend, radius, rim(level));
    const walls = await shelledAt(solid, 30, radius);
    // Two arms 20 wide, less a wall on every side, square in the inner corner: rounds that meet
    // there would leave the wall too thin beside a round one.
    const inside = (40 - 2 * radius) ** 2 - 20 ** 2;
    assert.ok(Math.abs(solid.volume - walls.volume - inside * (30 - radius)) < 3, `${level} ${radius}: ${solid.volume - walls.volume}`);
  }
  const foot = await run('prim', { kind: 'box', p: { w: 60, d: 60, h: 10 } });
  const stepped = await run('bool', { op: 'fuse', keys: [box.key, foot.key] });
  const upright = (low, high) => high[2] - low[2] > 5;
  // Inside, the edge where the box meets its foot is rounded by a wall.
  const inside = 36 * 36 * 20 + 56 * 56 * 6 + 36 * 36 * 2 + (4 - Math.PI) * 36 * 4;
  for (const [radius, which] of [[2, rim(30)], [1, upright], [1, () => true]]) {
    const solid = await roundEdges(stepped, radius, which);
    const walls = await shelledAt(solid, 30, 2);
    close(solid.volume - walls.volume, inside, 1e-3);
  }
});

kernelTest('other solids open at a flat face whose edges are rounded', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 40, d: 40, h: 30 } });
  // Its rim rounded on every side, on one side alone, and opened at the side below the round.
  const onTop = (low) => low[2] > 29.9;
  await shelledAt(await roundEdges(box, 4, onTop), 30, 2);
  await shelledAt(await roundEdges(box, 4, (low) => onTop(low) && low[0] > 19.9), 30, 2);
  await shelledAt(await roundEdges(box, 4, onTop), 20, 2, 0);
  // A cylinder, with rounds larger than the wall, as large and smaller.
  const post = await run('prim', { kind: 'cylinder', p: { dia: 30, h: 30 } });
  for (const [radius, wall] of [[3, 2], [2, 2], [1, 2], [1, 1]]) await shelledAt(await roundEdges(post, radius, (low, high) => high[2] - low[2] < 1), 30, wall);
  // One with a corner cut out of it, rounded inward there, and one with a hole down through it.
  const corner = await run('prim', { kind: 'box', p: { w: 30, d: 30, h: 40 }, steps: [{ t: [15, 15, -5] }] });
  await shelledAt(await roundEdges(await run('bool', { op: 'cut', keys: [box.key, corner.key] }), 3), 30, 2);
  const drill = await run('prim', { kind: 'cylinder', p: { dia: 8, h: 50 }, steps: [{ t: [0, 0, -5] }] });
  const drilled = await run('bool', { op: 'cut', keys: [(await roundEdges(box, 6)).key, drill.key] });
  await shelledAt(drilled, 30, 2);
});

kernelTest('merges, subtracts and intersects made on copies load back the same', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 } });
  const post = await run('prim', { kind: 'cylinder', p: { dia: 10, h: 30 }, steps: [{ t: [10, 0, 0] }] });
  const far = await run('prim', { kind: 'sphere', p: { dia: 4 }, steps: [{ t: [50, 0, 0] }] });
  const copies = await run('adopt', { breps: await run('brep', { keys: [box.key, post.key, far.key] }) });
  for (const op of ['fuse', 'cut', 'intersect']) {
    const here = await run('bool', { op, keys: [box.key, post.key] });
    const [there] = await run('load', { breps: [await run('boolBrep', { op, keys: copies.slice(0, 2) })] });
    close(there.volume, here.volume);
    assert.deepEqual(there.bbox, here.bbox);
  }
  // Objects apart are refused as on the main kernel, and so is nothing left.
  await assert.rejects(run('boolBrep', { op: 'fuse', keys: [copies[0], copies[2]] }), /APART/);
  await assert.rejects(run('boolBrep', { op: 'cut', keys: [copies[0], copies[2]] }), /APART/);
  await assert.rejects(run('boolBrep', { op: 'intersect', keys: [copies[0], copies[2]] }), /EMPTY/);
});

kernelTest('a flat face offsets into a drawing on it, its holes the other way', async () => {
  const top = { o: [0, 0, 20], x: [1, 0, 0], n: [0, 0, 1] };
  // The top is the face square to the plane that the drawing fills most.
  const offset = async (m, dist) => {
    let best = null;
    for (let face = 0; face < m.faceGroups.length / 2; face++) {
      const made = await run('offsetFace', { key: m.key, face, dist, plane: top }).catch(() => null);
      if (!made) continue;
      const { volume } = await run('extrude', { profile: { kind: 'shape', parts: made.parts }, plane: top, dist: 1 });
      if (!best || volume > best.area) best = { area: volume, parts: made.parts };
    }
    return best;
  };
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 } });
  close((await offset(box, -2)).area, 256);
  close((await offset(box, 0)).area, 400);
  // Corners round as the outline grows.
  close((await offset(box, 2)).area, 576 - (4 - Math.PI) * 4, 1e-3);
  const post = await run('prim', { kind: 'cylinder', p: { dia: 6, h: 40 }, steps: [{ t: [0, 0, -5] }] });
  const holed = await run('bool', { op: 'cut', keys: [box.key, post.key] });
  const inset = await offset(holed, -2);
  assert.equal(inset.parts[0].holes.length, 1);
  close(inset.area, 256 - Math.PI * 25, 2e-3);
  const lid = Array.from(box.facePlanar).findIndex((_, f) => box.normals[box.indices[box.faceGroups[2 * f]] * 3 + 2] > 0.99);
  await assert.rejects(run('offsetFace', { key: box.key, face: lid, dist: -15, plane: top }), /NO_OFFSET/);
});

kernelTest('a smooth loft and a loft between circles offset and hollow at their flat ends', async () => {
  // A smooth loft's ends are each one curve of straight pieces, which the kernel could not offset.
  const smooth = await run('prim', { kind: 'loft', p: { a: drawn(circle(0, 0, 30)), b: drawn(triangle), h: 30, smooth: true }, steps: [] });
  const ends = Array.from(smooth.facePlanar).flatMap((flat, face) => (flat ? [face] : []));
  assert.equal(ends.length, 2);
  const top = { o: [0, 0, 30], x: [1, 0, 0], n: [0, 0, 1] };
  const bottom = { o: [0, 0, 0], x: [1, 0, 0], n: [0, 0, -1] };
  const offsetOf = (face, plane, dist) => run('offsetFace', { key: smooth.key, face, dist, plane });
  const topFace = ends.find((f) => smooth.normals[smooth.indices[smooth.faceGroups[2 * f]] * 3 + 2] > 0.99);
  const bottomFace = ends.find((face) => face !== topFace);
  // The triangle moved in 1 mm is a triangle of three straight sides.
  const inset = await offsetOf(topFace, top, -1);
  assert.deepEqual(inset.parts[0].outer.map((p) => p.map((v) => Math.round(v * 1e3) / 1e3)), [[8, 0], [-4, 6.928], [-4, -6.928]]);
  assert.ok((await offsetOf(topFace, top, 1)).parts.length === 1);
  assert.ok((await offsetOf(bottomFace, bottom, -1)).parts.length === 1);
  // Nothing is left only past the largest circle inside (5 mm for this triangle).
  assert.ok((await offsetOf(topFace, top, -4.9)).parts.length === 1);
  await assert.rejects(offsetOf(topFace, top, -5.1), /NO_OFFSET/);
  // Shell, through either end, with walls a wall thick, quickly.
  const can = (key, face, wall) => run('canHollow', { key, face, wall });
  for (const face of ends) {
    const from = worked();
    assert.equal(await can(smooth.key, face, 1), true);
    assert.ok(worked() - from < 5000, `${worked() - from} ms`);
  }
  assert.equal(await can(smooth.key, topFace, 6), false, 'thicker than the triangle has room for');
  const [walls] = await run('load', { breps: [await run('hollowBrep', { key: smooth.key, face: topFace, wall: 1 })] });
  assert.ok(walls.volume > smooth.volume * 0.1 && walls.volume < smooth.volume * 0.3, `${walls.volume} of ${smooth.volume}`);
  // A loft between circles is a cone whose seam the kernel's walls fail on.
  const cone = await loft(drawn(circle(0, 0, 30)), drawn(circle(0, 0, 10)), 30);
  for (const face of Array.from(cone.facePlanar).flatMap((flat, f) => (flat ? [f] : []))) assert.equal(await can(cone.key, face, 2), true);
});

kernelTest('a loft from a square to a circle is hollowed from its round end too', async () => {
  const square = { kind: 'rect', cx: 0, cy: 0, w: 20, h: 20 };
  const solid = await run('prim', { kind: 'loft', p: { a: drawn(square), b: drawn(circle(0, 0, 6)), h: 24 }, steps: [] });
  const top = Array.from(solid.facePlanar).findIndex((flat, f) => flat && solid.normals[solid.indices[solid.faceGroups[2 * f]] * 3 + 2] > 0.99);
  const [walls] = await run('load', { breps: [await run('hollowBrep', { key: solid.key, face: top, wall: 1 })] });
  const [least, most] = await wallsOf(walls, solid, top, 1);
  assert.ok(least > 0.98 && most < 1.06, `${least} to ${most}`);
});

kernelTest('a turned solid that closes to a point on its axis is hollowed from its flat end', async () => {
  // An egg, one with a straight side below its curve, and one standing on its point, tilted.
  for (const [pts, runs, steps] of [
    [[[0, 0], [10, 0], [12, 10], [8, 20], [0, 24]], [[1, 4]], []],
    [[[0, 0], [8, 0], [6, 9], [6.5, 18], [0, 28]], [[2, 4]], []],
    [[[0, 0], [5.5, 8], [9.5, 16], [6.5, 23.5], [0, 23.5]], [[0, 2]], [{ r: { angle: 55, axis: [1, 0, 0], center: [3, 2, 1] } }]]
  ]) {
    const solid = await run('prim', { kind: 'revolve', p: { profile: { kind: 'free', pts, runs }, angle: 360 }, steps });
    const open = Array.from(solid.facePlanar).findIndex(Boolean);
    for (const wall of [0.8, 2]) {
      const [walls] = await run('load', { breps: [await run('hollowBrep', { key: solid.key, face: open, wall })] });
      const [least, most] = await wallsOf(walls, solid, open, wall);
      assert.ok(least > wall - 0.03 && most < 1.1 * wall, `${wall}: ${least} to ${most}`); // thickest at a crease, whose inside is sharp
    }
    assert.equal(await run('canHollow', { key: solid.key, face: open, wall: 11 }), false);
  }
});

// Where sides rise from the open face, the hollow can come nearer to them than the wall: a face narrower than
// it opens all the same. The floor of the hole was left in place, with the hollow right under it.
kernelTest('the floor of a narrow hole, and the ledge of a post beside a box, are opened by a thick wall', async () => {
  const flat = ({ positions: p, indices: t, faceGroups, facePlanar }, z) => [...facePlanar.keys()].find((f) => {
    const corners = [...t.subarray(faceGroups[2 * f], faceGroups[2 * f] + faceGroups[2 * f + 1])];
    return facePlanar[f] && corners.every((i) => Math.abs(p[3 * i + 2] - z) < 1e-4);
  });
  const box = await run('prim', { kind: 'box', p: { w: 30, d: 30, h: 24 }, steps: [] });
  const hole = await run('extrude', { profile: circle(0, 0, 3), plane: { o: [0, 0, 24], x: [1, 0, 0], n: [0, 0, 1] }, dist: -8, host: box.key });
  const [walls] = await run('load', { breps: [await run('hollowBrep', { key: hole.key, face: flat(hole, 16), wall: 4 })] });
  assert.equal(flat(walls, 16), undefined);
  const wide = await run('prim', { kind: 'box', p: { w: 22, d: 29.5, h: 27.5 }, steps: [] });
  const post = await run('prim', { kind: 'cylinder', p: { dia: 8.5, h: 19.5 }, steps: [{ t: [-9.5, -0.5, 0] }] });
  const both = await run('bool', { op: 'fuse', keys: [wide.key, post.key] });
  const [open] = await run('load', { breps: [await run('hollowBrep', { key: both.key, face: flat(both, 19.5), wall: 2 })] });
  close(open.volume, 7188.47);
});

// The first took 15 seconds to be found apart, and the second half a minute, one way after another.
kernelTest('a rod clear of its nut is told apart at once, and a rod is cut by a twisted box in seconds', async () => {
  const rod = await run('prim', { kind: 'coil', p: { dia: 6, wire: 1, pitch: 1, turns: 10, shape: 'triangle', solid: true, iso: true }, steps: [] });
  const post = await run('prim', { kind: 'cylinder', p: { dia: 18, h: 8 }, steps: [] });
  const nut = await run('threadHole', { key: post.key, plane: { o: [0, 0, 8], x: [1, 0, 0], n: [0, 0, 1] }, at: [0, 0], thread: 6, wire: 1, pitch: 1, clear: 0.2, iso: true, depth: 9 });
  const start = worked();
  await assert.rejects(run('bool', { op: 'intersect', keys: [nut.key, rod.key] }), { message: 'EMPTY' });
  await assert.rejects(run('bool', { op: 'fuse', keys: [nut.key, rod.key] }), { message: 'APART' });
  assert.ok(worked() - start < 5000, `${worked() - start} ms`); // 33 s before
  const long = await run('prim', { kind: 'coil', p: { dia: 8, wire: 1.5, pitch: 1.75, turns: 8.5, shape: 'triangle', solid: true }, steps: [] });
  const box = await run('prim', { kind: 'box', p: { w: 18.5, d: 13.5, h: 38, twist: 360 }, steps: [{ t: [-1.5, -8, 0] }] });
  const began = worked();
  const left = await run('bool', { op: 'cut', keys: [long.key, box.key] });
  assert.ok(worked() - began < 25000, `${worked() - began} ms`); // 4 s on a fast computer, where it took 26
  close(left.volume, 212.753, 1e-2); // as the kernel weighs it: with the rest, all of the rod
  close(left.bbox[4], 4);
  close(left.bbox[1], -2.758);
});

// Each of these gave a solid that looked as it did, with a hollow sealed in it or a hole a hair wide, and a
// turned one took ten seconds to be refused.
kernelTest('walls that reach the middle of the open face are refused, at once', async () => {
  const cylinder = await run('prim', { kind: 'cylinder', p: { dia: 13, h: 20 }, steps: [] });
  const cone = await run('prim', { kind: 'cylinder', p: { dia: 22, top: 9, h: 12 }, steps: [] });
  const prism = await run('prim', { kind: 'prism', p: { sides: 8, dia: 20, top: 20, h: 20 }, steps: [] });
  const egg = await run('prim', { kind: 'revolve', p: { profile: { kind: 'free', pts: [[0, 0], [10, 0], [12, 10], [8, 20], [0, 24]], runs: [[1, 4]] }, angle: 360 }, steps: [] });
  // The first flat face whose corners' heights come to z on average.
  const flat = ({ positions: p, indices: t, faceGroups, facePlanar }, z) => [...facePlanar.keys()].find((f) => {
    const corners = [...t.subarray(faceGroups[2 * f], faceGroups[2 * f] + faceGroups[2 * f + 1])];
    return facePlanar[f] && Math.abs(corners.reduce((sum, i) => sum + p[3 * i + 2], 0) / corners.length - z) < 0.01;
  });
  const start = worked();
  for (const [mesh, face, wall] of [[cylinder, flat(cylinder, 20), 6.63], [cone, flat(cone, 12), 5.1], [egg, flat(egg, 0), 11]]) {
    assert.equal(await run('canHollow', { key: mesh.key, face, wall }), false, `${wall}`);
    await assert.rejects(run('hollowBrep', { key: mesh.key, face, wall }), { message: 'FAILED' });
  }
  assert.ok(worked() - start < 6000, `${worked() - start} ms`);
  // Between sides that lean toward each other the opening is that much of the face, and not sealed below it.
  const [side] = await run('load', { breps: [await run('hollowBrep', { key: prism.key, face: flat(prism, 10), wall: 2.9 })] });
  assert.ok(Math.abs(side.volume - prism.volume) > 100 && side.facePlanar.length > prism.facePlanar.length);
  // Just thin enough: the opening is as wide as is left.
  for (const [mesh, wall, wide] of [[cylinder, 6.4, 0.1], [cone, 3.9, 4.5 - 3.9 * Math.hypot(1, 6.5 / 12)]]) {
    const [open] = await run('load', { breps: [await run('hollowBrep', { key: mesh.key, face: flat(mesh, mesh === cone ? 12 : 20), wall })] });
    const [{ positions: p }] = await run('fine', { keys: [open.key] });
    let least = Infinity;
    for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i + 2] - (mesh === cone ? 12 : 20)) < 1e-4) least = Math.min(least, Math.hypot(p[i], p[i + 1]));
    assert.ok(Math.abs(least - wide) < 2e-3, `${wall}: ${least}, not ${wide}`);
  }
});

kernelTest('a box with a post or a ball standing out of its sides is hollowed from its faces', async () => {
  const cylinder = (dia, h, t) => run('prim', { kind: 'cylinder', p: { dia, h }, steps: [{ t }] });
  // A post right through one side, which parts that side in two; one standing out by less than
  // the wall, but for its own narrow top and the side it stands out of; and a ball.
  for (const [size, other, wall, left = []] of [
    [[26, 20, 12.5], await cylinder(17.5, 18, [-1.5, 7, 0]), 1.2],
    [[34.5, 19, 26], await cylinder(8, 36, [-1.5, -11.5, 0]), 1.2], // its middle outside the side, so that it bulges over the opening
    [[22, 30, 21.5], await cylinder(10, 8, [-8, 3.5, 0]), 2.5, [1, 6]],
    [[30, 30, 20], await run('prim', { kind: 'sphere', p: { dia: 26 }, steps: [{ t: [10, 8, 4] }] }), 1.5]
  ]) {
    const box = await run('prim', { kind: 'box', p: { w: size[0], d: size[1], h: size[2] }, steps: [] });
    const solid = await run('bool', { op: 'fuse', keys: [box.key, other.key] });
    for (const [face, flat] of solid.facePlanar.entries()) {
      if (!flat || left.includes(face)) continue;
      const [walls] = await run('load', { breps: [await run('hollowBrep', { key: solid.key, face, wall })] });
      const [{ open = 0 }] = await run('fine', { keys: [walls.key] });
      assert.equal(open, 0);
      assert.ok(walls.volume > 0.1 * solid.volume && walls.volume < 0.75 * solid.volume, `${size} face ${face}: ${walls.volume} of ${solid.volume}`);
    }
  }
});

kernelTest('the walls of a loft are exported with two triangles on every edge', async () => {
  // Where points of the inside of an inward corner come to one place, two triangles lay back to back.
  const corner = { kind: 'poly', pts: [[-12, -12], [12, -12], [12, -3], [-1, -3], [-1, 12], [-12, 12]] };
  const solid = await run('prim', { kind: 'loft', p: { a: drawn({ kind: 'circle', cx: 0, cy: 2, r: 8, ry: 12 }), b: drawn(corner), h: 19 }, steps: [] });
  const [walls] = await run('load', { breps: [await run('hollowBrep', { key: solid.key, face: 7, wall: 2 })] });
  const [{ positions, indices }] = await run('fine', { keys: [walls.key] });
  const place = (i) => positions.subarray(3 * i, 3 * i + 3).join();
  const sides = new Map();
  for (let i = 0; i < indices.length; i++) {
    const name = [place(indices[i]), place(indices[i % 3 === 2 ? i - 2 : i + 1])].sort().join(' ');
    sides.set(name, (sides.get(name) || 0) + 1);
  }
  assert.deepEqual([...new Set(sides.values())], [2]);
});

kernelTest('a drawing tapped a hair inside a face cuts through it without leaving a skin', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [] });
  const top = box.facePlanar.findIndex((_, f) => box.normals[box.indices[box.faceGroups[2 * f]] * 3 + 2] > 0.99);
  // A point picked on the display mesh can lie microns below the face it was picked on.
  const plane = { o: [1, 1, 20 - 1e-5], x: [1, 0, 0], n: [0, 0, 1] };
  const { parts } = await run('offsetFace', { key: box.key, face: top, dist: -3, plane });
  const cut = await run('extrude', { profile: { kind: 'shape', parts, offset: true }, plane, dist: -5, host: box.key, wall: null, taper: 0, twist: 0 });
  // The box's six faces and the pocket's five: no sheet left across the opening.
  assert.equal(cut.facePlanar.length, 11);
  close(cut.volume, 8000 - 14 * 14 * 5);
  const hole = await run('hole', { key: box.key, plane, at: [0, 0], dia: 4, head: 0, depth: 30 });
  assert.equal(hole.facePlanar.length, 7);
});

kernelTest('a round that its neighbors cut to shape shades smoothly, and still meets them', async () => {
  // A doorway with one corner moved, so two of its faces are twisted, then one edge of a twisted
  // face rounded. The round is no whole patch of its surface, and the kernel's triangles for it
  // were fans whose corners' normals lay 30 to 50 degrees apart, which showed as kinks.
  const door = await run('extrude', { profile: combo('subtract', rect(0, 0, 40, 30), rect(0, -5, 18, 20)), plane: { o: [0, 0, 0], x: [1, 0, 0], n: [0, -1, 0] }, dist: 14 });
  for (const [corner, by, ends, radius] of [
    [[-20, 0, -15], [-3, -2, 3], [[20, 0, 15], [-20, 0, 15]], 4],
    [[-20, -14, 15], [2, 3, 4], [[-18, -11, 19], [-9, -14, -15]], 2],
    [[-20, -14, -15], [4, 4, -3], [[-20, -14, 15], [-9, -14, -15]], 4]
  ]) {
    const bent = await run('moveCorners', { key: door.key, corners: [corner], by, list: false });
    const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-3;
    let edge = edgeEnds(bent).findIndex(([a, b]) => (same(a, ends[0]) && same(b, ends[1])) || (same(a, ends[1]) && same(b, ends[0])));
    if (edge < 0) edge = edgeEnds(bent).findIndex(([a]) => same(a, ends[0]));
    const made = await work(() => run('fillet', { key: bent.key, edges: [edge], radius }));
    const { positions, normals, indices, faceGroups, volume } = made.mesh;
    assert.ok(made.evened > 0, `${corner}: ${made.evened} evened`);
    const n = (i) => [normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]];
    let worst = 1;
    for (let t = 0; t < indices.length; t += 3) {
      const [a, b, c] = [n(indices[t]), n(indices[t + 1]), n(indices[t + 2])];
      worst = Math.min(worst, G.dot(a, b), G.dot(b, c), G.dot(a, c));
    }
    assert.ok(worst > Math.cos(0.3), `${corner}: normals ${Math.acos(worst)} rad apart in one triangle`);
    // Closed as far as the eye can tell: the triangles hold the solid's volume, facing out.
    const p = (i) => [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]];
    let held = 0;
    for (let t = 0; t < indices.length; t += 3) held += G.dot(p(indices[t]), G.cross(p(indices[t + 1]), p(indices[t + 2]))) / 6;
    close(held, volume, 3e-3);
    assert.ok(faceGroups.length / 2 >= 10);
  }
});

kernelTest('rounding every edge it can leaves out those too short or tight for the size', async () => {
  // A block with a notch 1 mm wide and 0.5 mm deep in its back: a 2 mm round fits along the
  // block's long edges but not round the notch.
  const notched = await run('extrude', { profile: { kind: 'poly', pts: [[0, 0], [30, 0], [30, 20], [15.5, 20], [15.5, 19.5], [14.5, 19.5], [14.5, 20], [0, 20]] }, plane: FLAT, dist: 10 });
  const edges = Array.from({ length: notched.edgeGroups.length / 2 }, (_, e) => e);
  // Refused, it says the size is the trouble: a much smaller one would work.
  await assert.rejects(run('fillet', { key: notched.key, edges, radius: 2 }), /ROUND_TOO_LARGE/);
  const most = await run('fillet', { key: notched.key, edges, radius: 2, most: true });
  assert.ok(most.rounded > 0 && most.rounded < edges.length);
  assert.ok(most.volume < notched.volume);
  // Where every edge takes the size, all of them are rounded, as before.
  const box = await run('extrude', { profile: rect(0, 0, 30, 20), plane: FLAT, dist: 10 });
  const all = Array.from({ length: box.edgeGroups.length / 2 }, (_, e) => e);
  const whole = await run('fillet', { key: box.key, edges: all, radius: 2, most: true });
  assert.equal(whole.rounded, all.length);
  close(whole.volume, (await run('fillet', { key: box.key, edges: all, radius: 2 })).volume);
  // Nothing that can take it: refused.
  await assert.rejects(run('fillet', { key: box.key, edges: all, radius: 50, most: true }), /NO_ROUND/);
});

kernelTest('face to face brings two faces exactly together, so a merge leaves no slivers', async () => {
  // A faceToFace matrix as steps: the turn about the origin, then the move.
  const stepsOf = (m) => {
    const r = [[m[0], m[4], m[8]], [m[1], m[5], m[9]], [m[2], m[6], m[10]]];
    const angle = Math.acos(Math.max(-1, Math.min(1, (r[0][0] + r[1][1] + r[2][2] - 1) / 2)));
    const steps = [];
    if (angle > 1e-9) {
      const axis = [r[2][1] - r[1][2], r[0][2] - r[2][0], r[1][0] - r[0][1]];
      steps.push({ r: { angle: (angle * 180) / Math.PI, axis, center: [0, 0, 0] } });
    }
    return [...steps, { t: [m[12], m[13], m[14]] }];
  };
  const faceTo = (mesh, n) => mesh.facePlanar.findIndex((flat, f) => {
    const i = 3 * mesh.indices[mesh.faceGroups[2 * f]];
    return flat && mesh.normals[i] * n[0] + mesh.normals[i + 1] * n[1] + mesh.normals[i + 2] * n[2] > 0.999;
  });
  const block = await run('extrude', { profile: rect(0, 0, 40, 30), plane: FLAT, dist: 12 });
  // Turned 30 degrees about the bed's z first, so the faces' normals are no axes.
  const tilt = [{ r: { angle: 30, axis: [0, 0, 1], center: [0, 0, 0] } }, { r: { angle: 20, axis: [1, 0, 0], center: [0, 0, 0] } }];
  for (const pose of [[], tilt]) {
    const base = pose.length ? await run('xform', { key: block.key, steps: pose }) : block;
    const barMade = await run('extrude', { profile: rect(60, 0, 30, 16), plane: FLAT, dist: 10 });
    const up = pose.length ? [0, -Math.sin(20 * Math.PI / 180), Math.cos(20 * Math.PI / 180)] : [0, 0, 1];
    const to = await run('faceFrame', { key: base.key, face: faceTo(base, up), n: up });
    const from = await run('faceFrame', { key: barMade.key, face: faceTo(barMade, [1, 0, 0]), n: [1, 0, 0] });
    const moved = await run('xform', { key: barMade.key, steps: stepsOf(faceToFace({ from, to })) });
    const merged = await run('bool', { op: 'fuse', keys: [base.key, moved.key] });
    // The block's six faces, the bar's five that are left and no sliver: the bar stands on the top.
    assert.equal(merged.faceGroups.length / 2, 11);
    close(merged.volume, 40 * 30 * 12 + 30 * 16 * 10);
  }
  // A face's middle is its outline's: a hole off to one side does not pull it over, and its
  // longest edge gives its way across.
  const plate = await run('extrude', { profile: combo('subtract', rect(0, 0, 40, 30), circle(12, 0, 6)), plane: FLAT, dist: 12 });
  const top = await run('faceFrame', { key: plate.key, face: faceTo(plate, [0, 0, 1]), n: [0, 0, 1] });
  top.c.forEach((v, i) => assert.ok(Math.abs(v - [0, 0, 12][i]) < 1e-6, `${top.c}`));
  assert.ok(Math.abs(Math.abs(top.e[0]) - 1) < 1e-9);
  // A regular pentagon's middle is its centroid, not the middle of its box, and a post set on it
  // face to face stands there.
  const pts = [0, 1, 2, 3, 4].map((k) => [10 + 15 * Math.cos(Math.PI / 2 + (2 * Math.PI * k) / 5), 20 + 15 * Math.sin(Math.PI / 2 + (2 * Math.PI * k) / 5)]);
  const prism = await run('extrude', { profile: { kind: 'poly', pts }, plane: FLAT, dist: 8 });
  const pentagon = await run('faceFrame', { key: prism.key, face: faceTo(prism, [0, 0, 1]), n: [0, 0, 1] });
  pentagon.c.forEach((v, i) => assert.ok(Math.abs(v - [10, 20, 8][i]) < 1e-6, `${pentagon.c}`));
  const post = await run('extrude', { profile: circle(-40, 5, 4), plane: FLAT, dist: 6 });
  const foot = await run('faceFrame', { key: post.key, face: faceTo(post, [0, 0, -1]), n: [0, 0, -1] });
  const stood = await run('xform', { key: post.key, steps: stepsOf(faceToFace({ from: foot, to: pentagon })) });
  [6, 16, 8, 14, 24, 14].forEach((v, i) => assert.ok(Math.abs(stood.bbox[i] - v) < 1e-6, `${stood.bbox}`));
});

kernelTest('a flat face domes up or dishes in, from its middle or from where all its outline is seen', async () => {
  const up = (mesh) => mesh.facePlanar.findIndex((flat, f) => flat && mesh.normals[3 * mesh.indices[mesh.faceGroups[2 * f]] + 2] > 0.5);
  const dome = (mesh, height) => run('dome', { key: mesh.key, face: up(mesh), n: [0, 0, 1], height });
  // A round face gets a spherical cap: π h (3 a² + h²) / 6.
  const post = await run('extrude', { profile: circle(0, 0, 10), plane: FLAT, dist: 5 });
  const cap = (Math.PI * 3 * (3 * 100 + 9)) / 6;
  close((await dome(post, 3)).volume - post.volume, cap, 2e-2);
  close(post.volume - (await dome(post, -3)).volume, cap, 2e-2);
  // An L rises toward its corner square, and a raised dome leaves a hole through the face open.
  const ell = await run('extrude', { profile: { kind: 'poly', pts: [[0, 0], [30, 0], [30, 10], [10, 10], [10, 30], [0, 30]] }, plane: FLAT, dist: 5 });
  const raised = await dome(ell, 3);
  assert.ok(raised.volume > ell.volume + 100);
  assert.ok(Math.abs(raised.bbox[5] - 8) < 1e-3);
  const plate = await run('extrude', { profile: combo('subtract', rect(0, 0, 30, 20), circle(5, 0, 3)), plane: FLAT, dist: 5 });
  const holed = await dome(plate, 3);
  const solid = await dome(await run('extrude', { profile: rect(0, 0, 30, 20), plane: FLAT, dist: 5 }), 3);
  // Open, the hole loses the dome over it as well as its own prism (a capped one would lose the prism alone).
  assert.ok(holed.volume > plate.volume && solid.volume - holed.volume > 9 * Math.PI * 5 + 30);
  // A U has no point that sees all of its outline.
  const u = await run('extrude', { profile: { kind: 'poly', pts: [[0, 0], [30, 0], [30, 30], [20, 30], [20, 10], [10, 10], [10, 30], [0, 30]] }, plane: FLAT, dist: 5 });
  await assert.rejects(dome(u, 3), /NO_DOME/);
});

kernelTest('the ridges of a dome over corners are refused at once, and round every edge leaves them out', async () => {
  const box = await run('extrude', { profile: rect(0, 0, 30, 20), plane: FLAT, dist: 20 });
  const up = box.facePlanar.findIndex((flat, f) => flat && box.normals[3 * box.indices[box.faceGroups[2 * f]] + 2] > 0.5);
  const domed = await run('dome', { key: box.key, face: up, n: [0, 0, 1], height: 10 });
  const edges = Array.from({ length: domed.edgeGroups.length / 2 }, (_, e) => e);
  const z = (e, end) => domed.edgeLines[3 * (domed.edgeGroups[2 * e] + (end ? domed.edgeGroups[2 * e + 1] - 1 : 0)) + 2];
  // A ridge runs from a corner of the outline, 20 mm up, to the top, 30 mm up.
  const ridge = edges.find((e) => Math.abs(z(e, 0) - 20) < 1e-6 && Math.abs(z(e, 1) - 30) < 1e-6);
  const started = Date.now();
  await assert.rejects(run('fillet', { key: domed.key, edges: [ridge], radius: 2 }), /NO_ROUND/);
  assert.ok(Date.now() - started < 1000);
  assert.ok((await run('fillet', { key: domed.key, edges, radius: 1 })).volume < domed.volume);
});

kernelTest('a dome rises to a top chosen on the face, where all of the outline is seen from it', async () => {
  const up = (mesh) => mesh.facePlanar.findIndex((flat, f) => flat && mesh.normals[3 * mesh.indices[mesh.faceGroups[2 * f]] + 2] > 0.5);
  const dome = (mesh, height, top) => run('dome', { key: mesh.key, face: up(mesh), n: [0, 0, 1], height, top });
  const slab = await run('extrude', { profile: rect(0, 0, 40, 20), plane: FLAT, dist: 5 });
  const middle = await dome(slab, 4);
  const aside = await dome(slab, 4, [12, 3, 5]);
  // The top is where it was put, as high as asked, and the dome leans toward it.
  assert.ok(Math.abs(aside.bbox[5] - 9) < 1e-3);
  assert.ok(Math.abs(aside.volume - middle.volume) > 1);
  // On an L, a top out in one arm cannot see the inside of the other: it is refused.
  const ell = await run('extrude', { profile: { kind: 'poly', pts: [[0, 0], [30, 0], [30, 10], [10, 10], [10, 30], [0, 30]] }, plane: FLAT, dist: 5 });
  await assert.rejects(dome(ell, 3, [25, 5, 5]), /NO_DOME_TOP/);
  assert.ok((await dome(ell, 3, [4, 6, 5])).volume > ell.volume);
});

kernelTest('a turned cylinder\'s end is pushed in along its exact axis, not the display normal', async () => {
  // The steps and normal the app sends after two turns about Y: the normal, read from the single
  // precision display mesh, is a few 1e-7 off the axis.
  let post = await run('prim', { kind: 'cylinder', p: { dia: 10, h: 20 }, steps: [] });
  post = await run('place', { key: post.key, steps: [{ r: { angle: 90, axis: [0, 1, 0], center: [0, 0, 0] } }, { t: [-10, 0, 10] }] });
  post = await run('place', { key: post.key, steps: [{ r: { angle: 15.999999999999961, axis: [0, -1.0000000000000024, 0], center: [0, 0, 0] } }, { t: [2.7563735581699915, 0, 0.38738304061681106] }] });
  const pushed = await run('pushPull', { key: post.key, face: 1, n: [0.9612618133167258, 0, 0.2756369464695186], dist: -3 });
  close(pushed.volume, Math.PI * 25 * 17);
  assert.equal(pushed.faceGroups.length / 2, 3);
});

kernelTest('gears, racks and worms of one module mesh without touching', async () => {
  const m = 2;
  const meet = async (a, b) => {
    try {
      return (await run('bool', { op: 'intersect', keys: [a.key, b.key] })).volume;
    } catch (error) {
      if (/EMPTY|APART/.test(error.message)) return 0;
      throw error;
    }
  };
  const gear = await run('prim', { kind: 'gear', p: { teeth: 20, module: m, h: 8, bore: 5 }, steps: [] });
  assert.deepEqual(gear.bbox, [-22, -22, 0, 22, 22, 8]); // tips at m (z + 2) across
  // A gear of 12 at the pitch radii's sum, turned half a tooth so a tooth meets a gap, and
  // turned 3° on, where the teeth meet.
  const other = (turn) => run('prim', { kind: 'gear', p: { teeth: 12, module: m, h: 8, bore: 0 }, steps: [{ r: { angle: turn, axis: [0, 0, 1], center: [0, 0, 0] } }, { t: [m * 16, 0, 0] }] });
  assert.equal(await meet(gear, await other(15)), 0);
  assert.ok((await meet(gear, await other(18))) > 1);
  // A rack under the gear, its pitch line on the gear's pitch circle and a gap under the tooth that points down.
  const rack = await run('prim', { kind: 'rack', p: { teeth: 8, module: m, w: 8, h: 10 }, steps: [{ r: { angle: -90, axis: [1, 0, 0], center: [0, 0, 0] } }, { t: [0, -20 - (10 - m), 4] }] });
  close(rack.bbox[3] - rack.bbox[0], 8 * Math.PI * m);
  assert.equal(await meet(gear, rack), 0);
  // A worm beside it, turned from square by its lead angle, with its thread turned to meet a gap.
  const lead = (Math.atan(m / (20 - 2 * m)) * 180) / Math.PI;
  const worm = await run('prim', { kind: 'worm', p: { module: m, starts: 1, dia: 20, length: 30, bore: 0 },
    steps: [{ r: { angle: 40, axis: [0, 0, 1], center: [0, 0, 0] } }, { t: [0, 0, -15] }, { r: { angle: 90 + lead, axis: [1, 0, 0], center: [0, 0, 0] } }, { t: [28, 0, 4] }] });
  assert.equal(await meet(gear, worm), 0);
});

kernelTest('a gear of few teeth runs along a rack without touching', async () => {
  // Below the base circle its sides were straight in, and the rack's tips ran into them.
  for (const [teeth, module] of [[6, 2], [8, 5]]) {
    const pitch = (module * teeth) / 2;
    const rack = await run('prim', { kind: 'rack', p: { teeth: 9, module, w: 4, h: 4 * module }, steps: [{ r: { angle: -90, axis: [1, 0, 0], center: [0, 0, 0] } }, { t: [0, -pitch - 3 * module, 2] }] });
    for (const part of [0, 0.125, 0.25, 0.375, 0.5]) {
      // A gap over the rack's middle tooth, then on by part of a tooth.
      const turn = (360 / teeth) * part;
      const gear = await run('prim', { kind: 'gear', p: { teeth, module, h: 4, bore: 0 }, steps: [{ r: { angle: -90 + 180 / teeth + turn, axis: [0, 0, 1], center: [0, 0, 0] } }, { t: [(-turn * Math.PI * pitch) / 180, 0, 0] }] });
      await assert.rejects(run('bool', { op: 'intersect', keys: [gear.key, rack.key] }), /EMPTY|APART/, `${teeth} teeth, ${part} of one on`);
    }
  }
});

kernelTest('a gear whose bore reaches its teeth is refused', async () => {
  await assert.rejects(run('prim', { kind: 'gear', p: { teeth: 10, module: 2, h: 5, bore: 16 }, steps: [] }), /BAD_GEAR/);
  await assert.rejects(run('prim', { kind: 'worm', p: { module: 3, starts: 1, dia: 12, length: 10, bore: 0 }, steps: [] }), /BAD_GEAR/);
  await assert.rejects(run('prim', { kind: 'rack', p: { teeth: 5, module: 2, w: 5, h: 4 }, steps: [] }), /BAD_GEAR/);
});

kernelTest('Chinese text is made in Noto Sans HK, and a letter a font lacks is refused', async () => {
  const text = (words, font) => run('prim', { kind: 'text', p: { text: words, size: 10, h: 2, font }, steps: [] });
  // Characters whose outlines touched themselves until they were grown a little (see fonts/).
  for (const words of ['物理實驗室', '統議飯破暖援', '卸受鬱擒齒']) assert.ok((await text(words, 'Noto Sans HK')).volume > 0, words);
  // Big5 level 2 and HKSCS characters, as used in Cantonese.
  assert.ok((await text('屌冇佢乜睇噉嘅咗啲嘢喺嚟', 'Noto Sans HK')).volume > 0);
  await assert.rejects(text('物理', ''), /NO_GLYPH/);
});

kernelTest('pulling the letters of text, one at a time and again, adds no seams', async () => {
  const faces = (mesh) => mesh.faceGroups.length / 2;
  // The flat faces whose triangles all lie at height z.
  const tops = (mesh, z) => Array.from(mesh.facePlanar).flatMap((flat, f) => {
    const [start, count] = [mesh.faceGroups[2 * f], mesh.faceGroups[2 * f + 1]];
    for (let i = start; i < start + count; i++) if (Math.abs(mesh.positions[3 * mesh.indices[i] + 2] - z) > 1e-6) return [];
    return flat && count ? [f] : [];
  });
  for (const [text, font] of [['Spring', ''], ['物理', 'Noto Sans HK']]) {
    const made = await run('prim', { kind: 'text', p: { text, size: 10, h: 3, font }, steps: [] });
    let mesh = made;
    const letters = tops(made, 3).length;
    for (let i = 0; i < letters; i++) mesh = await run('pushPull', { key: mesh.key, face: tops(mesh, 3)[0], n: [0, 0, 1], dist: 4 });
    for (let i = 0; i < letters; i++) mesh = await run('pushPull', { key: mesh.key, face: tops(mesh, 7)[0], n: [0, 0, 1], dist: 3 });
    assert.equal(faces(mesh), faces(made), text);
    close(mesh.volume, (made.volume * 10) / 3, 1e-2);
  }
});


kernelTest('pulling the face of turned text adds no seams, turned when made or moved after', async () => {
  const faces = (mesh) => mesh.faceGroups.length / 2;
  // The flat face facing n with the largest area, and that area.
  const front = (mesh, n) => {
    let [best, most] = [-1, 0];
    for (let f = 0; f < faces(mesh); f++) {
      if (!mesh.facePlanar[f]) continue;
      const [start, count] = [mesh.faceGroups[2 * f], mesh.faceGroups[2 * f + 1]];
      let [area, facing] = [0, true];
      for (let i = start; i < start + count; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => Array.from(mesh.positions.subarray(3 * mesh.indices[i + k], 3 * mesh.indices[i + k] + 3)));
        const [u, v] = [b.map((x, j) => x - a[j]), c.map((x, j) => x - a[j])];
        const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const size = Math.hypot(...w);
        if (size < 1e-9) continue;
        if ((w[0] * n[0] + w[1] * n[1] + w[2] * n[2]) / size < 0.999) facing = false;
        area += size / 2;
      }
      if (facing && area > most) [best, most] = [f, area];
    }
    return { face: best, area: most };
  };
  const turn = (angle, axis) => ({ r: { angle, axis, center: [0, 0, 0] } });
  const poses = [
    { steps: [turn(90, [1, 0, 0]), { t: [0, 0, 6] }], n: [0, -1, 0] },
    { steps: [turn(30, [0, 0, 1])], n: [0, 0, 1] },
  ];
  for (const [text, font] of [['Spring', ''], ['屌', 'Noto Sans HK']]) {
    for (const { steps, n } of poses) {
      // Turned as it is made, or made flat and then moved as the app moves a solid: the move keeps
      // the faces in order, so the flat mesh still names the face.
      const made = await run('prim', { kind: 'text', p: { text, size: 10, h: 3, font }, steps });
      const flat = await run('prim', { kind: 'text', p: { text, size: 10, h: 3, font }, steps: [] });
      const moved = await run('place', { key: flat.key, steps });
      for (const [start, key] of [[made, made.key], [made, moved.key]]) {
        let [mesh, at] = [start, key];
        for (let i = 0; i < 3; i++) {
          const { face, area } = front(mesh, n);
          const before = mesh.volume;
          mesh = await run('pushPull', { key: at, face, n, dist: 4 });
          at = mesh.key;
          assert.equal(faces(mesh), faces(made), `${text} ${JSON.stringify(steps)} pull ${i + 1}`);
          close(mesh.volume - before, area * 4, 1e-2);
        }
      }
    }
  }
});

// ---------- STL import ----------

// A box of the given size with a corner at [x0, y0, z0], as triangles facing outward.
function boxMesh(w, d, h, [x0, y0, z0] = [0, 0, 0]) {
  const at = (x, y, z) => [x0 + x * w, y0 + y * d, z0 + z * h];
  const quads = [
    [at(0, 0, 0), at(0, 1, 0), at(1, 1, 0), at(1, 0, 0)], [at(0, 0, 1), at(1, 0, 1), at(1, 1, 1), at(0, 1, 1)],
    [at(0, 0, 0), at(1, 0, 0), at(1, 0, 1), at(0, 0, 1)], [at(0, 1, 0), at(0, 1, 1), at(1, 1, 1), at(1, 1, 0)],
    [at(0, 0, 0), at(0, 0, 1), at(0, 1, 1), at(0, 1, 0)], [at(1, 0, 0), at(1, 1, 0), at(1, 1, 1), at(1, 0, 1)]
  ];
  const positions = [];
  const indices = [];
  quads.forEach((corners, i) => {
    positions.push(...corners.flat());
    indices.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  return { positions: new Float32Array(positions), indices: new Uint32Array(indices) };
}
const stlOf = (...parts) => stlBinary(parts).arrayBuffer();
// The same triangles as a text STL.
function stlText({ positions: p, indices }) {
  const lines = ['solid test'];
  for (let i = 0; i < indices.length; i += 3) {
    lines.push(' facet normal 0 0 0', '  outer loop');
    for (let k = 0; k < 3; k++) lines.push(`   vertex ${[0, 1, 2].map((c) => p[indices[i + k] * 3 + c]).join(' ')}`);
    lines.push('  endloop', ' endfacet');
  }
  lines.push('endsolid test');
  return new TextEncoder().encode(lines.join('\n')).buffer;
}
const fails = (work, code) => assert.rejects(work, (error) => error.message === code);

test('an STL file says how many triangles it holds, binary or text', async () => {
  assert.equal(stlTriangles(await stlOf(boxMesh(1, 2, 3))), 12);
  assert.equal(stlTriangles(await stlOf(boxMesh(1, 2, 3), boxMesh(1, 1, 1, [5, 0, 0]))), 24);
  assert.equal(stlTriangles(stlText(boxMesh(1, 2, 3))), 12);
  assert.equal(stlTriangles(new TextEncoder().encode('ISO-10303-21; this is a STEP file').buffer), 0);
  assert.equal(stlTriangles(new ArrayBuffer(10)), 0);
  // A binary file that begins with the word a text one does is still read by its size.
  const named = new Uint8Array(await stlOf(boxMesh(1, 2, 3)));
  named.set(new TextEncoder().encode('solid box'));
  assert.equal(stlTriangles(named.buffer), 12);
});

kernelTest('an STL box becomes a solid of six faces standing on the middle of the bed', async () => {
  for (const data of [await stlOf(boxMesh(20, 30, 10, [100, 50, 7])), stlText(boxMesh(20, 30, 10, [100, 50, 7]))]) {
    const made = await run('importStl', { data });
    assert.equal(made.length, 1);
    const [solid] = made;
    close(solid.volume, 6000);
    // Flat neighbors are joined: a face for each side, not for each triangle.
    assert.equal(solid.faceGroups.length / 2, 6);
    assert.equal(solid.edgeGroups.length / 2, 12);
    assert.deepEqual(solid.bbox.map((v) => Math.round(v * 1e6) / 1e6), [-10, -15, 0, 10, 15, 10]);
    // It is a solid like any other: it is cut, merged and exported.
    const post = await run('prim', { kind: 'cylinder', p: { dia: 8, h: 30 }, steps: [] });
    close((await run('bool', { op: 'cut', keys: [solid.key, post.key] })).volume, 6000 - Math.PI * 16 * 10, 1e-2);
    close((await run('bool', { op: 'fuse', keys: [solid.key, post.key] })).volume, 6000 + Math.PI * 16 * 20, 1e-2);
    assert.equal((await run('split', { key: solid.key, o: [0, 0, 5], n: [0, 0, 1] })).length, 2);
    assert.equal((await run('fine', { keys: [solid.key] }))[0].indices.length / 3, 12);
    assert.match(new TextDecoder().decode(await run('step', { keys: [solid.key] })), /MANIFOLD_SOLID_BREP/);
  }
});

kernelTest('an STL of separate closed surfaces becomes one solid for each, kept in their places', async () => {
  const made = await run('importStl', { data: await stlOf(boxMesh(10, 10, 10), boxMesh(4, 4, 4, [20, 0, 0])) });
  assert.equal(made.length, 2);
  assert.deepEqual(made.map((solid) => Math.round(solid.volume)).sort((a, b) => a - b), [64, 1000]);
  const boxes = made.map((solid) => solid.bbox).sort((a, b) => a[0] - b[0]);
  close(boxes[1][0] - boxes[0][0], 20);
  assert.ok(boxes.every((box) => Math.abs(box[2]) < 1e-6));
});

kernelTest('a hollow STL becomes one hollow solid, whichever way round it was written', async () => {
  const parts = [boxMesh(20, 20, 20), boxMesh(4, 4, 4, [30, 0, 0]), boxMesh(10, 10, 10, [5, 5, 5])];
  const flipped = ({ positions, indices }) => ({ positions, indices: indices.map((at, i) => (i % 3 ? indices[i % 3 === 1 ? i + 1 : i - 1] : at)) });
  for (const inside of [(part, i) => (i === 2 ? flipped(part) : part), (part, i) => (i === 2 ? part : flipped(part))]) {
    const made = await run('importStl', { data: await stlOf(...parts.map(inside)) });
    assert.deepEqual(made.map((solid) => Math.round(solid.volume)), [7000, 64]);
    const [mesh] = await run('fine', { keys: [made[0].key] });
    assert.equal(openSides(mesh), 0);
    // Printed again, it is still one.
    const [again, ...more] = await run('importStl', { data: await stlOf(mesh) });
    close(again.volume, 7000);
    assert.equal(more.length, 0);
  }
});

kernelTest('every solid is exported closed, with no collapsed triangles', async () => {
  for (const kind of Object.keys(PRIM_DEFAULTS)) {
    const { key } = await run('prim', { kind, p: PRIM_DEFAULTS[kind], steps: [] });
    const [mesh] = await run('fine', { keys: [key] });
    assert.equal(openSides(mesh), 0, kind);
    assert.equal(uncollapsed(mesh), mesh, kind);
  }
});

kernelTest('a curved STL keeps a face for every triangle, and still cuts', async () => {
  const ball = await run('prim', { kind: 'sphere', p: { dia: 20 }, steps: [] });
  const [fine] = await run('fine', { keys: [ball.key] });
  const triangles = fine.indices.length / 3;
  assert.ok(triangles > 200 && triangles <= STL_LIMIT, `${triangles} triangles`);
  const [solid] = await run('importStl', { data: await stlOf(fine) });
  assert.ok(solid.faceGroups.length / 2 > triangles / 2);
  close(solid.volume, (4 / 3) * Math.PI * 1000, 2e-2);
  const half = await run('prim', { kind: 'box', p: { w: 30, d: 30, h: 10 }, steps: [] });
  close((await run('bool', { op: 'cut', keys: [solid.key, half.key] })).volume, solid.volume / 2, 1e-2);
});

kernelTest('a low-poly solid is one of flat faces, goes where it is moved and grown, and can be smooth again', async () => {
  const ball = await run('prim', { kind: 'sphere', p: { dia: 20 }, steps: [] });
  const box = await run('prim', { kind: 'box', p: { w: 40, d: 40, h: 30 }, steps: [] });
  const rounded = await run('fillet', { key: box.key, edges: [...Array(box.edgeGroups.length / 2).keys()], radius: 6 });
  const loft = await run('prim', { kind: 'loft', p: { a: drawn(rect(0, 0, 28, 28)), b: drawn(circle(0, 0, 19)), h: 45, twist: 45, smooth: true }, steps: [] });
  for (const solid of [ball, rounded, loft]) {
    const [brep] = await run('brep', { keys: [solid.key] });
    const low = (p, steps = []) => run('prim', { kind: 'lowpoly', p: { brep, ...p }, steps });
    const made = await low({ detail: 150 });
    assert.ok(made.facePlanar.every(Boolean));
    assert.equal(made.faceGroups.length / 2, 150);
    assert.ok(made.volume < solid.volume && made.volume > 0.9 * solid.volume);
    const [fine] = await run('fine', { keys: [made.key] });
    assert.equal(openSides(fine), 0);
    const grown = await low({ detail: 150, k: 2 }, [{ t: [100, 0, 0] }]);
    close(grown.volume, made.volume * 8);
    close(grown.bbox[0], made.bbox[0] * 2 + 100, 1e-2);
    close((await low({ detail: 0 })).volume, solid.volume);
    // It is a solid like any other: it can be cut.
    const tool = await run('prim', { kind: 'cylinder', p: { dia: 6, h: 200 }, steps: [{ t: [0, 0, -50] }] });
    assert.ok((await run('bool', { op: 'cut', keys: [made.key, tool.key] })).volume < made.volume);
  }
  const [flat] = await run('brep', { keys: [box.key] });
  await assert.rejects(run('prim', { kind: 'lowpoly', p: { brep: flat, detail: 150 }, steps: [] }), /NO_CURVES/);
});

kernelTest('single curved faces are made low poly, and every other face stays as it is', async () => {
  const cyl = await run('prim', { kind: 'cylinder', p: { dia: 40, h: 30 }, steps: [] });
  const post = await run('fillet', { key: cyl.key, edges: [...Array(cyl.edgeGroups.length / 2).keys()], radius: 5 });
  const bar = await run('prim', { kind: 'cylinder', p: { dia: 10, h: 100 }, steps: [{ r: { angle: 90, axis: [1, 0, 0], center: [0, 0, 0] } }, { t: [3, 50, 15] }] });
  const drilled = await run('bool', { op: 'cut', keys: [cyl.key, bar.key] });
  const slab = await run('prim', { kind: 'box', p: { w: 60, d: 60, h: 8 }, steps: [{ t: [0, 0, 11] }] });
  const apart = await run('bool', { op: 'cut', keys: [post.key, slab.key] }); // two solids in one
  for (const solid of [post, drilled, apart]) {
    const [brep] = await run('brep', { keys: [solid.key] });
    const curved = [...solid.facePlanar.keys()].filter((f) => !solid.facePlanar[f]);
    for (const face of curved) {
      const low = await run('prim', { kind: 'lowpoly', p: { brep, only: { [face]: null } }, steps: [] });
      const [fine] = await run('fine', { keys: [low.key] });
      assert.equal(openSides(fine), 0);
      // Each face says which of the smooth solid's it is from, and each of the others is there once.
      assert.equal(low.from.length, low.facePlanar.length);
      for (const f of solid.facePlanar.keys()) if (f !== face) assert.equal(low.from.filter((one) => one === f).length, 1, `face ${f}`);
      for (const f of curved) if (f !== face) assert.ok(!low.facePlanar[low.from.indexOf(f)]);
      assert.ok(low.facets[face] > 3);
      close(low.volume, solid.volume, 0.12);
    }
    // All of them together, the last with a number of its own; then grown and moved.
    const only = { ...Object.fromEntries(curved.map((face) => [face, null])), [curved[curved.length - 1]]: 60 };
    const all = await run('prim', { kind: 'lowpoly', p: { brep, only }, steps: [] });
    assert.ok(all.from.every((face) => face >= 0));
    assert.equal(all.facets[curved[curved.length - 1]], 60);
    const grown = await run('prim', { kind: 'lowpoly', p: { brep, only, k: 2 }, steps: [{ t: [100, 0, 0] }] });
    assert.deepEqual(grown.from, all.from);
    close(grown.volume, all.volume * 8);
    close((await run('prim', { kind: 'lowpoly', p: { brep, only, detail: 0 }, steps: [] })).volume, solid.volume);
  }
  // Facets too large for a thin wall: the face has more than asked for.
  const inner = await run('prim', { kind: 'cylinder', p: { dia: 38.6, h: 100 }, steps: [{ t: [0, 0, -20] }] });
  const tube = await run('bool', { op: 'cut', keys: [cyl.key, inner.key] });
  const [brep] = await run('brep', { keys: [tube.key] });
  const outside = [...tube.facePlanar.keys()].find((f) => !tube.facePlanar[f] && Math.hypot(...tube.positions.slice(3 * tube.indices[tube.faceGroups[2 * f]], 3 * tube.indices[tube.faceGroups[2 * f]] + 2)) > 19.9);
  assert.ok((await run('prim', { kind: 'lowpoly', p: { brep, only: { [outside]: 40 } }, steps: [] })).facets[outside] > 40);
  assert.ok((await run('prim', { kind: 'lowpoly', p: { brep, only: { [outside]: null } }, steps: [] })).facets[outside] > 40);
});

kernelTest('a face is made low poly beside a thread, and beside a step too narrow for straight sides', async () => {
  // A threaded cap: its round side, then the round at the top of it. The thread stays as it is.
  const cup = await run('prim', { kind: 'tapped', p: { dia: 26, h: 20, thread: 20, wire: 1.6, pitch: 1.75, clear: 0.2 }, steps: [] });
  const rim = [...Array(cup.edgeGroups.length / 2).keys()].find((e) => { const at = cup.edgeGroups[2 * e]; const p = cup.edgeLines.subarray(3 * at, 3 * at + 3); return Math.abs(p[2] - 20) < 1e-3 && Math.hypot(p[0], p[1]) > 12.9; });
  const cap = await run('fillet', { key: cup.key, edges: [rim], radius: 1 });
  // A bar with a round corner on one just like it, 0.005 mm to the side.
  const block = await run('prim', { kind: 'box', p: { w: 10, d: 10, h: 10 }, steps: [] });
  const bar = await run('fillet', { key: block.key, edges: [...Array(block.edgeGroups.length / 2).keys()].filter((e) => { const at = block.edgeGroups[2 * e]; return Math.abs(block.edgeLines[3 * at + 2] - block.edgeLines[3 * at + 5]) > 1; }), radius: 2 });
  const other = await run('place', { key: bar.key, steps: [{ t: [0.005, 0, 10] }] });
  const step = await run('bool', { op: 'fuse', keys: [bar.key, other.key] });
  for (const [solid, sides] of [[cap, 2], [step, 8]]) {
    const [brep] = await run('brep', { keys: [solid.key] });
    const kinds = engine.deserializeShape(brep).faces.map((face) => String(face.geomType));
    const round = [...kinds.keys()].filter((f) => ['CYLINDRE', 'TORUS'].includes(kinds[f]));
    assert.equal(round.length, sides);
    for (const face of round) {
      const low = await run('prim', { kind: 'lowpoly', p: { brep, only: { [face]: null } }, steps: [] });
      assert.ok(low.facets[face] > 2, `face ${face}`);
      close(low.volume, solid.volume, 0.1);
      const [fine] = await run('fine', { keys: [low.key] });
      assert.equal(fine.open, undefined);
      for (const f of kinds.keys()) if (f !== face) assert.equal(low.from.filter((one) => one === f).length, 1, `face ${f}`);
    }
  }
});

kernelTest('a face made low poly has just the facets asked for', async () => {
  const cyl = await run('prim', { kind: 'cylinder', p: { dia: 40, h: 30 }, steps: [] });
  const box = await run('prim', { kind: 'box', p: { w: 40, d: 40, h: 30 }, steps: [] });
  const round = await run('fillet', { key: box.key, edges: [0], radius: 6 });
  const twisted = await run('prim', { kind: 'prism', p: { dia: 95, h: 92, sides: 6, twist: 60 }, steps: [] });
  const bar = await run('prim', { kind: 'cylinder', p: { dia: 14, h: 100 }, steps: [{ r: { angle: 90, axis: [1, 0, 0], center: [0, 0, 0] } }, { t: [0, 50, 15] }] });
  const drilled = await run('bool', { op: 'cut', keys: [cyl.key, bar.key] });
  for (const solid of [cyl, round, twisted, drilled]) {
    const [brep] = await run('brep', { keys: [solid.key] });
    const face = [...solid.facePlanar.keys()].find((f) => !solid.facePlanar[f]);
    for (const want of [40, 41, 85, 150]) assert.equal((await run('prim', { kind: 'lowpoly', p: { brep, only: { [face]: want } }, steps: [] })).facets[face], want);
  }
});

kernelTest('the smooth faces of a shell are made low poly too, beside facets it had before and inside it', async () => {
  const topOf = (m, not) => {
    const heights = [...m.facePlanar.keys()].map((f) => (m.facePlanar[f] && !not(f) && m.normals[3 * m.indices[m.faceGroups[2 * f]] + 2] > 0.999 ? m.positions[3 * m.indices[m.faceGroups[2 * f]] + 2] : -1));
    return heights.indexOf(Math.max(...heights));
  };
  const size = (m, f) => Array.from({ length: m.faceGroups[2 * f + 1] / 3 }, (_, i) => {
    const [a, b, c] = [0, 1, 2].map((k) => Array.from(m.positions.slice(3 * m.indices[m.faceGroups[2 * f] + 3 * i + k], 3 * m.indices[m.faceGroups[2 * f] + 3 * i + k] + 3)));
    return G.len(G.cross(G.sub(b, a), G.sub(c, a))) / 2;
  }).reduce((sum, one) => sum + one, 0);
  // A thin shell all smooth, whose inner faces were refused, and one with a face low poly before.
  for (const [p, first, wall] of [[{ dia: 20, h: 10 }, null, 0.6], [{ dia: 60, h: 40 }, 0, 2]]) {
    const solid = await run('prim', { kind: 'prism', p: { ...p, sides: 6, twist: 60 }, steps: [] });
    const [brep] = await run('brep', { keys: [solid.key] });
    const low = first === null ? solid : await run('prim', { kind: 'lowpoly', p: { brep, only: { [first]: 50 } }, steps: [] });
    const part = first === null ? null : { brep, only: low.patches, k: 1, steps: [], from: low.from };
    const [walls] = await run('load', { breps: [await run('hollowBrep', { key: low.key, face: topOf(low, (f) => low.from?.[f] === first && first !== null), wall, facets: part ? 'whole' : false, part })] });
    const [shell] = await run('brep', { keys: [walls.key] });
    const curved = [...walls.facePlanar.keys()].filter((f) => !walls.facePlanar[f]);
    const most = Math.max(...curved.map((f) => size(walls, f)));
    const smooth = curved.filter((f) => size(walls, f) > 0.2 * most);
    assert.equal(smooth.length, first === null ? 12 : 10);
    let only = {};
    let made;
    for (const face of smooth) {
      made = await run('prim', { kind: 'lowpoly', p: { brep: shell, only: { ...only, [face]: 40 } }, steps: [] });
      assert.equal(made.facets[face], 40, `face ${face}`);
      for (const f of Object.keys(only)) assert.deepEqual(made.patches[f], only[f]);
      only = made.patches;
    }
    // Nothing curved is left, not even a sliver beside the facets it had.
    assert.ok(made.facePlanar.every(Boolean));
    const [fine] = await run('fine', { keys: [made.key] });
    assert.equal(openSides(fine), 0);
    close(made.volume, walls.volume, 0.05);
  }
});

kernelTest('a low-poly face stays just as it is, whatever is done to the others', async () => {
  const twisted = await run('prim', { kind: 'prism', p: { dia: 60, h: 40, sides: 6, twist: 60 }, steps: [] });
  const cyl = await run('prim', { kind: 'cylinder', p: { dia: 40, h: 30 }, steps: [] });
  const post = await run('fillet', { key: cyl.key, edges: [...Array(cyl.edgeGroups.length / 2).keys()], radius: 5 });
  for (const [solid, wants] of [[twisted, [50, 50, 120]], [post, [90, 50, 60]]]) {
    const [brep] = await run('brep', { keys: [solid.key] });
    const curved = [...solid.facePlanar.keys()].filter((f) => !solid.facePlanar[f]).slice(0, 3);
    const low = (only) => run('prim', { kind: 'lowpoly', p: { brep, only }, steps: [] });
    let has = {};
    const set = async (face, want) => {
      const made = await low({ ...has, [face]: want });
      const others = Object.keys(has).filter((f) => Number(f) !== face);
      for (const f of others) assert.deepEqual(made.patches[f], has[f], `face ${f}`);
      for (const f of others) assert.equal(made.facets[f], had[f]);
      has = made.patches;
      Object.assign(had, made.facets);
      const [fine] = await run('fine', { keys: [made.key] });
      assert.equal(openSides(fine), 0);
      return made.facets[face];
    };
    const had = {};
    for (const [i, face] of curved.entries()) assert.equal(await set(face, wants[i]), wants[i]);
    assert.equal(await set(curved[0], 30 + wants[0]), 30 + wants[0]);
    // Made smooth again, one leaves the others as they are; and what is kept makes the same solid.
    const { [curved[1]]: gone, ...rest } = has;
    assert.deepEqual((await low(rest)).patches, rest);
    const [once, again] = [await low(has), await low(has)];
    close(once.volume, again.volume);
    // A file from before facets were kept has only their number: they are read off the solid.
    const moved = await run('prim', { kind: 'lowpoly', p: { brep, only: has, k: 2 }, steps: [{ t: [30, 0, 0] }] });
    const read = await run('facets', { key: moved.key, back: [{ t: [-30, 0, 0] }], k: 2, from: moved.from, faces: curved });
    close((await low(read)).volume, once.volume, 1e-3);
  }
});

// The least from points all over the outside of a solid to the inside of its walls, away from the top.
const thinnestWall = (solid, walls, wall) => {
  const trianglesOf = (m) => Array.from({ length: m.indices.length / 3 }, (_, i) => [0, 1, 2].map((k) => Array.from(m.positions.slice(3 * m.indices[3 * i + k], 3 * m.indices[3 * i + k] + 3))))
    .filter(([a, b, c]) => G.len(G.cross(G.sub(b, a), G.sub(c, a))) > 1e-9);
  const gap = (p, t) => G.len(G.sub(p, onTriangle(p, ...t)));
  const middle = ([a, b, c]) => G.mul(G.add(G.add(a, b), c), 1 / 3);
  const top = solid.bbox[5];
  const outside = trianglesOf(solid);
  const inside = trianglesOf(walls).filter((t) => middle(t)[2] < top - 0.01 && outside.every((one) => gap(middle(t), one) > 0.15 * wall));
  const points = outside.map(middle).filter((p) => p[2] < top - 2 * wall - 1);
  return points.filter((_, i) => i % Math.ceil(points.length / 600) === 0).reduce((least, p) => Math.min(least, ...inside.map((t) => gap(p, t))), Infinity);
};

kernelTest('a solid with one face low poly is made a shell, its walls as thick as asked, and so it is once cut', async () => {
  const twisted = await run('prim', { kind: 'prism', p: { dia: 95, h: 92, sides: 6, twist: 60 }, steps: [] });
  const cyl = await run('prim', { kind: 'cylinder', p: { dia: 40, h: 30 }, steps: [] });
  const post = await run('fillet', { key: cyl.key, edges: [...Array(cyl.edgeGroups.length / 2).keys()], radius: 5 });
  for (const solid of [twisted, post]) {
    const [brep] = await run('brep', { keys: [solid.key] });
    const face = [...solid.facePlanar.keys()].find((f) => !solid.facePlanar[f]);
    const low = await run('prim', { kind: 'lowpoly', p: { brep, only: { [face]: 40 } }, steps: [{ t: [100, 0, 0] }] });
    const heights = [...low.facePlanar.keys()].map((f) => (low.facePlanar[f] && low.normals[3 * low.indices[low.faceGroups[2 * f]] + 2] > 0.99 ? low.positions[3 * low.indices[low.faceGroups[2 * f]] + 2] : -1));
    const top = heights.indexOf(Math.max(...heights));
    const facet = low.from.findIndex((f, i) => f === face && low.facePlanar[i] && low.faceGroups[2 * i + 1] <= 6);
    const part = { brep, only: low.patches, k: 1, steps: [{ t: [100, 0, 0] }], from: low.from };
    for (const open of [top, facet]) {
      const [walls] = await run('load', { breps: [await run('hollowBrep', { key: low.key, face: open, wall: 1.5, facets: 'whole', part })] });
      assert.ok(walls.volume < 0.4 * low.volume && walls.facePlanar.length > 1.8 * low.facePlanar.length);
      // One flat face inside for each facet outside, and no scraps of curved ones.
      assert.ok(walls.facePlanar.length < 2.2 * low.facePlanar.length, `${low.facePlanar.length} -> ${walls.facePlanar.length}`);
      const [fine] = await run('fine', { keys: [walls.key] });
      assert.equal(openSides(fine), 0);
      if (open === top) assert.ok(thinnestWall(low, walls, 1.5) > 1.4);
    }
    const tool = await run('prim', { kind: 'cylinder', p: { dia: 8, h: 300 }, steps: [{ t: [102, 0, -50] }] });
    const cut = await run('bool', { op: 'cut', keys: [low.key, tool.key] });
    const up = [...cut.facePlanar.keys()].map((f) => (cut.facePlanar[f] && cut.normals[3 * cut.indices[cut.faceGroups[2 * f]] + 2] > 0.99 ? cut.positions[3 * cut.indices[cut.faceGroups[2 * f]] + 2] : -1));
    const [walls] = await run('load', { breps: [await run('hollowBrep', { key: cut.key, face: up.indexOf(Math.max(...up)), wall: 1.5, facets: 'cut' })] });
    assert.ok(walls.volume < 0.4 * cut.volume);
  }
});

kernelTest('a low-poly solid is made a shell, with a flat face inside for each one outside', async () => {
  const prism = await run('prim', { kind: 'prism', p: { dia: 95, h: 92, sides: 6, twist: 60 }, steps: [] });
  const box = await run('prim', { kind: 'box', p: { w: 40, d: 40, h: 30 }, steps: [] });
  for (const [solid, h] of [[prism, 92], [await roundEdges(box, 6), 30]]) {
    const [brep] = await run('brep', { keys: [solid.key] });
    for (const detail of [60, 150]) {
      const low = await run('prim', { kind: 'lowpoly', p: { brep, detail }, steps: [] });
      for (const wall of [0.4, 2]) {
        const walls = await shelledAt(low, h, wall, 2, true);
        assert.ok(walls.volume < low.volume * 0.5);
        assert.ok(walls.facePlanar.every(Boolean));
        assert.ok(walls.facePlanar.length >= 2 * low.facePlanar.length - 2);
      }
      const top = Array.from(low.facePlanar).findIndex((_, f) => low.positions[low.indices[low.faceGroups[2 * f]] * 3 + 2] > h - 1e-3 && low.normals[low.indices[low.faceGroups[2 * f]] * 3 + 2] > 0.9999);
      assert.equal(await run('canHollow', { key: low.key, face: top, wall: solid === prism ? 45 : 25, facets: true }), false);
      // Any facet can be the open one.
      for (let face = 0; face < low.facePlanar.length; face += 9) assert.equal(await run('canHollow', { key: low.key, face, wall: 1, facets: true }), true, `face ${face}`);
    }
  }
});

const upright = (low, high) => high[2] - low[2] > 4;
const flatPlanes = (m) => {
  const planes = new Set();
  for (let f = 0; f < m.faceGroups.length / 2; f++) {
    const i = m.indices[m.faceGroups[2 * f]] * 3;
    const n = Array.from(m.normals.slice(i, i + 3));
    planes.add([...n.map((v) => v * 10), n.reduce((sum, v, k) => sum + v * m.positions[i + k], 0)].map((v) => Math.round(v * 100)).join());
  }
  return planes.size;
};

kernelTest('rounded plates are made low poly however they stand, with their flat faces whole', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 60, d: 40, h: 5 }, steps: [] });
  const plate = await roundEdges(box, 5, upright);
  const bar = await run('prim', { kind: 'box', p: { w: 30, d: 10, h: 40 }, steps: [{ t: [0, 0, -5] }] });
  const slotted = await run('bool', { op: 'cut', keys: [box.key, (await roundEdges(bar, 4.9, upright)).key] });
  for (const solid of [plate, slotted]) {
    for (const [angle, axis] of [[90, [1, 0, 0]], [30, [1, 0, 0]], [40, [1, 0.3, 0.2]]]) {
      const turned = await run('xform', { key: solid.key, steps: [{ r: { angle, axis, center: [0, 0, 0] } }] });
      const [brep] = await run('brep', { keys: [turned.key] });
      for (const detail of [60, 150, 250]) {
        const low = await run('prim', { kind: 'lowpoly', p: { brep, detail }, steps: [] });
        close(low.volume, solid.volume, 0.02);
        assert.ok(low.faceGroups.length / 2 <= flatPlanes(low) + 2, `${low.faceGroups.length / 2} faces in ${flatPlanes(low)} planes`);
      }
    }
  }
});

kernelTest('a low-poly cone keeps its point, and takes walls thicker than the facets round it', async () => {
  const cone = await run('prim', { kind: 'cone', p: { dia: 30, h: 40, top: 0 }, steps: [] });
  const [brep] = await run('brep', { keys: [cone.key] });
  const low = await run('prim', { kind: 'lowpoly', p: { brep, detail: 150 }, steps: [] });
  close(low.bbox[5], 40, 1e-4);
  for (const wall of [1, 3]) {
    const walls = await shelledAt(low, 0, wall, 2, 'whole');
    // A cone's hollow is the same cone, smaller by the wall over the sine of half its angle.
    close(1 - walls.volume / low.volume, (1 - wall / (Math.sin(Math.atan(15 / 40)) * 40)) ** 3, 0.06);
  }
});

kernelTest('low-poly solids cut or merged since are made shells too', async () => {
  const post = await run('prim', { kind: 'cylinder', p: { dia: 30, h: 20 }, steps: [] });
  const [brep] = await run('brep', { keys: [post.key] });
  const low = await run('prim', { kind: 'lowpoly', p: { brep, detail: 60 }, steps: [] });
  const bar = await run('prim', { kind: 'box', p: { w: 60, d: 6, h: 6 }, steps: [{ t: [0, 0, 7] }] });
  const merged = await run('bool', { op: 'fuse', keys: [low.key, bar.key] });
  const walls = await shelledAt(merged, 20, 1, 2, 'cut');
  assert.ok(walls.volume < merged.volume * 0.6);
});

kernelTest('the sides of a frustum, a tapered pull and a loft between polygons are flat faces, and take walls when rounded', async () => {
  const frustum = await run('prim', { kind: 'prism', p: { sides: 4, dia: 50, top: 30, h: 25 }, steps: [] });
  const pyramid = await run('prim', { kind: 'prism', p: { sides: 5, dia: 50, top: 0, h: 25 }, steps: [] });
  const pulled = await run('extrude', { profile: rect(0, 0, 40, 30), plane: { o: [0, 0, 0], x: [1, 0, 0], n: [0, 0, 1] }, dist: 20, taper: 10 });
  const loft = await run('prim', { kind: 'loft', p: { a: drawn(rect(0, 0, 40, 40)), b: drawn(rect(0, 0, 24, 24)), h: 25 }, steps: [] });
  for (const solid of [frustum, pyramid, pulled, loft]) assert.ok(solid.facePlanar.every(Boolean));
  close(loft.volume, (25 / 3) * (1600 + 576 + 960));
  for (const [solid, h] of [[frustum, 25], [pulled, 20], [loft, 25]]) {
    for (const radius of [2, 4]) {
      const rounded = await roundEdges(solid, radius, upright);
      for (const wall of [1, 3]) await shelledAt(rounded, h, wall);
    }
  }
});

kernelTest('a cup is hollowed whose foot has a round no larger than the wall', async () => {
  const cup = await run('prim', { kind: 'cone', p: { dia: 30, top: 50, h: 30 }, steps: [] });
  for (const radius of [1, 2]) {
    const rounded = await roundEdges(cup, radius, (low, high) => high[2] < 0.1);
    for (const wall of [1, 2, 3]) {
      // With a round of the wall's own size the inside is a spline, measured on its display mesh.
      const walls = await shelledAt(rounded, 30, wall, 2, false, 0.012);
      // The hollow: each side moved in by the wall, square to it.
      const slope = 10 / 30;
      const at = (z) => 15 + slope * z - wall * Math.hypot(1, slope);
      const [low, high] = [at(wall), at(30)];
      close(rounded.volume - walls.volume, (Math.PI * (30 - wall) * (low * low + low * high + high * high)) / 3, 0.02);
    }
  }
});

kernelTest('merging, cutting and intersecting run the kernel once, with the results replicad gave', async () => {
  await run('stats');
  assert.ok(engine._3DShape.prototype.onceBooleans);
  const a = engine.makeBaseBox(20, 20, 20);
  const b = engine.makeBaseBox(20, 20, 20).translate([10, 10, 10]);
  close(engine.measureVolume(a.clone().fuse(b.clone())), 2 * 8000 - 1000);
  close(engine.measureVolume(a.clone().cut(b.clone())), 8000 - 1000);
  close(engine.measureVolume(a.clone().intersect(b.clone())), 1000);
  // Same-domain faces are still joined: two boxes side by side make one box of six faces.
  assert.equal(engine.makeBaseBox(20, 20, 20).fuse(engine.makeBaseBox(20, 20, 20).translate([20, 0, 0])).faces.length, 6);
});

kernelTest('merges, cuts and what is shared of balls and rings are right, and leave the solids whole', async () => {
  // The kernel's own tidying of a result gave a tenth of the first of these, and spoiled the ring.
  const ball = (t) => run('prim', { kind: 'sphere', p: { dia: 20 }, steps: [{ t }] });
  const ring = (t) => run('prim', { kind: 'torus', p: { dia: 30, tube: 8 }, steps: [{ t }] });
  const box = (t) => run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [{ t }] });
  for (const [a, b, fused] of [[await ball([0, 0, 0]), await ring([-1, -7, 0]), 8594.6], [await ball([0, 0, 0]), await box([-4, 0, 0]), 8435.6], [await ball([0, 0, 0]), await ball([2, 2, 0]), null]]) {
    const keys = [a.key, b.key];
    const [whole, less, both] = [await run('bool', { op: 'fuse', keys }), await run('bool', { op: 'cut', keys }), await run('bool', { op: 'intersect', keys })];
    if (fused) close(whole.volume, fused);
    close(whole.volume + both.volume, a.volume + b.volume, 5e-3);
    close(less.volume + both.volume, a.volume, 5e-3);
    for (const mesh of await run('fine', { keys: [whole.key, less.key, both.key, ...keys] })) {
      assert.ok(mesh.indices.length > 0);
      assert.equal(openSides(mesh), 0);
    }
  }
  // Two balls share a lens, whose volume is known: here their middles are 8 apart.
  const lens = await run('bool', { op: 'intersect', keys: [(await ball([0, 0, 0])).key, (await ball([8, 0, 0])).key] });
  close(lens.volume, (Math.PI * (40 + 8) * (20 - 8) ** 2) / 12, 5e-3);
});

kernelTest('an ellipse pulled up has no edge along its side, and a corner of a drawing keeps its own', async () => {
  const shown = (mesh) => Array.from({ length: mesh.edgeGroups.length / 2 }, (_, e) => e).filter((e) => mesh.edgeFaces[e * 2 + 1] !== -1);
  // Those that are straight up: they run from the foot to the top.
  const upright = (mesh) => shown(mesh).filter((e) => {
    const [from, count] = [mesh.edgeGroups[e * 2], mesh.edgeGroups[e * 2 + 1]];
    return Math.abs(mesh.edgeLines[from * 3 + 2] - mesh.edgeLines[(from + count - 1) * 3 + 2]) > 5;
  }).length;
  const pull = (profile) => run('extrude', { plane: FLAT, profile, dist: 30 });
  for (const profile of [circle(0, 0, 20, 12), circle(3, 4, 12, 20), { ...circle(0, 0, 20, 12), angle: 30 }]) {
    const post = await pull(profile);
    assert.equal(upright(post), 0);
    assert.equal(shown(post).length, 2); // its two rims
    assert.equal(post.faceGroups.length / 2, 3); // and one side, as a circle's has
    // Cut along its length, it has the edges of the cut and no more.
    for (const half of (await run('split', { key: post.key, o: [profile.cx, profile.cy, 15], n: [1, 0, 0] })).flat()) assert.equal(upright(half), 2);
  }
  // Merged again, its side is two faces, which meet at no edge.
  const post = await pull(circle(0, 0, 20, 12));
  const halves = (await run('split', { key: post.key, o: [0, 0, 15], n: [1, 0, 0] })).flat();
  const merged = await run('bool', { op: 'fuse', keys: halves.map(({ key }) => key) });
  assert.equal(merged.faceGroups.length / 2, 4);
  assert.equal(upright(merged), 0);
  // Two arcs of ellipses that cross make a lens, whose two corners are real.
  const lens = await pull(combo('intersect', circle(-8, 0, 20, 12), circle(8, 0, 20, 12)));
  assert.equal(upright(lens), 2);
  assert.equal(upright(await pull(rect(0, 0, 20, 10))), 4);
});

kernelTest('an ellipse pulled up is made low poly in triangles, as a cylinder is, and not in strips', async () => {
  const post = await run('extrude', { plane: FLAT, profile: circle(0, 0, 20, 12), dist: 30 });
  const halves = (await run('split', { key: post.key, o: [0, 0, 15], n: [1, 0, 0] })).flat();
  const merged = await run('bool', { op: 'fuse', keys: halves.map(({ key }) => key) });
  // Corners part of the way up, which strips from end to end have none of.
  const between = (mesh) => mesh.positions.some((z, i) => i % 3 === 2 && z > 1 && z < 29);
  for (const solid of [post, merged]) {
    const [brep] = await run('brep', { keys: [solid.key] });
    for (const detail of [60, 150]) {
      const low = await run('prim', { kind: 'lowpoly', p: { brep, detail }, steps: [] });
      assert.equal(low.faceGroups.length / 2, detail);
      assert.ok(between(low));
    }
  }
  // Its side alone, all the way round: only its two ends stay as they are.
  const [brep] = await run('brep', { keys: [post.key] });
  const side = post.facePlanar.findIndex((flat) => !flat);
  const low = await run('prim', { kind: 'lowpoly', p: { brep, only: { [side]: 60 } }, steps: [] });
  assert.equal(low.facets[side], 60);
  assert.equal(low.faceGroups.length / 2, 62);
  assert.ok(between(low));
  // Half of it, which goes no further round than a rounded edge may, is in strips still.
  const [half] = await run('brep', { keys: [halves[0].key] });
  assert.ok(!between(await run('prim', { kind: 'lowpoly', p: { brep: half, detail: 60 }, steps: [] })));
});

kernelTest('a ring cut in two has no edge but round its cuts, wherever its seam was', async () => {
  const shown = (mesh) => Array.from({ length: mesh.edgeGroups.length / 2 }, (_, e) => e).filter((e) => mesh.edgeFaces[e * 2 + 1] !== -1).length;
  const ring = await run('prim', { kind: 'torus', p: { dia: 30, tube: 8 }, steps: [] });
  assert.equal(shown(ring), 0);
  // The seam of the ring is on one side of the cut, so both sides are looked at.
  for (const n of [[1, 0, 0], [0, 1, 0], [0.6, 0.8, 0]]) {
    const halves = await run('split', { key: ring.key, o: [0, 0, 0], n });
    // Each cut is drawn as the ring's own seams part it: around it, and no edge along the ring.
    for (const { result: half } of halves.map((one) => (one.result ? one : { result: one }))) {
      const lines = Array.from({ length: half.edgeGroups.length / 2 }, (_, e) => e).filter((e) => half.edgeFaces[e * 2 + 1] !== -1);
      assert.ok(lines.length >= 2);
      for (const e of lines) {
        for (let i = half.edgeGroups[e * 2]; i < half.edgeGroups[e * 2] + half.edgeGroups[e * 2 + 1]; i++) {
          const p = [0, 1, 2].map((k) => half.edgeLines[i * 3 + k]);
          assert.ok(Math.abs(p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) < 1e-3, `an edge at ${p} is off the cut`);
        }
      }
    }
  }
});

kernelTest('a solid is saved without the triangles it was exported with', async () => {
  const spring = await run('prim', { kind: 'torus', p: { dia: 30, tube: 8 }, steps: [] });
  const [before] = await run('brep', { keys: [spring.key] });
  await run('fine', { keys: [spring.key] });
  const moved = await run('place', { key: spring.key, steps: [{ t: [5, 0, 0] }] });
  const [after] = await run('brep', { keys: [moved.key] });
  assert.ok(after.length < before.length + 1000, `${after.length} after ${before.length}`);
  const [back] = await run('load', { breps: [after] });
  close(back.volume, spring.volume);
});

kernelTest('the box of a twisted smooth loft holds all of it', async () => {
  const cube = await run('prim', { kind: 'box', p: { w: 40, d: 40, h: 10 }, steps: [] });
  const plane = { o: [0, 0, 10], x: [1, 0, 0], n: [0, 0, 1] };
  const face = [...cube.facePlanar].findIndex((_, f) => cube.normals[cube.indices[cube.faceGroups[f * 2]] * 3 + 2] > 0.99);
  const loft = await run('loftFace', { key: cube.key, face, plane, b: { profile: circle(0, 0, 10) }, h: 20, twist: 90, smooth: true });
  for (let i = 0; i < loft.positions.length; i++) {
    assert.ok(loft.positions[i] >= loft.bbox[i % 3] - 1e-3 && loft.positions[i] <= loft.bbox[3 + i % 3] + 1e-3, `${loft.positions[i]} is outside ${loft.bbox}`);
  }
});

kernelTest('a push takes something away, however little, or fails', async () => {
  const block = await run('prim', { kind: 'box', p: { w: 180, d: 180, h: 180 }, steps: [] });
  const plane = { o: [0, 0, 180], x: [1, 0, 0], n: [0, 0, 1] };
  const push = (profile) => run('extrude', { profile, plane, dist: -0.05, host: block.key });
  assert.ok((await push(rect(0, 0, 0.3, 0.3))).key);
  await assert.rejects(push(rect(150, 0, 10, 10)), { message: 'FAILED' });
});

kernelTest('a threaded hole goes through a face, the thread of the Threaded hole of the same sizes', async () => {
  const thread = { thread: 10, wire: 1.5, pitch: 1.75, clear: 0.2 };
  // A Threaded hole 15 tall: what its thread takes out of a round block.
  // The display mesh's volume is near enough on these spline faces; the kernel's own is exact.
  const exact = async (made) => engine.measureVolume(engine.deserializeShape((await run('brep', { keys: [made.key] }))[0]));
  const nut = await run('prim', { kind: 'tapped', p: { dia: 30, h: 15, ...thread }, steps: [] });
  const taken = Math.PI * 15 * 15 * 15 - (await exact(nut));
  const block = () => run('prim', { kind: 'box', p: { w: 30, d: 30, h: 15 }, steps: [] });
  const down = await run('threadHole', { key: (await block()).key, plane: { o: [0, 0, 15], x: [1, 0, 0], n: [0, 0, 1] }, at: [0, 0], ...thread, depth: 16 });
  close(30 * 30 * 15 - (await exact(down)), taken, 1e-3);
  const across = await run('threadHole', { key: (await block()).key, plane: { o: [15, 0, 7.5], x: [0, 1, 0], n: [1, 0, 0] }, at: [0, 0], ...thread, depth: 31 });
  close(30 * 30 * 15 - (await exact(across)), taken * 2, 1e-3);
});

kernelTest('every edge of an exported threaded rod has two triangles', async () => {
  for (const p of [{ dia: 10, pitch: 1.75, turns: 10 }, { dia: 12.4, pitch: 2.3, turns: 5.5 }]) {
    const rod = await run('prim', { kind: 'coil', p: { wire: 1.5, shape: 'triangle', solid: true, ...p }, steps: [] });
    const [{ positions, indices }] = await run('fine', { keys: [rod.key] });
    const place = (i) => positions.subarray(3 * i, 3 * i + 3).join();
    const sides = new Map();
    for (let i = 0; i < indices.length; i++) {
      const name = [place(indices[i]), place(indices[i % 3 === 2 ? i - 2 : i + 1])].sort().join(' ');
      sides.set(name, (sides.get(name) || 0) + 1);
    }
    // Two lay back to back on an end, with four triangles against each of their sides.
    assert.deepEqual([...new Set(sides.values())], [2]);
  }
});

kernelTest('ISO metric threads: rods, holes and holes in a face, with the clearance where it belongs', async () => {
  const exact = async (made) => engine.measureVolume(engine.deserializeShape((await run('brep', { keys: [made.key] }))[0]));
  // A thread's cross-section, twisted as it rises, holds its area all the way up: pi / pitch
  // times the integral of the radius squared over one pitch.
  const area = (p) => {
    const { reach } = threadProfile(p);
    let sum = 0;
    for (let i = 0; i < 20000; i++) sum += reach(((i + 0.5) / 20000) * p.pitch) ** 2;
    return Math.PI * (sum / 20000);
  };
  // An M6 bolt 10 long, then one 0.2 smaller all round for a metal nut.
  const bolt = await run('prim', { kind: 'coil', p: { dia: 6, wire: 1.5, pitch: 1, turns: 10, shape: 'triangle', solid: true, iso: true }, steps: [] });
  close(await exact(bolt), area({ dia: 6, pitch: 1, iso: true }) * 10, 1e-3);
  const loose = await run('prim', { kind: 'coil', p: { dia: 6, wire: 1.5, pitch: 1, turns: 10, shape: 'triangle', solid: true, iso: true, clear: 0.2 }, steps: [] });
  close(await exact(loose), area({ dia: 6, pitch: 1, iso: true, grow: -0.2 }) * 10, 1e-3);
  // An M6 nut: its hole is the thread grown by the clearance.
  const nut = await run('prim', { kind: 'tapped', p: { dia: 14, h: 8, thread: 6, wire: 1.5, pitch: 1, clear: 0.2, iso: true }, steps: [] });
  close(Math.PI * 49 * 8 - (await exact(nut)), area({ dia: 6, pitch: 1, iso: true, grow: 0.2 }) * 8, 1e-3);
  // The same thread down through a block from a face.
  const block = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 8 }, steps: [] });
  const holed = await run('threadHole', { key: block.key, plane: { o: [0, 0, 8], x: [1, 0, 0], n: [0, 0, 1] }, at: [0, 0], thread: 6, wire: 1.5, pitch: 1, clear: 0.2, iso: true, depth: 9 });
  close(20 * 20 * 8 - (await exact(holed)), area({ dia: 6, pitch: 1, iso: true, grow: 0.2 }) * 8, 1e-3);
  // M3's fine thread is made too, and an M3 bolt shrunk until no thread is left is refused.
  await run('prim', { kind: 'coil', p: { dia: 3, wire: 1.5, pitch: 0.5, turns: 6, shape: 'triangle', solid: true, iso: true, clear: 0.1 }, steps: [] });
  await assert.rejects(run('prim', { kind: 'coil', p: { dia: 1, wire: 1.5, pitch: 0.25, turns: 4, shape: 'triangle', solid: true, iso: true, clear: 0.6 }, steps: [] }), /BAD_COIL/);
});

kernelTest('several objects merge or cut in one go, and are refused where none meet', async () => {
  const box = (x, y = 0) => run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [{ t: [x, y, 0] }] });
  const [a, b, c] = [await box(0), await box(10), await box(20)];
  close((await run('bool', { op: 'fuse', keys: [a.key, b.key, c.key] })).volume, 40 * 20 * 20);
  close((await run('bool', { op: 'cut', keys: [a.key, (await box(15)).key, (await box(-15)).key] })).volume, 10 * 20 * 20);
  const [d, e, f] = [await box(0, 100), await box(50, 100), await box(100, 100)];
  await assert.rejects(run('bool', { op: 'fuse', keys: [d.key, e.key, f.key] }), /APART/);
  // Two that meet and one apart still merge: what meets is joined.
  close((await run('bool', { op: 'fuse', keys: [d.key, (await box(10, 100)).key, f.key] })).volume, 30 * 20 * 20 + 8000);
});

kernelTest('copies are meshed once for printing, and each is where it is shown, facing out', async () => {
  // The volume a closed mesh holds: positive where its triangles face out.
  const held = ({ positions: p, indices: t }) => {
    let v = 0;
    for (let i = 0; i < t.length; i += 3) {
      const [a, b, c] = [t[i], t[i + 1], t[i + 2]].map((k) => [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]]);
      v += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    }
    return v;
  };
  const box = (p, axis) => [0, 1, 2].map((k) => { const v = p.filter((_, i) => i % 3 === k); return [Math.min(...v), Math.max(...v)]; })[axis];
  const post = await run('prim', { kind: 'cylinder', p: { dia: 10, h: 20 }, steps: [] });
  const slid = await run('place', { key: post.key, steps: [{ t: [30, 0, 0] }] });
  const laid = await run('place', { key: post.key, steps: [{ r: { angle: 90, axis: [0, 1, 0], center: [0, 0, 0] } }, { t: [0, 40, 5] }] });
  const [a, b, c] = await run('fine', { keys: [post.key, slid.key, laid.key] });
  assert.equal(b.indices.length, a.indices.length);
  for (const part of [a, b, c]) close(held(part), Math.PI * 25 * 20, 1e-2);
  close(box(b.positions, 0)[0], 25, 1e-6);
  close(box(c.positions, 0)[1], 20, 1e-6);
});

kernelTest('an STL that is open, too large or no STL is refused, each for its own reason', async () => {
  // A box with one of its sides left out.
  const open = boxMesh(10, 10, 10);
  await fails(async () => run('importStl', { data: await stlOf({ positions: open.positions, indices: open.indices.slice(6) }) }), 'OPEN_STL');
  await fails(() => run('importStl', { data: new TextEncoder().encode('ISO-10303-21; not an STL').buffer }), 'BAD_STL');
  // Too many triangles is said before any are read.
  const big = new ArrayBuffer(84 + (STL_LIMIT + 1) * 50);
  new DataView(big).setUint32(80, STL_LIMIT + 1, true);
  await fails(() => run('importStl', { data: big }), 'STL_TOO_BIG');
});

// A ball 20 mm across, centered on the origin: an icosahedron with each face split in four, five
// times over for 20,480 triangles.
function ballMesh(splits = 5) {
  const t = (1 + Math.sqrt(5)) / 2;
  let points = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let s = 0; s < splits; s++) {
    const mids = new Map();
    const mid = (a, b) => {
      const name = a < b ? `${a},${b}` : `${b},${a}`;
      if (!mids.has(name)) { mids.set(name, points.length); points.push(points[a].map((v, k) => (v + points[b][k]) / 2)); }
      return mids.get(name);
    };
    faces = faces.flatMap(([a, b, c]) => { const [ab, bc, ca] = [mid(a, b), mid(b, c), mid(c, a)]; return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]; });
  }
  points = points.map((q) => { const l = Math.hypot(...q); return q.map((v) => (v * 10) / l); });
  return { positions: new Float32Array(points.flat()), indices: new Uint32Array(faces.flat()) };
}

kernelTest('an STL of more triangles than can be made solid is simplified to fit, where that is asked for', async () => {
  const data = await stlOf(ballMesh());
  assert.ok(stlTriangles(data) > STL_LIMIT);
  await fails(() => run('importStl', { data }), 'STL_TOO_BIG');
  const [ball] = await run('importStl', { data, simplify: true });
  close(ball.volume, (4 / 3) * Math.PI * 1000, 0.01);
  assert.deepEqual(ball.bbox.map((v) => Math.round(v)), [-10, -10, 0, 10, 10, 20]);
});

// ---------- 3MF import ----------

const read3mf = async (parts, names = [], colors = []) => run('readThreeMf', { data: await (await threeMf(parts, names, colors)).arrayBuffer() });
// A mesh of several, one after another, the last `inward` of them facing inward.
function joined(parts, inward = 0) {
  const positions = [];
  const indices = [];
  parts.forEach((part, i) => {
    const from = positions.length / 3;
    const turned = i >= parts.length - inward;
    positions.push(...part.positions);
    for (let k = 0; k < part.indices.length; k += 3) indices.push(...[0, turned ? 2 : 1, turned ? 1 : 2].map((c) => from + part.indices[k + c]));
  });
  return { positions: new Float32Array(positions), indices: new Uint32Array(indices) };
}

test('the triangles a file may have are shared, the small meshes keeping theirs', () => {
  assert.deepEqual(meshShares([12, STL_LIMIT]), [12, STL_LIMIT]);
  assert.deepEqual(meshShares([12, 50000]), [12, STL_LIMIT]);
  assert.deepEqual(meshShares([50000, 50000, 50000]), [STL_LIMIT, STL_LIMIT, STL_LIMIT]);
  const many = meshShares([50000, 600, 8000, 50000, 8000, 900, 9000]);
  assert.deepEqual([many[1], many[5]], [600, 900]);
  assert.ok(many[0] === many[3] && many[0] < 8000 && many.every((share) => share <= many[0]));
  const sum = many.reduce((total, share) => total + share, 0);
  assert.ok(sum <= FILE_LIMIT && sum > FILE_LIMIT - 10, `${sum}`);
});

kernelTest('the objects of an exported 3MF come back with their names, colors, sizes and places', async () => {
  const shapes = [
    await run('prim', { kind: 'box', p: { w: 20, d: 30, h: 10 }, steps: [{ t: [40, 20, 0] }] }),
    await run('prim', { kind: 'cylinder', p: { dia: 12, h: 25 }, steps: [{ t: [-30, 0, 5] }] }),
    await run('prim', { kind: 'prism', p: { sides: 6, dia: 20, h: 8 }, steps: [{ r: { angle: 30, axis: [1, 0, 0], center: [0, 0, 0] } }, { t: [0, -40, 12] }] })
  ];
  const [names, colors] = [['Box 1', 'Pin', 'Nut 2'], ['#5B8DEF', '#E57373', '#81C784']];
  const found = await read3mf(await run('fine', { keys: shapes.map((one) => one.key) }), names, colors);
  assert.deepEqual(found.map((one) => one.name), names);
  assert.deepEqual(found.map((one) => one.color), colors);
  const made = await run('importMeshes', { meshes: found });
  assert.equal(made.length, 3);
  made.forEach((solid, i) => close(solid.volume, shapes[i].volume, 5e-3));
  // All have moved by the same amount, to stand on the middle of the bed.
  const shift = made[0].bbox.slice(0, 3).map((v, k) => v - shapes[0].bbox[k]);
  made.forEach((solid, i) => solid.bbox.forEach((v, k) => assert.ok(Math.abs(v - shift[k % 3] - shapes[i].bbox[k]) < 0.02, `${names[i]} ${k}`)));
  const ends = [0, 1, 2, 3, 4, 5].map((k) => Math[k < 3 ? 'min' : 'max'](...made.map((solid) => solid.bbox[k])));
  assert.ok(Math.abs(ends[0] + ends[3]) < 1e-5 && Math.abs(ends[1] + ends[4]) < 1e-5 && Math.abs(ends[2]) < 1e-5);
  // Flat neighbors are joined, as an STL's are.
  assert.equal(made[0].faceGroups.length / 2, 6);
});

kernelTest('a mesh of several surfaces is one object: hollow, in pieces, or merged where they overlap', async () => {
  const [hollow, apart, over, inward] = await run('importMeshes', { meshes: await read3mf([
    joined([boxMesh(20, 20, 20), boxMesh(10, 10, 10, [5, 5, 5]), boxMesh(2, 2, 2, [1, 1, 1])], 2),
    joined([boxMesh(10, 10, 10, [30, 0, 0]), boxMesh(4, 4, 4, [50, 0, 0])]),
    joined([boxMesh(10, 10, 10, [60, 0, 0]), boxMesh(10, 10, 10, [65, 5, 5])]),
    joined([boxMesh(10, 10, 10, [80, 0, 0])], 1) // all of it faces inward
  ]) });
  close(hollow.volume, 8000 - 1000 - 8);
  close(apart.volume, 1064);
  close(over.volume, 2000 - 125);
  close(inward.volume, 1000);
  // Each is worked with like any other solid, its hollow with it.
  const post = await run('prim', { kind: 'cylinder', p: { dia: 4, h: 40 }, steps: [{ t: [(hollow.bbox[0] + hollow.bbox[3]) / 2, (hollow.bbox[1] + hollow.bbox[4]) / 2, 0] }] });
  close((await run('bool', { op: 'cut', keys: [hollow.key, post.key] })).volume, 6992 - Math.PI * 4 * 10);
  const [mesh] = await run('fine', { keys: [hollow.key] });
  assert.equal(openSides(mesh), 0);
  const [again] = await run('importMeshes', { meshes: await read3mf([mesh]) });
  close(again.volume, hollow.volume);
  const letters = await run('prim', { kind: 'text', p: { text: 'Big', size: 20, h: 3 }, steps: [] });
  const back = await run('importMeshes', { meshes: await read3mf(await run('fine', { keys: [letters.key] })) });
  assert.equal(back.length, 1);
  close(back[0].volume, letters.volume, 5e-3);
});

kernelTest('meshes of too many triangles are simplified to fit, and an open one is named', async () => {
  const [box, ball, open] = await read3mf([boxMesh(10, 10, 10, [20, 0, -10]), ballMesh(), { ...boxMesh(1, 2, 3), indices: boxMesh(1, 2, 3).indices.slice(6) }]);
  await fails(() => run('importMeshes', { meshes: [box, ball] }), 'STL_TOO_BIG');
  const [first, round] = await run('importMeshes', { meshes: [box, ball], simplify: true });
  close(first.volume, 1000);
  close(round.volume, (4 / 3) * Math.PI * 1000, 0.01);
  close(first.bbox[0] - round.bbox[0], 30, 1e-2);
  await fails(() => run('importMeshes', { meshes: [box, open] }), 'OPEN_MESH 1');
  await fails(() => run('readThreeMf', { data: new TextEncoder().encode('not a zip').buffer }), 'BAD_3MF');
});

kernelTest('faces and edges are listed as replicad lists them, in the same order', async () => {
  await run('stats', {});
  const { makeBaseBox, makeCylinder, iterTopo } = engine;
  const shape = makeBaseBox(20, 20, 10).fuse(makeCylinder(4, 20, [3, 2, 0], [0, 0, 1])).fillet(1);
  const oc = engine.getOC();
  const hash = (item) => oc.ReplicadShapeHasher.HashCode(item, 2147483647);
  for (const [kind, list] of [['face', shape.faces], ['edge', shape.edges]]) {
    const theirs = Array.from(iterTopo(shape.wrapped, kind), hash);
    assert.ok(theirs.length > 10);
    assert.deepEqual(list.map((one) => hash(one.wrapped)), theirs, kind);
  }
});

// ---------- Sweep ----------

const sweep = (p) => run('prim', { kind: 'sweep', p, steps: [] });
const polyPath = (pts) => ({ profile: { kind: 'poly', pts } });

kernelTest('a section swept along a path makes its area times the path\'s length, corners mitered', async () => {
  const frame = polyPath([[0, 0], [40, 0], [40, 30], [0, 30]]);
  // Round the whole rectangle, and along three of its sides.
  close((await sweep({ path: frame, section: 'round', size: 6 })).volume, 140 * Math.PI * 9, 2e-3);
  close((await sweep({ path: frame, section: 'square', size: 6 })).volume, 140 * 36);
  const hook = await sweep({ path: frame, section: 'square', size: 6, open: true });
  close(hook.volume, 110 * 36);
  // The section is centered on the path, and both ends are cut square where the path starts and
  // ends, at x = 0: the side from [0, 30] back to the start is left out.
  assert.deepEqual(hook.bbox.map((v) => Math.round(v * 1e3) / 1e3), [0, -3, -3, 43, 33, 3]);
  // Drawn clockwise, it is the same solid.
  close((await sweep({ path: polyPath([[0, 30], [40, 30], [40, 0], [0, 0]]), section: 'square', size: 6 })).volume, 140 * 36);
  // Round a circle: a torus.
  const ring = await sweep({ path: { profile: circle(0, 0, 20) }, section: 'round', size: 6 });
  close(ring.volume, 2 * Math.PI * 20 * Math.PI * 9, 2e-3);
  assert.deepEqual(ring.bbox.map((v) => Math.round(v * 100) / 100), [-23, -23, -3, 23, 23, 3]);
});

// The Line tool's drawing: points with straight sides, arcs (bulges) and curves (runs) between
// them, with two ends or closed.
const linePath = (pts, more = {}) => ({ profile: { kind: 'line', pts, ...more } });

kernelTest('a section swept along a line follows its sides, arcs and curves, to its two ends or round', async () => {
  const corners = [[0, 0], [40, 0], [40, 30], [0, 30]];
  // Three sides of a rectangle: the ends are cut square where the line starts and ends.
  const hook = await sweep({ path: linePath(corners), section: 'square', size: 6 });
  close(hook.volume, 110 * 36);
  assert.deepEqual(hook.bbox.map((v) => Math.round(v * 1e3) / 1e3), [0, -3, -3, 43, 33, 3]);
  // Closed, it runs back to its first point.
  close((await sweep({ path: linePath(corners, { closed: true }), section: 'square', size: 6 })).volume, 140 * 36);
  // Two points: a rod.
  const rod = await sweep({ path: linePath([[0, 0], [50, 0]]), section: 'round', size: 6 });
  close(rod.volume, 50 * Math.PI * 9, 2e-3);
  assert.deepEqual(rod.bbox.map((v) => Math.round(v * 100) / 100), [0, -3, -3, 50, 3, 3]);
  // A side that bows by half its length is half a circle.
  const arch = await sweep({ path: linePath([[0, 0], [40, 0]], { bulges: [20, 0] }), section: 'round', size: 6 });
  close(arch.volume, Math.PI * 20 * Math.PI * 9, 3e-3);
  // A straight side, then a curve through points on a quarter circle of radius 30. (A square
  // section, whose swept volume the kernel gives closely along a fitted curve; a round one's
  // comes out a little under.)
  const bend = Array.from({ length: 13 }, (_, k) => [30 * Math.sin((k * Math.PI) / 24), 30 - 30 * Math.cos((k * Math.PI) / 24)]);
  const pipe = await sweep({ path: linePath([[-20, 0], ...bend], { runs: [[1, 13]] }), section: 'square', size: 4 });
  close(pipe.volume, (20 + (Math.PI * 30) / 2) * 16, 2e-3);
  // A closed line with a curved stretch: the quarter circle, and straight back to its start. Its
  // two corners are sharp, so they are rounded, which takes a little off them.
  const loop = await sweep({ path: linePath([[0, 0], ...bend.slice(1)], { runs: [[0, 12]], closed: true }), section: 'square', size: 2 });
  close(loop.volume, ((Math.PI * 30) / 2 + Math.hypot(30, 30)) * 4, 3e-2);
});

kernelTest('a line sweeps where an arc or a curve ends in a corner, and all the way round a loop', async () => {
  const lengthOf = async (path, section) => (await sweep({ path, section, size: 6 })).volume / (section === 'round' ? Math.PI * 9 : 36);
  const within = (value, low, high) => assert.ok(value > low && value < high, `${value} is not between ${low} and ${high}`);
  // An arc that bows 10 over 40, then a straight side of 50 off at a corner. A square section is
  // mitered; a round one cannot be where an arc ends, so its corner is rounded.
  const arcLength = 2 * 25 * Math.asin(20 / 25);
  const cornered = linePath([[0, 0], [40, 0], [80, 30]], { bulges: [10, 0, 0] });
  within(await lengthOf(cornered, 'square'), arcLength + 50 - 1, arcLength + 50 + 1);
  within(await lengthOf(cornered, 'round'), arcLength + 50 - 1, arcLength + 50 + 1);
  // Closed, with one side an arc that meets its neighbors at corners: the path begins in the
  // middle of a straight side, and a round section is made a side at a time.
  const frame = linePath([[0, 0], [40, 0], [40, 30], [0, 30]], { bulges: [8, 0, 0, 0], closed: true });
  const round = 2 * 29 * Math.asin(20 / 29) + 100; // the arc's radius is 29
  within(await lengthOf(frame, 'square'), round - 1, round + 1);
  within(await lengthOf(frame, 'round'), round - 1.5, round + 1.5);
  // Every side an arc.
  await lengthOf(linePath([[0, 0], [40, 0], [40, 30], [0, 30]], { bulges: [5, 5, 5, 5], closed: true }), 'round');
  // One curve all the way round, as a loop drawn in one stroke is: a ring near enough.
  const loop = Array.from({ length: 16 }, (_, k) => [20 * Math.cos((k * Math.PI) / 8), 20 * Math.sin((k * Math.PI) / 8)]);
  const ring = await sweep({ path: linePath(loop, { runs: [[0, 16]], closed: true }), section: 'square', size: 4 });
  close(ring.volume, 2 * Math.PI * 20 * 16, 1e-2);
  assert.deepEqual(ring.bbox.map((v) => Math.round(v * 10) / 10), [-22, -22, -2, 22, 22, 2]);
});

kernelTest('a sweep is a whole solid or none: sharp corners are rounded, and what holds next to nothing is refused', async () => {
  const lengthOf = (pts) => pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  // A corner of 10 degrees: mitered, a round bar would run on to a point 34 mm past it. Rounded,
  // it ends half its own width past the corner.
  const vee = [[40, 0], [0, 0], [40 * Math.cos(Math.PI / 18), 40 * Math.sin(Math.PI / 18)]];
  const bar = await sweep({ path: linePath(vee), section: 'round', size: 6 });
  assert.ok(bar.bbox[0] > -3.2, `it reaches ${bar.bbox[0]}`);
  assert.ok(bar.volume > 0.7 * 80 * Math.PI * 9 && bar.volume < 80 * Math.PI * 9 * 1.05);
  // A closed line with arcs on which the kernel's own corners, mitered and rounded, both fail,
  // and its fuse once left a valid solid that held a hundredth of this: tubes and balls make it.
  const loop = linePath([[34, -53], [8, -12], [-50, 56], [-6, 4]], { bulges: [0, -1, -22, -7], closed: true });
  const thin = await sweep({ path: loop, section: 'round', size: 2 });
  close(thin.volume, 927.3, 0.05);
  // A tube along it is the same, less its bore.
  const tube = await sweep({ path: loop, section: { profile: circle(0, 0, 3), wall: { t: 1, out: false } } });
  // (It is thicker, so more of it overlaps itself in the line's sharp corner.)
  assert.ok(tube.volume > 0.8 * 927.3 * 5 && tube.volume < 927.3 * 5, `${tube.volume}`);
  // A square section along a line that doubles back on itself cannot be made: it says so.
  await assert.rejects(() => sweep({ path: linePath([[0, 0], [40, 0], [20, 0]]), section: 'square', size: 6 }), (error) => error.message === 'SHARP_SWEEP');
  assert.ok(lengthOf(vee) === 80);
});

kernelTest('a tube and drawn sections sweep along a line with corners and an arc', async () => {
  const { presetSection } = await import('../js/sweep-path.js');
  const path = linePath([[0, 0], [60, 0], [60, 40], [0, 40]], { bulges: [0, 0, 12, 0] });
  const length = 100 + 2 * 43.5 * Math.asin(30 / 43.5); // the arc bows 12 over 60: its radius is 43.5
  // A tube, and the shapes of the common sections there once were, as drawings.
  const sections = {
    tube: presetSection({ name: 'tube', size: 8, wall: 1.5 }),
    half: { profile: { kind: 'poly', pts: [[-4, 0], [4, 0]], bulges: [0, 4] } },
    flat: { profile: rect(0, 0, 8, 3) },
    angle: { profile: { kind: 'poly', pts: [[0, 0], [8, 0], [8, 1.5], [1.5, 1.5], [1.5, 8], [0, 8]] } },
    channel: { profile: { kind: 'poly', pts: [[0, 0], [8, 0], [8, 3], [6.5, 3], [6.5, 1.5], [1.5, 1.5], [1.5, 3], [0, 3]] } },
    // Drawings combined into one, as the board for a section leaves them: a bar with a slot in it.
    slotted: { profile: { kind: 'combo', op: 'subtract', parts: [{ profile: rect(0, 0, 8, 4) }, { profile: rect(0, 0, 4, 1) }] } }
  };
  const areas = { tube: Math.PI * (16 - 6.25), half: Math.PI * 8, flat: 24, angle: 2 * 8 * 1.5 - 2.25, channel: 8 * 3 - 5 * 1.5, slotted: 28 };
  // An angle's middle of area is 1.457 inside the path, which runs through the middle of the box
  // round it, and the path turns through 4.664 radians: what it sweeps is that much shorter.
  const inset = { angle: 1.457 * (Math.PI + 2 * Math.asin(30 / 43.5)) };
  const made = {};
  for (const [name, area] of Object.entries(areas)) {
    made[name] = await sweep({ path, section: sections[name] }).catch((error) => { throw new Error(`${name}: ${error.message}`); });
    close(made[name].volume, area * (length - (inset[name] || 0)), 0.02);
  }
  // A half round lies flat side down, and an angle stands on its foot: both are as tall as they say.
  close(made.half.bbox[5] - made.half.bbox[2], 4, 1e-3);
  close(made.angle.bbox[5] - made.angle.bbox[2], 8, 1e-3);
  // A round hole goes round square corners too: a bar with a bore.
  const bored = { kind: 'combo', op: 'subtract', parts: [{ profile: rect(0, 0, 8, 4) }, { profile: { kind: 'circle', cx: 0, cy: 0, r: 1 } }] };
  const frame = await sweep({ path: linePath([[0, 0], [60, 0], [60, 40], [0, 40]]), section: { profile: bored } }).catch((error) => { throw new Error(`bored: ${error.message}`); });
  close(frame.volume, (32 - Math.PI) * 160, 0.02);
  // Two drawings that do not touch are no one section.
  const apart = { kind: 'combo', op: 'merge', parts: [{ profile: rect(-6, 0, 4, 4) }, { profile: rect(6, 0, 4, 4) }] };
  await assert.rejects(() => sweep({ path, section: { profile: apart } }), (error) => error.message === 'NO_SWEEP' || assert.fail(`apart: ${error.message}`));
});

kernelTest('a freehand section along a freehand line has a smooth side, drawn as an even grid', async () => {
  // An S-bend 80 long drawn in one stroke, a point every 2 mm or so, as a hand leaves it.
  const pts = Array.from({ length: 41 }, (_, i) => [i * 2, 9 * Math.sin((2 * Math.PI * i) / 40)]);
  const path = { profile: { kind: 'line', pts, runs: [[0, 40]] } };
  // A heart 8 wide, with its notch and its point: 48 points round.
  const heart = Array.from({ length: 48 }, (_, i) => {
    const t = (-i / 48) * 2 * Math.PI;
    return [16 * Math.sin(t) ** 3 / 4, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 4];
  });
  const area = Math.abs(heart.reduce((sum, a, i) => { const b = heart[(i + 1) % 48]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  const length = pts.slice(1).reduce((sum, q, i) => sum + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
  const pointed = await sweep({ path, section: { profile: { kind: 'free', pts: heart } } });
  close(pointed.volume, area * length, 0.03);
  // The side is one freeform face. The kernel's own triangles for it were of every size, which
  // showed as dents in the shading, and came to six times as many at the notch and the point.
  const triangles = pointed.indices.length / 3;
  assert.ok(triangles > 2000 && triangles < 40000, `${triangles} triangles`);
  // An egg, with no tight turn in it: every normal is the surface's own, of length 1, and no
  // triangle's corners disagree by much.
  const egg = Array.from({ length: 40 }, (_, i) => {
    const t = (i / 40) * 2 * Math.PI;
    const radius = 4 + 0.7 * Math.cos(t) + 0.4 * Math.cos(2 * t);
    return [radius * Math.cos(t), radius * Math.sin(t)];
  });
  const made = await sweep({ path, section: { profile: { kind: 'free', pts: egg } } });
  assert.ok(made.indices.length / 3 < 20000, `${made.indices.length / 3} triangles`);
  const n = (i) => [made.normals[i * 3], made.normals[i * 3 + 1], made.normals[i * 3 + 2]];
  let worst = 1;
  for (let t = 0; t < made.indices.length; t += 3) {
    const [a, b, c] = [n(made.indices[t]), n(made.indices[t + 1]), n(made.indices[t + 2])];
    close(Math.hypot(...a), 1, 1e-3);
    worst = Math.min(worst, a[0] * b[0] + a[1] * b[1] + a[2] * b[2], a[0] * c[0] + a[1] * c[1] + a[2] * c[2]);
  }
  assert.ok(worst > Math.cos(0.3), `normals ${Math.acos(worst)} rad apart in one triangle`);
});

kernelTest('a freehand section swept along one straight line has its side drawn as an even grid', async () => {
  // Along a straight line the side is the section pulled straight, an extrusion surface, whose
  // kernel triangles showed as kinks in the shading. A bean with a notch, 60 points round.
  const bean = Array.from({ length: 60 }, (_, i) => {
    const t = (i / 60) * 2 * Math.PI;
    const radius = 15 + 3 * Math.cos(t) - 6 * Math.exp(-3 * (t - Math.PI) ** 2);
    return [radius * Math.cos(t), radius * Math.sin(t)];
  });
  const made = await work(() => sweep({ path: linePath([[0, 0], [80, 0]]), section: { profile: { kind: 'free', pts: bean } } }));
  assert.ok(made.drawn === 1 && made.meshed === 2, `${made.drawn} drawn, ${made.meshed} triangulated`);
  const { normals, indices } = made.mesh;
  const n = (i) => [normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]];
  let worst = 1;
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [n(indices[t]), n(indices[t + 1]), n(indices[t + 2])];
    worst = Math.min(worst, a[0] * b[0] + a[1] * b[1] + a[2] * b[2], a[0] * c[0] + a[1] * c[1] + a[2] * c[2]);
  }
  assert.ok(worst > Math.cos(0.3), `normals ${Math.acos(worst)} rad apart in one triangle`);
});

kernelTest('a drawn section is set on the path by its middle, upright, its own x to the outside', async () => {
  const frame = polyPath([[0, 0], [40, 0], [40, 30], [0, 30]]);
  // A rectangle 2 wide and 10 tall, drawn anywhere: the frame stands 10 high and is 2 thick.
  const wall = await sweep({ path: frame, section: { profile: rect(100, 50, 2, 10) } });
  close(wall.volume, 140 * 20);
  assert.deepEqual(wall.bbox.map((v) => Math.round(v * 1e3) / 1e3), [-1, -1, -5, 41, 31, 5]);
  // A right triangle whose upright side is at its own left: that side faces the inside of the path,
  // whichever way round the path was drawn.
  const wedge = { profile: { kind: 'poly', pts: [[0, 0], [6, 0], [0, 6]] } };
  for (const pts of [[[0, 0], [40, 0], [40, 30], [0, 30]], [[0, 30], [40, 30], [40, 0], [0, 0]]]) {
    const molding = await sweep({ path: polyPath(pts), section: wedge });
    // The path runs through the middle of the triangle's box, so the upright side is 3 inside it.
    assert.deepEqual(molding.bbox.map((v) => Math.round(v * 1e3) / 1e3), [-3, -3, -3, 43, 33, 3]);
    // Its area is 18 and its centroid 1 inside the path, so the ring it sweeps is that much shorter.
    close(molding.volume, 18 * (140 - 8), 1e-3);
  }
  // A circle with a wall is a pipe.
  const pipe = await sweep({ path: { profile: circle(0, 0, 20) }, section: { profile: circle(0, 0, 4), wall: { t: 1, out: false } } });
  close(pipe.volume, 2 * Math.PI * 20 * Math.PI * (16 - 9), 3e-3);
});

// The edges of a shape, as the display mesh lists them: each one's two ends.
const edgeEnds = (mesh) => Array.from({ length: mesh.edgeGroups.length / 2 }, (_, i) => {
  const at = (k) => Array.from(mesh.edgeLines.slice(k * 3, k * 3 + 3));
  return [at(mesh.edgeGroups[2 * i]), at(mesh.edgeGroups[2 * i] + mesh.edgeGroups[2 * i + 1] - 1)];
});

kernelTest('a section is swept along any edges of an object, joined or apart, as a solid of its own', async () => {
  const sweepEdges = (key, edges, section, size) => run('sweepAll', { key, edges, section, size });
  const box = await run('prim', { kind: 'box', p: { w: 40, d: 30, h: 20 }, steps: [] });
  const ends = edgeEnds(box);
  const top = ends.map((pair, i) => (pair.every((p) => Math.abs(p[2] - 20) < 1e-6) ? i : -1)).filter((i) => i >= 0);
  assert.equal(top.length, 4);
  // Round the top: mitered corners, the section's middle on the edges.
  const rim = await sweepEdges(box.key, top, 'square', 4);
  close(rim.volume, 140 * 16);
  assert.deepEqual(rim.bbox.map((v) => Math.round(v * 1e3) / 1e3), [-22, -17, 18, 22, 17, 22]);
  close((await sweepEdges(box.key, top, 'round', 4)).volume, 140 * Math.PI * 4, 2e-3);
  // Along a top edge and down a side from its end: an L.
  const [a, b] = ends[top[0]];
  const down = ends.findIndex((pair) => Math.abs(pair[0][2] - pair[1][2]) > 1 && pair.some((p) => [a, b].some((q) => p[0] === q[0] && p[1] === q[1])));
  close((await sweepEdges(box.key, [top[0], down], 'square', 4)).volume, (Math.hypot(b[0] - a[0], b[1] - a[1]) + 20) * 16);
  // Edges that lie apart are a bar each, and those that branch meet in one solid.
  const bottom = ends.findIndex((pair) => pair.every((p) => Math.abs(p[2]) < 1e-6) && pair.every((p) => ![a, b].some((q) => p[0] === q[0] && p[1] === q[1])));
  const lengthOf = (i) => Math.hypot(...ends[i][0].map((v, k) => v - ends[i][1][k]));
  const apart = await sweepEdges(box.key, [top[0], bottom], 'square', 4);
  close(apart.volume, (lengthOf(top[0]) + lengthOf(bottom)) * 16);
  assert.deepEqual([apart.swept, apart.edges], [2, 2]);
  const branched = await sweepEdges(box.key, [...top, down], 'square', 4);
  close(branched.volume, 140 * 16 + 18 * 16); // the upright, less what is inside the rim
  // Every path along the edges, out of any plane, and all edges but one, each corner mitered.
  for (const section of ['square', 'round']) {
    const area = section === 'square' ? 4 : Math.PI;
    for (let i = 0; i < 12; i++) {
      const path = [i];
      for (const used = new Set(ends[i].map(String)); path.length < 6;) {
        const last = ends[path[path.length - 1]];
        const next = ends.findIndex((pair, k) => !path.includes(k) && pair.some((p) => last.some((q) => String(p) === String(q))) && pair.some((p) => !used.has(String(p))));
        if (next < 0) break;
        for (const p of ends[next]) used.add(String(p));
        path.push(next);
        const swept = await sweepEdges(box.key, path, section, 2);
        assert.equal(swept.swept, path.length);
        const whole = path.reduce((sum, k) => sum + lengthOf(k), 0) * area;
        assert.ok(swept.volume > whole * 0.96 && swept.volume < whole * 1.001, `${section} ${path}: ${swept.volume} of ${whole}`);
      }
      const most = await sweepEdges(box.key, ends.map((_, k) => k).filter((k) => k !== i), section, 2);
      assert.equal(most.swept, 11);
    }
  }
  // Round a cylinder's rim: a ring, and with a tube section, a pipe.
  const post = await run('prim', { kind: 'cylinder', p: { dia: 30, h: 20 }, steps: [] });
  const rimOf = edgeEnds(post).findIndex((pair) => pair.every((p) => Math.abs(p[2] - 20) < 1e-6));
  const ring = await sweepEdges(post.key, [rimOf], 'round', 4);
  close(ring.volume, 2 * Math.PI * 15 * Math.PI * 4, 2e-3);
  const pipe = await sweepEdges(post.key, [rimOf], { profile: circle(0, 0, 3), wall: { t: 1, out: false } });
  close(pipe.volume, 2 * Math.PI * 15 * Math.PI * 5, 2e-3);
  // Both rims of a tube 2 mm thick, with a section as wide: it touches itself all round.
  const bore = await run('prim', { kind: 'cylinder', p: { dia: 26, h: 40 }, steps: [{ t: [0, 0, -10] }] });
  const tube = await run('bool', { op: 'cut', keys: [post.key, bore.key] });
  const rims = edgeEnds(tube).map((pair, i) => (pair.every((p) => Math.abs(p[2] - 20) < 1e-6) ? i : -1)).filter((i) => i >= 0);
  assert.equal(rims.length, 2);
  close((await sweepEdges(tube.key, rims, 'round', 2)).volume, 2 * Math.PI * 28 * Math.PI, 2e-3);
  // A section drawn wide at the bottom is that way up on every rim, as on the board for it.
  const wedge = { profile: { kind: 'poly', pts: [[-1, -1], [1, -1], [-1, 1]] } };
  for (const i of edgeEnds(tube).map((pair, k) => (Math.abs(pair[0][2] - pair[1][2]) < 1e-6 ? k : -1)).filter((k) => k >= 0)) {
    const { o, x, n } = await run('edgeStart', { key: tube.key, edges: [i] });
    close(G.cross(n, x)[2], 1);
    const { positions } = await sweepEdges(tube.key, [i], wedge);
    const reach = (z) => Math.max(...Array.from({ length: positions.length / 3 }, (_, k) => (Math.abs(positions[k * 3 + 2] - z) < 1e-3 ? Math.hypot(positions[k * 3], positions[k * 3 + 1]) : 0)));
    close(reach(o[2] - 1), Math.hypot(o[0], o[1]) + 1);
    close(reach(o[2] + 1), Math.hypot(o[0], o[1]) - 1);
  }
  // The point a ball's side closes up at is no path.
  const ball = await run('prim', { kind: 'sphere', p: { dia: 30 }, steps: [] });
  const pole = edgeEnds(ball).findIndex(([p, q]) => p.every((v, i) => Math.abs(v - q[i]) < 1e-9));
  await assert.rejects(sweepEdges(ball.key, [pole], 'round', 3), /NO_EDGE_PATH/);
});

kernelTest("a section along every edge of an object is a frame, and the board for one stands at the sweep's start", async () => {
  const all = (key, section, size) => run('sweepAll', { key, section, size });
  // A cube's twelve edges with a square section: its frame, the corners filled.
  const cube = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [] });
  const frame = await all(cube.key, 'square', 4);
  assert.equal(frame.swept, 12);
  assert.equal(frame.edges, 12);
  close(frame.volume, 24 ** 3 - 3 * 24 * 16 ** 2 + 2 * 16 ** 3);
  assert.deepEqual(frame.bbox.map((v) => Math.round(v * 1e3) / 1e3), [-12, -12, -2, 12, 12, 22]);
  // A cylinder: its two rims, each one ring; its seam is no edge to sweep along.
  const post = await run('prim', { kind: 'cylinder', p: { dia: 30, h: 20 }, steps: [] });
  const rings = await all(post.key, 'round', 4);
  assert.equal(rings.swept, 2);
  close(rings.volume, 2 * 2 * Math.PI * 15 * Math.PI * 4, 2e-3);
  // A ball has no edge a section can follow.
  const ball = await run('prim', { kind: 'sphere', p: { dia: 30 }, steps: [] });
  await assert.rejects(all(ball.key, 'round', 4), /NO_SWEEP_EDGES/);
  // The board on the cylinder's rim: on the rim, its x pointing out of the circle, its up up.
  const ends = edgeEnds(post);
  const top = ends.findIndex((pair) => pair.every((p) => Math.abs(p[2] - 20) < 1e-6));
  const { o, x, n } = await run('edgeStart', { key: post.key, edges: [top] });
  close(Math.hypot(o[0], o[1]), 15);
  close(o[2], 20);
  close((x[0] * o[0] + x[1] * o[1]) / 15, 1);
  assert.ok(Math.abs(x[2]) < 1e-6 && Math.abs(n[2]) < 1e-6, `${x} ${n}`);
});

kernelTest('paths along straight and curved edges out of any plane keep the whole section, and leave the engine sound', async () => {
  // A cylinder with one side cut flat: arcs, uprights and straight edges.
  const post = await run('prim', { kind: 'cylinder', p: { dia: 40, h: 20 }, steps: [] });
  const side = await run('prim', { kind: 'box', p: { w: 60, d: 60, h: 60 }, steps: [{ t: [0, 32, -10] }] });
  const solid = await run('bool', { op: 'cut', keys: [post.key, side.key] });
  const lengths = lengthsOf(solid);
  assert.equal(lengths.length, 8);
  // Among them a path that came out half as thick, one that wrote over the engine's memory, bars
  // whose ball at a corner was taken for a piece lost, and an arc that runs on at both its ends.
  for (const edges of [[2, 3, 4, 6], [4, 5, 6], [2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6], [2, 3, 5], [0, 4, 7], [0, 1, 2, 4, 5], [0, 1, 4, 5, 7]]) {
    for (const [section, area] of [['round', Math.PI], ['square', 4]]) {
      const swept = await run('sweepAll', { key: solid.key, edges, section, size: 2 });
      assert.equal(swept.swept, edges.length, `${section} ${edges}`);
      const whole = edges.reduce((sum, e) => sum + lengths[e], 0) * area;
      assert.ok(swept.volume > whole * 0.94 && swept.volume < whole * 1.01, `${section} ${edges}: ${swept.volume} of ${whole}`);
    }
  }
});

kernelTest('the rim of a hole bored across a cylinder is swept along, however steep', async () => {
  const post = await run('prim', { kind: 'cylinder', p: { dia: 30, h: 50 }, steps: [] });
  for (const [dia, least] of [[20, 0.95], [29, 0.8]]) {
    const bore = await run('prim', { kind: 'cylinder', p: { dia, h: 60 }, steps: [{ r: { angle: 90, axis: [1, 0, 0], center: [0, 0, 0] } }, { t: [0, 30, 25] }] });
    const solid = await run('bool', { op: 'cut', keys: [post.key, bore.key] });
    const rim = edgeEnds(solid).findIndex(([p, q]) => Math.hypot(...p.map((v, k) => v - q[k])) < 1e-6 && p[2] > 1 && p[2] < 49);
    assert.ok(rim >= 0);
    const length = lengthsOf(solid)[rim];
    for (const [section, area] of [['round', Math.PI], ['square', 4]]) {
      const ratio = (await run('sweepAll', { key: solid.key, edges: [rim], section, size: 2 })).volume / (length * area);
      assert.ok(ratio > least && ratio < 1.05, `${section} ${dia}: ${ratio}`);
    }
  }
});

kernelTest('bars round many holes close together are merged where they run into each other', async () => {
  const [across, down, pitch] = [5, 5, 7.2];
  const keys = [(await run('prim', { kind: 'box', p: { w: 50, d: 50, h: 3 }, steps: [] })).key];
  for (let i = 0; i < across * down; i++) keys.push((await run('prim', { kind: 'cylinder', p: { dia: 6, h: 20 }, steps: [{ t: [((i % across) - 2) * pitch, (Math.floor(i / across) - 2) * pitch, -5] }] })).key);
  const plate = await run('bool', { op: 'cut', keys });
  const edges = edgeEnds(plate).map(([p, q], i) => (Math.abs(p[2] - 3) < 1e-6 && Math.hypot(...p.map((v, k) => v - q[k])) < 1e-6 ? i : -1)).filter((i) => i >= 0);
  assert.equal(edges.length, 25);
  const rings = await run('sweepAll', { key: plate.key, edges, section: 'round', size: 2 });
  assert.equal(rings.swept, 25);
  const whole = 25 * 2 * Math.PI * 3 * Math.PI;
  assert.ok(rings.volume < whole * 0.97 && rings.volume > whole * 0.9, `${rings.volume} of ${whole}`);
});

kernelTest('a tube section can be as narrow as its field allows', async () => {
  for (const size of [0.2, 1, 2, 3]) {
    const t = size / 4;
    const tube = await run('prim', { kind: 'sweep', p: { path: linePath([[0, 0], [50, 0]]), section: { profile: circle(0, 0, size / 2), wall: { t, out: false } } }, steps: [] });
    close(tube.volume, 50 * Math.PI * (size * t - t * t));
  }
});

kernelTest('a freehand or ellipse section with a wall sweeps at any size, along a line and round corners', async () => {
  // A wall t along an outline of length around holds around × t, and π t² less inside a smooth
  // outline or more outside it.
  const pipes = [];
  for (const k of [0.1, 0.3, 1]) {
    const pts = [[0, 0], [6, 0], [6.6, 3.6], [3, 6], [-0.6, 4]].map((p) => p.map((v) => v * k));
    for (const t of [0.05, 0.25]) pipes.push({ name: `freehand ${6 * k}`, profile: { kind: 'free', pts }, around: 24.244 * k, t: 6 * k * t });
  }
  for (const r of [0.5, 1, 3]) {
    const [a, b] = [r, 0.67 * r];
    const h = ((a - b) / (a + b)) ** 2;
    for (const t of [0.2, 0.4]) pipes.push({ name: `ellipse ${2 * r}`, profile: circle(0, 0, a, b), around: Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h))), t: r * t });
  }
  const made = async (path, { name, profile, t }, out) => (await sweep({ path, section: { profile, wall: { t, out } } }).catch((error) => { throw new Error(`${name}, wall ${t} ${out ? 'out' : 'in'}: ${error.message}`); })).volume;
  for (const pipe of pipes) {
    for (const out of [false, true]) close(await made(linePath([[0, 0], [50, 0]]), pipe, out), 50 * (pipe.around * pipe.t + (out ? 1 : -1) * Math.PI * pipe.t ** 2), 1e-2);
  }
  // Round a corner, and one of 23 degrees, which is rounded rather than mitered.
  const [oval, drawn] = [pipes[pipes.length - 1], pipes[4]];
  close(await made(linePath([[0, 0], [40, 0], [40, 30]]), oval, true), 70 * (oval.around * oval.t + Math.PI * oval.t ** 2), 1e-2);
  close(await made(linePath([[0, 0], [40, 0], [40, 30]]), drawn, false), 70 * (drawn.around * drawn.t - Math.PI * drawn.t ** 2), 2e-2);
  assert.ok(await made(linePath([[0, 0], [40, 0], [5, 15]]), drawn, false) > 0);
  // A lobed outline round a frame: the kernel cannot miter every drawing of it, so others are tried.
  const lobes = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 2 * Math.PI; const d = 4 + 1.2 * Math.cos(3 * a); return [d * Math.cos(a), d * Math.sin(a)]; });
  assert.ok(await made(polyPath([[0, 0], [60, 0], [60, 40], [0, 40]]), { name: 'lobes', profile: { kind: 'free', pts: lobes }, t: 1 }, false) > 0);
});

kernelTest('a wall as thick as the hollows of a drawing curve, or thicker, closes them to a corner', async () => {
  const freehand = (n, at) => ({ kind: 'free', pts: Array.from({ length: n }, (_, i) => at((i / n) * 2 * Math.PI)) });
  const polar = (n, d) => freehand(n, (a) => [d(a) * Math.cos(a), d(a) * Math.sin(a)]);
  const pull = (profile, t, out, more) => run('extrude', { profile, wall: { t, out }, plane: FLAT, dist: 50, ...more });
  const along = (profile, t, out, path = linePath([[0, 0], [50, 0]])) => sweep({ path, section: { profile, wall: { t, out } } });
  // The areas of these walls were added up on a grid, by each square's distance from the outline.
  const lobes = polar(48, (a) => 4 + 1.2 * Math.cos(3 * a)); // its hollows have a radius of 0.98 mm
  for (const [t, area] of [[0.4, 12.385], [0.9, 29.28], [1, 32.842], [1.1, 36.475], [1.5, 51.618], [2, 71.938], [5, 226.12]]) {
    const wall = await pull(lobes, t, true);
    close(wall.volume, 50 * area, 5e-3);
    // Two ends, the inside, and round the outside a smooth side to each lobe: no slivers.
    if (t >= 1) assert.equal(wall.faceGroups.length / 2, 6);
    close((await along(lobes, t, true)).volume, 50 * area, 5e-3);
  }
  // Inward, thicker than the lobes curve at their tips: two or five corners, and a neck that closes
  // up leaves a hole either side of it.
  const five = polar(64, (a) => 10 + 3 * Math.cos(5 * a));
  const neck = polar(48, (a) => 6 + 4.5 * Math.cos(2 * a));
  for (const [profile, t, area] of [[five, 2, 167.66], [neck, 2, 95.988], [neck, 3, 125.92]]) {
    close((await pull(profile, t, false)).volume, 50 * area, 5e-3);
    close((await along(profile, t, false)).volume, 50 * area, 5e-3);
  }
  await assert.rejects(pull(lobes, 3, false), /NO_WALL/); // nothing is left inside
  // The kernel moves this one in past its middle and hands it back inside out.
  await assert.rejects(pull(polar(12, (a) => 6 + Math.cos(4 * a)), 5.25, false), /NO_WALL/);
  // And here it leaves a sliver of a side that cannot be drawn, though the solid is a good one.
  const drawnOne = [[9.782, 0], [9.284, 1.325], [8.209, 2.483], [6.879, 3.476], [5.068, 4.1], [2.895, 4.042], [1.03, 3.517], [-0.32, 3.306], [-1.907, 3.837], [-4.358, 4.546], [-7.044, 4.496], [-8.73, 3.458], [-9.084, 1.991], [-8.825, 0.621], [-8.462, -0.596], [-7.69, -1.686], [-6.264, -2.481], [-4.691, -2.994], [-3.49, -3.64], [-2.317, -4.661], [-0.537, -5.548], [1.616, -5.519], [3.251, -4.539], [4.196, -3.394], [5.315, -2.686], [7.17, -2.17], [9.03, -1.29]];
  close((await pull({ kind: 'free', pts: drawnOne }, 3.647, true)).volume, 50 * 214.39, 5e-3);
  // A gap that closes at its mouth leaves a hole, whichever way round the drawing goes.
  const cee = freehand(60, (a) => { const [turn, d] = [Math.PI * (1 + 0.88 * Math.sin(a + 0.3)), 10 - 3 * Math.cos(a + 0.3)]; return [d * Math.cos(turn), d * Math.sin(turn)]; });
  for (const profile of [cee, { ...cee, pts: [...cee.pts].reverse() }]) close((await pull(profile, 5, true)).volume, 50 * 628.37, 5e-3);
  // Straight sides with a curved notch: its own corners are rounded, as they are at other sizes.
  const notch = Array.from({ length: 15 }, (_, i) => [14 - (8 * i) / 14, 10 - 5 * Math.sin((Math.PI * i) / 14) ** 2]);
  const notched = { kind: 'free', pts: [[0, 0], [20, 0], [20, 10], ...notch, [0, 10]], runs: [[3, 17]] };
  for (const [t, area] of [[0.4, 26.609], [0.8, 54.226], [1.5, 104.835], [3, 221.35]]) close((await pull(notched, t, true)).volume, 50 * area, 5e-3);
  // The other tools that take a drawing with a wall.
  const wall = { t: 1.3, out: true };
  close((await pull(lobes, 1.3, true, { dist: 10, twist: 45 })).volume, 10 * 43.95, 1e-2);
  const beside = { ...lobes, pts: lobes.pts.map(([x, y]) => [x + 20, y]) };
  close((await spin({ profile: beside, wall })).volume, 2 * Math.PI * 20 * 43.95, 1e-2);
  // Round square corners. The path runs through the middle of the section's box, 0.83 mm further out
  // than its middle by area, so the way round is 8 times that shorter.
  close((await along(lobes, 1.3, true, polyPath([[0, 0], [60, 0], [60, 40], [0, 40]]))).volume, (200 - 8 * 0.83) * 43.95, 1e-2);
});

kernelTest('a frame of many pieces is merged whole, every bar in it', async () => {
  // A 16-sided prism: two rims and sixteen uprights, with a ball at each of its 32 corners for a
  // round section, far more pieces than are merged one after another.
  const prism = await run('prim', { kind: 'prism', p: { sides: 16, dia: 40, h: 10 }, steps: [] });
  const length = 2 * 16 * 40 * Math.sin(Math.PI / 16) + 16 * 10;
  for (const [section, area] of [['square', 0.64], ['round', Math.PI * 0.16]]) {
    const frame = await run('sweepAll', { key: prism.key, section, size: 0.8 });
    assert.equal(frame.swept, 48);
    // The bars' length times their section, less where they overlap at the corners, and reaching
    // past the prism's box on every side.
    assert.ok(frame.volume > length * area * 0.95 && frame.volume < length * area * 1.02, `${section}: ${frame.volume}`);
    [-20, -20, 0].forEach((v, i) => assert.ok(frame.bbox[i] < v - 0.39, `${section}: ${frame.bbox}`));
    [20, 20, 10].forEach((v, i) => assert.ok(frame.bbox[i + 3] > v + 0.39, `${section}: ${frame.bbox}`));
  }
});

kernelTest('a round frame of straight edges is made at once, every bar in it, and says how many there are', async () => {
  // A steep pyramid, whose edges are held as curves, and a low-poly ball, whose corners are many.
  const pyramid = await run('prim', { kind: 'prism', p: { sides: 12, dia: 40, top: 10, h: 25 }, steps: [] });
  const ball = await run('prim', { kind: 'sphere', p: { dia: 40 }, steps: [] });
  const [brep] = await run('brep', { keys: [ball.key] });
  const low = await run('prim', { kind: 'lowpoly', p: { brep, detail: 100 }, steps: [] });
  for (const [solid, size] of [[pyramid, 1.5], [low, 1.5]]) {
    const lengths = edgeEnds(solid).map(([p, q]) => Math.hypot(...p.map((v, i) => v - q[i])));
    assert.equal(await run('sweepable', { key: solid.key }), lengths.length);
    const began = performance.now();
    const frame = await run('sweepAll', { key: solid.key, section: 'round', size });
    assert.ok(performance.now() - began < 20000); // merged, the ball took about 12 s on a fast computer, and it is made in 2
    assert.deepEqual([frame.swept, frame.edges], [lengths.length, lengths.length]);
    const whole = lengths.reduce((sum, length) => sum + length, 0) * Math.PI * (size / 2) ** 2;
    assert.ok(frame.volume > whole * 0.85 && frame.volume < whole, `${frame.volume} of ${whole}`);
    const [mesh] = await run('fine', { keys: [frame.key] });
    assert.equal(openSides(mesh), 0);
    // The same from the second kernel, as text.
    const text = await run('sweepAllBrep', { key: solid.key, section: 'round', size });
    assert.equal(text.swept, lengths.length);
    const [loaded] = await run('load', { breps: [text.brep] });
    close(loaded.volume, frame.volume);
  }
});

kernelTest('bars far too thick for a frame of many are refused at once, with the width that fits', async () => {
  const ball = await run('prim', { kind: 'sphere', p: { dia: 20 }, steps: [] });
  const [brep] = await run('brep', { keys: [ball.key] });
  const low = await run('prim', { kind: 'lowpoly', p: { brep, detail: 150 }, steps: [] });
  let most = 0;
  await assert.rejects(run('sweepAll', { key: low.key, section: 'round', size: 6 }), ({ message }) => { most = Number(message.replace('THICK_FRAME ', '')); return message.startsWith('THICK_FRAME'); });
  assert.ok(most > 0.5 && most < 3, `${most}`);
  const frame = await run('sweepAll', { key: low.key, section: 'round', size: Math.floor(most * 10) / 10 });
  assert.equal(frame.swept, frame.edges);
});

kernelTest('a frame along rounded edges has every bar in it, and one too thick says what width fits', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 12 }, steps: [] });
  const rounded = await roundEdges(box, 2, (low, high) => high[2] > 1); // all but the bottom's
  const frame = await run('sweepAll', { key: rounded.key, section: 'round', size: 1 });
  assert.equal(frame.swept, frame.edges);
  close(frame.volume, 242, 0.03); // a piece of it was lost, which left 180
  const [mesh] = await run('fine', { keys: [frame.key] });
  assert.equal(openSides(mesh), 0);
  const small = await run('prim', { kind: 'box', p: { w: 10, d: 10, h: 6 }, steps: [] });
  await assert.rejects(run('sweepAll', { key: small.key, section: 'round', size: 9 }), /THICK_FRAME 5\.99/);
});

kernelTest('a gear has its frame, every bar of it', async () => {
  // Merged all at once, the kernel lost most of its bars, and it was refused.
  const gear = await run('prim', { kind: 'gear', p: { teeth: 6, module: 2, h: 6, bore: 4 }, steps: [] });
  const size = 0.6;
  const frame = await run('sweepAll', { key: gear.key, section: 'round', size });
  assert.equal(frame.swept, frame.edges);
  const length = lengthsOf(gear).reduce((sum, one) => sum + one, 0);
  const whole = length * Math.PI * (size / 2) ** 2;
  assert.ok(frame.volume > whole * 0.85 && frame.volume < whole, `${frame.volume} of ${whole}`);
});
// How long each edge is, but for the seams of round faces.
const lengthsOf = (m) => Array.from({ length: m.edgeGroups.length / 2 }, (_, e) => e).filter((e) => m.edgeFaces[e * 2 + 1] !== -1).map((e) => {
  const from = m.edgeGroups[e * 2];
  let sum = 0;
  for (let i = from; i + 1 < from + m.edgeGroups[e * 2 + 1]; i += 2) sum += Math.hypot(...[0, 1, 2].map((k) => m.edgeLines[(i + 1) * 3 + k] - m.edgeLines[i * 3 + k]));
  return sum;
});

kernelTest('a solid whose edges make two frames has both, made as they are', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 40, d: 40, h: 20 }, steps: [] });
  const bar = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 40 }, steps: [{ t: [0, 0, -10] }] });
  const window = await run('bool', { op: 'cut', keys: [box.key, bar.key] });
  const frame = await run('sweepAll', { key: window.key, section: 'round', size: 2 });
  assert.deepEqual([frame.swept, frame.edges], [24, 24]);
  const length = 8 * 40 + 8 * 20 + 8 * 20;
  assert.ok(frame.volume > length * Math.PI * 0.95 && frame.volume < length * Math.PI, `${frame.volume}`);
});

kernelTest('objects lined up by their boxes are cut with no skin left, and merged where they touch', async () => {
  // A bar of six sides lying down, whose box is rounded to the nearest millionth.
  const lying = async (dia, h) => run('xform', { key: (await run('prim', { kind: 'prism', p: { sides: 6, dia, h }, steps: [] })).key, steps: [{ r: { angle: 30, axis: [0, 0, 1], center: [0, 0, 0] } }, { r: { angle: 90, axis: [1, 0, 0], center: [0, 0, 0] } }] });
  for (let k = 0; k < 24; k++) {
    const [bar, small] = [await lying(20 + k * 0.1, 40), await lying(6 + (k % 7), 10)];
    const inside = await run('xform', { key: small.key, steps: [{ t: [0, -15, bar.bbox[5] - small.bbox[5]] }] });
    const cut = await run('bool', { op: 'cut', keys: [bar.key, inside.key] });
    const faces = cut.faceGroups.length / 2;
    const under = Array.from({ length: faces }, (_, f) => cut.indices[cut.faceGroups[2 * f]] * 3).filter((i) => cut.normals[i + 2] < -0.99 && cut.positions[i + 2] > bar.bbox[5] - 0.1);
    assert.deepEqual(under, [], `a lid on the pocket in ${20 + k * 0.1}`);
    const above = await run('xform', { key: small.key, steps: [{ t: [0, -15, bar.bbox[5] - small.bbox[2]] }] });
    close((await run('bool', { op: 'fuse', keys: [bar.key, above.key] })).volume, bar.volume + small.volume);
  }
});

kernelTest('a ring resting in a block is shared with it, cut from it and merged, and two rings are too', async () => {
  const ring = (dia, tube) => run('prim', { kind: 'torus', p: { dia, tube }, steps: [] });
  const bool = (op, ...parts) => run('bool', { op, keys: parts.map((one) => one.key) });
  const block = await run('prim', { kind: 'box', p: { w: 30, d: 30, h: 16 }, steps: [] });
  const small = await ring(24, 4.139481);
  // Its halves, parted where it touches the block's foot, came joined to a face with no triangles.
  close((await bool('intersect', block, small)).volume, small.volume);
  close((await bool('cut', block, small)).volume, block.volume - small.volume);
  const [a, b] = [await ring(24, 4.300244), await ring(24, 7.342047)];
  const [both, shared] = [await bool('fuse', a, b), await bool('intersect', a, b)];
  close(both.volume + shared.volume, a.volume + b.volume, 5e-3);
});

kernelTest('a cut that loses more than there is of its tool is made another way', async () => {
  // A ring through the sides of a stepped block once left a third of it.
  const block = await run('prim', { kind: 'box', p: { w: 30, d: 30, h: 8 }, steps: [] });
  for (const tube of [6.8, 7.190165, 7.6]) {
    const ring = await run('prim', { kind: 'torus', p: { dia: 24, tube }, steps: [] });
    const [cut, shared] = [await run('bool', { op: 'cut', keys: [block.key, ring.key] }), await run('bool', { op: 'intersect', keys: [block.key, ring.key] })];
    close(cut.volume + shared.volume, block.volume, 5e-3);
  }
});

kernelTest('smooth lofts are merged, cut and parted, though the kernel misjudges their volume', async () => {
  const loft = await run('prim', { kind: 'loft', p: { a: drawn(rect(0, 0, 18, 14)), b: drawn({ kind: 'poly', pts: [[-8, -8], [9, -6], [7, 8], [-3, 7]] }), h: 16, smooth: true }, steps: [] });
  const post = await run('prim', { kind: 'cylinder', p: { dia: 5, h: 40 }, steps: [{ t: [1, 1, -10] }] });
  const [cut, joined, common] = [await run('bool', { op: 'cut', keys: [loft.key, post.key] }), await run('bool', { op: 'fuse', keys: [loft.key, post.key] }), await run('bool', { op: 'intersect', keys: [loft.key, post.key] })];
  close(common.volume, Math.PI * 6.25 * 16, 0.01);
  close(cut.volume, loft.volume - common.volume, 0.01);
  close(joined.volume, loft.volume + post.volume - common.volume, 0.01);
  const halves = (await run('split', { key: loft.key, o: [0, 0, 6], n: [0, 0, 1] })).flat();
  close(halves.reduce((sum, half) => sum + half.volume, 0), loft.volume, 0.01);
});

kernelTest('a loft between circles off center is exported true to its surface', async () => {
  for (const [aside, top] of [[4, 10], [0, 10]]) {
    const loft = await run('prim', { kind: 'loft', p: { a: drawn(circle(0, 0, 18)), b: drawn(circle(aside, 0, top)), h: 40 }, steps: [] });
    const [{ positions: p, indices }] = await run('fine', { keys: [loft.key] });
    let deepest = 0;
    for (let i = 0; i < indices.length; i += 3) {
      const [x, y, z] = [0, 1, 2].map((k) => (p[indices[i] * 3 + k] + p[indices[i + 1] * 3 + k] + p[indices[i + 2] * 3 + k]) / 3);
      if (z > 0.01 && z < 39.99) deepest = Math.max(deepest, 18 + ((top - 18) * z) / 40 - Math.hypot(x - (aside * z) / 40, y));
    }
    assert.ok(deepest < 0.06, `${deepest} under the surface`);
  }
});

kernelTest('an STL ball whose points at the poles are a rounding error apart is read', async () => {
  const [rows, round] = [16, 32];
  const positions = [];
  const indices = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j < round; j++) {
      const [a, b] = [(Math.PI * i) / rows, (2 * Math.PI * j) / round];
      positions.push(20 * Math.sin(a) * Math.cos(b), 20 * Math.sin(a) * Math.sin(b), 20 * Math.cos(a));
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < round; j++) {
      const [p, q] = [i * round + j, i * round + ((j + 1) % round)];
      if (i) indices.push(p, p + round, q);
      if (i < rows - 1) indices.push(q, p + round, q + round);
    }
  }
  const ball = await run('importStl', { data: await stlOf({ positions: Float32Array.from(positions), indices: Uint32Array.from(indices) }) });
  close([ball].flat()[0].volume, (4 / 3) * Math.PI * 8000, 0.03);
});

kernelTest('a sweep is refused where the path bends too tightly for the section, or is no one outline', async () => {
  const failsWith = (p, code) => assert.rejects(() => sweep(p), (error) => error.message === code);
  await failsWith({ path: { profile: circle(0, 0, 2) }, section: 'round', size: 6 }, 'TIGHT_SWEEP');
  close((await sweep({ path: { profile: circle(0, 0, 3.5) }, section: 'round', size: 6 })).volume, 2 * Math.PI * 3.5 * Math.PI * 9, 5e-3);
  // Straight sides closer than the section is wide run into each other.
  await failsWith({ path: polyPath([[0, 0], [10, 0], [10, 3], [0, 3]]), section: 'square', size: 6, open: true }, 'FAILED');
  await failsWith({ path: { profile: combo('merge', circle(0, 0, 5), circle(30, 0, 5)) }, section: 'round', size: 2 }, 'NO_SWEEP');
});

kernelTest("an object's center for Align is the centroid of its mesh", async () => {
  const pts = [0, 1, 2, 3, 4].map((k) => [10 + 15 * Math.cos(Math.PI / 2 + (2 * Math.PI * k) / 5), 20 + 15 * Math.sin(Math.PI / 2 + (2 * Math.PI * k) / 5)]);
  const prism = meshCentroid(await run('extrude', { profile: { kind: 'poly', pts }, plane: FLAT, dist: 8 }));
  [10, 20, 4].forEach((want, i) => assert.ok(Math.abs(prism[i] - want) < 1e-3, `${prism}`));
  // A cone's centroid is a quarter of the way up, from its base.
  const cone = meshCentroid(await spin({ profile: { kind: 'poly', pts: [[0, 0], [10, 0], [0, 20]] } }));
  [0, 0, 5].forEach((want, i) => assert.ok(Math.abs(cone[i] - want) < 0.05, `${cone}`));
});

kernelTest('moving a corner of a box bends the faces that meet there, and keeps it one solid', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [] });
  const corners = await run('corners', { key: box.key });
  assert.equal(corners.length, 8);
  const top = [10, 10, 20];
  assert.ok(corners.some((p) => Math.hypot(p[0] - 10, p[1] - 10, p[2] - 20) < 1e-6), JSON.stringify(corners));
  // Straight up: the two sides stay flat and only the top twists. One corner of a bilinear patch
  // moved by h along the normal of a face of area A adds A h / 4.
  const up = await run('moveCorners', { key: box.key, corners: [top], by: [0, 0, 5] });
  close(up.volume, 8000 + 500);
  assert.equal(Array.from(up.facePlanar).filter((flat) => !flat).length, 1);
  close(up.bbox[5], 25);
  // The corners it can move next come with it, the moved one where it now is.
  assert.equal(up.corners.length, 8);
  assert.ok(up.corners.some((p) => Math.hypot(p[0] - 10, p[1] - 10, p[2] - 25) < 1e-6));
  // Out on a slant, all three faces that meet there twist.
  const slant = await run('moveCorners', { key: box.key, corners: [top], by: [3, 2, 5] });
  close(slant.volume, 8000 + 1000);
  assert.equal(Array.from(slant.facePlanar).filter((flat) => !flat).length, 3);
  // A bent corner can be moved again, and back to where it was.
  assert.ok((await run('corners', { key: slant.key })).some((p) => Math.hypot(p[0] - 13, p[1] - 12, p[2] - 25) < 1e-6));
  const back = await run('moveCorners', { key: slant.key, corners: [[13, 12, 25]], by: [-3, -2, -5] });
  close(back.volume, 8000);
  assert.ok(Array.from(back.facePlanar).every(Boolean));
  // Two corners together: the top tilts but stays flat.
  const two = await run('moveCorners', { key: box.key, corners: [top, [10, -10, 20]], by: [0, 0, 5] });
  close(two.volume, 8000 + 1000);
  assert.ok(Array.from(two.facePlanar).every(Boolean));
  // Through the floor, the solid would pass through itself.
  await assert.rejects(run('moveCorners', { key: box.key, corners: [top], by: [-15, -15, -30] }), /CORNER_FOLD/);
});

kernelTest('pulling a face again and again from one solid gets no slower', async () => {
  // Each pull once left something behind on the solid's own edges, and the next took longer:
  // seven times as long after 400.
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [] });
  const top = Array.from({ length: box.faceGroups.length / 2 }, (_, f) => f).find((f) => box.normals[box.indices[box.faceGroups[f * 2]] * 3 + 2] > 0.9);
  const times = [];
  for (let i = 0; i < 400; i++) {
    const from = performance.now();
    const pulled = await run('pushPull', { key: box.key, face: top, n: [0, 0, 1], dist: 5 + (i % 7) * 0.1 });
    times.push(performance.now() - from);
    await run('free', { keys: [pulled.key] });
  }
  const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
  const [early, late] = [middle(times.slice(20, 70)), middle(times.slice(350))];
  assert.ok(late < early * 3, `a pull took ${early.toFixed(1)} ms at first and ${late.toFixed(1)} ms after 350`);
});

kernelTest('corners move on an object of several pieces, and on a solid with a cavity', async () => {
  // Two letters are one object of two solids: a corner of one moves, and the other stays.
  const text = await run('prim', { kind: 'text', p: { text: 'LI', size: 12, h: 3 }, steps: [] });
  const corners = await run('corners', { key: text.key });
  const top = corners.filter((p) => p[2] > 2.9).sort((a, b) => a[0] - b[0])[0];
  const up = await run('moveCorners', { key: text.key, corners: [top], by: [0, 0, 1] });
  assert.ok(up.volume > text.volume + 0.1, `${up.volume} from ${text.volume}`);
  close(up.bbox[5], 4);
  assert.equal(up.corners.length, corners.length);
  const side = await run('moveCorners', { key: text.key, corners: [top], by: [-0.5, 0, 0] });
  assert.ok(side.volume > text.volume, `${side.volume} from ${text.volume}`);
  // A box with a ball-shaped cavity: the cavity, one round face, stays as it is and is not lost.
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [] });
  const ball = await run('prim', { kind: 'sphere', p: { dia: 8 }, steps: [{ t: [0, 0, 6] }] });
  const hollow = await run('bool', { op: 'cut', keys: [box.key, ball.key] });
  const lifted = await run('moveCorners', { key: hollow.key, corners: [[10, 10, 20]], by: [0, 0, 3] });
  close(lifted.volume - hollow.volume, 300, 1);
  // A box-shaped cavity has corners of its own, which move within the solid.
  const inner = await run('prim', { kind: 'box', p: { w: 6, d: 6, h: 6 }, steps: [{ t: [0, 0, 7] }] });
  const boxed = await run('bool', { op: 'cut', keys: [box.key, inner.key] });
  const all = await run('corners', { key: boxed.key });
  assert.equal(all.length, 16);
  const within = all.find((p) => p[0] > 0 && p[0] < 4 && p[1] > 0 && p[1] < 4 && p[2] > 12);
  const pushed = await run('moveCorners', { key: boxed.key, corners: [within], by: [0.5, 0, 1] });
  assert.ok(pushed.volume < boxed.volume - 1, `${pushed.volume} from ${boxed.volume}`);
  close((await run('moveCorners', { key: boxed.key, corners: [[10, 10, 20]], by: [0, 0, 3] })).volume - boxed.volume, 300, 1);
});

kernelTest('corners move each by its own amount, so mirror images keep a solid symmetric', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [] });
  // The back top corners drawn in toward each other: a symmetric taper.
  const tapered = await run('moveCorners', { key: box.key, corners: [[10, 10, 20], [-10, 10, 20]], bys: [[-3, 0, 0], [3, 0, 0]] });
  for (const want of [[7, 10, 20], [-7, 10, 20]]) assert.ok(tapered.corners.some((p) => Math.hypot(p[0] - want[0], p[1] - want[1], p[2] - want[2]) < 1e-6), `no corner at ${want}`);
  assert.ok(tapered.volume < 8000 - 100, `${tapered.volume}`);
  // Mirror-symmetric left to right: its middle stays on x = 0, to within how its twisted sides
  // are cut into triangles for showing.
  assert.ok(Math.abs(meshCentroid(tapered)[0]) < 0.01, `${meshCentroid(tapered)}`);
  // One by alone still moves them all alike.
  const lifted = await run('moveCorners', { key: box.key, corners: [[10, 10, 20], [-10, 10, 20]], by: [0, 0, 4] });
  close(lifted.volume, 8000 + 20 * 20 * 4 / 2);
  // A drag's steps leave out the corners the solid can move next; a last step lists them.
  assert.equal((await run('moveCorners', { key: box.key, corners: [[10, 10, 20]], by: [0, 0, 2], list: false })).corners, undefined);
  assert.ok(lifted.corners.length >= 8);
});

kernelTest('the seam of a round face is no corner, and a face with a hole bends round it', async () => {
  const post = await run('prim', { kind: 'cylinder', p: { dia: 20, h: 20 }, steps: [] });
  assert.deepEqual(await run('corners', { key: post.key }), []);
  await assert.rejects(run('moveCorners', { key: post.key, corners: [[10, 0, 20]], by: [0, 0, 5] }), /NO_CORNER/);
  // A box with a square hole down through its top.
  const block = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [] });
  const cutter = await run('prim', { kind: 'box', p: { w: 6, d: 6, h: 10 }, steps: [{ t: [0, 0, 15] }] });
  const holed = await run('bool', { op: 'cut', keys: [block.key, cutter.key] });
  // Up, the top is creased round the hole, which stays as it is: the solid gains less than the
  // quarter of the top's area times the lift that a top with no hole would.
  const up = await run('moveCorners', { key: holed.key, corners: [[10, 10, 20]], by: [0, 0, 5] });
  assert.ok(up.volume > holed.volume + 100 && up.volume < holed.volume + 500, `${up.volume}`);
  assert.ok(Array.from(up.facePlanar).every(Boolean)); // the sides tilt, and the top folds along the crease
  assert.ok(up.facePlanar.length > holed.facePlanar.length);
  // Back down, the pieces of the top are one face again.
  const down = await run('moveCorners', { key: up.key, corners: [[10, 10, 25]], by: [0, 0, -5] });
  close(down.volume, holed.volume);
  assert.equal(down.facePlanar.length, holed.facePlanar.length);
  // Along the top, its face stays in its plane and keeps the hole.
  close((await run('moveCorners', { key: holed.key, corners: [[10, 10, 20]], by: [4, 0, 0] })).volume, 8000 - 6 * 6 * 5 + 400 * 4 / 4);
});

kernelTest('a face of more than four sides that bends is made of flat triangles', async () => {
  const pts = [[0, 0], [20, 0], [20, 10], [10, 10], [10, 20], [0, 20]];
  const ell = await run('extrude', { profile: { kind: 'poly', pts }, plane: FLAT, dist: 10 });
  const moved = await run('moveCorners', { key: ell.key, corners: [[0, 20, 10]], by: [0, 0, 4] });
  assert.ok(moved.volume > 3000 && moved.volume < 3000 + 300 * 4, `${moved.volume}`);
  assert.ok(Array.from(moved.facePlanar).every(Boolean));
});

// The middle of what an operation added to a solid, or took from it.
const addedMiddle = (was, now) => {
  const [a, b] = [meshCentroid(was), meshCentroid(now)];
  return [0, 1, 2].map((i) => (b[i] * now.volume - a[i] * was.volume) / (now.volume - was.volume));
};
const roundFace = (mesh) => Array.from(mesh.facePlanar).findIndex((flat) => !flat);

kernelTest('text wraps round a post, raised or engraved straight out from it, reading the right way', async () => {
  const post = await run('prim', { kind: 'cylinder', p: { dia: 30, h: 30 }, steps: [] });
  const found = await run('faceCylinder', { key: post.key, face: roundFace(post), p: [0, -15, 5] });
  const { plane, wrap } = found;
  assert.equal(wrap.inner, false);
  close(wrap.r, 15);
  close(found.span, 30 * Math.PI);
  close(found.height, 30);
  // On the side tapped, half-way up, n out from the axis and y up it.
  [0, -15, 15].forEach((want, i) => assert.ok(Math.abs(plane.o[i] - want) < 1e-6, `${plane.o}`));
  [0, -1, 0].forEach((want, i) => assert.ok(Math.abs(plane.n[i] - want) < 1e-6, `${plane.n}`));
  const text = (cx) => ({ kind: 'text', text: 'HI', size: 8, font: '', cx, cy: 0, angle: 0 });
  const raised = await run('extrude', { profile: text(0), plane, wrap, dist: 2, host: post.key });
  assert.ok(raised.volume > post.volume + 50, `${raised.volume}`);
  // As far out as the letters stand, and no further.
  const reach = Math.max(-raised.bbox[1], raised.bbox[4]);
  assert.ok(reach > 16.9 && reach < 17.05, `${raised.bbox}`);
  const engraved = await run('extrude', { profile: text(0), plane, wrap, dist: -1, host: post.key });
  assert.ok(engraved.volume < post.volume - 25, `${engraved.volume}`);
  // Words set to the right are to the right as they are read: along plane.x.
  const right = addedMiddle(post, await run('extrude', { profile: text(6), plane, wrap, dist: 2, host: post.key }));
  assert.ok(G.dot(G.sub(right, plane.o), plane.x) > 3, `${right}`);
});

kernelTest('text wraps round the wall of a hole, reading the right way from inside it', async () => {
  const block = await run('prim', { kind: 'box', p: { w: 60, d: 60, h: 30 }, steps: [] });
  const bore = await run('prim', { kind: 'cylinder', p: { dia: 40, h: 30 }, steps: [] });
  const holed = await run('bool', { op: 'cut', keys: [block.key, bore.key] });
  const found = await run('faceCylinder', { key: holed.key, face: roundFace(holed), p: [0, 20, 5] });
  const { plane, wrap } = found;
  assert.equal(wrap.inner, true);
  [0, -1, 0].forEach((want, i) => assert.ok(Math.abs(plane.n[i] - want) < 1e-6, `${plane.n}`));
  const text = (cx) => ({ kind: 'text', text: 'HI', size: 8, font: '', cx, cy: 0, angle: 0 });
  const raised = await run('extrude', { profile: text(0), plane, wrap, dist: 2, host: holed.key });
  assert.ok(raised.volume > holed.volume + 50, `${raised.volume}`);
  const engraved = await run('extrude', { profile: text(0), plane, wrap, dist: -1, host: holed.key });
  assert.ok(engraved.volume < holed.volume - 25, `${engraved.volume}`);
  const right = addedMiddle(holed, await run('extrude', { profile: text(6), plane, wrap, dist: 2, host: holed.key }));
  assert.ok(G.dot(G.sub(right, plane.o), plane.x) > 3, `${right}`);
  // A flat face has no cylinder, and words on a post that has since grown are refused.
  assert.equal(await run('faceCylinder', { key: block.key, face: 0, p: [0, 0, 0] }), null);
  const fat = await run('prim', { kind: 'cylinder', p: { dia: 32, h: 30 }, steps: [] });
  const post = await run('prim', { kind: 'cylinder', p: { dia: 30, h: 30 }, steps: [] });
  const onPost = await run('faceCylinder', { key: post.key, face: roundFace(post), p: [0, -15, 5] });
  await assert.rejects(run('extrude', { profile: text(0), plane: onPost.plane, wrap: onPost.wrap, dist: 2, host: fat.key }), /WRAP_MOVED/);
});

kernelTest('wrapped text stands upright on a post turned over, keeps the holes in its letters, and crosses a seam', async () => {
  const text = (words, cy = 0) => ({ kind: 'text', text: words, size: 8, font: '', cx: 0, cy, angle: 0 });
  // Turned over, the post's axis points down; the words still read upright.
  const post = await run('prim', { kind: 'cylinder', p: { dia: 30, h: 30 }, steps: [{ r: { angle: 180, center: [0, 0, 15], axis: [1, 0, 0] } }] });
  const { plane, wrap } = await run('faceCylinder', { key: post.key, face: roundFace(post), p: [0, -15, 5] });
  assert.ok(G.cross(plane.n, plane.x)[2] > 0.999, `${plane.x} ${plane.n}`);
  const high = addedMiddle(post, await run('extrude', { profile: text('HI', 6), plane, wrap, dist: 2, host: post.key }));
  assert.ok(high[2] > plane.o[2] + 3, `${high}`);
  // An O keeps its hole: it adds its ring of letter, not a disc.
  const upright = await run('prim', { kind: 'cylinder', p: { dia: 30, h: 30 }, steps: [] });
  const side = await run('faceCylinder', { key: upright.key, face: roundFace(upright), p: [0, -15, 5] });
  const { parts } = await run('outline', { profile: text('O') });
  const area = (loop) => Math.abs(loop.reduce((sum, p, i) => sum + p[0] * loop[(i + 1) % loop.length][1] - loop[(i + 1) % loop.length][0] * p[1], 0)) / 2;
  const ring = parts.reduce((sum, part) => sum + area(part.outer) - part.holes.reduce((all, hole) => all + area(hole), 0), 0);
  assert.ok(parts[0].holes.length === 1, 'an O has a hole');
  const o = await run('extrude', { profile: text('O'), plane: side.plane, wrap: side.wrap, dist: 2, host: upright.key });
  // A little more than the ring times the height, as the letter widens going out from the axis. The
  // solid's own volume: one with spline faces is measured by its triangles, which fall short of a
  // round post by more than a letter.
  const exact = async (key) => engine.measureVolume(engine.deserializeShape((await run('brep', { keys: [key] }))[0]));
  const added = (await exact(o.key)) - (await exact(upright.key));
  assert.ok(added > ring * 2 && added < ring * 2 * 1.2, `${added} for a ring of ${ring}`);
  // Words over the post's own seam (where its surface begins, at +x), raised and engraved, and on a hole's wall.
  const seam = await run('faceCylinder', { key: upright.key, face: roundFace(upright), p: [15, 0, 5] });
  assert.ok((await run('extrude', { profile: text('SEAM'), plane: seam.plane, wrap: seam.wrap, dist: 2, host: upright.key })).volume > upright.volume + 50);
  assert.ok((await run('extrude', { profile: text('SEAM'), plane: seam.plane, wrap: seam.wrap, dist: -1, host: upright.key })).volume < upright.volume - 25);
  const block = await run('prim', { kind: 'box', p: { w: 60, d: 60, h: 30 }, steps: [] });
  const bore = await run('prim', { kind: 'cylinder', p: { dia: 40, h: 30 }, steps: [] });
  const holed = await run('bool', { op: 'cut', keys: [block.key, bore.key] });
  const wall = await run('faceCylinder', { key: holed.key, face: roundFace(holed), p: [20, 0, 5] });
  assert.ok((await run('extrude', { profile: text('SEAM'), plane: wall.plane, wrap: wall.wrap, dist: 2, host: holed.key })).volume > holed.volume + 50);
  assert.ok((await run('extrude', { profile: text('SEAM'), plane: wall.plane, wrap: wall.wrap, dist: -1, host: holed.key })).volume < holed.volume - 25);
});

kernelTest('a corner of a face with letters on it moves along the face, and the letters stay whole', async () => {
  const exact = async (key) => engine.measureVolume(engine.deserializeShape((await run('brep', { keys: [key] }))[0]));
  const top = { o: [0, 0, 20], x: [1, 0, 0], n: [0, 0, 1] };
  const words = { kind: 'text', text: 'OK', size: 8, font: '', cx: 0, cy: 0, angle: 0 };
  for (const dist of [-1, 1]) {
    const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [] });
    const lettered = await run('extrude', { profile: words, plane: top, dist, host: box.key });
    // Its top corners can move, as the bottom ones can (and so can the corners of a K, all straight lines).
    const corners = await run('corners', { key: lettered.key });
    for (const x of [-10, 10]) for (const y of [-10, 10]) for (const z of [0, 20]) {
      assert.ok(corners.some((p) => Math.hypot(p[0] - x, p[1] - y, p[2] - z) < 1e-6), `${dist}: no corner at ${[x, y, z]}`);
    }
    // Along the top, the side it leans adds a quarter of its area times the move.
    const moved = await run('moveCorners', { key: lettered.key, corners: [[10, 10, 20]], by: [4, 0, 0] });
    close((await exact(moved.key)) - (await exact(lettered.key)), 400 * 4 / 4, 1e-4);
    // Up, the top is creased clear of the letters, which stay as they are.
    const up = await run('moveCorners', { key: lettered.key, corners: [[10, 10, 20]], by: [0, 0, 4] });
    const gained = (await exact(up.key)) - (await exact(lettered.key));
    assert.ok(gained > 10 && gained < 400, `${dist}: ${gained}`);
  }
});

kernelTest('text engraved in a slanted face is cut all the way, with no skin left over part of it', async () => {
  const pyramid = await run('prim', { kind: 'prism', p: { sides: 4, dia: 60, h: 60, top: 0 }, steps: [{ t: [-15, 15, 0] }] });
  const plane = { o: [-26.666671111106666, 26.666671111106666, 13.333315555559999], x: [-0.7071067811865475, -0.7071067811865475, 0], n: [-0.6666667777776667, 0.6666667777776667, 0.333332888889] };
  const one = { kind: 'text', text: '1', size: 10, font: '', cx: 0, cy: 7.071086668039235, angle: 0 };
  const shape = async (key) => engine.deserializeShape((await run('brep', { keys: [key] }))[0]);
  for (const dist of [-1, 1]) {
    const made = await shape((await run('extrude', { profile: one, plane, dist, host: pyramid.key })).key);
    // Faces lying in the slanted face's plane: the face itself and, cut in, the letter's floor; no lid.
    const flat = made.faces.filter((face) => {
      const n = face.normalAt();
      return String(face.geomType) === 'PLANE' && Math.abs(Math.abs(n.x * plane.n[0] + n.y * plane.n[1] + n.z * plane.n[2]) - 1) < 1e-6;
    });
    assert.equal(flat.length, 2, `${dist}: ${flat.map((face) => engine.measureArea(face).toFixed(2))}`);
  }
});

kernelTest('a mirrored text drawing has the outline of its letters mirrored', async () => {
  const words = { kind: 'text', text: 'P', size: 10, font: '', cx: 0, cy: 0, angle: 0 };
  const box = (parts) => {
    const pts = parts.flatMap((part) => part.outer);
    return [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))];
  };
  const middle = (parts) => {
    let [sum, area] = [0, 0];
    for (const loop of parts.map((part) => part.outer)) {
      loop.forEach((p, i) => {
        const q = loop[(i + 1) % loop.length];
        const a = p[0] * q[1] - q[0] * p[1];
        area += a;
        sum += (p[0] + q[0]) * a;
      });
    }
    return sum / (3 * area);
  };
  const plain = (await run('outline', { profile: words })).parts;
  const flipped = (await run('outline', { profile: { ...words, mirrored: true } })).parts;
  const [p0, p1] = box(plain);
  const [f0, f1] = box(flipped);
  // Its area leans one way in its box; mirrored, as far the other way.
  const lean = middle(plain) - (p0 + p1) / 2;
  assert.ok(Math.abs(lean) > 0.1, `${lean}`);
  assert.ok(Math.abs(middle(flipped) - (f0 + f1) / 2 + lean) < 1e-3, `${middle(flipped) - (f0 + f1) / 2} is not ${-lean}`);
});

kernelTest("a cone's point moves, alone or on another solid, and can move again", async () => {
  const exact = async (key) => engine.measureVolume(engine.deserializeShape((await run('brep', { keys: [key] }))[0]));
  const cone = await run('prim', { kind: 'cylinder', p: { dia: 20, top: 0, h: 20 }, steps: [] });
  const [tip] = await run('corners', { key: cone.key });
  assert.ok(Math.hypot(tip[0], tip[1], tip[2] - 20) < 1e-6, `${tip}`);
  // Up: a taller cone; sideways: a leaning one of the same volume, a third of base times height.
  const taller = await run('moveCorners', { key: cone.key, corners: [tip], by: [0, 0, 10] });
  close(await exact(taller.key), (Math.PI * 100 * 30) / 3);
  const leaning = await run('moveCorners', { key: cone.key, corners: [tip], by: [6, 3, 0] });
  close(await exact(leaning.key), (Math.PI * 100 * 20) / 3);
  // Its point, moved, is offered again, and moves back.
  assert.equal(leaning.corners.length, 1);
  const back = await run('moveCorners', { key: leaning.key, corners: leaning.corners, by: [-6, -3, 0] });
  close(await exact(back.key), (Math.PI * 100 * 20) / 3);
  // A point standing on a box leans too.
  const box = await run('prim', { kind: 'box', p: { w: 30, d: 30, h: 10 }, steps: [] });
  const spike = await run('prim', { kind: 'cylinder', p: { dia: 20, top: 0, h: 20 }, steps: [{ t: [0, 0, 10] }] });
  const both = await run('bool', { op: 'fuse', keys: [box.key, spike.key] });
  const top = (await run('corners', { key: both.key })).find((p) => p[2] > 29);
  const moved = await run('moveCorners', { key: both.key, corners: [top], by: [4, 0, 5] });
  close((await exact(moved.key)) - (await exact(both.key)), (Math.PI * 100 * 5) / 3);
  // A frustum has no point to move.
  const frustum = await run('prim', { kind: 'cylinder', p: { dia: 20, top: 10, h: 20 }, steps: [] });
  assert.deepEqual(await run('corners', { key: frustum.key }), []);
  // Moved twice, far over, it is drawn whole: the kernel's mesher once cut its side with a triangle
  // through the inside, a twelfth of its volume.
  const meshVolume = ({ positions: p, indices: t }) => {
    let v = 0;
    for (let i = 0; i < t.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [p[t[i + k] * 3], p[t[i + k] * 3 + 1], p[t[i + k] * 3 + 2]]);
      v += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    }
    return v;
  };
  const over = await run('moveCorners', { key: cone.key, corners: [tip], by: [-3, -14, -8] });
  const further = await run('moveCorners', { key: over.key, corners: over.corners, by: [-10, -5, 0] });
  close(meshVolume(further), (Math.PI * 100 * 12) / 3, 1e-2);
  // And exported whole: the kernel's mesher cut it so at every setting, until it was read back.
  const [printed] = await run('fine', { keys: [further.key] });
  close(meshVolume(printed), (Math.PI * 100 * 12) / 3, 1e-2);
  // Its point may not pass through its foot.
  await assert.rejects(run('moveCorners', { key: cone.key, corners: [tip], by: [0, 0, -25] }), /CORNER_FOLD/);
});

kernelTest('corners where curved edges meet move, and the curved faces follow', async () => {
  const exact = async (key) => engine.measureVolume(engine.deserializeShape((await run('brep', { keys: [key] }))[0]));
  const near = (list, p) => list.find((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1e-3);
  // Half a post: its four corners are where its flat side meets its round one.
  const post = await run('prim', { kind: 'cylinder', p: { dia: 20, h: 20 }, steps: [] });
  const block = await run('prim', { kind: 'box', p: { w: 40, d: 40, h: 40 }, steps: [{ t: [0, 20, -10] }] });
  const half = await run('bool', { op: 'cut', keys: [post.key, block.key] });
  const corners = await run('corners', { key: half.key });
  assert.equal(corners.length, 4);
  for (const x of [-10, 10]) for (const z of [0, 20]) assert.ok(near(corners, [x, 0, z]), `no corner at ${[x, 0, z]}`);
  // Both top corners up: the whole top goes up, and the solid is half a taller post.
  const taller = await run('moveCorners', { key: half.key, corners: [[-10, 0, 20], [10, 0, 20]], by: [0, 0, 2] });
  close(await exact(taller.key), (Math.PI * 100 * 22) / 2, 1e-5);
  assert.equal(taller.facePlanar.length, 4);
  // One alone: the top bends, the round side follows, and the corner can move back. The top rises
  // by as much on one side of its middle as it falls short on the other: half the lift, on average.
  const one = await run('moveCorners', { key: half.key, corners: [[10, 0, 20]], by: [0, 0, 4] });
  close((await exact(one.key)) - (await exact(half.key)), (Math.PI * 100 * 4) / 4, 1e-4);
  assert.ok(near(one.corners, [10, 0, 24]));
  close(await exact((await run('moveCorners', { key: one.key, corners: [[10, 0, 24]], by: [0, 0, -4] })).key), (Math.PI * 100 * 20) / 2, 1e-5);
  // Outward along the flat side, and off on a slant: still one whole solid, drawn as large as it is.
  for (const by of [[3, 0, 0], [-2, 1, 0], [1.5, -2, 3]]) {
    const moved = await run('moveCorners', { key: half.key, corners: [[10, 0, 20]], by });
    close(moved.volume, await exact(moved.key), 5e-3);
  }
  // Through its own flat side, it would fold.
  await assert.rejects(run('moveCorners', { key: half.key, corners: [[10, 0, 20]], by: [-25, 0, 0] }), /CORNER_FOLD/);
  // A box with one edge rounded: its six sharp corners, and not the two ends of the rounding on each
  // face it runs between, where one face runs smoothly on into the next.
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [] });
  const rounded = await run('fillet', { key: box.key, edges: [0], radius: 5, chamfer: false });
  const sharp = await run('corners', { key: rounded.key });
  assert.equal(sharp.length, 6);
  // A corner of a face the rounding ends on moves, off the face too.
  for (const p of sharp) {
    const moved = await run('moveCorners', { key: rounded.key, corners: [p], by: [p[0] > 0 ? 2 : -2, 1, p[2] > 10 ? 3 : -3] });
    assert.ok(moved.volume > rounded.volume, `${p}`);
  }
  // A dome over a square: its four ridges meet at a corner on top, which moves with them.
  const domed = await run('dome', { key: box.key, face: Array.from(box.facePlanar).length - 1, n: [0, 0, 1], height: 6, top: null });
  const top = (await run('corners', { key: domed.key })).find((p) => p[2] > 25);
  assert.ok(top, 'no corner on top');
  assert.ok((await run('moveCorners', { key: domed.key, corners: [top], by: [2, 0, 3] })).volume > domed.volume);
});

kernelTest("a drag's preview of faces that follow is the solid the kernel makes", async () => {
  const volume = ({ positions: p, indices: t }) => {
    let v = 0;
    for (let i = 0; i < t.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [p[t[i + k] * 3], p[t[i + k] * 3 + 1], p[t[i + k] * 3 + 2]]);
      v += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    }
    return v;
  };
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [] });
  const post = await run('prim', { kind: 'cylinder', p: { dia: 20, h: 20 }, steps: [] });
  const block = await run('prim', { kind: 'box', p: { w: 40, d: 40, h: 40 }, steps: [{ t: [0, 20, -10] }] });
  const bore = await run('prim', { kind: 'cylinder', p: { dia: 8, h: 30 }, steps: [{ t: [0, 0, -5] }] });
  const solids = [[await run('bool', { op: 'cut', keys: [post.key, block.key] }), [10, 0, 20]], [await run('bool', { op: 'cut', keys: [box.key, bore.key] }), [10, 10, 20]]];
  // A box has no face that follows.
  assert.equal(await run('cornerFollow', { key: box.key, corners: [[10, 10, 20]] }), null);
  for (const [solid, corner] of solids) {
    const follow = await run('cornerFollow', { key: solid.key, corners: [corner] });
    assert.ok(follow.faces.length >= 1);
    const prep = cornerPreview(solid, [corner], follow);
    for (const by of [[0, 0, 3], [2, 1, 0], [-1, 2, -2]]) {
      const preview = previewMesh(prep, by);
      assert.equal(previewFolds(preview), false, `${by}`);
      const made = await run('moveCorners', { key: solid.key, corners: [corner], by });
      close(volume(preview), volume(made), 2e-3);
    }
    // Far through the solid, the preview stops as the kernel does.
    assert.equal(previewFolds(previewMesh(prep, [-25, -25, 0])), true);
  }
});

kernelTest('corners of a face whose hole touches its outline move alike on either side of the touch', async () => {
  const exact = async (key) => engine.measureVolume(engine.deserializeShape((await run('brep', { keys: [key] }))[0]));
  const drawn = ({ positions: p, indices: t, faceGroups: g }) => {
    for (let f = 0; f < g.length / 2; f++) assert.ok(g[f * 2 + 1] > 0, `face ${f} is not drawn`);
    let v = 0;
    for (let i = 0; i < t.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [p[t[i + k] * 3], p[t[i + k] * 3 + 1], p[t[i + k] * 3 + 2]]);
      v += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    }
    return v;
  };
  // A cube with a cone-shaped hole whose top just touches one side of the cube's top, at (10, 0, 20).
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [] });
  const cone = await run('prim', { kind: 'cone', p: { dia: 20, top: 8, h: 20 }, steps: [{ t: [6, 0, 0] }] });
  const solid = await run('bool', { op: 'cut', keys: [box.key, cone.key] });
  for (const y of [10, -10]) {
    const corner = [10, y, 20];
    const prep = cornerPreview(solid, [corner], await run('cornerFollow', { key: solid.key, corners: [corner] }));
    // Along the side that the hole touches, and out from it: a whole solid, every face of it drawn.
    // An edge made anew was given a corner of its own at the touch, where the hole's edge has
    // the kernel's: the top was then no face, and on one side of the touch every move was refused.
    for (const by of [[0, 0.5, 0], [0, -0.5, 0], [0.5, 0, 0], [1, 1, 0]]) {
      const made = await run('moveCorners', { key: solid.key, corners: [corner], by, list: false });
      close(made.volume, await exact(made.key), 5e-3);
      const preview = previewMesh(prep, by);
      assert.equal(previewFolds(preview), false, `${corner} by ${by}`);
      close(drawn(preview), drawn(made), 2);
    }
    // In toward the hole, the side swings over it beside the touch: by a few thousandths of a
    // millimeter, which the kernel's own check of the face let by on one side.
    await assert.rejects(run('moveCorners', { key: solid.key, corners: [corner], by: [-0.5, 0, 0], list: false }), /CORNER_FOLD/, `${corner}`);
    assert.equal(previewFolds(previewMesh(prep, [-0.5, 0, 0])), true);
    // Lifted, the top would have to bend along a crease from the touch, which nothing but the
    // side itself leaves without crossing the hole: stiff. On one side the solid was made with
    // its top not drawn, a third of its volume gone from the picture.
    for (const by of [[0, 0, 0.5], [2, 0, 2]]) {
      await assert.rejects(run('moveCorners', { key: solid.key, corners: [corner], by, list: false }), /CORNER_STIFF/, `${corner} by ${by}`);
      assert.equal(previewFolds(previewMesh(prep, by)), true, `${corner} by ${by}`);
    }
  }
});

kernelTest('a corner moves beside a side too wavy for a smooth curve to follow, which stays as it is', async () => {
  const drawn = ({ faceGroups: g }) => { for (let f = 0; f < g.length / 2; f++) assert.ok(g[f * 2 + 1] > 0, `face ${f} is not drawn`); };
  // A slab 5 high: three straight sides and one that waves, drawn through 241 points.
  const wavy = (waves) => {
    const wave = Array.from({ length: 241 }, (_, i) => [20 - i / 6, 8 + 1.5 * Math.sin((i / 240) * Math.PI * 2 * waves)]);
    return run('extrude', { profile: { kind: 'free', pts: [[-20, -10], [20, -10], ...wave], runs: [[2, 242]] }, plane: FLAT, dist: 5 });
  };
  // Twelve and a half waves, which no curve of the spans a moving edge is read in follows. Its
  // ends are offered as no corners; the two away from it move, the wave staying as it is. Every
  // such move was refused as stiff, for an edge that did not move.
  const slab = await wavy(12.5);
  close(slab.volume, 5 * (720 + (1.5 * 40) / (12.5 * Math.PI)), 0.5);
  const corners = await run('corners', { key: slab.key });
  assert.equal(corners.length, 4);
  for (const corner of [[-20, -10, 5], [20, -10, 5]]) {
    for (const by of [[1, 1, 0], [0, 0, 2], [-2, -1, 1.5]]) {
      const made = await run('moveCorners', { key: slab.key, corners: [corner], by });
      drawn(made);
      assert.ok(Math.abs(made.volume - slab.volume) > 10 && Math.abs(made.volume - slab.volume) < 300, `${corner} by ${by}: ${made.volume}`);
      // And back again: the slab it was.
      const back = await run('moveCorners', { key: made.key, corners: [corner.map((x, k) => x + by[k])], by: by.map((x) => -x) });
      drawn(back);
      close(back.volume, slab.volume, 0.05);
    }
  }
  // Twelve whole waves cross the straight line between their ends at each quarter of its length,
  // where alone an edge was asked whether it is straight: taken for a line, the side was made
  // one, and the faces no longer closed.
  const even = await wavy(12);
  const made = await run('moveCorners', { key: even.key, corners: [[-20, -10, 5]], by: [1, 1, 0], list: false });
  drawn(made);
  assert.ok(even.volume - made.volume > 10 && even.volume - made.volume < 300, `${made.volume}`);
});

kernelTest('three corners of a wedge move, twisting two of its sides, and it stays closed', async () => {
  // The kernel's loft joined one twisted side corner to corner across it, and the solid was open.
  const wedge = await run('prim', { kind: 'prism', p: { sides: 3, dia: 20, h: 8 }, steps: [] });
  const corners = await run('corners', { key: wedge.key });
  const at = (p) => corners.find((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 0.1);
  const moved = await run('moveCorners', { key: wedge.key, corners: [[8.7, -5, 8], [0, 10, 0], [-8.7, -5, 0]].map(at), by: [1, 8, 0] });
  // A sideways shear of the whole: the same volume, half the base's area times its height.
  const base = (3 * Math.sqrt(3) * 100) / 4;
  close(moved.volume, base * 8, 1e-2);
});

kernelTest('copies opened from their texts stand on one solid: only the first is meshed', async () => {
  const gear = await run('prim', { kind: 'gear', p: { teeth: 12, module: 2, h: 8, bore: 5 }, steps: [{ t: [-15, 5, 0] }] });
  const slid = await run('place', { key: gear.key, steps: [{ t: [40, 0, 0] }] });
  const turned = await run('place', { key: slid.key, steps: [{ r: { angle: 90, axis: [0, 0, 1], center: [0, 0, 0] } }, { t: [0, 30, 6] }] });
  const tipped = await run('place', { key: gear.key, steps: [{ r: { angle: 37, axis: [1, 1, 0], center: [3, 4, 5] } }] });
  const flipped = await run('xform', { key: gear.key, steps: [{ m: { normal: [1, 0, 0], origin: [0, 0, 0] } }] });
  const other = await run('prim', { kind: 'gear', p: { teeth: 13, module: 2, h: 8, bore: 5 }, steps: [{ t: [-15, 5, 0] }] });
  const keys = [slid.key, gear.key, turned.key, flipped.key, tipped.key, other.key];
  const texts = await run('brep', { keys });
  const anew = await run('load', { breps: texts });
  const faces = async () => { const made = await run('stats', {}); return made.drawn + made.meshed; };
  const before = await faces();
  const opened = await run('load', { breps: texts, twins: true });
  const after = await faces();
  // The first of the solid in the list is meshed; the mirrored one and the other gear are solids of their own.
  assert.deepEqual(opened.map((mesh) => mesh.twin ?? null), [null, 0, 0, null, 0, null]);
  // As many faces were made as for those three alone.
  await run('load', { breps: [texts[0], texts[3], texts[5]] });
  assert.equal(after - before, (await faces()) - after);
  for (const [i, mesh] of opened.entries()) {
    // Its box is the one it has when meshed anew.
    for (let k = 0; k < 6; k++) close(mesh.bbox[k] + 1000, anew[i].bbox[k] + 1000, 1e-9);
    if (mesh.twin == null) continue;
    // The move given takes the first one's points to this one's.
    const [from, to, m] = [anew[mesh.twin], anew[i], mesh.m];
    assert.equal(from.positions.length, to.positions.length);
    for (let v = 0; v < from.positions.length; v += 3) {
      const [x, y, z] = from.positions.subarray(v, v + 3);
      for (let r = 0; r < 3; r++) assert.ok(Math.abs(m[4 * r] * x + m[4 * r + 1] * y + m[4 * r + 2] * z + m[4 * r + 3] - to.positions[v + r]) < 1e-4);
    }
  }
  // Saved again, each is the solid it was: the same text gives the same box and volume.
  const again = await run('load', { breps: await run('brep', { keys: opened.map((mesh) => mesh.key) }) });
  for (const [i, mesh] of again.entries()) {
    close(mesh.volume, anew[i].volume, 1e-9);
    for (let k = 0; k < 6; k++) close(mesh.bbox[k] + 1000, anew[i].bbox[k] + 1000, 1e-9);
  }
  // A copy can be worked on like any solid: its top pulled up.
  const top = Array.from({ length: anew[0].faceGroups.length / 2 }, (_, f) => f).find((f) => anew[0].facePlanar[f] && anew[0].normals[anew[0].indices[anew[0].faceGroups[f * 2]] * 3 + 2] > 0.9);
  const pulled = await run('pushPull', { key: opened[1].key, face: top, n: [0, 0, 1], dist: 2 });
  close(pulled.volume, anew[1].volume * (10 / 8), 1e-6);
});

kernelTest('a twisted pull of a tilted face goes the distance asked, about the middle in its plane', async () => {
  // A three-sided block tipped over: the middle of the box round its top's outline is off the top's plane.
  const block = await run('extrude', { profile: { kind: 'poly', pts: [[0, 0], [30, 0], [0, 18]] }, plane: FLAT, dist: 10 });
  const tipped = await run('xform', { key: block.key, steps: [{ r: { angle: 35, axis: [1, 0, 0], center: [0, 0, 0] } }, { r: { angle: 20, axis: [0, 1, 0], center: [0, 0, 0] } }] });
  const faces = Array.from({ length: tipped.faceGroups.length / 2 }, (_, f) => f).filter((f) => tipped.facePlanar[f]);
  // The top: the flat three-sided face whose normal has the most of +z.
  const normalOf = (f) => { const i = tipped.indices[tipped.faceGroups[f * 2]] * 3; return [tipped.normals[i], tipped.normals[i + 1], tipped.normals[i + 2]]; };
  const top = faces.reduce((best, f) => (normalOf(f)[2] > normalOf(best)[2] ? f : best));
  const up = normalOf(top);
  assert.ok(up[2] > 0.5);
  const reach = (mesh) => { let most = -Infinity; for (let i = 0; i < mesh.positions.length; i += 3) most = Math.max(most, mesh.positions[i] * up[0] + mesh.positions[i + 1] * up[1] + mesh.positions[i + 2] * up[2]); return most; };
  const pulled = await run('pushPull', { key: tipped.key, face: top, n: up, dist: 6, twist: 40 });
  close(reach(pulled) - reach(tipped), 6, 1e-3);
  close(pulled.volume - tipped.volume, 270 * 6, 2e-2);
});

kernelTest('a twist too tight for its height is refused', async () => {
  const prim = (kind, p) => run('prim', { kind, p, steps: [] });
  // A plate 2 mm thick twisted twice round is nothing to print, and took minutes to export.
  await assert.rejects(prim('box', { w: 100, d: 100, h: 2, twist: 720 }), /TWIST_STEEP/);
  const box = await prim('box', { w: 20, d: 20, h: 20 });
  const top = Array.from({ length: box.faceGroups.length / 2 }, (_, f) => f).find((f) => box.facePlanar[f] && box.normals[box.indices[box.faceGroups[f * 2]] * 3 + 2] > 0.9);
  await assert.rejects(run('pushPull', { key: box.key, face: top, n: [0, 0, 1], dist: 0.05, twist: 720 }), /TWIST_STEEP/);
  // The same twists over a height that carries them are made.
  close((await prim('box', { w: 20, d: 20, h: 20, twist: 720 })).volume, 8000, 1e-2);
});

kernelTest('a painted face keeps its color when pulled or domed beside faces that run close to it', async () => {
  const { carryFaceColors } = await import('../js/geom.js');
  const RED = '#ff0000';
  // A flat face on the side of a gear's tooth, pulled out: the flank beside it runs into where it was.
  const gear = await run('prim', { kind: 'gear', p: { teeth: 12, module: 2, h: 8, bore: 5 }, steps: [] });
  const info = (mesh, f) => { const i = mesh.indices[mesh.faceGroups[f * 2]] * 3; return { n: [mesh.normals[i], mesh.normals[i + 1], mesh.normals[i + 2]], at: [mesh.positions[i], mesh.positions[i + 1], mesh.positions[i + 2]] }; };
  const count = (mesh) => mesh.faceGroups.length / 2;
  const land = Array.from({ length: count(gear) }, (_, f) => f).find((f) => gear.facePlanar[f] && Math.abs(info(gear, f).n[2]) < 0.1);
  const was = info(gear, land);
  for (const dist of [2, -0.5]) {
    const next = await run('pushPull', { key: gear.key, face: land, n: was.n, dist });
    const colors = carryFaceColors([{ mesh: gear, colors: { [land]: RED } }], next) || {};
    const moved = Object.keys(colors).map(Number).filter((f) => next.facePlanar[f] && G.dot(info(next, f).n, was.n) > 0.999 && Math.abs(G.dot(G.sub(info(next, f).at, was.at), was.n) - dist) < 1e-3);
    assert.equal(moved.length, 1, `pulled ${dist}: ${JSON.stringify(colors)}`);
  }
  // A box's top domed: every face of the dome takes the top's color, and no side does.
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 10 }, steps: [] });
  const top = Array.from({ length: count(box) }, (_, f) => f).find((f) => box.facePlanar[f] && info(box, f).n[2] > 0.9);
  for (const height of [3, 10]) {
    const domed = await run('dome', { key: box.key, face: top, n: [0, 0, 1], height, top: null });
    const colors = carryFaceColors([{ mesh: box, colors: { [top]: RED } }], domed) || {};
    const curved = Array.from({ length: count(domed) }, (_, f) => f).filter((f) => !domed.facePlanar[f]);
    assert.ok(curved.length >= 1);
    assert.deepEqual(Object.keys(colors).map(Number).sort((a, b) => a - b), curved, `dome ${height}`);
  }
});

kernelTest('a twisted pull of a gear sews the piece on, unless something stands before the face', async () => {
  const { carryFaceColors } = await import('../js/geom.js');
  const gear = await run('prim', { kind: 'gear', p: { teeth: 14, module: 2, h: 8, bore: 5 }, steps: [] });
  const kept = await run('brep', { keys: [gear.key] });
  const topOf = (m) => Array.from({ length: m.faceGroups.length / 2 }, (_, f) => f)
    .filter((f) => m.facePlanar[f] && m.normals[m.indices[m.faceGroups[f * 2]] * 3 + 2] > 0.9).sort((a, b) => m.faceGroups[b * 2 + 1] - m.faceGroups[a * 2 + 1])[0];
  const pull = { key: gear.key, face: topOf(gear), n: [0, 0, 1], dist: 8 };
  const turned = await run('pushPull', { ...pull, twist: 40 });
  close(turned.volume, gear.volume * 2, 5e-3);
  close(turned.bbox[5], 16);
  // A side for each of the gear's own, and a top: the bottom and the sides there were stay.
  assert.equal(turned.faceGroups.length / 2, (gear.faceGroups.length / 2 - 2) * 2 + 2);
  // A painted end and side keep their colors.
  const side = gear.facePlanar.findIndex((flat, f) => !flat && f !== pull.face);
  const painted = Object.values(carryFaceColors([{ mesh: gear, colors: { [pull.face]: '#ff0000', [side]: '#0000ff' } }], turned));
  assert.ok(painted.includes('#ff0000') && painted.includes('#0000ff'), `${painted}`);
  // The gear pulled from, which Undo goes back to, is as it was.
  assert.deepEqual(await run('brep', { keys: [gear.key] }), kept);
  const [opened] = await run('load', { breps: await run('brep', { keys: [turned.key] }) });
  close(opened.volume, turned.volume, 1e-4);
  const block = await run('prim', { kind: 'box', p: { w: 60, d: 60, h: 12 }, steps: [] });
  close((await run('bool', { op: 'cut', keys: [turned.key, block.key] })).volume, gear.volume / 2, 1e-2);
  // A post through the twisted piece's way: the two are joined, not counted twice.
  const post = await run('prim', { kind: 'box', p: { w: 3, d: 3, h: 20 }, steps: [{ t: [9, 0, 0] }] });
  const both = await run('bool', { op: 'fuse', keys: [gear.key, post.key] });
  const round = await run('pushPull', { key: both.key, face: topOf(both), n: [0, 0, 1], dist: 8, twist: 40 });
  assert.ok(round.volume < both.volume + gear.volume - 30, `${round.volume}`);
});

kernelTest('a face whose sides are twisted is told apart, so that it is not pushed in', async () => {
  const flats = (m) => Array.from({ length: m.faceGroups.length / 2 }, (_, f) => f).filter((f) => m.facePlanar[f])
    .map((f) => { const v = m.indices[m.faceGroups[f * 2]] * 3; return { f, n: [...m.normals.slice(v, v + 3)], z: m.positions[v + 2] }; });
  const top = (m) => flats(m).filter((one) => one.n[2] > 0.9).sort((a, b) => b.z - a.z)[0];
  const bottom = (m) => flats(m).find((one) => one.n[2] < -0.9);
  const twisted = async (m, { f, n }) => (await run('wallBehind', { key: m.key, mesh: m, face: f, n, straightCap: false })).twisted;
  const prim = (kind, p) => run('prim', { kind, p, steps: [] });
  const box = await prim('box', { w: 20, d: 20, h: 10 });
  const pulled = await run('pushPull', { key: box.key, face: top(box).f, n: [0, 0, 1], dist: 10, twist: 45 });
  // Its top, but not its bottom, which stands on the box's own straight sides.
  assert.deepEqual([await twisted(pulled, top(pulled)), await twisted(pulled, bottom(pulled))], [true, false]);
  for (const solid of [await prim('prism', { sides: 6, dia: 20, h: 30, twist: 60 }), await prim('box', { w: 20, d: 20, h: 20, twist: 5 }),
    await run('extrude', { profile: rect(0, 0, 20, 12), plane: FLAT, dist: 20, twist: 60 })]) {
    assert.deepEqual([await twisted(solid, top(solid)), await twisted(solid, bottom(solid))], [true, true]);
  }
  // Sides that lean one way, or are flat or round, are not twisted; nor is a spring's wire at its end.
  const slanted = [await run('split', { key: (await prim('cylinder', { dia: 20, h: 30 })).key, o: [0, 0, 15], n: [0.4, 0, 1] })].flat()[0];
  for (const solid of [box, await prim('cone', { dia: 20, top: 8, h: 20 }), await prim('gear', { teeth: 12, module: 2, h: 8, bore: 5 }), slanted,
    await prim('loft', { a: { profile: circle(0, 0, 12) }, b: { profile: circle(0, 0, 6) }, h: 15, smooth: true }), await prim('coil', { dia: 20, wire: 2, pitch: 5, turns: 3 })]) {
    for (const flat of flats(solid)) assert.equal(await twisted(solid, flat), false);
  }
});

kernelTest('the gap between round faces is that of the surfaces, not of the facets they are drawn with', async () => {
  const at = (kind, p, t) => run('prim', { kind, p, steps: [{ t }] });
  const exact = async (a, b) => {
    const gap = meshGaps([a], [b]).find((g) => g.axis === 0);
    const [mine, theirs] = gapFaces(gap, [a], [b], 0.25);
    return run('slideGap', { key: a.key, other: b.key, mine, theirs, axis: 0, way: gap.way, most: gap.value + 0.25 });
  };
  const near = (got, want) => assert.ok(Math.abs(got - want) < 1e-6, `${got} is not ${want}`);
  const post = await at('cylinder', { dia: 20, h: 20 }, [0, 0, 0]);
  near(await exact(post, await at('cylinder', { dia: 20, h: 20 }, [35, 0, 0])), 15);
  near(await exact(post, await at('cylinder', { dia: 20, h: 20 }, [-35, 10, 0])), 35 - Math.sqrt(300));
  const round = await at('sphere', { dia: 20 }, [0, 0, 0]);
  near(await exact(round, await at('sphere', { dia: 20 }, [35, 18, 0])), 35 - Math.sqrt(76)); // only just beside each other
  near(await exact(round, await at('box', { w: 20, d: 20, h: 20 }, [35, 0, 0])), 15);
});

kernelTest('the walls of a drilled post with facets outside are as thick beside the hole as anywhere', async () => {
  const post = await run('prim', { kind: 'cylinder', p: { dia: 24, h: 40 }, steps: [] });
  const bar = await run('prim', { kind: 'cylinder', p: { dia: 10, h: 60 }, steps: [{ t: [0, 0, -30] }, { r: { angle: 90, axis: [1, 0, 0], center: [0, 0, 0] } }, { t: [0, 0, 20] }] });
  const solid = await run('bool', { op: 'cut', keys: [post.key, bar.key] });
  const [brep] = await run('brep', { keys: [solid.key] });
  const outside = [...solid.facePlanar.keys()].filter((f) => !solid.facePlanar[f]).reduce((a, b) => (solid.faceGroups[2 * b + 1] > solid.faceGroups[2 * a + 1] ? b : a));
  const low = await run('prim', { kind: 'lowpoly', p: { brep, only: { [outside]: null } }, steps: [] });
  const open = [...low.facePlanar.keys()].find((f) => low.facePlanar[f] && low.normals[3 * low.indices[low.faceGroups[2 * f]] + 2] > 0.99 && low.positions[3 * low.indices[low.faceGroups[2 * f]] + 2] > 39.9);
  const part = { brep, only: low.patches, k: 1, steps: [], from: low.from };
  const [walls] = await run('load', { breps: [await run('hollowBrep', { key: low.key, face: open, wall: 2, facets: 'whole', part })] });
  // From points all along the sides of the triangles inside, to the surface outside.
  const at = (m, i) => Array.from(m.positions.slice(3 * i, 3 * i + 3));
  const outer = Array.from({ length: low.indices.length / 3 }, (_, t) => [0, 1, 2].map((k) => at(low, low.indices[3 * t + k]))).filter((t) => t.some((p) => p[2] < 39.9));
  const onOuter = (p) => Math.min(...outer.map((t) => G.len(G.sub(p, onTriangle(p, ...t)))));
  let least = Infinity;
  for (let t = 0; t < walls.indices.length; t += 9) {
    const corners = [0, 1, 2].map((k) => at(walls, walls.indices[t + k]));
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) for (let n = 0; n < 5; n++) {
      const p = corners[a].map((value, k) => value + (n / 5) * (corners[b][k] - value));
      if (p[2] > 37) continue; // the opening
      const d = onOuter(p);
      if (d > 0.02) least = Math.min(least, d);
    }
  }
  assert.ok(least > 1.85, `${least} mm for walls of 2 mm`);
});

kernelTest('a low-poly solid with a curve in a strip is made a shell, and has the number of faces asked for', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 40, d: 30, h: 20 }, steps: [] });
  const bar = await run('prim', { kind: 'cylinder', p: { dia: 24, h: 40 }, steps: [{ t: [12, 15, -5] }] });
  const notched = await run('bool', { op: 'cut', keys: [box.key, bar.key] });
  const edged = await run('fillet', { key: box.key, edges: [0], radius: 5 });
  for (const solid of [notched, edged]) {
    const [brep] = await run('brep', { keys: [solid.key] });
    for (const detail of [20, 47, 150, 400]) {
      const low = await run('prim', { kind: 'lowpoly', p: { brep, detail }, steps: [] });
      assert.equal(low.facePlanar.length, detail);
      await freed(low);
    }
    const low = await run('prim', { kind: 'lowpoly', p: { brep, detail: 47 }, steps: [] });
    const open = [...low.facePlanar.keys()].find((f) => low.normals[3 * low.indices[low.faceGroups[2 * f]] + 2] > 0.99 && low.positions[3 * low.indices[low.faceGroups[2 * f]] + 2] > 19.9);
    for (const wall of [0.6, 2]) {
      const [walls] = await run('load', { breps: [await run('hollowBrep', { key: low.key, face: open, wall, facets: 'whole' })] });
      assert.ok(walls.volume > 0 && walls.volume < 0.5 * low.volume);
      assert.ok(thinnestWall(low, walls, wall) > 0.95 * wall);
    }
  }
});

kernelTest('one face has the number of facets asked for where rounds meet, on a dome and beside a merge', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 40, d: 30, h: 20 }, steps: [] });
  const soft = await run('fillet', { key: box.key, edges: [...Array(box.edgeGroups.length / 2).keys()].slice(0, 8), radius: 4 });
  const top = [...box.facePlanar.keys()].find((f) => box.normals[3 * box.indices[box.faceGroups[2 * f]] + 2] > 0.99);
  const dome = await run('dome', { key: box.key, face: top, n: [0, 0, 1], height: 6, top: null });
  for (const solid of [soft, dome]) {
    const [brep] = await run('brep', { keys: [solid.key] });
    const size = (f) => solid.faceGroups[2 * f + 1];
    const face = [...solid.facePlanar.keys()].filter((f) => !solid.facePlanar[f]).reduce((a, b) => (size(b) > size(a) ? b : a));
    for (const count of [27, 60, 100, 123]) {
      const low = await run('prim', { kind: 'lowpoly', p: { brep, only: { [face]: count } }, steps: [] });
      assert.equal(low.facets[face], count);
      await freed(low);
    }
  }
});

kernelTest('a flat face beside round ones is pushed in by as much as it should be, and the box of a cut ball is its own', async () => {
  const flatOf = (m) => [...m.facePlanar.keys()].filter((f) => m.facePlanar[f]).map((f) => ({ f, n: Array.from(m.normals.slice(3 * m.indices[m.faceGroups[2 * f]], 3 * m.indices[m.faceGroups[2 * f]] + 3)) }));
  // Half a ring, its ends pushed in: each end takes off a stub of its own cross-section.
  const ring = await run('prim', { kind: 'torus', p: { dia: 30, tube: 8 }, steps: [] });
  const [half] = await run('split', { key: ring.key, o: [0, 0, 0], n: [1, 0, 0] });
  for (const { f, n } of flatOf(half)) {
    const pushed = await run('pushPull', { key: half.key, face: f, n, dist: -2 });
    close(half.volume - pushed.volume, Math.PI * 4 ** 2 * 2, 0.03);
  }
  // A post cut on a slant: its slanted face pushed in takes off a slice, though not all of its area
  // times the push, since the face goes in along its own way and partly out through the round side.
  // Before, it took off nothing, or was refused.
  const post = await run('prim', { kind: 'cylinder', p: { dia: 20, h: 20 }, steps: [] });
  for (const slant of await run('split', { key: post.key, o: [0, 0, 10], n: [0.6, 0, 0.8] })) {
    const cut = flatOf(slant).find(({ n }) => Math.abs(n[0]) > 0.5);
    const taken = slant.volume - (await run('pushPull', { key: slant.key, face: cut.f, n: cut.n, dist: -2 })).volume;
    assert.ok(taken > 0.9 * (Math.PI * 100 / 0.8) * 2 && taken < (Math.PI * 100 / 0.8) * 2, `${taken}`);
  }
  // A block less a ball: its box reaches only as far as the block does.
  const block = await run('prim', { kind: 'box', p: { w: 40, d: 30, h: 20 }, steps: [] });
  const ball = await run('prim', { kind: 'sphere', p: { dia: 24 }, steps: [{ t: [16, 10, -5] }] });
  const less = await run('bool', { op: 'cut', keys: [block.key, ball.key] });
  assert.deepEqual(less.bbox.map((v) => +v.toFixed(3)), block.bbox.map((v) => +v.toFixed(3)));
});

kernelTest('a loft from a round face, a stretch beside a step and a round too large are quick and right', async () => {
  const post = await run('prim', { kind: 'cylinder', p: { dia: 12.7, h: 20 }, steps: [] });
  const bottom = [...post.facePlanar.keys()].find((f) => post.facePlanar[f] && post.normals[3 * post.indices[post.faceGroups[2 * f]] + 2] < -0.99);
  let start = performance.now();
  const lofted = await run('loftFace', { key: post.key, face: bottom, profile: { kind: 'rect', cx: 0, cy: 0, w: 2.4, h: 12.7 }, h: 10, plane: { o: [0, 0, -10], x: [1, 0, 0], n: [0, 0, -1] } }).catch((error) => error);
  if (!(lofted instanceof Error)) assert.ok(lofted.volume > post.volume && performance.now() - start < 2000, `${performance.now() - start} ms`);
  // A block with a post on it, made shorter: the post gives, as the block has room for nothing.
  const block = await run('prim', { kind: 'box', p: { w: 40, d: 40, h: 15 }, steps: [{ t: [0, 0, 0] }] });
  const stem = await run('prim', { kind: 'cylinder', p: { dia: 10, h: 20 }, steps: [{ t: [0, 0, 15] }] });
  const both = await run('bool', { op: 'fuse', keys: [block.key, stem.key] });
  const at = stretchAt(both, 2, -15);
  const shorter = await run('stretch', { key: both.key, frame: null, axis: 2, at, by: -15, keepBottom: true });
  close(shorter.volume, 40 * 40 * 15 + Math.PI * 25 * 5);
  // A post with a hole, stretched, is one piece of round side as before: no rings where it was cut.
  const hole = await run('prim', { kind: 'cylinder', p: { dia: 4, h: 40 }, steps: [{ t: [0, 0, -5] }] });
  const tube = await run('bool', { op: 'cut', keys: [post.key, hole.key] });
  const longer = await run('stretch', { key: tube.key, frame: null, axis: 2, at: stretchAt(tube, 2, 3), by: 3, keepBottom: true });
  assert.equal(longer.faceGroups.length, tube.faceGroups.length);
  // An eight-sided cone rounded all over far too much is refused at once.
  const cup = await run('prim', { kind: 'prism', p: { sides: 8, dia: 13.6, top: 26.8, h: 10.3 }, steps: [] });
  start = performance.now();
  await assert.rejects(run('fillet', { key: cup.key, edges: [...Array(cup.edgeGroups.length / 2).keys()], radius: 6.8, chamfer: false }), /ROUND_TOO_LARGE/);
  assert.ok(performance.now() - start < 1000);
  await run('fillet', { key: cup.key, edges: [...Array(cup.edgeGroups.length / 2).keys()], radius: 4.5, chamfer: false });
});

kernelTest('a face made low poly keeps its facets when a face beside it is made low poly too', async () => {
  // Two rounded edges that meet at a corner: their strips share corners, which the two faces have a
  // millionth of a millimeter apart; joined, a strip of one was no longer flat and had a facet more.
  const box = await run('prim', { kind: 'box', p: { w: 40, d: 30, h: 20 }, steps: [] });
  const solid = await run('fillet', { key: box.key, edges: [5, 7, 8, 11], radius: 2.708294034 });
  const [brep] = await run('brep', { keys: [solid.key] });
  let only = {};
  let before = null;
  for (const face of [5, 8, 7, 2]) {
    const low = await run('prim', { kind: 'lowpoly', p: { brep, k: 1, only: { ...only, [face]: null } }, steps: [] });
    if (before) for (const [one, count] of Object.entries(before.facets)) assert.equal(low.facets[one], count, `face ${one} after face ${face}`);
    only = low.patches;
    before = low;
  }
});

// What two solids share is known here from the four results together: what each cut leaves, with what is
// shared, is the whole of it, and the two merged are both less what they share.
async function sharing(a, b, want) {
  const made = {};
  for (const [name, op, keys] of [['fuse', 'fuse', [a, b]], ['cut', 'cut', [a, b]], ['back', 'cut', [b, a]], ['both', 'intersect', [a, b]]]) {
    const mesh = await run('bool', { op, keys: keys.map((one) => one.key) });
    made[name] = mesh.volume;
    const [fine] = await run('fine', { keys: [mesh.key] });
    assert.equal(fine.open || 0, 0, `${name} has a gap`);
    await freed(mesh);
  }
  close(made.both, want, 0.01);
  close(made.cut, a.volume - want, 0.01);
  close(made.back, b.volume - want, 0.01);
  close(made.fuse, a.volume + b.volume - want, 0.01);
}
const moved = (t) => ({ t });

kernelTest('a merge, a cut or an intersection the engine gets wrong and calls sound is made another way', async () => {
  // Left to itself, the engine kept 5,723 mm³ of a loft that this block cuts to 5,000, and found nothing shared.
  const loft = await run('prim', { kind: 'loft', p: { a: { profile: rect(0, 0, 20, 12) }, b: { profile: circle(0, 0, 8) }, h: 28 }, steps: [] });
  const block = await run('prim', { kind: 'box', p: { w: 14, d: 32, h: 38 }, steps: [moved([12, 10, 0])] });
  await sharing(loft, block, 1207);
  // A gear through a cone was said not to touch it, though they share 727 mm³.
  const cone = await run('prim', { kind: 'cylinder', p: { dia: 22, top: 0, h: 24 }, steps: [] });
  const gear = await run('prim', { kind: 'gear', p: { teeth: 10, module: 2, h: 6, bore: 5 }, steps: [moved([0, 2, 6])] });
  await sharing(cone, gear, 727);
  // A cone on the bed inside a block rounded all over: the cut of it by the block took away nothing.
  const plain = await run('prim', { kind: 'box', p: { w: 20, d: 24, h: 16 }, steps: [] });
  const small = await run('fillet', { key: plain.key, edges: [...Array(12).keys()], radius: 8, most: true });
  const round = await run('xform', { key: small.key, steps: [{ s: { k: 3, center: [0, 0, 0] } }] });
  const foot = await run('prim', { kind: 'cylinder', p: { dia: 27, top: 6, h: 13 }, steps: [] });
  await assert.doesNotReject(run('bool', { op: 'fuse', keys: [round.key, foot.key] }));
  const left = await run('bool', { op: 'cut', keys: [foot.key, round.key] });
  close(left.volume, 62.85, 0.02);
  // Objects that do not meet are still told so, gears too, whose sides are no exact shape.
  const far = await run('prim', { kind: 'gear', p: { teeth: 9, module: 2, h: 8, bore: 5 }, steps: [moved([13, 13, 13])] });
  for (const op of ['fuse', 'cut']) await assert.rejects(run('bool', { op, keys: [far.key, cone.key] }), /APART/);
});

kernelTest('a bar through both walls of a tube shares both crossings, and a thin bar along an edge is merged', async () => {
  // The engine left one of the two crossings out and called it sound, and what is shared is so little of the
  // box round it that half of it missing was let pass.
  const bar = await run('prim', { kind: 'sweep', p: { path: { profile: { kind: 'line', pts: [[0, 0], [10, -10], [20, -10], [40, 0], [60, 10], [80, 20]] } }, section: 'round', size: 4 }, steps: [] });
  for (const [x, y] of [[40, 2.894427], [41, 5], [37, 0]]) {
    const tube = await run('extrude', { profile: circle(0, 0, 20, 10), plane: { ...FLAT, o: [x, y, -2] }, dist: 30.5, wall: { t: 2, out: false } });
    const [both, left] = [await run('bool', { op: 'intersect', keys: [bar.key, tube.key] }), await run('bool', { op: 'cut', keys: [bar.key, tube.key] })];
    close(both.volume + left.volume, bar.volume, 5e-3);
  }
  // A bar 1 mm thick along the edges of a beveled cone was said not to touch it.
  const cone = await run('prim', { kind: 'cylinder', p: { dia: 20, h: 30, top: 5 }, steps: [] });
  const beveled = await run('fillet', { key: cone.key, edges: [2, 0], radius: 3, chamfer: true });
  const thin = await run('sweepAll', { key: beveled.key, edges: [3, 4], section: 'round', size: 1 });
  const keys = [beveled.key, thin.key];
  close((await run('bool', { op: 'fuse', keys })).volume, beveled.volume + thin.volume - (await run('bool', { op: 'intersect', keys })).volume, 1e-3);
});

kernelTest('a ring and a block or a post that rest on the bed are merged and cut wherever they cross', async () => {
  // The ring's outline touches the edge of the block's side at a point, and that side was left without triangles.
  for (const [kind, p, q, t] of [['box', { w: 40, d: 40, h: 15 }, { dia: 40, tube: 4 }, [-4, 3.5, 0]], ['box', { w: 30, d: 20, h: 15 }, { dia: 24, tube: 6 }, [3, 5, 0]], ['cylinder', { dia: 30, h: 10 }, { dia: 40, tube: 6 }, [9, 4.5, 0]]]) {
    const [a, b] = [await run('prim', { kind, p, steps: [] }), await run('prim', { kind: 'torus', p: q, steps: [{ t }] })];
    const keys = [a.key, b.key];
    const [whole, less, both] = [await run('bool', { op: 'fuse', keys }), await run('bool', { op: 'cut', keys }), await run('bool', { op: 'intersect', keys })];
    close(whole.volume + both.volume, a.volume + b.volume, 2e-3);
    close(less.volume + both.volume, a.volume, 2e-3);
    for (const mesh of await run('fine', { keys: [whole.key, less.key] })) assert.equal(openSides(mesh), 0);
  }
});

kernelTest('a wavy freehand solid is cut, merged and shared, though the kernel misjudges its volume', async () => {
  // The kernel's own volume of such a solid is some percent out, and not the same after a cut, which was refused for it.
  const wavy = (n, d, k) => ({ kind: 'free', pts: Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; const out = d + 2.2 * Math.sin(k * a) + 1.1 * Math.sin(2 * k * a + 1); return [out * Math.cos(a), 0.9 * out * Math.sin(a)]; }) });
  for (const [n, d, k] of [[20, 15, 5], [40, 26, 6], [60, 26, 9]]) {
    const solid = await run('extrude', { profile: wavy(n, d, k), plane: FLAT, dist: 10 });
    for (const [kind, p, steps, shared] of [['box', { w: 3, d: 3, h: 30 }, [{ t: [0, 0, -5] }], 90], ['cylinder', { dia: 12, h: 30 }, [{ t: [2, 1, -5] }], Math.PI * 360]]) {
      const post = await run('prim', { kind, p, steps });
      const keys = [solid.key, post.key];
      close((await run('bool', { op: 'cut', keys })).volume, solid.volume - shared, 3e-3);
      close((await run('bool', { op: 'fuse', keys })).volume, solid.volume + post.volume - shared, 3e-3);
      close((await run('bool', { op: 'intersect', keys })).volume, shared, 5e-3);
    }
    // What does not meet it still cuts nothing.
    const far = await run('prim', { kind: 'box', p: { w: 5, d: 5, h: 5 }, steps: [{ t: [d + 5, d + 5, 0] }] });
    await assert.rejects(run('bool', { op: 'cut', keys: [solid.key, far.key] }), /APART/);
  }
});

kernelTest('a flat face the engine leaves without triangles is drawn at another setting', async () => {
  // Two gears across each other: a face between two arcs that all but touch at its tip.
  const a = await run('prim', { kind: 'gear', p: { teeth: 9, module: 2, h: 8, bore: 5 }, steps: [{ r: { angle: 291.2164845317602, axis: [-0.685195725876838, 0.41974053625017405, 0.08858047099784017], center: [0, 0, 0] } }] });
  const b = await run('prim', { kind: 'gear', p: { teeth: 16, module: 2, h: 8, bore: 5 }, steps: [{r: {angle: 138.3480992540717, axis: [0.966339835897088, -0.25427974155172706, -0.5718554235063493], center: [0, 0, 0]}}] });
  await sharing(a, b, 950);
});

kernelTest('a merge or a cut leaves the shapes it was made from as they were', async () => {
  const plain = await run('prim', { kind: 'box', p: { w: 20, d: 24, h: 16 }, steps: [] });
  const round = await run('fillet', { key: plain.key, edges: [...Array(12).keys()], radius: 4, most: true });
  const cone = await run('prim', { kind: 'cylinder', p: { dia: 9, top: 2, h: 5 }, steps: [] });
  const before = await run('brep', { keys: [round.key, cone.key] });
  for (const op of ['fuse', 'cut', 'intersect']) await freed(await run('bool', { op, keys: [round.key, cone.key] }));
  assert.deepEqual(await run('brep', { keys: [round.key, cone.key] }), before);
});

kernelTest('a hole drawn where there is nothing to drill is refused, and not taken for a hole', async () => {
  const block = await run('prim', { kind: 'box', p: { w: 30, d: 30, h: 10 }, steps: [] });
  const post = await run('prim', { kind: 'cylinder', p: { dia: 16, h: 30 }, steps: [moved([0, 0, -10])] });
  const ring = await run('bool', { op: 'cut', keys: [block.key, post.key] });
  const where = { key: ring.key, plane: { o: [0, 0, 10], x: [1, 0, 0], n: [0, 0, 1] }, at: [0, 0], depth: 11 };
  await assert.rejects(run('hole', { ...where, dia: 4, head: 8 }), /FAILED/);
  await assert.rejects(run('threadHole', { ...where, thread: 6, wire: 0.8, pitch: 1, clear: 0.2 }), /FAILED/);
  close((await run('hole', { ...where, at: [11.5, 0], dia: 4, head: 0 })).volume, ring.volume - Math.PI * 4 * 10, 1e-4);
});

kernelTest('two rings, and two twisted posts that graze, are cut by one another either way', async () => {
  const wide = await run('prim', { kind: 'torus', p: { dia: 37, tube: 12 }, steps: [{ s: { k: 1.5, center: [0, 0, 0] } }] });
  const ring = await run('prim', { kind: 'torus', p: { dia: 37, tube: 12 }, steps: [moved([-9, -5, 6])] });
  const began = performance.now();
  await sharing(wide, ring, 7200);
  assert.ok(performance.now() - began < 60000); // one way of cutting them took the engine three minutes
  const post = (steps) => run('prim', { kind: 'box', p: { w: 11, d: 16, h: 29, twist: -60 }, steps });
  const [a, b] = [await post([]), await post([moved([-15, -10, -12])])];
  for (const keys of [[a.key, b.key], [b.key, a.key]]) close((await run('bool', { op: 'cut', keys })).volume, a.volume, 0.01);
  // One a tenth of the size, beside the other within the box round it: they do not meet, and it is said so.
  const small = await run('prim', { kind: 'box', p: { w: 19, d: 24, h: 31, twist: 45 }, steps: [{ s: { k: 0.1, center: [0, 0, 0] } }, moved([-3, 5, 1])] });
  const tall = await run('prim', { kind: 'box', p: { w: 19, d: 24, h: 31, twist: 45 }, steps: [{ r: { angle: 90, axis: [0, 1, 0], center: [0, 0, 0] } }] });
  await assert.rejects(run('bool', { op: 'cut', keys: [small.key, tall.key] }), /APART/);
});

kernelTest('a freehand section along edges that meet three at a corner does not hold the engine for minutes', async () => {
  const block = await run('prim', { kind: 'box', p: { w: 30, d: 30, h: 20 }, steps: [] });
  const post = await run('prim', { kind: 'cylinder', p: { dia: 20, h: 30 }, steps: [moved([0, 0, 8])] });
  const cut = await run('bool', { op: 'cut', keys: [block.key, post.key] });
  const began = performance.now();
  const frame = await run('sweepAll', { key: cut.key, edges: [5, 4, 11, 6], section: { profile: { kind: 'free', pts: [[1, 0], [0.4, 0.67], [-0.67, 0.67], [-1, -0.33], [0, -0.67]] } } });
  assert.ok(performance.now() - began < 60000);
  assert.equal(frame.swept, 4);
  const [fine] = await run('fine', { keys: [frame.key] });
  assert.equal(fine.open || 0, 0);
  close(frame.volume, 263.8, 0.01);
});

kernelTest('a face pulled out beside the creased side of a smooth loft is sewn on, its volume its area times the distance', async () => {
  const loft = await run('prim', { kind: 'loft', p: { a: { profile: rect(0, 0, 30, 24) }, b: { profile: rect(2, 0, 14, 18) }, h: 20, smooth: true }, steps: [] });
  const top = loft.facePlanar.findIndex((flat, f) => flat && loft.normals[3 * loft.indices[loft.faceGroups[2 * f]] + 2] > 0.5);
  const out = await run('pushPull', { key: loft.key, face: top, n: [0, 0, 1], dist: 5 });
  close(out.volume - loft.volume, 14 * 18 * 5, 0.01);
  close(out.bbox[5], 25);
});

const topOf = (mesh) => {
  const high = (f) => mesh.positions[3 * mesh.indices[mesh.faceGroups[2 * f]] + 2];
  return Array.from(mesh.facePlanar, (_, f) => f).filter((f) => mesh.facePlanar[f] && mesh.normals[3 * mesh.indices[mesh.faceGroups[2 * f]] + 2] > 0.99).reduce((best, f) => (high(f) > high(best) ? f : best));
};

kernelTest('a face with a hole through it, or rounded corners, is pulled on in one piece: no line round the hole, no edge in two', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 30, d: 20, h: 10 }, steps: [] });
  const post = await run('prim', { kind: 'cylinder', p: { dia: 8, h: 30 }, steps: [moved([0, 0, -5])] });
  const drilled = await run('bool', { op: 'cut', keys: [box.key, post.key] });
  const upright = Array.from({ length: 12 }, (_, e) => e).filter((e) => Math.abs(box.edgeLines[3 * box.edgeGroups[2 * e] + 2] - box.edgeLines[3 * box.edgeGroups[2 * e] + 5]) > 5);
  const rounded = await run('fillet', { key: box.key, edges: upright, radius: 3 });
  for (const mesh of [drilled, rounded]) {
    let now = mesh;
    for (let k = 1; k <= 2; k++) {
      now = await run('pushPull', { key: now.key, face: topOf(now), n: [0, 0, 1], dist: 5 });
      close(now.volume, mesh.volume * (1 + k / 2), 1e-6);
      assert.equal(now.facePlanar.length, mesh.facePlanar.length);
      assert.equal(now.edgeGroups.length, mesh.edgeGroups.length);
    }
    // The same by typing the length of an upright edge.
    const edge = Array.from({ length: mesh.edgeGroups.length / 2 }, (_, e) => e).find((e) => mesh.edgeGroups[2 * e + 1] === 2 && mesh.edgeFaces[2 * e + 1] >= 0 && Math.abs(mesh.edgeLines[3 * mesh.edgeGroups[2 * e] + 2] - mesh.edgeLines[3 * mesh.edgeGroups[2 * e] + 5]) > 5);
    const longer = await run('resizeEdge', { key: mesh.key, edge, value: 17 });
    close(longer.volume, mesh.volume * 1.7, 1e-6);
    assert.equal(longer.edgeGroups.length, mesh.edgeGroups.length);
  }
});

kernelTest('a smooth or twisted loft from a face adds all of the loft, and its mesh closes', async () => {
  const hexagon = await run('prim', { kind: 'prism', p: { sides: 6, dia: 30, h: 10 }, steps: [] });
  const round = await run('prim', { kind: 'cylinder', p: { dia: 24, h: 10 }, steps: [] });
  const block = await run('prim', { kind: 'box', p: { w: 20, d: 36, h: 10 }, steps: [] });
  const triangle = { kind: 'poly', pts: [[-5, -4], [6, -4], [0, 7]] };
  // The hexagon's came to 2,080 mm³ less than before the loft, and the round one's file had 31 gaps.
  for (const [base, top, h, twist, added] of [[hexagon, circle(0, 0, 4), 15, 0, 4033], [hexagon, circle(0, 0, 4), 6, 30, null], [round, triangle, 6, 30, 1373], [block, triangle, 15, 0, 4911], [round, rect(1, 0, 8, 5), 15, -90, 3144]]) {
    const made = await run('loftFace', { key: base.key, face: topOf(base), plane: { o: [0, 0, 10], x: [1, 0, 0], n: [0, 0, 1] }, b: { profile: top }, h, twist, smooth: true });
    if (added) close(made.volume - base.volume, added, 0.01);
    assert.ok(made.volume > base.volume);
    close(made.bbox[5], 10 + h);
    assert.equal((await run('fine', { keys: [made.key] }))[0].open || 0, 0);
  }
  // From the end of a smooth loft, whose outline is one curve of straight pieces.
  const loft = await run('prim', { kind: 'loft', p: { a: { profile: rect(0, 0, 30, 24) }, b: { profile: rect(2, 0, 14, 18) }, h: 14, smooth: true }, steps: [] });
  for (const twist of [0, 30]) {
    const made = await run('loftFace', { key: loft.key, face: topOf(loft), plane: { o: [2, 0, 14], x: [1, 0, 0], n: [0, 0, 1] }, b: { profile: rect(0, 0, 8, 5) }, h: 10, twist });
    assert.ok(made.volume > loft.volume + 900);
  }
});

// The thinnest wall of a shell and the thickest, from the triangles of an export alone: how far every point of
// its inside, those at the opening too, is from the outside of the solid it was made of, but for the flat face
// left open. A face of the shell is inside unless all of it is on the outside, or in the plane of the opening.
async function wallsOf(shell, solid, open, wall) {
  const [[made], [whole]] = [await run('fine', { keys: [shell.key], faces: true }), await run('fine', { keys: [solid.key], faces: true })];
  assert.equal(made.open || 0, 0);
  const triangles = (mesh, wanted) => Array.from({ length: mesh.indices.length / 3 }, (_, i) => i).filter(wanted)
    .map((i) => [0, 1, 2].map((k) => Array.from(mesh.positions.slice(3 * mesh.indices[3 * i + k], 3 * mesh.indices[3 * i + k] + 3))));
  const outside = triangles(whole, (i) => whole.faceOf[i] !== open);
  const [[a, b, c]] = triangles(whole, (i) => whole.faceOf[i] === open);
  const n = G.unit(G.cross(G.sub(b, a), G.sub(c, a)));
  const away = (p) => outside.reduce((least, corners) => Math.min(least, G.len(G.sub(p, onTriangle(p, ...corners)))), Infinity);
  let [thin, thick] = [Infinity, 0];
  for (const face of new Set(made.faceOf)) {
    const all = triangles(made, (i) => made.faceOf[i] === face);
    const corners = [...new Map(all.flat().map((p) => [p.map((v) => v.toFixed(4)).join(), p])).values()];
    if (corners.every((p) => Math.abs(G.dot(n, G.sub(p, a))) < 1e-3)) continue;
    if (corners.filter((_, i) => i % Math.ceil(corners.length / 20) === 0).every((p) => away(p) < Math.min(0.06, 0.3 * wall))) continue;
    const between = all.filter((_, i) => i % Math.ceil(all.length / 20) === 0).flatMap(([p, q, s]) => [[p, q], [q, s], [s, p]].map(([u, v]) => G.mul(G.add(u, v), 0.5)));
    for (const p of [...corners.filter((_, i) => i % Math.ceil(corners.length / 200) === 0), ...between]) {
      const d = away(p);
      [thin, thick] = [Math.min(thin, d), Math.max(thick, d)];
    }
  }
  return [thin, thick];
}

kernelTest('a box with a dome or a dish is hollowed, open below or at a side, its outside kept and its walls as thick as asked', async () => {
  const slope = (mesh, f) => mesh.normals[3 * mesh.indices[mesh.faceGroups[2 * f]] + 2];
  for (const [size, height, walls] of [[{ w: 30, d: 24, h: 14 }, 5, [0.6, 3, 5]], [{ w: 30, d: 24, h: 14 }, -4, [1]], [{ w: 50, d: 14, h: 12 }, 5, [1]]]) {
    const box = await run('prim', { kind: 'box', p: size, steps: [] });
    const domed = await run('dome', { key: box.key, face: topOf(box), n: [0, 0, 1], height });
    const flat = Array.from(domed.facePlanar, (_, f) => f).filter((f) => domed.facePlanar[f]);
    for (const face of [flat.find((f) => slope(domed, f) < -0.99), flat.find((f) => Math.abs(slope(domed, f)) < 0.01)]) {
      for (const wall of walls) {
        const began = performance.now();
        const brep = await run('hollowBrep', { key: domed.key, face, wall });
        assert.ok(performance.now() - began < 15000); // it took most of a minute to be refused
        const [shell] = await run('load', { breps: [brep] });
        const [thin, thick] = await wallsOf(shell, domed, face, wall);
        assert.ok(thin > wall - 0.03 && thick < 1.7 * wall + 0.5, `${thin} to ${thick} for ${wall}`);
        for (let k = 0; k < 6; k++) close(shell.bbox[k] + 100, domed.bbox[k] + 100, 1e-6);
        // The dome is still the four smooth faces it was.
        assert.ok(Array.from(shell.facePlanar).filter((one) => !one).length >= 4);
        const [again] = await run('load', { breps: await run('brep', { keys: [shell.key] }) });
        close(again.volume, shell.volume, 1e-6);
      }
    }
    // Walls that would leave no hollow, and an opening at one of the dome's own sides, are refused, and soon.
    const began = performance.now();
    await assert.rejects(run('hollowBrep', { key: domed.key, face: flat[0], wall: 13 }), /FAILED/);
    await assert.rejects(run('hollowBrep', { key: domed.key, face: domed.facePlanar.indexOf(0), wall: 1 }), /FAILED/);
    assert.ok(performance.now() - began < 15000);
  }
  // A domed cylinder is hollowed smooth, as before, open at the bottom or at the dome.
  const post = await run('prim', { kind: 'cylinder', p: { dia: 26, h: 14 }, steps: [] });
  const round = await run('dome', { key: post.key, face: topOf(post), n: [0, 0, 1], height: 5 });
  for (let face = 0; face < 3; face++) {
    if (round.facePlanar[face] === 0 && Math.abs(slope(round, face)) < 0.01) continue; // its side
    const [shell] = await run('load', { breps: [await run('hollowBrep', { key: round.key, face, wall: 2 })] });
    assert.equal(shell.facePlanar.length, 5);
  }
});

kernelTest('a low-poly solid is hollowed with walls as thick as asked at the opening too, beside facets nearly level with it', async () => {
  const slope = (mesh, f, k) => mesh.normals[3 * mesh.indices[mesh.faceGroups[2 * f]] + k];
  const box = await run('prim', { kind: 'box', p: { w: 30, d: 26, h: 20 }, steps: [] });
  const round = await run('fillet', { key: box.key, edges: [2], radius: 5, most: true });
  const small = await run('prim', { kind: 'box', p: { w: 30, d: 24, h: 14 }, steps: [] });
  const domed = await run('dome', { key: small.key, face: topOf(small), n: [0, 0, 1], height: 6 });
  for (const solid of [round, domed]) {
    const [brep] = await run('brep', { keys: [solid.key] });
    const curved = Array.from(solid.facePlanar, (_, f) => f).filter((f) => !solid.facePlanar[f]);
    // All of it low poly, all its curved faces, and one of them.
    for (const only of [null, curved, curved.slice(0, 1)]) {
      const low = await run('prim', { kind: 'lowpoly', p: only ? { brep, only: Object.fromEntries(only.map((f) => [f, null])) } : { brep, detail: 60 } });
      const how = only ? { facets: true, part: { brep, only: { ...low.patches }, k: 1, steps: [], from: low.from } } : { facets: true };
      const side = Array.from(low.facePlanar, (_, f) => f).find((f) => low.facePlanar[f] && slope(low, f, 1) > 0.999);
      const began = performance.now();
      const [shell] = await run('load', { breps: [await run('hollowBrep', { key: low.key, face: side, wall: 2, ...how })] });
      assert.ok(performance.now() - began < 15000); // one low-poly side of a dome took most of a minute
      const [thin, thick] = await wallsOf(shell, low, side, 2);
      assert.ok(thin > 1.97 && thick < 3.9, `${thin} to ${thick}`);
    }
  }
});

// Boxes given as [w, d, h, x, y, z], z where each one's foot is.
async function boxesAt(list) {
  const keys = [];
  for (const [w, d, h, x, y, z = 0] of list) {
    const box = await run('prim', { kind: 'box', p: { w, d, h }, steps: [] });
    keys.push((await run('xform', { key: box.key, steps: [{ t: [x, y, z - box.bbox[2]] }] })).key);
  }
  return keys;
}

kernelTest('boxes that overlap in thin strips merge and cut at once', async () => {
  const grid = (n, step) => Array.from({ length: n * n }, (_, i) => [20, 20, 20, (i % n) * step, Math.floor(i / n) * step]);
  for (const [n, step] of [[2, 18], [2, 15], [3, 18], [4, 18], [6, 18], [10, 16.3]]) {
    const whole = await run('bool', { op: 'fuse', keys: await boxesAt(grid(n, step)) });
    close(whole.volume, ((n - 1) * step + 20) ** 2 * 20, 1e-6);
    assert.equal(whole.faceGroups.length / 2, 6, `${n} by ${n}`);
  }
  // Each at its own height, where no two faces but the sides lie in one plane.
  const steps = await run('bool', { op: 'fuse', keys: await boxesAt([[20, 20, 20, -9, -9], [20, 20, 20, 9, -9, 3], [20, 20, 20, -9, 9, 5], [20, 20, 20, 9, 9, 8]]) });
  assert.ok(steps.volume > 28000 && steps.volume < 32000, `${steps.volume}`);
  // Slots that cross: 2 of 40 by 2 and one of 80 by 2, less the two places they cross, 6 mm deep.
  const slotted = await run('bool', { op: 'cut', keys: await boxesAt([[100, 60, 6, 0, 0], [2, 40, 20, -20, 0, -5], [2, 40, 20, 20, 0, -5], [80, 2, 20, 0, 0, -5]]) });
  close(slotted.volume, (6000 - 80 - 80 - 160 + 8) * 6, 1e-6);
});

kernelTest('an object with many small rounds is exported closed and true, with no more triangles than it needs', async () => {
  const holes = Array.from({ length: 25 }, (_, i) => [(i % 5) * 10 - 20, Math.floor(i / 5) * 10 - 20]);
  const plate = engine.makeBox([-30, -30, 0], [30, 30, 4]);
  const cut = holes.reduce((left, [x, y]) => left.cut(engine.makeCylinder(2.5, 10, [x, y, -3])), plate).fillet(0.5);
  const [{ key, volume, indices }] = await run('load', { breps: [cut.serialize()] });
  assert.ok(indices.length / 3 > 20000, `${indices.length / 3} shown`);
  const [mesh] = await run('fine', { keys: [key] });
  assert.equal(mesh.open || 0, 0);
  assert.equal(openSides(mesh), 0);
  assert.ok(mesh.indices.length / 3 < 150000, `${mesh.indices.length / 3} triangles`); // 425,000 before
  const p = mesh.positions;
  let six = 0;
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => Array.from(p.subarray(mesh.indices[i + k] * 3, mesh.indices[i + k] * 3 + 3)));
    six += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  close(six / 6, volume, 1e-3);
});

const HINGE = PRIM_DEFAULTS.hinge;
const leaves = async (p, steps = []) => {
  const leaf = (side) => run('prim', { kind: 'hinge', p: { ...HINGE, ...p, side }, steps });
  return [await leaf(0), await leaf(1)];
};
// How much two solids share: by the volumes, as nothing in common is an error.
const shared = async (a, b) => {
  try {
    return (await run('bool', { op: 'intersect', keys: [a.key, b.key] })).volume;
  } catch (error) {
    if (error.message !== 'EMPTY') throw error;
    return 0;
  }
};

kernelTest('the leaves of a hinge are clear of each other however far it is closed', async () => {
  for (const p of [{}, { thick: 2 }, { knuckles: 2, length: 15 }, { dia: 10, clear: 0.5, knuckles: 7, length: 90 }, { wall: true }, { wall: true, dia: 5, knuckles: 3, length: 25 }]) {
    const [a, b] = await leaves(p);
    const { r, up, reach } = hingeOf({ ...HINGE, ...p });
    assert.ok(Math.abs(a.bbox[2]) < 1e-3 || p.wall, 'it stands on the bed');
    if (!p.wall) {
      close(a.bbox[5], 2 * r);
      close(b.bbox[4], reach + HINGE.leaf);
      close(a.volume, (await run('prim', { kind: 'hinge', p: { ...HINGE, ...p, side: 0 }, steps: [] })).volume);
    }
    for (const angle of [0, 30, 90, 150, 180]) {
      // Turned up about the axis, leaf 1 comes over leaf 0.
      const turned = await run('xform', { key: b.key, steps: [{ r: { angle, axis: [1, 0, 0], center: [0, 0, up] } }] });
      const both = await shared(a, turned);
      assert.ok(both < 1e-3, `${JSON.stringify(p)} at ${angle} degrees: ${both}`);
    }
    // The cones hold them together: leaf 1 cannot be lifted off.
    const lifted = await run('xform', { key: b.key, steps: [{ t: [0, 0, 1] }] });
    assert.ok(await shared(a, lifted) > 0.05, JSON.stringify(p));
  }
  for (const p of [{ thick: 4 }, { knuckles: 20 }, { dia: 2, thick: 1 }, { clear: 0 }]) await assert.rejects(leaves(p), /BAD_HINGE/, JSON.stringify(p));
});

kernelTest('a hinge joins a box to its lid, which closes onto it', async () => {
  const tray = async (y) => {
    const outside = await run('prim', { kind: 'box', p: { w: 60, d: 38, h: 20 }, steps: [{ t: [0, y, 0] }] });
    const inside = await run('prim', { kind: 'box', p: { w: 56, d: 34, h: 20 }, steps: [{ t: [0, y, 2] }] });
    return run('bool', { op: 'cut', keys: [outside.key, inside.key] });
  };
  const found = facingWalls(await tray(-30), await tray(30));
  close(found.gap, 22);
  close(found.span[1] - found.span[0], 60);
  const p = wallSizes(HINGE, found);
  assert.deepEqual([p.length, p.dia, p.knuckles, p.wall], [40, 6, 5, true]);
  const { reach, up } = hingeOf(p);
  const [box, lid] = [await tray(-19 - reach), await tray(19 + reach)];
  const [a, b] = await leaves(p, [{ t: [0, 0, 20 - up] }]);
  const joined = [await run('bool', { op: 'fuse', keys: [box.key, a.key] }), await run('bool', { op: 'fuse', keys: [lid.key, b.key] })];
  for (const [whole, part, leaf] of [[joined[0], box, a], [joined[1], lid, b]]) {
    close(whole.volume, part.volume + leaf.volume, 2e-3);
    const [fine] = await run('fine', { keys: [whole.key] });
    assert.equal(openSides(fine), 0);
  }
  assert.equal(await shared(...joined), 0);
  const shut = await run('xform', { key: joined[1].key, steps: [{ r: { angle: 180, axis: [1, 0, 0], center: [0, 0, 20] } }] });
  close(shut.bbox[5], 40);
  assert.ok(await shared(joined[0], shut) < 1e-3);
  // The walls are found again with the hinge on them, as far apart as it needs, clear of it.
  const again = facingWalls(...joined);
  close(again.gap, 2 * reach);
  assert.ok(again.span[1] - again.span[0] < 11);
  assert.deepEqual(hingeThere(again), { dia: 6, clear: 0.3 });
  assert.equal(wallSizes(HINGE, again), null); // 10 mm of rim is too short for three such knuckles, clear of the first
  // Turned to any angle, the walls still face each other.
  const turn = [{ r: { angle: 33, axis: [0, 0, 1], center: [0, 0, 0] } }];
  const turned = [await run('xform', { key: box.key, steps: turn }), await run('xform', { key: lid.key, steps: turn })];
  close(facingWalls(...turned).gap, 2 * reach);
});
// A block or cup 20 mm high, all its edges but those on the bed rounded or beveled, moved by steps.
const cup = async (steps, { round = 0, bevel = 0, size = 20, hollow = true } = {}) => {
  let m = await run('prim', { kind: 'box', p: { w: size, d: size, h: 20 }, steps: [] });
  const high = [...Array(m.edgeGroups.length / 2).keys()].filter((e) => {
    const [first, count] = [m.edgeGroups[e * 2], m.edgeGroups[e * 2 + 1]];
    return [...Array(count).keys()].some((i) => m.edgeLines[(first + i) * 3 + 2] > 0.01);
  });
  if (round) m = await run('fillet', { key: m.key, edges: high, radius: round });
  if (bevel) m = await run('fillet', { key: m.key, edges: high, radius: bevel, chamfer: true });
  if (hollow) m = await run('bool', { op: 'cut', keys: [m.key, (await run('prim', { kind: 'box', p: { w: size - 6, d: size - 6, h: 20 }, steps: [{ t: [0, 0, 3] }] })).key] });
  return run('xform', { key: m.key, steps });
};
// Two solids that face each other along y, hinged as the app hinges them and joined: [a, b, found].
const hinged = async (a, b) => {
  const found = facingWalls(a, b);
  assert.ok(found, 'they have walls to hinge');
  const p = wallSizes(HINGE, found);
  assert.ok(p, 'a hinge fits');
  const { reach, up } = hingeOf(p);
  const near = await run('xform', { key: b.key, steps: [{ t: [0, 2 * reach - found.gap, 0] }] });
  const at = [(found.span[0] + found.span[1]) / 2, found.a.at[1] + reach, found.rim - up];
  const made = [];
  for (const [side, one] of [a, near].entries()) {
    const leaf = await run('prim', { kind: 'hinge', p: leafSizes(p, side, { lift: found.lift[side], inset: found.inset[side] }), steps: [{ t: at }] });
    const whole = await run('bool', { op: 'fuse', keys: [one.key, leaf.key] });
    const [fine] = await run('fine', { keys: [whole.key] });
    assert.equal(openSides(fine), 0);
    assert.ok(whole.volume > one.volume + 0.8 * leaf.volume, 'the bracket is on the outside');
    made.push(whole);
  }
  assert.equal(await shared(...made), 0);
  const shut = await run('xform', { key: made[1].key, steps: [{ r: { angle: 180, axis: [1, 0, 0], center: [0, at[1], found.rim] } }] });
  assert.ok(await shared(made[0], shut) < 1e-3, 'it closes');
  assert.ok(hingeThere(facingWalls(...made)), 'and is known as a hinge');
  return [...made, found];
};

kernelTest('a hinge goes on the outside of boxes with rounded or beveled edges, never inside them', async () => {
  for (const edge of [{ round: 1 }, { round: 2.5 }, { bevel: 1.5 }]) {
    const [, , found] = await hinged(await cup([], edge), await cup([{ t: [0, 30, 0] }], edge));
    close(found.gap, 10);
    close(found.rim, 20);
  }
  // A plain block and a rounded box: each side has its own edge.
  const [, , found] = await hinged(await cup([], { hollow: false }), await cup([{ t: [0, 30, 0] }], { round: 2 }));
  close(found.gap, 10);
  assert.equal(found.lift[0], 0);
  close(found.lift[1], 2);
  // A box inside another has no outside wall of the larger one to be hinged to.
  assert.equal(facingWalls(await cup([], { size: 60 }), await cup([], { size: 20 })), null);
});

kernelTest('a hinge goes on the flat sides of prisms and freehand solids', async () => {
  const prism = (y) => run('prim', { kind: 'prism', p: { sides: 6, dia: 40, h: 20 }, steps: [{ r: { angle: 30, axis: [0, 0, 1], center: [0, 0, 0] } }, { t: [0, y, 0] }] });
  await hinged(await prism(0), await prism(50));
  // Curved all round but for one straight side, drawn and pulled up.
  const half = (y, way) => run('extrude', { profile: { kind: 'free', runs: [[1, 6]], pts: [[-15, 0], [15, 0], [15, 6], [8, 14], [0, 17], [-8, 14], [-15, 6]].map(([x, d]) => [x, y + way * d]) }, plane: FLAT, dist: 20 });
  await hinged(await half(0, -1), await half(12, 1));
});

kernelTest('Shell hollows a hinged solid and leaves its hinge whole, a freehand one too', async () => {
  const top = (m) => [...m.facePlanar].map((flat, f) => ({ f, flat, z: Math.min(...[...m.indices.slice(m.faceGroups[f * 2], m.faceGroups[f * 2] + m.faceGroups[f * 2 + 1])].map((v) => m.positions[v * 3 + 2])) }))
    .filter(({ flat, z }) => flat && Math.abs(z - 20) < 1e-3)[0].f; // the open top
  const opened = async (m, wall) => {
    assert.equal(await run('canHollow', { key: m.key, face: top(m), wall }), true);
    const [out] = await run('load', { breps: [await run('hollowBrep', { key: m.key, face: top(m), wall })] });
    assert.equal(openSides((await run('fine', { keys: [out.key] }))[0]), 0);
    return out;
  };
  // Drawn by hand, with corners and tight bends: a flat side at y 0 and the rest beyond it, as pulled up.
  const wavy = (y, way) => run('extrude', { profile: { kind: 'free', runs: [[1, 9], [9, 17], [17, 24]], pts: [[-20, 0], [20, 0], [22.1, 1.4], [21.6, 4.2], [22.7, 6.8], [24.4, 8.9], [27.1, 9.6], [26.8, 12.2], [27.4, 14.7],
    [29.7, 16.3], [28, 18.4], [29.1, 21.1], [28.3, 24], [27.2, 26.6], [24.9, 28.4], [26.5, 30.7], [27.5, 33.3], [27.3, 36.2], [16.3, 37.5], [6.2, 43], [-3.2, 37.3], [-13.2, 35.8], [-20.3, 32], [-25.3, 30.7], [-34.7, 18.5]].map(([x, d]) => [x, y + way * d]) }, plane: FLAT, dist: 20 });
  for (const [a, b] of [[await cup([], { hollow: false, size: 30 }), await cup([{ t: [0, 40, 0] }], { hollow: false, size: 30 })], [await wavy(0, -1), await wavy(12, 1)]]) {
    const [first] = await hinged(a, b);
    for (const wall of [0.4, 2]) {
      const [whole, bare] = [await opened(first, wall), await opened(a, wall)];
      // As much is taken out as without the hinge, and none of that from the knuckles.
      assert.ok(Math.abs((first.volume - whole.volume) - (a.volume - bare.volume)) < 2e-3 * a.volume, `${first.volume - whole.volume} ${a.volume - bare.volume}`);
    }
  }
});

kernelTest('a freehand solid with tight bends is cut in two, hinged and shelled', async () => {
  // Bends all round it, which the engine's own volume of it is some percent out on.
  const pts = Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * 2 * Math.PI; const d = 26 + 2.2 * Math.sin(9 * a) + 1.1 * Math.sin(17 * a + 1); return [d * Math.cos(a), 0.9 * d * Math.sin(a)]; });
  const solid = await run('extrude', { profile: { kind: 'free', pts }, plane: FLAT, dist: 12 });
  const parts = await run('split', { key: solid.key, o: [0, 0, 0], n: [0, 1, 0] });
  const half = [...(parts.parts || parts)].find((one) => one.bbox[4] < 0.01);
  const p = { ...HINGE, wall: true, length: 24, knuckles: 3 };
  const { reach, up } = hingeOf(p);
  const leaf = await run('prim', { kind: 'hinge', p, steps: [{ t: [0, reach, 12 - up] }] });
  const whole = await run('bool', { op: 'fuse', keys: [half.key, leaf.key] });
  const top = [...whole.facePlanar.keys()].find((f) => whole.facePlanar[f] && [...whole.indices.slice(whole.faceGroups[f * 2], whole.faceGroups[f * 2] + whole.faceGroups[f * 2 + 1])].every((v) => Math.abs(whole.positions[v * 3 + 2] - 12) < 1e-3));
  for (const wall of [0.4, 2]) assert.equal(await run('canHollow', { key: whole.key, face: top, wall }), true);
});

kernelTest('a third box is hinged beside a hinge that is there already', async () => {
  const [one, two] = await hinged(await cup([], { round: 1 }), await cup([{ t: [0, 30, 0] }], { round: 1 }));
  // On the opposite side of the second box, and on the next side to the hinge.
  const far = await cup([{ t: [0, 65, 0] }], { hollow: false });
  const [middle] = await hinged(two, far);
  assert.ok(hingeThere(facingWalls(one, middle)), 'the first is still known');
  const side = await cup([{ t: [40, 26, 0] }], { hollow: false });
  const walls = facingWalls(two, side);
  assert.ok(walls.over > 1, 'the first hinge stands above the rims');
  assert.deepEqual(walls.round, [0, 0]);
  assert.equal(hingeThere(walls), null);
  assert.ok(wallSizes(HINGE, walls));
});


kernelTest('a twisted side is drawn where it is, inside a shell and on a cone that a thread runs out of', async () => {
  const box = await run('prim', { kind: 'box', p: { w: 40, d: 40, h: 40 }, steps: [] });
  const bent = await run('moveCorners', { key: box.key, corners: [[20, 20, 40]], by: [10, 0, 0] });
  const below = [...bent.facePlanar.keys()].find((f) => bent.facePlanar[f] && bent.normals[3 * bent.indices[bent.faceGroups[2 * f]] + 2] < -0.99);
  const [shell] = await run('load', { breps: [await run('hollowBrep', { key: bent.key, face: below, wall: 2 })] });
  // The wall inside the bent side was drawn as two flat triangles.
  const exact = async (key) => engine.measureVolume(engine.deserializeShape((await run('brep', { keys: [key] }))[0]));
  const cone = await run('prim', { kind: 'cone', p: { dia: 20, top: 0, h: 16 }, steps: [] });
  const leaning = await run('moveCorners', { key: cone.key, corners: [[0, 0, 16]], by: [1, -1, -2] });
  const threaded = await run('threadHole', { key: leaning.key, plane: { o: [2.9, 9.45, 0], x: [0, 1, 0], n: [0, 0, -1] }, at: [0, 0], thread: 6, wire: 0.8, pitch: 1, clear: 0.2, depth: 60 });
  for (const solid of [shell, threaded]) close(solid.volume, await exact(solid.key), 3e-3);
});

kernelTest('the box of a cut vase is its own, however it is cut and turned', async () => {
  const profile = { kind: 'free', runs: [[1, 6]], pts: [[0, 0], [8, 0], [11, 6], [8, 14], [6, 20], [9, 26], [0, 26]] };
  const vase = await run('prim', { kind: 'revolve', p: { profile, angle: 360 }, steps: [] });
  for (const n of [[1, 0, 0], [0.6, 0, 0.8]]) {
    for (const half of (await run('split', { key: vase.key, o: [2, 0, 13], n })).flat()) {
      const turned = await run('xform', { key: half.key, steps: [{ r: { angle: 45, axis: [0, 1, 0], center: [0, 0, 0] } }] });
      for (const solid of [half, turned]) {
        const [{ positions }] = await run('fine', { keys: [solid.key] });
        for (let k = 0; k < 6; k++) {
          let far = k < 3 ? Infinity : -Infinity;
          for (let i = k % 3; i < positions.length; i += 3) far = k < 3 ? Math.min(far, positions[i]) : Math.max(far, positions[i]);
          assert.ok(Math.abs(solid.bbox[k] - far) < 0.05, `${n}: ${solid.bbox[k]} is not ${far}`);
        }
      }
    }
  }
});

kernelTest('a round that is refused leaves the solid as it was', async () => {
  const at = (kind, p, t) => run('prim', { kind, p, steps: [{ t }] });
  const fused = async (a, b) => run('bool', { op: 'fuse', keys: [a.key, b.key] });
  const ring = await run('prim', { kind: 'torus', p: { dia: 20, tube: 6 }, steps: [] });
  const solid = await fused(await fused(ring, await at('cylinder', { dia: 10, top: 12, h: 10 }, [-2, -5, -4])), await at('prism', { sides: 5, dia: 20, h: 12 }, [6, 8, 6]));
  const saved = async () => (await run('load', { breps: await run('brep', { keys: [solid.key] }) }))[0].volume;
  const before = await saved();
  let refused = 0;
  for (let edge = 0; edge < solid.edgeGroups.length / 2; edge++) {
    await run('fillet', { key: solid.key, edges: [edge], radius: 0.5 }).then(freed, () => refused++);
    close(await saved(), before, 1e-6); // one refused took an eighth of it
  }
  assert.ok(refused > 0);
  // Rounding every edge it can tries some that cannot be rounded, too.
  const all = [...Array(solid.edgeGroups.length / 2).keys()];
  assert.ok((await run('fillet', { key: solid.key, edges: all, radius: 0.5, most: true })).rounded > 0);
  close(await saved(), before, 1e-6);
});

// A round bar swept round one side of a twisted box: the kernel's mesher leaves whole stretches of its long
// faces with no points inside, and the bar was exported pinched to a line there, closed and with no word of it.
const barRound = async (twist, args = {}) => {
  const box = await run('prim', { kind: 'box', p: { w: 30, d: 16, h: 25, twist }, steps: [] });
  return run('sweepAll', { key: box.key, section: 'round', size: 1.5, ...args });
};
const ONE_SIDE = { edges: [0, 8, 10, 11] };
for (const [name, twist, args] of [
  ['round a side twisted 180', 180, ONE_SIDE],
  ['round a side twisted 180 the other way', -180, ONE_SIDE],
  ['round a side twisted 360', 360, ONE_SIDE],
  ['round a side twisted 150', 150, ONE_SIDE], // right before too
  ['along every edge of a box twisted 180', 180, {}],
  ['of an ellipse, round a side twisted 180', 180, { ...ONE_SIDE, section: { profile: circle(0, 0, 1, 0.6), wall: null } }]
]) {
  kernelTest(`a bar swept is exported whole: ${name}`, async () => {
    const bar = await barRound(twist, args);
    const [fine] = await run('fine', { keys: [bar.key] });
    close(meshVolumeOf(fine), bar.volume, 0.01);
    assert.equal(openSides(fine), 0);
    assert.deepEqual([fine.open, fine.far], [undefined, undefined]);
  });
}

// Twisted twice round, the same stretches spoil the triangles the display is checked against: the bar was
// drawn with those, and its volume shown as 732.
kernelTest('a round bar swept round a side twisted 720 is shown whole', async () => {
  const bar = await barRound(720, ONE_SIDE);
  close(bar.volume, 780.6, 0.01); // the engine's own
  const [fine] = await run('fine', { keys: [bar.key] });
  close(meshVolumeOf(fine), bar.volume, 0.01);
});

kernelTest('a thin slice of a ball or a post is exported with no word of being far off', async () => {
  for (const [kind, p, thick] of [['sphere', { dia: 30 }, 0.6], ['sphere', { dia: 20 }, 0.15], ['cylinder', { dia: 35, h: 20 }, 0.06]]) {
    const whole = await run('prim', { kind, p, steps: [] });
    for (const part of (await run('split', { key: whole.key, o: [p.dia / 2 - thick, 0, 0], n: [1, 0, 0] })).flat()) {
      const [fine] = await run('fine', { keys: [part.key] });
      assert.deepEqual([fine.open, fine.far], [undefined, undefined], `${kind} ${p.dia}`);
    }
  }
});

kernelTest('an export that is not the shape shown says so', async () => {
  const bar = await barRound(180, ONE_SIDE);
  // With no triangles to read, the faces that are pinched cannot be filled again.
  const tool = engine.getOC().BRep_Tool;
  const { Triangulation } = tool;
  tool.Triangulation = () => null;
  try {
    const [fine] = await run('fine', { keys: [bar.key] });
    assert.ok(Math.abs(meshVolumeOf(fine) / bar.volume - 1) > 0.015);
    assert.equal(fine.far, true);
  } finally {
    tool.Triangulation = Triangulation;
  }
  assert.equal((await run('fine', { keys: [bar.key] }))[0].far, undefined);
});
