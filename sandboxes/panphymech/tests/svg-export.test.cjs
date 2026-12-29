const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.planck = require('../js/vendor/planck.min.js');
require('../js/scene.js');
require('../js/physics.js');
require('./examples.cjs');
require('../js/svg.js');
require('../js/render.js');
const { scene: S, physics: P, examples: E } = globalThis.PPM;

test('SVG exports every example as vectors with escaped labels and no editing controls', () => {
  for (const example of E.list) {
    const scene = example.build();
    scene.bodies[0].name = 'Ω <mass> & "µ"';
    const sim = P.createSim(scene);
    const app = { scene, sim, display: { grid: true, vectors: true, labels: true }, poseOf: (b) => sim.pose(b.id), velocityOf: (b) => sim.readBody(b.id), isSelected: () => true, selection: { type: 'body', id: scene.bodies[0].id }, canEditGeometry: () => true, extra: [], editor: {} };
    const ctx = PPM.svg.createContext(800, 500);
    const renderer = PPM.render.createRenderer(app, {}, ctx);
    Object.assign(renderer, { w: 800, h: 500 });
    renderer.colors = Object.fromEntries(['bg', 'grid', 'gridMajor', 'axis', 'floor', 'floorLine', 'ink', 'ink2', 'ink3', 'accent', 'surface', 'pin', 'link', 'rope', 'vector', 'motor', 'danger'].map((key) => [key, '#abcdef']));
    const svg = renderer.exportSvg();
    assert.match(svg, /<svg xmlns=/);
    assert.match(svg, /<path /);
    assert.doesNotMatch(svg, /<image|NaN|undefined|Infinity/);
    assert.match(svg, /Ω &lt;mass&gt; &amp; &quot;µ&quot;/);
  }
});

test('SVG full circles use two arcs; clipping and drawing state survive restore', () => {
  const ctx = PPM.svg.createContext(100, 100);
  ctx.beginPath(); ctx.arc(30, 30, 20, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.clip('evenodd'); ctx.fillStyle = 'red'; ctx.fillRect(0, 0, 100, 100); ctx.restore();
  ctx.fillRect(0, 0, 1, 1);
  const svg = ctx.serialize();
  assert.match(svg, /A20 20 .*A20 20 /);
  assert.match(svg, /clip-rule="evenodd"/);
  assert.match(svg, /fill="red"/);
  assert.match(svg, /width="1" height="1" fill="#000"/);
});


test('override glow follows the drag setting and is omitted from clean exports', () => {
  const scene = S.createScene(); scene.world.floor = false;
  const b = S.makeBody(scene, 'box', 0, 0); b.dragModel = 'linear'; scene.bodies.push(b);
  const app = { scene, sim: null, display: {}, poseOf: b => b, isSelected: () => false, selection: null, extra: [], editor: { deleteButton: () => null, preview: () => null } };
  function draw(clean) {
    const ctx = PPM.svg.createContext(800, 500), renderer = PPM.render.createRenderer(app, {}, ctx);
    Object.assign(renderer, { w: 800, h: 500 }); renderer.colors = { bg: '#ffffff', floor: '#abcdef', floorLine: '#abcdef' };
    renderer.draw(clean); return ctx.serialize();
  }
  assert.match(draw(false), /#F08C00/);
  assert.doesNotMatch(draw(true), /#F08C00/);
  b.dragModel = 'world'; assert.doesNotMatch(draw(false), /#F08C00/);
});

test('raster exports use a separate canvas and omit body and connector editing cues', () => {
  const scene = S.createScene(); scene.world.floor = false;
  const b = S.makeBody(scene, 'box', 0, 0); b.dragModel = 'linear'; scene.bodies.push(b);
  scene.links.push(S.makeLink(scene, 'spring', b.id, { x: 0, y: 0 }, null, { x: 1, y: 0 }));
  const app = { scene, sim: null, display: {}, poseOf: b => b, isSelected: () => true, hover: { type: 'link', id: scene.links[0].id }, selection: { type: 'body', id: b.id }, extra: [], editor: {} };
  const live = { width: 1600, height: 1000 };
  const ctx = PPM.svg.createContext(800, 500);
  const output = { getContext: () => ctx };
  const previousDocument = globalThis.document;
  globalThis.document = { createElement: tag => { assert.equal(tag, 'canvas'); return output; } };
  try {
    const renderer = PPM.render.createRenderer(app, live, PPM.svg.createContext(800, 500));
    Object.assign(renderer, { w: 800, h: 500, dpr: 2, colors: { bg: '#ffffff', surface: '#ffffff', pin: '#c5ccd8', axis: '#cccccc', link: '#123456', accent: '#ff00ff' } });
    assert.equal(renderer.exportCanvas(), output);
    assert.notEqual(output, live);
    assert.equal(output.width, 1600); assert.equal(output.height, 1000);
    const rendered = ctx.serialize();
    assert.match(rendered, /#123456/);
    assert.doesNotMatch(rendered, /#F08C00|#ff00ff|NaN|undefined/);
    assert.equal(renderer.dpr, 2);
  } finally {
    if (previousDocument === undefined) delete globalThis.document; else globalThis.document = previousDocument;
  }
});

const COLORS = new Proxy({}, { get: () => '#abcdef' });
function rendererFor(scene, sim) {
  const app = { scene, sim, display: {}, poseOf: S.poseOf || ((b) => b), velocityOf: () => ({ vx: 0, vy: 0, omega: 0 }), isSelected: () => false, selection: null, canEditGeometry: () => true, extra: [], editor: {} };
  return Object.assign(PPM.render.createRenderer(app, {}, PPM.svg.createContext(800, 500)), { w: 800, h: 500, colors: COLORS });
}

test('a slack rope is drawn at its own length, however slack and whichever way it runs', () => {
  for (const [dx, dy, length] of [[0.1, 0, 1], [0.5, 0, 2], [1, 0, 1.01], [0, 1, 1.5], [0.6, -0.8, 3]]) {
    const scene = S.createScene();
    const a = S.makeBody(scene, 'ball', 0, 3); scene.bodies.push(a);
    const b = S.makeBody(scene, 'ball', dx, 3 + dy); scene.bodies.push(b);
    const l = Object.assign(S.makeLink(scene, 'rope', a.id, { x: 0, y: 0 }, b.id, { x: 0, y: 0 }), { length }); scene.links.push(l);
    const points = rendererFor(scene, null).ropePoints(l);
    const drawn = points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0) / scene.camera.scale;
    assert.ok(Math.abs(drawn - length) < 0.02 * length, `${dx}, ${dy}: ${length} m drawn as ${drawn.toFixed(3)} m`);
  }
});

test('a rope wound more than a whole turn leaves its wheel where it should', () => {
  const scene = S.createScene();
  const l = Object.assign(S.makeLink(scene, 'pulley', null, { x: -1, y: 0 }, null, { x: 1, y: 0 }), { px: 0, py: 2, r: 0.3, length: 20 });
  scene.links.push(l);
  for (const wind of [1, -1]) {
    const path = S.pulleyGeometry({ x: 0, y: 2 }, 0.3, { x: -1, y: 0 }, { x: 1, y: 0 }, wind, 9);
    assert.ok(path.wrap > 2 * Math.PI);
    const renderer = rendererFor(scene, { t: 1, pulleyPath: () => ({ ...path, pa: { x: -1, y: 0 }, pb: { x: 1, y: 0 }, c: { x: 0, y: 2 } }), linkState: () => null });
    const leaves = renderer.toScreen(path.tb);
    const ends = [...renderer.exportSvg().matchAll(/A[\d.]+ [\d.]+ 0 0 [01] (-?[\d.e-]+) (-?[\d.e-]+) (?!A)/g)].map((m) => Math.hypot(m[1] - leaves.x, m[2] - leaves.y));
    assert.ok(Math.min(...ends) < 0.01, `wind ${wind}: the last arc ends ${Math.min(...ends).toFixed(1)} px away`);
  }
});

test('a crushed object is drawn squashed: layered and bulging, but clear of the floor and the wall', () => {
  const scene = S.createScene();
  const wall = Object.assign(S.makeBody(scene, 'wall', 2, 1), { w: 0.4, h: 2 });
  const b = Object.assign(S.makeBody(scene, 'box', 0, 0.5), { w: 1, h: 1, vx: 8, mass: 1, friction: 0, staticFriction: 0, crushable: true, crushForce: 100 });
  scene.bodies.push(wall, b);
  scene.camera = { cx: 0, cy: 0, scale: 100 };
  const sim = P.createSim(scene);
  const app = { scene, sim, display: {}, poseOf: (o) => sim.pose(o.id), isSelected: () => false, selection: null, extra: [], editor: {} };
  const draw = () => {
    const ctx = PPM.svg.createContext(800, 500), renderer = PPM.render.createRenderer(app, {}, ctx);
    Object.assign(renderer, { w: 800, h: 500 }); renderer.colors = new Proxy({}, { get: () => '#abcdef' });
    renderer.draw(true);
    const svg = ctx.serialize(), fill = S.colorOf(b).fill;
    const points = [...svg.match(new RegExp(`<path d="([^"]*)" fill="${fill}"`))[1].matchAll(/[ML](\S+) (\S+)/g)].map((m) => ({ x: (m[1] - 400) / 100, y: (250 - m[2]) / 100 }));
    return { svg, points, clips: svg.split('<clipPath').length - 1 };
  };
  assert.equal(draw().points.length, 4);
  const plain = draw().clips;
  while (sim.t < 0.6) sim.step();
  assert.ok(sim.crushOf(b.id).depth > 0.3);
  const { svg, points, clips } = draw();
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
  assert.equal(clips, plain + 1);
  assert.ok(Math.max(...points.map((p) => p.y)) > 1.02, 'bulges upward');
  assert.ok(Math.min(...points.map((p) => p.y)) > -0.002, 'not into the floor');
  assert.ok(Math.max(...points.map((p) => p.x)) < 1.802, 'not into the wall');
});
