const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.planck = require('../js/vendor/planck.min.js');
require('../js/scene.js');
require('../js/physics.js');
require('../js/svg.js');
require('../js/render.js');
const { scene: S } = globalThis.PPM;

function twoBalls() {
  const scene = S.createScene();
  scene.bodies.push(S.makeBody(scene, 'ball', 0, 1), S.makeBody(scene, 'ball', 2, 1));
  return scene;
}

test('an object follows the scene until it sets its own display', () => {
  const [a] = twoBalls().bodies;
  const display = { vectors: false, forces: true };
  assert.equal(S.shows(a, 'vectors', display), false);
  assert.equal(S.shows(a, 'forces', display), true);
  S.setShow(a, 'vectors', true, display);
  assert.deepEqual(a.show, { vectors: true });
  // Its own setting stays when the scene setting changes.
  assert.equal(S.shows(a, 'vectors', { vectors: true }), true);
  assert.equal(S.shows(a, 'vectors', { vectors: false }), true);
  S.setShow(a, 'forces', false, display);
  assert.deepEqual(a.show, { vectors: true, forces: false });
  // Back to the scene's value: it follows the scene again, and an empty setting is removed.
  S.setShow(a, 'vectors', false, display);
  S.setShow(a, 'forces', true, display);
  assert.equal('show' in a, false);
});

test('own display settings are saved, and bad ones are dropped on loading', () => {
  const scene = twoBalls();
  S.setShow(scene.bodies[0], 'labels', true, {});
  const back = S.parse(S.serialize(scene)).scene;
  assert.deepEqual(back.bodies[0].show, { labels: true });
  assert.equal('show' in back.bodies[1], false);
  const data = JSON.parse(S.serialize(scene));
  data.bodies[0].show = { labels: 'yes', trails: false, grid: true, other: 1 };
  data.bodies[1].show = 'all';
  const loaded = S.parse(data).scene;
  assert.deepEqual(loaded.bodies[0].show, { trails: false });
  assert.equal('show' in loaded.bodies[1], false);
});

test('force arrows are drawn only on objects that show them', () => {
  const scene = twoBalls();
  const [a, b] = scene.bodies;
  const sim = { forcesOn: () => [{ label: 'W', x: 0, y: 0, fx: 0, fy: -9.81 }] };
  const display = { forces: false };
  const app = { scene, sim, display, selectedBodies: () => [] };
  const renderer = PPM.render.createRenderer(app, {}, PPM.svg.createContext(100, 100));
  assert.deepEqual(renderer.forceArrows(100), []);
  S.setShow(b, 'forces', true, display);
  assert.deepEqual(renderer.forceArrows(100).map((f) => f.body), [b.id]);
  display.forces = true;
  assert.deepEqual(renderer.forceArrows(100).map((f) => f.body), [a.id, b.id]);
  S.setShow(a, 'forces', false, display);
  assert.deepEqual(renderer.forceArrows(100).map((f) => f.body), [b.id]);
  // Selecting an object that hides them keeps the others' arrows.
  app.selectedBodies = () => [a.id];
  assert.deepEqual(renderer.forceArrows(100).map((f) => f.body), [b.id]);
});

test('SVG export draws a name only where it is shown', () => {
  const scene = twoBalls();
  scene.bodies[0].name = 'Shown';
  scene.bodies[1].name = 'Hidden';
  S.setShow(scene.bodies[0], 'labels', true, {});
  const app = { scene, sim: null, display: {}, poseOf: (b) => b, isSelected: () => false, selection: null, extra: [], editor: {} };
  const renderer = PPM.render.createRenderer(app, {}, PPM.svg.createContext(400, 300));
  Object.assign(renderer, { w: 400, h: 300 });
  renderer.colors = Object.fromEntries(['bg', 'grid', 'gridMajor', 'axis', 'floor', 'floorLine', 'ink', 'ink2', 'ink3', 'accent', 'surface', 'pin', 'link', 'rope', 'vector', 'motor', 'danger'].map((key) => [key, '#abcdef']));
  const svg = renderer.exportSvg();
  assert.match(svg, />Shown</);
  assert.doesNotMatch(svg, />Hidden</);
});
