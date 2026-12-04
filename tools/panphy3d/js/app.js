/* PanPhy3D: the app. Holds the model (solid bodies and flat drawings), its undo history and the
   selection; turns pointer gestures into geometry operations run by the kernel worker; and builds
   the inspector. Lengths are millimeters.

   The model is immutable: every change makes a new document that shares the unchanged bodies, so
   undo is a step back through `history`, and a live drag (pull, round, extrude) re-runs its
   operation from the document it started on. */
import * as THREE from 'three';
import { createView } from './view.js';
import { createHandles, axisParam, AXIS_COLORS } from './handles.js';
import { createKernelClient } from './kernel.js';
import { PRIM_DEFAULTS } from './kernel-core.js';
import * as G from './geom.js';
import { stlBinary, threeMf, download, autosave, fontStore } from './files.js';
import { icon, shapeArt, alignArt } from './icons.js';
import { createNumpad } from './numpad.js';
import { createTips } from './tips.js';

const $ = (id) => document.getElementById(id);
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

// Body colors. None is close to the orange that marks what is selected.
const PALETTE = ['#5B8DEF', '#4DB6AC', '#E57373', '#9575CD', '#E0B84C', '#81C784', '#F06292', '#A9B2C3'];
const SOLIDS = [['box', 'Box'], ['cylinder', 'Cylinder'], ['sphere', 'Sphere'], ['cone', 'Cone'], ['torus', 'Torus'], ['prism', 'Prism'], ['text', 'Text']];
const TEXT_DEFAULT = { text: 'PanPhy', size: 10, h: 3, font: '' };
const FONT_LIMIT = 10 * 1024 * 1024; // bytes
const TEXT_MAX = 40;
const DRAWS = [['rect', 'Rectangle'], ['circle', 'Circle'], ['poly', 'Polygon'], ['free', 'Freehand'], ['revolve', 'Revolve']];
const PRIM_FIELDS = {
  box: [['w', 'Width'], ['d', 'Depth'], ['h', 'Height']],
  cylinder: [['dia', 'Diameter'], ['h', 'Height']],
  sphere: [['dia', 'Diameter']],
  cone: [['dia', 'Base diameter'], ['top', 'Top diameter'], ['h', 'Height']],
  torus: [['dia', 'Ring diameter'], ['tube', 'Tube diameter']],
  prism: [['sides', 'Sides'], ['dia', 'Diameter'], ['h', 'Height']],
  text: [['size', 'Letter size'], ['h', 'Height']]
};
// Solids whose own shape is symmetric across their home x = 0 plane, so a mirrored copy keeps its
// sizes (a partial revolve is not, nor is text).
const MIRROR_KEEPS = ['box', 'cylinder', 'sphere', 'cone', 'torus', 'prism'];
const SNAPS = [0, 0.1, 0.5, 1, 5];
// Nozzle widths in millimeters. A wall needs about two lines of plastic, so a push into a face
// stops when twice the nozzle is left behind it.
const NOZZLES = [0.2, 0.4, 0.6, 0.8];
const thinnest = () => 2 * state.nozzle;
const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const TURNS = [['x', 'y', 'z'], ['y', 'z', 'x'], ['z', 'x', 'y']]; // each axis with the two directions across it
const STROKE_STEP = 14; // pixels between the points kept from a freehand stroke
const HANDLE_COLOR = '#F76808'; // matches --p3-select
const HISTORY_LIMIT = 80;
const INTRO_KEY = 'panphy3d-intro-hidden';
const NONE = { type: 'none' };
const BOOL_OPS = { merge: 'fuse', subtract: 'cut', intersect: 'intersect' };
const MESSAGES = {
  FAILED: 'That did not work on this shape.',
  EMPTY: 'Nothing would be left.',
  NO_RESIZE: 'This edge cannot be resized directly. Push or pull a face instead.',
  ENGINE_UNAVAILABLE: 'The 3D engine is not available. Reload the page.'
};

// Common print beds, width by depth in millimeters, with printers that have them.
const BEDS = [
  [180, 180, 'Bambu Lab A1 mini, Prusa MINI+'],
  [220, 220, 'Creality Ender-3'],
  [250, 210, 'Prusa MK4'],
  [256, 256, 'Bambu Lab A1, P1S, X1C'],
  [300, 300, 'Creality CR-10']
];
const MODEL_NAME = 'PanPhy3D model';
const emptyDoc = () => ({ bodies: [], sketches: [], bed: { w: 180, d: 180 } });

const state = {
  doc: emptyDoc(),
  history: [],
  at: 0,
  sel: NONE,
  tool: 'select', // select | rect | circle | poly | free | revolve | pick-merge | pick-subtract | pick-intersect
  multi: false,
  snap: 1,
  nozzle: 0.4,
  live: null, // the pull, rounding or extrusion being adjusted
  poly: null, // the corners placed so far: a polygon, or an outline beside the Revolve axis
  revolve: null, // the Revolve tool's axis and drawing plane, and the view to go back to
  drawOn: 'bed', // bed | front | side: where the drawing tools draw
  upright: null, // the upright board being drawn on, and the view to go back to
  previewM: null, // the transform shown while objects are dragged
  busy: false, // a command has kept the kernel working for a moment
  clipboard: null, // bodies copied with Ctrl+C, as { key, prim, color }
  ready: false,
  name: MODEL_NAME // names the files that are saved and exported
};
state.history = [state.doc];

const canvas = $('scene-canvas');
const view = createView(canvas);
const handles = createHandles(view);
const kernel = createKernelClient();
const payloads = new Map(); // shape key -> display mesh
const fresh = new Set(); // keys made by the command in progress

let nextId = 1;
const newId = () => nextId++;
const nameCount = {};
function nextName(base) {
  nameCount[base] = (nameCount[base] || 0) + 1;
  return `${base} ${nameCount[base]}`;
}
let colorCount = 0;
const nextColor = () => PALETTE[colorCount++ % PALETTE.length];

// ---------- Small helpers ----------

function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs || {})) {
    if (value == null || value === false) continue;
    if (name === 'html') el.innerHTML = value;
    else el.setAttribute(name, value === true ? '' : value);
  }
  for (const child of children.flat()) if (child != null) el.append(child);
  return el;
}

const bodyIn = (doc, id) => doc.bodies.find((b) => b.id === id);
const body = (id) => bodyIn(state.doc, id);
const meshOf = (b) => payloads.get(b.key);
const withBody = (doc, id, patch) => ({ ...doc, bodies: doc.bodies.map((b) => (b.id === id ? { ...b, ...patch } : b)) });
const selectedIds = () => (state.sel.type === 'bodies' ? state.sel.ids : []);
const kindName = (b) => (!b.prim ? 'Solid' : b.prim.kind === 'revolve' ? 'Revolve' : SOLIDS.find(([kind]) => kind === b.prim.kind)[1]);

let toastTimer = 0;
function toast(text) {
  const el = $('toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4200);
}

// Says why a command failed: what the kernel named, or else what the command says of itself.
function report(error) {
  toast(MESSAGES[error && error.message] || failText || MESSAGES.FAILED);
}

// A rigid transform as kernel steps: a turn about the origin, then a move.
function stepsFromMatrix(matrix) {
  const t = new THREE.Vector3();
  const q = new THREE.Quaternion();
  matrix.decompose(t, q, new THREE.Vector3());
  const steps = [];
  const angle = 2 * Math.acos(Math.min(1, Math.abs(q.w)));
  if (angle > 1e-9) {
    const k = Math.sin(angle / 2) * (q.w < 0 ? -1 : 1);
    steps.push({ r: { angle: (angle * 180) / Math.PI, axis: [q.x / k, q.y / k, q.z / k], center: [0, 0, 0] } });
  }
  if (t.lengthSq() > 1e-18) steps.push({ t: t.toArray() });
  return steps;
}

const translation = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
function turnAbout(center, axis, degrees) {
  return translation(center.x, center.y, center.z)
    .multiply(new THREE.Matrix4().makeRotationAxis(axis, (degrees * Math.PI) / 180))
    .multiply(translation(-center.x, -center.y, -center.z));
}

function boxOf(ids) {
  return G.unionBox(ids.map(body).filter(Boolean).map((b) => meshOf(b).bbox));
}

function centerOf(ids) {
  const box = boxOf(ids);
  return new THREE.Vector3((box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2);
}

// ---------- Kernel calls and shape lifetime ----------

async function op(name, args) {
  const mesh = await kernel.call(name, args);
  payloads.set(mesh.key, mesh);
  fresh.add(mesh.key);
  return mesh;
}

// A shape moved by a rigid matrix. The kernel only relocates it; its display mesh is the one it
// already has, moved here, since meshing a curved solid such as a revolve again is slow.
async function placed(key, matrix) {
  const from = payloads.get(key);
  const steps = stepsFromMatrix(matrix);
  if (!from || matrix.determinant() < 0) return op('xform', { key, steps });
  const { key: next, bbox } = await kernel.call('place', { key, steps });
  const e = matrix.elements;
  const moved = (list, shift) => {
    const out = new Float32Array(list.length);
    for (let i = 0; i < list.length; i += 3) {
      const [x, y, z] = [list[i], list[i + 1], list[i + 2]];
      out[i] = e[0] * x + e[4] * y + e[8] * z + (shift ? e[12] : 0);
      out[i + 1] = e[1] * x + e[5] * y + e[9] * z + (shift ? e[13] : 0);
      out[i + 2] = e[2] * x + e[6] * y + e[10] * z + (shift ? e[14] : 0);
    }
    return out;
  };
  const mesh = { ...from, key: next, bbox, positions: moved(from.positions, true), normals: moved(from.normals, false), edgeLines: moved(from.edgeLines, true) };
  payloads.set(next, mesh);
  fresh.add(next);
  return mesh;
}

// Frees every shape that no document in the history still shows.
function collect() {
  const used = new Set(fresh);
  const docs = [...state.history, state.doc];
  if (state.live) docs.push(state.live.base);
  for (const doc of docs) for (const b of doc.bodies) used.add(b.key);
  if (state.clipboard) for (const b of state.clipboard) used.add(b.key);
  const gone = [...payloads.keys()].filter((key) => !used.has(key));
  if (!gone.length) return;
  for (const key of gone) payloads.delete(key);
  kernel.call('free', { keys: gone }).catch(() => {});
}

// Commands run one after another, so two kernel operations never interleave.
let chain = Promise.resolve();
let busyAt = null; // where in the model a command is working, if it says so; else the selection
let failText = null; // what to say if the command in progress fails, if it says so
function run(task) {
  chain = chain.then(async () => {
    busyAt = null;
    failText = null;
    // Say so when the kernel takes a moment, as the first operation after loading does: in the
    // status bar, and beside what is being worked on, so the app is not taken to have hung.
    const slow = setTimeout(() => {
      state.busy = true;
      updateChrome();
      placeBusy();
    }, 350);
    try {
      await task();
    } catch (error) {
      report(error);
      refresh();
    } finally {
      clearTimeout(slow);
      if (state.busy) {
        state.busy = false;
        updateChrome();
        placeBusy();
      }
      fresh.clear();
      collect();
    }
  });
  return chain;
}

// ---------- Document and history ----------

// Said once, ever, when a solid first loses its own sizes: its Size fields change their meaning.
const RESHAPED_KEY = 'panphy3d-reshaped-told';
function tellReshaped(before, after) {
  if (!after.bodies.some((b) => !b.prim && (bodyIn(before, b.id) || {}).prim)) return;
  try {
    if (localStorage.getItem(RESHAPED_KEY) === '1') return;
    localStorage.setItem(RESHAPED_KEY, '1');
  } catch { return; }
  toast('Once a solid is reshaped, its width, depth and height change together. Unlink them beside Size to change one alone.');
}

function setDoc(doc, record = true) {
  if (record) tellReshaped(state.doc, doc);
  state.doc = doc;
  if (record) {
    state.history.length = state.at + 1;
    state.history.push(doc);
    if (state.history.length > HISTORY_LIMIT) state.history.shift();
    state.at = state.history.length - 1;
    scheduleSave();
  }
  refresh();
}

function fixSelection() {
  if (state.live) return;
  const s = state.sel;
  if (s.type === 'bodies') {
    const ids = s.ids.filter(body);
    state.sel = ids.length ? { type: 'bodies', ids } : NONE;
  } else if (s.type === 'face' || s.type === 'edges') {
    const b = body(s.bodyId);
    if (!b) state.sel = NONE;
    else if (b.key !== s.key) state.sel = { type: 'bodies', ids: [b.id] };
  } else if (s.type === 'sketch' && !state.doc.sketches.some((k) => k.id === s.id)) {
    state.sel = NONE;
  }
}

let shownBed = null;
function refresh() {
  fixSelection();
  if (shownBed !== state.doc.bed) {
    shownBed = state.doc.bed;
    view.setBed(shownBed);
    if (state.revolve) showBoard();
    if (state.upright) showUprightBoard();
  }
  view.setBodies(state.doc.bodies.map((b) => ({ id: b.id, color: b.color, payload: meshOf(b) })));
  view.setSketches(state.doc.sketches, state.sel.type === 'sketch' ? state.sel.id : null);
  showSelection();
}

function showSelection() {
  const s = state.sel;
  const changed = state.live && state.live.value !== 0;
  if (s.type === 'bodies') view.setSelection({ bodies: s.ids });
  else if (s.type === 'face') view.setSelection({ bodies: [s.bodyId], plain: true, face: changed ? null : { payload: payloads.get(s.key), index: s.face } });
  else if (s.type === 'edges') view.setSelection({ bodies: [s.bodyId], plain: true, edges: changed ? null : { payload: payloads.get(s.key), indices: s.edges } });
  else view.setSelection(null);
  updateHandles();
  renderDims();
  renderInspector();
  updateChrome();
}

function select(sel) {
  endLive();
  state.sel = sel;
  refresh();
}

// ---------- Handles ----------

// The drawing being pulled: still in the document, or held by the live extrusion.
function activeSketch() {
  if (state.sel.type !== 'sketch') return null;
  if (state.live && state.live.kind === 'extrude') return state.live.sketch;
  return state.doc.sketches.find((k) => k.id === state.sel.id) || null;
}

function opHandle(base, dir) {
  const value = state.live ? state.live.value : 0;
  // Only its upper half and head grab it: a press at its foot reaches what it stands on, so a
  // drawing can be dragged from its middle.
  return { id: 'op', kind: 'arrow', base, dir, origin: base.clone().addScaledVector(dir, value), color: HANDLE_COLOR, dot: true, grip: 0.5 };
}

function updateHandles() {
  const s = state.sel;
  const list = [];
  if (state.ready && state.tool === 'select') {
    if (s.type === 'bodies') {
      const center = centerOf(s.ids);
      if (state.previewM) center.applyMatrix4(state.previewM);
      for (const axis of ['x', 'y', 'z']) list.push({ id: `m${axis}`, kind: 'arrow', origin: center, dir: AXES[axis], color: AXIS_COLORS[axis] });
      for (const [axis, u, v] of TURNS) list.push({ id: `r${axis}`, kind: 'turn', origin: center, dir: AXES[axis], u: AXES[u], v: AXES[v], color: AXIS_COLORS[axis] });
    } else if (s.type === 'face' && s.planar) {
      list.push(opHandle(V(s.point), V(s.n)));
    } else if (s.type === 'edges') {
      list.push(opHandle(V(s.frame.mid), V(s.frame.dir)));
    } else if (s.type === 'sketch') {
      const sketch = activeSketch();
      if (sketch) list.push(opHandle(V(G.fromPlane(sketch.plane, ...G.profileCenter(sketch.profile))), V(sketch.plane.n)));
    }
  }
  handles.set(list);
}

// The number shown beside what is being dragged.
const label = { text: null, where: null, error: false };
function setLabel(text, where, error = false) {
  label.text = text;
  label.where = where || null;
  label.error = error;
  view.invalidate();
}
view.onBeforeRender(() => {
  const el = $('value-label');
  let spot = null;
  if (label.text) {
    if (label.where) spot = label.where();
    else {
      const item = handles.items().find((it) => it.id === 'op') || handles.items()[0];
      if (item) spot = handles.tip(item);
    }
  }
  el.hidden = !spot;
  if (!spot) return;
  el.textContent = label.text;
  el.classList.toggle('is-error', label.error);
  el.style.transform = `translate(calc(${spot.x}px - 50%), calc(${spot.y}px - 50%))`;
});

// ---------- Values on the canvas ----------

// The sizes of what is selected sit beside its handle. Tapping one opens the number pad, so an
// exact value can be typed without a keyboard covering the model.
const numpad = createNumpad($('numpad'), placeValues);
let dims = []; // [{ name, value, min, max, apply }]

// What the one selected edge measures: a length, a radius, or null for any other curve.
function edgeSize() {
  const s = state.sel;
  return s.type === 'edges' && s.edges.length === 1 ? G.edgeMeasure(payloads.get(s.key), s.edges[0]) : null;
}

function dimList() {
  const s = state.sel;
  if (!state.ready || state.tool !== 'select') return [];
  const value = liveValue();
  if (s.type === 'edges') {
    // A rounded edge is no longer the edge that was measured.
    const size = value === 0 ? edgeSize() : null;
    return [
      ...(size ? [{ name: size.kind === 'circle' ? 'Radius' : 'Length', value: size.value, min: 0.1, max: 2000, apply: setEdgeSize }] : []),
      { name: s.chamfer ? 'Chamfer' : 'Round', value, min: 0, max: 2000, apply: setLive }
    ];
  }
  if (s.type === 'face') {
    const list = s.planar ? [{ name: 'Pull', value, min: -2000, max: 2000, apply: setLive }] : [];
    // Hollowing leaves the selected face open; it waits while a pull is being adjusted.
    const { bodyId, face } = s;
    if (value === 0) list.push({ name: 'Hollow', value: hollowWall, min: 0.4, max: 100, apply: (wall) => { hollowWall = wall; hollowBody(bodyId, face, wall); } });
    return list;
  }
  const sketch = s.type === 'sketch' && activeSketch();
  if (sketch) {
    const list = [{ name: 'Height', value, min: -2000, max: 2000, apply: setLive }];
    // A drawing on a face can cut right through its object, a millimeter past its far side.
    const depth = value === 0 ? throughDepth(sketch) : 0;
    if (depth > 0) list.push({ name: 'Through', action: () => setLive(-(depth + 1)) });
    return list;
  }
  return [];
}

// How deep the object under a drawing on one of its faces goes, behind the drawing's plane.
function throughDepth(sketch) {
  const b = sketch.host != null && body(sketch.host);
  if (!b) return 0;
  const { positions } = meshOf(b);
  let depth = 0;
  for (let i = 0; i < positions.length; i += 3) depth = Math.max(depth, G.vec.dot(G.vec.sub(sketch.plane.o, [positions[i], positions[i + 1], positions[i + 2]]), sketch.plane.n));
  return depth > 1e-6 ? depth : 0;
}

// How far a selected drawing on a face is from the face's edges: from its two nearest straight
// edges that are not parallel, so that both distances place it. A circle is measured from its
// center, as holes are; any other shape from its nearest point. Typing a distance moves it.
let dists = []; // [{ name, value, min, max, apply, from, to }], from and to in the world
function distList() {
  const s = state.sel;
  if (!state.ready || state.tool !== 'select' || s.type !== 'sketch' || liveValue() !== 0) return [];
  const sketch = activeSketch();
  const host = sketch && sketch.host != null && body(sketch.host);
  if (!host) return [];
  const { plane, profile } = sketch;
  const c = G.profileCenter(profile);
  const face = G.faceAt(meshOf(host), plane, c);
  if (face < 0) return [];
  const border = G.faceBorder(meshOf(host), plane, face);
  const outline = profile.kind === 'circle' ? [] : G.outline2d(profile);
  const found = [];
  for (const { a, b } of border.lines) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length < 1e-6) continue;
    const dir = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    const t = (c[0] - a[0]) * dir[0] + (c[1] - a[1]) * dir[1];
    if (t < -1e-6 || t > length + 1e-6) continue; // the drawing is not beside this edge
    const foot = [a[0] + dir[0] * t, a[1] + dir[1] * t];
    // The way from the edge to the drawing; for a drawing on the edge, the way into the face.
    const across = (p) => (p[0] - foot[0]) * -dir[1] + (p[1] - foot[1]) * dir[0];
    const way = (Math.abs(across(c)) > 1e-6 ? across(c) : across(border.middle)) < 0 ? -1 : 1;
    const out = [-dir[1] * way, dir[0] * way];
    const reach = Math.max(0, ...outline.map((p) => (c[0] - p[0]) * out[0] + (c[1] - p[1]) * out[1]));
    found.push({ dir, foot, out, reach, value: across(c) * way - reach });
  }
  found.sort((p, q) => p.value - q.value);
  const first = found[0];
  const second = first && found.find((o) => Math.abs(o.dir[0] * first.dir[1] - o.dir[1] * first.dir[0]) > 0.3);
  return [first, second].filter(Boolean).map((o) => ({
    name: 'From edge', value: o.value, min: 0, max: 2000,
    from: G.fromPlane(plane, c[0] - o.out[0] * o.reach, c[1] - o.out[1] * o.reach),
    to: G.fromPlane(plane, ...o.foot),
    apply: (wanted) => moveSketch(sketch.id, [o.out[0] * (wanted - o.value), o.out[1] * (wanted - o.value)])
  }));
}

// A drawing slid across its own plane by (du, dv).
function shiftedSketch(sketch, [du, dv]) {
  const f = sketch.profile;
  return { ...sketch, profile: f.pts ? { ...f, pts: f.pts.map(([u, v]) => [u + du, v + dv]) } : { ...f, cx: f.cx + du, cy: f.cy + dv } };
}

function moveSketch(id, offset) {
  return run(async () => {
    endLive();
    if (!state.doc.sketches.some((k) => k.id === id)) return;
    setDoc({ ...state.doc, sketches: state.doc.sketches.map((k) => (k.id === id ? shiftedSketch(k, offset) : k)) });
  });
}

function renderDists() {
  dists = distList();
  const root = $('dists');
  if (root.children.length !== dists.length) {
    root.replaceChildren(...dists.map((_, i) => {
      const chip = h('button', { type: 'button', class: 'dim', 'aria-label': 'Distance from the edge' }, h('span', { class: 'dim-value' }), ' ', h('span', { class: 'dim-unit' }, 'mm'));
      chip.addEventListener('click', () => {
        const now = dists[i];
        if (now) numpad.open({ name: now.name, value: now.value, min: now.min, max: now.max, apply: now.apply });
      });
      return chip;
    }));
  }
  [...root.children].forEach((chip, i) => { chip.querySelector('.dim-value').textContent = G.fmt(dists[i].value); });
  view.setGuides(dists.flatMap((d) => [...d.from, ...d.to]));
}

function renderDims() {
  dims = dimList();
  const root = $('dims');
  if (root.children.length !== dims.length || [...root.children].some((chip, i) => chip.dataset.name !== dims[i].name)) {
    root.replaceChildren(...dims.map((dim, i) => {
      // The spaces are for the chip's spoken name; its layout does not show them.
      const chip = dim.action ? h('button', { type: 'button', class: 'dim dim-act', 'data-name': dim.name }, h('span', { class: 'dim-name' }, dim.name))
        : h('button', { type: 'button', class: 'dim', 'data-name': dim.name },
          h('span', { class: 'dim-name' }, dim.name), ' ', h('span', { class: 'dim-value' }), ' ', h('span', { class: 'dim-unit' }, 'mm'));
      chip.addEventListener('click', () => {
        const now = dims[i];
        if (now && now.action) now.action();
        else if (now) numpad.open({ name: now.name, value: now.value, min: now.min, max: now.max, apply: now.apply });
      });
      return chip;
    }));
  }
  [...root.children].forEach((chip, i) => { if (!dims[i].action) chip.querySelector('.dim-value').textContent = G.fmt(dims[i].value); });
  renderDists();
  if (numpad.isOpen() && ![...dims, ...dists].some((dim) => dim.name === numpad.name())) numpad.close();
  view.invalidate();
}

// Puts an element beside the orange handle, on the side away from its arrow, inside the workspace.
function besideHandle(item, el) {
  const at = view.toScreen(item.origin);
  const tip = view.toScreen(item.origin.clone().addScaledVector(item.dir, 60 * view.wpp(item.origin)));
  const length = Math.hypot(tip.x - at.x, tip.y - at.y);
  const [dx, dy] = length < 6 ? [0, 1] : [(tip.x - at.x) / length, (tip.y - at.y) / length];
  const w = el.offsetWidth;
  const height = el.offsetHeight;
  const reach = 30 + (Math.abs(dx) * w + Math.abs(dy) * height) / 2;
  const x = Math.max(8, Math.min(view.size.w - w - 8, at.x - dx * reach - w / 2));
  const y = Math.max(8, Math.min(view.size.h - height - 8, at.y - dy * reach - height / 2));
  el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
}

// Places what floats over the model: before every frame, and as the number pad opens or closes.
function placeValues() {
  placeBusy();
  // The button that revolves an outline placed corner by corner sits by its last corner.
  const go = $('btn-revolve');
  const poly = state.poly;
  go.hidden = !(poly && poly.revolve && poly.pts.length >= 2);
  if (!go.hidden) {
    const last = view.toScreen(V(G.fromPlane(poly.plane, ...poly.pts[poly.pts.length - 1])));
    const x = Math.max(8, Math.min(view.size.w - go.offsetWidth - 8, last.x + 22));
    const y = Math.max(8, Math.min(view.size.h - go.offsetHeight - 8, last.y - go.offsetHeight - 14));
    go.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  const s = state.sel;
  // A curved face has no arrow: its chips sit beside the point that was tapped.
  const item = handles.items().find((it) => it.id === 'op')
    || (s.type === 'face' && !s.planar && dims.length ? { origin: V(s.point), dir: V(s.n) } : null);
  const chips = $('dims');
  if (!item && numpad.isOpen()) numpad.close();
  chips.hidden = !item || !dims.length || Boolean(label.text) || numpad.isOpen();
  if (item && !chips.hidden) besideHandle(item, chips);
  if (item && numpad.isOpen()) besideHandle(item, $('numpad'));
  // Each distance sits just past the edge it is measured from, and further out where it would
  // cover the chips beside the handle.
  const far = $('dists');
  far.hidden = !dists.length || Boolean(label.text) || numpad.isOpen();
  if (far.hidden) return;
  const taken = chips.hidden ? null : chips.getBoundingClientRect();
  const origin = canvas.getBoundingClientRect();
  dists.forEach((d, i) => {
    const chip = far.children[i];
    const w = chip.offsetWidth;
    const height = chip.offsetHeight;
    const from = view.toScreen(V(d.from));
    const to = view.toScreen(V(d.to));
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const [dx, dy] = length < 2 ? [0, 1] : [(to.x - from.x) / length, (to.y - from.y) / length];
    let reach = 12 + (Math.abs(dx) * w + Math.abs(dy) * height) / 2;
    let x;
    let y;
    for (let tries = 0; tries < 40; tries++, reach += 8) {
      x = to.x + dx * reach - w / 2;
      y = to.y + dy * reach - height / 2;
      if (!taken || x + origin.left > taken.right + 4 || x + origin.left + w < taken.left - 4 || y + origin.top > taken.bottom + 4 || y + origin.top + height < taken.top - 4) break;
    }
    x = Math.max(8, Math.min(view.size.w - w - 8, x));
    y = Math.max(8, Math.min(view.size.h - height - 8, y));
    chip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  });
}
view.onBeforeRender(placeValues);

// The working label sits over what is being worked on, or in the middle of the view.
function placeBusy() {
  const label = $('busy-label');
  label.hidden = !state.busy;
  if (label.hidden) return;
  let at = busyAt && V(busyAt);
  const ids = at ? [] : state.sel.type === 'bodies' ? state.sel.ids : state.sel.bodyId != null ? [state.sel.bodyId] : [];
  const boxes = ids.map(body).filter(Boolean).map((b) => meshOf(b).bbox);
  if (boxes.length) {
    const box = G.unionBox(boxes);
    at = V([(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2]);
    // Objects being moved are drawn where they were dropped.
    if (state.previewM) at.applyMatrix4(state.previewM);
  }
  const p = at ? view.toScreen(at) : { x: view.size.w / 2, y: view.size.h / 2 };
  const x = Math.max(8, Math.min(view.size.w - label.offsetWidth - 8, p.x - label.offsetWidth / 2));
  const y = Math.max(8, Math.min(view.size.h - label.offsetHeight - 8, p.y - label.offsetHeight / 2));
  label.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
}

// ---------- Live operations: pull a face, round edges, pull a drawing ----------

function beginLive() {
  if (state.live) return state.live;
  const s = state.sel;
  let live;
  if (s.type === 'face' && s.planar) live = { kind: 'pull', bodyId: s.bodyId, wall: G.wallBehind(payloads.get(s.key), s.face, s.n) };
  else if (s.type === 'edges') live = { kind: 'fillet', bodyId: s.bodyId };
  else if (s.type === 'sketch') {
    const sketch = state.doc.sketches.find((k) => k.id === s.id);
    if (!sketch) return null;
    const hosted = sketch.host != null && body(sketch.host);
    live = { kind: 'extrude', sketch, isNew: !hosted, bodyId: hosted ? sketch.host : newId() };
  } else return null;
  state.live = { ...live, base: state.doc, value: 0, want: null, busy: false, at: null, waiters: [] };
  return state.live;
}

function liveCall(live, value) {
  const s = state.sel;
  if (live.kind === 'pull') return ['pushPull', { key: s.key, face: s.face, n: s.n, dist: value }];
  if (live.kind === 'fillet') return ['fillet', { key: s.key, edges: s.edges, radius: value, chamfer: s.chamfer }];
  const host = live.isNew ? null : bodyIn(live.base, live.bodyId).key;
  return ['extrude', { profile: live.sketch.profile, plane: live.sketch.plane, dist: value, host }];
}

function liveDoc(live, mesh) {
  const base = live.base;
  if (!mesh) return base;
  if (live.kind !== 'extrude') return withBody(base, live.bodyId, { key: mesh.key, prim: null });
  const sketches = base.sketches.filter((k) => k.id !== live.sketch.id);
  if (!live.isNew) return { ...withBody(base, live.bodyId, { key: mesh.key, prim: null }), sketches };
  if (!live.name) Object.assign(live, { name: nextName('Solid'), color: nextColor() });
  return { ...base, sketches, bodies: [...base.bodies, { id: live.bodyId, name: live.name, color: live.color, key: mesh.key, prim: null }] };
}

function liveLabel(live, value) {
  return `${live.kind === 'fillet' && !state.sel.chamfer ? 'R ' : ''}${G.fmt(value)} mm`;
}

// Asks for the operation at a new value. Only the newest request is worth running.
// A push into a face stops where the wall behind it would become too thin to print.
// Returns whether it was stopped.
function liveSet(value) {
  const live = beginLive();
  if (!live) return false;
  const floor = pullFloor(live);
  live.thin = value < floor;
  const target = live.thin ? floor : value;
  // Held against the stop, a drag asks again and again for the same push.
  if (live.thin && target === live.value && live.want === null && !live.busy) return true;
  live.want = target;
  if (!live.busy) pump(live);
  return live.thin;
}

// The deepest a push into the selected face may go: to twice the nozzle from the far side, and
// not at all into a wall that is already thinner. Rounded toward the face to stay clear of it.
function pullFloor(live) {
  if (live.kind !== 'pull' || !Number.isFinite(live.wall)) return -Infinity;
  return -Math.max(0, Math.floor((live.wall - thinnest()) * 1000 + 1e-6) / 1000);
}

const TOO_THIN = 'Too thin to print';

async function pump(live) {
  live.busy = true;
  while (live.want !== null && state.live === live) {
    const value = live.want;
    live.want = null;
    try {
      let mesh = null;
      if (value !== 0) {
        mesh = await kernel.call(...liveCall(live, value));
        if (state.live !== live) {
          kernel.call('free', { keys: [mesh.key] }).catch(() => {});
          break;
        }
        payloads.set(mesh.key, mesh);
      }
      live.value = value;
      state.doc = liveDoc(live, mesh);
      tellReshaped(live.base, state.doc);
      refresh();
      collect();
      if (label.text) setLabel(live.thin ? TOO_THIN : liveLabel(live, value), null, live.thin);
    } catch (error) {
      if (state.live !== live) break;
      const why = live.kind === 'fillet' ? 'Too large for this edge' : error.message === 'EMPTY' ? 'Nothing would be left' : 'Not possible here';
      if (label.text) setLabel(why, null, true);
      else toast(`${why}.`);
      renderInspector();
    }
  }
  live.busy = false;
  for (const done of live.waiters.splice(0)) done();
}

// Writes the live result into the history: one undo step, however often it is adjusted.
function settle(live) {
  if (live.value === 0) {
    if (live.at !== null) {
      state.history.splice(live.at, 1);
      state.at = live.at - 1;
      live.at = null;
    }
  } else if (live.at === null) {
    state.history.length = state.at + 1;
    state.history.push(state.doc);
    if (state.history.length > HISTORY_LIMIT) state.history.shift();
    state.at = state.history.length - 1;
    live.at = state.at;
  } else {
    state.history[live.at] = state.doc;
  }
  scheduleSave();
}

// A typed value: set and written into the history.
function setLive(value) {
  if (liveSet(value)) toast(`${TOO_THIN}: it stops with ${G.fmt(thinnest())} mm left.`);
  liveCommit();
}

async function liveCommit() {
  const live = state.live;
  if (!live) return;
  if (live.busy) await new Promise((resolve) => live.waiters.push(resolve));
  if (state.live !== live) return;
  settle(live);
  updateChrome();
}

function endLive() {
  const live = state.live;
  if (!live) return;
  live.want = null;
  settle(live);
  state.live = null;
  if (live.value !== 0) state.sel = { type: 'bodies', ids: [live.bodyId] };
  collect();
}

// ---------- Commands ----------

const LANDING_GAP = 5; // millimeters kept between a new solid and what is already on the bed

// Half the width and depth of a primitive's footprint.
function primHalf(kind, p) {
  if (kind === 'box') return [p.w / 2, p.d / 2];
  const r = kind === 'torus' ? (p.dia + p.tube) / 2 : p.dia / 2;
  return [r, r];
}

// Where a new solid of footprint ±hw by ±hd lands: at near (by default under the middle of the
// view) if that is clear of everything and on the bed, or else at the nearest clear spot on a
// 5 mm grid that is on the bed. Where none is, near stays if it is clear, or the nearest clear
// spot off the bed is used. grid false: the spots are whole 5 mm steps away from near instead,
// so a copy keeps the alignment of what it copies.
function landingSpot(hw = 10, hd = 10, near = null, grid = true) {
  const bed = state.doc.bed;
  const boxes = state.doc.bodies.map((b) => meshOf(b).bbox);
  const clear = (x, y) => boxes.every((box) => x + hw + LANDING_GAP <= box[0] || x - hw - LANDING_GAP >= box[3]
    || y + hd + LANDING_GAP <= box[1] || y - hd - LANDING_GAP >= box[4]);
  const fits = (x, y) => Math.abs(x) + hw <= bed.w / 2 + 1e-6 && Math.abs(y) + hd <= bed.d / 2 + 1e-6;
  if (near && clear(near[0], near[1]) && fits(near[0], near[1])) return near;
  const onBed = (value, half) => Math.max(-half, Math.min(half, G.snapTo(value, 5)));
  const cx = near && !grid ? near[0] : onBed(near ? near[0] : view.cam.target.x, bed.w / 2);
  const cy = near && !grid ? near[1] : onBed(near ? near[1] : view.cam.target.y, bed.d / 2);
  // Rings of grid points spread out from the start; the nearest clear point of the first ring
  // that has one wins. A spot off the bed is kept only in case nothing on it is clear.
  let off = null;
  const rings = Math.ceil((bed.w + bed.d + 2 * (hw + hd)) / 5);
  for (let ring = 0; ring <= rings; ring++) {
    let best = null;
    for (let i = -ring; i <= ring; i++) {
      for (let j = -ring; j <= ring; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue;
        const x = cx + 5 * i;
        const y = cy + 5 * j;
        if (!clear(x, y)) continue;
        const spot = { x, y, d: Math.hypot(i, j) };
        if (fits(x, y)) {
          if (!best || spot.d < best.d) best = spot;
        } else if (!off || spot.d < off.d - 1e-9) off = spot;
      }
    }
    if (best) return [best.x, best.y];
  }
  if (near && clear(near[0], near[1])) return near;
  return off ? [off.x, off.y] : [cx, cy];
}

function addSolid(kind) {
  if (kind === 'text') return addText();
  return run(async () => {
    endLive();
    setTool('select', false);
    const p = { ...PRIM_DEFAULTS[kind] };
    const [x, y] = landingSpot(...primHalf(kind, p));
    busyAt = [x, y, 10];
    const m = translation(x, y, 0);
    const mesh = await op('prim', { kind, p, steps: stepsFromMatrix(m) });
    const made = { id: newId(), name: nextName(SOLIDS.find(([k]) => k === kind)[1]), color: nextColor(), key: mesh.key, prim: { kind, p, m: m.toArray() } };
    state.sel = { type: 'bodies', ids: [made.id] };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, made] });
  });
}

// Text is made first, since its footprint depends on the words, then moved to a clear spot.
function addText() {
  return run(async () => {
    endLive();
    setTool('select', false);
    const p = { ...TEXT_DEFAULT, font: lastFont };
    if (!(await fontReady(p.font))) p.font = '';
    let mesh;
    try {
      mesh = await op('prim', { kind: 'text', p, steps: [] });
    } catch (error) {
      if (error.message === 'BAD_TEXT') return toast('Some letters in this font overlap themselves, so they cannot be made into a solid. Try another font.');
      return toast('The lettering could not be loaded. Check the connection and try again.');
    }
    const box = mesh.bbox;
    const [x, y] = landingSpot((box[3] - box[0]) / 2, (box[4] - box[1]) / 2);
    const m = translation(x, y, 0);
    mesh = await placed(mesh.key, m);
    const made = { id: newId(), name: nextName('Text'), color: nextColor(), key: mesh.key, prim: { kind: 'text', p, m: m.toArray() } };
    state.sel = { type: 'bodies', ids: [made.id] };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, made] });
    return undefined;
  });
}

function addSketch(plane, profile, host) {
  return run(async () => {
    endLive();
    const sketch = { id: newId(), plane, profile, host };
    state.sel = { type: 'sketch', id: sketch.id };
    setTool('select', false);
    setDoc({ ...state.doc, sketches: [...state.doc.sketches, sketch] });
  });
}

// Applies a rigid transform to each body; matrixFor(body) may return null to leave one alone.
function transformEach(ids, matrixFor) {
  return run(async () => {
    endLive();
    failText = 'That move did not work on this shape.';
    let doc = state.doc;
    for (const id of ids) {
      const b = bodyIn(doc, id);
      const matrix = b && matrixFor(b);
      if (!matrix || !stepsFromMatrix(matrix).length) continue;
      const mesh = await placed(b.key, matrix);
      doc = withBody(doc, id, { key: mesh.key, prim: movedPrim(b, matrix) });
      // A drawing on one of the object's faces goes with it.
      doc = { ...doc, sketches: doc.sketches.map((k) => (k.host === id ? { ...k, plane: movedPlane(k.plane, matrix) } : k)) };
    }
    if (doc !== state.doc) setDoc(doc);
  }).finally(() => {
    state.previewM = null;
    view.previewTransform([], null);
    updateHandles();
    if (hoverPos) hover(hoverPos);
  });
}

function movedPlane(plane, matrix) {
  const turned = (dir) => V(dir).transformDirection(matrix).toArray().map((value) => Math.round(value * 1e9) / 1e9);
  return { o: V(plane.o).applyMatrix4(matrix).toArray(), x: turned(plane.x), n: turned(plane.n) };
}

const transformBodies = (ids, matrix) => transformEach(ids, () => matrix);

function dropToBed() {
  return transformEach(selectedIds(), (b) => translation(0, 0, -meshOf(b).bbox[2]));
}

function setPrim(id, name, value) {
  return run(async () => {
    endLive();
    const b = body(id);
    if (!b || !b.prim) return;
    const p = { ...b.prim.p, [name]: value };
    failText = 'A solid cannot be made with those sizes.';
    if (b.prim.kind === 'torus' && p.tube >= p.dia) {
      toast('The tube must be thinner than the ring.');
      return renderInspector();
    }
    if (b.prim.kind === 'text' && fontKnown(p.font) && !(await fontReady(p.font))) {
      toast(`The font ${p.font} could not be loaded. Check the connection and try again.`);
      return renderInspector();
    }
    let mesh;
    try {
      mesh = await op('prim', { kind: b.prim.kind, p, steps: stepsFromMatrix(new THREE.Matrix4().fromArray(b.prim.m)) });
    } catch (error) {
      if (b.prim.kind !== 'revolve' && b.prim.kind !== 'text') throw error;
      const missing = b.prim.kind === 'text' && !fontKnown(p.font);
      toast(missing ? `Add the font ${p.font} to change this text.`
        : b.prim.kind === 'text' ? 'Some letters in this font overlap themselves, so they cannot be made into a solid. Try another font.'
          : 'That angle cannot be made from this outline.');
      return renderInspector();
    }
    setDoc(withBody(state.doc, id, { key: mesh.key, prim: { ...b.prim, p } }));
  });
}

// The dimension of a primitive that one of its edges measures: its name, and its value for a
// wanted edge size.
function primSize(prim, size) {
  const { kind, p } = prim;
  const same = (value) => value;
  if (size.kind === 'circle') {
    if (kind === 'cylinder') return ['dia', (radius) => radius * 2];
    if (kind === 'cone') return [p.top > 0 && Math.abs(size.value - p.top / 2) < Math.abs(size.value - p.dia / 2) ? 'top' : 'dia', (radius) => radius * 2];
    return null;
  }
  const along = V(size.dir).transformDirection(new THREE.Matrix4().fromArray(prim.m).invert());
  const upright = Math.abs(along.z) > 0.999;
  if (kind === 'box') return upright ? ['h', same] : Math.abs(along.x) > 0.999 ? ['w', same] : Math.abs(along.y) > 0.999 ? ['d', same] : null;
  if (kind === 'prism') return upright ? ['h', same] : ['dia', (side) => side / Math.sin(Math.PI / p.sides)];
  return null;
}

// The exact length of the selected straight edge, or the radius of the selected round one. A
// solid that still has its own dimensions keeps them; on any other, the flat face that ends the
// edge moves, or the round post or hole is remade.
function setEdgeSize(value) {
  const s = state.sel;
  const size = liveValue() === 0 ? edgeSize() : null;
  const b = size && body(s.bodyId);
  if (!b || Math.abs(value - size.value) < 1e-6) return undefined;
  const own = b.prim && primSize(b.prim, size);
  if (own) return setPrim(b.id, own[0], own[1](value));
  return run(async () => {
    endLive();
    failText = MESSAGES.NO_RESIZE;
    const mesh = await op('resizeEdge', { key: b.key, edge: s.edges[0], value });
    setDoc(withBody(state.doc, b.id, { key: mesh.key, prim: null }));
  });
}

// Revolve: an outline beside the axis becomes a solid of revolution standing where the axis is. It
// keeps its outline, so its angle can be changed until it is reshaped.
function addRevolve(pts, closed, smooth, runs = []) {
  // The tool can be left while the kernel works, so its axis and view are read now.
  const revolve = state.revolve;
  const heights = pts.map((p) => p[1]);
  return run(async () => {
    endLive();
    busyAt = [revolve.at[0], revolve.at[1], (Math.min(...heights) + Math.max(...heights)) / 2];
    const p = { pts, closed, smooth, angle: 360 };
    if (runs.length) p.runs = runs;
    let m = translation(revolve.at[0], revolve.at[1], 0);
    let mesh;
    try {
      mesh = await op('prim', { kind: 'revolve', p, steps: stepsFromMatrix(m) });
    } catch {
      return toast('That outline cannot be revolved into a solid.');
    }
    // The axis stands in front of everything, but a wide solid can still reach what is behind it.
    const box = mesh.bbox;
    const from = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2];
    const to = landingSpot((box[3] - box[0]) / 2, (box[4] - box[1]) / 2, from);
    // An outline drawn above the bed is lowered onto it, where it can be printed.
    if (to !== from || box[2] > 0) {
      const shift = translation(to[0] - from[0], to[1] - from[1], -box[2]);
      mesh = await placed(mesh.key, shift);
      m = shift.multiply(m);
    }
    const made = { id: newId(), name: nextName('Revolve'), color: nextColor(), key: mesh.key, prim: { kind: 'revolve', p, m: m.toArray() } };
    state.sel = { type: 'bodies', ids: [made.id] };
    const here = state.revolve === revolve;
    if (here) setTool('select', false);
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, made] });
    // Back to the angle the model was seen from, with the new solid in view.
    if (here) view.fit(G.unionBox(state.doc.bodies.map((b) => meshOf(b).bbox)), true, { yaw: revolve.back.yaw, pitch: revolve.back.pitch });
    return undefined;
  });
}

// A reshaped solid's own directions (G.frameOf; null when it is not turned), worked out once
// for each shape.
const frames = new Map();
function frameOfBody(b) {
  const mesh = meshOf(b);
  if (!frames.has(mesh.key)) frames.set(mesh.key, G.frameOf(mesh));
  return frames.get(mesh.key);
}
const ownSizes = (b) => G.sizesIn(meshOf(b), frameOfBody(b));

// Unlinked, a size stretches a reshaped solid along that one of its own directions: across a
// part with the same cross-section all along where it has one, so holes and rounds keep their
// shape (see G.stretchAt), or else by moving the flat face at its end, as an edge's Length does.
function stretchBody(id, axis, size) {
  return run(async () => {
    endLive();
    const b = body(id);
    if (!b) return;
    const frame = frameOfBody(b);
    const by = size - ownSizes(b)[axis];
    if (Math.abs(by) < 1e-6) return;
    const at = G.stretchAt(G.inFrame(meshOf(b), frame), axis, by);
    // The bottom stays down when the object is stretched upright.
    const keepBottom = axis === 2 && (!frame || Math.abs(frame[2][2]) > 1 - 1e-6);
    failText = 'This size cannot change on its own here: the object has no part of even cross-section and no flat end that way.';
    const next = await op('stretch', { key: b.key, frame, axis, at, by, keepBottom });
    setDoc(withBody(state.doc, id, { key: next.key, prim: null }));
  });
}

// A changed solid has no dimensions of its own left, so it scales as a whole.
function scaleBody(id, k) {
  return run(async () => {
    endLive();
    const b = body(id);
    if (!b || !(k > 0)) return;
    failText = 'This object cannot be made that size.';
    const box = meshOf(b).bbox;
    const mesh = await op('xform', { key: b.key, steps: [{ s: { k, center: [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, box[2]] } }] });
    setDoc(withBody(state.doc, id, { key: mesh.key, prim: null }));
  });
}

// Copies of bodies, kept in their arrangement, landing together beside where they are (or were),
// clear of everything.
function placeCopies(list) {
  return run(async () => {
    endLive();
    if (!list.length) return;
    failText = 'The copy could not be made.';
    const box = G.unionBox(list.map((b) => meshOf(b).bbox));
    const from = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2];
    const to = landingSpot((box[3] - box[0]) / 2, (box[4] - box[1]) / 2, from, false);
    const shift = translation(to[0] - from[0], to[1] - from[1], 0);
    busyAt = [to[0], to[1], (box[2] + box[5]) / 2];
    const made = await copiesOf(list, () => shift);
    state.sel = { type: 'bodies', ids: made.map((b) => b.id) };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, ...made] });
  });
}

const duplicate = () => placeCopies(selectedIds().map(body));

// Copy keeps the selected bodies' shapes alive (see collect), so they can be pasted after the
// originals are changed or deleted.
function copySelection() {
  const list = selectedIds().map(body);
  if (list.length) state.clipboard = list.map(({ key, prim, color }) => ({ key, prim, color }));
}

const paste = () => (state.clipboard ? placeCopies(state.clipboard) : undefined);

function remove() {
  return run(async () => {
    endLive();
    const s = state.sel;
    if (s.type === 'bodies') {
      const gone = new Set(s.ids);
      state.sel = NONE;
      // The drawings on a deleted object's faces go with it.
      setDoc({ ...state.doc, bodies: state.doc.bodies.filter((b) => !gone.has(b.id)), sketches: state.doc.sketches.filter((k) => !gone.has(k.host)) });
    } else if (s.type === 'sketch') {
      state.sel = NONE;
      setDoc({ ...state.doc, sketches: state.doc.sketches.filter((k) => k.id !== s.id) });
    }
  });
}

// Merge, subtract or intersect: the first body is kept and takes the result.
function combine(kind, ids) {
  return run(async () => {
    endLive();
    const list = ids.map(body).filter(Boolean);
    if (list.length < 2) return;
    failText = `These objects could not be ${{ merge: 'merged', subtract: 'subtracted', intersect: 'intersected' }[kind]}. Faces that only just touch can cause this: overlap the objects a little more.`;
    let mesh;
    try {
      mesh = await op('bool', { op: BOOL_OPS[kind], keys: list.map((b) => b.key) });
    } catch (error) {
      if (error.message !== 'EMPTY') throw error;
      return toast(kind === 'intersect' ? 'These objects do not overlap.' : 'Nothing would be left.');
    }
    const [first, ...rest] = list;
    const gone = new Set(rest.map((b) => b.id));
    state.sel = { type: 'bodies', ids: [first.id] };
    const doc = withBody(state.doc, first.id, { key: mesh.key, prim: null });
    // Drawings on the objects that were taken in now belong to the one that is kept.
    setDoc({ ...doc, bodies: doc.bodies.filter((b) => !gone.has(b.id)), sketches: doc.sketches.map((k) => (gone.has(k.host) ? { ...k, host: first.id } : k)) });
  });
}

function boolButton(kind) {
  const ids = selectedIds();
  if (ids.length >= 2) combine(kind, ids);
  else if (ids.length === 1) setTool(state.tool === `pick-${kind}` ? 'select' : `pick-${kind}`);
}

function setColor(id, color) {
  return run(async () => setDoc(withBody(state.doc, id, { color })));
}

function setName(id, name) {
  const clean = name.trim().slice(0, 40);
  if (!clean || !body(id) || body(id).name === clean) return renderInspector();
  return run(async () => setDoc(withBody(state.doc, id, { name: clean })));
}

// A body's own sizes after a rigid transform, or null if the transform mirrors it and its shape
// is not symmetric.
function movedPrim(b, matrix) {
  if (!b.prim) return null;
  let m = matrix.clone().multiply(new THREE.Matrix4().fromArray(b.prim.m));
  if (matrix.determinant() < 0) {
    const symmetric = MIRROR_KEEPS.includes(b.prim.kind) || (b.prim.kind === 'revolve' && b.prim.p.angle >= 360);
    if (!symmetric) return null;
    m = m.multiply(new THREE.Matrix4().makeScale(-1, 1, 1));
  }
  return { ...b.prim, m: m.toArray() };
}

// New bodies made from others, each by its own rigid transform (a matrix, or steps when it
// mirrors). Returns the new bodies.
async function copiesOf(list, matrixFor, stepsFor) {
  const made = [];
  for (const [index, b] of list.entries()) {
    const matrix = matrixFor(b, index);
    const mesh = stepsFor ? await op('xform', { key: b.key, steps: stepsFor(b, matrix) }) : await placed(b.key, matrix);
    made.push({ id: newId(), name: nextName(kindName(b)), color: b.color, key: mesh.key, prim: movedPrim(b, matrix) });
  }
  return made;
}

// Mirrored copies of the selection, beside it across its right, back or top side, so a half can be
// made whole and merged.
function mirrorCopies(ids, axis) {
  return run(async () => {
    endLive();
    const list = ids.map(body).filter(Boolean);
    if (!list.length) return;
    failText = 'The mirrored copy could not be made.';
    const box = boxOf(ids);
    const i = 'xyz'.indexOf(axis);
    const origin = [0, 0, 0];
    origin[i] = box[i + 3];
    const normal = [0, 0, 0];
    normal[i] = 1;
    const flip = [1, 1, 1];
    flip[i] = -1;
    const matrix = translation(...origin).multiply(new THREE.Matrix4().makeScale(...flip)).multiply(translation(...origin.map((v) => -v)));
    busyAt = [(box[0] + box[3]) / 2 + (i === 0 ? box[3] - box[0] : 0), (box[1] + box[4]) / 2 + (i === 1 ? box[4] - box[1] : 0), (box[2] + box[5]) / 2];
    const made = await copiesOf(list, () => matrix, () => [{ m: { normal, origin } }]);
    state.sel = { type: 'bodies', ids: made.map((b) => b.id) };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, ...made] });
  });
}

// Lines the selected objects up on one axis: by their low sides (at = 0), middles (0.5) or high
// sides (1), within the box around them all.
function alignBodies(ids, axis, at) {
  const box = boxOf(ids);
  const i = 'xyz'.indexOf(axis);
  const target = box[i] + at * (box[i + 3] - box[i]);
  return transformEach(ids, (b) => {
    const own = meshOf(b).bbox;
    const d = [0, 0, 0];
    d[i] = target - (own[i] + at * (own[i + 3] - own[i]));
    return Math.abs(d[i]) > 1e-9 ? translation(...d) : null;
  });
}

// Moves the selected objects, in the order they were selected, so that each touches the one before
// it: on its right (x), behind it (y) or on top of it (z). The first stays where it is.
function touchBodies(ids, axis) {
  const i = 'xyz'.indexOf(axis);
  const list = ids.map(body).filter(Boolean);
  if (list.length < 2) return undefined;
  const shift = new Map();
  let reach = meshOf(list[0]).bbox[i + 3];
  for (const b of list.slice(1)) {
    const own = meshOf(b).bbox;
    const d = reach - own[i];
    shift.set(b.id, d);
    reach = own[i + 3] + d;
  }
  return transformEach(ids, (b) => {
    const d = [0, 0, 0];
    d[i] = shift.get(b.id) ?? 0;
    return Math.abs(d[i]) > 1e-9 ? translation(...d) : null;
  });
}

function hollowBody(id, face, wall) {
  return run(async () => {
    endLive();
    const b = body(id);
    if (!b) return undefined;
    let mesh;
    try {
      mesh = await op('hollow', { key: b.key, face, wall });
    } catch {
      return toast('This object cannot be hollowed with walls that thick.');
    }
    state.sel = { type: 'bodies', ids: [id] };
    setDoc(withBody(state.doc, id, { key: mesh.key, prim: null }));
    return undefined;
  });
}

// Copies of an object in a row (each step its size plus the gap along X or Y) or in a ring about a
// center on the bed. The count includes the object itself.
const repeat = { mode: 'row', count: 3, gap: 5, along: 'x', cx: 0, cy: 0 };
let hollowWall = 2; // millimeters
function repeatCopies(id) {
  return run(async () => {
    endLive();
    const b = body(id);
    if (!b) return;
    failText = 'The copies could not be made.';
    const box = meshOf(b).bbox;
    const n = repeat.count;
    const steps = Array.from({ length: n - 1 }, (_, k) => k + 1);
    let matrices;
    if (repeat.mode === 'row') {
      const i = repeat.along === 'x' ? 0 : 1;
      const step = box[i + 3] - box[i] + repeat.gap;
      matrices = steps.map((k) => translation(i === 0 ? k * step : 0, i === 1 ? k * step : 0, 0));
    } else {
      const center = new THREE.Vector3(repeat.cx, repeat.cy, 0);
      matrices = steps.map((k) => turnAbout(center, AXES.z, (360 * k) / n));
    }
    busyAt = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2];
    const made = await copiesOf(matrices.map(() => b), (_, index) => matrices[index]);
    state.sel = { type: 'bodies', ids: [id, ...made.map((c) => c.id)] };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, ...made] });
  });
}

// What would go wrong when printing each object: off the bed, below it, or floating with nothing
// under it. An object counts as supported when it rests on the bed or touches one that is.
function printIssues() {
  const bed = state.doc.bed;
  const tol = 0.01;
  const items = state.doc.bodies.map((b) => ({ b, box: meshOf(b).bbox }));
  const touch = (a, c) => [0, 1, 2].every((i) => a[i] <= c[i + 3] + tol && c[i] <= a[i + 3] + tol);
  const held = new Set(items.filter((it) => it.box[2] <= tol).map((it) => it.b.id));
  for (let grew = true; grew;) {
    grew = false;
    for (const it of items) {
      if (held.has(it.b.id) || !items.some((o) => held.has(o.b.id) && touch(it.box, o.box))) continue;
      held.add(it.b.id);
      grew = true;
    }
  }
  const issues = new Map();
  for (const { b, box } of items) {
    if (box[0] < -bed.w / 2 - tol || box[3] > bed.w / 2 + tol || box[1] < -bed.d / 2 - tol || box[4] > bed.d / 2 + tol) issues.set(b.id, 'Off the bed');
    else if (box[2] < -tol) issues.set(b.id, 'Below the bed');
    else if (!held.has(b.id)) issues.set(b.id, `Floating ${G.fmt(box[2])} mm up`);
  }
  return issues;
}

function setBed(patch) {
  return run(async () => setDoc({ ...state.doc, bed: { ...state.doc.bed, ...patch } })).then(() => settingsSync());
}

function step(by) {
  return run(async () => {
    endLive();
    const at = state.at + by;
    if (at < 0 || at >= state.history.length) return;
    state.at = at;
    state.doc = state.history[at];
    scheduleSave();
    refresh();
  });
}

function nudge(dx, dy, dz) {
  const ids = selectedIds();
  if (!ids.length) return;
  const d = state.snap || 1;
  transformBodies(ids, translation(dx * d, dy * d, dz * d));
}

// ---------- Tools ----------

function setTool(tool, redraw = true) {
  // A tool that draws on an upright board turns the view to face it. Leaving the board goes back
  // to the view the model was seen from before; going from one board to another keeps that view.
  const had = state.revolve || state.upright;
  const back = had ? had.back : view.pose();
  if (state.revolve && tool !== 'revolve') {
    view.setBoard(null);
    state.revolve = null;
  }
  state.tool = tool;
  showUpright(back);
  if (tool === 'revolve' && !state.revolve) {
    // The axis stands where a new solid would land, but in front of everything on the bed, so
    // nothing hides the board.
    const [x, y] = landingSpot();
    const front = Math.min(y, ...state.doc.bodies.map((b) => meshOf(b).bbox[1] - 15));
    const at = [x, Math.max(-state.doc.bed.d / 2, G.snapTo(front, 5))];
    state.revolve = { at, plane: { o: [at[0], at[1], 0], x: [1, 0, 0], n: [0, -1, 0] }, back };
    view.faceOn(showBoard());
  }
  if (had && !state.revolve && !state.upright) view.look(back);
  state.poly = null;
  view.setDraft(null);
  view.setHover(null);
  hoverKey = '';
  if (redraw) {
    updateHandles();
    updateChrome();
  }
}

// The Revolve tool's drawing board, as wide as the bed and across the axis. Returns the box it fills.
function showBoard() {
  const [x, y] = state.revolve.at;
  const half = Math.max(state.doc.bed.w, state.doc.bed.d) / 2;
  view.setBoard({ at: [x, y], half, height: half * 1.5 });
  return [x - half, y, 0, x + half, y, half * 1.5];
}

// What a tap at (x, y) would select. With one object in focus its faces and edges come first.
function targetAt(x, y, touch, additive) {
  const s = state.sel;
  const hit = view.pick(x, y);
  const sketch = view.pickSketch(x, y);
  const focus = additive ? null : s.type === 'bodies' && s.ids.length === 1 ? s.ids[0] : s.type === 'face' || s.type === 'edges' ? s.bodyId : null;
  if (focus != null) {
    const edge = view.pickEdge(x, y, focus, touch ? 16 : 9);
    if (edge) return { type: 'edge', id: focus, edge: edge.edge };
    if (hit && hit.id === focus && !(sketch && sketch.distance < hit.distance)) return { type: 'face', id: focus, hit };
  }
  if (sketch && !(hit && hit.distance < sketch.distance - 0.1)) return { type: 'sketch', id: sketch.id };
  if (hit) return { type: 'body', id: hit.id };
  return NONE;
}

function tap(pos, touch, shift) {
  if (state.tool === 'poly' || state.tool === 'revolve') return polyTap(pos, touch);
  if (state.tool.startsWith('pick-')) {
    const kind = state.tool.slice(5);
    const ids = selectedIds();
    const hit = view.pick(pos.x, pos.y);
    setTool('select');
    if (kind === 'hollow') {
      const b = hit && ids.length === 1 && hit.id === ids[0] ? body(hit.id) : null;
      if (!b) return undefined;
      select({ type: 'face', bodyId: b.id, key: b.key, face: hit.face, planar: hit.planar, point: hit.point.toArray(), n: G.planeFrom(hit.point.toArray(), hit.normal.toArray()).n });
      openHollowPad();
      return undefined;
    }
    if (hit && ids.length && !ids.includes(hit.id)) combine(kind, [...ids, hit.id]);
    return undefined;
  }
  if (state.tool !== 'select') return undefined;
  const additive = shift || state.multi;
  const target = targetAt(pos.x, pos.y, touch, additive);
  endLive();
  const s = state.sel;
  if (target.type === 'edge') {
    const b = body(target.id);
    const had = s.type === 'edges' && s.bodyId === b.id ? s.edges : [];
    const edges = had.includes(target.edge) ? had.filter((e) => e !== target.edge) : [...had, target.edge];
    state.sel = edges.length
      ? { type: 'edges', bodyId: b.id, key: b.key, edges, chamfer: s.type === 'edges' && s.chamfer, frame: G.edgeFrame(meshOf(b), edges[edges.length - 1]) }
      : { type: 'bodies', ids: [b.id] };
  } else if (target.type === 'face') {
    const b = body(target.id);
    const same = s.type === 'face' && s.bodyId === b.id && s.face === target.hit.face;
    state.sel = same
      ? { type: 'bodies', ids: [b.id] }
      : { type: 'face', bodyId: b.id, key: b.key, face: target.hit.face, planar: target.hit.planar, point: target.hit.point.toArray(), n: G.planeFrom(target.hit.point.toArray(), target.hit.normal.toArray()).n };
  } else if (target.type === 'body') {
    if (additive) {
      const ids = selectedIds();
      const next = ids.includes(target.id) ? ids.filter((id) => id !== target.id) : [...ids, target.id];
      state.sel = next.length ? { type: 'bodies', ids: next } : NONE;
    } else state.sel = { type: 'bodies', ids: [target.id] };
  } else if (target.type === 'sketch') {
    state.sel = { type: 'sketch', id: target.id };
  } else if (!additive) {
    state.sel = NONE;
  }
  refresh();
  return undefined;
}

// ---------- Drawing flat shapes ----------

// Drawing on an upright board: through the middle of the model, facing the front or the right
// side, with the view turned to face it while a drawing tool is in use. back: the view to return
// to when the board is put away, which is the caller's to do.
const DRAW_TOOLS = ['rect', 'circle', 'poly', 'free'];
function showUpright(back) {
  const want = DRAW_TOOLS.includes(state.tool) && state.drawOn !== 'bed' ? state.drawOn : null;
  const had = state.upright;
  if (had && had.on === want) return;
  if (!want) {
    if (had) view.setBoard(null);
    state.upright = null;
    return;
  }
  const box = state.doc.bodies.length ? G.unionBox(state.doc.bodies.map((b) => meshOf(b).bbox)) : null;
  const side = want === 'side';
  const cx = box ? G.snapTo((box[0] + box[3]) / 2, state.snap || 1) : 0;
  const cy = box ? G.snapTo((box[1] + box[4]) / 2, state.snap || 1) : 0;
  const plane = side ? G.planeFrom([cx, 0, 0], [1, 0, 0]) : G.planeFrom([0, cy, 0], [0, -1, 0]);
  state.upright = { on: want, plane, back, at: side ? [cx, 0] : [0, cy], side, top: box ? box[5] + 20 : 0 };
  showUprightBoard();
  view.setView(side ? 'right' : 'front');
}

// The board is as wide as the bed, and taller than the model.
function showUprightBoard() {
  const { at, side, top } = state.upright;
  const half = Math.max(state.doc.bed.w, state.doc.bed.d) / 2;
  view.setBoard({ at, half, height: Math.max(half * 1.5, top), side, axis: false });
}

function setDrawOn(where) {
  const had = state.upright;
  const back = had ? had.back : view.pose();
  state.drawOn = where;
  state.poly = null;
  view.setDraft(null);
  showUpright(back);
  if (had && !state.upright) view.look(back);
  updateChrome();
}

// The plane a drawing starts on: the upright board, the flat face under the pointer, or the bed.

function drawSurface(pos) {
  if (state.upright) {
    const { plane } = state.upright;
    return view.planePoint(pos.x, pos.y, V(plane.o), V(plane.n)) ? { plane, host: null } : null;
  }
  const hit = view.pick(pos.x, pos.y);
  if (hit) {
    if (!hit.planar) {
      toast('Draw on a flat face or on the bed.');
      return null;
    }
    return { plane: G.planeFrom(hit.point.toArray(), hit.normal.toArray()), host: hit.id, face: hit.face };
  }
  return view.planePoint(pos.x, pos.y, new THREE.Vector3(), AXES.z) ? { plane: G.GROUND, host: null } : null;
}

// Where the pointer is on a plane, in the plane's own coordinates: as it is, and snapped.
function planeRaw(plane, pos) {
  const point = view.planePoint(pos.x, pos.y, V(plane.o), V(plane.n));
  return point && point.distanceTo(view.camera.position) < view.cam.dist * 25 ? G.toPlane(plane, point.toArray()) : null;
}

function planeUV(plane, pos) {
  const at = planeRaw(plane, pos);
  return at && [G.snapTo(at[0], state.snap), G.snapTo(at[1], state.snap)];
}

// Where a circle drawn on a face is likely meant to be centered: the middle of the face, and the
// centers of the round edges and other circles on it. In the plane's coordinates.
function faceCenters({ plane, host, face }, skip = null) {
  const border = G.faceBorder(meshOf(body(host)), plane, face);
  const others = state.doc.sketches
    .filter((k) => k.id !== skip && k.host === host && k.profile.kind === 'circle' && G.vec.dot(k.plane.n, plane.n) > 0.999)
    .map((k) => G.fromPlane(k.plane, k.profile.cx, k.profile.cy))
    .filter((p) => Math.abs(G.vec.dot(G.vec.sub(p, plane.o), plane.n)) < 1e-3)
    .map((p) => G.toPlane(plane, p));
  return [border.middle, ...border.circles.map((circle) => circle.center), ...others];
}

function drawGesture(start, touch) {
  const surface = drawSurface(start);
  let a = surface && planeUV(surface.plane, start);
  if (!a) return idleGesture();
  const { plane, host } = surface;
  // A circle started close to a center on the face starts on it, whatever the snap.
  let centered = false;
  if (state.tool === 'circle' && host != null) {
    const raw = planeRaw(plane, start);
    const reach = (touch ? 16 : 10) * view.wpp(V(G.fromPlane(plane, ...raw)));
    const near = faceCenters(surface).map((p) => ({ p, d: Math.hypot(p[0] - raw[0], p[1] - raw[1]) })).filter((o) => o.d <= reach).sort((p, q) => p.d - q.d)[0];
    if (near) {
      a = near.p;
      centered = true;
    }
  }
  let profile = null;
  let at = start;
  return {
    type: 'draw',
    move(pos) {
      const b = planeUV(plane, pos);
      if (!b) return;
      at = pos;
      if (state.tool === 'rect') {
        const w = Math.abs(b[0] - a[0]);
        const height = Math.abs(b[1] - a[1]);
        profile = w > 0 && height > 0 ? { kind: 'rect', cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, w, h: height } : null;
      } else {
        const r = G.snapTo(Math.hypot(b[0] - a[0], b[1] - a[1]), state.snap);
        profile = r > 0 ? { kind: 'circle', cx: a[0], cy: a[1], r } : null;
      }
      view.setDraft(profile ? { plane, profile } : null);
      setLabel(profile ? `${G.profileLabel(profile)}${centered ? ' · centered' : ''}` : null, () => ({ x: at.x, y: at.y - 34 }));
    },
    end() {
      this.cancel();
      if (profile) addSketch(plane, profile, host);
    },
    cancel() {
      view.setDraft(null);
      setLabel(null);
    }
  };
}

let strokeEnded = -Infinity; // when the last freehand stroke ended

// A freehand stroke. On the bed or a flat face it is a closed outline to pull up; beside the Revolve
// axis it is half the outline of a solid.
function strokeGesture(start, touch) {
  const revolve = state.revolve;
  const surface = revolve ? { plane: revolve.plane, host: null } : drawSurface(start);
  const first = surface && planeRaw(surface.plane, start);
  if (!first) return idleGesture();
  const { plane, host } = surface;
  const raw = [first];
  const px = view.wpp(V(G.fromPlane(plane, ...first))); // millimeters to a pixel, where the stroke is
  let last = start;
  return {
    type: 'draw',
    move(pos) {
      if (Math.hypot(pos.x - last.x, pos.y - last.y) < 2) return;
      const point = planeRaw(plane, pos);
      if (!point) return;
      last = pos;
      raw.push(point);
      const poly = revolve && state.poly;
      const pts = poly ? [...poly.pts, ...raw.map(([u, v]) => [Math.abs(u), Math.max(0, v)])] : raw;
      view.setDraft({ plane, profile: { kind: 'path', pts, dot: px * 5 }, mirror: Boolean(revolve) });
    },
    end() {
      view.setDraft(null);
      strokeEnded = performance.now();
      if (!revolve) freeStroke(plane, host, raw, px);
      // A tap that slipped still places a corner.
      else if (G.pathLength(raw) < 24 * px) polyTap(start, touch);
      else revolveStroke(raw, px, touch);
    },
    cancel() {
      view.setDraft(null);
      polyDraft(null);
    }
  };
}

function freeStroke(plane, host, raw, px) {
  const pts = G.tidyStroke(G.trimLoop(raw, 1.5 * STROKE_STEP * px) || raw, true, STROKE_STEP * px);
  const area = pts ? G.polygonArea(pts) : 0;
  if (Math.abs(area) < (20 * px) ** 2) return toast('Draw a closed outline in one stroke.');
  if (G.crossesItself(pts)) return toast('The outline crosses itself.');
  return addSketch(plane, { kind: 'free', pts: area > 0 ? pts : pts.reverse() }, host);
}

// The longest stretch of an outline on the drawing side of the axis. Where the stroke runs across
// the axis, the stretch ends on it.
function besideAxis(pts) {
  const onAxis = (a, b) => [0, a[1] + ((b[1] - a[1]) * a[0]) / (a[0] - b[0])];
  let best = [];
  let stretch = [];
  pts.forEach((p, i) => {
    const before = pts[i - 1];
    if (p[0] > 0) {
      if (before && before[0] <= 0) stretch.push(onAxis(before, p));
      stretch.push(p);
      return;
    }
    if (before && before[0] > 0) stretch.push(onAxis(before, p));
    if (stretch.length > best.length) best = stretch;
    stretch = [];
  });
  return stretch.length > best.length ? stretch : best;
}

// A stroke beside the Revolve axis, as [distance from the axis, height] points. On its own, a loop
// clear of the axis makes a ring, and a stroke from the axis back to it is revolved at once.
// Anything else is a curve in the outline being placed: it goes on from the last corner if it
// starts there, else a straight line joins it on, and taps or more strokes can follow.
function revolveStroke(raw, px, touch) {
  const side = raw.reduce((sum, p) => sum + p[0], 0) < 0 ? -1 : 1;
  const pts = raw.map(([u, v]) => [side * u, Math.max(0, v)]);
  const step = STROKE_STEP * px;
  let poly = state.poly;
  if (!poly) {
    const loop = G.trimLoop(pts, 1.5 * step);
    if (loop && loop.every((p) => p[0] > 0)) return revolveOutline(G.tidyStroke(loop, true, step), true, true, px);
  }
  const stretch = besideAxis(pts);
  const curve = stretch.length > 1 ? G.tidyStroke(stretch, false, step) : null;
  if (!curve) return toast('Draw half the outline of the solid beside the axis.');
  // An end drawn close to the axis is meant to touch it.
  for (const end of [curve[0], curve[curve.length - 1]]) if (end[0] < 10 * px) end[0] = 0;
  if (!poly) {
    if (curve[0][0] === 0 && curve[curve.length - 1][0] === 0) return revolveOutline(curve, false, true, px);
    poly = state.poly = { plane: state.revolve.plane, host: null, pts: [], runs: [], revolve: true };
  }
  if (poly.pts.length + curve.length > 500) return toast('The outline has too many points. Revolve it, or remove some with Backspace.');
  const last = poly.pts[poly.pts.length - 1];
  const joined = last && Math.hypot(curve[0][0] - last[0], curve[0][1] - last[1]) < (touch ? 22 : 12) * px;
  const from = joined ? poly.pts.length - 1 : poly.pts.length;
  poly.pts.push(...(joined ? curve.slice(1) : curve));
  poly.runs.push([from, poly.pts.length - 1]);
  // An outline from the axis that a curve brings back to it is done.
  if (poly.pts[0][0] === 0 && poly.pts[poly.pts.length - 1][0] === 0 && poly.pts.length > 2) return void polyClose();
  polyDraft(null);
  updateChrome();
  return undefined;
}

// Checks an outline beside the axis and revolves it. Returns whether it was good to revolve.
function revolveOutline(pts, closed, smooth, px, runs = []) {
  const level = pts && Math.abs(pts[0][1] - pts[pts.length - 1][1]) < 1e-6;
  const outline = !pts || closed || level ? pts : [...pts, [0, pts[pts.length - 1][1]], [0, pts[0][1]]];
  if (!outline || outline.length < 3 || Math.abs(G.polygonArea(outline)) < Math.max(1e-6, (12 * px) ** 2)) {
    toast('Draw half the outline of the solid beside the axis.');
    return false;
  }
  if (G.crossesItself(outline)) {
    toast('The outline crosses itself.');
    return false;
  }
  addRevolve(pts, closed, smooth, runs);
  return true;
}

// Corners placed by taps: a polygon on the bed or a face, or an outline beside the Revolve axis,
// which is kept as [distance from the axis, height].
function polyPoint(poly, pos, snapped = true) {
  const at = snapped ? planeUV(poly.plane, pos) : planeRaw(poly.plane, pos);
  return at && poly.revolve ? [Math.abs(at[0]), Math.max(0, at[1])] : at;
}

function polyDraft(hover) {
  const poly = state.poly;
  if (!poly) return;
  const pts = hover ? [...poly.pts, hover] : poly.pts;
  const first = V(G.fromPlane(poly.plane, ...poly.pts[0]));
  view.setDraft({ plane: poly.plane, profile: { kind: 'path', pts, dot: view.wpp(first) * 7 }, mirror: poly.revolve });
}

function polyTap(pos, touch) {
  if (!state.poly) {
    const surface = state.revolve ? { plane: state.revolve.plane, host: null } : drawSurface(pos);
    if (!surface) return;
    state.poly = { ...surface, pts: [], runs: [], revolve: Boolean(state.revolve) };
  }
  const poly = state.poly;
  const uv = polyPoint(poly, pos);
  const at = polyPoint(poly, pos, false);
  if (!uv || !at) return;
  // Tapping the first corner closes the shape.
  const reach = (touch ? 22 : 12) * view.wpp(V(G.fromPlane(poly.plane, ...at)));
  const count = poly.pts.length;
  if (count >= 3 && Math.hypot(poly.pts[0][0] - at[0], poly.pts[0][1] - at[1]) < reach) return void polyClose(true);
  const last = poly.pts[count - 1];
  // Tapping the last corner again finishes, as a double tap does: easy to reach with a finger.
  if (count >= (poly.revolve ? 2 : 3) && Math.hypot(last[0] - at[0], last[1] - at[1]) < reach) return void polyClose();
  if (!last || last[0] !== uv[0] || last[1] !== uv[1]) poly.pts.push(uv);
  polyDraft(null);
  updateChrome();
}

// ring: a revolved outline closed on itself, clear of the axis.
function polyClose(ring = false) {
  const poly = state.poly;
  if (!poly) return undefined;
  if (poly.revolve) {
    // The corners go at once, so a second tap or key cannot revolve the outline twice.
    if (poly.pts.length >= 2 && revolveOutline(poly.pts, ring, false, 0, poly.runs)) {
      state.poly = null;
      view.setDraft(null);
      updateChrome();
    }
    return undefined;
  }
  const area = poly.pts.length >= 3 ? G.polygonArea(poly.pts) : 0;
  if (Math.abs(area) < 1e-6) return toast('A shape needs at least three corners.');
  if (G.crossesItself(poly.pts)) return toast('The outline crosses itself.');
  addSketch(poly.plane, { kind: 'poly', pts: area > 0 ? poly.pts : poly.pts.slice().reverse() }, poly.host);
  return undefined;
}

// ---------- Pointer gestures ----------

const pointers = new Map();
let gesture = null;

const local = (event) => {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
};
const idleGesture = () => ({ type: 'idle', move() {}, end() {}, cancel() {} });
const cursor = (name) => { canvas.dataset.cursor = name; };

// click: what a press that does not move does instead, if anything.
function orbitGesture(start, pan, click = null) {
  let last = start;
  let moved = false;
  return {
    type: 'look',
    move(pos) {
      moved ||= Math.hypot(pos.x - start.x, pos.y - start.y) >= 5;
      if (pan) view.pan(pos.x - last.x, pos.y - last.y);
      else view.orbit(pos.x - last.x, pos.y - last.y);
      last = pos;
    },
    end() {
      if (click && !moved) click();
    },
    cancel() {}
  };
}

function pinchGesture() {
  const read = () => {
    const [a, b] = [...pointers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
  };
  let last = read();
  return {
    type: 'pinch',
    move() {
      if (pointers.size < 2) return;
      const now = read();
      view.pan(now.x - last.x, now.y - last.y);
      if (last.d > 0 && now.d > 0) view.zoomAt(last.d / now.d, now.x, now.y);
      last = now;
    },
    end() {},
    cancel() {}
  };
}

// Dragging the selected drawing slides it across its own plane: over its face, or over the bed.
// It stays on its object, so it still goes with the object when that moves. Its center snaps,
// one direction at a time, to the lines through the middle of its face (or of the bed) and
// through the centers of round edges and circles there; otherwise it moves in Snap steps.
function sketchDragGesture(start, touch) {
  const sketch = activeSketch();
  const from = sketch && planeRaw(sketch.plane, start);
  if (!from) return orbitGesture(start, false);
  const c0 = G.profileCenter(sketch.profile);
  const host = sketch.host != null && body(sketch.host);
  let centers = [];
  if (host) {
    const face = G.faceAt(meshOf(host), sketch.plane, c0);
    if (face >= 0) centers = faceCenters({ plane: sketch.plane, host: host.id, face }, sketch.id);
  } else if (Math.abs(sketch.plane.n[2]) > 0.999 && Math.abs(sketch.plane.o[2]) < 1e-6) {
    centers = [G.toPlane(sketch.plane, [0, 0, 0])]; // the middle of the bed
  }
  const reach = (touch ? 16 : 10) * view.wpp(V(G.fromPlane(sketch.plane, ...c0)));
  let offset = [0, 0];
  let locked = [false, false];
  let at = null;
  cursor('dragging');
  const stop = () => {
    setLabel(null);
    cursor('');
  };
  return {
    type: 'drag',
    move(pos) {
      const to = planeRaw(sketch.plane, pos);
      if (!to) return;
      at = pos;
      const raw = [to[0] - from[0], to[1] - from[1]];
      locked = [false, false];
      offset = [0, 1].map((i) => {
        const want = c0[i] + raw[i];
        const near = centers.map((p) => p[i]).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0];
        if (near != null && Math.abs(near - want) <= reach) {
          locked[i] = true;
          return near - c0[i];
        }
        return G.snapTo(raw[i], state.snap);
      });
      view.setSketches(state.doc.sketches.map((k) => (k.id === sketch.id ? shiftedSketch(k, offset) : k)), sketch.id);
      const note = locked[0] && locked[1] ? ' (centered)' : locked[0] || locked[1] ? ' (center line)' : '';
      setLabel(`${G.fmt(offset[0])}, ${G.fmt(offset[1])} mm${note}`, () => ({ x: at.x, y: at.y - 40 }));
    },
    end() {
      stop();
      if (offset[0] || offset[1]) moveSketch(sketch.id, offset);
      else refresh();
    },
    cancel() {
      stop();
      refresh();
    }
  };
}

// Dragging a selected object slides it over the bed.
function bodyDragGesture(hit) {
  const ids = selectedIds().slice();
  const from = hit.point.clone();
  let dx = 0;
  let dy = 0;
  let at = null;
  cursor('dragging');
  const stop = () => {
    setLabel(null);
    cursor('');
  };
  return {
    type: 'drag',
    move(pos) {
      const to = view.planePoint(pos.x, pos.y, from, AXES.z);
      if (!to || to.distanceTo(view.camera.position) > view.cam.dist * 25) return;
      at = pos;
      dx = G.snapTo(to.x - from.x, state.snap);
      dy = G.snapTo(to.y - from.y, state.snap);
      state.previewM = translation(dx, dy, 0);
      view.previewTransform(ids, state.previewM);
      updateHandles();
      setLabel(`${G.fmt(dx)}, ${G.fmt(dy)} mm`, () => ({ x: at.x, y: at.y - 40 }));
    },
    end() {
      stop();
      transformBodies(ids, translation(dx, dy, 0));
    },
    cancel() {
      stop();
      state.previewM = null;
      view.previewTransform([], null);
      updateHandles();
    }
  };
}

function moveGesture(handle, start) {
  const ids = selectedIds().slice();
  const origin = handle.origin.clone();
  const dir = handle.dir;
  const from = axisParam(view.ray(start.x, start.y), origin, dir);
  let d = 0;
  handles.setActive(handle.id);
  const stop = () => {
    handles.setActive(null);
    setLabel(null);
  };
  return {
    type: 'handle',
    move(pos) {
      const now = from == null ? null : axisParam(view.ray(pos.x, pos.y), origin, dir);
      if (now == null) return;
      d = G.snapTo(now - from, state.snap);
      state.previewM = translation(dir.x * d, dir.y * d, dir.z * d);
      view.previewTransform(ids, state.previewM);
      updateHandles();
      setLabel(`${G.fmt(d)} mm`);
    },
    end() {
      stop();
      transformBodies(ids, translation(dir.x * d, dir.y * d, dir.z * d));
    },
    cancel() {
      stop();
      state.previewM = null;
      view.previewTransform([], null);
      updateHandles();
    }
  };
}

function rotateGesture(handle, start) {
  const ids = selectedIds().slice();
  const center = handle.origin.clone();
  const axis = handle.dir;
  const middle = view.toScreen(center);
  // A turn about an axis pointing at the viewer looks counterclockwise on screen.
  const facing = new THREE.Vector3().subVectors(view.camera.position, center).dot(axis) >= 0 ? 1 : -1;
  let previous = Math.atan2(middle.y - start.y, start.x - middle.x);
  let swept = 0;
  let angle = 0;
  handles.setActive(handle.id);
  const stop = () => {
    handles.setActive(null);
    setLabel(null);
  };
  return {
    type: 'handle',
    move(pos) {
      const now = Math.atan2(middle.y - pos.y, pos.x - middle.x);
      swept += Math.atan2(Math.sin(now - previous), Math.cos(now - previous));
      previous = now;
      angle = G.snapTo((swept * facing * 180) / Math.PI, state.snap ? 5 : 1);
      state.previewM = turnAbout(center, axis, angle);
      view.previewTransform(ids, state.previewM);
      setLabel(`${G.fmt(angle)}°`);
    },
    end() {
      stop();
      transformBodies(ids, turnAbout(center, axis, angle));
    },
    cancel() {
      stop();
      state.previewM = null;
      view.previewTransform([], null);
    }
  };
}

// The orange arrow: pull a face or a drawing, or round the selected edges.
function opGesture(handle, start) {
  const before = state.live ? state.live.value : 0;
  const rounding = state.sel.type === 'edges';
  const stepSize = rounding && state.snap ? Math.min(state.snap, 0.5) : state.snap;
  const from = axisParam(view.ray(start.x, start.y), handle.base, handle.dir);
  let value = before;
  handles.setActive('op');
  return {
    type: 'handle',
    move(pos) {
      const now = from == null ? null : axisParam(view.ray(pos.x, pos.y), handle.base, handle.dir);
      if (now == null) return;
      let next = G.snapTo(before + now - from, stepSize);
      if (rounding) next = Math.max(0, next);
      if (next === value) return;
      value = next;
      const live = beginLive();
      const thin = live && next < pullFloor(live);
      setLabel(thin ? TOO_THIN : liveLabel(live, value), null, thin);
      liveSet(value);
    },
    end() {
      handles.setActive(null);
      liveCommit().then(() => setLabel(null));
    },
    cancel() {
      handles.setActive(null);
      setLabel(null);
      liveSet(before);
      liveCommit();
    }
  };
}

// A press becomes a drag only once it moves, so a tap on a handle still reaches the face or edge
// under it.
function startGesture(pos, event) {
  const touch = event.pointerType === 'touch';
  view.setHover(null);
  hoverKey = '';
  if (state.tool === 'rect' || state.tool === 'circle') return drawGesture(pos, touch);
  if (state.tool === 'free') return strokeGesture(pos, touch);
  return { type: 'pending', start: pos, touch, shift: event.shiftKey, handle: state.tool === 'select' ? handles.pick(pos.x, pos.y, touch) : null };
}

// A press that has started to move: drag the handle under it, slide the selected object, or look
// around.
function promote(pending) {
  const handle = pending.handle;
  if (handle) return handle.id === 'op' ? opGesture(handle, pending.start) : handle.kind === 'turn' ? rotateGesture(handle, pending.start) : moveGesture(handle, pending.start);
  // Beside the Revolve axis a drag draws the outline, or a curve on from its last corner.
  if (state.tool === 'revolve' && !pending.shift) return strokeGesture(pending.start, pending.touch);
  if (state.tool === 'select' && !pending.shift && state.sel.type === 'bodies') {
    const hit = view.pick(pending.start.x, pending.start.y);
    if (hit && state.sel.ids.includes(hit.id)) return bodyDragGesture(hit);
  }
  if (state.tool === 'select' && !pending.shift && state.sel.type === 'sketch' && liveValue() === 0) {
    const hit = view.pickSketch(pending.start.x, pending.start.y);
    if (hit && hit.id === state.sel.id) return sketchDragGesture(pending.start, pending.touch);
  }
  return orbitGesture(pending.start, pending.shift);
}

function cancelGesture() {
  if (gesture && gesture.cancel) gesture.cancel();
  gesture = null;
}

canvas.addEventListener('pointerdown', (event) => {
  canvas.dataset.pointerFocus = '';
  if (!state.ready) return;
  // Capture keeps a drag alive outside the canvas. It can be refused (a pointer that is already
  // gone), and the drag then simply ends at the canvas edge.
  try { canvas.setPointerCapture(event.pointerId); } catch { /* not captured */ }
  const pos = local(event);
  pointers.set(event.pointerId, pos);
  if (pointers.size === 2) {
    cancelGesture();
    gesture = pinchGesture();
  } else if (pointers.size === 1) {
    // A right-click finishes the corners being placed; a right drag pans, as always.
    const finish = event.button === 2 && state.poly ? () => polyClose() : null;
    gesture = event.pointerType === 'mouse' && event.button !== 0 ? orbitGesture(pos, true, finish) : startGesture(pos, event);
  }
});

canvas.addEventListener('pointermove', (event) => {
  if (!pointers.has(event.pointerId)) {
    if (event.pointerType === 'mouse') hover(local(event));
    return;
  }
  const pos = local(event);
  pointers.set(event.pointerId, pos);
  if (!gesture) return;
  if (gesture.type === 'pinch') return void gesture.move();
  if (pointers.size > 1) return;
  if (gesture.type === 'pending') {
    if (Math.hypot(pos.x - gesture.start.x, pos.y - gesture.start.y) < (gesture.touch ? 9 : 5)) return;
    gesture = promote(gesture);
  }
  gesture.move(pos);
});

function release(event, cancelled) {
  if (!pointers.delete(event.pointerId)) return;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  if (!gesture) return;
  if (gesture.type === 'pinch' || cancelled) {
    cancelGesture();
    // A finger still down after a pinch must not start dragging things.
    if (pointers.size) gesture = idleGesture();
    return;
  }
  if (pointers.size) return;
  const done = gesture;
  gesture = null;
  if (done.type === 'pending') tap(done.start, done.touch, done.shift);
  else done.end();
}
canvas.addEventListener('pointerup', (event) => release(event, false));
canvas.addEventListener('pointercancel', (event) => release(event, true));
canvas.addEventListener('contextmenu', (event) => event.preventDefault());
canvas.addEventListener('blur', () => delete canvas.dataset.pointerFocus);
// The mark under the pointer goes when the pointer leaves the model for a panel, and a change to
// the model must not bring it back where the pointer last was.
canvas.addEventListener('pointerleave', () => {
  if (hoverFrame) cancelAnimationFrame(hoverFrame);
  hoverFrame = 0;
  hoverPos = null;
  if (hoverKey) view.setHover(null);
  hoverKey = '';
  // Nor does the side to the next corner follow the pointer off the model, to the Revolve button.
  if (state.poly && state.poly.pts.length) polyDraft(null);
});
// The browser counts the end of a stroke as a click, so a tap soon after one is not a double-click.
canvas.addEventListener('dblclick', () => {
  if (performance.now() - strokeEnded > 800) polyClose();
});

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  if (!state.ready) return;
  const pos = local(event);
  const delta = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
  view.zoomAt(Math.exp(delta * (event.ctrlKey ? 0.01 : 0.0015)), pos.x, pos.y);
}, { passive: false });

// Trackpad pinch in Safari.
let pinchScale = 1;
canvas.addEventListener('gesturestart', (event) => { event.preventDefault(); pinchScale = event.scale || 1; });
canvas.addEventListener('gesturechange', (event) => {
  event.preventDefault();
  if (pointers.size || !event.scale) return;
  view.zoomAt(pinchScale / event.scale, view.size.w / 2, view.size.h / 2);
  pinchScale = event.scale;
});

// Mouse only: show what a click would select.
let hoverKey = ''; // what the mark shows; a face or edge by its shape's key, which changes with the shape
let hoverPos = null;
let hoverFrame = 0;
function hover(pos) {
  hoverPos = pos;
  if (!hoverFrame) hoverFrame = requestAnimationFrame(showHover);
}
function showHover() {
  hoverFrame = 0;
  if (!state.ready || gesture || !hoverPos) return;
  // A moved object is still drawn where it was dropped until the kernel has moved it, but its faces
  // and edges are still where they were: a mark would show a ghost of it there.
  if (state.previewM) {
    if (hoverKey) view.setHover(null);
    hoverKey = '';
    return;
  }
  const { x, y } = hoverPos;
  let key = '';
  let mark = null;
  let shape = '';
  if (state.tool === 'select') {
    if (handles.pick(x, y, false)) shape = 'grab';
    else {
      const target = targetAt(x, y, false, state.multi);
      if (target.type === 'body') { key = `b${target.id}`; mark = { body: target.id }; }
      else if (target.type === 'face') { key = `f${body(target.id).key}:${target.hit.face}`; mark = { face: { payload: meshOf(body(target.id)), index: target.hit.face } }; }
      else if (target.type === 'edge') { key = `e${body(target.id).key}:${target.edge}`; mark = { edges: { payload: meshOf(body(target.id)), indices: [target.edge] } }; }
      if (target.type !== 'none') shape = 'pointer';
      // The selected drawing can be dragged across its plane.
      if (target.type === 'sketch' && state.sel.type === 'sketch' && target.id === state.sel.id && liveValue() === 0) shape = 'grab';
    }
  } else if (state.poly) {
    polyDraft(polyPoint(state.poly, hoverPos));
    shape = 'draw';
  } else if (state.tool === 'pick-hollow') {
    const hit = view.pick(x, y);
    if (hit && selectedIds().includes(hit.id)) { key = `f${body(hit.id).key}:${hit.face}`; mark = { face: { payload: meshOf(body(hit.id)), index: hit.face } }; shape = 'pointer'; }
  } else if (state.tool.startsWith('pick-')) {
    const hit = view.pick(x, y);
    if (hit && !selectedIds().includes(hit.id)) { key = `b${hit.id}`; mark = { body: hit.id }; shape = 'pointer'; }
  } else shape = 'draw';
  cursor(shape);
  if (key !== hoverKey) {
    hoverKey = key;
    view.setHover(mark);
  }
}

// ---------- Inspector ----------

let inspectorKey = null;
let syncs = [];
let fieldCount = 0;

function numField({ label: text, unit = 'mm', get, set, min = -1e5, max = 1e5, digits = 2, title, whole, disabled }) {
  const id = `field-${++fieldCount}`;
  const input = h('input', { id, type: 'text', inputmode: 'decimal', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  let waiting = false;
  const sync = () => {
    waiting = false;
    if (disabled) input.disabled = disabled();
    if (document.activeElement === input) return;
    input.value = G.fmt(get(), digits);
    input.removeAttribute('aria-invalid');
  };
  input.addEventListener('change', () => {
    const value = parseFloat(input.value.replace(',', '.'));
    if (!Number.isFinite(value) || value < min || value > max) {
      toast(Number.isFinite(value) ? `${text} goes from ${G.fmt(min)} to ${G.fmt(max)}${unit ? ` ${unit}` : ''}.` : `${text} needs a number.`);
      return input.setAttribute('aria-invalid', 'true');
    }
    input.removeAttribute('aria-invalid');
    waiting = true;
    return set(whole ? Math.round(value) : value);
  });
  input.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter') input.blur();
  });
  input.addEventListener('focus', () => input.select());
  input.addEventListener('blur', () => { if (!waiting && !input.hasAttribute('aria-invalid')) sync(); });
  syncs.push(sync);
  sync();
  return h('div', { class: 'field' }, h('div', { class: 'field-row' }, h('label', { for: id, title }, text),
    h('div', { class: 'num' }, input, unit ? h('span', { class: 'unit' }, unit) : null)));
}

function textField({ label: text, get, set, max = TEXT_MAX, title }) {
  const id = `field-${++fieldCount}`;
  const input = h('input', { id, type: 'text', class: 'text-input', maxlength: String(max), autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  const sync = () => { if (document.activeElement !== input) input.value = get(); };
  input.addEventListener('change', () => {
    const value = input.value.trim();
    if (!value) return sync();
    return set(value);
  });
  input.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter') input.blur();
  });
  syncs.push(sync);
  sync();
  return h('div', { class: 'field' }, h('label', { for: id, class: 'field-stack-label', title }, text), input);
}

// Fonts for text: the built-in ones, those added, and a way to add another. Figtree is the
// kernel's own; the other built-in fonts are fetched the first time they are used. All are the
// site's OFL fonts as static TTFs with overlapping outlines removed (see fonts/).
const BUILT_IN_FONTS = [
  ['', 'Figtree', null],
  ['DM Serif Display', 'DM Serif Display', 'dm-serif-display-400-latin.ttf'],
  ['IBM Plex Mono', 'IBM Plex Mono', 'ibm-plex-mono-600-latin.ttf'],
  ['Manrope', 'Manrope', 'manrope-800-latin.ttf'],
  ['Unbounded', 'Unbounded', 'unbounded-700-latin.ttf']
];
const fonts = []; // names of the fonts added, in the order they were added
const builtInLoads = new Map(); // name -> promise of whether the kernel has it
let lastFont = ''; // the font new text is made in
const builtInFont = (name) => BUILT_IN_FONTS.find(([value]) => value === name);
const fontKnown = (name) => !name || fonts.includes(name) || Boolean(builtInFont(name));

// Makes sure the kernel has a font before text is made in it. Returns false if it cannot be had:
// a built-in one that would not download, or an added one that is not on this device.
function fontReady(name) {
  const built = builtInFont(name);
  if (!name || !built || !built[2]) return Promise.resolve(!name || fonts.includes(name) || Boolean(built));
  if (!builtInLoads.has(name)) {
    builtInLoads.set(name, fetch(new URL(`../fonts/${built[2]}`, import.meta.url))
      .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error('FONT_FETCH'))))
      .then((data) => kernel.call('font', { name, data }))
      .then(() => true, () => {
        builtInLoads.delete(name);
        return false;
      }));
  }
  return builtInLoads.get(name);
}

function fontPicker(id) {
  const fid = `field-${++fieldCount}`;
  const current = () => (body(id) && body(id).prim && body(id).prim.p.font) || '';
  const added = h('optgroup', { label: 'Added' }, ...fonts.map((name) => h('option', { value: name }, name)));
  const select = h('select', { id: fid, class: 'bed-select' },
    h('optgroup', { label: 'Built in' }, ...BUILT_IN_FONTS.map(([value, label]) => h('option', { value }, label))),
    fonts.length ? added : null,
    h('option', { value: '+' }, 'Add a font…'));
  const sync = () => {
    const name = current();
    // A font that is not here (a model from another device) still shows by name.
    if (!fontKnown(name) && ![...select.options].some((o) => o.value === name)) select.insertBefore(h('option', { value: name }, `${name} (not added)`), select.lastChild);
    select.value = name;
  };
  select.addEventListener('change', () => {
    if (select.value === '+') {
      sync();
      fontTarget = id;
      $('font-input').click();
      return;
    }
    lastFont = select.value;
    setPrim(id, 'font', select.value);
  });
  syncs.push(sync);
  sync();
  return h('div', { class: 'field' }, h('label', { for: fid, class: 'field-stack-label' }, 'Font'), select);
}

// Adds a font to the kernel under a name not yet taken; returns the name, or null if it cannot be read.
async function addFont(name, data) {
  try {
    await kernel.call('font', { name, data });
  } catch {
    return null;
  }
  if (!fonts.includes(name)) fonts.push(name);
  return name;
}

let fontTarget = null; // the text object a font being added is for
async function fontChosen(file) {
  const id = fontTarget;
  fontTarget = null;
  if (!file) return;
  if (file.size > FONT_LIMIT) return void toast('That font file is too large (the limit is 10 MB).');
  const data = await file.arrayBuffer();
  let name = file.name.replace(/\.(ttf|otf|woff)$/i, '').trim().slice(0, 40) || 'Font';
  if (fonts.includes(name) || builtInFont(name)) name = `${name} ${fonts.length + 2}`;
  const added = await addFont(name, data.slice(0));
  if (!added) return void toast('That file is not a font this app can read. Use a TTF, OTF or WOFF file.');
  const stored = await fontStore.load();
  await fontStore.save([...stored.filter((f) => f.name !== name), { name, data }]);
  lastFont = name;
  inspectorKey = null;
  if (id != null && body(id) && body(id).prim && body(id).prim.kind === 'text') setPrim(id, 'font', name);
  else renderInspector();
}

// The Repeat and Align panels under their toolbar buttons, built each time one opens. Their fields
// keep their own syncs, apart from the inspector's.
function panel(build) {
  const saved = syncs;
  syncs = [];
  const children = build();
  const own = syncs;
  syncs = saved;
  return { children, sync: () => { for (const sync of own) sync(); } };
}

function drawRepeatPanel(root = $('menu-repeat')) {
  const draw = () => {
    const { children, sync } = panel(() => {
      const ring = repeat.mode === 'ring';
      const go = h('button', { type: 'button', class: 'btn-primary' }, 'Repeat');
      go.addEventListener('click', () => {
        closeMenus();
        const [id] = selectedIds();
        if (id != null) repeatCopies(id);
      });
      return [
        segmented([['row', 'Row'], ['ring', 'Ring']], () => repeat.mode, (value) => { repeat.mode = value; draw(); }),
        numField({ label: 'Count', unit: '', whole: true, digits: 0, min: 2, max: 60, title: 'How many in all, this one included', get: () => repeat.count, set: (value) => { repeat.count = value; } }),
        ...(ring ? [
          numField({ label: 'Center X', title: 'Middle of the ring, left to right', get: () => repeat.cx, set: (value) => { repeat.cx = value; } }),
          numField({ label: 'Center Y', title: 'Middle of the ring, front to back', get: () => repeat.cy, set: (value) => { repeat.cy = value; } })
        ] : [
          numField({ label: 'Gap', min: 0, max: 1000, title: 'Space between neighbors', get: () => repeat.gap, set: (value) => { repeat.gap = value; } }),
          segmented([['x', 'Along X'], ['y', 'Along Y']], () => repeat.along, (value) => { repeat.along = value; draw(); })
        ]),
        h('div', {}, go)
      ];
    });
    root.replaceChildren(...children);
    sync();
  };
  draw();
}

function drawAlignPanel(root = $('menu-align')) {
  const ids = () => selectedIds();
  const button = (name, text, title, onClick) => {
    const el = h('button', { type: 'button', class: 'align-btn', title, html: `${alignArt(name)}<span>${text}</span>` });
    el.addEventListener('click', onClick);
    return el;
  };
  const row = (axis, names, touch) => [
    h('span', { class: 'axis', style: `color:${AXIS_COLORS[axis]}` }, axis.toUpperCase()),
    ...names.map(([text, title], k) => button(`align${axis.toUpperCase()}${['Low', 'Mid', 'High'][k]}`, text, `Line up the ${title}`, () => alignBodies(ids(), axis, k / 2))),
    h('span', { class: 'align-rule', 'aria-hidden': 'true' }),
    button(`touch${axis.toUpperCase()}`, touch[0], touch[1], () => touchBodies(ids(), axis))
  ];
  root.classList.add('menu-panel');
  root.replaceChildren(h('div', { class: 'align-grid' },
    ...row('x', [['Left', 'left sides'], ['Center', 'centers, left to right'], ['Right', 'right sides']],
      ['Beside', 'Put each object against the right side of the one selected before it']),
    ...row('y', [['Front', 'fronts'], ['Center', 'centers, front to back'], ['Back', 'backs']],
      ['Behind', 'Put each object against the back of the one selected before it']),
    ...row('z', [['Bottom', 'bottoms'], ['Middle', 'middles'], ['Top', 'tops']],
      ['On top', 'Put each object on top of the one selected before it'])));
}

// The More menu, when the toolbar is too narrow for all its buttons: a list of what is folded into
// it, and then the chosen one's panel in the same place.
function drawMoreMenu() {
  const root = $('menu-more');
  root.classList.remove('menu-panel');
  const n = selectedIds().length;
  const item = (text, enabled, open) => {
    const button = h('button', { type: 'button', role: 'menuitem' }, h('strong', {}, text));
    button.disabled = !enabled;
    button.addEventListener('click', open);
    return button;
  };

  const mirrors = () => {
    root.replaceChildren(...[...$('menu-mirror').children].map((source) => {
      const button = source.cloneNode(true);
      button.addEventListener('click', () => {
        closeMenus();
        mirrorCopies(selectedIds(), button.dataset.mirror);
      });
      return button;
    }));
  };
  const folded = (level) => document.querySelector('.toolbar').classList.contains(`is-compact-${level}`);
  const act = (fn) => () => { closeMenus(); fn(); };
  root.replaceChildren(
    ...(folded(2) ? [item('Mirror…', n >= 1, mirrors)] : []),
    item('Repeat…', n === 1, () => { root.classList.add('menu-panel'); drawRepeatPanel(root); }),
    item('Align…', n >= 2, () => drawAlignPanel(root)),
    item('Turn…', n >= 1, () => drawTurnPanel(root)),
    item('Round edges…', n >= 1, () => drawRoundPanel(root)),
    ...(folded(3) ? [item('Hollow', n === 1 || state.sel.type === 'face', act(hollowButton))] : []),
    ...(folded(4) ? [item('Place on the bed', n >= 1, act(dropToBed))] : []));
}

// Folds buttons into More, a level at a time, whenever the toolbar would otherwise wrap: Repeat,
// Align, Turn and Round edges first, then Mirror, then Hollow, then Place on the bed.
const FOLDS = ['is-compact', 'is-compact-2', 'is-compact-3', 'is-compact-4'];
function fitToolbar() {
  const bar = document.querySelector('.toolbar');
  const tops = () => new Set([...bar.querySelectorAll('.tool')].filter((b) => b.offsetParent).map((b) => Math.round(b.getBoundingClientRect().top))).size;
  bar.classList.remove(...FOLDS);
  for (const level of FOLDS) {
    if (tops() <= 1) break;
    bar.classList.add(level);
  }
}

// Turn by a typed angle about X, Y or Z; the panel stays open so a turn can be repeated.
let turnAngle = 90; // degrees
function drawTurnPanel(root = $('menu-turn')) {
  root.classList.add('menu-panel');
  const { children, sync } = panel(() => {
    const axes = h('div', { class: 'turn-axes' });
    for (const axis of ['x', 'y', 'z']) {
      const button = h('button', { type: 'button', class: 'btn-secondary', title: `Turn about the ${axis.toUpperCase()} axis` },
        h('span', { class: 'axis', style: `color:${AXIS_COLORS[axis]}` }, axis.toUpperCase()));
      button.addEventListener('click', () => {
        const ids = selectedIds();
        if (ids.length && turnAngle) transformBodies(ids, turnAbout(centerOf(ids), AXES[axis], turnAngle));
      });
      axes.append(button);
    }
    return [numField({ label: 'Angle', unit: '°', digits: 1, min: -360, max: 360, title: 'Counterclockwise looking down the axis; negative turns the other way', get: () => turnAngle, set: (value) => { turnAngle = value; } }), axes];
  });
  root.replaceChildren(...children);
  sync();
}

// Rounds or chamfers every edge of each selected object.
const edgeAll = { chamfer: false, size: 1 };
function drawRoundPanel(root = $('menu-round')) {
  root.classList.add('menu-panel');
  const draw = () => {
    const { children, sync } = panel(() => {
      const go = h('button', { type: 'button', class: 'btn-primary' }, 'Apply');
      go.addEventListener('click', () => {
        closeMenus();
        roundAll(selectedIds());
      });
      return [
        segmented([[false, 'Round'], [true, 'Chamfer']], () => edgeAll.chamfer, (value) => { edgeAll.chamfer = value; draw(); }),
        numField({ label: 'Size', min: 0.1, max: 100, title: 'The radius of the rounding, or the width cut from each edge', get: () => edgeAll.size, set: (value) => { edgeAll.size = value; } }),
        h('div', {}, go)
      ];
    });
    root.replaceChildren(...children);
    sync();
  };
  draw();
}

// Settings that belong to the printer and the workspace rather than to what is selected.
let settingsSync = () => {};
function drawSettingsPanel(root = $('menu-settings')) {
  const heading = (html, title) => h('h3', { class: 'icard-label', html, title });
  const { children, sync } = panel(() => [
    heading('Print bed'),
    bedPicker(),
    numField({ label: 'Width', min: 20, max: 1000, get: () => state.doc.bed.w, set: (w) => setBed({ w }) }),
    numField({ label: 'Depth', min: 20, max: 1000, get: () => state.doc.bed.d, set: (d) => setBed({ d }) }),
    heading('Nozzle (<span class="nocase">mm</span>)', 'A push into a face stops when twice this is left behind it'),
    segmented(NOZZLES.map((value) => [value, G.fmt(value)]), () => state.nozzle, (value) => {
      state.nozzle = value;
      sync();
      scheduleSave();
    }, 'seg-mono'),
    heading('Snap (<span class="nocase">mm</span>)', 'The step for moves, pulls and sizes dragged on the model'),
    segmented(SNAPS.map((value) => [value, value ? G.fmt(value) : 'Off']), () => state.snap, (value) => {
      state.snap = value;
      sync();
      scheduleSave();
    }, 'seg-mono')
  ]);
  root.replaceChildren(...children);
  settingsSync = sync;
  sync();
}

function roundAll(ids) {
  return run(async () => {
    endLive();
    let doc = state.doc;
    for (const id of ids) {
      const b = bodyIn(doc, id);
      if (!b) continue;
      const payload = meshOf(b);
      const edges = Array.from({ length: payload.edgeGroups.length / 2 }, (_, e) => e).filter((e) => !G.isSeam(payload, e));
      let mesh;
      try {
        mesh = await op('fillet', { key: b.key, edges, radius: edgeAll.size, chamfer: edgeAll.chamfer });
      } catch {
        toast(`The edges of ${b.name} cannot be ${edgeAll.chamfer ? 'chamfered' : 'rounded'} that much. Try a smaller size.`);
        continue;
      }
      doc = withBody(doc, id, { key: mesh.key, prim: null });
    }
    if (doc !== state.doc) setDoc(doc);
  });
}

// Hollow from the toolbar: with a face selected, the number pad opens for the wall at once;
// with one object selected, the next tap chooses the face to leave open.
function hollowButton() {
  const s = state.sel;
  if (s.type === 'face') return openHollowPad();
  if (selectedIds().length !== 1) return undefined;
  setTool(state.tool === 'pick-hollow' ? 'select' : 'pick-hollow');
  return undefined;
}

function openHollowPad() {
  renderDims();
  const dim = dims.find((d) => d.name === 'Hollow');
  if (dim) numpad.open({ name: dim.name, value: dim.value, min: dim.min, max: dim.max, apply: dim.apply });
}

// A menu of common beds; a size typed in that matches none shows as Custom.
function bedPicker() {
  const id = `field-${++fieldCount}`;
  const select = h('select', { id, class: 'bed-select' },
    h('option', { value: '' }, 'Custom'),
    ...BEDS.map(([w, d, names], i) => h('option', { value: String(i) }, `${w} × ${d} mm: ${names}`)));
  const sync = () => {
    const { w, d } = state.doc.bed;
    const i = BEDS.findIndex((bed) => bed[0] === w && bed[1] === d);
    select.value = i < 0 ? '' : String(i);
  };
  select.addEventListener('change', () => {
    const bed = BEDS[Number(select.value)];
    if (select.value !== '' && bed) setBed({ w: bed[0], d: bed[1] });
  });
  syncs.push(sync);
  sync();
  return h('div', { class: 'field' }, h('label', { for: id, class: 'field-stack-label' }, 'Printer'), select);
}

function segmented(options, get, set, extra = '') {
  const el = h('div', { class: `seg ${extra}`, style: `--n:${options.length}`, role: 'group' });
  for (const [value, text, title] of options) {
    const button = h('button', { type: 'button', title }, text);
    button.addEventListener('click', () => set(value));
    const sync = () => button.setAttribute('aria-pressed', String(get() === value));
    syncs.push(sync);
    sync();
    el.append(button);
  }
  return el;
}

// A reshaped solid's Size card. Its link button chooses what typing one size does: linked, the
// whole object scales; unlinked, it stretches in that direction only.
let sizesLinked = true;
function linkedCard(fields) {
  const button = h('button', { type: 'button', class: 'icon-btn link-btn' });
  const sync = () => {
    const text = sizesLinked ? 'Sizes linked: changing one scales the whole object' : 'Sizes unlinked: changing one stretches the object that way only';
    button.innerHTML = icon(sizesLinked ? 'link' : 'unlink');
    button.setAttribute('aria-pressed', String(sizesLinked));
    button.setAttribute('aria-label', 'Link sizes');
    button.title = text;
  };
  button.addEventListener('click', () => {
    sizesLinked = !sizesLinked;
    sync();
  });
  syncs.push(sync);
  sync();
  return h('section', { class: 'icard' }, h('div', { class: 'icard-head' }, h('h3', { class: 'icard-label' }, 'Size'), button), ...fields);
}

function card(title, ...children) {
  return h('section', { class: 'icard' }, title ? h('h3', { class: 'icard-label', html: title }) : null, ...children);
}

function readings(rows) {
  const list = h('dl', { class: 'readings' });
  for (const [name, get] of rows) {
    const value = h('dd', { class: 'ds-readout' });
    const sync = () => { value.textContent = get(); };
    syncs.push(sync);
    sync();
    list.append(h('div', { class: 'reading' }, h('dt', {}, name), value));
  }
  return list;
}

function action(name, text, onClick, extra = '') {
  const button = h('button', { type: 'button', class: `mini-tool ${extra}`, html: `${icon(name)}<span>${text}</span>` });
  button.addEventListener('click', onClick);
  return button;
}

// Each number keeps its × or unit, so a long size wraps only after a ×.
const sizeText = (box) => `${G.fmt(box[3] - box[0])}\u00a0× ${G.fmt(box[4] - box[1])}\u00a0× ${G.fmt(box[5] - box[2])}\u00a0mm`;

function bodyCards(id) {
  const get = () => body(id);
  const box = () => meshOf(get()).bbox;
  const b = get();
  const swatch = h('span', { class: 'insp-swatch' });
  const title = h('input', { type: 'text', class: 'insp-title', maxlength: '40', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': 'Name' });
  title.addEventListener('change', () => setName(id, title.value));
  title.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter') title.blur();
    if (event.key === 'Escape') { title.value = get().name; title.blur(); }
  });
  syncs.push(() => {
    swatch.style.setProperty('--c', get().color);
    if (document.activeElement !== title) title.value = get().name;
  });
  const swatches = h('div', { class: 'swatches', role: 'group', 'aria-label': 'Color' });
  PALETTE.forEach((color, index) => {
    const button = h('button', { type: 'button', class: 'swatch', style: `--c:${color}`, 'aria-label': `Color ${index + 1}` });
    button.addEventListener('click', () => setColor(id, color));
    syncs.push(() => button.setAttribute('aria-pressed', String(get().color === color)));
    swatches.append(button);
  });

  let size;
  // Measured along the object's own directions, so a turned one shows its real sizes.
  const scaleFields = () => [['Width', 0], ['Depth', 1], ['Height', 2]].map(([text, axis]) => numField({
    label: text, min: 0.1, max: 2000,
    get: () => ownSizes(get())[axis],
    set: (value) => (sizesLinked ? scaleBody(id, value / ownSizes(get())[axis]) : stretchBody(id, axis, value))
  }));
  if (b.prim && b.prim.kind === 'revolve') {
    // The angle is kept until the solid is reshaped, which scaling it does too.
    size = linkedCard([numField({
      label: 'Angle', unit: '°', digits: 1, min: 1, max: 360, title: 'How far the outline goes around the axis',
      get: () => get().prim.p.angle,
      set: (value) => setPrim(id, 'angle', value)
    }), ...scaleFields()]);
  } else if (b.prim) {
    const lettering = b.prim.kind === 'text';
    const words = lettering && textField({ label: 'Words', get: () => get().prim.p.text, set: (value) => setPrim(id, 'text', value) });
    size = card(lettering ? 'Text' : 'Size', words || null, b.prim.kind === 'text' ? fontPicker(id) : null, ...PRIM_FIELDS[b.prim.kind].map(([name, text]) => numField({
      label: text,
      unit: name === 'sides' ? '' : 'mm',
      whole: name === 'sides',
      digits: name === 'sides' ? 0 : 2,
      min: name === 'sides' ? 3 : name === 'top' ? 0 : 0.1,
      max: name === 'sides' ? 48 : 2000,
      get: () => get().prim.p[name],
      set: (value) => setPrim(id, name, value)
    })));
  } else {
    size = linkedCard(scaleFields());
  }

  const moveTo = (axis, value) => {
    const k = box();
    const now = axis === 2 ? k[2] : (k[axis] + k[axis + 3]) / 2;
    const d = [0, 0, 0];
    d[axis] = value - now;
    transformBodies([id], translation(...d));
  };
  const onBed = h('button', { type: 'button', class: 'btn-secondary', html: `${icon('drop')}<span>Place on the bed</span>` });
  onBed.addEventListener('click', dropToBed);
  const issue = h('p', { class: 'print-issue', role: 'status' });
  syncs.push(() => {
    const text = printIssues().get(id) || '';
    issue.textContent = text;
    issue.hidden = !text;
  });
  const position = card('Position', issue,
    numField({ label: 'X', title: 'Center, left to right', get: () => (box()[0] + box()[3]) / 2, set: (v) => moveTo(0, v) }),
    numField({ label: 'Y', title: 'Center, front to back', get: () => (box()[1] + box()[4]) / 2, set: (v) => moveTo(1, v) }),
    numField({ label: 'Z', title: 'Height of the underside above the bed', get: () => box()[2], set: (v) => moveTo(2, v) }),
    onBed);

  const head = h('section', { class: 'icard icard-top' },
    h('div', { class: 'insp-head' }, swatch, h('div', { class: 'insp-names' }, h('p', { class: 'icard-label insp-kind' }, kindName(b)), title)), swatches);

  return [
    head,
    size,
    position,
    card(null, readings([['Overall size', () => sizeText(box())], ['Volume', () => `${G.fmt(meshOf(get()).volume / 1000)} cm³`]]))
  ];
}

function groupCards(ids) {
  const list = h('ol', { class: 'multi-list' });
  for (const id of ids) {
    const b = body(id);
    list.append(h('li', {}, h('span', { class: 'multi-dot', style: `--c:${b.color}` }), b.name,
      ...(id === ids[0] ? [h('span', { class: 'multi-anchor', title: 'Stays in place for Beside, Behind and On top', html: icon('pin') })] : [])));
  }
  return [
    h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, `${ids.length} objects`), list),
    card(null, readings([['Overall size', () => sizeText(boxOf(selectedIds()))]]))
  ];
}

const liveValue = () => (state.live ? state.live.value : 0);
function liveField(text, min, title) {
  return numField({ label: text, title, min, max: 2000, get: liveValue, set: setLive });
}

function inspectorCards() {
  const s = state.sel;
  if (s.type === 'bodies') return s.ids.length === 1 ? bodyCards(s.ids[0]) : groupCards(s.ids);
  if (s.type === 'face') {
    if (!s.planar) return [h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, 'Curved face'), h('p', { class: 'icard-note' }, 'Only flat faces can be pushed or pulled.'))];
    return [h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, 'Face'), liveField('Pull', -2000, 'Positive pulls the face out; negative pushes it in'))];
  }
  if (s.type === 'edges') {
    const setStyle = (chamfer) => {
      state.sel = { ...state.sel, chamfer };
      for (const sync of syncs) sync();
      renderDims();
      if (state.live && state.live.value) setLive(state.live.value);
    };
    const size = edgeSize();
    // A solid with its own dimensions grows about its middle, as its Size fields do.
    const prim = body(s.bodyId).prim;
    const moves = size && prim && primSize(prim, size) ? undefined : 'Moves the flat face at one end of the edge';
    const length = size && numField({
      label: size.kind === 'circle' ? 'Radius' : 'Length', min: 0.1, max: 2000,
      title: size.kind === 'circle' ? 'The radius of a plain round post or hole' : moves,
      get: () => (edgeSize() || size).value, set: setEdgeSize, disabled: () => liveValue() !== 0
    });
    return [h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, s.edges.length === 1 ? 'Edge' : `${s.edges.length} edges`),
      length,
      segmented([[false, 'Round'], [true, 'Chamfer']], () => state.sel.chamfer === true, setStyle),
      liveField('Size', 0, 'The radius of a round edge, or the width cut from a chamfered one'))];
  }
  if (s.type === 'sketch') {
    const sketch = activeSketch();
    return [h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, 'Drawing'),
      readings([['Size', () => G.profileLabel(sketch.profile)]]),
      liveField('Height', -2000, sketch.host != null ? 'Positive adds to the object; negative cuts into it' : undefined),
      h('div', { class: 'mini-actions is-split' }, action('trash', 'Delete', remove, 'danger')))];
  }
  const all = () => G.unionBox(state.doc.bodies.map((b) => meshOf(b).bbox));
  return [
    h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, 'Model'),
      textField({ label: 'Name', title: 'Names the files that are saved and exported', get: () => state.name, set: (value) => { state.name = value; scheduleSave(); } }),
      readings([['Overall size', () => (all() ? sizeText(all()) : '–')]])),
    objectsCard()
  ];
}

// Every object, each a button that selects it (one inside another cannot be tapped), with what
// would stop it printing as placed. Hidden on an empty bed.
function objectsCard() {
  const list = h('ul', { class: 'issue-list' });
  const section = card('Objects', list);
  const sync = () => {
    const issues = printIssues();
    section.hidden = !state.doc.bodies.length;
    list.replaceChildren(...state.doc.bodies.map((b) => {
      const { id } = b;
      const text = issues.get(id);
      const button = h('button', { type: 'button', class: 'issue' }, h('span', { class: 'multi-dot', style: `--c:${b.color}` }), h('span', { class: 'issue-name' }, b.name), text ? h('span', { class: 'issue-text' }, text) : null);
      button.addEventListener('click', () => select({ type: 'bodies', ids: [id] }));
      return h('li', {}, button);
    }));
  };
  syncs.push(sync);
  sync();
  return section;
}

function renderInspector() {
  const s = state.sel;
  let key = s.type;
  if (s.type === 'bodies') key += `:${s.ids.join(',')}:${s.ids.length === 1 && body(s.ids[0]).prim ? body(s.ids[0]).prim.kind : ''}`;
  else if (s.type === 'face') key += `:${s.bodyId}:${s.face}`;
  else if (s.type === 'edges') key += `:${s.bodyId}:${s.edges.join(',')}`;
  else if (s.type === 'sketch') key += `:${s.id}`;
  if (key === inspectorKey) {
    for (const sync of syncs) sync();
    return;
  }
  inspectorKey = key;
  syncs = [];
  $('inspector-body').replaceChildren(...inspectorCards());
  for (const sync of syncs) sync();
}

// ---------- Toolbar, shapes rail and status ----------

function hintText() {
  if (!state.ready) return '';
  if (state.busy) return 'Working…';
  // On an upright board the drawing tools draw on the board alone.
  if (state.upright && !state.poly) return toolHint().replace('on the bed or on a flat face', 'on the board');
  return toolHint();
}

function toolHint() {
  const s = state.sel;
  switch (state.tool) {
    case 'rect': return 'Drag on the bed or on a flat face to draw a rectangle.';
    case 'circle': return 'Drag out from the center, on the bed or on a flat face, to draw a circle.';
    case 'poly': return state.poly && state.poly.pts.length >= 3 ? 'Tap the first or last corner again to close the shape.' : 'Tap to place each corner, on the bed or on a flat face.';
    case 'free': return 'Draw a closed outline in one stroke, on the bed or on a flat face.';
    case 'revolve':
      if (state.poly && state.poly.pts.length >= 2) return 'Tap or drag on, or tap the last corner again to finish, the first for a ring.';
      return state.poly ? 'Tap the next corner, or drag a curve.' : 'Beside the axis, tap corners or drag curves for half the outline.';
    case 'pick-merge': return 'Tap the object to merge with.';
    case 'pick-subtract': return 'Tap the object to cut away.';
    case 'pick-intersect': return 'Tap the object to intersect with.';
    case 'pick-hollow': return 'Tap the face to leave open.';
    default:
  }
  if (s.type === 'bodies' && s.ids.length === 1) return `${body(s.ids[0]).name} · ${sizeText(meshOf(body(s.ids[0])).bbox)}`;
  if (s.type === 'bodies') return `${s.ids.length} objects selected`;
  if (s.type === 'face') return s.planar ? 'Face: drag the arrow to push or pull it.' : 'Curved face';
  if (s.type === 'edges') return `${s.edges.length === 1 ? 'Edge' : `${s.edges.length} edges`}: drag the arrow to round ${s.edges.length === 1 ? 'it' : 'them'}.`;
  if (s.type === 'sketch') return 'Drawing: drag the arrow to pull it into a solid.';
  return '';
}

// The first-steps card on an empty bed can be put away for good. Where the browser keeps nothing
// (a private window), it stays away until the page is reloaded.
let introHidden = false;
try { introHidden = localStorage.getItem(INTRO_KEY) === '1'; } catch { /* shown */ }

function updateChrome() {
  const ids = selectedIds();
  const many = state.doc.bodies.length >= 2;
  $('btn-undo').disabled = !state.ready || state.at <= 0;
  $('btn-redo').disabled = !state.ready || state.at >= state.history.length - 1;
  $('btn-multi').setAttribute('aria-pressed', String(state.multi));
  for (const kind of Object.keys(BOOL_OPS)) {
    const button = $(`btn-${kind}`);
    button.disabled = !(ids.length >= 1 && many);
    button.setAttribute('aria-pressed', String(state.tool === `pick-${kind}`));
  }
  $('btn-duplicate').disabled = !ids.length;
  $('btn-mirror').disabled = !ids.length;
  $('btn-turn').disabled = !ids.length;
  $('btn-repeat').disabled = ids.length !== 1;
  $('btn-align').disabled = ids.length < 2;
  $('btn-hollow').disabled = !(ids.length === 1 || state.sel.type === 'face');
  $('btn-more').disabled = !ids.length;
  $('btn-round').disabled = !ids.length;
  $('draw-on').hidden = !DRAW_TOOLS.includes(state.tool);
  for (const button of $('draw-on').querySelectorAll('[data-on]')) button.setAttribute('aria-pressed', String(state.drawOn === button.dataset.on));
  $('btn-hollow').setAttribute('aria-pressed', String(state.tool === 'pick-hollow'));
  $('btn-drop').disabled = !ids.length;
  $('btn-delete').disabled = !(ids.length || state.sel.type === 'sketch');
  $('btn-clear').disabled = !(state.doc.bodies.length || state.doc.sketches.length);
  for (const tile of document.querySelectorAll('.part')) {
    tile.disabled = !state.ready;
    if (tile.dataset.draw) tile.setAttribute('aria-pressed', String(state.tool === tile.dataset.draw));
  }
  for (const item of document.querySelectorAll('[data-export]')) item.disabled = !state.doc.bodies.length;
  $('hint').textContent = hintText();
  $('empty-state').hidden = introHidden || !(state.ready && state.tool === 'select' && !state.doc.bodies.length && !state.doc.sketches.length);
  if (state.tool !== 'select') cursor(state.tool.startsWith('pick-') ? 'pointer' : 'draw');
  else if (canvas.dataset.cursor === 'draw') cursor('');
}

// A list with no scrollbar fades, with a chevron, at each edge that has more to scroll to.
// The chevrons are the list's siblings; new or resized children update them too.
function scrollHints(list) {
  const up = list.parentElement.querySelector('.more-up');
  const down = list.parentElement.querySelector('.more-down');
  const update = () => {
    const above = list.scrollTop > 2;
    const below = list.scrollTop + list.clientHeight < list.scrollHeight - 2;
    list.classList.toggle('more-above', above);
    list.classList.toggle('more-below', below);
    up.hidden = !above;
    down.hidden = !below;
  };
  for (const button of [up, down]) {
    button.addEventListener('click', () => list.scrollBy({ top: Number(button.dataset.dir) * list.clientHeight * 0.7, behavior: 'smooth' }));
  }
  list.addEventListener('scroll', update, { passive: true });
  const resize = new ResizeObserver(update);
  resize.observe(list);
  new MutationObserver(() => {
    for (const child of list.children) resize.observe(child);
    update();
  }).observe(list, { childList: true });
  for (const child of list.children) resize.observe(child);
}

function buildShapes() {
  const groups = [['Draw', DRAWS, true], ['Solids', SOLIDS, false]];
  $('shape-list').replaceChildren(...groups.map(([title, items, draws]) => {
    const grid = h('div', { class: 'shape-grid' });
    for (const [kind, text] of items) {
      const tile = h('button', { type: 'button', class: `part${draws ? ' part-draw' : ''}`, disabled: true, html: `${shapeArt(kind)}<span class="part-name">${text}</span>` });
      if (draws) {
        tile.dataset.draw = kind;
        tile.setAttribute('aria-pressed', 'false');
        tile.addEventListener('click', () => {
          endLive();
          state.sel = NONE;
          setTool(state.tool === kind ? 'select' : kind, false);
          refresh();
        });
      } else tile.addEventListener('click', () => addSolid(kind));
      grid.append(tile);
    }
    return h('div', { class: 'shape-group' }, h('h3', { class: 'ds-label' }, title), grid);
  }));
  scrollHints($('shape-list'));
}

function fitView() {
  view.fit(G.unionBox(state.doc.bodies.map((b) => meshOf(b).bbox)));
}

// View cube: a small cube that turns with the camera; its faces are view buttons.
function buildCube() {
  const size = 46;
  const faces = [
    ['top', [0, 0, 1], [1, 0, 0], [0, -1, 0]],
    ['bottom', [0, 0, -1], [1, 0, 0], [0, 1, 0]],
    ['front', [0, -1, 0], [1, 0, 0], [0, 0, -1]],
    ['back', [0, 1, 0], [-1, 0, 0], [0, 0, -1]],
    ['right', [1, 0, 0], [0, 1, 0], [0, 0, -1]],
    ['left', [-1, 0, 0], [0, -1, 0], [0, 0, -1]]
  ];
  const cube = $('cube');
  for (const [name, n, x, y] of faces) {
    // Each face is placed by where its right, down and outward directions point on the cube.
    const corner = [0, 1, 2].map((i) => (n[i] - x[i] - y[i]) * (size / 2));
    const face = h('button', { type: 'button', class: 'cube-face', style: `transform: matrix3d(${[...x, 0, ...y, 0, ...n, 0, ...corner, 1].join(',')})` }, name);
    face.addEventListener('click', () => view.setView(name));
    cube.append(face);
  }
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const back = new THREE.Vector3();
  view.onBeforeRender(() => {
    view.camera.matrixWorld.extractBasis(right, up, back);
    const m = [right.x, -up.x, back.x, 0, right.y, -up.y, back.y, 0, right.z, -up.z, back.z, 0, 42, 42, 0, 1];
    cube.style.transform = `matrix3d(${m.map((value) => value.toFixed(5)).join(',')})`;
  });
  $('btn-home').addEventListener('click', () => view.setView('home', G.unionBox(state.doc.bodies.map((b) => meshOf(b).bbox))));
}

// ---------- Files ----------

async function modelData() {
  const doc = state.doc;
  const breps = doc.bodies.length ? await kernel.call('brep', { keys: doc.bodies.map((b) => b.key) }) : [];
  return {
    format: 'panphy3d',
    version: 1,
    units: 'mm',
    name: state.name,
    bed: doc.bed,
    snap: state.snap,
    nozzle: state.nozzle,
    bodies: doc.bodies.map((b, i) => ({ name: b.name, color: b.color, prim: b.prim, brep: breps[i] })),
    sketches: doc.sketches.map((k) => ({ plane: k.plane, profile: k.profile, host: doc.bodies.findIndex((b) => b.id === k.host) }))
  };
}

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const isPoint = (value, n) => Array.isArray(value) && value.length === n && value.every(isNumber);

// Checks a saved model before any of it is used: files can come from anywhere.
function cleanModel(data) {
  if (!data || data.format !== 'panphy3d' || !Array.isArray(data.bodies) || data.bodies.length > 500) throw new Error('BAD_FILE');
  const size = (value) => (isNumber(value) ? Math.max(20, Math.min(1000, value)) : 180);
  const bodies = data.bodies.map((b) => {
    if (!b || typeof b.brep !== 'string') throw new Error('BAD_FILE');
    let prim = null;
    const r = b.prim && b.prim.kind === 'revolve' && b.prim.p;
    if (r && isPoint(b.prim.m, 16) && isNumber(r.angle) && r.angle > 0 && r.angle <= 360 && Array.isArray(r.pts)
      && r.pts.length >= 2 && r.pts.length <= 500 && r.pts.every((pt) => isPoint(pt, 2))) {
      prim = { kind: 'revolve', p: { pts: r.pts, closed: r.closed === true, smooth: r.smooth === true, angle: r.angle }, m: b.prim.m };
      const runs = Array.isArray(r.runs) ? r.runs : [];
      // Curves in order, each over at least two points, apart from one another.
      const good = runs.every((run, i) => Array.isArray(run) && run.length === 2 && run.every(Number.isInteger)
        && run[0] >= (i ? runs[i - 1][1] : 0) && run[1] > run[0] + 1 && run[1] < r.pts.length);
      if (!good) prim = null;
      else if (runs.length) prim.p.runs = runs.map((run) => [run[0], run[1]]);
    }
    const t = b.prim && b.prim.kind === 'text' && b.prim.p;
    if (t && isPoint(b.prim.m, 16) && typeof t.text === 'string' && t.text.trim() && t.text.length <= TEXT_MAX
      && isNumber(t.size) && t.size > 0 && isNumber(t.h) && t.h > 0) {
      const font = typeof t.font === 'string' ? t.font.slice(0, 40) : '';
      prim = { kind: 'text', p: { text: t.text, size: t.size, h: t.h, font }, m: b.prim.m };
    }
    const p = b.prim && PRIM_DEFAULTS[b.prim.kind] && b.prim.p;
    if (p && isPoint(b.prim.m, 16) && Object.keys(PRIM_DEFAULTS[b.prim.kind]).every((name) => isNumber(p[name]) && p[name] >= 0)) {
      prim = { kind: b.prim.kind, p: Object.fromEntries(Object.keys(PRIM_DEFAULTS[b.prim.kind]).map((name) => [name, p[name]])), m: b.prim.m };
    }
    return { name: String(b.name || 'Solid').slice(0, 40), color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : PALETTE[0], prim, brep: b.brep };
  });
  const sketches = (Array.isArray(data.sketches) ? data.sketches : []).slice(0, 500).filter((k) => {
    const f = k && k.profile;
    if (!f || !k.plane || !isPoint(k.plane.o, 3) || !isPoint(k.plane.x, 3) || !isPoint(k.plane.n, 3)) return false;
    if (f.kind === 'rect') return [f.cx, f.cy, f.w, f.h].every(isNumber) && f.w > 0 && f.h > 0;
    if (f.kind === 'circle') return [f.cx, f.cy, f.r].every(isNumber) && f.r > 0;
    return (f.kind === 'poly' || f.kind === 'free') && Array.isArray(f.pts) && f.pts.length >= 3 && f.pts.length <= 500 && f.pts.every((pt) => isPoint(pt, 2));
  }).map((k) => ({ plane: { o: k.plane.o, x: k.plane.x, n: k.plane.n }, profile: k.profile, host: Number.isInteger(k.host) ? k.host : -1 }));
  const name = typeof data.name === 'string' ? data.name.trim().slice(0, TEXT_MAX) : '';
  return { name, bed: { w: size(data.bed && data.bed.w), d: size(data.bed && data.bed.d) }, snap: SNAPS.includes(data.snap) ? data.snap : 1, nozzle: NOZZLES.includes(data.nozzle) ? data.nozzle : 0.4, bodies, sketches };
}

async function loadModel(data, record, fallbackName = MODEL_NAME) {
  const model = cleanModel(data);
  const meshes = model.bodies.length ? await kernel.call('load', { breps: model.bodies.map((b) => b.brep) }) : [];
  const bodies = model.bodies.map((b, i) => {
    payloads.set(meshes[i].key, meshes[i]);
    fresh.add(meshes[i].key);
    return { id: newId(), name: b.name, color: b.color, key: meshes[i].key, prim: b.prim };
  });
  const sketches = model.sketches.map((k) => ({ id: newId(), plane: k.plane, profile: k.profile, host: bodies[k.host] ? bodies[k.host].id : null }));
  for (const b of bodies) {
    const [, base, n] = b.name.match(/^(.*) (\d+)$/) || [];
    if (base) nameCount[base] = Math.max(nameCount[base] || 0, Number(n));
  }
  colorCount = Math.max(colorCount, bodies.length);
  state.snap = model.snap;
  state.nozzle = model.nozzle;
  state.name = model.name || fallbackName;
  state.sel = NONE;
  inspectorKey = null;
  setDoc({ bodies, sketches, bed: model.bed }, record);
}

let saveTimer = 0;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try { await autosave.save(await modelData()); } catch { /* the shapes changed meanwhile: the next save has them */ }
  }, 900);
}

// The model's name as a file name: without the characters file systems refuse.
const fileName = () => state.name.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || MODEL_NAME;

function saveFile() {
  return run(async () => {
    endLive();
    refresh();
    download(`${fileName()}.pp3d`, new Blob([JSON.stringify(await modelData())], { type: 'application/json' }));
  });
}

function openFile(file) {
  return run(async () => {
    endLive();
    try {
      await loadModel(JSON.parse(await file.text()), true, file.name.replace(/\.[^.]*$/, '').trim().slice(0, TEXT_MAX) || MODEL_NAME);
      fitView();
    } catch {
      toast('That file could not be opened as a PanPhy3D model.');
    }
  });
}

// Removes every object and drawing in one step that Undo brings back; the bed and view stay.
function clearAll() {
  if (!state.doc.bodies.length && !state.doc.sketches.length) return undefined;
  return run(async () => {
    endLive();
    setTool('select', false);
    state.sel = NONE;
    setDoc({ ...state.doc, bodies: [], sketches: [] });
    toast('Cleared. Undo brings it all back.');
  });
}

function newModel() {
  return run(async () => {
    endLive();
    state.sel = NONE;
    state.name = MODEL_NAME;
    setDoc({ ...emptyDoc(), bed: state.doc.bed });
    view.setView('home');
  });
}

function exportModel(kind) {
  return run(async () => {
    endLive();
    refresh();
    const bodies = state.doc.bodies;
    if (!bodies.length) return;
    failText = 'The file could not be made from this model.';
    const keys = bodies.map((b) => b.key);
    if (kind === 'step') {
      download(`${fileName()}.step`, new Blob([await kernel.call('step', { keys })], { type: 'model/step' }));
      return;
    }
    const parts = await kernel.call('fine', { keys });
    if (kind === 'stl') download(`${fileName()}.stl`, stlBinary(parts));
    else download(`${fileName()}.3mf`, await threeMf(parts, bodies.map((b) => b.name)));
  });
}

// ---------- Wiring ----------

const MENUS = [['btn-file', 'menu-file'], ['btn-export', 'menu-export'], ['btn-mirror', 'menu-mirror'], ['btn-repeat', 'menu-repeat'],
  ['btn-align', 'menu-align'], ['btn-turn', 'menu-turn'], ['btn-round', 'menu-round'], ['btn-more', 'menu-more'],
  ['btn-settings', 'menu-settings']];
// Returns whether a menu was open.
function closeMenus() {
  let was = false;
  for (const [button, menu] of MENUS) {
    was ||= !$(menu).hidden;
    $(menu).hidden = true;
    $(button).setAttribute('aria-expanded', 'false');
  }
  return was;
}

function wireMenus() {
  const close = closeMenus;
  const fill = { 'menu-repeat': () => drawRepeatPanel(), 'menu-align': () => drawAlignPanel(), 'menu-turn': () => drawTurnPanel(), 'menu-round': () => drawRoundPanel(), 'menu-more': drawMoreMenu,
    'menu-settings': () => drawSettingsPanel() };
  for (const [button, menu] of MENUS) {
    $(button).addEventListener('click', () => {
      const open = $(menu).hidden;
      close();
      if (open && fill[menu]) fill[menu]();
      $(menu).hidden = !open;
      $(button).setAttribute('aria-expanded', String(open));
    });
  }
  for (const el of document.querySelectorAll('.axis[class*="axis-"]')) el.style.color = AXIS_COLORS[el.className.match(/axis-([xyz])/)[1]];
  $('menu-mirror').addEventListener('click', (event) => {
    const item = event.target.closest('[data-mirror]');
    if (!item) return;
    close();
    mirrorCopies(selectedIds(), item.dataset.mirror);
  });
  for (const button of $('draw-on').querySelectorAll('[data-on]')) button.addEventListener('click', () => setDrawOn(button.dataset.on));
  document.addEventListener('pointerdown', (event) => {
    const inside = (selector) => event.target instanceof Element && event.target.closest(selector);
    if (!inside('.menu-wrap')) close();
    if (!inside('#numpad, #dims, #dists')) numpad.close();
  });
  $('menu-file').addEventListener('click', (event) => {
    const item = event.target.closest('[data-file]');
    if (!item) return;
    close();
    if (item.dataset.file === 'new') newModel();
    else if (item.dataset.file === 'save') saveFile();
    else $('file-input').click();
  });
  $('menu-export').addEventListener('click', (event) => {
    const item = event.target.closest('[data-export]');
    if (!item) return;
    close();
    exportModel(item.dataset.export);
  });
  $('font-input').addEventListener('change', (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    fontChosen(file);
  });
  $('file-input').addEventListener('change', (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (file) openFile(file);
  });
}

function wireToolbar() {
  $('btn-hide-intro').addEventListener('click', () => {
    introHidden = true;
    try { localStorage.setItem(INTRO_KEY, '1'); } catch { /* hidden until the page is reloaded */ }
    updateChrome();
    canvas.focus({ preventScroll: true });
  });
  $('btn-undo').addEventListener('click', () => step(-1));
  $('btn-redo').addEventListener('click', () => step(1));
  $('btn-multi').addEventListener('click', () => {
    state.multi = !state.multi;
    updateChrome();
  });
  for (const kind of Object.keys(BOOL_OPS)) $(`btn-${kind}`).addEventListener('click', () => boolButton(kind));
  $('btn-duplicate').addEventListener('click', duplicate);
  $('btn-hollow').addEventListener('click', hollowButton);
  // Checked again a frame later too: the inspector column can still be settling when the size changes.
  const refit = () => {
    fitToolbar();
    requestAnimationFrame(fitToolbar);
  };
  new ResizeObserver(refit).observe(document.querySelector('.stage'));
  document.fonts.ready.then(refit);
  refit();
  $('btn-drop').addEventListener('click', dropToBed);
  $('btn-delete').addEventListener('click', remove);
  $('btn-clear').addEventListener('click', clearAll);
  $('btn-fit').addEventListener('click', fitView);
  $('btn-revolve').addEventListener('click', () => polyClose(false));

  // The inspector is a column on wide screens and slides over the model on narrow ones.
  const narrow = matchMedia('(max-width: 900px)');
  const toggle = $('btn-show-inspector');
  const shown = () => (narrow.matches ? document.body.classList.contains('show-inspector') : !document.body.classList.contains('hide-inspector'));
  const sync = () => {
    toggle.setAttribute('aria-expanded', String(shown()));
    toggle.setAttribute('aria-label', shown() ? 'Hide inspector' : 'Show inspector');
    toggle.title = shown() ? 'Hide inspector' : 'Show inspector';
  };
  toggle.addEventListener('click', () => {
    document.body.classList.toggle(narrow.matches ? 'show-inspector' : 'hide-inspector');
    sync();
  });
  $('btn-close-inspector').addEventListener('click', () => {
    document.body.classList.remove('show-inspector');
    sync();
  });
  narrow.addEventListener('change', sync);
  sync();
}

function wireKeys() {
  window.addEventListener('keydown', (event) => {
    if (numpad.keydown(event)) return void event.preventDefault();
    // Escape closes an open menu and nothing more.
    if (event.key === 'Escape' && closeMenus()) return void event.preventDefault();
    // Keys typed into a field, a menu or the manual's dialog are not shortcuts.
    const typing = event.target instanceof Element && event.target.closest('input, select, textarea, [role="menu"], dialog');
    if (!state.ready || typing) return;
    const command = event.ctrlKey || event.metaKey;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    let used = true;
    if (command && key === 'z') step(event.shiftKey ? 1 : -1);
    else if (command && key === 'y') step(1);
    else if (command && key === 'd') duplicate();
    else if (command && key === 'c' && selectedIds().length && !String(window.getSelection())) copySelection();
    else if (command && key === 'v' && state.clipboard) paste();
    else if (command) used = false;
    else if (key === 'Escape') {
      // A drag in progress is called off; the pointer that is still down then does nothing.
      if (gesture && !['pending', 'idle', 'look', 'pinch'].includes(gesture.type)) {
        cancelGesture();
        gesture = idleGesture();
      } else if (state.tool !== 'select') setTool('select');
      else select(NONE);
    } else if (key === 'Enter' && state.poly) polyClose();
    else if (key === 'Delete' || key === 'Backspace') {
      if (state.poly) {
        // The last curve goes as a whole, back to the corner it started from.
        const { pts, runs } = state.poly;
        const run = runs[runs.length - 1];
        if (run && run[1] === pts.length - 1) {
          pts.length = run[0] + 1;
          runs.pop();
        } else pts.pop();
        if (state.poly.pts.length) polyDraft(null);
        else setTool(state.tool);
        updateChrome();
      } else remove();
    } else if (key === 'f') fitView();
    else if (key === 'ArrowLeft') nudge(-1, 0, 0);
    else if (key === 'ArrowRight') nudge(1, 0, 0);
    else if (key === 'ArrowUp') nudge(0, 1, 0);
    else if (key === 'ArrowDown') nudge(0, -1, 0);
    else if (key === 'PageUp') nudge(0, 0, 1);
    else if (key === 'PageDown') nudge(0, 0, -1);
    else used = false;
    if (used) event.preventDefault();
  });
}

async function start() {
  for (const el of document.querySelectorAll('[data-icon]')) el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
  buildShapes();
  scrollHints($('inspector-body'));
  buildCube();
  wireMenus();
  wireToolbar();
  wireKeys();
  createTips();
  window.addEventListener('panphy:theme-change', () => view.applyTheme());
  refresh();
  view.fit(null, false);
  try {
    await kernel.call('ping');
  } catch {
    $('loader').classList.add('is-error');
    $('loader-text').textContent = 'The 3D engine could not be loaded. Check the internet connection and reload the page.';
    return;
  }
  // The loader stays until the saved model is back, so nothing can be added under it.
  for (const { name, data } of await fontStore.load()) await addFont(name, data);
  const saved = await autosave.load();
  if (saved) {
    await run(async () => {
      try {
        await loadModel(saved, false);
        state.history = [state.doc];
        state.at = 0;
        if (state.doc.bodies.length) view.fit(G.unionBox(state.doc.bodies.map((b) => meshOf(b).bbox)), false);
      } catch { /* an unreadable autosave is dropped */ }
    });
  }
  state.ready = true;
  $('loader').hidden = true;
  refresh();
}

start();
