// What a kernel operation leaves in the engine's memory, which only grows: every engine object
// made is counted, and forgotten when deleted, so an operation run again and again must leave
// none of the kinds that hold a shape, and next to nothing else. Needs the packages
// kernel.test.mjs needs, in CDN_DIR, and is skipped without them.
//   CDN_DIR=/path/to/node_modules node --test tools/panphy3d/tests/engine-memory.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import v8 from 'node:v8';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';

const dir = process.env.CDN_DIR ? path.resolve(process.env.CDN_DIR) : '';
const have = Boolean(dir);

// replicad lets go of what its own objects hold only once they are collected.
v8.setFlagsFromString('--expose-gc');
const collect = vm.runInNewContext('gc');
async function settle() {
  for (let k = 0; k < 6; k++) {
    collect();
    await new Promise((done) => setTimeout(done, 5));
  }
}

const live = new Map(); // engine object -> its class
let watching = false;
// Notes every object the engine hands out, however it is made: by new, or as a method's answer.
function watch(oc) {
  const note = (value, kind) => {
    if (watching && value && typeof value === 'object' && typeof value.isDeleted === 'function' && !live.has(value)) live.set(value, value.constructor?.name || kind);
    return value;
  };
  const carried = (to, from) => {
    for (const key of Object.getOwnPropertyNames(from)) {
      if (['length', 'name', 'prototype', 'arguments', 'caller'].includes(key)) continue;
      try { to[key] = from[key]; } catch { /* fixed */ }
    }
    return to;
  };
  const roots = new Set();
  for (const name of Object.keys(oc)) {
    const made = oc[name];
    if (typeof made !== 'function' || !made.prototype) continue;
    let root = null;
    for (let q = made.prototype; q && q !== Object.prototype; q = Object.getPrototypeOf(q)) if (Object.prototype.hasOwnProperty.call(q, 'delete')) root = q;
    if (!root) continue;
    if (!roots.has(root)) {
      roots.add(root);
      const { delete: remove, clone } = root;
      root.delete = function () { live.delete(this); return remove.apply(this, arguments); };
      root.clone = function () { return note(clone.apply(this, arguments), 'clone'); };
    }
    for (const holder of [made.prototype, made]) {
      for (const key of Object.getOwnPropertyNames(holder)) {
        if (['constructor', 'delete', 'clone', 'prototype', 'length', 'name', 'caller', 'arguments'].includes(key)) continue;
        const d = Object.getOwnPropertyDescriptor(holder, key);
        if (!d || typeof d.value !== 'function' || !d.writable) continue;
        const own = d.value;
        holder[key] = carried(function () { return note(own.apply(this, arguments), key); }, own);
      }
    }
    try { oc[name] = new Proxy(made, { construct: (target, args, as) => note(Reflect.construct(target, args, as), name) }); } catch { /* fixed */ }
  }
}

let kernel = null;
async function run(op, args) {
  if (!kernel) {
    const { default: opencascade } = await import(pathToFileURL(path.join(dir, 'replicad-opencascadejs/dist/replicad_single.js')).href);
    const replicad = await import(pathToFileURL(path.join(dir, 'replicad/dist/replicad.js')).href);
    const oc = await opencascade({ wasmBinary: fs.readFileSync(path.join(dir, 'replicad-opencascadejs/dist/replicad_single.wasm')), print() {}, printErr() {} });
    watch(oc);
    replicad.setOC(oc);
    const { createKernel } = await import('../js/kernel-core.js');
    const font = fs.readFileSync(new URL('../fonts/figtree-800-latin.ttf', import.meta.url));
    kernel = createKernel(replicad, { font: font.buffer.slice(font.byteOffset, font.byteOffset + font.length) });
  }
  return (await kernel.run(op, args)).result;
}

// What `steps` runs of step leave behind, counted by class, for each step.
async function left(step, steps = 12) {
  for (let i = 0; i < 3; i++) await step(i);
  await settle();
  live.clear();
  watching = true;
  for (let i = 0; i < steps; i++) await step(i + 3);
  watching = false;
  await settle();
  const count = {};
  for (const kind of live.values()) count[kind] = (count[kind] || 0) + 1 / steps;
  live.clear();
  return count;
}

const FLAT = { o: [0, 0, 0], x: [1, 0, 0], n: [0, 0, 1] };
const topOf = (m) => Array.from({ length: m.faceGroups.length / 2 }, (_, f) => f).find((f) => m.facePlanar[f] && m.normals[m.indices[m.faceGroups[f * 2]] * 3 + 2] > 0.9);
const freed = async (mesh) => { await run('free', { keys: [mesh.key] }); };

test('an operation run over and over leaves nothing of a shape in the engine, and next to nothing else', { skip: !have && 'set CDN_DIR to run it' }, async () => {
  const box = await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 }, steps: [] });
  const post = await run('prim', { kind: 'cylinder', p: { dia: 20, h: 20 }, steps: [] });
  const block = await run('prim', { kind: 'box', p: { w: 40, d: 40, h: 40 }, steps: [{ t: [0, 20, -10] }] });
  const cog = await run('prim', { kind: 'gear', p: { teeth: 6, module: 2, h: 8, bore: 3 }, steps: [] });
  const half = await run('bool', { op: 'cut', keys: [post.key, block.key] });
  const round = await run('prim', { kind: 'sphere', p: { dia: 20 }, steps: [] });
  const beside = await run('prim', { kind: 'cylinder', p: { dia: 10, h: 20 }, steps: [{ t: [40, 3, 0] }] });
  const [ball] = await run('brep', { keys: [round.key] });
  const low = await run('prim', { kind: 'lowpoly', p: { brep: ball, detail: 60 }, steps: [] });
  const soft = await run('fillet', { key: box.key, edges: Array.from({ length: 12 }, (_, e) => e), radius: 3, chamfer: false });
  // A ball with a hole through it, which stays round, and a post whose rounded rims do.
  const bar = await run('prim', { kind: 'cylinder', p: { dia: 6, h: 40 }, steps: [{ t: [0, 0, -10] }] });
  const bead = await run('bool', { op: 'cut', keys: [round.key, bar.key] });
  const knob = await run('fillet', { key: post.key, edges: Array.from({ length: post.edgeGroups.length / 2 }, (_, e) => e), radius: 3, chamfer: false });
  const parts = [];
  for (const solid of [bead, knob]) parts.push({ brep: (await run('brep', { keys: [solid.key] }))[0], face: Array.from(solid.facePlanar).indexOf(0) });
  const partly = [];
  for (const { brep, face } of parts) {
    const { patches, key, from, normals, indices, faceGroups } = await run('prim', { kind: 'lowpoly', p: { brep, only: { [face]: 90 } }, steps: [] });
    partly.push({ brep, face, only: patches, key, from, top: Math.max(0, from.findIndex((f, i) => f !== face && normals[3 * indices[faceGroups[2 * i]] + 2] > 0.99)) });
  }
  const around = await run('faceCylinder', { key: post.key, face: Array.from(post.facePlanar).indexOf(0), p: [10, 0, 10] });
  const by = (i) => [0.2 + (i % 7) * 0.1, 0.2, 0.5 + (i % 5) * 0.2];
  const ops = {
    'a box': async (i) => freed(await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 + (i % 5) }, steps: [] })),
    'a gear': async (i) => freed(await run('prim', { kind: 'gear', p: { teeth: 12, module: 2, h: 8 + (i % 3), bore: 5 }, steps: [] })),
    'a drawing pulled up': async (i) => freed(await run('extrude', { profile: { kind: 'circle', cx: 0, cy: 0, r: 8 }, plane: FLAT, dist: 5 + (i % 4) })),
    'a drawing pulled up on a plane': async (i) => freed(await run('extrude', { profile: { kind: 'rect', cx: 0, cy: 0, w: 20, h: 10 + (i % 4) }, plane: FLAT, dist: 5 })),
    letters: async (i) => freed(await run('prim', { kind: 'text', p: { text: 'Ab', size: 10, h: 2 + (i % 3) }, steps: [] })),
    'a solid cut in two': async (i) => { for (const part of [await run('split', { key: box.key, o: [0, 0, 8 + (i % 4)], n: [0, 0, 1] })].flat()) await freed(part); },
    'a corner move refused': async (i) => { await run('moveCorners', { key: box.key, corners: [[10, 10, 20]], by: [-25 - (i % 3), -25, -30], list: false }).then(freed, () => {}); },
    'a face pulled': async (i) => freed(await run('pushPull', { key: half.key, face: topOf(half), n: [0, 0, 1], dist: 1 + (i % 5) })),
    'a face pulled with a twist': async (i) => freed(await run('pushPull', { key: half.key, face: topOf(half), n: [0, 0, 1], dist: 1 + (i % 5), twist: 30 })),
    // Sewn on, as a piece of many faces is.
    'a gear face pulled with a twist': async (i) => freed(await run('pushPull', { key: cog.key, face: topOf(cog), n: [0, 0, 1], dist: 3 + (i % 4), twist: 30 })),
    // Its twisted sides are trimmed by the solid's own: faces the kernel's triangles are evened on.
    'a twisted drawing cut in over an edge': async (i) => freed(await run('extrude', { profile: { kind: 'rect', cx: 6, cy: 0, w: 16, h: 10 }, plane: { ...FLAT, o: [0, 0, 20] }, dist: -(2 + (i % 4)), host: box.key, twist: 40 })),
    'a twisted loft': async (i) => freed(await run('prim', { kind: 'loft', p: { a: { profile: { kind: 'rect', cx: 0, cy: 0, w: 20, h: 12 } }, b: { profile: { kind: 'rect', cx: 0, cy: 0, w: 12, h: 8 } }, h: 10 + (i % 4), twist: 40 }, steps: [] })),
    'a twisted box and pyramid': async (i) => {
      freed(await run('prim', { kind: 'box', p: { w: 20, d: 20, h: 20 + (i % 5), twist: 45 }, steps: [] }));
      freed(await run('prim', { kind: 'prism', p: { sides: 4, dia: 20, top: 0, h: 20 + (i % 5), twist: 45 }, steps: [] }));
    },
    'a spring': async (i) => freed(await run('prim', { kind: 'coil', p: { dia: 20, wire: 2, pitch: 5, turns: 2 + (i % 3) }, steps: [] })),
    'a threaded rod and hole': async (i) => {
      freed(await run('prim', { kind: 'coil', p: { dia: 8, wire: 1.2, pitch: 1.5, turns: 3 + (i % 3), shape: 'triangle', solid: true, clear: 0 }, steps: [] }));
      freed(await run('prim', { kind: 'tapped', p: { dia: 20, h: 8 + (i % 3), thread: 8, wire: 1.2, pitch: 1.5, clear: 0.2 }, steps: [] }));
    },
    'a hinge, flat and on walls': async (i) => {
      const p = { length: 40 + (i % 3), leaf: 15, thick: 3, dia: 6, knuckles: 5, clear: 0.3 };
      freed(await run('prim', { kind: 'hinge', p: { ...p, side: 0 }, steps: [] }));
      freed(await run('prim', { kind: 'hinge', p: { ...p, side: 1, wall: true }, steps: [] }));
    },
    'text round a post': async (i) => freed(await run('extrude', { profile: { kind: 'text', text: 'A', size: 6, cx: 0, cy: 0 }, plane: around.plane, wrap: around.wrap, dist: 1 + (i % 3) * 0.1, host: post.key })),
    'lofts between unlike outlines': async (i) => {
      const a = { profile: { kind: 'rect', cx: 0, cy: 0, w: 20, h: 12 } };
      freed(await run('prim', { kind: 'loft', p: { a, b: { profile: { kind: 'poly', pts: [[8, 0], [0, 8], [-8, 0]] } }, h: 10 + (i % 4) }, steps: [] }));
      freed(await run('prim', { kind: 'loft', p: { a, b: { profile: { kind: 'circle', cx: 0, cy: 0, r: 7 } }, h: 10 + (i % 4), smooth: true }, steps: [] }));
    },
    'a drawing revolved': async (i) => freed(await run('prim', { kind: 'revolve', p: { profile: { kind: 'rect', cx: 10, cy: 5, w: 6, h: 10 + (i % 4) }, angle: 270 }, steps: [] })),
    'an outline revolved': async (i) => freed(await run('prim', { kind: 'revolve', p: { pts: [[5, 0], [10, 3], [12, 10 + (i % 4)], [6, 20]], closed: false, smooth: false, angle: 360 }, steps: [] })),
    'a cone and a ring': async (i) => {
      freed(await run('prim', { kind: 'cone', p: { dia: 20, top: 8, h: 20 + (i % 4) }, steps: [] }));
      freed(await run('prim', { kind: 'torus', p: { dia: 30 + (i % 4), tube: 6 }, steps: [] }));
    },
    'a drawing with walls': async (i) => freed(await run('extrude', { profile: { kind: 'circle', cx: 0, cy: 0, r: 10 }, plane: FLAT, dist: 5 + (i % 4), wall: { t: 2 } })),
    'a tapered drawing': async (i) => freed(await run('extrude', { profile: { kind: 'rect', cx: 0, cy: 0, w: 20, h: 16 }, plane: FLAT, dist: 5 + (i % 4), taper: 10 })),
    'the outline of a face shrunk': async (i) => { await run('offsetFace', { key: box.key, face: topOf(box), dist: -1 - (i % 3), plane: { o: [0, 0, 20], x: [1, 0, 0], n: [0, 0, 1] } }); },
    'an edge rounded': async (i) => freed(await run('fillet', { key: box.key, edges: [0, 1], radius: 1 + (i % 4) * 0.5, chamfer: false })),
    'a smooth loft from a face': async (i) => freed(await run('loftFace', { key: box.key, face: topOf(box), plane: { o: [0, 0, box.bbox[5]], x: [1, 0, 0], n: [0, 0, 1] }, b: { profile: { kind: 'circle', cx: 0, cy: 0, r: 4 } }, h: 5 + (i % 4), smooth: true })),
    'a face domed': async (i) => freed(await run('dome', { key: box.key, face: topOf(box), n: [0, 0, 1], height: 3 + (i % 4), top: null })),
    'two solids merged or cut': async (i) => freed(await run('bool', { op: i % 2 ? 'cut' : 'fuse', keys: [box.key, post.key] })),
    'the gap between two round solids': async (i) => { const side = (mesh) => [mesh.facePlanar.indexOf(0)]; await run('slideGap', { key: round.key, other: beside.key, mine: side(round), theirs: side(beside), axis: 0, way: 1, most: 60 + i }); },
    'a solid turned': async (i) => freed(await run('xform', { key: half.key, steps: [{ r: { angle: 10 + i, axis: [0, 0, 1], center: [0, 0, 0] } }] })),
    'a corner moved, a face twisting': async (i) => freed(await run('moveCorners', { key: box.key, corners: [[10, 10, 20]], by: by(i), list: false })),
    'a corner moved, a curved face following': async (i) => freed(await run('moveCorners', { key: half.key, corners: [[10, 0, 20]], by: by(i) })),
    'the plan of faces that follow': async () => { await run('cornerFollow', { key: half.key, corners: [[10, 0, 20]] }); },
    'a solid made low poly': async (i) => freed(await run('prim', { kind: 'lowpoly', p: { brep: ball, detail: 60 + (i % 3) * 10 }, steps: [] })),
    'one face of a solid made low poly': async (i) => { for (const { brep, face } of parts) freed(await run('prim', { kind: 'lowpoly', p: { brep, only: { [face]: 60 + (i % 3) * 10 } }, steps: [] })); },
    'a solid with one face low poly shelled': async (i) => { for (const { only, key, from, brep, top } of partly) await run('hollowBrep', { key, face: top, wall: 1 + (i % 4) * 0.1, facets: 'whole', part: { brep, only, k: 1, steps: [], from } }); },
    'the facets of a low-poly face read off it': async () => { for (const { key, from, face } of partly) await run('facets', { key, back: [], k: 1, from, faces: [face] }); },
    'a low-poly solid shelled': async (i) => { await run('hollowBrep', { key: low.key, face: 0, wall: 0.5 + (i % 4) * 0.1, facets: true }); },
    'a solid with rounded edges shelled': async (i) => { await run('hollowBrep', { key: soft.key, face: topOf(soft), wall: 1 + (i % 4) * 0.1 }); },
    'a round frame along every edge': async (i) => { await run('sweepAllBrep', { key: box.key, section: 'round', size: 1 + (i % 4) * 0.2 }); },
    'edges that lie apart, and a path out of its plane, swept along': async (i) => { for (const edges of [[0, 1], [0, 2, 5]]) freed(await run('sweepAll', { key: box.key, edges, section: 'square', size: 1 + (i % 4) * 0.2 })); },
    'a freehand section with a wall swept along': async (i) => { await freed(await run('prim', { kind: 'sweep', p: { path: { profile: { kind: 'line', pts: [[0, 0], [50, 0]] } }, section: { profile: { kind: 'free', pts: [[0, 0], [6, 0], [6.6, 3.6], [3, 6], [-0.6, 4]] }, wall: { t: 0.5 + (i % 4) * 0.1, out: false } } }, steps: [] })); },
    'a freehand drawing with a wall as thick as its hollows curve pulled': async (i) => { await freed(await run('extrude', { profile: { kind: 'free', pts: Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * 2 * Math.PI; const d = 4 + 1.2 * Math.cos(3 * a); return [d * Math.cos(a), d * Math.sin(a)]; }) }, wall: { t: 1.2 + (i % 4) * 0.1, out: true }, plane: { o: [0, 0, 0], x: [1, 0, 0], n: [0, 0, 1] }, dist: 10 })); },
    'a solid saved and opened': async () => { const [mesh] = await run('load', { breps: await run('brep', { keys: [half.key] }) }); await freed(mesh); },
    'copies saved and opened': async (i) => {
      const copy = await run('place', { key: half.key, steps: [{ r: { angle: 30 + i, axis: [0, 0, 1], center: [0, 0, 0] } }, { t: [30 + i, 0, 0] }] });
      const meshes = await run('load', { breps: await run('brep', { keys: [half.key, copy.key] }), twins: true });
      assert.equal(meshes[1].twin, 0);
      for (const mesh of [copy, ...meshes]) await freed(mesh);
    }
  };
  const leaks = []; // every one, not only the first
  for (const [name, step] of Object.entries(ops)) {
    const count = await left(step);
    // A handle to a shape, a curve or a surface keeps it alive for good; a builder keeps what it built.
    const holding = Object.entries(count).filter(([kind, n]) => n >= 0.5 && /^(TopoDS_|Geom|BRep|GC_|Poly_|ShapeFix|TopExp)/.test(kind));
    const total = Object.values(count).reduce((sum, n) => sum + n, 0);
    if (holding.length || total > 1) leaks.push(`${name}: ${total.toFixed(1)} engine objects left at each step: ${JSON.stringify(count)}`);
  }
  assert.deepEqual(leaks, []);
});
