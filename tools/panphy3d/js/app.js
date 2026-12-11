/* PanPhy3D: the app. Holds the model (solid bodies and flat drawings), its undo history and the
   selection; turns pointer gestures into geometry operations run by the kernel worker; and builds
   the inspector. Lengths are millimeters.

   The model is immutable: every change makes a new document that shares the unchanged bodies, so
   undo is a step back through `history`, and a live drag (pull, round, extrude) re-runs its
   operation from the document it started on. */
import * as THREE from 'three';
import { createView } from './view.js?v=20261211g';
import { createHandles, axisParam, AXIS_COLORS } from './handles.js?v=20261211g';
import { createKernelClient } from './kernel.js?v=20261211g';
import { PRIM_DEFAULTS, COIL_SHAPES, STL_LIMIT } from './kernel-core.js?v=20261211g';
import * as G from './geom.js?v=20261211g';
import { stlBinary, threeMf, download, autosave, fontStore } from './files.js?v=20261211g';
import * as O from './objects.js?v=20261211g';
import * as U from './units.js?v=20261211g';
import { stepsToKeep, extraKeys, restoredSteps, STEPS_KEPT } from './history-store.js?v=20261211g';
import { createSweep, sweepOf, cleanSweep, SWEEP_MESSAGES } from './sweep-path.js?v=20261211g';
import { svgShape } from './svg.js?v=20261211g';
import { tracePicture } from './trace.js?v=20261211g';
import { icon, shapeArt, alignArt, picArt } from './icons.js?v=20261211g';
import { createNumpad } from './numpad.js?v=20261211g';
import { createTips } from './tips.js?v=20261211g';
import { createLiveSteps, previewsDrag } from './live.js?v=20261211g';

const $ = (id) => document.getElementById(id);
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

// On a phone the app does not fit: it says so and sends the visitor back to the homepage, before
// the 3D engine (about 6 MB) is fetched. The app never starts there.
const PHONE = window.matchMedia('(max-width: 599px), (max-height: 500px) and (pointer: coarse)');
if (PHONE.matches) {
  const dialog = $('phone-dialog');
  dialog.addEventListener('close', () => window.location.assign('/'));
  dialog.showModal();
  await new Promise(() => {});
}

// Body colors. None is close to the orange that marks what is selected.
const PALETTE = ['#5B8DEF', '#4DB6AC', '#E57373', '#9575CD', '#E0B84C', '#81C784', '#F06292', '#A9B2C3'];
// The common solids, then Text, then the Parts menu. Cylinder, Cone, Prism and Pyramid all have a
// Top diameter: a pyramid is a prism with a top of 0.
const SOLIDS = [['box', 'Box'], ['sphere', 'Sphere'], ['cylinder', 'Cylinder'], ['cone', 'Cone'], ['prism', 'Prism'], ['pyramid', 'Pyramid'], ['torus', 'Torus'],
  ['text', 'Text'], ['parts', 'Parts']];
const FAMILY_STARTS = ['revolve', 'text', 'parts']; // a small gap above each
// The Parts tile opens these. A threaded rod is a coil of triangle wire with a solid middle, and
// a threaded hole a block that the same rod screws into; gears, racks and worms of one module mesh.
const PARTS = [['coil', 'Spring'], ['rod', 'Threaded rod'], ['tapped', 'Threaded hole'], ['gear', 'Spur gear'], ['rack', 'Rack'], ['worm', 'Worm']];
// Tiles that make a primitive of another kind: [kind, its sizes].
const PRESETS = {
  rod: ['coil', { dia: 10, wire: 1.5, pitch: 1.75, turns: 12, shape: 'triangle', solid: true }],
  pyramid: ['prism', { sides: 4, dia: 20, top: 0, h: 20 }]
};
// The sizes a selected solid shows beside it, as [field, chip name]: each sits on the edge of its
// box that it measures (SIZE_SLOT). A coil's or worm's Length is its pitch times turns, or its own.
const SIZE_CHIPS = {
  box: [['w', 'W'], ['d', 'D'], ['h', 'H']],
  cylinder: [['dia', 'Ø'], ['top', 'Ø top'], ['h', 'H']],
  cone: [['dia', 'Ø'], ['top', 'Ø top'], ['h', 'H']],
  prism: [['dia', 'Ø'], ['top', 'Ø top'], ['h', 'H']],
  sphere: [['dia', 'Ø']],
  torus: [['dia', 'Ø'], ['tube', 'Tube']],
  coil: [['dia', 'Ø'], ['length', 'L']],
  tapped: [['dia', 'Ø'], ['h', 'H']],
  gear: [['h', 'H']],
  rack: [['w', 'W'], ['h', 'H']],
  worm: [['dia', 'Ø'], ['length', 'L']],
  text: [['size', 'Size'], ['h', 'H']]
};
const SIZE_SLOT = { w: 'x', dia: 'x', size: 'x', d: 'y', tube: 'y', h: 'z', length: 'z', top: 'top' };
// What grows when a corner knob scales a primitive (counts, a wire's shape and a clearance do not):
// every length, bores and threads included, so the whole part grows evenly.
const SCALED = { box: ['w', 'd', 'h'], cylinder: ['dia', 'top', 'h'], cone: ['dia', 'top', 'h'], prism: ['dia', 'top', 'h'], sphere: ['dia'],
  torus: ['dia', 'tube'], coil: ['dia', 'wire', 'pitch'], text: ['size', 'h'], gear: ['module', 'h', 'bore'], rack: ['module', 'w', 'h'],
  worm: ['module', 'dia', 'length', 'bore'], tapped: ['dia', 'h', 'thread', 'wire', 'pitch'] };
const GEAR_KINDS = ['gear', 'rack', 'worm'];
// The size a corner drag snaps to round steps, [field, name, step], so a part it fits can be typed
// to match: a gear's module, and a threaded rod's or hole's pitch.
function snapSize(prim) {
  if (GEAR_KINDS.includes(prim.kind)) return ['module', 'Module', 0.1];
  if (prim.kind === 'tapped' || (prim.kind === 'coil' && threaded(prim.p))) return ['pitch', 'Pitch', 0.05];
  return null;
}
const solidName = (kind) => [...SOLIDS, ...PARTS, ['frustum', 'Frustum']].find(([k]) => k === kind)[1];
// What a primitive is now, for its name: a cylinder or prism with another top is a cone, a
// pyramid or a frustum, and a coil with a solid middle a threaded rod.
function shapeOf({ kind, p }) {
  if (kind === 'coil') return threaded(p) ? 'rod' : 'coil';
  if (kind !== 'cylinder' && kind !== 'cone' && kind !== 'prism') return kind;
  const top = p.top ?? p.dia;
  if (Math.abs(top - p.dia) < 1e-9) return kind === 'prism' ? 'prism' : 'cylinder';
  if (top <= 0) return kind === 'prism' ? 'pyramid' : 'cone';
  return 'frustum';
}
const TEXT_DEFAULT = { text: 'PanPhy', size: 10, h: 3, font: '' };
const FONT_LIMIT = 10 * 1024 * 1024; // bytes
const TEXT_MAX = 40;
const DRAWS = [['rect', 'Rectangle'], ['circle', 'Circle'], ['ellipse', 'Ellipse'], ['poly', 'Polygon'], ['free', 'Freehand']];
// Revolve ends the Draw list in a color of its own: it is drawn on its board, but makes a solid.
const DRAW_LIST = [...DRAWS, ['revolve', 'Revolve']];
const DRAW_TOOLS = DRAWS.map(([kind]) => kind);
const TOOL_TILES = [...DRAW_TOOLS, 'revolve']; // tiles that choose a drawing tool
const DRAW_NAMES = { rect: 'Rectangle', circle: 'Circle', poly: 'Polygon', free: 'Freehand', text: 'Text', shape: 'Imported shape', combo: 'Combined drawing' };
const MADE_NAMES = { revolve: 'Revolve', loft: 'Loft', sweep: 'Sweep' }; // solids that keep the drawings they were made from
// Screws: [name, clearance hole, countersunk head], in millimeters (ISO 273 medium fit; heads at 90°).
const SCREWS = [['M2', 2.4, 4.4], ['M2.5', 2.9, 5.5], ['M3', 3.4, 6.7], ['M4', 4.5, 9], ['M5', 5.5, 11.2], ['M6', 6.6, 13.4], ['M8', 9, 17.9]];
// The wires a spring can be picked in, as [shape, name, tip]. The kernel still makes coils of the
// triangle wires (COIL_SHAPES), which a threaded rod is, and older files may hold.
const SPRING_WIRES = [['round', 'Round', 'Round'], ['diamond', 'Diamond', 'Diamond: its 45° sides print without support']];
// How deep a coil's wire reaches in from the outside, for a wire of size w along the axis.
const threaded = (p) => p.shape === 'triangle' && Boolean(p.solid);
const coilDepth = (p) => (String(p.shape).startsWith('triangle') ? p.wire / 2 : p.wire);
const IMPORT_LIMIT = 20 * 1024 * 1024; // bytes
const MODULE_TIP = 'Tooth size: the pitch diameter over the number of teeth. Gears, racks and worms mesh when their modules match';
// What the gears' sizes may be, and the counts among them. Others: 0.1 to 2000 mm.
const COUNTS = { sides: [3, 48], turns: [0.25, 100], teeth: [6, 300], starts: [1, 6] };
const WHOLE = ['sides', 'teeth', 'starts'];
const PRIM_FIELDS = {
  box: [['w', 'Width'], ['d', 'Depth'], ['h', 'Height']],
  cylinder: [['dia', 'Base diameter'], ['top', 'Top diameter', '0 makes a cone, and a size other than the base a frustum'], ['h', 'Height']],
  sphere: [['dia', 'Diameter']],
  cone: [['dia', 'Base diameter'], ['top', 'Top diameter', 'A size other than 0 makes a frustum'], ['h', 'Height']],
  torus: [['dia', 'Ring diameter'], ['tube', 'Tube diameter']],
  prism: [['sides', 'Sides'], ['dia', 'Base diameter', 'Across the corners'], ['top', 'Top diameter', 'Across the corners: 0 makes a pyramid, and a size other than the base a frustum'], ['h', 'Height']],
  coil: [['dia', 'Outer diameter'], ['wire', 'Wire diameter'], ['pitch', 'Pitch', 'How far the wire rises in one turn'], ['turns', 'Turns']],
  tapped: [['dia', 'Outer diameter'], ['h', 'Height'], ['thread', 'Thread diameter', 'The outer diameter of the threaded rod it fits'],
    ['pitch', 'Pitch', 'How far the thread rises in one turn'], ['wire', 'Thread width', 'Measured along the axis'],
    ['clear', 'Clearance', 'The gap left round a rod of the same thread; 0.2 mm suits most printers']],
  gear: [['teeth', 'Teeth'], ['module', 'Module', MODULE_TIP], ['h', 'Thickness'], ['bore', 'Bore', 'The hole through the middle; 0 for none']],
  rack: [['teeth', 'Teeth'], ['module', 'Module', MODULE_TIP], ['w', 'Width'], ['h', 'Height', 'From the bottom to the tips of the teeth']],
  worm: [['module', 'Module', MODULE_TIP], ['starts', 'Starts', 'How many threads wind round it side by side: a gear turns one tooth per start for each turn of the worm'],
    ['dia', 'Outer diameter'], ['length', 'Length'], ['bore', 'Bore', 'The hole along its middle; 0 for none']],
  text: [['size', 'Letter size'], ['h', 'Height']]
};
// Solids whose own shape is symmetric across their home x = 0 plane, so a mirrored copy keeps its
// sizes (a partial revolve is not, nor is text).
const MIRROR_KEEPS = ['box', 'cylinder', 'sphere', 'cone', 'torus', 'prism', 'rack'];
// Nozzle widths in millimeters. A wall needs about two lines of plastic, so a push into a face
// stops when twice the nozzle is left behind it.
const NOZZLES = [0.2, 0.4, 0.6, 0.8];
const thinnest = () => 2 * state.nozzle;
const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const TURNS = [['x', 'y', 'z'], ['y', 'z', 'x'], ['z', 'x', 'y']]; // each axis with the two directions across it
const STROKE_STEP = 14; // pixels between the points kept from a freehand stroke
const HANDLE_COLOR = '#F76808'; // --p3-select in the light theme
const HISTORY_LIMIT = 80;
const INTRO_KEY = 'panphy3d-intro-hidden';
const NEW_WARN_KEY = 'panphy3d-new-warning-hidden';
// Draw with Apple Pencil only: offered once a pen has touched the canvas on this device.
const PEN_SEEN_KEY = 'panphy3d-pen-seen';
const PENCIL_ONLY_KEY = 'panphy3d-pencil-only';
const UNITS_KEY = 'panphy3d-inches'; // sizes are shown and typed in inches
// Whether the inspector was last shown ('1') or hidden ('0'); with none kept, it starts shown where
// it is a column and hidden where it slides over the model.
const INSPECTOR_KEY = 'panphy3d-inspector-shown';
const stored = (key) => { try { return localStorage.getItem(key) === '1'; } catch { return false; } };
const store = (key, on) => { try { localStorage.setItem(key, on ? '1' : '0'); } catch { /* kept until the page is reloaded */ } };
U.setInch(stored(UNITS_KEY));
let penSeen = stored(PEN_SEEN_KEY);
let pencilOnly = penSeen && stored(PENCIL_ONLY_KEY);
const NONE = { type: 'none' };
const TAP_SLOP = 5; // px a press on the model may move and still be a tap, not a drag to turn the view
// Where the inspector slides over the model instead of standing beside it: narrow screens, and
// touch tablets in landscape, so their toolbar has the whole width. As in css/app.css.
const INSPECTOR_OVER = '(max-width: 900px), (max-width: 1366px) and (pointer: coarse)';
const PICK_TOOLS = ['pick-hollow', 'pick-offset', 'pick-dome']; // tools whose next tap chooses a face of the selected object
const WALLED = ['rect', 'circle', 'poly', 'free']; // the drawings that can be a wall along their outline
const BOOL_OPS = { merge: 'fuse', subtract: 'cut', intersect: 'intersect' };
const MESSAGES = {
  FAILED: 'That did not work on this shape.',
  EMPTY: 'Nothing would be left.',
  NO_ROUND: 'This edge runs into a point and cannot be rounded.',
  NO_RESIZE: 'This edge cannot be resized directly. Push or pull a face instead.',
  NO_EDGE_TAPER: 'This edge cannot change on its own: each end needs a flat face square to it.',
  OTHER_HOLLOW_FACE: 'This face cannot be left open. Tap another face to leave open.',
  NO_OFFSET: 'Nothing of the face is left at that offset.',
  NO_WALL: 'A wall that thick does not fit this drawing.',
  NO_TAPER: 'The sides cannot lean that far over this height.',
  NO_LOFT: 'Loft joins two drawings of one outline each, both with a wall or both without.',
  NO_FONT: 'The font for this text could not be loaded. Check the connection and try again.',
  NO_GLYPH: 'This font does not have every letter of these words. Choose another font: Noto Sans HK has Chinese.',
  BAD_STEP: 'That file could not be read as a STEP file.',
  TOO_MANY: 'That file has more than 200 parts.',
  BAD_STL: 'That file could not be read as an STL file.',
  STL_TOO_BIG: `That STL has more than ${STL_LIMIT.toLocaleString('en-US')} triangles, which is too many to make solid here. Reduce its triangles in a mesh editor first.`,
  OPEN_STL: 'That STL is not a closed surface, so it cannot be made solid. Repair it in your slicer or a mesh editor first.',
  ENGINE_UNAVAILABLE: 'The 3D engine is not available. Reload the page.',
  ...SWEEP_MESSAGES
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
// The document: what Undo steps through. name names the files that are saved and exported.
const emptyDoc = () => ({ bodies: [], sketches: [], bed: { w: 180, d: 180 }, name: MODEL_NAME });

const state = {
  doc: emptyDoc(),
  history: [],
  at: 0,
  sel: NONE,
  tool: 'select', // select | rect | circle | ellipse | poly | free | revolve | pick-hollow | pick-offset | pick-dome | ruler
  ruler: null, // the measurement being made with the Ruler: { a, b, size, from } (see rulerTap)
  rulers: [], // the measurements made, which stay until deleted: { id, a, b, size?, angle? } (size: see keepSize; angle: see angleOf)
  rulerSel: null, // the id of the measurement selected
  multi: false,
  snap: 1,
  nozzle: 0.4,
  live: null, // the pull, rounding or extrusion being adjusted
  poly: null, // the outline drawn so far (see newOutline): a polygon, a freehand outline, or one beside the Revolve axis
  revolve: null, // the Revolve board while it is up (see syncBoards): its axis and drawing plane, the view to go back to, and the shape tool its outline is drawn with, if any
  drawOn: 'bed', // bed | front | side: where the drawing tools draw
  cut: null, // the cut being set up: { bodyId, axis: 0, 1, 2 or 'line', at, line: { face, key, plane, a, b } }
  section: null, // the view cut open to look inside: { axis, at, flip }
  overhangs: false, // faces that need support are marked
  upright: null, // the upright board being drawn on, and the view to go back to
  previewM: null, // the transform shown while objects are dragged
  previewIds: [], // the objects it is shown on
  busy: false, // a command has kept the kernel working for a moment
  clipboard: null, // bodies copied with Ctrl+C, as { key, prim, color, group?, mesh? }
  ready: false
};
state.history = [state.doc];

const canvas = $('scene-canvas');
const view = createView(canvas);
// The bed axes show only while something on the page names an axis, so its X, Y and Z can be
// matched to the view: a panel's axis choice (Mirror, Repeat, Cut in two: span.axis; Turn; Align;
// Section view), or a Position field being typed in. Checked once a frame after the page changes.
const AXIS_NAMERS = 'span.axis, .turn-axes, .align-grid, #section-panel';
let axesCheck = 0;
function checkBedAxes() {
  axesCheck = 0;
  const shown = (el) => el.getClientRects().length > 0;
  const field = document.activeElement && document.activeElement.closest('.icard');
  const typing = Boolean(field) && field.querySelector('.icard-label')?.textContent.trim() === 'Position';
  view.setBedAxesShown(typing || [...document.querySelectorAll(AXIS_NAMERS)].some(shown));
}
const queueBedAxes = () => { if (!axesCheck) axesCheck = requestAnimationFrame(checkBedAxes); };
new MutationObserver(queueBedAxes).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class'] });
document.addEventListener('focusin', queueBedAxes);
document.addEventListener('focusout', queueBedAxes);
const handles = createHandles(view);
// The page started the kernel's worker before this module had loaded (see panphy3d.html), so the
// engine's download is already under way; the loader shows how much of it has come.
const kernel = createKernelClient({ early: window.panphy3dEngine, onProgress: engineProgress });
function engineProgress(part) {
  const loader = $('loader');
  if (loader.hidden || loader.classList.contains('is-error')) return;
  loader.classList.add('is-progress');
  loader.style.setProperty('--p', String(part));
  $('loader-bar').setAttribute('aria-valuenow', String(Math.round(part * 100)));
  $('loader-part').textContent = `${Math.round(part * 100)}%`;
}
const payloads = new Map(); // shape key -> display mesh
const brepTexts = new Map(); // shape key -> its BREP text, once it has been asked for (see brepsOf)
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

// Whether a row of chips was made for the other unit, and so must be made again. Once asked, the
// row counts as made for the unit in use.
function staleChips(root) {
  const stale = root.dataset.unit !== U.unitName();
  root.dataset.unit = U.unitName();
  return stale && root.children.length > 0;
}

// The number pad for a length: it shows and takes the length in the unit in use, and gives back
// millimeters.
const openPad = ({ value, min, max, apply, ...rest }) => numpad.open({
  ...rest, unit: U.unitName(), value: U.shown(value), min: U.shown(min), max: U.shown(max), apply: (number) => apply(U.typed(number))
});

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
const withSketch = (doc, id, next) => ({ ...doc, sketches: doc.sketches.map((k) => (k.id === id ? next : k)) });
const selectedIds = () => (state.sel.type === 'bodies' ? state.sel.ids : []);
const kindName = (b) => (b.mesh ? 'Mesh' : !b.prim ? 'Solid' : MADE_NAMES[b.prim.kind] || solidName(shapeOf(b.prim)));
const sketchOf = (id) => state.doc.sketches.find((k) => k.id === id);
// The drawings that are selected: one, or several picked with Select several or Shift.
function selectedSketches() {
  const s = state.sel;
  return s.type === 'sketches' ? s.ids : s.type === 'sketch' ? [s.id] : [];
}
const sketchSel = (ids) => (ids.length > 1 ? { type: 'sketches', ids } : ids.length ? { type: 'sketch', id: ids[0] } : NONE);

// The two selected drawings a loft is made from, { a, b }: from the first picked, the bottom, to
// the second, the top. Null unless two drawings are selected, neither beside a Revolve axis.
function loftPair() {
  const s = state.sel;
  if (s.type !== 'sketches' || s.ids.length !== 2) return null;
  const [a, b] = s.ids.map(sketchOf);
  return a && b && !a.axis && !b.axis ? { a, b } : null;
}

// The selected drawing, where it is one beside a Revolve axis (`axis`): the axis runs up its
// plane from the plane's origin, and the drawing is revolved about it, not pulled.
function axisSketch() {
  const k = state.sel.type === 'sketch' ? sketchOf(state.sel.id) : null;
  return k && k.axis ? k : null;
}

let toastTimer = 0;
function toast(text) {
  const el = $('toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4200);
}

// Says why a command failed: what the kernel named, or else what the command says of itself. The
// kernel's plain FAILED names nothing, so it comes last.
function report(error) {
  const code = error && error.message;
  toast((code !== 'FAILED' && MESSAGES[code]) || failText || MESSAGES.FAILED);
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

// The box around every object that is shown, or null where there is none.
const modelBox = () => G.unionBox(O.shownBodies(state.doc).map((b) => meshOf(b).bbox));
const boxMiddle = (box) => [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2];
const centerOf = (ids) => V(boxMiddle(boxOf(ids)));

// ---------- Kernel calls and shape lifetime ----------

// A display mesh the kernel has made is kept under its shape's key, and its shape is not freed
// while the command that made it is still running.
function keep(mesh) {
  payloads.set(mesh.key, mesh);
  fresh.add(mesh.key);
  return mesh;
}

const op = async (name, args) => keep(await kernel.call(name, args));

// How each shape that is another moved was made from it: its key -> { from, matrix }. A ruler
// end follows its object through these, and back again on Undo.
const keyMoves = new Map();
const keyMovedTo = new Map(); // the other way: a key -> [{ to, matrix }]
// The objects cut from each object: its id -> their ids. A ruler end on the part cut away goes with it.
const pieces = new Map();
function moved(mesh, from, matrix) {
  keyMoves.set(mesh.key, { from, matrix: matrix.clone() });
  keyMovedTo.set(from, [...(keyMovedTo.get(from) || []), { to: mesh.key, matrix: matrix.clone() }]);
  return mesh;
}

// A shape moved by a rigid matrix. The kernel only relocates it; its display mesh is the one it
// already has, moved here, since meshing a curved solid such as a revolve again is slow.
async function placed(key, matrix) {
  const from = payloads.get(key);
  const steps = stepsFromMatrix(matrix);
  // A mirror is not a move: steps cannot say it, so it is refused, not made wrongly (see copiesOf).
  if (matrix.determinant() < 0) throw new Error('NOT_RIGID');
  if (!from) return moved(await op('xform', { key, steps }), key, matrix);
  const { key: next, bbox } = await kernel.call('place', { key, steps });
  const e = matrix.elements;
  const shifted = (list, shift) => {
    const out = new Float32Array(list.length);
    for (let i = 0; i < list.length; i += 3) {
      const [x, y, z] = [list[i], list[i + 1], list[i + 2]];
      out[i] = e[0] * x + e[4] * y + e[8] * z + (shift ? e[12] : 0);
      out[i + 1] = e[1] * x + e[5] * y + e[9] * z + (shift ? e[13] : 0);
      out[i + 2] = e[2] * x + e[6] * y + e[10] * z + (shift ? e[14] : 0);
    }
    return out;
  };
  return moved(keep({ ...from, key: next, bbox, positions: shifted(from.positions, true), normals: shifted(from.normals, false), edgeLines: shifted(from.edgeLines, true) }), key, matrix);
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
  for (const key of gone) {
    payloads.delete(key);
    brepTexts.delete(key);
  }
  kernel.call('free', { keys: gone }).catch(() => {});
}

// "Working…" in the status bar and beside what is being worked on, once a step has taken a
// moment, so it is not taken for a hang. slowNotice starts the wait and returns what ends it;
// a command and a drag can overlap, so the label stays while either is still slow.
let slowWaits = 0;
function slowNotice() {
  let shown = false;
  const timer = setTimeout(() => {
    shown = true;
    slowWaits++;
    showBusy();
  }, 350);
  return () => {
    clearTimeout(timer);
    if (!shown) return;
    slowWaits--;
    showBusy();
  };
}
function showBusy() {
  if (state.busy === slowWaits > 0) return;
  state.busy = slowWaits > 0;
  // Stop is offered once the work has gone on for STOP_AFTER, while there is kernel work to stop.
  clearTimeout(stopTimer);
  $('btn-stop').hidden = true;
  if (state.busy) {
    stopTimer = setTimeout(() => {
      $('btn-stop').hidden = !(state.ready && state.busy && !lost && (kernel.busy() || checker));
      placeBusy();
    }, STOP_AFTER);
  }
  updateChrome();
  placeBusy();
}
const STOP_AFTER = 2000; // milliseconds
let stopTimer = 0;

// Commands run one after another, so two kernel operations never interleave.
let chain = Promise.resolve();
let busyAt = null; // where in the model a command is working, if it says so; else the selection
let failText = null; // what to say if the command in progress fails, if it says so
let pending = 0; // commands waiting or running: a live operation started meanwhile would undo them
function run(task) {
  pending++;
  chain = chain.then(async () => {
    busyAt = null;
    failText = null;
    // Say so when the kernel takes a moment, as the first operation after loading does: in the
    // status bar, and beside what is being worked on, so the app is not taken to have hung.
    const done = slowNotice();
    try {
      if (lost) await recoverKernel().catch(() => {});
      await task();
    } catch (error) {
      // A command that Stop ended says so once its shapes are back; any other says what went wrong.
      if (lost) await recoverKernel().catch(() => {});
      else report(error);
      refresh();
    } finally {
      done();
      fresh.clear();
      collect();
      pending--;
      // The text of each shape now shown is asked for at once, ahead of the next command, so
      // that the model can be brought back if that command has to be stopped.
      if (!lost) brepsOf(state.history[state.at].bodies.map((b) => b.key)).catch(() => {});
    }
  });
  return chain;
}

// ---------- Stop ----------

// Stop, in the Working… label: the kernel is in the middle of something that cannot be told to
// end, so its worker is stopped and a new one started, which has none of the shapes. They are
// loaded again from their BREP text (recoverKernel), which is why each shape's text is asked for
// as soon as it is shown (run). Work on the second kernel (Hollow's tries, a merge) is stopped
// there alone, and loses nothing.
let lost = false; // the kernel was started again, and its shapes have still to be loaded
function stopWork() {
  $('btn-stop').hidden = true;
  if (checker) stopChecker(checker);
  if (!kernel.busy()) return;
  lost = true;
  kernel.restart();
  run(async () => {}); // the shapes come back even where no command was running
}

// Loads the shapes again after Stop: the model as it was at its last step, and the steps before
// it that their saved text allows (stepsToKeep, as the autosave keeps). Redo's steps are let go.
async function recoverKernel() {
  lost = false;
  const live = state.live;
  if (live) {
    try { live.steps.close(); } catch { /* already closed */ }
    clearLivePreview();
    state.live = null;
  }
  endPreview();
  try {
    // The last step whose shapes all have their text: a command stopped part-way may have left a
    // later one with a shape that is gone.
    let at = state.at;
    const whole = (doc) => doc.bodies.every((b) => brepTexts.has(b.key));
    while (at > 0 && !whole(state.history[at])) at--;
    if (!whole(state.history[at])) throw new Error('NO_TEXT');
    const steps = stepsToKeep(state.history, at, (key) => brepTexts.get(key)?.length);
    const copied = (state.clipboard || []).filter((b) => brepTexts.has(b.key));
    const keys = [...new Set([...steps.flatMap((doc) => doc.bodies.map((b) => b.key)), ...copied.map((b) => b.key)])];
    const texts = keys.map((key) => brepTexts.get(key));
    const meshes = keys.length ? await kernel.call('load', { breps: texts }) : [];
    const now = new Map(keys.map((key, i) => [key, meshes[i].key]));
    payloads.clear();
    brepTexts.clear();
    meshes.forEach((mesh, i) => {
      keep(mesh);
      brepTexts.set(mesh.key, texts[i]);
    });
    state.history = steps.map((doc) => ({ ...doc, bodies: doc.bodies.map((b) => ({ ...b, key: now.get(b.key) })) }));
    state.at = steps.length - 1;
    state.doc = state.history[state.at];
    state.clipboard = copied.length ? copied.map((b) => ({ ...b, key: now.get(b.key) })) : null;
    // What else is kept by shape: slow shapes, the moves measurements follow, and their ends.
    const known = (key) => now.has(key);
    const slow = [...slowShapes].filter(known).map((key) => now.get(key));
    slowShapes.clear();
    for (const key of slow) slowShapes.add(key);
    const moves = [...keyMoves].filter(([to, { from }]) => known(to) && known(from));
    keyMoves.clear();
    keyMovedTo.clear();
    for (const [to, { from, matrix }] of moves) moved({ key: now.get(to) }, now.get(from), matrix);
    for (const r of state.rulers) {
      for (const end of [r.a, r.b]) {
        if (!end.spots) continue;
        end.spots = new Map([...end.spots].filter(([key]) => known(key)).map(([key, spot]) => [now.get(key), spot]));
        end.misses = new Set([...end.misses].filter(known).map((key) => now.get(key)));
      }
    }
  } catch {
    // Without the text of what is shown, the model comes back as it was last saved.
    payloads.clear();
    brepTexts.clear();
    state.clipboard = null;
    state.doc = { ...state.doc, bodies: [], sketches: [] };
    state.history = [state.doc];
    state.at = 0;
    const saved = await autosave.load();
    if (saved) {
      try {
        await loadModel(saved, false);
        state.history = [state.doc];
      } catch { /* nothing to bring back */ }
    }
  }
  hollowChecks.clear();
  checkSoon = { key: null, faces: [] };
  // The new kernel has only its own font: added ones are given again, built-in ones when next used.
  builtInLoads.clear();
  for (const { name, data } of await fontStore.load()) await kernel.call('font', { name, data }).catch(() => {});
  inspectorKey = null;
  refresh();
  scheduleSave();
  toast('Stopped. The model is as it was.');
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

function setDoc(next, record = true) {
  const doc = O.tidied(next); // a group left with one object is no group
  if (record) tellReshaped(state.doc, doc);
  state.doc = doc;
  if (record) {
    pushHistory(doc);
    scheduleSave();
  }
  refresh();
}

// A new step after the present one: what was undone is dropped, and so is the oldest step once
// there are too many.
function pushHistory(doc) {
  state.history.length = state.at + 1;
  state.history.push(doc);
  if (state.history.length > HISTORY_LIMIT) state.history.shift();
  state.at = state.history.length - 1;
}

// Face and edge indices belong to the geometry that was picked. Check again when a queued
// edit starts, since a pull may have replaced that geometry while the edit was waiting.
function bodyForFeature(s) {
  const b = body(s.bodyId);
  if (b?.key === s.key) return b;
  toast(`The solid changed. Select the ${s.type === 'edges' ? 'edge' : 'face'} again.`);
}

function fixSelection() {
  if (state.live) return;
  const s = state.sel;
  // A hidden or locked object cannot be selected, nor can a drawing on one.
  const free = (id) => Boolean(body(id)) && O.isFree(body(id));
  const freeSketch = (id) => Boolean(sketchOf(id)) && (sketchOf(id).host == null || free(sketchOf(id).host));
  if (s.type === 'bodies') {
    const ids = s.ids.filter(free);
    state.sel = ids.length ? { type: 'bodies', ids } : NONE;
  } else if (s.type === 'face' || s.type === 'edges') {
    const b = body(s.bodyId);
    if (!b || !O.isFree(b)) state.sel = NONE;
    else if (b.key !== s.key) state.sel = { type: 'bodies', ids: [b.id] };
  } else if (s.type === 'sketches') {
    state.sel = sketchSel(s.ids.filter(freeSketch));
  } else if (s.type === 'sketch') {
    // A shape in focus within a combined drawing goes out of focus when it is no longer there.
    const k = sketchOf(s.id);
    if (!k || !freeSketch(s.id)) state.sel = NONE;
    else if (s.part != null && !(k.profile.kind === 'combo' && k.profile.parts[s.part])) state.sel = { type: 'sketch', id: s.id };
  }
}

let shownBed = null;
function refresh() {
  fixSelection();
  // With nothing left to measure the Ruler is put away; the measurements made stay.
  if (state.tool === 'ruler' && !O.shownBodies(state.doc).length) setTool('select', false);
  // Selecting anything else lets a measurement go.
  if (state.sel.type !== 'none' || !savedRuler(state.rulerSel)) state.rulerSel = null;
  showRuler();
  // One hidden with its object (an Undo, a delete) cannot stay selected, or Delete would remove it unseen.
  if (savedRuler(state.rulerSel)?.gone) state.rulerSel = null;
  syncBoards();
  if (shownBed !== state.doc.bed) {
    shownBed = state.doc.bed;
    view.setBed(shownBed);
    if (state.revolve) showBoard();
    if (state.upright) showUprightBoard();
  }
  // A face, rounding or drawing preview is drawn over the solids as they were before the drag.
  const shown = state.live?.steps.preview != null ? state.live.base : state.doc;
  view.setBodies(O.shownBodies(shown).map((b) => ({ id: b.id, color: b.color, payload: meshOf(b), soft: Boolean(b.mesh) })));
  view.setOverhangs(state.overhangs ? unsupported(shown).marks : null);
  showSketches();
  syncSection();
  syncCut();
  showSelection();
}

// The view cut open to look inside stays within the model as the model changes.
let shownSection = '';
function syncSection() {
  const box = modelBox();
  const s = box && state.section;
  if (s) s.at = Math.max(box[s.axis], Math.min(box[s.axis + 3], s.at));
  // With nothing left to look inside, the section is over.
  if (state.section && !box) {
    state.section = null;
    drawSectionPanel();
  }
  const key = s ? `${s.axis}:${s.at}:${s.flip}` : '';
  if (key !== shownSection) {
    shownSection = key;
    view.setSection(s ? { ...s } : null);
  }
  if (state.section) sectionSync();
}

// The drawings to draw: one on a hidden object is hidden with it.
function shownSketches() {
  const hidden = new Set(state.doc.bodies.filter((b) => b.hidden).map((b) => b.id));
  return hidden.size ? state.doc.sketches.filter((k) => !hidden.has(k.host)) : state.doc.sketches;
}

function showSketches() {
  // With one shape of a combined drawing in focus, that shape is marked in place of the drawing.
  view.setSketches(shownSketches(), state.sel.part != null ? [] : selectedSketches());
}

function showSelection() {
  const s = state.sel;
  const changed = liveValue() !== 0;
  if (s.type === 'bodies') view.setSelection({ bodies: s.ids });
  else if (s.type === 'face') view.setSelection({ bodies: [s.bodyId], plain: true, face: changed ? null : { payload: payloads.get(s.key), index: s.face } });
  else if (s.type === 'edges') view.setSelection({ bodies: [s.bodyId], plain: true, edges: changed ? null : { payload: payloads.get(s.key), indices: s.edges } });
  else view.setSelection(null);
  checkFlatFaces();
  updateHandles();
  renderDims();
  renderInspector();
  updateChrome();
}

function select(sel) {
  endLive();
  state.sel = sel;
  state.rulerSel = null;
  refresh();
}

// ---------- Handles ----------

// The drawing being pulled: still in the document, or held by the live extrusion.
function activeSketch() {
  if (state.sel.type !== 'sketch') return null;
  if (state.live && state.live.kind === 'extrude') return state.live.sketch;
  return sketchOf(state.sel.id) || null;
}

function opHandle(base, dir) {
  const value = liveValue();
  // Only its upper half and head grab it: a press at its foot reaches what it stands on, so a
  // drawing can be dragged from its middle.
  return { id: 'op', kind: 'arrow', base, dir, origin: base.clone().addScaledVector(dir, value), color: HANDLE_COLOR, dot: true, grip: 0.5 };
}

function updateHandles() {
  const s = state.sel;
  const list = [];
  if (state.ready && state.cut) {
    // While a cut is set up only its line has handles: a knob at each end.
    if (state.cut.line) cutEnds(state.cut.line).forEach((p, i) => list.push({ id: `cut-${'ab'[i]}`, kind: 'knob', origin: V(p), color: HANDLE_COLOR }));
    // A cut across an axis has a grip on the corner of its outline nearest the viewer, to drag
    // it along the axis.
    if (state.cut.axis !== 'line' && cutCorners.length) list.push({ id: 'cut-plane', kind: 'slide', origins: cutCorners.map(V), dir: [AXES.x, AXES.y, AXES.z][state.cut.axis], color: guideColor() });
  } else if (state.ready && state.tool === 'select') {
    if (s.type === 'bodies') {
      const center = centerOf(s.ids);
      if (state.previewM) center.applyMatrix4(state.previewM);
      for (const axis of ['x', 'y', 'z']) list.push({ id: `m${axis}`, kind: 'arrow', origin: center, dir: AXES[axis], color: AXIS_COLORS[axis] });
      for (const [axis, u, v] of TURNS) list.push({ id: `r${axis}`, kind: 'turn', origin: center, dir: AXES[axis], u: AXES[u], v: AXES[v], color: AXIS_COLORS[axis] });
      list.push({ id: 'pivot', kind: 'pivot', origin: center });
      list.push(...cornerKnobs(center));
    } else if (s.type === 'face' && s.planar) {
      // A dome rises from its top, which a knob at the arrow's foot moves about the face. Until the
      // dome is settled the knob rides on its vertex.
      const top = s.dome && domeTopOf(s);
      list.push(opHandle(V(top || s.point), V(s.n)));
      if (top) list.push({ id: 'dome-top', kind: 'knob', origin: V(top).addScaledVector(V(s.n), liveValue()), color: HANDLE_COLOR, hollow: true });
    } else if (s.type === 'edges') {
      list.push(opHandle(V(s.frame.mid), V(s.frame.dir)));
    } else if (s.type === 'sketch') {
      // A drawing beside the Revolve axis has no arrow: it is revolved, with the button beside it.
      const sketch = knobDraft || activeSketch();
      if (sketch && !sketch.axis) list.push(opHandle(V(G.fromPlane(sketch.plane, ...G.sketchCenter(sketch))), V(sketch.plane.n)));
      list.push(...sketchKnobs());
    }
  }
  handles.set(list);
}

// ---------- Knobs on a drawing ----------

// A selected drawing is reshaped by the knobs on its outline, and so is the shape in focus within
// a combined drawing. Once it is being pulled into a solid its shape is settled.
let knobDraft = null; // the drawing as a knob being dragged would leave it, for where its knobs go

// What the knobs are on: the drawing, which of the drawings combined into it (or null), that
// one's profile, and the box around what is scaled as a whole.
function knobTarget() {
  const s = state.sel;
  if (s.type !== 'sketch' || liveValue() !== 0) return null;
  const sketch = knobDraft || sketchOf(s.id);
  if (!sketch) return null;
  const part = sketch.profile.kind === 'combo' && s.part != null && sketch.profile.parts[s.part] ? s.part : null;
  const profile = partProfile(sketch, part);
  const rim = ['rect', 'circle', 'poly'].includes(profile.kind) ? [] : part == null ? G.rimOf(sketch) : G.outline2d(profile);
  return { sketch, part, profile, box: rim.length ? G.box2d(rim) : null };
}

function sketchKnobs() {
  const target = knobTarget();
  if (!target) return [];
  return G.profileKnobs(target.profile, target.box).map((knob) => ({ id: `k-${knob.id}`, kind: 'knob', origin: V(G.fromPlane(target.sketch.plane, ...knob.at)),
    color: HANDLE_COLOR, radius: knob.side ? 2.75 : 3.75, hollow: Boolean(knob.side), crowd: true }));
}

// A drawing with a new profile for itself, or for one of the drawings combined into it.
function withProfile(sketch, part, profile) {
  if (part == null) return { ...sketch, profile };
  return { ...sketch, profile: { ...sketch.profile, parts: sketch.profile.parts.map((one, j) => (j === part ? { ...one, profile } : one)) } };
}

// Dragging a knob: a side or a corner of a rectangle moves, and the far side stays; a circle or
// an ellipse grows about its center; a corner of a polygon moves, and a side bends into an arc;
// any other drawing is scaled from its far corner. In Snap steps, and worked out again by the
// kernel, where that is needed, when the knob is let go.
function knobGesture(handle) {
  const target = knobTarget();
  if (!target) return idleGesture();
  const { sketch, part, profile: f, box } = target;
  const id = handle.id.slice(2);
  const scaled = id[0] === 'z';
  // What the kernel draws (a wall, text, a combined drawing, the part beside the Revolve axis)
  // cannot follow the knob, unless it is scaled whole: the new outline is drawn over it instead.
  const over = part != null || (Boolean(sketch.shown) && !scaled);
  let next = null; // the new profile, once the knob has changed it
  let at = null;
  handles.setActive(handle.id);
  cursor('dragging');
  const stop = () => {
    knobDraft = null;
    handles.setActive(null);
    view.setDraft(null);
    setLabel(null);
    cursor('');
  };
  const size = (profile) => {
    if (id[0] === 'b') {
      const arc = G.arcOf(...sideOf(profile, Number(id.slice(1))), (profile.bulges || [])[Number(id.slice(1))]);
      return arc ? `R ${U.length(arc.radius)}` : 'Straight';
    }
    if (id[0] === 'p') {
      // The lengths of the two sides that meet at the corner.
      const n = profile.pts.length;
      const i = Number(id.slice(1));
      return `${[(i + n - 1) % n, i].map((k) => U.len(Math.hypot(profile.pts[(k + 1) % n][0] - profile.pts[k][0], profile.pts[(k + 1) % n][1] - profile.pts[k][1]))).join(', ')} ${U.unitName()}`;
    }
    return G.profileLabel(profile);
  };
  return {
    type: 'drag',
    move(pos) {
      const to = planeRaw(sketch.plane, pos);
      if (!to) return;
      at = pos;
      const change = G.knobChange(f, id, to, { step: state.snap, beside: Boolean(sketch.axis), box });
      const where = () => ({ x: at.x, y: at.y - 40 });
      if (change && change.crossed) return setLabel('The outline would cross itself', where, true);
      next = !change ? null : change.scale ? G.scaledProfile(f, change.scale.k, change.scale.about) : patched(f, change.patch);
      let shown = withProfile(sketch, part, next || f);
      if (change && change.scale && part == null) {
        const { k, about } = change.scale;
        const grown = ([u, v]) => [about[0] + (u - about[0]) * k, about[1] + (v - about[1]) * k];
        if (sketch.shown) shown = { ...shown, shown: sketch.shown.map((area) => ({ outer: area.outer.map(grown), holes: area.holes.map((hole) => hole.map(grown)) })) };
        setLabel(`${U.len((box[2] - box[0]) * k, 1)} × ${U.length((box[3] - box[1]) * k, 1)}`, where);
      } else setLabel(size(next || f), where);
      knobDraft = shown;
      if (over) view.setDraft(next ? { plane: sketch.plane, profile: next } : null);
      else view.setSketches(shownSketches().map((k) => (k.id === sketch.id ? shown : k)), [sketch.id]);
      updateHandles();
    },
    end() {
      stop();
      if (!next) return refresh();
      // A polygon is kept counterclockwise, as it is when it is drawn.
      const turned = next.kind === 'poly' && G.polygonArea(G.outline2d(next)) < 0 ? G.reversedLoop(next) : null;
      // next is the whole profile: bulges it no longer has must be taken out, not kept.
      editProfile(sketch.id, part, () => (turned ? { ...next, pts: turned.pts, bulges: next.bulges ? turned.bulges : undefined } : { ...next, bulges: next.bulges }));
    },
    cancel() {
      stop();
      refresh();
    }
  };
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
  if (!state.ready || state.tool !== 'select' || state.cut) return [];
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
    // Beside the arrow, only what it drags. The face is asked about for Hollow on the toolbar.
    hollowCheck(s);
    return s.planar ? [{ name: s.dome ? 'Dome' : 'Pull', value, min: -2000, max: 2000, apply: setLive }] : [];
  }
  // Two drawings that can be lofted have the button that does it beside them.
  if (loftPair()) return [{ name: 'Loft', go: true, action: loftSketches }];
  const sketch = s.type === 'sketch' && activeSketch();
  if (sketch) {
    // What makes a solid of the drawing comes first, then its own sizes, which are settled once
    // it is being pulled.
    const list = [sketch.axis ? { name: 'Revolve', go: true, action: () => revolveSketch(sketch.id) } : { name: 'Height', value, min: -2000, max: 2000, apply: setLive }];
    if (value === 0) list.push(...sketchDims(sketch, s.part));
    // A drawing on a face can cut right through its object, a millimeter past its far side.
    const depth = value === 0 ? throughDepth(sketch) : 0;
    if (depth > 0) list.push({ name: 'Through', action: () => setLive(-(depth + 1)) });
    return list;
  }
  return [];
}

// The sizes of a drawing that are typed: [{ name, get(profile), set(value, profile) }], where set
// gives what changes in the profile. axis: it is beside the Revolve axis, so it is measured across
// and up, and a rectangle keeps its side nearest the axis and its foot as its size changes.
function sizeSpecs(f, axis) {
  const deep = axis ? 'Height' : 'Depth';
  if (f.kind === 'rect') {
    return [{ name: 'Width', get: (p) => p.w, set: (w, p) => ({ w, ...(axis ? { cx: p.cx + (w - p.w) / 2 } : {}) }) },
      { name: deep, get: (p) => p.h, set: (d, p) => ({ h: d, ...(axis ? { cy: p.cy + (d - p.h) / 2 } : {}) }) }];
  }
  if (f.kind !== 'circle') return [];
  return f.ry ? [{ name: 'Width', get: (p) => p.r * 2, set: (w) => ({ r: w / 2 }) }, { name: deep, get: (p) => p.ry * 2, set: (d) => ({ ry: d / 2 }) }]
    : [{ name: 'Diameter', get: (p) => p.r * 2, set: (d) => ({ r: d / 2 }) }];
}

// A drawing's profile, or that of one of the drawings combined into it.
const partProfile = (sketch, i) => (i == null ? sketch.profile : sketch.profile.parts[i].profile);

// Where a drawing is, as typed: [{ name, min, title, get(sketch), shift(value, sketch) }], where
// shift gives how far to slide it for a wanted value. Beside the Revolve axis that is how far it
// is from the axis and, for one of several combined into one, above the bed. Elsewhere, one that
// is combined into another is placed from the middle of the first to its own middle. i: which of
// the combined drawings, or null for the drawing itself.
function placeSpecs(sketch, i) {
  const now = (k) => partProfile(k, i);
  if (sketch.axis) {
    if (!G.outline2d(now(sketch)).length) return [];
    const foot = (p) => (p.kind === 'circle' ? p.cy - (p.ry || p.r) : Math.min(...G.outline2d(p).map((q) => q[1])));
    const list = [{ name: 'From axis', min: 0, title: 'From the axis to the center of a circle or an ellipse, or to the nearest point of any other shape',
      get: (k) => G.fromAxis(now(k)), shift: (value, k) => [value - G.fromAxis(now(k)), 0] }];
    if (i != null) list.push({ name: 'Above bed', min: -2000, get: (k) => foot(now(k)), shift: (value, k) => [0, value - foot(now(k))] });
    return list;
  }
  if (!i) return [];
  const away = (k, c) => G.profileCenter(now(k))[c] - G.profileCenter(k.profile.parts[0].profile)[c];
  const title = 'From the middle of the first shape to the middle of this one';
  return [{ name: 'X', min: -2000, title, get: (k) => away(k, 0), shift: (value, k) => [value - away(k, 0), 0] },
    { name: 'Y', min: -2000, title, get: (k) => away(k, 1), shift: (value, k) => [0, value - away(k, 1)] }];
}

// A profile with what is new in it; what is new and undefined is taken out.
const patched = (f, patch) => Object.fromEntries(Object.entries({ ...f, ...patch }).filter(([, value]) => value !== undefined));

// Changes a drawing's profile, or that of one of the drawings combined into it (i): change(profile)
// gives what is new in it, or null to leave it alone.
function editProfile(id, i, change, fail) {
  return changeSketch(id, (sketch) => {
    if (i == null) {
      const patch = change(sketch.profile);
      return patch && { profile: patched(sketch.profile, patch) };
    }
    const { parts } = sketch.profile;
    const patch = parts && parts[i] && change(parts[i].profile);
    return patch && { profile: { ...sketch.profile, parts: parts.map((one, j) => (j === i ? { ...one, profile: patched(one.profile, patch) } : one)) } };
  }, fail);
}
const slideProfile = (id, i, by) => editProfile(id, i, (p) => G.movedProfile(p, by));

// The typed sizes and place of the selected drawing, beside it on the canvas: its own, or those
// of the shape in focus within a combined drawing.
function sketchDims(sketch, part) {
  const combo = sketch.profile.kind === 'combo';
  if (combo && (part == null || !sketch.profile.parts[part])) return [];
  const i = combo ? part : null;
  const f = partProfile(sketch, i);
  return [
    ...sizeSpecs(f, Boolean(sketch.axis)).map((spec) => ({ name: spec.name, value: spec.get(f), min: 0.1, max: 2000, apply: (value) => editProfile(sketch.id, i, (p) => spec.set(value, p)) })),
    ...placeSpecs(sketch, i).map((spec) => ({ name: spec.name, value: spec.get(sketch), min: spec.min, max: 2000, apply: (value) => slideProfile(sketch.id, i, spec.shift(value, sketch)) }))];
}

// The shape of a combined drawing under the pointer, the one put in last where they overlap,
// unless an object is in front of it: its place among the drawing's parts, or null.
function partAt(sketch, pos) {
  if (sketch.profile.kind !== 'combo') return null;
  const point = view.planePoint(pos.x, pos.y, V(sketch.plane.o), V(sketch.plane.n));
  if (!point) return null;
  const hit = view.pick(pos.x, pos.y);
  if (hit && hit.distance < point.distanceTo(view.camera.position) - 0.1) return null;
  const at = G.toPlane(sketch.plane, point.toArray());
  const { parts } = sketch.profile;
  for (let i = parts.length - 1; i >= 0; i--) {
    const outline = G.outline2d(parts[i].profile);
    if (outline.length >= 3 && G.pointInside(at, outline)) return i;
  }
  return null;
}

// The outline of the shape in focus within a combined drawing, as the ends of lines in the world.
function focusGuide() {
  const s = state.sel;
  const k = s.type === 'sketch' && s.part != null && liveValue() === 0 ? sketchOf(s.id) : null;
  if (!k || k.profile.kind !== 'combo' || !k.profile.parts[s.part]) return [];
  const ring = G.outline2d(k.profile.parts[s.part].profile).map((p) => G.fromPlane(k.plane, ...p));
  return ring.flatMap((p, i) => [...p, ...ring[(i + 1) % ring.length]]);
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
  const c = G.sketchCenter(sketch);
  const face = G.faceAt(meshOf(host), plane, c);
  if (face < 0) return [];
  const border = G.faceBorder(meshOf(host), plane, face);
  const outline = profile.kind === 'circle' && !sketch.wall ? [] : G.rimOf(sketch);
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
  const moved = ([u, v]) => [u + du, v + dv];
  const shown = sketch.shown && sketch.shown.map((part) => ({ outer: part.outer.map(moved), holes: part.holes.map((hole) => hole.map(moved)) }));
  return { ...sketch, profile: G.movedProfile(sketch.profile, [du, dv]), ...(shown ? { shown } : {}) };
}

// What a drawing with a wall, one of text, one combined from others or one beside the Revolve
// axis looks like is worked out by the kernel and kept with it as `shown`.
async function withShown(sketch) {
  const { shown, ...plain } = sketch;
  const texts = G.textsIn(plain.profile);
  if (!plain.wall && !plain.axis && !texts.length && plain.profile.kind !== 'combo') return plain;
  for (const text of texts) if (!(await fontReady(text.font))) throw new Error('NO_FONT');
  const { parts } = await kernel.call('outline', { profile: plain.profile, wall: plain.wall, axis: Boolean(plain.axis) });
  return { ...plain, shown: parts };
}

// Changes the drawing: patch holds what is new, or works it out from the drawing as it is (and
// may return null to leave it alone).
function changeSketch(id, patch, fail = 'The drawing cannot be made that way.') {
  return run(async () => {
    endLive();
    const sketch = sketchOf(id);
    const change = sketch && (typeof patch === 'function' ? patch(sketch) : patch);
    if (!change) return renderInspector();
    failText = fail;
    const merged = { ...sketch, ...change };
    for (const name of Object.keys(merged)) if (merged[name] === undefined) delete merged[name];
    const next = await withShown(merged);
    return setDoc(withSketch(state.doc, id, next));
  });
}

function moveSketch(id, offset) {
  return run(async () => {
    endLive();
    const sketch = sketchOf(id);
    if (!sketch) return;
    // Beside the Revolve axis, how much of the drawing lies across the axis changes as it moves.
    const moved = sketch.axis ? await withShown(shiftedSketch(sketch, offset)) : shiftedSketch(sketch, offset);
    setDoc(withSketch(state.doc, id, moved));
  });
}

function renderDists() {
  dists = distList();
  const root = $('dists');
  if (root.children.length !== dists.length || staleChips(root)) {
    root.replaceChildren(...dists.map((_, i) => {
      const chip = h('button', { type: 'button', class: 'dim', 'aria-label': 'Distance from the edge' }, h('span', { class: 'dim-value' }), ' ', h('span', { class: 'dim-unit' }, U.unitName()));
      chip.addEventListener('click', () => {
        const now = dists[i];
        if (now) openPad({ name: now.name, value: now.value, min: now.min, max: now.max, apply: now.apply });
      });
      return chip;
    }));
  }
  [...root.children].forEach((chip, i) => { chip.querySelector('.dim-value').textContent = U.len(dists[i].value); });
  view.setGuides([...dists.flatMap((d) => [...d.from, ...d.to]), ...cutGuide]);
  view.setFocus(focusGuide());
}

function renderDims() {
  dims = dimList();
  const root = $('dims');
  if (root.children.length !== dims.length || staleChips(root) || [...root.children].some((chip, i) => chip.dataset.name !== dims[i].name)) {
    root.replaceChildren(...dims.map((dim, i) => {
      // The spaces are for the chip's spoken name; its layout does not show them.
      const chip = dim.action ? h('button', { type: 'button', class: `dim ${dim.go ? 'dim-spin' : 'dim-act'}`, 'data-name': dim.name }, h('span', { class: 'dim-name' }, dim.name))
        : h('button', { type: 'button', class: 'dim', 'data-name': dim.name },
          h('span', { class: 'dim-name' }, dim.name), ' ', h('span', { class: 'dim-value' }), ' ', h('span', { class: 'dim-unit' }, U.unitName()));
      chip.addEventListener('click', () => {
        const now = dims[i];
        if (now && now.action) now.action();
        else if (now) openPad({ name: now.name, value: now.value, min: now.min, max: now.max, apply: now.apply });
      });
      return chip;
    }));
  }
  [...root.children].forEach((chip, i) => { if (!dims[i].action) chip.querySelector('.dim-value').textContent = U.len(dims[i].value); });
  renderDists();
  // The pad stays open for one of the values shown, or for a toolbar action on the selected face.
  const facePad = ['Offset', 'Hollow'].includes(numpad.name()) && state.sel.type === 'face';
  renderSizes();
  if (numpad.isOpen() && !facePad && ![...dims, ...dists, ...sizes].some((dim) => dim.name === numpad.name())) numpad.close();
  view.invalidate();
}

// ---------- Sizes and corner knobs on a selected solid ----------

// A single selected solid shows its sizes beside it, each tied by a short line to the edge of its
// box that it measures; tapping one opens the number pad. Each changes the object as its field in
// the Inspector does.
let sizes = []; // [{ name, short, slot, value, min, max, apply }]
let sizeAt = null; // where the chip whose number pad is open was, on the screen

function soleBody() {
  const s = state.sel;
  return s.type === 'bodies' && s.ids.length === 1 ? body(s.ids[0]) : null;
}

function sizeList() {
  const b = state.tool === 'select' ? soleBody() : null;
  if (!b) return [];
  const id = b.id;
  const chips = b.prim && SIZE_CHIPS[b.prim.kind];
  if (chips) {
    const p = b.prim.p;
    // A primitive turned a quarter about Z measures its own width along Y: its chips swap sides.
    const m = new THREE.Matrix4().fromArray(b.prim.m).elements;
    const swapped = Math.abs(m[1]) > Math.abs(m[0]);
    return chips.map(([field, short]) => {
      const named = (PRIM_FIELDS[b.prim.kind].find(([f]) => f === field) || [field, 'Length'])[1];
      let slot = SIZE_SLOT[field];
      if (swapped && (slot === 'x' || slot === 'y')) slot = slot === 'x' ? 'y' : 'x';
      if (field === 'length') {
        const length = b.prim.kind === 'coil' ? p.pitch * p.turns : p.length;
        const apply = b.prim.kind === 'coil' ? (value) => setPrim(id, 'turns', Math.max(COUNTS.turns[0], Math.min(COUNTS.turns[1], value / p.pitch))) : (value) => setPrim(id, 'length', value);
        return { name: named, short, slot, value: length, min: 0.1, max: 2000, apply };
      }
      return { name: named, short, slot, value: p[field] ?? (field === 'top' ? p.dia : 0), min: field === 'top' ? 0 : 0.1, max: 2000, apply: (value) => setPrim(id, field, value) };
    });
  }
  // Any other solid: its own width, depth and height, linked or not as in the Inspector.
  return [['Width', 'W', 'x'], ['Depth', 'D', 'y'], ['Height', 'H', 'z']].map(([name, short, slot], axis) => ({
    name, short, slot, value: ownSizes(b)[axis], min: 0.1, max: 2000,
    apply: (value) => (sizesLinked || b.mesh ? scaleBody(id, (bb) => value / ownSizes(bb)[axis]) : stretchBody(id, axis, value))
  }));
}

const sizePad = () => numpad.isOpen() && sizes.some((size) => size.name === numpad.name());

function renderSizes() {
  sizes = sizeList();
  const root = $('sizes');
  if (root.children.length !== sizes.length || staleChips(root) || [...root.children].some((chip, i) => chip.dataset.name !== sizes[i].name)) {
    root.replaceChildren(...sizes.map((size, i) => {
      const chip = h('button', { type: 'button', class: 'dim', 'data-name': size.name, 'aria-label': size.name },
        h('span', { class: 'dim-name' }, size.short), ' ', h('span', { class: 'dim-value' }), ' ', h('span', { class: 'dim-unit' }, U.unitName()));
      chip.addEventListener('click', () => {
        const now = sizes[i];
        if (!now) return;
        const r = chip.getBoundingClientRect();
        const origin = canvas.getBoundingClientRect();
        sizeAt = { x: r.right - origin.left, y: r.top - origin.top };
        openPad({ name: now.name, value: now.value, min: now.min, max: now.max, apply: now.apply });
      });
      return chip;
    }));
  }
  [...root.children].forEach((chip, i) => { chip.querySelector('.dim-value').textContent = U.len(sizes[i].value); });
}

// Each chip sits out from the middle of its edge: a width or diameter on the bottom edge nearest the
// viewer that runs along X, a depth on the one along Y, a height on the upright edge furthest right,
// and a top diameter over the top's furthest edge. They hide while anything is dragged or worked
// on, and when the object is too small on the screen to tell them apart.
function placeSizes() {
  const root = $('sizes');
  const lines = $('size-lines');
  const b = soleBody();
  const open = sizePad();
  const show = b && sizes.length && state.ready && !state.busy && !label.text && !state.previewM && !state.live && !open;
  if (open && sizeAt) floatAt($('numpad'), sizeAt.x + 8, sizeAt.y - 20);
  if (!show) {
    root.hidden = true;
    lines.replaceChildren();
    return;
  }
  const [x0, y0, z0, x1, y1, z1] = meshOf(b).bbox;
  const at = (x, y, z) => view.toScreen(new THREE.Vector3(x, y, z));
  const cols = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const bottom = cols.map(([x, y]) => at(x, y, z0));
  const top = cols.map(([x, y]) => at(x, y, z1));
  const middle = at((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const span = Math.max(...[...bottom, ...top].map((p) => Math.hypot(p.x - middle.x, p.y - middle.y)));
  root.hidden = span < 30 || middle.behind;
  if (root.hidden) {
    lines.replaceChildren();
    return;
  }
  // The two bottom edges at the bottom corner lowest on the screen: corners 0-1 and 2-3 run along X.
  const low = bottom.reduce((best, p, i) => (p.y > bottom[best].y ? i : best), 0);
  const edgeTo = (j) => [bottom[low], bottom[j]];
  const [prev, next] = [(low + 3) % 4, (low + 1) % 4];
  const alongX = (i, j) => Math.min(i, j) % 2 === 0 && Math.abs(i - j) === 1;
  const xEdge = alongX(low, next) ? edgeTo(next) : edgeTo(prev);
  const yEdge = alongX(low, next) ? edgeTo(prev) : edgeTo(next);
  const right = top.reduce((best, p, i) => (p.x > top[best].x ? i : best), 0);
  const high = top.reduce((best, p, i) => (p.y < top[best].y ? i : best), 0);
  const edges = { x: xEdge, y: yEdge, z: [bottom[right], top[right]], top: [top[high], top[high]] };
  const parts = [];
  sizes.forEach((size, i) => {
    const chip = root.children[i];
    const [a, c] = edges[size.slot];
    const mid = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 };
    let out = [mid.x - middle.x, mid.y - middle.y];
    if (size.slot === 'z') out = [1, 0];
    if (size.slot === 'top') out = [0, -1];
    const length = Math.hypot(...out) || 1;
    const [dx, dy] = [out[0] / length, out[1] / length];
    const reach = 18 + (Math.abs(dx) * chip.offsetWidth + Math.abs(dy) * chip.offsetHeight) / 2;
    const to = { x: mid.x + dx * reach, y: mid.y + dy * reach };
    floatAt(chip, to.x - chip.offsetWidth / 2, to.y - chip.offsetHeight / 2);
    parts.push(`M${mid.x.toFixed(1)} ${mid.y.toFixed(1)}L${(mid.x + dx * 16).toFixed(1)} ${(mid.y + dy * 16).toFixed(1)}`);
  });
  lines.innerHTML = `<path d="${parts.join('')}"/>`;
}

// The handle that scales a single selected solid: one slim double arrow on a top corner of its box.
// It lies along the way the corner is dragged, as the view now shows it: the line on the screen
// from the bottom corner across the box, which stays put, through this one. It sits on the corner
// with the most room on the screen: clear of the move arrows and turning arcs round the middle,
// and of the sizes beside the box. It keeps its corner while that still has room, so it does not
// hop about as the view turns.
const SCALE_ROOM = { arrows: 96, chip: 26, enough: 10 }; // pixels
function cornerKnobs(center) {
  const b = soleBody();
  if (!b) return [];
  const [x0, y0, z0, x1, y1, z1] = meshOf(b).bbox;
  const cols = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const placed = (p) => (state.previewM ? V(p).applyMatrix4(state.previewM) : V(p));
  const origins = cols.map(([x, y]) => placed([x, y, z1]));
  const anchors = cols.map((_, i) => placed([...cols[(i + 2) % 4], z0]));
  const aim = (i) => {
    const [a, c] = [view.toScreen(anchors[i]), view.toScreen(origins[i])];
    const length = Math.hypot(c.x - a.x, c.y - a.y);
    // Seen end on, the line across the box has no direction on the screen: its own is used.
    if (length < 1 || a.behind || c.behind) return origins[i].clone().sub(anchors[i]).normalize();
    const across = new THREE.Vector3().setFromMatrixColumn(view.camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(view.camera.matrixWorld, 1);
    return across.multiplyScalar((c.x - a.x) / length).addScaledVector(up, (a.y - c.y) / length).normalize();
  };
  const choose = (current) => {
    const frame = canvas.getBoundingClientRect();
    const middle = view.toScreen(center);
    const chips = $('sizes').hidden ? [] : [...$('sizes').children].map((chip) => chip.getBoundingClientRect());
    // How far a corner is, on the screen, from the nearest thing it would be in the way of.
    const room = origins.map((origin) => {
      const at = view.toScreen(origin);
      if (at.behind) return -Infinity;
      const [x, y] = [at.x + frame.left, at.y + frame.top];
      const fromChips = chips.map((r) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)) - SCALE_ROOM.chip);
      return Math.min(Math.hypot(at.x - middle.x, at.y - middle.y) - SCALE_ROOM.arrows, ...fromChips);
    });
    if (current >= 0 && room[current] >= SCALE_ROOM.enough) return current;
    return room.indexOf(Math.max(...room));
  };
  return [{ id: 'scale', kind: 'slide', origins, aim, dir: AXES.z, color: HANDLE_COLOR, choose }];
}

// Dragging that handle scales the object evenly about the bottom corner across from it, which
// stays put, in Snap steps of its largest size, or of its module or pitch (snapSize). A primitive
// keeps its own sizes, each grown by the same factor; any other solid is scaled as a whole. The
// gears that mesh with a gear, and a threaded rod and the holes it is in, grow with it, and move
// with it, so they still fit.
function cornerGesture(handle) {
  const b = soleBody();
  if (!b) return idleGesture();
  const ids = b.prim && fitKind(b.prim) && fitsLinked ? fittingSet(b).map((g) => g.id) : [b.id];
  const snaps = b.prim && snapSize(b.prim);
  const [x0, y0, z0, x1, y1, z1] = meshOf(b).bbox;
  const cols = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const i = handle.corner;
  const corner = [...cols[i], z1];
  const anchor = [...cols[(i + 2) % 4], z0];
  const a = view.toScreen(V(anchor));
  const c = view.toScreen(V(corner));
  const span = [c.x - a.x, c.y - a.y];
  const span2 = span[0] ** 2 + span[1] ** 2;
  const sizes3 = [x1 - x0, y1 - y0, z1 - z0];
  const largest = Math.max(...sizes3);
  let k = 1;
  handles.setActive(handle.id);
  cursor('dragging');
  const about = (f) => translation(...anchor).multiply(new THREE.Matrix4().makeScale(f, f, f)).multiply(translation(-anchor[0], -anchor[1], -anchor[2]));
  const stop = () => {
    handles.setActive(null);
    setLabel(null);
    cursor('');
  };
  return {
    type: 'drag',
    move(pos) {
      if (span2 < 1) return;
      let f = Math.max(0.05, ((pos.x - a.x) * span[0] + (pos.y - a.y) * span[1]) / span2);
      if (snaps) {
        const [field, , step] = snaps;
        const size = b.prim.p[field];
        f = Math.max(step, G.snapTo(size * f, step)) / size;
      } else if (state.snap > 0) f = Math.max(state.snap, G.snapTo(largest * f, state.snap)) / largest;
      k = f;
      showPreview(ids, about(k));
      const text = snaps ? `${snaps[1]} ${U.length(b.prim.p[snaps[0]] * k)}${ids.length > 1 ? ` · ${ids.length} ${fitKind(b.prim) === 'gear' ? 'gears' : 'parts'}` : ''}`
        : `${sizes3.map((v) => U.len(v * k, 1)).join(' × ')} ${U.unitName()}`;
      setLabel(text, () => ({ x: pos.x, y: pos.y - 40 }));
      updateHandles();
    },
    end() {
      stop();
      if (Math.abs(k - 1) < 1e-6) return endPreview();
      return scaleFromCorner(ids, k, anchor);
    },
    cancel() {
      stop();
      endPreview();
    }
  };
}

// ids: the object scaled, then any parts that fit it.
function scaleFromCorner(ids, k, anchor) {
  const list = ids.map(body).filter(Boolean);
  const b = list[0];
  if (!b) return endPreview();
  if (!(b.prim && SCALED[b.prim.kind])) return scaleBody(b.id, k, anchor).finally(endPreview);
  return run(async () => {
    endLive();
    failText = 'A solid cannot be made with those sizes.';
    let doc = state.doc;
    for (const one of list) {
      const p = { ...one.prim.p };
      for (const field of SCALED[one.prim.kind]) if (typeof p[field] === 'number') p[field] *= k;
      // Text is made again from its font, which a solid opened from a file has not loaded yet.
      if (one.prim.kind === 'text' && !(await fontReady(p.font))) {
        return void toast(fontKnown(p.font) ? `The font ${p.font} could not be loaded. Check the connection and try again.` : `Add the font ${p.font} to change this text.`);
      }
      // A primitive grows about its own origin (the middle of its base): moved so the anchor stays put.
      const m = new THREE.Matrix4().fromArray(one.prim.m);
      const origin = new THREE.Vector3().setFromMatrixPosition(m);
      const shift = V(anchor).sub(origin).multiplyScalar(1 - k);
      const next = translation(shift.x, shift.y, shift.z).multiply(m);
      const mesh = await op('prim', { kind: one.prim.kind, p, steps: stepsFromMatrix(next) });
      doc = await scaledHosted(withBody(doc, one.id, { key: mesh.key, prim: { ...one.prim, p, m: next.toArray() } }), one.id, k, anchor);
    }
    setDoc(doc);
  }).finally(endPreview);
}

// Parts that fit others: 'gear' for gears, racks and worms, 'rod' and 'hole' for threads.
function fitKind(prim) {
  if (GEAR_KINDS.includes(prim.kind)) return 'gear';
  if (prim.kind === 'coil' && threaded(prim.p)) return 'rod';
  return prim.kind === 'tapped' ? 'hole' : null;
}
// Whether two parts fit: gears of one module, or a threaded rod and a hole of its thread.
function fits(a, b) {
  const same = (x, y) => Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x));
  const [ka, kb] = [fitKind(a), fitKind(b)];
  if (ka === 'gear' && kb === 'gear') return same(a.p.module, b.p.module);
  const [rod, hole] = ka === 'rod' && kb === 'hole' ? [a, b] : ka === 'hole' && kb === 'rod' ? [b, a] : [];
  return Boolean(rod) && same(rod.p.dia, hole.p.thread) && same(rod.p.wire, hole.p.wire) && same(rod.p.pitch, hole.p.pitch);
}
// The parts that fit b, b first, and those that fit them in turn: their boxes overlap, since
// meshed teeth reach into each other's boxes and a rod runs into its hole.
let fitsLinked = true;
function fittingSet(b) {
  const found = [b];
  const overlap = (p, q) => [0, 1, 2].every((i) => Math.min(p[i + 3], q[i + 3]) - Math.max(p[i], q[i]) > 1e-3);
  for (let i = 0; i < found.length; i++) {
    const box = meshOf(found[i]).bbox;
    for (const other of state.doc.bodies) {
      if (found.includes(other) || !other.prim || !fitKind(other.prim) || !O.isFree(other)) continue;
      if (fits(found[i].prim, other.prim) && overlap(box, meshOf(other).bbox)) found.push(other);
    }
  }
  return found;
}

// Puts a floating element's top left corner at (x, y), or as near as keeps it inside the workspace.
function floatAt(el, x, y) {
  const left = Math.max(8, Math.min(view.size.w - el.offsetWidth - 8, x));
  const top = Math.max(8, Math.min(view.size.h - el.offsetHeight - 8, y));
  el.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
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
  floatAt(el, at.x - dx * reach - w / 2, at.y - dy * reach - height / 2);
}

// Puts an element beside a drawing that has knobs on its outline, clear of them: to its right, or
// to its left where there is no room. Says whether there was room on either side.
function besideKnobs(el) {
  const at = handles.items().filter((it) => it.id.startsWith('k-')).map((it) => view.toScreen(it.origin)).filter((p) => !p.behind);
  if (!at.length) return false;
  const xs = at.map((p) => p.x);
  const ys = at.map((p) => p.y);
  const w = el.offsetWidth;
  const right = Math.max(...xs) + 26;
  const left = Math.min(...xs) - 26 - w;
  if (right + w > view.size.w - 8 && left < 8) return false;
  floatAt(el, right + w <= view.size.w - 8 ? right : left, (Math.min(...ys) + Math.max(...ys)) / 2 - el.offsetHeight / 2);
  return true;
}
const besideShape = (item, el) => besideKnobs(el) || besideHandle(item, el);

// Places what floats over the model: before every frame, and as the number pad opens or closes.
function placeValues() {
  placeBusy();
  placeRuler();
  // The button that revolves an outline placed corner by corner sits by its last corner.
  const go = $('btn-revolve');
  const poly = state.poly;
  go.hidden = !(poly && poly.revolve && poly.pts.length >= 2);
  $('btn-back').hidden = !poly;
  if (!go.hidden) {
    const last = view.toScreen(V(G.fromPlane(poly.plane, ...poly.pts[poly.pts.length - 1])));
    floatAt(go, last.x + 22, last.y - go.offsetHeight - 14);
  }
  // The Cut button sits beside the outline of the cut, to the right of it on the screen.
  const cutGo = $('btn-cut-go');
  cutGo.hidden = !state.cut || !cutGuide.length || Boolean(label.text);
  if (!cutGo.hidden) {
    const ring = [];
    for (let i = 0; i < cutGuide.length; i += 3) ring.push(view.toScreen(new THREE.Vector3(cutGuide[i], cutGuide[i + 1], cutGuide[i + 2])));
    const seen = ring.filter((p) => !p.behind);
    if (!seen.length) cutGo.hidden = true;
    else {
      const right = Math.max(...seen.map((p) => p.x));
      const top = Math.min(...seen.map((p) => p.y));
      floatAt(cutGo, right + 16, top);
    }
  }
  const s = state.sel;
  // A curved face has no arrow. Anchor its Hollow pad at the point that was tapped.
  const item = handles.items().find((it) => it.id === 'op')
    || (s.type === 'face' && !s.planar && numpad.isOpen() ? { origin: V(s.point), dir: V(s.n) } : null);
  // A Revolve or Loft button sits beside the drawing.
  const spun = !item && state.tool === 'select' && dims.length ? looseCorner() : null;
  const chips = $('dims');
  placeSizes();
  if (!item && !spun && numpad.isOpen() && !sizePad()) numpad.close();
  chips.hidden = !(item || spun) || !dims.length || Boolean(label.text) || numpad.isOpen();
  if (item && !chips.hidden) besideShape(item, chips);
  if (item && numpad.isOpen()) besideShape(item, $('numpad'));
  if (spun) {
    const corner = spun;
    if (!chips.hidden) floatAt(chips, corner.x + 22, corner.y - 58);
    if (numpad.isOpen()) floatAt($('numpad'), corner.x + 22, corner.y - 58);
  }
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
    floatAt(chip, x, y);
  });
}
view.onBeforeRender(placeValues);

// Where the chips go for drawings that have no arrow, on the screen; null with none selected.
function looseCorner() {
  const list = loftPair() ? state.sel.ids.map(sketchOf) : [axisSketch()].filter(Boolean);
  const corners = list.map((k) => {
    const box = G.box2d(G.rimOf(k));
    return view.toScreen(V(G.fromPlane(k.plane, box[2], box[3])));
  }).filter((corner) => !corner.behind);
  return corners.sort((p, q) => q.x - p.x)[0] || null;
}

// The working label sits over what is being worked on, or in the middle of the view.
function placeBusy() {
  const el = $('busy-label');
  el.hidden = !state.busy;
  if (el.hidden) return;
  let at = busyAt && V(busyAt);
  const ids = at ? [] : state.sel.type === 'bodies' ? state.sel.ids : state.sel.bodyId != null ? [state.sel.bodyId] : [];
  const box = boxOf(ids);
  if (box) {
    at = V(boxMiddle(box));
    // Objects being moved are drawn where they were dropped.
    if (state.previewM) at.applyMatrix4(state.previewM);
  }
  const p = at ? view.toScreen(at) : { x: view.size.w / 2, y: view.size.h / 2 };
  floatAt(el, p.x - el.offsetWidth / 2, p.y - el.offsetHeight / 2);
}

// ---------- Live operations: pull a face, round edges, pull a drawing ----------

// Shapes the kernel has been slow to pull, round or pull a drawing onto: the next such operation
// on them previews at once.
const slowShapes = new Set();

function beginLive() {
  if (state.live?.finishing) return null;
  if (state.live) return state.live;
  if (pending) return null;
  const s = state.sel;
  let live;
  if (s.type === 'face' && s.planar) {
    // The two caps are the only flat faces of a solid-middle, point-out coil, or of a worm.
    const prim = body(s.bodyId).prim;
    const mesh = payloads.get(s.key);
    const cap = prim ? (prim.kind === 'coil' && threaded(prim.p)) || prim.kind === 'worm' : G.isRodEnd(mesh, s.face);
    live = { kind: s.dome ? 'dome' : 'pull', bodyId: s.bodyId, sel: s, cap, freeform: mesh.hasSplineSurface };
  } else if (s.type === 'edges') live = { kind: 'fillet', bodyId: s.bodyId };
  else if (s.type === 'sketch') {
    const sketch = sketchOf(s.id);
    if (!sketch || sketch.axis) return null;
    const hosted = sketch.host != null && body(sketch.host);
    live = { kind: 'extrude', sketch, isNew: !hosted, bodyId: hosted ? sketch.host : newId() };
  } else return null;
  live = { ...live, base: state.doc, at: null };
  // A solid with spline surfaces is slow to cut, so its pulls preview from the first step, as do
  // operations on a solid a slow step made.
  const host = live.kind === 'extrude' ? (live.isNew ? null : body(live.bodyId)) : body(live.bodyId);
  const hostMesh = host && meshOf(host);
  const slow = Boolean(hostMesh && (hostMesh.hasSplineSurface || slowShapes.has(host.key)));
  live.steps = createLiveSteps(liveHooks(live), { slow });
  state.live = live;
  return live;
}

function liveCall(live, value) {
  const s = live.sel || state.sel;
  if (live.kind === 'pull') return ['pushPull', { key: s.key, face: s.face, n: s.n, dist: value }];
  if (live.kind === 'dome') return ['dome', { key: s.key, face: s.face, n: s.n, height: value, top: s.top || null }];
  if (live.kind === 'fillet') return ['fillet', { key: s.key, edges: s.edges, radius: value, chamfer: s.chamfer }];
  const host = live.isNew ? null : bodyIn(live.base, live.bodyId).key;
  return ['extrude', { profile: live.sketch.profile, plane: live.sketch.plane, dist: value, host, wall: live.sketch.wall, taper: live.sketch.taper || 0, twist: live.sketch.twist || 0 }];
}

function liveDoc(live, mesh) {
  const base = live.base;
  if (!mesh) {
    // A drawing's taper or twist changed while it was pulled is kept when it goes back down to nothing.
    const sketch = live.kind === 'extrude' && !base.sketches.includes(live.sketch) ? live.sketch : null;
    return sketch ? { ...base, sketches: base.sketches.map((k) => (k.id === sketch.id ? sketch : k)) } : base;
  }
  if (live.kind !== 'extrude') {
    const doc = withBody(base, live.bodyId, { key: mesh.key, prim: null });
    // The drawings on a pulled face go with it.
    const riders = live.kind === 'pull' && live.steps.value ? ridersOf(live) : [];
    return riders.length ? withHosted(doc, live.bodyId, (k) => (riders.includes(k.id) ? slid(k, live.sel.n, live.steps.value) : k)) : doc;
  }
  const sketches = base.sketches.filter((k) => k.id !== live.sketch.id);
  if (!live.isNew) return { ...withBody(base, live.bodyId, { key: mesh.key, prim: null }), sketches };
  if (!live.name) Object.assign(live, { name: nextName('Solid'), color: nextColor() });
  return { ...base, sketches, bodies: [...base.bodies, { id: live.bodyId, name: live.name, color: live.color, key: mesh.key, prim: null }] };
}

// The drawings that lie on the face a live pull moves, by id: found once for each face pulled.
function ridersOf(live) {
  if (live.ridersOn !== live.sel) {
    const { key, face, n } = live.sel;
    const mesh = payloads.get(key);
    const rides = (k) => k.host === live.bodyId && G.vec.dot(k.plane.n, n) > 0.999 && sketchSpots(k).some((spot) => G.onFlatFace(mesh, face, spot, n));
    Object.assign(live, { ridersOn: live.sel, riders: live.base.sketches.filter(rides).map((k) => k.id) });
  }
  return live.riders;
}

function liveLabel(live, value) {
  return `${live.kind === 'fillet' && !state.sel.chamfer ? 'R ' : ''}${U.length(value)}`;
}

// A rounding's preview is its outline on the solid as it was before the drag.
function showLivePreview(live, first = false) {
  const { target, thin } = noteStop(live, pullStop(live, live.steps.preview));
  if (first) refresh();
  else {
    updateHandles();
    renderInspector();
  }
  if (live.kind === 'pull') view.previewPull(live.bodyId, live.sel.face, live.sel.n, target, live.cap && target > 0);
  // A dome's preview is its outline over the face: copies of the face's outline, shrunk and raised.
  else if (live.kind === 'dome') view.previewRound(live.bodyId, target !== 0 ? G.domeOutline(payloads.get(live.sel.key), live.sel.face, live.sel.n, target, live.sel.top) : null);
  else if (live.kind === 'fillet') {
    const s = state.sel;
    live.frames ??= G.roundFrames(payloads.get(s.key), s.edges);
    view.previewRound(live.bodyId, target > 0 ? G.roundOutline(live.frames, target, s.chamfer) : null);
  } else if (live.kind === 'extrude') {
    // A new solid takes its name and color now, so the preview shows the color it will have (liveDoc).
    if (live.isNew && !live.name) Object.assign(live, { name: nextName('Solid'), color: nextColor() });
    const color = live.isNew ? live.color : bodyIn(live.base, live.bodyId).color;
    view.previewExtrude(live.sketch, target, color, live.isNew || target > 0);
  }
  if (label.text) setLabel(pullText(live, target), null, thin);
}

function clearLivePreview() {
  view.previewPull();
  view.previewRound();
  view.previewExtrude();
}

const previewable = (live, value) => previewsDrag({ kind: live.kind, slow: live.steps.slow, cap: live.cap, taper: live.sketch?.taper, twist: live.sketch?.twist }, value);

// A drag and a release can both need the same measurement. The mesh stays on the UI thread
// for picking while the worker measures its copy, and only this face's gesture uses the answer.
function measurePullWall(live) {
  if (!live.wallReady) {
    const { key, face, n } = live.sel;
    const { positions, indices, faceGroups } = payloads.get(key);
    const straightCap = live.cap && live.freeform;
    live.wallReady = kernel.call('wallBehind', { key, mesh: { positions, indices, faceGroups }, face, n, straightCap }).then(({ wall, deepest, straight }) => {
      live.wall = wall;
      live.straight = straight;
      // A cut just past the wall would leave material behind part of the face: no way through.
      live.uneven = deepest - wall > THROUGH_PAST;
      if (state.live === live && live.steps.preview < 0) showLivePreview(live);
    });
  }
  return live.wallReady;
}

// Keep an expensive boolean off the pointer path. A cut or a pull into another feature
// shows the swept outline, since part of that volume may already be outside or inside the body.
// A threaded rod's end, a solid with spline surfaces, and a solid whose last pull step was slow
// preview; anything else is built at each step (live.js keeps only the newest request).
function liveSet(live, value, dragging = false) {
  const steps = live.steps;
  if (dragging && previewable(live, value)) {
    const first = steps.preview == null;
    steps.drag(value);
    showLivePreview(live, first);
    // A measurement failure is reported on release, before any cut can run.
    if (live.kind === 'pull' && value < 0 && !live.wallReady) measurePullWall(live).catch(() => {});
    return;
  }
  // Held against a stop, a drag asks again and again for the same push.
  if (live.kind === 'pull' && !steps.busy && steps.preview == null) {
    const stop = noteStop(live, pullStop(live, value));
    if (stop.target === steps.value) return;
  }
  steps.request(value);
}

// Shorten a straight extension all the way to its base. Beyond it, leave twice the nozzle
// width at the far side. Round toward the face to stay clear of the wall.
function pullFloor(live) {
  if (live.kind !== 'pull' || !Number.isFinite(live.wall)) return -Infinity;
  const safe = Math.max(0, live.wall - thinnest(), live.straight + 1e-4);
  return -Math.floor(safe * 1000 + 1e-6) / 1000;
}

// A push as deep as the wall behind, or deeper, goes through it: it opens a hole the face's shape,
// cut a little past the far side and no further. Deeper than the floor but short of that, it
// stops at the floor. Where going through fails (nothing would be left), only the floor is offered.
// Where the far side is not level with the face (live.uneven), no cut opens a hole: a push that
// far stops at the floor and says so (blocked), and the kernel is never asked.
const THROUGH_PAST = 0.1; // millimeters
function pullStop(live, value) {
  const floor = pullFloor(live);
  if (value >= floor) return { target: value, thin: false, through: false, blocked: false };
  const deep = value <= -live.wall + 1e-6;
  if (deep && live.uneven) return { target: floor, thin: true, through: false, blocked: true };
  if (deep && !live.noThrough) return { target: -(live.wall + THROUGH_PAST), thin: false, through: true, blocked: false };
  return { target: floor, thin: true, through: false, blocked: false };
}

// Keeps what a stop says on the live operation, for its label.
function noteStop(live, stop) {
  live.thin = stop.thin;
  live.through = stop.through;
  live.blocked = stop.blocked;
  return stop;
}

const TOO_THIN = 'Too thin to print';
const THROUGH = 'Through';
const NO_THROUGH = 'Cannot go through here';
const stopText = (stop, live, value) => (stop.blocked ? NO_THROUGH : stop.thin ? TOO_THIN : stop.through ? THROUGH : liveLabel(live, value));
const pullText = (live, value) => stopText(live, live, value);

// What live.js asks of the app while a live operation's steps run.
function liveHooks(live) {
  const showLabel = (value) => {
    if (label.text) setLabel(pullText(live, value), null, live.thin);
  };
  return {
    async resolve(asked) {
      if (live.kind !== 'pull') return asked;
      if (asked < 0 && live.wall == null) await measurePullWall(live);
      return noteStop(live, pullStop(live, asked)).target;
    },
    compute: (value) => kernel.call(...liveCall(live, value)),
    apply(value, mesh) {
      if (mesh) {
        payloads.set(mesh.key, mesh);
        if (live.steps.slow) slowShapes.add(mesh.key);
      }
      clearLivePreview();
      state.doc = liveDoc(live, mesh);
      tellReshaped(live.base, state.doc);
      refresh();
      collect();
      showLabel(value);
    },
    same(value, had) {
      if (had) {
        clearLivePreview();
        refresh();
      }
      showLabel(value);
    },
    discard(mesh) {
      if (mesh) kernel.call('free', { keys: [mesh.key] }).catch(() => {});
    },
    fail(error, value, had) {
      if (had) {
        clearLivePreview();
        refresh();
      }
      // Where going through fails, the push stops at the thinnest wall instead.
      if (live.kind === 'pull' && live.through) {
        Object.assign(live, { noThrough: true, through: false, thin: true, blocked: false });
        if (label.text) setLabel(TOO_THIN, null, true);
        else toast(`${TOO_THIN}: it stops with ${U.length(thinnest())} left.`);
        return value;
      }
      const why = live.kind === 'fillet' ? (error.message === 'NO_ROUND' ? 'This edge runs into a point and cannot be rounded' : 'Too large for this edge') : { EMPTY: 'Nothing would be left', NO_TAPER: 'Too steep for this height', NO_WALL: 'The wall is too thick', NO_DOME: 'This outline cannot be domed', NO_DOME_TOP: 'The whole outline must be seen from the top' }[error.message] || 'Not possible here';
      if (label.text && !live.finishing) setLabel(why, null, true);
      else toast(`${why}.`);
      renderInspector();
      return undefined;
    },
    // A slow step says so, as a command does (run), and the label stays up while the drag keeps it busy.
    busy() {
      busyAt = null;
      return slowNotice();
    }
  };
}

// Writes the live result into the history: one undo step, however often it is adjusted.
function settle(live) {
  if (live.steps.value === 0 && state.doc === live.base) {
    if (live.at !== null) {
      state.history.splice(live.at, 1);
      state.at = live.at - 1;
      live.at = null;
    }
  } else if (live.at === null) {
    pushHistory(state.doc);
    live.at = state.at;
  } else {
    state.history[live.at] = state.doc;
  }
  scheduleSave();
}

// A typed value: set and written into the history.
function setLive(value) {
  // A typed value waits for the commands before it.
  if (pending && (!state.live || state.live.finishing)) {
    const sel = state.sel;
    return chain.then(() => { if (state.sel === sel) setLive(value); });
  }
  const live = beginLive();
  if (!live) return;
  liveSet(live, value);
  liveCommit().then(() => {
    // A value held at a stop changes nothing, so the field is shown the value kept.
    renderInspector();
    if (live.blocked) toast(`${NO_THROUGH}: the solid behind this face is not the same depth all over.`);
    else if (live.thin && !live.noThrough) toast(`${TOO_THIN}: it stops with ${U.length(thinnest())} left.`);
  });
}

async function liveCommit() {
  const live = state.live;
  if (!live) return;
  if (live.finishing) return live.finishing;
  live.steps.release();
  const finish = async () => {
    await live.steps.idle();
    if (state.live !== live && !live.finishing) return;
    settle(live);
    updateChrome();
  };
  // Once released, an operation must finish before Undo, another edit, or export reads the body.
  if (live.steps.busy) {
    live.finishing = run(finish).finally(() => { live.finishing = null; });
    return live.finishing;
  }
  return finish();
}

function endLive() {
  const live = state.live;
  if (!live) return;
  if (!live.finishing) {
    live.steps.close();
    clearLivePreview();
    settle(live);
  }
  state.live = null;
  if (live.steps.value !== 0) state.sel = { type: 'bodies', ids: [live.bodyId] };
  collect();
}

// ---------- Commands ----------

const LANDING_GAP = 5; // millimeters kept between a new solid and what is already on the bed

// Half the width and depth of a primitive's footprint.
function primHalf(kind, p) {
  if (kind === 'box') return [p.w / 2, p.d / 2];
  if (kind === 'rack') return [(Math.round(p.teeth) * Math.PI * p.module) / 2, p.w / 2];
  if (kind === 'gear') return Array(2).fill((p.module * (Math.round(p.teeth) + 2)) / 2);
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

function addSolid(part) {
  const [kind, sizes] = PRESETS[part] || [part, PRIM_DEFAULTS[part]];
  return run(async () => {
    endLive();
    setTool('select', false);
    const p = { ...sizes };
    const [x, y] = landingSpot(...primHalf(kind, p));
    busyAt = [x, y, 10];
    const m = translation(x, y, 0);
    const mesh = await op('prim', { kind, p, steps: stepsFromMatrix(m) });
    const made = { id: newId(), name: nextName(solidName(part)), color: nextColor(), key: mesh.key, prim: { kind, p, m: m.toArray() } };
    state.sel = { type: 'bodies', ids: [made.id] };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, made] });
  });
}

// Text is made first, since its footprint depends on the words, then moved to a clear spot.
// words: what the Text box asked for; new text starts with the last words typed there.
let lastWords = TEXT_DEFAULT.text;
function addText(words = lastWords) {
  lastWords = words;
  if (state.sel.type === 'face' && state.sel.planar) return addFaceText(state.sel, words);
  return run(async () => {
    endLive();
    setTool('select', false);
    const p = { ...TEXT_DEFAULT, text: words, font: lastFont };
    if (!(await fontReady(p.font))) p.font = '';
    let mesh;
    try {
      mesh = await textOp(p, (q) => op('prim', { kind: 'text', p: q, steps: [] }));
    } catch (error) {
      if (error.message === 'BAD_TEXT') return toast('Some letters in this font overlap themselves, so they cannot be made into a solid. Try another font.');
      if (error.message === 'NO_GLYPH') return toast(MESSAGES.NO_GLYPH);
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

// more: what else the drawing has, such as `axis` for one beside the Revolve axis.
function addSketch(plane, profile, host, more = {}) {
  return run(async () => {
    endLive();
    failText = 'That drawing could not be made.';
    const sketch = await withShown({ id: newId(), plane, profile, host, ...more });
    state.sel = { type: 'sketch', id: sketch.id };
    // The drawing is in the document before the tool is put down, so that the Revolve board it
    // may be on stays up.
    setDoc({ ...state.doc, sketches: [...state.doc.sketches, sketch] });
    setTool('select', false);
    showSelection();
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
      doc = withHosted(doc, id, (k) => ({ ...k, plane: movedPlane(k.plane, matrix) }));
    }
    if (doc !== state.doc) setDoc(doc);
  }).finally(() => {
    endPreview();
    if (hoverPos) hover(hoverPos);
  });
}

// Objects shown where a drag has them go, and the measurements on them with them.
function showPreview(ids, matrix) {
  state.previewM = matrix;
  state.previewIds = ids;
  view.previewTransform(ids, matrix);
  showRuler();
}

// Objects shown where a drag has them go back to where they are.
function endPreview() {
  state.previewM = null;
  state.previewIds = [];
  view.previewTransform([], null);
  showRuler();
  updateHandles();
}

function movedPlane(plane, matrix) {
  const turned = (dir) => V(dir).transformDirection(matrix).toArray().map((value) => Math.round(value * 1e9) / 1e9);
  return { o: V(plane.o).applyMatrix4(matrix).toArray(), x: turned(plane.x), n: turned(plane.n) };
}

const transformBodies = (ids, matrix) => transformEach(ids, () => matrix);

function dropToBed() {
  return transformEach(selectedIds(), (b) => translation(0, 0, -meshOf(b).bbox[2]));
}

// Why a gear or a threaded hole cannot be made with these sizes, or nothing (as in kernel-core.js: the teeth reach
// 1.25 modules in below the pitch line).
const GEAR_ISSUES = {
  tapped: (p) => (p.wire >= p.pitch ? 'The thread must be narrower than the pitch, or the turns would touch.'
    : p.dia / 2 - p.thread / 2 - p.clear * Math.SQRT2 < 1 ? 'The wall round the thread is too thin: make the block wider, or the thread smaller.' : ''),
  gear: (p) => (p.bore / 2 >= (p.module * Math.round(p.teeth)) / 2 - 1.25 * p.module - 0.5 ? 'The bore reaches the teeth: make it smaller, or the gear bigger.' : ''),
  rack: (p) => (p.h - 2.25 * p.module < 0.5 ? `The teeth are ${U.length(2.25 * p.module)} deep: make the rack taller, or the module smaller.` : ''),
  worm: (p) => (p.bore / 2 >= p.dia / 2 - 2.25 * p.module - 0.5 ? (p.bore > 0 ? 'The bore reaches the thread: make it smaller, or the worm wider.' : 'The thread is too deep for this diameter: make the worm wider, or the module smaller.') : '')
};

// The sizes that decide whether parts fit (fitKind): typing one, with the link on, scales the
// whole set of parts that fit, as a corner knob does, about the middle of the typed part's base.
const FIT_SIZES = { gear: ['module'], rod: ['dia', 'wire', 'pitch'], hole: ['thread', 'wire', 'pitch'] };

function setPrim(id, name, value, edge = null) {
  const own = !edge && body(id);
  const fitting = own && own.prim && fitKind(own.prim);
  const old = fitting && own.prim.p[name];
  if (fitting && fitsLinked && FIT_SIZES[fitting].includes(name) && old > 0 && value > 0 && value !== old) {
    const set = fittingSet(own);
    if (set.length > 1) {
      const [x0, y0, z0, x1, y1] = meshOf(own).bbox;
      return scaleFromCorner(set.map((one) => one.id), value / old, [(x0 + x1) / 2, (y0 + y1) / 2, z0]);
    }
  }
  return run(async () => {
    endLive();
    const b = edge ? bodyForFeature(edge) : body(id);
    if (!b || !b.prim) return;
    const p = { ...b.prim.p, [name]: value };
    failText = 'A solid cannot be made with those sizes.';
    if (b.prim.kind === 'torus' && p.tube >= p.dia) {
      toast('The tube must be thinner than the ring.');
      return renderInspector();
    }
    if (b.prim.kind === 'coil' && (p.wire >= p.pitch || coilDepth(p) * 2 >= p.dia)) {
      toast(p.wire >= p.pitch ? 'The wire must be thinner than the pitch, or the turns would touch.' : 'The wire reaches past the middle: make it thinner or the coil wider.');
      return renderInspector();
    }
    const gearIssue = GEAR_ISSUES[b.prim.kind] && GEAR_ISSUES[b.prim.kind](p);
    if (gearIssue) {
      toast(gearIssue);
      return renderInspector();
    }
    if (b.prim.kind === 'text' && fontKnown(p.font) && !(await fontReady(p.font))) {
      toast(`The font ${p.font} could not be loaded. Check the connection and try again.`);
      return renderInspector();
    }
    let mesh;
    try {
      const make = (q) => op('prim', { kind: b.prim.kind, p: q, steps: stepsFromMatrix(new THREE.Matrix4().fromArray(b.prim.m)) });
      mesh = await (b.prim.kind === 'text' ? textOp(p, make) : make(p));
    } catch (error) {
      if (b.prim.kind === 'loft' || b.prim.kind === 'sweep') {
        toast((error.message !== 'FAILED' && MESSAGES[error.message]) || `This ${b.prim.kind} cannot be made that size.`);
        return renderInspector();
      }
      if (b.prim.kind !== 'revolve' && b.prim.kind !== 'text') throw error;
      const missing = b.prim.kind === 'text' && !fontKnown(p.font);
      toast(missing ? `Add the font ${p.font} to change this text.`
        : error.message === 'NO_GLYPH' ? MESSAGES.NO_GLYPH
        : b.prim.kind === 'text' ? 'Some letters in this font overlap themselves, so they cannot be made into a solid. Try another font.'
          : 'That angle cannot be made from this outline.');
      return renderInspector();
    }
    // A sweep is made about its path, so one resting on the bed is set down on it again when its
    // section grows or shrinks.
    let { m } = b.prim;
    if (b.prim.kind === 'sweep' && Math.abs(meshOf(b).bbox[2]) < 1e-6 && Math.abs(mesh.bbox[2]) > 1e-6) {
      const down = translation(0, 0, -mesh.bbox[2]);
      mesh = await placed(mesh.key, down);
      m = down.multiply(new THREE.Matrix4().fromArray(m)).toArray();
    }
    setDoc(reseated(withBody(state.doc, id, { key: mesh.key, prim: { ...b.prim, p, m } }), id, meshOf(b), mesh));
  });
}

// The dimension of a primitive that one of its edges measures: its name, and its value for a
// wanted edge size.
function primSize(prim, size) {
  const { kind, p } = prim;
  const same = (value) => value;
  if (size.kind === 'circle') {
    // A round edge is the base's or the top's, whichever it matches; an unset top follows the base.
    if (kind !== 'cylinder' && kind !== 'cone') return null;
    const top = p.top ?? p.dia;
    return [top > 0 && Math.abs(size.value - top / 2) < Math.abs(size.value - p.dia / 2) ? 'top' : 'dia', (radius) => radius * 2];
  }
  const along = V(size.dir).transformDirection(new THREE.Matrix4().fromArray(prim.m).invert());
  const upright = Math.abs(along.z) > 0.999;
  if (kind === 'box') return upright ? ['h', same] : Math.abs(along.x) > 0.999 ? ['w', same] : Math.abs(along.y) > 0.999 ? ['d', same] : null;
  if (kind === 'prism') {
    // Upright edges are a prism's; a level one is round the base or the top, whichever it matches.
    if (upright) return ['h', same];
    if (Math.abs(along.z) > 1e-6) return null;
    const corners = (side) => side / Math.sin(Math.PI / p.sides);
    const top = p.top ?? p.dia;
    return [top > 0 && Math.abs(corners(size.value) - top) < Math.abs(corners(size.value) - p.dia) ? 'top' : 'dia', corners];
  }
  return null;
}

// The exact length of the selected straight edge, or the radius of the selected round one. A
// solid that still has its own dimensions keeps them; on any other, the flat face that ends the
// edge moves, or the round post or hole is remade. Unlinked, a straight edge changes on its own:
// it stays centered over the edge across the face nearer the viewer, which becomes a trapezoid.
let edgeLinked = true;
function setEdgeSize(value) {
  const s = state.sel;
  const size = liveValue() === 0 ? edgeSize() : null;
  const b = size && body(s.bodyId);
  if (!b || Math.abs(value - size.value) < 1e-6) return undefined;
  const alone = !edgeLinked && size.kind !== 'circle';
  const own = !alone && b.prim && primSize(b.prim, size);
  if (own) return setPrim(b.id, own[0], own[1](value), s);
  const taper = alone ? view.camera.position.clone().sub(V(s.frame.mid)).normalize().toArray() : null;
  return run(async () => {
    endLive();
    const current = bodyForFeature(s);
    if (!current) return;
    failText = alone ? MESSAGES.NO_EDGE_TAPER : MESSAGES.NO_RESIZE;
    const mesh = await op('resizeEdge', { key: current.key, edge: s.edges[0], value, ...(taper ? { taper } : {}) });
    setDoc(reseated(withBody(state.doc, current.id, { key: mesh.key, prim: null }), current.id, meshOf(current), mesh));
  });
}

// Revolve: a drawing beside the axis is turned about it into a solid standing where the axis is.
// The solid keeps the drawing, so its angle can be changed until it is reshaped. id: the drawing,
// or by default the selected one when its turn comes.
function revolveSketch(id = null) {
  return run(async () => {
    endLive();
    const sketch = id == null ? axisSketch() : sketchOf(id);
    if (!sketch || !sketch.axis) return undefined;
    const [x, y] = sketch.plane.o;
    const rim = G.box2d(G.rimOf(sketch));
    busyAt = [x, y, (rim[1] + rim[3]) / 2];
    const p = { profile: sketch.profile, ...(sketch.wall ? { wall: sketch.wall } : {}), angle: 360 };
    let m = translation(x, y, 0);
    let mesh;
    try {
      mesh = await op('prim', { kind: 'revolve', p, steps: stepsFromMatrix(m) });
    } catch {
      return toast('That drawing cannot be revolved into a solid.');
    }
    // The axis stands in front of everything, but a wide solid can still reach what is behind it.
    // The kernel has already lowered a drawing made above the bed onto it, where it can be printed.
    const box = mesh.bbox;
    const from = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2];
    const to = landingSpot((box[3] - box[0]) / 2, (box[4] - box[1]) / 2, from);
    if (to !== from) {
      const shift = translation(to[0] - from[0], to[1] - from[1], 0);
      mesh = await placed(mesh.key, shift);
      m = shift.multiply(m);
    }
    const made = { id: newId(), name: nextName('Revolve'), color: nextColor(), key: mesh.key, prim: { kind: 'revolve', p, m: m.toArray() } };
    const board = state.revolve;
    state.sel = { type: 'bodies', ids: [made.id] };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, made], sketches: state.doc.sketches.filter((k) => k.id !== sketch.id) });
    // Back to the angle the model was seen from, with the new solid in view.
    if (board) view.fit(modelBox(), true, { yaw: board.back.yaw, pitch: board.back.pitch });
    return undefined;
  });
}

// A solid made in a drawing's own plane (its x across the plane, its y up it, its z out of it)
// is put where the drawing is by this matrix.
const planeMatrix = (plane) => new THREE.Matrix4().makeBasis(V(plane.x), V(G.vec.cross(plane.n, plane.x)), V(plane.n)).setPosition(V(plane.o));

// A new solid that reaches below the bed, raised to rest on it: its mesh, and its matrix m.
async function lifted(mesh, m) {
  const low = mesh.bbox[2];
  if (low > -1e-6) return { mesh, m };
  const up = translation(0, 0, -low);
  return { mesh: await placed(mesh.key, up), m: up.multiply(m) };
}

// Makes a solid from drawings and puts it in their place: a primitive of that kind, which keeps
// what it was made from (p), so its size can still be changed. used: the drawings it takes.
async function madeFrom(kind, p, sketch, used) {
  const rim = G.box2d(G.rimOf(sketch));
  busyAt = G.fromPlane(sketch.plane, (rim[0] + rim[2]) / 2, (rim[1] + rim[3]) / 2);
  const made = await op('prim', { kind, p, steps: stepsFromMatrix(planeMatrix(sketch.plane)) });
  // On an object's face it stays where it was drawn; anywhere else it is kept above the bed.
  const { mesh, m } = sketch.host != null ? { mesh: made, m: planeMatrix(sketch.plane) } : await lifted(made, planeMatrix(sketch.plane));
  const solid = { id: newId(), name: nextName(MADE_NAMES[kind]), color: nextColor(), key: mesh.key, prim: { kind, p, m: m.toArray() } };
  state.multi = false;
  state.sel = { type: 'bodies', ids: [solid.id] };
  setDoc({ ...state.doc, bodies: [...state.doc.bodies, solid], sketches: state.doc.sketches.filter((k) => !used.includes(k.id)) });
}
const drawnPart = (k, profile = k.profile) => ({ profile, ...(k.wall ? { wall: k.wall } : {}) });

// Loft: the two selected drawings, on one flat surface, become a solid that goes from the first,
// where it is, to the second, lifted straight up from the surface by the loft's height.
let loftHeight = 20;
function loftSketches() {
  return run(async () => {
    endLive();
    const pair = loftPair();
    if (!pair) return undefined;
    const { a, b } = pair;
    const shift = (a.host == null ? b.host == null : a.host === b.host) ? G.planeShift(a.plane, b.plane) : null;
    if (!shift) return toast('Loft joins two drawings on the same flat surface: the second becomes the top.');
    failText = 'A loft could not be made between these drawings.';
    const top = shift[0] || shift[1] ? G.movedProfile(b.profile, shift) : b.profile;
    await madeFrom('loft', { a: drawnPart(a), b: drawnPart(b, top), h: loftHeight }, a, [a.id, b.id]);
    return undefined;
  });
}

// The Inspector's Sweep cards and fields (js/sweep-path.js), given what they need of the app.
const sweepTool = createSweep({
  h, card, segmented, numField, readings, icon, sketchOf, setPrim,
  drawName: (profile) => drawName(profile),
  sweep: (pathId, sectionId, choice) => sweepSketches(pathId, sectionId, choice),
  selectSketches: (ids) => select(sketchSel(ids)),
  syncFields: () => { for (const sync of syncs) sync(); }
});

// Sweep: a round or square section, or the second of two drawings, carried along the outline of
// the first, which the solid takes the place of (see js/sweep-path.js).
function sweepSketches(pathId, sectionId, choice) {
  return run(async () => {
    endLive();
    const [path, section] = [sketchOf(pathId), sectionId != null ? sketchOf(sectionId) : null];
    if (!path || path.axis || (sectionId != null && (!section || section.axis))) return;
    failText = 'A sweep could not be made along this drawing.';
    await madeFrom('sweep', sweepOf(path, section, choice), path, section ? [pathId, sectionId] : [pathId]);
  });
}

// A reshaped solid's own directions (G.frameOf; null when it is not turned), worked out once
// for each shape.
const frames = new WeakMap();
function frameOfBody(b) {
  const mesh = meshOf(b);
  if (!frames.has(mesh)) frames.set(mesh, G.frameOf(mesh));
  return frames.get(mesh);
}
const ownSizes = (b) => G.sizesIn(meshOf(b), frameOfBody(b));
// How far an object reaches along one of its own directions.
function ownTop(b, frame, axis) {
  const { positions } = G.inFrame(meshOf(b), frame);
  let top = -Infinity;
  for (let i = axis; i < positions.length; i += 3) top = Math.max(top, positions[i]);
  return top;
}

// The document with the drawings on an object's faces changed as the object was: change(k) gives
// the drawing's new plane and profile.
const withHosted = (doc, id, change) => ({ ...doc, sketches: doc.sketches.map((k) => (k.host === id ? change(k) : k)) });

// A drawing moved a distance along a direction, and the points that say where it is: where its
// plane starts and its middle.
const slid = (sketch, n, d) => ({ ...sketch, plane: { ...sketch.plane, o: sketch.plane.o.map((value, i) => value + n[i] * d) } });
const sketchSpots = (sketch) => [sketch.plane.o, G.fromPlane(sketch.plane, ...G.sketchCenter(sketch))];

// After one of an object's sizes changed, the drawings on its outermost flat faces go out or in
// with them: was and now are its display meshes before and after.
function reseated(doc, id, was, now) {
  return withHosted(doc, id, (sketch) => {
    const { n, o } = sketch.plane;
    const reach = G.reachAlong(was, n);
    return Math.abs(G.vec.dot(o, n) - reach) < 0.01 ? slid(sketch, n, G.reachAlong(now, n) - reach) : sketch;
  });
}

// The drawings on an object's faces scaled with it, by k about a point. One that cannot be drawn
// again at the new size (its font is not here) keeps its size and only moves.
async function scaledHosted(doc, id, k, center) {
  const scaled = new Map();
  for (const sketch of doc.sketches) {
    if (sketch.host !== id) continue;
    const plane = { ...sketch.plane, o: sketch.plane.o.map((value, i) => center[i] + (value - center[i]) * k) };
    try {
      scaled.set(sketch.id, await withShown({ ...sketch, plane, profile: G.scaledProfile(sketch.profile, k, [0, 0]) }));
    } catch {
      scaled.set(sketch.id, { ...sketch, plane });
    }
  }
  return withHosted(doc, id, (sketch) => scaled.get(sketch.id));
}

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
    // A drawing on a face past where the object was stretched goes with that end, as the kernel
    // moves it: the far part by `by`, and all of it half way back unless the bottom stays down.
    const along = frame ? frame[axis] : [0, 1, 2].map((i) => Number(i === axis));
    const past = at ?? ownTop(b, frame, axis) - 1e-3;
    const shifted = (sketch) => {
      const level = G.vec.dot(G.fromPlane(sketch.plane, ...G.sketchCenter(sketch)), along);
      const d = (level > past ? by : 0) - (keepBottom ? 0 : by / 2);
      return d ? slid(sketch, along, d) : sketch;
    };
    setDoc(withHosted(withBody(state.doc, id, { key: next.key, prim: null }), id, shifted));
  });
}

// A changed solid has no dimensions of its own left, so it scales as a whole.
// by is the factor, or gives it for the object as it is when the command runs.
// about: the point that stays put, or the middle of the object's base.
function scaleBody(id, by, about = null) {
  return run(async () => {
    endLive();
    const b = body(id);
    const k = b && (typeof by === 'function' ? by(b) : by);
    if (!b || !(k > 0)) return;
    failText = 'This object cannot be made that size.';
    const box = meshOf(b).bbox;
    const center = about || [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, box[2]];
    const mesh = await op('xform', { key: b.key, steps: [{ s: { k, center } }] });
    moved(mesh, b.key, translation(...center).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(translation(-center[0], -center[1], -center[2])));
    setDoc(await scaledHosted(withBody(state.doc, id, { key: mesh.key, prim: null }), id, k, center));
  });
}

// Copies of bodies, kept in their arrangement, landing together beside where they are (or were),
// clear of everything.
// bodies: the bodies, or what gives them when the command runs.
function placeCopies(bodies) {
  return run(async () => {
    endLive();
    const list = (typeof bodies === 'function' ? bodies() : bodies).filter(Boolean);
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

// Copies of the selected drawings, kept in their arrangement, slid along their planes to beside them.
// A copy on the face of an object stays on it.
function copySketches(ids) {
  return run(async () => {
    endLive();
    const list = ids.map(sketchOf).filter(Boolean);
    if (!list.length) return;
    failText = 'The copy could not be made.';
    const boxes = list.map((k) => G.box2d(G.rimOf(k))).filter((b) => b.every(Number.isFinite));
    const width = boxes.length ? Math.max(...boxes.map((b) => b[2])) - Math.min(...boxes.map((b) => b[0])) : 10;
    const step = G.snapTo(width + 5, 1);
    const made = [];
    for (const k of list) {
      const moved = shiftedSketch({ ...k, id: newId() }, [step, 0]);
      made.push(k.axis ? await withShown(moved) : moved);
    }
    state.sel = sketchSel(made.map((k) => k.id));
    setDoc({ ...state.doc, sketches: [...state.doc.sketches, ...made] });
  });
}

function duplicate() {
  if (selectedSketches().length) return copySketches(selectedSketches());
  const ids = selectedIds();
  return placeCopies(() => ids.map(body));
}

// Copy keeps the selected bodies' shapes alive (see collect), so they can be pasted after the
// originals are changed or deleted.
function copySelection() {
  const list = selectedIds().map(body);
  if (list.length) state.clipboard = list.map(({ key, prim, color, group, mesh }) => ({ key, prim, color, ...(group ? { group } : {}), ...(mesh ? { mesh } : {}) }));
}

const paste = () => (state.clipboard ? placeCopies(state.clipboard) : undefined);

function remove() {
  if (state.rulerSel != null) return void deleteRuler();
  // A face or an edge is not deleted, nor is its object once a pull has ended on it (see endLive).
  if (state.sel.type === 'face' || state.sel.type === 'edges') return undefined;
  return run(async () => {
    endLive();
    const s = state.sel;
    if (s.type === 'bodies') {
      const gone = new Set(s.ids);
      state.sel = NONE;
      // The drawings on a deleted object's faces go with it.
      setDoc({ ...state.doc, bodies: state.doc.bodies.filter((b) => !gone.has(b.id)), sketches: state.doc.sketches.filter((k) => !gone.has(k.host)) });
    } else if (s.type === 'sketches') {
      const gone = new Set(s.ids);
      state.sel = NONE;
      setDoc({ ...state.doc, sketches: state.doc.sketches.filter((one) => !gone.has(one.id)) });
    } else if (s.type === 'sketch') {
      const k = sketchOf(s.id);
      // With one shape of a combined drawing in focus, that shape alone goes.
      if (k && s.part != null && k.profile.kind === 'combo' && k.profile.parts[s.part]) {
        const parts = k.profile.parts.filter((_, i) => i !== s.part);
        const { shown, wall, ...rest } = k;
        failText = 'That shape cannot be taken out of the drawing.';
        const next = await withShown(parts.length > 1 ? { ...rest, profile: { ...k.profile, parts } }
          : { ...rest, profile: parts[0].profile, ...(parts[0].wall ? { wall: parts[0].wall } : {}) });
        state.sel = { type: 'sketch', id: s.id };
        return void setDoc(withSketch(state.doc, s.id, next));
      }
      state.sel = NONE;
      setDoc({ ...state.doc, sketches: state.doc.sketches.filter((one) => one.id !== s.id) });
    }
  });
}

// Merge, subtract or intersect the selected objects: the first is kept and takes the result.
function combine(kind, ids) {
  return run(async () => {
    endLive();
    const list = ids.map(body).filter(Boolean);
    if (list.length < 2) return;
    failText = `These objects could not be ${{ merge: 'merged', subtract: 'subtracted', intersect: 'intersected' }[kind]}. Faces that only just touch can cause this: overlap the objects a little more.`;
    let mesh;
    try {
      mesh = await combined(BOOL_OPS[kind], list.map((b) => b.key));
    } catch (error) {
      if (error.message === 'TOO_SLOW' || error.message === 'STOPPED') {
        return toast(`${{ merge: 'Merging', subtract: 'Subtracting', intersect: 'Intersecting' }[kind]} these objects took too long, so it was stopped. Nothing changed.`);
      }
      if (error.message === 'APART') return toast(kind === 'merge' ? 'These objects do not touch, so they cannot be merged into one.' : 'These objects do not overlap, so there is nothing to cut away.');
      if (error.message !== 'EMPTY') throw error;
      return toast(kind === 'intersect' ? 'These objects do not overlap.' : 'Nothing would be left.');
    }
    const [first, ...rest] = list;
    const gone = new Set(rest.map((b) => b.id));
    // Select several has done its work: left on, the next tap would take the object out of the
    // selection in place of selecting one of its faces.
    state.multi = false;
    state.sel = { type: 'bodies', ids: [first.id] };
    // The result stays in a group only when every object it was made from was in that group.
    // What is made with a mesh has the mesh's triangles for faces, so it is a mesh too.
    const kept = withBody(state.doc, first.id, { key: mesh.key, prim: null, ...(list.some((b) => b.mesh) ? { mesh: true } : {}) });
    const doc = list.every((b) => b.group === first.group) ? kept : O.alone(kept, first.id);
    // Drawings on the objects that were taken in now belong to the one that is kept.
    setDoc({ ...doc, bodies: doc.bodies.filter((b) => !gone.has(b.id)), sketches: doc.sketches.map((k) => (gone.has(k.host) ? { ...k, host: first.id } : k)) });
  });
}

// The selected drawings, on one flat surface, become one: the first takes the others in (merge), loses where
// they are (subtract), or keeps only where they all are (intersect). The parts are kept, each
// with its own sizes, so they can still be changed, or separated again.
function combineSketches(kind, ids) {
  return run(async () => {
    endLive();
    const [a, ...others] = ids.map(sketchOf);
    if (!a || !others.length || others.some((k) => !k)) return undefined;
    const shifts = others.map((b) => ((a.host == null ? b.host == null : a.host === b.host) && Boolean(a.axis) === Boolean(b.axis) ? G.planeShift(a.plane, b.plane) : null));
    // Beside the Revolve axis, they must all be beside the same axis.
    if (shifts.some((shift) => !shift || (a.axis && (shift[0] || shift[1])))) return toast('Those drawings are not on the same flat surface.');
    const joins = (k) => (k.profile.kind === 'combo' && k.profile.op === kind && !k.wall ? k.profile.parts : null);
    // One more part of a drawing combined the same way joins its parts.
    const parts = joins(a) ? [...joins(a)] : [drawnPart(a)];
    others.forEach((b, i) => {
      const profile = shifts[i][0] || shifts[i][1] ? G.movedProfile(b.profile, shifts[i]) : b.profile;
      parts.push(...((kind === 'merge' && joins({ ...b, profile })) || [drawnPart(b, profile)]));
    });
    const { wall, shown, taper, twist, ...rest } = a;
    failText = 'Those drawings could not be combined.';
    let next;
    try {
      next = await withShown({ ...rest, ...(taper ? { taper } : {}), ...(twist ? { twist } : {}), profile: { kind: 'combo', op: kind, parts } });
    } catch (error) {
      if (error.message !== 'EMPTY') throw error;
      return toast(kind === 'intersect' ? 'These drawings do not overlap.' : 'Nothing would be left.');
    }
    const gone = new Set(others.map((k) => k.id));
    // Left on, Select several would have the next tap take the new drawing out of the selection
    // in place of bringing one of its shapes into focus.
    state.multi = false;
    state.sel = { type: 'sketch', id: a.id };
    setDoc({ ...state.doc, sketches: state.doc.sketches.filter((k) => !gone.has(k.id)).map((k) => (k.id === a.id ? next : k)) });
    return undefined;
  });
}

// A combined drawing taken apart again into the drawings it was made from.
function separateSketch(id) {
  return run(async () => {
    endLive();
    const sketch = sketchOf(id);
    if (!sketch || sketch.profile.kind !== 'combo') return;
    failText = 'That drawing could not be separated.';
    const { shown, taper, twist, wall, profile, ...rest } = sketch;
    const parts = [];
    for (const part of profile.parts) parts.push(await withShown({ ...rest, id: newId(), profile: part.profile, ...(part.wall ? { wall: part.wall } : {}) }));
    state.sel = { type: 'sketch', id: parts[0].id };
    setDoc({ ...state.doc, sketches: state.doc.sketches.flatMap((k) => (k.id === id ? parts : [k])) });
  });
}

// Subtract cuts from the object that all the others overlap, the first picked of them if several
// do, so cutters made with Repeat and picked before the object still cut it. Else the first picked.
function cutFrom(ids) {
  const boxes = ids.map((id) => meshOf(body(id)).bbox);
  const meet = (a, c) => [0, 1, 2].every((i) => a[i] < c[i + 3] && c[i] < a[i + 3]);
  const k = boxes.findIndex((box, i) => boxes.every((other, j) => i === j || meet(box, other)));
  return k > 0 ? [ids[k], ...ids.filter((_, i) => i !== k)] : ids;
}

// Merge, Subtract and Intersect act on what is selected: two objects or more, or two drawings or more.
function boolButton(kind) {
  const ids = selectedIds().filter(body);
  if (ids.length >= 2) combine(kind, kind === 'subtract' ? cutFrom(ids) : ids);
  else if (state.sel.type === 'sketches') combineSketches(kind, state.sel.ids);
}

// record false shows a color while the picker is open without adding an undo step.
function setColor(id, color, record = true) {
  return run(async () => setDoc(withBody(state.doc, id, { color }), record));
}

function setModelName(name) {
  if (name === state.doc.name) return undefined;
  return run(async () => {
    endLive();
    setDoc({ ...state.doc, name });
  });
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
    made.push({ id: newId(), name: nextName(kindName(b)), color: b.color, key: mesh.key, prim: movedPrim(b, matrix), ...(b.mesh ? { mesh: true } : {}) });
  }
  // Copies of objects that were grouped together are a group of their own.
  return O.copyGroups(state.doc, list, made);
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

// Mirrored copies of the selected drawings, beside them across their right, back or top side, as
// mirrorCopies does for objects. Each copy keeps its own drawing plane's way of measuring, so its
// outline is reflected in the plane (G.mirroredProfile). A copy stays on the face of an object only
// where it lies in the same plane; one beside the Revolve axis stays on the bed, beside its own axis.
function mirrorSketches(ids, axis) {
  return run(async () => {
    endLive();
    const list = ids.map(sketchOf).filter(Boolean);
    if (!list.length) return;
    failText = 'The mirrored copy could not be made.';
    const i = 'xyz'.indexOf(axis);
    let edge = -Infinity;
    for (const k of list) {
      for (const [u, v] of G.rimOf(k)) edge = Math.max(edge, G.fromPlane(k.plane, u, v)[i]);
    }
    const across = (p) => p.map((value, c) => (c === i ? 2 * edge - value : value));
    const turn = (d) => d.map((value, c) => (c === i ? -value : value));
    const made = [];
    for (const k of list) {
      const { plane } = k;
      const at = across(plane.o);
      // The Revolve board clips negative radii. Reflect the drawing across its right
      // edge on that board, keeping its axis to the left of the reflected outline.
      const next = k.axis ? { ...plane, o: [plane.o[0], at[1], 0] } : G.planeFrom(at, turn(plane.n));
      const y = G.vec.cross(plane.n, plane.x);
      const su = Math.sign(G.vec.dot(turn(plane.x), next.x)) || 1;
      const sv = Math.sign(G.vec.dot(turn(y), G.vec.cross(next.n, next.x))) || 1;
      const { shown, host, ...rest } = k;
      const copy = { ...rest, id: newId(), plane: next, profile: G.mirroredProfile(k.profile, su, sv, G.toPlane(next, at)),
        host: host != null && G.planeShift(plane, next) ? host : null, ...(k.twist && !k.axis ? { twist: -k.twist } : {}) };
      made.push(await withShown(copy));
    }
    state.sel = sketchSel(made.map((k) => k.id));
    setDoc({ ...state.doc, sketches: [...state.doc.sketches, ...made] });
  });
}

// Objects or drawings, whichever are selected, mirrored.
const mirrorSelection = (axis) => (selectedSketches().length ? mirrorSketches(selectedSketches(), axis) : mirrorCopies(selectedIds(), axis));

// Lines the selected objects up on one axis: by their low sides (at = 0), middles (0.5) or high
// sides (1), within the box around them all.
function alignBodies(ids, axis, at) {
  if (ids.length < 2) return undefined;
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
  if (ids.map(body).filter(Boolean).length < 2) return undefined;
  // The shifts are worked out when the move runs, from where the objects are then, so a second
  // tap made before the first has finished does not move them again.
  let shift = null;
  const shifts = () => {
    const list = ids.map(body).filter(Boolean);
    const map = new Map();
    let reach = meshOf(list[0]).bbox[i + 3];
    for (const b of list.slice(1)) {
      const own = meshOf(b).bbox;
      const d = reach - own[i];
      map.set(b.id, d);
      reach = own[i + 3] + d;
    }
    return map;
  };
  return transformEach(ids, (b) => {
    shift = shift || shifts();
    const d = [0, 0, 0];
    d[i] = shift.get(b.id) ?? 0;
    return Math.abs(d[i]) > 1e-9 ? translation(...d) : null;
  });
}

// ---------- Hollow checks ----------

// What a hollow can do with each selected face is asked of a second kernel, on a copy of the
// solid, because a wall inside spline faces (a coil, a thread, a loft) takes seconds to try and
// would hold up the first; the hollow itself is made there too (hollowBody). Answers by solid key
// and face: open is true or false once known, and max is the thickest wall that fits, found by
// halving between walls that fit and walls that do not, starting with the chip's own wall. A try
// that fails or takes longer than CHECK_LIMIT counts as no (the checker is restarted), so a shape
// the kernel cannot handle is never offered Hollow. The flat faces of a selected object are asked
// about ahead (checkFlatFaces). A key names one solid for good, so an answer never goes stale.
const HOLLOW_MIN = 0.4; // millimeters: the thinnest wall the number pad takes
const CHECK_STUCK = 4000; // milliseconds a try for a face no longer selected may run before the checker is restarted
const CHECK_LIMIT = 12000; // milliseconds any one try may take
const HOLLOW_LIMIT = 20000; // milliseconds a hollow may take
const CHECK_IDLE = 120000; // milliseconds the checker is kept, with its engine, after its last try
const hollowChecks = new Map();
let checker = null; // { kernel, copies: Map(key -> promise of the copy's key), since: when its running try started }
let checkWanted = null; // the face selection waiting to be asked about
let checkSoon = { key: null, faces: [] }; // flat faces of the selected object, asked about only whether they can be left open
let checking = null; // the run of tries under way, which settles when it ends
let checkerTaken = false; // a hollow, or a merge, subtract or intersect, is being worked out on the checker
let checkingId = null; // the face being asked about
let checkingAhead = false; // it is not selected, so only whether it can be left open is asked
let checkerIdle = null;

// A face no longer waiting to be asked about lets go of anyone awaiting its answer (whenKnown).
function dropWanted() {
  if (checkWanted) hollowChecks.get(`${checkWanted.key}:${checkWanted.face}`)?.settle(undefined);
  checkWanted = null;
}

function hollowCheck(s) {
  const id = `${s.key}:${s.face}`;
  let check = hollowChecks.get(id);
  if (!check) {
    check = newCheck();
    hollowChecks.set(id, check);
  }
  // Back on the face being asked about, a face selected meanwhile need not be. One asked about
  // ahead of being selected is asked about again, for its thickest wall.
  if (id === checkingId && !checkingAhead) dropWanted();
  else if (!check.done && !checkerTaken) {
    if (checkWanted && `${checkWanted.key}:${checkWanted.face}` !== id) dropWanted();
    checkWanted = s;
    // A long try for a face no longer selected is not waited out.
    if (checker?.since) setTimeout(stopStuckChecker, Math.max(0, checker.since + CHECK_STUCK - Date.now()));
    runChecks();
  }
  return check;
}

function stopStuckChecker() {
  if (checkerTaken || !checker || !checkWanted || !checker.since || Date.now() - checker.since < CHECK_STUCK) return;
  if (`${checkWanted.key}:${checkWanted.face}` === checkingId) return;
  stopChecker(checker);
}

// Stopping is the only way to end a kernel call: the engine is started again when next needed.
function stopChecker(own, why = 'STOPPED') {
  own.why = why;
  own.kernel.terminate();
  if (checker === own) checker = null;
}

// A call to the checker that fails as TOO_SLOW, stopping it, if it runs past limit.
async function askChecker(own, op, args, limit = CHECK_LIMIT) {
  own.since = Date.now();
  const timer = setTimeout(() => stopChecker(own, 'TOO_SLOW'), limit);
  try {
    return await own.kernel.call(op, args);
  } catch (error) {
    throw own.why ? new Error(own.why) : error;
  } finally {
    clearTimeout(timer);
    own.since = 0;
  }
}

// The checker's copy of a solid: only the newest solid's is kept, as each pull or move makes another.
// Adopting may wait for the checker's engine to start, so it has COPY_LIMIT.
function copyIn(own, key) {
  if (!own.copies.has(key)) {
    for (const from of [...own.copies.keys()]) dropCopy(own, from);
    own.copies.set(key, kernel.call('brep', { keys: [key] }).then((breps) => askChecker(own, 'adopt', { breps }, COPY_LIMIT)).then(([copy]) => copy));
  }
  return own.copies.get(key);
}

// Lets go of the checker's copy of a solid.
function dropCopy(own, key) {
  const copy = own.copies.get(key);
  own.copies.delete(key);
  copy?.then((other) => own.kernel.call('free', { keys: [other] })).catch(() => {});
}

function runChecks() {
  checking ||= askAll().finally(() => {
    checking = null;
    checkingId = null;
    idleChecker();
  });
  return checking;
}

// While a hollow is being made, nothing else is asked.
async function askAll() {
  clearTimeout(checkerIdle);
  while (!checkerTaken && (checkWanted || checkSoon.faces.length)) {
    const ahead = !checkWanted;
    const s = checkWanted || { key: checkSoon.key, face: checkSoon.faces.shift() };
    checkWanted = null;
    checkingId = `${s.key}:${s.face}`;
    checkingAhead = ahead;
    await checkFace(s, ahead);
    checkingId = null;
  }
}

// The checker, started when it is first needed.
function warmChecker() {
  if (!checker) {
    checker = { kernel: createKernelClient(), copies: new Map(), since: 0 };
    if (!checking) idleChecker();
  }
  return checker;
}

function idleChecker() {
  clearTimeout(checkerIdle);
  checkerIdle = setTimeout(() => {
    if (checking || checkerTaken || !checker) return;
    checker.kernel.terminate();
    checker = null;
  }, CHECK_IDLE);
}

// With an object selected, whether each of its flat faces can be left open is asked while nothing
// else is, so that Hollow is usually there by the time a face is tapped. A curved face is left to
// be asked about when it is selected: those of lofts and coils never could be left open in testing.
// With several selected, the checker is started for a merge, subtract or intersect (combined).
function checkFlatFaces() {
  const s = state.sel;
  const b = s.type === 'face' ? body(s.bodyId) : s.type === 'bodies' && s.ids.length === 1 ? body(s.ids[0]) : null;
  // A mesh is never hollowed, and has a flat face for every triangle: none is asked about.
  const payload = b && !b.mesh && payloads.get(b.key);
  if (!payload) {
    checkSoon = { key: null, faces: [] };
    if (s.type === 'bodies' && s.ids.length > 1) warmChecker();
    return;
  }
  if (checkSoon.key === b.key) return;
  const faces = [];
  payload.facePlanar.forEach((flat, face) => {
    if (flat === 1 && !hollowChecks.has(`${b.key}:${face}`)) faces.push(face);
  });
  checkSoon = { key: b.key, faces };
  warmChecker();
  runChecks();
}

// waiting: those awaiting whenKnown, told when the answer comes or the try is given up.
function newCheck() {
  const check = { open: undefined, max: undefined, lo: HOLLOW_MIN, hi: null, tried: false, done: false, waiting: [] };
  check.settle = (open) => {
    if (open !== undefined) check.open = open;
    for (const resolve of check.waiting.splice(0)) resolve(check.open);
  };
  return check;
}
const whenKnown = (check) => (check.open !== undefined ? Promise.resolve(check.open) : new Promise((resolve) => check.waiting.push(resolve)));

// Asks about one face until it is known, or until another face is waiting. ahead: the face is not
// selected, so only whether it can be left open is asked.
async function checkFace(s, ahead = false) {
  const id = `${s.key}:${s.face}`;
  if (!hollowChecks.has(id)) hollowChecks.set(id, newCheck());
  const check = hollowChecks.get(id);
  if (check.done || (ahead && check.open !== undefined)) return;
  const shown = () => {
    const now = state.sel;
    if (now.type === 'face' && now.key === s.key && now.face === s.face) renderDims();
    updateChrome();
  };
  const own = warmChecker();
  const ask = (op, args) => askChecker(own, op, args);
  try {
    const key = await copyIn(own, s.key);
    if (check.open === undefined) {
      check.settle(await ask('canHollow', { key, face: s.face, wall: HOLLOW_MIN }));
      shown();
    }
    if (!check.open) {
      check.done = true;
      return;
    }
    if (ahead) return;
    // No wall is as thick as the object is across its least size. (A tray open at the top has
    // one wall across its height, so half of that would be too little.)
    if (check.hi == null) {
      const box = payloads.get(s.key)?.bbox;
      check.hi = box ? Math.min(100, ...[0, 1, 2].map((i) => box[i + 3] - box[i])) : 100;
    }
    // The chip's own wall is tried first: it is the one most often kept.
    while (check.hi - check.lo > 0.1) {
      if (checkWanted || checkerTaken) return;
      const first = !check.tried && hollowWall > check.lo && hollowWall < check.hi;
      const wall = first ? hollowWall : (check.lo + check.hi) / 2;
      check.tried = true;
      if (await ask('canHollow', { key, face: s.face, wall })) check.lo = wall;
      else check.hi = wall;
      shown();
    }
    finish();
  } catch (error) {
    // A checker whose engine could not start is let go, with the faces waiting to be asked
    // ahead; this face is asked again when it is selected again.
    if (error.message === 'ENGINE_UNAVAILABLE') {
      stopChecker(own);
      checkSoon = { key: null, faces: [] };
      return void check.settle(undefined);
    }
    if (error.message !== 'STOPPED' && error.message !== 'TOO_SLOW') dropCopy(own, s.key);
    // Stopped for another face: asked again when this one is selected again.
    if (error.message === 'STOPPED') return void check.settle(undefined);
    // Too slow or failed: no, or, part way to the thickest wall, the thickest found to fit.
    if (check.open === undefined) check.settle(false);
    finish();
  }

  function finish() {
    if (check.open) check.max = Math.max(HOLLOW_MIN, Math.floor(check.lo * 10 + 1e-9) / 10);
    check.done = true;
    shown();
  }
}

// Whether Dome can be offered: the selected flat face can be domed (or is being domed), or with one
// object, or a curved face of it, selected, one of its faces can.
function canDome() {
  const s = state.sel;
  if (s.type === 'face' && s.planar) return Boolean(s.dome) || G.canDome(payloads.get(s.key), s.face);
  const ids = s.type === 'face' ? [s.bodyId] : selectedIds();
  const b = ids.length === 1 && body(ids[0]);
  const mesh = b && !b.mesh && payloads.get(b.key);
  return Boolean(mesh) && Array.from(mesh.facePlanar, (_, face) => face).some((face) => G.canDome(mesh, face));
}

// Whether Offset can be offered: the selected face is flat, or with one object, or a curved face of
// it, selected, it has a flat face.
function canOffset() {
  const s = state.sel;
  if (s.type === 'face' && s.planar) return true;
  const ids = s.type === 'face' ? [s.bodyId] : selectedIds();
  const b = ids.length === 1 && body(ids[0]);
  return Boolean(b && !b.mesh && payloads.get(b.key)?.facePlanar.includes(1));
}

// Whether Hollow can be offered: the selected face, or with one object selected any of its faces,
// has been found to be one that can be left open.
function canHollow() {
  const s = state.sel;
  const ok = (key, face) => hollowChecks.get(`${key}:${face}`)?.open === true;
  if (s.type === 'face') return ok(s.key, s.face);
  const ids = selectedIds();
  const b = ids.length === 1 && body(ids[0]);
  const faces = (b && payloads.get(b.key)?.facePlanar.length) || 0;
  return Array.from({ length: faces }, (_, face) => face).some((face) => ok(b.key, face));
}

// The face is one found to open, so the walls are made on the checker, which is stopped if they
// take longer than HOLLOW_LIMIT, and loaded into the main kernel.
function hollowBody(s, wall) {
  return run(async () => {
    endLive();
    const b = bodyForFeature(s);
    if (!b) return undefined;
    failText = 'This object cannot be hollowed with walls that thick.';
    // Tries waiting are dropped and the one under way is let finish, so that the hollow has the
    // checker to itself and all of its time.
    checkerTaken = true;
    dropWanted();
    checkSoon.faces = [];
    let brep;
    try {
      await checking;
      const own = warmChecker();
      const key = await copyIn(own, b.key);
      brep = await askChecker(own, 'hollowBrep', { key, face: s.face, wall }, HOLLOW_LIMIT);
    } catch (error) {
      if (error.message !== 'TOO_SLOW' && error.message !== 'STOPPED') {
        if (checker) dropCopy(checker, b.key);
        throw error;
      }
      // Walls this thick are not offered again: the same wait would come to the same end.
      const check = hollowChecks.get(`${s.key}:${s.face}`);
      if (check && wall <= HOLLOW_MIN + 1e-9) check.open = false;
      else if (check) check.max = Math.max(HOLLOW_MIN, Math.min(check.max ?? 100, Math.floor(wall * 10 - 1) / 10));
      if (check) check.done = true;
      updateChrome();
      return void toast('Hollowing this shape took too long, so it was stopped. Nothing changed.');
    } finally {
      checkerTaken = false;
      checkWanted = null;
    }
    const [mesh] = (await kernel.call('load', { breps: [brep] })).map(keep);
    state.sel = { type: 'bodies', ids: [b.id] };
    setDoc(withBody(state.doc, b.id, { key: mesh.key, prim: null }));
    return undefined;
  });
}

// Merge, subtract or intersect, tried first on the checker: two messy freehand solids can keep the
// kernel at it for many minutes, and the main kernel, which holds every object, cannot be stopped.
// Copies of the objects go to the checker, which is stopped if the result takes longer than
// BOOL_LIMIT (TOO_SLOW). A result that came quickly is made again on the main kernel, which takes
// about as long and keeps the triangles of the faces left as they were (a coil's or a thread's,
// drawn without the kernel); a slower one is loaded from the checker's, every face triangulated
// again. Tries waiting are dropped, and one under way is stopped, since the command comes first.
// Without a checker, the main kernel does it.
const COPY_LIMIT = 30000; // milliseconds the copies may take, with the checker's engine starting
const BOOL_LIMIT = 30000; // milliseconds the result may take
const REDO_LIMIT = 2000; // milliseconds within which a result is made again on the main kernel
async function combined(boolOp, keys) {
  checkerTaken = true;
  dropWanted();
  checkSoon.faces = [];
  let brep;
  let quick;
  try {
    if (checker?.since) stopChecker(checker);
    await checking;
    const own = warmChecker();
    const copies = await askChecker(own, 'adopt', { breps: await kernel.call('brep', { keys }) }, COPY_LIMIT);
    try {
      const start = Date.now();
      brep = await askChecker(own, 'boolBrep', { op: boolOp, keys: copies }, BOOL_LIMIT);
      quick = Date.now() - start < REDO_LIMIT;
    } finally {
      if (checker === own) own.kernel.call('free', { keys: copies }).catch(() => {});
    }
  } catch (error) {
    if (error.message !== 'ENGINE_UNAVAILABLE') throw error;
    quick = true;
  } finally {
    checkerTaken = false;
    checkWanted = null;
    idleChecker();
  }
  if (quick) return op('bool', { op: boolOp, keys });
  const [mesh] = (await kernel.call('load', { breps: [brep] })).map(keep);
  return mesh;
}

// ---------- Cut in two, and screw holes ----------

// Cuts an object in two along the plane through o with normal n. Both parts stay, selected.
function cutBody(id, o, n) {
  return run(async () => {
    endLive();
    const b = body(id);
    if (!b) return undefined;
    failText = 'This object could not be cut there.';
    let parts;
    try {
      parts = await kernel.call('split', { key: b.key, o, n });
    } catch (error) {
      if (error.message !== 'EMPTY') throw error;
      return toast('The cut misses the object.');
    }
    parts.forEach(keep);
    const other = { id: newId(), name: nextName(kindName(b)), color: nextColor(), key: parts[1].key, prim: null, ...(b.group ? { group: b.group } : {}), ...(b.mesh ? { mesh: true } : {}) }; // the piece stays in its object's group
    pieces.set(id, [...(pieces.get(id) || []), other.id]);
    state.sel = { type: 'bodies', ids: [id, other.id] };
    const doc = withBody(state.doc, id, { key: parts[0].key, prim: null });
    setDoc({ ...doc, bodies: [...doc.bodies, other] });
    return undefined;
  });
}

// A hole for a screw, where a circle was drawn on a face: straight through the object, and
// countersunk for a flat-headed screw if asked.
let screwSunk = false;
const screwFor = (sketch) => SCREWS.find(([, dia]) => Math.abs(dia - sketch.profile.r * 2) < 1e-6);
function makeHole(id) {
  return run(async () => {
    endLive();
    const sketch = sketchOf(id);
    const host = sketch && sketch.host != null && body(sketch.host);
    const size = host && screwFor(sketch);
    if (!size) return;
    const [, dia, head] = size;
    failText = 'The hole could not be made there.';
    const mesh = await op('hole', { key: host.key, plane: sketch.plane, at: [sketch.profile.cx, sketch.profile.cy], dia, head: screwSunk ? head : 0, depth: throughDepth(sketch) + 1 });
    state.sel = { type: 'bodies', ids: [host.id] };
    const doc = withBody(state.doc, host.id, { key: mesh.key, prim: null });
    setDoc({ ...doc, sketches: doc.sketches.filter((k) => k.id !== id) });
  });
}

// Text drawn on a flat face, in the middle of it: pulled out it stands proud of the face, and
// pushed in it is engraved.
function addFaceText(s, words) {
  // Once the face is pulled, its place and its index in the mesh are those of the old face.
  if (liveValue() !== 0) return toast('Select the face again to put text on it.');
  return run(async () => {
    endLive();
    const b = bodyForFeature(s);
    if (!b) return;
    setTool('select', false);
    failText = 'The lettering could not be made.';
    const plane = G.planeFrom(s.point, s.n);
    const border = G.faceBorder(meshOf(b), plane, s.face);
    const profile = { kind: 'text', text: words, size: TEXT_DEFAULT.size, font: (await fontReady(lastFont)) ? lastFont : '', cx: border.middle[0], cy: border.middle[1], angle: 0 };
    const id = newId();
    let sketch = await textOp(profile, (q) => withShown({ id, plane, profile: q, host: b.id }));
    // Letters too wide for the face are made smaller, to reach across most of it.
    const box = G.box2d(G.rimOf(sketch));
    const room = 0.8 * (border.box[2] - border.box[0]);
    if (room > 0 && box[2] - box[0] > room) {
      const size = Math.max(1, Math.floor(((profile.size * room) / (box[2] - box[0])) * 2) / 2);
      sketch = await withShown({ ...sketch, profile: { ...profile, size } });
    }
    state.sel = { type: 'sketch', id: sketch.id };
    setDoc({ ...state.doc, sketches: [...state.doc.sketches, sketch] });
  });
}

// ---------- Importing ----------

const SVG_ERRORS = {
  NO_SHAPES: 'That SVG has no closed outlines to bring in.',
  TOO_MANY: 'That SVG is too detailed to bring in. Simplify it first.'
};

function importFile(file) {
  if (file.size > IMPORT_LIMIT) return void toast('That file is too large (the limit is 20 MB).');
  if (/\.(png|jpe?g)$/i.test(file.name) || /^image\/(png|jpeg)$/.test(file.type)) return importPicture(file);
  if (/\.svg$/i.test(file.name) || file.type === 'image/svg+xml') return importSvg(file);
  if (/\.stl$/i.test(file.name)) return importStl(file);
  if (/\.ste?p$/i.test(file.name)) return importStep(file);
  // Where the picker offers every file (see openPickers), one of another kind can be chosen.
  return void toast('Import takes STEP, STL and SVG files.');
}

// The Files picker of an iPad or a phone grays out every file of a kind it has no name for, and
// it has none for STEP, STL or .pp3d files: with a list of kinds to accept, none of them could be
// chosen there. On a touch device the pickers for a model and for an import offer every file,
// and the app says so when one is not of a kind it takes. Fonts and pictures are kinds the picker
// knows.
function openPickers() {
  if (!(navigator.maxTouchPoints > 0)) return;
  for (const id of ['file-input', 'import-input']) $(id).removeAttribute('accept');
}

// The parts of a STEP file become objects, standing together in a clear spot on the bed.
function importStep(file) {
  return run(async () => {
    endLive();
    setTool('select', false);
    failText = MESSAGES.BAD_STEP;
    const meshes = await kernel.call('importStep', { data: await file.arrayBuffer() });
    meshes.forEach(keep);
    // Together they go to a clear spot, as a new solid does.
    const box = G.unionBox(meshes.map((mesh) => mesh.bbox));
    const [x, y] = landingSpot((box[3] - box[0]) / 2, (box[4] - box[1]) / 2, [0, 0]);
    const made = [];
    for (const mesh of meshes) {
      const { key } = x || y ? await placed(mesh.key, translation(x, y, 0)) : mesh;
      made.push({ id: newId(), name: nextName('Part'), color: nextColor(), key, prim: null });
    }
    state.sel = { type: 'bodies', ids: made.map((b) => b.id) };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, ...made] });
    fitView();
  });
}

// The closed surfaces of an STL file become objects, standing together in a clear spot on the bed.
// Each is a mesh (`mesh` on the body): a solid with a flat face for every triangle, which can be
// moved, turned, scaled, cut and combined, but whose faces and edges are not there to pull or round.
const MESH_TEXT = 'came from an STL mesh, so its faces cannot be pulled and its edges cannot be rounded. It can be moved, scaled, cut and combined.';
function importStl(file) {
  return run(async () => {
    endLive();
    setTool('select', false);
    failText = MESSAGES.BAD_STL;
    const meshes = await kernel.call('importStl', { data: await file.arrayBuffer() });
    meshes.forEach(keep);
    const box = G.unionBox(meshes.map((mesh) => mesh.bbox));
    const [x, y] = landingSpot((box[3] - box[0]) / 2, (box[4] - box[1]) / 2, [0, 0]);
    const made = [];
    for (const mesh of meshes) {
      const { key } = x || y ? await placed(mesh.key, translation(x, y, 0)) : mesh;
      made.push({ id: newId(), name: nextName('Mesh'), color: nextColor(), key, prim: null, mesh: true });
    }
    state.sel = { type: 'bodies', ids: made.map((b) => b.id) };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, ...made] });
    fitView();
  });
}

// The outlines of an SVG file become one drawing on the middle of the bed, to pull up.
function importSvg(file) {
  return run(async () => {
    endLive();
    setTool('select', false);
    let shape;
    try {
      shape = svgShape(await file.text());
    } catch (error) {
      return toast(SVG_ERRORS[error.message] || 'That file could not be read as an SVG drawing.');
    }
    const room = 0.8 * Math.min(state.doc.bed.w, state.doc.bed.d);
    const k = Math.min(1, room / Math.max(shape.w, shape.h));
    const sketch = { id: newId(), plane: G.GROUND, profile: G.movedProfile({ kind: 'shape', parts: shape.parts }, [0, 0], k), host: null };
    state.sel = { type: 'sketch', id: sketch.id };
    setDoc({ ...state.doc, sketches: [...state.doc.sketches, sketch] });
    if (k < 1) toast(`Made smaller to fit the bed: ${U.len(shape.w * k, 1)} × ${U.length(shape.h * k, 1)}.`);
    return undefined;
  });
}

// File's Import picture: a picture's dark parts, or its light ones, traced as one drawing on the
// middle of the bed, to pull up (js/trace.js asks how, in a dialog). A picture given to Import
// goes the same way. A picture has no size of its own: the drawing's
// longer side is 100 mm, or what fits the bed, and its Width in the Inspector sets it from there.
const TRACED_SIDE = 100; // millimeters
async function importPicture(file) {
  if (file.size > IMPORT_LIMIT) return void toast('That file is too large (the limit is 20 MB).');
  let shape;
  try {
    shape = await tracePicture(file);
  } catch {
    return void toast('That file could not be read as a picture.');
  }
  if (!shape) return undefined;
  return run(async () => {
    endLive();
    setTool('select', false);
    failText = 'The traced outline could not be drawn.';
    const k = Math.min(TRACED_SIDE, 0.8 * Math.min(state.doc.bed.w, state.doc.bed.d)) / Math.max(shape.w, shape.h);
    const sketch = await withShown({ id: newId(), plane: G.GROUND, profile: G.movedProfile({ kind: 'shape', parts: shape.parts }, [0, 0], k), host: null });
    state.sel = { type: 'sketch', id: sketch.id };
    setDoc({ ...state.doc, sketches: [...state.doc.sketches, sketch] });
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
    busyAt = boxMiddle(box);
    const made = await copiesOf(matrices.map(() => b), (_, index) => matrices[index]);
    state.sel = { type: 'bodies', ids: [id, ...made.map((c) => c.id)] };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, ...made] });
  });
}

// The faces of each object that would be printed over thin air: those that lean more than 45°
// past upright, apart from level ones resting on the bed or on the flat top of another object,
// and from overhangs small enough to print as they are: a flat one less than 2 mm wide (a narrow
// bridge), level or leaning a little, as the strokes of Chinese letters do, and a curved one that
// drops less than 1 mm (a small round on a bottom edge). Gives each object's area of them,
// and the triangles to mark.
let overhangsFound = { doc: null };
// doc: the document shown, which during a pull preview is the one from before the drag.
function unsupported(doc = state.doc) {
  if (overhangsFound.doc === doc) return overhangsFound;
  const tol = 0.05;
  const bodies = O.shownBodies(doc); // a hidden object is not printed, and holds nothing up
  const boxes = bodies.map((b) => meshOf(b).bbox);
  const areas = new Map();
  const marks = new Map();
  bodies.forEach((b, index) => {
    const found = G.overhangsOf(meshOf(b));
    const held = (face) => face.level && (Math.abs(face.box[2]) <= tol || boxes.some((box, i) => i !== index && Math.abs(box[5] - face.box[2]) <= tol
      && face.box[0] >= box[0] - tol && face.box[3] <= box[3] + tol && face.box[1] >= box[1] - tol && face.box[4] <= box[4] + tol));
    // A flat face's width: its narrower side, or its area over its length, for a strip at a slant.
    const slight = (face) => {
      const [dx, dy] = [face.box[3] - face.box[0], face.box[4] - face.box[1]];
      return face.level || face.flat ? Math.min(dx, dy, face.area / Math.max(dx, dy)) < 2 : face.box[5] - face.box[2] < 1;
    };
    const faces = found.faces.filter((face) => !held(face) && !slight(face));
    const area = faces.reduce((sum, face) => sum + face.area, 0);
    if (area < 1) return;
    const triangles = new Uint32Array(faces.reduce((sum, face) => sum + face.count, 0));
    let at = 0;
    for (const face of faces) {
      triangles.set(found.triangles.subarray(face.first, face.first + face.count), at);
      at += face.count;
    }
    areas.set(b.id, area);
    marks.set(b.id, triangles);
  });
  overhangsFound = { doc, areas, marks };
  return overhangsFound;
}

// What would go wrong when printing each object: off the bed, below it, floating with nothing
// under it, or with faces that need support. An object counts as held up when it rests on the
// bed or touches one that is. Hidden objects are left out, as they are from an export.
function printIssues() {
  const bed = state.doc.bed;
  const tol = 0.01;
  const items = O.shownBodies(state.doc).map((b) => ({ b, box: meshOf(b).bbox }));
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
    else if (!held.has(b.id)) issues.set(b.id, `Floating ${U.length(box[2])} up`);
    else if (unsupported().areas.has(b.id)) issues.set(b.id, 'Overhangs need support');
  }
  return issues;
}

function setBed(patch) {
  return run(async () => {
    endLive();
    setDoc({ ...state.doc, bed: { ...state.doc.bed, ...patch } });
  }).then(() => settingsSync());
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
  state.tool = tool;
  if (tool !== 'ruler' && state.ruler) clearRuler();
  if (tool !== 'select' && tool !== 'ruler') state.rulerSel = null;
  if (tool !== 'select' && state.cut) syncCut(); // a cut being set up is put away
  syncBoards();
  state.poly = null;
  view.setDraft(null);
  view.setHover(null);
  hoverKey = '';
  if (redraw) {
    updateHandles();
    updateChrome();
  }
}

// Where the Revolve board stands, if it should be up: [x, y] of its axis. It is up while the
// Revolve tool is on, and while a drawing beside its axis is selected, so that the drawing can be
// sized, combined with another and revolved where it was drawn. A new axis stands where a new
// solid would land, but in front of everything on the bed, so nothing hides the board.
function boardSpot() {
  const k = selectedSketches().map(sketchOf).find((one) => one && one.axis);
  if (k) return [k.plane.o[0], k.plane.o[1]];
  if (state.tool !== 'revolve') return null;
  if (state.revolve) return state.revolve.at;
  const [x, y] = landingSpot();
  const front = Math.min(y, ...O.shownBodies(state.doc).map((b) => meshOf(b).bbox[1] - 15));
  return [x, Math.max(-state.doc.bed.d / 2, G.snapTo(front, 5))];
}

// Puts the upright boards up or away to match the tool and the selection. A board turns the view
// to face it. Leaving it goes back to the view the model was seen from before; going from one
// board to another keeps that view.
function syncBoards() {
  const had = state.revolve || state.upright;
  const back = had ? had.back : view.pose();
  const at = boardSpot();
  if (state.revolve && !(at && at[0] === state.revolve.at[0] && at[1] === state.revolve.at[1])) {
    view.setBoard(null);
    state.revolve = null;
  }
  showUpright(back);
  if (at && !state.revolve) {
    state.revolve = { at, plane: { o: [at[0], at[1], 0], x: [1, 0, 0], n: [0, -1, 0] }, back };
    view.faceOn(showBoard());
  }
  // The shape tool chosen on the board lasts only while the Revolve tool is on.
  if (state.revolve && state.tool !== 'revolve') delete state.revolve.shape;
  if (had && !state.revolve && !state.upright) view.look(back);
}

// The Revolve board, as wide as the bed and across the axis. Returns the box it fills.
function showBoard() {
  const [x, y] = state.revolve.at;
  const half = Math.max(state.doc.bed.w, state.doc.bed.d) / 2;
  view.setBoard({ at: [x, y], half, height: half * 1.5 });
  return [x - half, y, 0, x + half, y, half * 1.5];
}

// On the Revolve board the outline can be drawn with these tools too: the tool stays Revolve, and
// state.revolve.shape is the one chosen. Freehand is left out, as Revolve itself draws that way.
const BOARD_SHAPES = ['rect', 'circle', 'ellipse', 'poly'];
const drawTool = () => (state.tool === 'revolve' && state.revolve && state.revolve.shape) || state.tool;
function setBoardShape(kind) {
  const before = state.revolve.shape || null;
  state.revolve.shape = before === kind ? null : kind;
  // An outline of corners carries over between Polygon and Revolve's own way of drawing.
  if ([before, state.revolve.shape].some((shape) => shape && shape !== 'poly')) {
    state.poly = null;
    view.setDraft(null);
  }
}

// What a tap at (x, y) would select. With one object in focus its faces and edges come first.
function targetAt(x, y, touch, additive) {
  const s = state.sel;
  const hit = view.pick(x, y);
  // A locked object is in the way of what lies behind it, but is not selected, nor is a drawing on it.
  const locked = (id) => id != null && Boolean(body(id)?.locked);
  const drawn = view.pickSketch(x, y);
  const sketch = drawn && !locked(sketchOf(drawn.id)?.host) ? drawn : null;
  if (hit && locked(hit.id) && !(sketch && sketch.distance < hit.distance - 0.1)) return { type: 'locked', id: hit.id };
  const focus = additive ? null : s.type === 'bodies' && s.ids.length === 1 ? s.ids[0] : s.type === 'face' || s.type === 'edges' ? s.bodyId : null;
  // With edges selected, Select several or Shift adds an edge of that object too, as a plain tap does.
  // A mesh's faces and edges are its triangles: a tap on the selected mesh selects none of them.
  if (focus != null && hit && hit.id === focus && body(focus)?.mesh && !(sketch && sketch.distance < hit.distance)) return { type: 'mesh', id: focus };
  const edged = focus ?? (s.type === 'edges' ? s.bodyId : null);
  const edge = edged != null && !body(edged)?.mesh && view.pickEdge(x, y, edged, touch ? 16 : 9);
  if (edge) return { type: 'edge', id: edged, edge: edge.edge };
  if (focus != null && hit && hit.id === focus && !(sketch && sketch.distance < hit.distance)) return { type: 'face', id: focus, hit };
  // Added to selected objects, an object wins over a drawing on it, and the other way round.
  if (additive && hit && s.type === 'bodies') return { type: 'body', id: hit.id };
  if (additive && sketch && (s.type === 'sketch' || s.type === 'sketches')) return { type: 'sketch', id: sketch.id };
  if (sketch && !(hit && hit.distance < sketch.distance - 0.1)) return { type: 'sketch', id: sketch.id };
  if (hit) return { type: 'body', id: hit.id };
  return NONE;
}

// The selection of the face of a body that a pick hit.
// A face picked after another keeps its choice of Pull or Dome, unless dome says which.
// A face that cannot be domed is pulled.
function faceSel(b, hit, dome = state.sel.type === 'face' && state.sel.dome) {
  const point = hit.point.toArray();
  return { type: 'face', bodyId: b.id, key: b.key, face: hit.face, planar: hit.planar, point, n: G.planeFrom(point, hit.normal.toArray()).n,
    dome: Boolean(dome) && G.canDome(payloads.get(b.key), hit.face) };
}

function tap(pos, touch, shift, finger = false) {
  // A finger tap places no corner and no Ruler point when drawing is for the Pencil only.
  if (finger && TOOL_TILES.includes(drawTool())) return undefined;
  if (['poly', 'free', 'revolve'].includes(drawTool())) return polyTap(pos, touch);
  // A tap on a measurement's line or length selects it; a tap on an end of the one selected keeps it.
  // Adding to a selection, with Select several or Shift, passes over measurements: they cannot join it.
  const adding = state.tool === 'select' && (shift || state.multi);
  if ((state.tool === 'select' || (state.tool === 'ruler' && !state.ruler)) && !state.cut && !adding) {
    if (rulerEndAt(pos, touch)) return undefined;
    const r = rulerAt(pos, touch);
    if (r) return void selectRuler(r.id);
    if (state.rulerSel != null) {
      state.rulerSel = null;
      showRuler();
      updateChrome();
    }
  }
  if (state.tool === 'ruler') return finger ? undefined : rulerTap(pos, touch);
  if (state.tool === 'pick-hollow') {
    const ids = selectedIds();
    const hit = view.pick(pos.x, pos.y);
    setTool('select');
    const b = hit && ids.length === 1 && hit.id === ids[0] ? body(hit.id) : null;
    if (!b) return undefined;
    select(faceSel(b, hit));
    openHollowPad();
    return undefined;
  }
  if (state.tool === 'pick-dome') {
    const ids = selectedIds();
    const hit = view.pick(pos.x, pos.y);
    const b = hit && ids.length === 1 && hit.id === ids[0] ? body(hit.id) : null;
    if (!b) {
      setTool('select');
      return undefined;
    }
    // A curved face leaves the tool on, for the next tap to choose a flat one.
    if (!hit.planar) return void toast('Only a flat face can be domed. Tap a flat face.');
    if (!G.canDome(payloads.get(b.key), hit.face)) return void toast('This outline cannot be domed. Tap another face.');
    setTool('select');
    select(faceSel(b, hit, true));
    return undefined;
  }
  if (state.tool === 'pick-offset') {
    const ids = selectedIds();
    const hit = view.pick(pos.x, pos.y);
    const b = hit && ids.length === 1 && hit.id === ids[0] ? body(hit.id) : null;
    if (!b) {
      setTool('select');
      return undefined;
    }
    // A curved face leaves the tool on, for the next tap to choose a flat one.
    if (!hit.planar) return void toast('Only a flat face can be offset. Tap a flat face.');
    setTool('select');
    select(faceSel(b, hit));
    openOffsetPad();
    return undefined;
  }
  if (state.tool !== 'select') return undefined;
  const additive = shift || state.multi;
  // A tap on a shape of the selected combined drawing brings that shape into focus, to be sized,
  // moved or deleted alone; a tap on the shape in focus lets it go. A shape that is cut away is
  // tapped where it was, though nothing of the drawing is left there.
  const combined = !additive && state.sel.type === 'sketch' && liveValue() === 0 ? sketchOf(state.sel.id) : null;
  const part = combined ? partAt(combined, pos) : null;
  if (part != null) {
    endLive();
    state.sel = part === state.sel.part ? { type: 'sketch', id: combined.id } : { type: 'sketch', id: combined.id, part };
    refresh();
    return undefined;
  }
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
    state.sel = same ? { type: 'bodies', ids: [b.id] } : faceSel(b, target.hit);
  } else if (target.type === 'body') {
    if (additive) {
      // With a face of an object selected, that object is one of those selected.
      // A group joins the selection, or leaves it, as one.
      const ids = s.type === 'face' ? [s.bodyId] : selectedIds();
      const next = O.toggled(state.doc, ids, target.id);
      state.sel = next.length ? { type: 'bodies', ids: next } : NONE;
    } else state.sel = { type: 'bodies', ids: O.tapped(state.doc, selectedIds(), target.id) }; // its group first, then the object alone
  } else if (target.type === 'sketch') {
    // With Select several on, or Shift, a tap adds a drawing to those selected, or takes it out.
    const had = selectedSketches();
    state.sel = sketchSel(!additive ? [target.id] : had.includes(target.id) ? had.filter((id) => id !== target.id) : [...had, target.id]);
  } else if (target.type === 'mesh') {
    toast(`${body(target.id).name} ${MESH_TEXT}`);
  } else if (target.type === 'locked') {
    if (!additive) state.sel = NONE;
    toast(`${body(target.id).name} is locked. Unlock it in the Objects list to change it.`);
  } else if (!shift) {
    // A tap on empty space selects nothing, with Select several on too, and closes any open menu.
    state.sel = NONE;
    closeMenus();
  }
  refresh();
  return undefined;
}

// ---------- Drawing flat shapes ----------

// Drawing on an upright board: through the middle of the model, facing the front or the right
// side, with the view turned to face it while a drawing tool is in use. back: the view to return
// to when the board is put away, which is the caller's to do.
function showUpright(back) {
  const want = DRAW_TOOLS.includes(state.tool) && state.drawOn !== 'bed' ? state.drawOn : null;
  const had = state.upright;
  if (had && had.on === want) return;
  if (!want) {
    if (had) view.setBoard(null);
    state.upright = null;
    return;
  }
  const box = modelBox();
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
    if (body(hit.id)?.locked) {
      toast(`${body(hit.id).name} is locked. Unlock it in the Objects list to draw on it.`);
      return null;
    }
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
  const tool = drawTool(); // kept, should the tool change while the drag goes on
  const revolve = state.revolve;
  const surface = revolve ? { plane: revolve.plane, host: null } : drawSurface(start);
  let a = surface && planeUV(surface.plane, start);
  if (!a) return idleGesture();
  const { plane, host } = surface;
  // Beside the Revolve axis the shape is the outline: drawn on the side it is begun on, above the
  // bed, and a point this close to the axis is on it.
  const px = view.wpp(V(G.fromPlane(plane, ...a)));
  const side = a[0] < 0 ? -1 : 1;
  const beside = ([u, v]) => [side * u < 10 * px ? 0 : side * u, Math.max(0, v)];
  if (revolve) a = beside(a);
  // A circle or ellipse started close to a center on the face starts on it, whatever the snap.
  let centered = false;
  if ((tool === 'circle' || tool === 'ellipse') && host != null) {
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
  // A rectangle is a square, and an ellipse a circle, while Shift is held, or, by touch, when the
  // finger rests before it moves off. Shift pressed or let go without moving redraws it.
  let shift = false;
  let held = false;
  let wandered = 0;
  let gesture = null;
  const even = tool === 'rect' || tool === 'ellipse';
  const holdTimer = even && touch ? setTimeout(() => {
    if (wandered >= 9) return;
    held = true;
    gesture.move(at);
  }, HOLD_MS) : 0;
  const onKey = (event) => {
    if (event.key !== 'Shift' || shift === event.shiftKey) return;
    shift = event.shiftKey;
    if (at !== start || profile) gesture.move(at);
  };
  if (even) {
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
  }
  gesture = {
    type: 'draw',
    move(pos, event) {
      if (event) shift = event.shiftKey;
      wandered = Math.max(wandered, Math.hypot(pos.x - start.x, pos.y - start.y));
      let b = planeUV(plane, pos);
      if (!b) return;
      if (even && (shift || held)) {
        const side = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
        b = [a[0] + (b[0] < a[0] ? -side : side), a[1] + (b[1] < a[1] ? -side : side)];
      }
      if (revolve) b = beside(b);
      at = pos;
      if (tool === 'rect') {
        const w = Math.abs(b[0] - a[0]);
        const height = Math.abs(b[1] - a[1]);
        profile = w > 0 && height > 0 ? { kind: 'rect', cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, w, h: height } : null;
      } else if (tool === 'ellipse') {
        // Dragged from the center to a corner of the box around it.
        const r = G.snapTo(Math.abs(b[0] - a[0]), state.snap);
        const ry = G.snapTo(Math.abs(b[1] - a[1]), state.snap);
        profile = r > 0 && ry > 0 ? { kind: 'circle', cx: a[0], cy: a[1], r, ...(ry === r ? {} : { ry }) } : null;
      } else {
        const r = G.snapTo(Math.hypot(b[0] - a[0], b[1] - a[1]), state.snap);
        profile = r > 0 ? { kind: 'circle', cx: a[0], cy: a[1], r } : null;
      }
      if (profile && revolve) {
        profile = G.axisShape(profile);
        const { pts, bulges } = G.spunOutline(profile);
        view.setDraft({ plane, profile: { kind: 'path', pts: G.mixedPoints(pts, [], bulges, false) }, mirror: true });
      } else view.setDraft(profile ? { plane, profile } : null);
      // A resting Apple Pencil keeps sending moves, from pressure changes and the slightest drift,
      // so the hold's label stays until the pencil or finger really moves off.
      const label = held && wandered < 9 ? (tool === 'rect' ? 'Square' : 'Circle')
        : profile ? `${G.profileLabel(profile)}${centered ? ' · centered' : ''}` : null;
      setLabel(label, () => ({ x: at.x, y: at.y - 34 }));
    },
    end() {
      this.cancel();
      if (!profile) return;
      addSketch(plane, profile, host, revolve ? { axis: true } : {});
    },
    cancel() {
      clearTimeout(holdTimer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      view.setDraft(null);
      setLabel(null);
    }
  };
  return gesture;
}

let strokeEnded = -Infinity; // when the last stroke ended
const HOLD_MS = 400; // how long a stroke rests at its end before it is taken as a line or an arc

// ---------- Outlines drawn a section at a time ----------

// The Polygon, Freehand and Revolve tools build an outline (state.poly) a section at a time: a tap
// places a corner, and a stroke is a freehand curve or, held at its end, a straight side or an
// arc. pts are its points; bulges[i] is how far the side from point i to the next bows out at its
// middle, to the right of the way along it; runs are the [first, last] points of each curve; marks
// are how many points there were before each section, so that the last can be taken back. Beside
// the Revolve axis the points are [distance from the axis, height].
const newOutline = ({ plane, host }) => ({ plane, host, pts: [], bulges: [], runs: [], marks: [], revolve: Boolean(state.revolve) });
const polyBulge = (poly, i) => poly.bulges[i] || 0;
const polyOutline = (poly) => G.mixedPoints(poly.pts, poly.runs, poly.bulges, false);
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// How far on the screen a point of an outline is from the pointer, in pixels: what the eye judges
// by, however the drawing plane is tilted. Beside the Revolve axis its mirror image counts too.
function pointAway(plane, mirrored, p, pos) {
  return Math.min(...(mirrored ? [p, [-p[0], p[1]]] : [p]).map((q) => {
    const at = view.toScreen(V(G.fromPlane(plane, ...q)));
    return Math.hypot(at.x - pos.x, at.y - pos.y);
  }));
}

// Adds a section from the outline's last point: { from, to, bulge } a straight side or an arc, or
// { pts } a curve. One that begins apart from the last point is joined on by a straight side.
// closes: it ends on the outline's first point, which is not put in again.
function addSection(poly, section, closes = false) {
  const { pts } = poly;
  const from = section.pts ? section.pts[0] : section.from;
  poly.marks.push(pts.length);
  const tail = pts[pts.length - 1];
  if (!tail || gap(tail, from) > 1e-9) pts.push(from.slice());
  const at = pts.length - 1;
  if (section.pts) {
    pts.push(...section.pts.slice(1, closes ? -1 : undefined).map((p) => p.slice()));
    poly.runs.push([at, closes ? pts.length : pts.length - 1]);
  } else {
    if (section.bulge) poly.bulges[at] = section.bulge;
    if (!closes) pts.push(section.to.slice());
  }
}

// A stroke with the Freehand or Revolve tool: one section of the outline. Left as drawn, it is a
// freehand curve. Rested at its end for a moment, it becomes a straight side or an arc, whichever
// it is nearer; until the pointer lifts, moving it then moves the end of a straight side, or
// bends an arc more or less.
function strokeGesture(start, touch) {
  const revolve = state.revolve;
  const poly = state.poly;
  const surface = poly || (revolve ? { plane: revolve.plane, host: null } : drawSurface(start));
  const begun = surface && planeRaw(surface.plane, start);
  if (!begun) return idleGesture();
  const { plane } = surface;
  const px = view.wpp(V(G.fromPlane(plane, ...begun)));
  const step = STROKE_STEP * px;
  const reach = touch ? 22 : 12; // pixels
  const near = 10 * px; // an end drawn this close to the Revolve axis is meant to touch it
  const snapped = (p) => [G.snapTo(p[0], state.snap), G.snapTo(p[1], state.snap)];
  const head = poly ? poly.pts[0] : null;
  const tail = poly ? poly.pts[poly.pts.length - 1] : null;
  // Beside the axis a stroke is taken to the side most of it is drawn on.
  const beside = (p, side) => (revolve ? [side * p[0], Math.max(0, p[1])] : p);
  const sideDrawn = (pts) => (revolve && pts.reduce((sum, p) => sum + p[0], 0) < 0 ? -1 : 1);
  // A stroke begun on the outline's last point goes on from it.
  const away = (p, pos) => pointAway(plane, Boolean(revolve), p, pos);
  const joined = Boolean(tail) && away(tail, start) <= reach;
  const raw = [!joined ? begun : revolve ? [(begun[0] < 0 ? -1 : 1) * tail[0], tail[1]] : tail];
  const screen = [[start.x, start.y]];
  let shape = null; // once held: { a, b, chord, right, arc, bulge, bend, grab }, on the drawing plane, and held, on the screen
  let last = start;
  let anchor = start;
  let pause = 0;
  // Whether a section that starts on the outline's last point (on) and ends where the pointer is
  // closes the outline: it ends on the first point.
  const closesAt = (pos, on) => Boolean(head) && poly.pts.length + (on ? 0 : 1) >= 2 && away(head, pos) <= reach && (!revolve || head[0] > 0);

  // The held stroke as a section of the outline.
  const shapeSection = () => {
    // An arc is on the side it was drawn on, wherever its two ends are; a line, where its ends are now.
    const side = sideDrawn(shape.arc ? raw : [shape.a, shape.b]);
    let from = joined ? tail : beside(shape.a, side);
    let to = beside(shape.b, side);
    let bulge = side * shape.bend;
    if (revolve) {
      // A side drawn across the axis ends on it.
      const onAxis = (p, q) => (p[0] >= 0 ? p : q[0] > 0 ? axisCrossing(p, q) : [0, p[1]]);
      [from, to] = [onAxis(from, to), onAxis(to, from)];
      if (!joined && from[0] < near) from = [0, from[1]];
      if (to[0] < near) to = [0, to[1]];
    }
    const closes = closesAt(shape.arc ? shape.held : last, joined);
    if (closes) to = head;
    if (revolve) bulge = G.bulgeBeside(from, to, bulge);
    return { from, to, bulge, closes };
  };
  const show = () => {
    let ink = revolve ? raw.map(([u, v]) => [Math.abs(u), Math.max(0, v)]) : raw;
    let text = null;
    if (shape) {
      const { from, to, bulge } = shapeSection();
      const arc = G.arcOf(from, to, bulge);
      ink = [...G.sidePoints(from, to, bulge), to];
      text = arc ? `R ${U.length(arc.radius)}` : `${U.length(gap(from, to))}`;
    }
    view.setDraft({ plane, profile: { kind: 'path', pts: [...(poly ? polyOutline(poly) : []), ...ink], dot: px * (poly ? 7 : 5) }, mirror: Boolean(revolve) });
    setLabel(text, () => ({ x: last.x, y: last.y - 34 }));
  };
  const adjust = (at) => {
    if (shape.arc) {
      const drag = (at[0] - shape.grab[0]) * shape.right[0] + (at[1] - shape.grab[1]) * shape.right[1];
      const bend = Math.max(-shape.chord / 2, Math.min(shape.chord / 2, G.snapTo(shape.bulge + drag, state.snap)));
      // Dragged nearly flat, the curve clicks to a straight side.
      shape.bend = Math.abs(bend) < Math.max(8 * px, shape.chord * 0.04) ? 0 : bend;
    } else shape.b = snapped(at);
    show();
  };
  const hold = () => {
    // Told apart on the screen, where the stroke is seen, however the drawing plane is tilted.
    const fit = G.strokeShape(screen, 1);
    if (!fit) return;
    const grab = raw[raw.length - 1];
    const a = joined ? raw[0] : snapped(raw[0]);
    const b = snapped(grab);
    const chord = gap(a, b);
    if (!chord) return;
    const bulge = fit.bulge ? G.fitArc(raw).bulge : 0;
    shape = { a, b, chord, right: [(b[1] - a[1]) / chord, -(b[0] - a[0]) / chord], arc: Boolean(bulge), bulge, bend: 0, grab, held: last };
    adjust(grab);
  };
  const stop = () => {
    clearTimeout(pause);
    view.setDraft(null);
    setLabel(null);
  };
  // The stroke left as drawn, as a section; null where it was dealt with otherwise.
  const curveSection = () => {
    const line = (pts) => (gap(pts[0], pts[pts.length - 1]) < 8 * px ? null : { from: pts[0], to: pts[pts.length - 1], bulge: 0 });
    if (!revolve) {
      // A loop drawn in one stroke, where no outline is begun, is a shape at once.
      const lone = !poly || (poly.pts.length === 1 && joined);
      const round = lone && G.pathLength(screen) > 6 * reach && away(raw[0], last) <= reach; // it ends where it began
      const loop = lone && (G.trimLoop(raw, Math.max(1.5 * step, reach * px)) || (round && raw));
      if (loop) return void freeLoop(surface, loop, px);
      const pts = G.tidyStroke(raw, false, step);
      if (!pts) return line(raw);
      if (joined) pts[0] = tail;
      const closes = closesAt(last, joined);
      return { pts: closes ? G.endAt(pts, head) : pts, closes };
    }
    const side = sideDrawn(raw);
    const all = raw.map((p) => [side * p[0], Math.max(0, p[1])]);
    if (!poly) {
      // A loop clear of the axis is a shape at once, which makes a ring.
      const loop = G.trimLoop(all, 1.5 * step);
      if (loop && loop.every((p) => p[0] > 0)) return void freeLoop(surface, loop, px);
    }
    const stretch = besideAxis(all);
    if (stretch.length < 2) return void toast('Draw half the outline of the solid beside the axis.');
    const pts = G.tidyStroke(stretch, false, step);
    if (!pts) return line(stretch);
    const on = Boolean(tail) && gap(pts[0], tail) <= reach * px;
    if (on) pts[0] = tail;
    else if (pts[0][0] < near) pts[0] = [0, pts[0][1]];
    let end = pts[pts.length - 1];
    if (end[0] < near) end = [0, end[1]];
    const closes = closesAt(last, on) && gap(end, head) <= 2 * reach * px;
    return { pts: G.endAt(pts, closes ? head : end), closes };
  };
  return {
    type: 'draw',
    move(pos) {
      if (Math.hypot(pos.x - last.x, pos.y - last.y) < 2) return;
      const next = planeRaw(plane, pos);
      if (!next) return;
      last = pos;
      if (shape) return adjust(next);
      raw.push(next);
      screen.push([pos.x, pos.y]);
      if (Math.hypot(pos.x - anchor.x, pos.y - anchor.y) > 4) {
        anchor = pos;
        clearTimeout(pause);
        pause = setTimeout(hold, HOLD_MS);
      }
      show();
    },
    end() {
      stop();
      strokeEnded = performance.now();
      // A stroke that went nowhere is a tap.
      if (!shape && G.pathLength(screen) < 24) return void polyTap(start, touch);
      let section = shape ? shapeSection() : curveSection();
      if (section && !section.pts && !section.bulge && gap(section.from, section.to) < 4 * px) section = null;
      const outline = poly || newOutline(surface);
      if (section && revolve && outline.pts.length + (section.pts ? section.pts.length : 1) > 500) {
        toast('The outline has too many points. Revolve it, or clear some sections.');
        section = null;
      }
      if (!section) return void polyDraft(null);
      addSection(outline, section, section.closes);
      state.poly = outline;
      const { pts } = outline;
      // An outline from the axis that a section brings back to it is done: the axis closes it.
      const spun = revolve && !section.closes && pts[0][0] === 0 && pts[pts.length - 1][0] === 0 && (pts.length > 2 || outline.bulges.some(Boolean));
      if (section.closes || spun) {
        // A section that cannot close the outline is taken back.
        if (!polyClose(section.closes)) polyBack();
        return undefined;
      }
      polyDraft(null);
      updateChrome();
      return undefined;
    },
    cancel() {
      stop();
      polyDraft(null);
    }
  };
}

// A loop drawn in one freehand stroke: a shape with one smooth side.
function freeLoop({ plane, host }, loop, px) {
  const pts = G.tidyStroke(loop, true, STROKE_STEP * px);
  const area = pts ? G.polygonArea(pts) : 0;
  if (Math.abs(area) < (20 * px) ** 2) return toast('Draw a larger outline.');
  if (G.crossesItself(pts)) return toast('The outline crosses itself.');
  return addSketch(plane, { kind: 'free', pts: area > 0 ? pts : pts.reverse() }, host, state.revolve ? { axis: true } : {});
}

// Where the line through a and b, on either side of the Revolve axis, meets it.
function axisCrossing(a, b) {
  return [0, a[1] + ((b[1] - a[1]) * a[0]) / (a[0] - b[0])];
}

// The longest stretch of an outline on the drawing side of the axis. Where the stroke runs across
// the axis, the stretch ends on it.
function besideAxis(pts) {
  let best = [];
  let stretch = [];
  pts.forEach((p, i) => {
    const before = pts[i - 1];
    if (p[0] > 0) {
      if (before && before[0] <= 0) stretch.push(axisCrossing(before, p));
      stretch.push(p);
      return;
    }
    if (before && before[0] > 0) stretch.push(axisCrossing(before, p));
    if (stretch.length > best.length) best = stretch;
    stretch = [];
  });
  return stretch.length > best.length ? stretch : best;
}

// A corner placed by a tap: on the bed or a face, or beside the Revolve axis.
function polyPoint(poly, pos, snapped = true) {
  const at = snapped ? planeUV(poly.plane, pos) : planeRaw(poly.plane, pos);
  return at && poly.revolve ? [Math.abs(at[0]), Math.max(0, at[1])] : at;
}

function polyDraft(hover) {
  const poly = state.poly;
  if (!poly) return;
  const pts = hover ? [...polyOutline(poly), hover] : polyOutline(poly);
  const first = V(G.fromPlane(poly.plane, ...poly.pts[0]));
  view.setDraft({ plane: poly.plane, profile: { kind: 'path', pts, dot: view.wpp(first) * 7 }, mirror: poly.revolve });
}

function polyTap(pos, touch) {
  let poly = state.poly;
  if (!poly) {
    const surface = state.revolve ? { plane: state.revolve.plane, host: null } : drawSurface(pos);
    if (!surface) return;
    poly = newOutline(surface);
  }
  const uv = polyPoint(poly, pos);
  const at = polyPoint(poly, pos, false);
  if (!uv || !at) return;
  // The outline begins with its first corner: a tap too far off to place one starts nothing.
  state.poly = poly;
  const near = (p) => pointAway(poly.plane, poly.revolve, p, pos) < (touch ? 22 : 12);
  const count = poly.pts.length;
  // Two points can already bound a shape where the side between them is curved.
  const curved = poly.bulges.some(Boolean) || poly.runs.length > 0;
  // Tapping the first corner closes the shape.
  if (count >= (curved && !poly.revolve ? 2 : 3) && near(poly.pts[0])) return void polyClose(true);
  const last = poly.pts[count - 1];
  // Tapping the last corner again finishes, as a double tap does: easy to reach with a finger.
  if (count >= (curved || poly.revolve ? 2 : 3) && near(last)) return void polyClose();
  if (!last || last[0] !== uv[0] || last[1] !== uv[1]) {
    poly.marks.push(count);
    poly.pts.push(uv);
  }
  polyDraft(null);
  updateChrome();
}

// Closes the outline into a drawing; returns whether it could. Beside the Revolve axis an outline
// that does not end on its first point (ring false) is joined to the axis and closed along it,
// and spin then revolves the drawing at once.
function polyClose(ring = false, spin = false) {
  const poly = state.poly;
  if (!poly) return false;
  const open = poly.revolve && !ring;
  if (open && poly.pts.length < 2) return false;
  const { pts, runs, bulges } = open ? G.joinedToAxis(poly) : { pts: poly.pts, runs: poly.runs, bulges: poly.pts.map((_, i) => polyBulge(poly, i)) };
  const bent = bulges.some(Boolean);
  const curved = runs.length > 0;
  const made = (loop) => ({ kind: curved ? 'free' : 'poly', pts: loop.pts, ...(curved ? { runs: loop.runs } : {}), ...(bent ? { bulges: loop.bulges } : {}) });
  let profile = made({ pts, runs, bulges });
  const outline = pts.length >= (bent || curved ? 2 : 3) ? G.outline2d(profile) : [];
  const area = outline.length >= 3 ? G.polygonArea(outline) : 0;
  const refuse = (text) => {
    toast(text);
    return false;
  };
  if (Math.abs(area) < 1e-6) return refuse(poly.revolve ? 'Draw half the outline of the solid beside the axis.' : curved ? 'Draw more of the outline before closing it.' : 'A shape needs at least three corners.');
  if (G.crossesItself(outline)) return refuse('The outline crosses itself.');
  // Kept counterclockwise.
  if (area < 0) profile = made(G.reversedLoop(profile));
  // The outline goes at once, so a second tap or key cannot close it twice.
  state.poly = null;
  view.setDraft(null);
  addSketch(poly.plane, profile, poly.host, poly.revolve ? { axis: true } : {});
  if (spin) revolveSketch();
  return true;
}

// The Clear last button, Backspace or a right-click: the last section goes, a corner or a whole
// stroke with the side that joined it on. With the first one gone, the drawing starts afresh.
function polyBack() {
  const poly = state.poly;
  if (!poly) return;
  const n = Math.max(0, poly.marks.length ? poly.marks.pop() : poly.pts.length - 1);
  poly.pts.length = n;
  poly.runs = poly.runs.filter((run) => run[1] < n);
  poly.bulges.length = Math.max(0, n - 1);
  if (n) polyDraft(null);
  else setTool(state.tool);
  updateChrome();
}

// The side of the polygon in progress under the pointer, if any: a drag on it bends it.
function polySideAt(pos, touch) {
  const poly = state.poly;
  const at = poly && polyPoint(poly, pos, false);
  if (!at) return -1;
  const reach = (touch ? 18 : 10) * view.wpp(V(G.fromPlane(poly.plane, ...at)));
  let best = -1;
  let nearest = reach;
  for (let i = 0; i + 1 < poly.pts.length; i++) {
    const side = [...G.sidePoints(poly.pts[i], poly.pts[i + 1], polyBulge(poly, i)), poly.pts[i + 1]];
    for (let k = 0; k + 1 < side.length; k++) {
      const [a, b] = [side[k], side[k + 1]];
      const length2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
      const t = length2 ? Math.max(0, Math.min(1, ((at[0] - a[0]) * (b[0] - a[0]) + (at[1] - a[1]) * (b[1] - a[1])) / length2)) : 0;
      const d = Math.hypot(at[0] - a[0] - t * (b[0] - a[0]), at[1] - a[1] - t * (b[1] - a[1]));
      if (d < nearest) {
        nearest = d;
        best = i;
      }
    }
  }
  return best;
}

// Dragging a side of the polygon in progress bends it into an arc through its two corners; back
// on the straight line between them, it is straight again. At most a half circle.
function bendGesture(i) {
  const poly = state.poly;
  const [a, b] = [poly.pts[i], poly.pts[i + 1]];
  const chord = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const right = [(b[1] - a[1]) / chord, -(b[0] - a[0]) / chord];
  const before = polyBulge(poly, i);
  const set = (bulge) => {
    poly.bulges[i] = bulge;
    polyDraft(null);
  };
  let at = null;
  return {
    type: 'draw',
    move(pos) {
      const to = polyPoint(poly, pos, false);
      if (!to) return;
      at = pos;
      const pull = (to[0] - (a[0] + b[0]) / 2) * right[0] + (to[1] - (a[1] + b[1]) / 2) * right[1];
      const half = Math.max(-chord / 2, Math.min(chord / 2, G.snapTo(pull, state.snap)));
      const bulge = poly.revolve ? G.bulgeBeside(a, b, half) : half;
      set(bulge);
      const arc = G.arcOf(a, b, bulge);
      setLabel(arc ? `R ${U.length(arc.radius)}` : 'Straight', () => ({ x: at.x, y: at.y - 34 }));
    },
    end() {
      setLabel(null);
    },
    cancel() {
      setLabel(null);
      set(before);
    }
  };
}

// ---------- Pointer gestures ----------

const pointers = new Map();
const pointerKinds = new Map(); // pointer id: 'mouse', 'touch' or 'pen'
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
      moved ||= Math.hypot(pos.x - start.x, pos.y - start.y) >= TAP_SLOP;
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
  const c0 = G.sketchCenter(sketch);
  const host = sketch.host != null && body(sketch.host);
  // Beside the Revolve axis a drawing stays on its side of the axis and above the bed.
  // (A shape with an outline of its own is measured by it, as its From axis field is.)
  const own = sketch.axis ? G.outline2d(sketch.profile) : [];
  const low = sketch.axis ? G.box2d(own.length ? own : G.rimOf(sketch)).slice(0, 2).map((value) => -Math.max(0, value)) : [-Infinity, -Infinity];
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
    knobDraft = null;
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
        return Math.max(low[i], G.snapTo(raw[i], state.snap));
      });
      knobDraft = shiftedSketch(sketch, offset);
      view.setSketches(shownSketches().map((k) => (k.id === sketch.id ? knobDraft : k)), [sketch.id]);
      updateHandles();
      const note = locked[0] && locked[1] ? ' (centered)' : locked[0] || locked[1] ? ' (center line)' : '';
      setLabel(`${U.len(offset[0])}, ${U.length(offset[1])}${note}`, () => ({ x: at.x, y: at.y - 40 }));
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

// Dragging the shape in focus within a combined drawing slides that shape alone, in Snap steps;
// the drawing is worked out again when it is let go.
function partDragGesture(sketch, i, start) {
  const from = planeRaw(sketch.plane, start);
  if (!from) return orbitGesture(start, false);
  const f = sketch.profile.parts[i].profile;
  // Beside the Revolve axis a shape stays on its side of the axis and above the bed.
  const low = sketch.axis ? G.box2d(G.outline2d(f)).slice(0, 2).map((value) => -Math.max(0, value)) : [-Infinity, -Infinity];
  let offset = [0, 0];
  let at = null;
  cursor('dragging');
  const stop = () => {
    knobDraft = null;
    view.setDraft(null);
    setLabel(null);
    cursor('');
  };
  return {
    type: 'drag',
    move(pos) {
      const to = planeRaw(sketch.plane, pos);
      if (!to) return;
      at = pos;
      offset = [0, 1].map((c) => Math.max(low[c], G.snapTo(to[c] - from[c], state.snap)));
      const moved = G.movedProfile(f, offset);
      view.setDraft({ plane: sketch.plane, profile: moved });
      knobDraft = withProfile(sketch, i, moved);
      updateHandles();
      setLabel(`${U.len(offset[0])}, ${U.length(offset[1])}`, () => ({ x: at.x, y: at.y - 40 }));
    },
    end() {
      stop();
      if (offset[0] || offset[1]) slideProfile(sketch.id, i, offset);
      else updateHandles();
    },
    cancel() {
      stop();
      updateHandles();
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
      showPreview(ids, translation(dx, dy, 0));
      updateHandles();
      setLabel(`${U.len(dx)}, ${U.length(dy)}`, () => ({ x: at.x, y: at.y - 40 }));
    },
    end() {
      stop();
      transformBodies(ids, translation(dx, dy, 0));
    },
    cancel() {
      stop();
      endPreview();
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
      showPreview(ids, translation(dir.x * d, dir.y * d, dir.z * d));
      updateHandles();
      setLabel(`${U.length(d)}`);
    },
    end() {
      stop();
      transformBodies(ids, translation(dir.x * d, dir.y * d, dir.z * d));
    },
    cancel() {
      stop();
      endPreview();
    }
  };
}

// A turn dragged on the model goes in whole degrees, or in 5° steps while Shift is held, and
// catches on every 45° (0°, 45°, 90°, 180° and so on) from 6° away.
const TURN_KEY = 45;
const TURN_CATCH = 6;
function turnStep(raw, coarse) {
  const key = Math.round(raw / TURN_KEY) * TURN_KEY;
  return Math.abs(raw - key) <= TURN_CATCH ? key : G.snapTo(raw, coarse ? 5 : 1);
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
  let coarse = false;
  handles.setActive(handle.id);
  const stop = () => {
    handles.setActive(null);
    setLabel(null);
  };
  const show = () => {
    angle = turnStep((swept * facing * 180) / Math.PI, coarse);
    showPreview(ids, turnAbout(center, axis, angle));
    setLabel(`${G.fmt(angle)}°`);
  };
  return {
    type: 'handle',
    move(pos, event) {
      const now = Math.atan2(middle.y - pos.y, pos.x - middle.x);
      swept += Math.atan2(Math.sin(now - previous), Math.cos(now - previous));
      previous = now;
      coarse = Boolean(event && event.shiftKey);
      show();
    },
    // Pressing or letting go of Shift mid-turn changes the step at once.
    shiftKey(held) {
      coarse = held;
      show();
    },
    end() {
      stop();
      transformBodies(ids, turnAbout(center, axis, angle));
    },
    cancel() {
      stop();
      endPreview();
    }
  };
}

// The orange arrow: pull a face or a drawing, or round the selected edges.
function opGesture(handle, start) {
  const live = beginLive();
  if (!live) return idleGesture();
  const before = live.steps.value;
  const rounding = state.sel.type === 'edges';
  const stepSize = rounding && state.snap ? Math.min(state.snap, 0.5) : state.snap;
  const from = axisParam(view.ray(start.x, start.y), handle.base, handle.dir);
  let value = before;
  handles.setActive('op');
  return {
    type: 'handle',
    move(pos) {
      if (state.live !== live) return;
      const now = from == null ? null : axisParam(view.ray(pos.x, pos.y), handle.base, handle.dir);
      if (now == null) return;
      let next = G.snapTo(before + now - from, stepSize);
      if (rounding) next = Math.max(0, next);
      if (next === value) return;
      value = next;
      const stop = pullStop(live, next);
      setLabel(stopText(stop, live, value), null, stop.thin);
      liveSet(live, value, true);
    },
    end() {
      handles.setActive(null);
      if (state.live !== live) return setLabel(null);
      liveCommit().then(() => setLabel(null));
    },
    cancel() {
      handles.setActive(null);
      setLabel(null);
      if (state.live !== live) return;
      liveSet(live, before);
      liveCommit();
    }
  };
}

// A press becomes a drag only once it moves, so a tap on a handle still reaches the face or edge
// under it.
function startGesture(pos, event) {
  const touch = event.pointerType !== 'mouse'; // a finger or a pen: wider reach than a mouse pointer
  view.setHover(null);
  hoverKey = '';
  // With Pencil only, a finger never draws: its drag turns the view and its tap only selects.
  if (pencilOnly && event.pointerType === 'touch') return { type: 'pending', start: pos, touch, shift: false, finger: true };
  if (['rect', 'circle', 'ellipse'].includes(drawTool())) return drawGesture(pos, touch);
  const selecting = state.tool === 'select';
  const rulerEnd = (selecting || (state.tool === 'ruler' && !state.ruler)) && !state.cut ? rulerEndAt(pos, touch) : null;
  const handle = selecting ? handles.pick(pos.x, pos.y, touch) : null;
  const sectionFrame = !rulerEnd && !handle && !event.shiftKey ? sectionFrameAt(pos, touch) : null;
  return { type: 'pending', start: pos, touch, shift: event.shiftKey, rulerEnd, handle, sectionFrame, pivot: selecting && handles.onPivot(pos.x, pos.y, touch) };
}

// A press that has started to move: drag the handle under it, slide the selected object, or look
// around.
function promote(pending) {
  if (pending.finger) return orbitGesture(pending.start, false);
  if (pending.rulerEnd) return rulerEndGesture(pending);
  if (pending.sectionFrame) return sectionDragGesture(pending.sectionFrame, pending.start);
  const handle = pending.handle;
  if (handle && handle.id === 'cut-plane') return cutPlaneGesture(handle, pending.start);
  if (handle && handle.id === 'dome-top') return domeTopGesture();
  if (handle && handle.id === 'scale') return cornerGesture(handle);
  if (handle && handle.kind === 'knob') return handle.id.startsWith('cut-') ? cutEndGesture(handle.id.slice(-1)) : knobGesture(handle);
  if (handle) return handle.id === 'op' ? opGesture(handle, pending.start) : handle.kind === 'turn' ? rotateGesture(handle, pending.start) : moveGesture(handle, pending.start);
  // While a cut is set up, a drag draws or moves its line, or else looks around.
  if (state.cut) return (!pending.shift && cutLineGesture(pending)) || orbitGesture(pending.start, pending.shift);
  // With the Ruler, a drag from the model draws the measurement.
  if (state.tool === 'ruler' && !pending.shift) {
    const ruler = rulerDragGesture(pending);
    if (ruler) return ruler;
  }
  // With the Freehand tool, and beside the Revolve axis, a drag draws a section of the outline.
  const tool = drawTool();
  if ((tool === 'free' || tool === 'revolve') && !pending.shift) return strokeGesture(pending.start, pending.touch);
  if (tool === 'poly' && !pending.shift) {
    const side = polySideAt(pending.start, pending.touch);
    if (side >= 0) return bendGesture(side);
  }
  if (state.tool === 'select' && !pending.shift && state.sel.type === 'bodies') {
    const hit = view.pick(pending.start.x, pending.start.y);
    if (hit && state.sel.ids.includes(hit.id)) return bodyDragGesture(hit);
    // The ball where the arrows meet slides the selection too, where no part of it is under the
    // ball: in the hole of a ring, or between several objects.
    if (pending.pivot) return bodyDragGesture({ point: centerOf(state.sel.ids) });
  }
  if (state.tool === 'select' && !pending.shift && state.sel.type === 'sketch' && liveValue() === 0) {
    const k = state.sel.part != null ? sketchOf(state.sel.id) : null;
    if (k && partAt(k, pending.start) === state.sel.part) return partDragGesture(k, state.sel.part, pending.start);
    const hit = view.pickSketch(pending.start.x, pending.start.y);
    if (hit && hit.id === state.sel.id) return sketchDragGesture(pending.start, pending.touch);
  }
  return orbitGesture(pending.start, pending.shift);
}

// The section's frame, where a press near it grabs it: { point } on the frame, or null. A tool
// that draws keeps its presses. While a cut is set up, its own grip and line come first.
function sectionFrameAt(pos, touch) {
  if (!state.section || state.poly || !['select', 'ruler'].includes(drawTool()) || state.ruler) return null;
  return view.pickSectionFrame(pos.x, pos.y, touch ? 24 : 10);
}

// Dragging the grip of a cut across an axis slides the cut along it, within the object.
function cutPlaneGesture(handle, start) {
  const c = state.cut;
  const at0 = c.at;
  const origin = handle.origin.clone();
  const from = axisParam(view.ray(start.x, start.y), origin, handle.dir);
  handles.setActive(handle.id);
  const stop = () => {
    handles.setActive(null);
    setLabel(null);
  };
  return {
    type: 'handle',
    move(pos) {
      const now = from == null ? null : axisParam(view.ray(pos.x, pos.y), origin, handle.dir);
      const b = cutTarget();
      if (now == null || !b || state.cut !== c) return;
      const box = meshOf(b).bbox;
      c.at = Math.max(box[c.axis], Math.min(box[c.axis + 3], G.snapTo(at0 + now - from, state.snap)));
      showCut();
      cutSync();
      updateHandles();
      setLabel(`${'XYZ'[c.axis]} ${U.length(c.at)}`, () => ({ x: pos.x, y: pos.y - 40 }));
    },
    end: stop,
    // A drag given up (a second finger, say) puts the cut back where it was.
    cancel() {
      stop();
      if (state.cut !== c || c.at === at0) return;
      c.at = at0;
      showCut();
      cutSync();
      updateHandles();
    }
  };
}

// Dragging the section's frame slides the cut along its axis, within the model.
function sectionDragGesture(grab, start) {
  const { axis } = state.section;
  const at0 = state.section.at;
  const dir = [AXES.x, AXES.y, AXES.z][axis];
  const from = axisParam(view.ray(start.x, start.y), grab.point, dir);
  view.holdSectionFrame(true);
  cursor('dragging');
  const stop = () => {
    view.holdSectionFrame(false);
    setLabel(null);
    cursor('');
  };
  return {
    type: 'drag',
    move(pos) {
      const now = from == null ? null : axisParam(view.ray(pos.x, pos.y), grab.point, dir);
      if (now == null || !state.section) return;
      const box = modelBox();
      if (!box) return;
      const at = Math.max(box[axis], Math.min(box[axis + 3], G.snapTo(at0 + now - from, 0.5)));
      if (at !== state.section.at) {
        state.section.at = at;
        syncSection();
      }
      setLabel(`${'XYZ'[axis]} ${U.length(at)}`, () => ({ x: pos.x, y: pos.y - 40 }));
    },
    end: stop,
    cancel() {
      stop();
      if (!state.section || state.section.axis !== axis || state.section.at === at0) return;
      state.section.at = at0;
      syncSection();
    }
  };
}

function cancelGesture() {
  if (gesture && gesture.cancel) gesture.cancel();
  gesture = null;
}

canvas.addEventListener('pointerdown', (event) => {
  canvas.dataset.pointerFocus = '';
  if (!state.ready) return;
  // A pen draws alone: a palm resting on the screen neither joins it as a pinch nor draws before it.
  const pen = (id) => pointerKinds.get(id) === 'pen';
  if (event.pointerType === 'touch' && [...pointers.keys()].some(pen)) return;
  if (event.pointerType === 'pen' && pointers.size) {
    cancelGesture();
    pointers.clear();
  }
  pointerKinds.set(event.pointerId, event.pointerType);
  if (event.pointerType === 'pen' && !penSeen) {
    penSeen = true;
    store(PEN_SEEN_KEY, true);
  }
  // Capture keeps a drag alive outside the canvas. It can be refused (a pointer that is already
  // gone), and the drag then simply ends at the canvas edge.
  try { canvas.setPointerCapture(event.pointerId); } catch { /* not captured */ }
  const pos = local(event);
  pointers.set(event.pointerId, pos);
  if (pointers.size === 2) {
    cancelGesture();
    gesture = pinchGesture();
  } else if (pointers.size === 1) {
    // A right-click takes back the last section of the outline being drawn, or lets go of a
    // measurement not yet finished and puts the Measurement tool down; a right drag pans, as always.
    const back = event.button !== 2 ? null : state.poly ? polyBack : state.tool === 'ruler' && state.ruler ? () => setTool('select') : null;
    gesture = event.pointerType === 'mouse' && event.button !== 0 ? orbitGesture(pos, true, back) : startGesture(pos, event);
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
  gesture.move(pos, event);
});

function release(event, cancelled) {
  pointerKinds.delete(event.pointerId);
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
  if (done.type === 'pending') tap(done.start, done.touch, done.shift, done.finger);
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
  if (!gesture) view.holdSectionFrame(false);
  // Nor does the side to the next corner follow the pointer off the model, to the Revolve button.
  polyDraft(null);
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
  const overRuler = (state.tool === 'select' || (state.tool === 'ruler' && !state.ruler)) && !state.cut;
  const overFrame = !(overRuler && rulerEndAt(hoverPos, false)) && !(state.tool === 'select' && handles.pick(x, y, false)) && Boolean(sectionFrameAt(hoverPos, false));
  view.holdSectionFrame(overFrame);
  if (overFrame) {
    shape = 'grab';
    if (rulerShown) rulerHover(null);
  } else if (overRuler && rulerEndAt(hoverPos, false)) {
    shape = 'grab';
    if (rulerShown) rulerHover(null);
  } else if (overRuler && rulerAt(hoverPos, false)) {
    shape = 'pointer';
    if (rulerShown) rulerHover(null);
  } else if (state.tool === 'select') {
    if (handles.pick(x, y, false)) shape = 'grab';
    else {
      const target = targetAt(x, y, false, state.multi);
      if (target.type === 'body') { key = `b${target.id}`; mark = { body: target.id }; }
      else if (target.type === 'face') { key = `f${body(target.id).key}:${target.hit.face}`; mark = { face: { payload: meshOf(body(target.id)), index: target.hit.face } }; }
      else if (target.type === 'edge') { key = `e${body(target.id).key}:${target.edge}`; mark = { edges: { payload: meshOf(body(target.id)), indices: [target.edge] } }; }
      if (!['none', 'locked', 'mesh'].includes(target.type)) shape = 'pointer';
      // The selected drawing can be dragged across its plane.
      if (target.type === 'sketch' && state.sel.type === 'sketch' && target.id === state.sel.id && liveValue() === 0) shape = 'grab';
      // A line to cut along is drawn on the selected face.
      const face = cutFace();
      if (face && target.type === 'face' && target.id === face.bodyId && target.hit.face === face.face) shape = 'draw';
    }
  } else if (state.poly) {
    polyDraft(polyPoint(state.poly, hoverPos));
    shape = 'draw';
  } else if (state.tool === 'ruler') {
    rulerHover(hoverPos);
    shape = 'draw';
  } else if (PICK_TOOLS.includes(state.tool)) {
    const hit = view.pick(x, y);
    if (hit && selectedIds().includes(hit.id)) { key = `f${body(hit.id).key}:${hit.face}`; mark = { face: { payload: meshOf(body(hit.id)), index: hit.face } }; shape = 'pointer'; }
  } else shape = 'draw';
  cursor(shape);
  if (key !== hoverKey) {
    hoverKey = key;
    view.setHover(mark);
  }
}

// ---------- Ruler ----------

// Measurements stay on the model until they are deleted: state.rulers holds them, as
// { id, a, b }, and state.rulerSel the one selected. state.ruler is the measurement being made.
let rulerCount = 0;
const savedRuler = (id) => state.rulers.find((r) => r.id === id) || null;
const apart = (p, q) => G.vec.len(G.vec.sub(p.p, q.p)) >= 1e-6;

// Each end on an object stays on it: end.spots holds where the end is on each shape the object
// has been, by key. A moved shape takes the place of the end on the shape it was moved from; a
// reshaped one keeps the end where it was while that is still on its surface. An end with no
// place on the object as it is now is out of date and shown faintly where it last was; a ruler
// on an object that is gone is not shown, and comes back with it on Undo.
function onSurface(mesh, p) {
  const { positions: at, indices } = mesh;
  const point = V(p);
  const tri = new THREE.Triangle();
  const near = new THREE.Vector3();
  const reach = 1e-3 + 1e-6 * Math.max(...mesh.bbox.map(Math.abs));
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3];
    let outside = false;
    for (let k = 0; k < 3 && !outside; k++) outside = Math.min(at[a + k], at[b + k], at[c + k]) - reach > p[k] || Math.max(at[a + k], at[b + k], at[c + k]) + reach < p[k];
    if (outside) continue;
    tri.a.fromArray(at, a);
    tri.b.fromArray(at, b);
    tri.c.fromArray(at, c);
    if (tri.closestPointToPoint(point, near).distanceTo(point) <= reach) return true;
  }
  return false;
}

function spotOn(end, key) {
  if (end.spots.has(key)) return end.spots.get(key);
  if (end.misses.has(key)) return null;
  // Through the moves between shapes, either way (Undo goes back to the shape moved from), to a
  // shape the end has a place on: m takes a point there to this shape.
  const seen = new Set([key]);
  const queue = [{ k: key, m: new THREE.Matrix4() }];
  for (let i = 0; i < queue.length; i++) {
    const { k, m } = queue[i];
    const was = end.spots.get(k);
    if (was) {
      const spot = { p: V(was.p).applyMatrix4(m).toArray(), n: was.n && V(was.n).transformDirection(m).toArray() };
      end.spots.set(key, spot);
      return spot;
    }
    const back = keyMoves.get(k);
    const ways = [...(back ? [{ k: back.from, m: m.clone().multiply(back.matrix) }] : []),
      ...(keyMovedTo.get(k) || []).map(({ to, matrix }) => ({ k: to, m: m.clone().multiply(matrix.clone().invert()) }))];
    for (const way of ways) {
      if (seen.has(way.k)) continue;
      seen.add(way.k);
      queue.push(way);
    }
  }
  const mesh = payloads.get(key);
  if (mesh && (end.free || onSurface(mesh, end.p))) {
    const spot = { p: end.p, n: end.n };
    end.spots.set(key, spot);
    return spot;
  }
  end.misses.add(key);
  return null;
}

// The object an end was put on, then those cut from it, and from them in turn.
function piecesOf(id) {
  const ids = [id];
  for (let i = 0; i < ids.length; i++) ids.push(...(pieces.get(ids[i]) || []));
  return ids.map(body).filter(Boolean);
}

// Puts each end of the measurements made where it is on its object now: end.on is the object
// it is on, which is one cut from the object it was put on when it lies on that piece.
function placeRulerEnds() {
  for (const r of state.rulers) {
    r.gone = false;
    for (const end of [r.a, r.b]) {
      if (end.bodyId == null) continue;
      const list = piecesOf(end.bodyId);
      if (!list.length) {
        r.gone = true;
        continue;
      }
      if (!end.spots) {
        end.spots = new Map([[list[0].key, { p: end.p, n: end.n }]]);
        end.misses = new Set();
      }
      const was = end.on;
      let spot = null;
      for (const b of list) {
        spot = spotOn(end, b.key);
        end.on = b.id;
        if (spot) break;
      }
      // An end on a hidden object is hidden with it.
      if (body(end.on)?.hidden) r.gone = true;
      // An end on a piece that has been deleted goes with it.
      if (!spot && was != null && !body(was)) {
        end.on = was;
        r.gone = true;
        continue;
      }
      end.stale = !spot;
      if (!spot) {
        end.on = list[0].id;
        continue;
      }
      end.p = spot.p;
      if (spot.n) end.n = spot.n;
    }
    r.stale = Boolean(r.a.stale || r.b.stale);
  }
}

// Where an end is shown: where it is, or where a drag has its object go.
function shownAt(end) {
  if (!state.previewM || end.on == null || !state.previewIds.includes(end.on)) return end.p;
  return V(end.p).applyMatrix4(state.previewM).toArray();
}
const shownRulers = () => state.rulers.filter((r) => !r.gone);

// A point is in sight when nothing of the model lies in front of it. at: where it is on the screen.
function inSight(p, at) {
  const front = view.pick(at.x, at.y);
  return !front || front.distance > view.camera.position.distanceTo(p) - (view.wpp(p) * 4 + 0.05);
}

// Where a ruler's end lands under (x, y): a corner, the middle of a straight edge or the center of
// a round one nearby; else the nearest point of an edge nearby; else the point of the face, or of
// the bed, under the pointer. { p: [x, y, z], kind, bodyId?, edge?, face? }, or null.
function rulerPoint(x, y, touch) {
  const reach = touch ? 24 : 12;
  const eye = view.camera.position;
  const hit = view.pick(x, y);
  const seen = (p, at) => !view.isHidden(p) && inSight(p, at);
  // The object under the pointer comes first, so a point beside a narrow gap stays on the side tapped.
  const under = hit ? state.doc.bodies.filter((b) => b.id === hit.id) : [];
  const near = (list) => {
    let best = null;
    for (const b of list) {
      for (const snap of G.snapPoints(meshOf(b))) {
        const p = V(snap.p);
        const at = view.toScreen(p);
        const d = Math.hypot(at.x - x, at.y - y);
        if (at.behind || d > reach || (best && d >= best.d) || !seen(p, at)) continue;
        best = { d, point: { p: snap.p, kind: snap.kind, bodyId: b.id } };
      }
    }
    if (best) return best.point;
    for (const b of list) {
      const edge = view.pickEdge(x, y, b.id, reach * 0.75);
      if (edge && (!best || edge.d < best.d)) best = { d: edge.d, point: { p: edge.point.toArray(), kind: 'edge', bodyId: b.id, edge: edge.edge } };
    }
    return best && best.point;
  };
  const found = (under.length && near(under)) || (hit ? null : near(O.shownBodies(state.doc)));
  if (found) return found;
  if (hit) return { p: hit.point.toArray(), kind: 'face', bodyId: hit.id, face: hit.face, planar: hit.planar, n: hit.normal.toArray() };
  const bed = view.planePoint(x, y, V([0, 0, 0]), V([0, 0, 1]));
  const { w, d } = state.doc.bed;
  if (bed && eye.z > 0 && Math.abs(bed.x) <= w / 2 && Math.abs(bed.y) <= d / 2) return { p: bed.toArray(), kind: 'bed', n: [0, 0, 1] };
  return null;
}

// A measurement from a flat face reads straight across: an end on a face parallel to it, or close
// on the screen to straight out from it, is put straight out from it, so a gap or a thickness
// tapped a little off square still reads true. Either end can be the flat one. Corners, middles
// and centers stay where they snapped.
const flatEnd = (point) => Boolean(point && point.n && (point.kind === 'bed' || (point.kind === 'face' && point.planar)));
function across(fixed, point, touch) {
  if (!fixed || !point || !['face', 'edge', 'bed'].includes(point.kind)) return point;
  const reach = touch ? 24 : 12;
  const { sub, add, mul, dot } = G.vec;
  const close = (p) => {
    const at = view.toScreen(V(p));
    const was = view.toScreen(V(point.p));
    return !at.behind && Math.hypot(at.x - was.x, at.y - was.y) <= reach;
  };
  if (flatEnd(fixed)) {
    const n = fixed.n;
    const p = add(fixed.p, mul(n, dot(sub(point.p, fixed.p), n)));
    if ((flatEnd(point) && Math.abs(dot(n, point.n)) > 0.9998) || close(p)) return { ...point, p };
  }
  if (flatEnd(point)) {
    const n = point.n;
    const p = sub(fixed.p, mul(n, dot(sub(fixed.p, point.p), n)));
    if (close(p)) return { ...point, p };
  }
  return point;
}

// The end of the selected measurement under (x, y), to be dragged: 'a', 'b' or null.
function rulerEndAt(pos, touch) {
  const r = savedRuler(state.rulerSel);
  if (!r || r.gone) return null;
  const reach = touch ? 24 : 12;
  let best = null;
  for (const end of ['a', 'b']) {
    const at = view.toScreen(V(r[end].p));
    const d = Math.hypot(at.x - pos.x, at.y - pos.y);
    if (!at.behind && d <= reach && (!best || d < best.d)) best = { d, end };
  }
  return best && best.end;
}

// The measurement whose label or line is under (x, y), or null. With the Ruler, a press near the
// ends of a line starts a new measurement there instead, so measurements can share a corner.
function rulerAt(pos, touch) {
  const reach = touch ? 14 : 7;
  const ends = state.tool === 'ruler' ? (touch ? 24 : 12) : 0;
  for (const r of [...shownRulers()].reverse()) {
    for (const box of [rulerLabels.get(r.id), angleLabels.get(r.id)]) {
      if (box && !box.hidden && box.place && pos.x >= box.place.x && pos.x <= box.place.x + box.place.w && pos.y >= box.place.y && pos.y <= box.place.y + box.place.h) return r;
    }
  }
  for (const r of [...shownRulers()].reverse()) {
    const p = view.toScreen(V(r.a.p));
    const q = view.toScreen(V(r.b.p));
    if (p.behind || q.behind) continue;
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const length = Math.hypot(dx, dy);
    if (length < 1) continue;
    const t = ((pos.x - p.x) * dx + (pos.y - p.y) * dy) / (length * length);
    const along = t * length;
    if (t < 0 || t > 1 || along < ends || length - along < ends) continue;
    if (Math.abs((pos.x - p.x) * dy - (pos.y - p.y) * dx) / length <= reach) return r;
  }
  return null;
}

function selectRuler(id) {
  endLive();
  state.sel = NONE;
  state.rulerSel = id;
  refresh();
}

function deleteRuler() {
  state.rulers = state.rulers.filter((r) => r.id !== state.rulerSel);
  state.rulerSel = null;
  refresh();
}

// Measurements are of the model they were made on: New model and opening a file clear them.
function clearRulers() {
  state.rulers = [];
  state.rulerSel = null;
  clearRuler();
}

// A size kept: drawn across the round through its center, from the point tapped, or out from the
// center to it for a radius. The far end of a diameter lies on the round too, so a change of size
// takes it off the surface and the measurement fades; a radius's center is off the surface, so it
// stays where it was (free) and only the point tapped tells.
function keepSize(r) {
  const { kind, value, center } = r.size;
  const across = kind !== 'radius';
  const far = across ? G.vec.sub(G.vec.mul(center, 2), r.a.p) : center;
  const b = { p: far, kind: 'size', bodyId: r.a.bodyId, ...(across ? {} : { free: true }) };
  state.rulers.push({ id: ++rulerCount, a: r.a, b, size: { kind, value } });
  state.ruler = null;
  rulerShown = null;
  showRuler();
}

// A finished measurement joins those that stay.
function keepRuler(r) {
  state.rulers.push({ id: ++rulerCount, a: r.a, b: r.b, ...(r.from ? { angle: r.from } : {}) });
  state.ruler = null;
  rulerShown = null;
  showRuler();
}

// The end of a measurement made under (x, y), to start a new one exactly there: { id, point }, or
// null. The new one then shows the angle between the two (see angleOf).
function endUnder(pos, touch) {
  const reach = touch ? 24 : 12;
  let best = null;
  for (const one of shownRulers()) {
    if (one.size) continue;
    for (const end of [one.a, one.b]) {
      const at = view.toScreen(V(shownAt(end)));
      const d = Math.hypot(at.x - pos.x, at.y - pos.y);
      if (at.behind || d > reach || (best && d >= best.d)) continue;
      // A new line starts on the piece the end lies on now, which may have been cut from its object.
      const { spots, misses, on, stale, ...point } = end;
      best = { d, id: one.id, point: { ...point, bodyId: on ?? point.bodyId, p: [...end.p] } };
    }
  }
  return best;
}

// A tap starts a measurement, or ends the one started. A round edge or a curved face tapped
// first shows its size until the second point is tapped.
function rulerTap(pos, touch) {
  const r = state.ruler;
  const from = !r && endUnder(pos, touch);
  if (from) {
    state.ruler = { a: from.point, b: null, size: null, from: from.id };
    rulerShown = null;
    showRuler();
    updateChrome();
    return;
  }
  // A second tap on a round edge or curved face whose size is showing keeps the size.
  if (r && r.size && r.size.center) {
    const at = view.toScreen(V(r.a.p));
    if (!at.behind && Math.hypot(at.x - pos.x, at.y - pos.y) <= (touch ? 24 : 12)) {
      keepSize(r);
      updateChrome();
      return;
    }
  }
  const point = across(r && r.a, rulerPoint(pos.x, pos.y, touch), touch);
  // A tap off the model with no measurement started puts the Ruler away; the bed can still be
  // the second point of one.
  if (!r && (!point || point.kind === 'bed')) {
    setTool('select');
    return;
  }
  if (!point) return;
  if (r) {
    if (!apart(point, r.a)) return;
    r.b = point;
    keepRuler(r);
  } else {
    state.ruler = { a: point, b: null, size: null };
    rulerSize(state.ruler);
    rulerShown = null;
    showRuler();
  }
  updateChrome();
}

// A drag measures from where it starts to where it is let go; it starts only on the model, so a
// drag from the bed or from empty space still looks around.
function rulerDragGesture(pending) {
  const from = endUnder(pending.start, pending.touch);
  const a = from ? from.point : rulerPoint(pending.start.x, pending.start.y, pending.touch);
  if (!a || (a.kind === 'bed' && !from)) return null;
  const r = { a, b: null, size: null, ...(from ? { from: from.id } : {}) };
  state.ruler = r;
  return {
    type: 'ruler',
    move(pos) {
      rulerShown = across(a, rulerPoint(pos.x, pos.y, pending.touch), pending.touch);
      showRuler();
    },
    end() {
      const end = rulerShown;
      rulerShown = null;
      if (state.ruler !== r) return;
      if (end && apart(end, a)) {
        r.b = end;
        keepRuler(r);
      } else clearRuler();
      updateChrome();
    },
    cancel() {
      if (state.ruler === r) clearRuler();
      updateChrome();
    }
  };
}

// Dragging an end of the selected measurement moves it, snapping as a new end does.
function rulerEndGesture(pending) {
  const r = savedRuler(state.rulerSel);
  const end = pending.rulerEnd;
  const other = end === 'a' ? 'b' : 'a';
  const was = r[end];
  const size = r.size;
  return {
    type: 'ruler',
    move(pos) {
      const point = across(r[other], rulerPoint(pos.x, pos.y, pending.touch), pending.touch);
      if (point && apart(point, r[other])) {
        r[end] = point;
        delete r.size; // a size whose end is moved is a length
      }
      showRuler();
    },
    end() {
      updateChrome();
    },
    cancel() {
      r[end] = was;
      if (size) r.size = size;
      showRuler();
    }
  };
}

// The size of the round edge or curved face a measurement starts on.
function rulerSize(r) {
  const point = r.a;
  const b = point.bodyId != null && body(point.bodyId);
  if (!b) return;
  if (point.kind === 'edge') {
    const round = G.roundEdge(meshOf(b), point.edge);
    if (round) r.size = round.whole ? { kind: 'diameter', name: 'Diameter', value: round.radius * 2, center: round.center } : { kind: 'radius', name: 'Radius', value: round.radius, center: round.center };
    if (r.size) updateChrome();
    return;
  }
  if (point.kind !== 'face' || point.planar) return;
  kernel.call('faceSize', { key: b.key, face: point.face, p: point.p }).then((size) => {
    if (!size || state.ruler !== r || r.b) return;
    r.size = { kind: size.kind, name: { diameter: 'Diameter', tube: 'Tube diameter', radius: 'Radius' }[size.kind], value: size.value, center: size.center };
    showRuler();
    updateChrome();
  }).catch(() => { /* no size is shown */ });
}

let rulerShown = null; // the point the pointer is over, with a measurement waiting for its second point

function rulerHover(pos) {
  rulerShown = pos ? across(state.ruler && state.ruler.a, rulerPoint(pos.x, pos.y, false), false) : null;
  showRuler();
}

// The measurement being made is let go; those made stay.
function clearRuler() {
  state.ruler = null;
  rulerShown = null;
  showRuler();
}

// The line being made, from the first point to the second or, with a mouse, to where the pointer is.
function rulerEnds() {
  const r = state.ruler;
  if (!r) return null;
  const end = r.b || rulerShown;
  return end && apart(end, r.a) ? [r.a.p, end.p] : null;
}

// The angle a measurement started on an end of another makes with it, at that end: { vertex,
// segments (its arc), mid (the arc's middle), deg }, or null while the two no longer meet there
// (an end was moved, or the objects under them were). to: where the new line ends.
function angleOf(fromId, start, to) {
  const o = savedRuler(fromId);
  if (!o || o.gone || !to) return null;
  const { sub, add, mul, dot, len } = G.vec;
  const vertex = start;
  const [oa, ob] = [shownAt(o.a), shownAt(o.b)];
  const slack = 1e-3 * (1 + len(sub(oa, ob)));
  const other = len(sub(oa, vertex)) < slack ? ob : len(sub(ob, vertex)) < slack ? oa : null;
  if (!other) return null;
  const [d1, d2] = [sub(other, vertex), sub(to, vertex)];
  const [l1, l2] = [len(d1), len(d2)];
  if (l1 < 1e-6 || l2 < 1e-6) return null;
  const [u, w] = [mul(d1, 1 / l1), mul(d2, 1 / l2)];
  const theta = Math.acos(Math.max(-1, Math.min(1, dot(u, w))));
  const radius = 0.3 * Math.min(l1, l2);
  const at = (t) => {
    if (theta < 1e-3) return add(vertex, mul(u, radius));
    const k1 = Math.sin((1 - t) * theta) / Math.sin(theta);
    const k2 = Math.sin(t * theta) / Math.sin(theta);
    return add(vertex, mul(add(mul(u, k1), mul(w, k2)), radius));
  };
  // A straight angle has no plane of its own to draw its arc in; its value still shows.
  const steps = theta > Math.PI - 1e-3 ? 0 : 24;
  const segments = [];
  for (let i = 0; i < steps; i++) segments.push(...at(i / steps), ...at((i + 1) / steps));
  return { vertex, segments, mid: at(0.5), deg: (theta * 180) / Math.PI };
}

const angleLabel = (angle) => [h('span', { class: 'dim-value' }, `${G.fmt(angle.deg, 1)}°`)];

// A size kept: Ø for a diameter, R for a radius.
const sizeLabel = (size) => [h('span', { class: 'dim-name' }, { diameter: 'Ø', tube: 'Tube Ø', radius: 'R' }[size.kind]), ' ', h('span', { class: 'dim-value' }, U.len(size.value)), ' ', h('span', { class: 'dim-unit' }, U.unitName())];
const lengthLabel = (ends) => [h('span', { class: 'dim-value' }, U.len(G.vec.len(G.vec.sub(ends[1], ends[0])))), ' ', h('span', { class: 'dim-unit' }, U.unitName())];

// Each measurement made has its own two ends and label, kept by its id.
const rulerLabels = new Map();
const angleLabels = new Map(); // the angle each measurement started on another's end makes with it
let liveAngle = null; // the angle of the line being drawn, while it starts on another's end
const rulerEndEls = new Map();

function showRuler() {
  placeRulerEnds();
  const list = shownRulers().map((r) => ({ ends: [shownAt(r.a), shownAt(r.b)], selected: r.id === state.rulerSel, kind: r.size ? 'size' : 'length' }));
  for (const one of shownRulers()) {
    one.shownAngle = one.angle != null ? angleOf(one.angle, shownAt(one.a), shownAt(one.b)) : null;
    if (one.shownAngle && one.shownAngle.segments.length) list.push({ segments: one.shownAngle.segments, selected: one.id === state.rulerSel, kind: 'angle' });
  }
  const r = state.ruler;
  const ends = rulerEnds();
  if (ends) list.push({ ends, selected: false });
  // The angle the line being drawn makes with the one it starts on.
  liveAngle = r && r.from != null && ends ? angleOf(r.from, ends[0], ends[1]) : null;
  if (liveAngle && liveAngle.segments.length) list.push({ segments: liveAngle.segments, selected: false, kind: 'angle' });
  const live = $('ruler-angle');
  live.replaceChildren(...(liveAngle ? angleLabel(liveAngle) : []));
  view.setRulers(list);
  const label = $('ruler-label');
  label.classList.toggle('is-size', Boolean(r && r.size));
  if (ends && !r.size) label.replaceChildren(...lengthLabel(ends));
  else if (r && r.size) label.replaceChildren(h('span', { class: 'dim-name' }, r.size.name), ' ', h('span', { class: 'dim-value' }, U.len(r.size.value)), ' ', h('span', { class: 'dim-unit' }, U.unitName()));
  else label.replaceChildren();
  // The labels and ends of the measurements made.
  const root = $('ruler-saved');
  const ids = new Set(state.rulers.map((one) => one.id));
  for (const [id, el] of angleLabels) {
    const one = ids.has(id) && savedRuler(id);
    if (one && one.shownAngle) continue;
    el.remove();
    angleLabels.delete(id);
  }
  for (const one of state.rulers) {
    if (!one.shownAngle) continue;
    if (!angleLabels.has(one.id)) {
      const el = h('div', { class: 'dim ruler-label is-angle' });
      root.append(el);
      angleLabels.set(one.id, el);
    }
    const el = angleLabels.get(one.id);
    el.replaceChildren(...angleLabel(one.shownAngle));
    el.classList.toggle('is-selected', one.id === state.rulerSel);
    el.classList.toggle('is-stale', Boolean(one.stale));
  }
  for (const [id, el] of rulerLabels) {
    if (ids.has(id)) continue;
    el.remove();
    for (const end of rulerEndEls.get(id)) end.remove();
    rulerLabels.delete(id);
    rulerEndEls.delete(id);
  }
  for (const one of state.rulers) {
    if (!rulerLabels.has(one.id)) {
      const ends2 = [h('span', { class: 'ruler-end' }), h('span', { class: 'ruler-end' })];
      const el = h('div', { class: 'dim ruler-label' });
      root.append(...ends2, el);
      rulerLabels.set(one.id, el);
      rulerEndEls.set(one.id, ends2);
    }
    const selected = one.id === state.rulerSel;
    const label = rulerLabels.get(one.id);
    label.replaceChildren(...(one.size ? sizeLabel(one.size) : lengthLabel([shownAt(one.a), shownAt(one.b)])));
    label.classList.toggle('is-selected', selected);
    label.classList.toggle('is-size', Boolean(one.size));
    label.classList.toggle('is-stale', one.stale);
    if (one.stale) label.title = 'The object has changed here: drag the faint end to measure again';
    else label.removeAttribute('title');
    rulerEndEls.get(one.id).forEach((el, i) => {
      el.classList.toggle('is-selected', selected);
      el.classList.toggle('is-size', Boolean(one.size));
      el.classList.toggle('is-stale', Boolean([one.a, one.b][i].stale));
    });
  }
  view.invalidate();
}

// Puts a dot on the screen where a point is: its place, or null where it is hidden.
function putRulerEnd(el, point) {
  el.hidden = !point;
  if (!point) return null;
  const p = V(shownAt(point));
  const at = view.toScreen(p);
  el.hidden = at.behind;
  el.dataset.kind = point.kind;
  el.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px)`;
  // An end the model hides is drawn faintly, as the hidden part of its line is.
  el.classList.toggle('is-hidden', !at.behind && !state.previewM && !inSight(p, at));
  return at;
}

// A length goes on its line, at the middle or slid along it to keep clear of the lengths already
// placed (taken: their boxes). On a line too short to show past it, or with no room along it, it
// goes beside the line, on either side, then further out; it stays by the middle only when there
// is no room anywhere.
function placeLengthLabel(label, ends, taken) {
  const w = label.offsetWidth;
  const height = label.offsetHeight;
  const p = view.toScreen(V(ends[0]));
  const q = view.toScreen(V(ends[1]));
  const length = Math.hypot(q.x - p.x, q.y - p.y);
  let [nx, ny] = length < 2 ? [0, -1] : [(p.y - q.y) / length, (q.x - p.x) / length];
  if (ny > 0) [nx, ny] = [-nx, -ny];
  const reach = 8 + (Math.abs(nx) * w + Math.abs(ny) * height) / 2;
  const at = (t, side, out) => {
    const x = p.x + (q.x - p.x) * t + nx * side * (reach + out) - w / 2;
    const y = p.y + (q.y - p.y) * t + ny * side * (reach + out) - height / 2;
    return [Math.max(8, Math.min(view.size.w - w - 8, x)), Math.max(8, Math.min(view.size.h - height - 8, y))];
  };
  const gap = 4;
  const clear = ([x, y]) => !taken.some((b) => x < b.x + b.w + gap && b.x < x + w + gap && y < b.y + b.h + gap && b.y < y + height + gap);
  // On the line, at its middle or slid along it, where at least 12 pixels of the line show on
  // each side of it. half: how far along the line its box reaches from its center.
  const ux = Math.abs(q.x - p.x) / Math.max(length, 1);
  const uy = Math.abs(q.y - p.y) / Math.max(length, 1);
  const half = Math.min(ux > 1e-6 ? w / 2 / ux : Infinity, uy > 1e-6 ? height / 2 / uy : Infinity);
  const onLine = (t) => {
    if (Math.min(t, 1 - t) * length - half < 12) return null;
    const x = p.x + (q.x - p.x) * t - w / 2;
    const y = p.y + (q.y - p.y) * t - height / 2;
    return x >= 8 && y >= 8 && x + w <= view.size.w - 8 && y + height <= view.size.h - 8 ? [x, y] : null;
  };
  let spot = [0.5, 0.35, 0.65, 0.25, 0.75].map(onLine).find((one) => one && clear(one));
  if (!spot) spot = at(0.5, 1, 0);
  if (!clear(spot)) {
    search: for (const out of [0, height + gap, 2 * (height + gap)]) {
      for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) {
        for (const side of [1, -1]) {
          const there = at(t, side, out);
          if (clear(there)) {
            spot = there;
            break search;
          }
        }
      }
    }
  }
  placeLabel(label, spot[0], spot[1]);
  taken.push(label.place);
}

// floatAt, keeping where the label went so a tap on it can be found.
function placeLabel(label, x, y) {
  floatAt(label, x, y);
  label.place = { x: Math.max(8, Math.min(view.size.w - label.offsetWidth - 8, x)), y: Math.max(8, Math.min(view.size.h - label.offsetHeight - 8, y)), w: label.offsetWidth, h: label.offsetHeight };
}

// The measurements made, and with the Ruler the one being made, the point the pointer would snap
// to, and each length beside the middle of its line.
function placeRuler() {
  const root = $('ruler');
  root.hidden = state.tool !== 'ruler' && !state.rulers.length;
  if (root.hidden) return;
  // The selected length is placed first, so it stays beside the middle of its line.
  const taken = [];
  const order = [...state.rulers].sort((x, y) => (y.id === state.rulerSel) - (x.id === state.rulerSel));
  for (const one of order) {
    const label = rulerLabels.get(one.id);
    if (!label) continue;
    const [first, second] = rulerEndEls.get(one.id);
    const a = putRulerEnd(first, !one.gone && one.a);
    const b = putRulerEnd(second, !one.gone && one.b);
    label.hidden = !a || !b || a.behind || b.behind;
    if (!label.hidden) placeLengthLabel(label, [shownAt(one.a), shownAt(one.b)], taken);
  }
  for (const one of order) {
    const el = angleLabels.get(one.id);
    if (!el) continue;
    el.hidden = one.gone || !one.shownAngle || rulerLabels.get(one.id).hidden;
    if (!el.hidden) placeAngleLabel(el, one.shownAngle, taken);
  }
  const using = state.tool === 'ruler';
  const r = using ? state.ruler : null;
  const [first, snap] = root.querySelectorAll(':scope > .ruler-end');
  const a = putRulerEnd(first, r && r.a);
  putRulerEnd(snap, using ? rulerShown : null);
  const label = $('ruler-label');
  label.hidden = !label.childNodes.length || !a || a.behind;
  const live = $('ruler-angle');
  live.hidden = label.hidden || !using || !liveAngle;
  if (label.hidden) return;
  const ends = rulerEnds();
  if (!ends || r.size) placeLabel(label, a.x + 14, a.y - label.offsetHeight - 10);
  else placeLengthLabel(label, ends, taken);
  if (!live.hidden) placeAngleLabel(live, liveAngle, taken);
}

// An angle goes just outside the middle of its arc, keeping clear of the labels already placed.
function placeAngleLabel(el, angle, taken) {
  const w = el.offsetWidth;
  const height = el.offsetHeight;
  const v = view.toScreen(V(angle.vertex));
  const m = view.toScreen(V(angle.mid));
  let [dx, dy] = [m.x - v.x, m.y - v.y];
  const d = Math.hypot(dx, dy);
  [dx, dy] = d < 1 ? [0, -1] : [dx / d, dy / d];
  const gap = 4;
  const clear = ([x, y]) => !taken.some((b) => x < b.x + b.w + gap && b.x < x + w + gap && y < b.y + b.h + gap && b.y < y + height + gap);
  const reach = 6 + (Math.abs(dx) * w + Math.abs(dy) * height) / 2;
  const at = (out) => [Math.max(8, Math.min(view.size.w - w - 8, m.x + dx * (reach + out) - w / 2)), Math.max(8, Math.min(view.size.h - height - 8, m.y + dy * (reach + out) - height / 2))];
  const spot = [0, height, 2 * height, 3 * height].map(at).find(clear) || at(0);
  placeLabel(el, spot[0], spot[1]);
  taken.push(el.place);
}

// ---------- Inspector ----------

let inspectorKey = null;
let syncs = [];
let fieldCount = 0;

function numField({ label: text, unit = 'mm', get, set, min = -1e5, max = 1e5, digits = 2, title, whole, disabled }) {
  const id = `field-${++fieldCount}`;
  const input = h('input', { id, type: 'text', inputmode: 'decimal', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  const length = unit === 'mm'; // a length: shown and typed in the unit in use (js/units.js)
  let waiting = false;
  const sync = () => {
    waiting = false;
    if (disabled) input.disabled = disabled();
    if (document.activeElement === input) return;
    input.value = length ? U.len(get(), digits) : G.fmt(get(), digits);
    input.removeAttribute('aria-invalid');
  };
  input.addEventListener('change', () => {
    // A length is typed in the unit in use, and kept in millimeters.
    const number = parseFloat(input.value.replace(',', '.'));
    const value = length ? U.typed(number) : number;
    if (!Number.isFinite(value) || value < min - 1e-9 || value > max + 1e-9) {
      const range = length ? `${U.len(min)} to ${U.length(max)}` : `${G.fmt(min)} to ${G.fmt(max)}${unit ? ` ${unit}` : ''}`;
      toast(Number.isFinite(value) ? `${text} goes from ${range}.` : `${text} needs a number.`);
      return input.setAttribute('aria-invalid', 'true');
    }
    input.removeAttribute('aria-invalid');
    // A setter that only keeps the value returns nothing, and the field shows it as kept on blur.
    const done = set(whole ? Math.round(value) : value);
    waiting = Boolean(done);
    return done;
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
    h('div', { class: 'num' }, input, unit ? h('span', { class: 'unit' }, length ? U.unitName() : unit) : null)));
}

function textField({ label: text, get, set, title, disabled }) {
  const id = `field-${++fieldCount}`;
  const input = h('input', { id, type: 'text', class: 'text-input', maxlength: String(TEXT_MAX), autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  const sync = () => {
    if (disabled) input.disabled = disabled();
    if (document.activeElement !== input) input.value = get();
  };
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
const CJK_FONT = 'Noto Sans HK';
const BUILT_IN_FONTS = [
  ['', 'Figtree', null],
  ['IBM Plex Mono', 'IBM Plex Mono', 'ibm-plex-mono-600-latin.ttf'],
  ['Manrope', 'Manrope', 'manrope-800-latin.ttf'],
  ['Unbounded', 'Unbounded', 'unbounded-700-latin.ttf'],
  // Chinese: all of Big5 and HKSCS, about 7 MB (see fonts/).
  [CJK_FONT, 'Noto Sans HK (中文)', 'noto-sans-hk-700-common.ttf']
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

// Makes text with make(p). Words with a character the font lacks (typed in Chinese, say) are
// made in the Chinese font instead, p.font changed to it, when that has them all.
async function textOp(p, make) {
  try {
    return await make(p);
  } catch (error) {
    if (error.message !== 'NO_GLYPH' || p.font === CJK_FONT || !(await fontReady(CJK_FONT))) throw error;
    p.font = CJK_FONT;
    return make(p);
  }
}

// target: what a font added from the menu is for, { body: id } or { sketch: id }.
function fontPicker(current, set, target, disabled) {
  const fid = `field-${++fieldCount}`;
  const added = h('optgroup', { label: 'Added' }, ...fonts.map((name) => h('option', { value: name }, name)));
  const select = h('select', { id: fid, class: 'bed-select' },
    h('optgroup', { label: 'Built in' }, ...BUILT_IN_FONTS.map(([value, label]) => h('option', { value }, label))),
    fonts.length ? added : null,
    h('option', { value: '+' }, 'Add a font…'));
  const sync = () => {
    const name = current();
    if (disabled) select.disabled = disabled();
    // A font that is not here (a model from another device) still shows by name.
    if (!fontKnown(name) && ![...select.options].some((o) => o.value === name)) select.insertBefore(h('option', { value: name }, `${name} (not added)`), select.lastChild);
    select.value = name;
  };
  select.addEventListener('change', () => {
    if (select.value === '+') {
      sync();
      fontTarget = target;
      $('font-input').click();
      return;
    }
    lastFont = select.value;
    set(select.value);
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

const setSketchFont = (id, font) => changeSketch(id, (k) => (k.profile.kind === 'text' ? { profile: { ...k.profile, font } } : null), 'The lettering cannot be made in that font.');

let fontTarget = null; // the text a font being added is for
async function fontChosen(file) {
  const target = fontTarget || {};
  fontTarget = null;
  if (!file) return;
  if (file.size > FONT_LIMIT) return void toast('That font file is too large (the limit is 10 MB).');
  const data = await file.arrayBuffer();
  let name = file.name.replace(/\.(ttf|otf|woff)$/i, '').trim().slice(0, 40) || 'Font';
  const taken = (one) => fonts.includes(one) || builtInFont(one);
  if (taken(name)) {
    let n = 2;
    while (taken(`${name} ${n}`)) n++;
    name = `${name} ${n}`;
  }
  const added = await addFont(name, data.slice(0));
  if (!added) return void toast('That file is not a font this app can read. Use a TTF, OTF or WOFF file.');
  const stored = await fontStore.load();
  await fontStore.save([...stored.filter((f) => f.name !== name), { name, data }]);
  lastFont = name;
  inspectorKey = null;
  const b = target.body != null && body(target.body);
  if (b && b.prim && b.prim.kind === 'text') setPrim(b.id, 'font', name);
  else if (target.sketch != null && sketchOf(target.sketch)) setSketchFont(target.sketch, name);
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
        pictureChoice([['row', 'Row', 'Copies in a row', 'row'], ['ring', 'Ring', 'Copies in a ring', 'ring']], () => repeat.mode, (value) => { repeat.mode = value; draw(); }),
        numField({ label: 'Count', unit: '', whole: true, digits: 0, min: 2, max: 60, title: 'How many in all, this one included', get: () => repeat.count, set: (value) => { repeat.count = value; } }),
        ...(ring ? [
          numField({ label: 'Center X', title: 'Middle of the ring, left to right', get: () => repeat.cx, set: (value) => { repeat.cx = value; } }),
          numField({ label: 'Center Y', title: 'Middle of the ring, front to back', get: () => repeat.cy, set: (value) => { repeat.cy = value; } })
        ] : [
          numField({ label: 'Gap', min: 0, max: 1000, title: 'Space between neighbors', get: () => repeat.gap, set: (value) => { repeat.gap = value; } }),
          pictureChoice([['x', `Along ${axisLabel('x')}`, 'The row runs left to right', 'alongX'], ['y', `Along ${axisLabel('y')}`, 'The row runs front to back', 'alongY']],
            () => repeat.along, (value) => { repeat.along = value; draw(); }, 'is-small')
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

// The More menu, when the toolbar is too narrow for all its buttons: the icons of what is folded
// into it, and then the chosen one's panel in the same place.
function drawMoreMenu() {
  const root = $('menu-more');
  root.classList.remove('menu-panel', 'menu-tiles');
  root.classList.add('menu-icons');
  const item = (source, open) => {
    const button = h('button', { type: 'button', role: 'menuitem', class: 'tool', 'aria-label': MORE_TEXT[source.id] || source.getAttribute('aria-label'), title: source.title, html: icon(source.dataset.icon) });
    button.dataset.source = source.id;
    syncMoreTool(button);
    button.addEventListener('click', () => {
      root.classList.remove('menu-icons');
      open();
    });
    return button;
  };

  const mirrors = () => {
    root.classList.add('menu-tiles');
    root.replaceChildren(...[...$('menu-mirror').children].map((source) => {
      const button = source.cloneNode(true);
      button.addEventListener('click', () => {
        closeMenus();
        mirrorSelection(button.dataset.mirror);
      });
      return button;
    }));
  };
  const act = (fn) => () => { closeMenus(); fn(); };
  const open = {
    'btn-loft': () => { root.classList.add('menu-panel'); drawLoftPanel(root); },
    'btn-mirror': mirrors,
    'btn-repeat': () => { root.classList.add('menu-panel'); drawRepeatPanel(root); },
    'btn-align': () => drawAlignPanel(root),
    'btn-turn': () => drawTurnPanel(root),
    'btn-drop': act(dropToBed),
    'btn-round': () => drawRoundPanel(root),
    'btn-dome': act(domeButton),
    'btn-hollow': act(hollowButton),
    'btn-offset': act(offsetButton),
    'btn-cut': act(toggleCut),
    'btn-group': act(groupButton)
  };
  const folded = foldedTools();
  root.style.setProperty('--cols', Math.min(folded.length, 5));
  root.replaceChildren(...folded.map((button) => item(button, open[button.id])));
}

// Keep the open menu in step with the toolbar, including asynchronous Hollow checks.
function syncMoreTool(button) {
  const source = $(button.dataset.source);
  button.disabled = source.disabled;
  if (source.hasAttribute('aria-pressed')) {
    button.setAttribute('role', 'menuitemcheckbox');
    button.setAttribute('aria-checked', source.getAttribute('aria-pressed'));
  }
}

// What the More menu's icons are called: panels end in an ellipsis.
const MORE_TEXT = {
  'btn-loft': 'Loft…', 'btn-mirror': 'Mirror…', 'btn-repeat': 'Repeat…', 'btn-align': 'Align…', 'btn-turn': 'Turn…',
  'btn-drop': 'Place on the bed', 'btn-round': 'Round edges…', 'btn-dome': 'Dome', 'btn-hollow': 'Hollow', 'btn-offset': 'Offset', 'btn-cut': 'Cut in two'
};

// The toolbar buttons folded into More, in toolbar order.
function foldedTools() {
  return [...document.querySelectorAll('.toolbar [data-fold].is-folded')].map((el) => (el.matches('button') ? el : el.querySelector('button')));
}

// Loft, from the toolbar, for two selected drawings: which is the bottom and which the top, and
// how far apart they are.
function drawLoftPanel(root = $('menu-loft')) {
  const draw = () => {
    const { children, sync } = panel(() => {
      const pair = loftPair();
      const swap = h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Swap the bottom and the top', title: 'Swap the bottom and the top', html: icon('swap') });
      swap.addEventListener('click', () => {
        endLive();
        state.sel = { type: 'sketches', ids: [...state.sel.ids].reverse() };
        refresh();
        draw();
      });
      const go = h('button', { type: 'button', class: 'btn-primary', title: 'Joins the two outlines with straight sides' }, 'Loft');
      go.addEventListener('click', () => {
        closeMenus();
        loftSketches();
      });
      const name = (k) => () => drawName(k.profile);
      return [
        h('div', { class: 'make-art', html: picArt('loft') }),
        pair ? h('div', { class: 'icard-head loft-ends' }, readings([['Bottom', name(pair.a)], ['Top', name(pair.b)]]), swap) : null,
        numField({ label: 'Height', min: 0.2, max: 2000, title: 'From the bottom drawing to the top one', get: () => loftHeight, set: (value) => { loftHeight = value; } }),
        h('div', {}, go)
      ].filter(Boolean);
    });
    root.replaceChildren(...children);
    sync();
  };
  draw();
}

// Folds buttons into More, one at a time in their data-fold order, whenever the toolbar would
// otherwise wrap; a group left empty is hidden with them.
function fitToolbar() {
  const bar = document.querySelector('.toolbar');
  const tops = () => new Set([...bar.querySelectorAll('.tool:not(.menu .tool)')].filter((b) => b.offsetParent).map((b) => Math.round(b.getBoundingClientRect().top))).size;
  const foldable = [...bar.querySelectorAll('[data-fold]')].sort((a, b) => a.dataset.fold - b.dataset.fold);
  const groups = [...bar.querySelectorAll('.tool-group')];
  const tidy = () => {
    bar.classList.toggle('is-compact', foldable.some((el) => el.classList.contains('is-folded')));
    for (const group of groups) group.classList.toggle('is-folded', ![...group.children].some((el) => !el.classList.contains('is-folded')));
  };
  const wasFolded = !$('menu-more').hidden && foldedTools();
  for (const el of foldable) el.classList.remove('is-folded');
  tidy();
  for (const el of foldable) {
    if (tops() <= 1) break;
    el.classList.add('is-folded');
    tidy();
  }
  if (wasFolded && wasFolded.length !== foldedTools().length) closeMenus((menu) => menu.id !== 'menu-more');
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
        if (!ids.length || !turnAngle) return;
        // About the middle of the objects when the turn runs, after any turn before it.
        const angle = turnAngle;
        let matrix = null;
        transformEach(ids, () => (matrix = matrix || turnAbout(centerOf(ids), AXES[axis], angle)));
      });
      axes.append(button);
    }
    return [numField({ label: 'Angle', unit: '°', digits: 1, min: -360, max: 360, title: 'Counterclockwise looking down the axis; negative turns the other way', get: () => turnAngle, set: (value) => { turnAngle = value; } }), axes];
  });
  root.replaceChildren(...children);
  sync();
}

// Cut in two: across X, Y or Z at a typed place, or along a line drawn on a flat face. While its
// panel is open the cut is outlined on the model, and the line can be moved and turned.
let cutAxis = 2; // the axis last cut across
let cutGuide = []; // the outline of the cut, as the ends of lines in the world
let cutCorners = []; // the corners of that outline, for a cut across an axis
// The color the outline is drawn in, for the grip that drags it.
const guideColor = () => getComputedStyle(document.documentElement).getPropertyValue('--p3-sketch').trim();
let cutShown = ''; // what the panel was last built for
let cutSync = () => {};

// The object a cut would divide: the one selected, or the one whose face or edge is.
function cutTarget() {
  const s = state.sel;
  const id = s.type === 'bodies' && s.ids.length === 1 ? s.ids[0] : s.type === 'face' || s.type === 'edges' ? s.bodyId : null;
  return id != null ? body(id) : null;
}
const cutMiddle = (b, axis) => { const box = meshOf(b).bbox; return (box[axis] + box[axis + 3]) / 2; };
const cutEnds = (line) => [line.a, line.b].map((p) => G.fromPlane(line.plane, ...p));
// The selected flat face, which the line is drawn on.
const cutFace = () => (state.cut && state.cut.axis === 'line' && state.sel.type === 'face' && state.sel.planar ? state.sel : null);
// The line's angle on its face, from 0° up to 180°.
function cutAngle({ a, b }) {
  const angle = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  return ((Math.round(angle * 10) / 10) % 180 + 180) % 180;
}

function toggleCut() {
  const b = !state.cut && cutTarget();
  if (b) {
    endLive();
    if (state.tool !== 'select') setTool('select');
    // With a flat face picked already, the cut is along a line on it.
    const axis = state.sel.type === 'face' && state.sel.planar ? 'line' : cutAxis;
    state.cut = { bodyId: b.id, axis, at: axis === 'line' ? 0 : cutMiddle(b, axis), line: null };
  } else state.cut = null;
  syncCut();
  updateHandles();
  renderDims();
  updateChrome();
}

function setCutAxis(axis) {
  const b = cutTarget();
  if (!b || state.cut.axis === axis) return;
  Object.assign(state.cut, { axis, line: null, at: axis === 'line' ? 0 : cutMiddle(b, axis) });
  if (axis !== 'line') cutAxis = axis;
  syncCut();
  updateHandles();
  updateChrome();
}

// Keeps the cut with what is selected: it ends when no one object is, starts again on another
// object, and loses its line when the line's face is no longer the one selected.
function syncCut() {
  const c = state.cut;
  const b = c && state.tool === 'select' ? cutTarget() : null;
  if (c && !b) state.cut = null;
  else if (c) {
    if (c.bodyId !== b.id) Object.assign(c, { bodyId: b.id, line: null, at: c.axis === 'line' ? 0 : cutMiddle(b, c.axis) });
    const s = state.sel;
    if (c.line && !(s.type === 'face' && s.face === c.line.face && s.key === c.line.key)) c.line = null;
  }
  showCut();
  const shown = state.cut ? `${state.cut.axis === 'line'}:${Boolean(state.cut.line)}` : '';
  if (shown !== cutShown) drawCutPanel();
  else cutSync();
}

// The cut on the model: its outline around the object and, for a cut along a line, the line.
function showCut() {
  const c = state.cut;
  const b = c && cutTarget();
  cutGuide = [];
  cutCorners = [];
  let ends = null;
  if (b && (c.axis !== 'line' || c.line)) {
    const box = meshOf(b).bbox;
    let ring;
    if (c.axis === 'line') {
      ends = cutEnds(c.line);
      const along = G.vec.unit(G.vec.sub(ends[1], ends[0]));
      const { n } = c.line.plane;
      // As far along the line, and as deep, as the object goes.
      const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => G.vec.sub([box[k & 1 ? 3 : 0], box[k & 2 ? 4 : 1], box[k & 4 ? 5 : 2]], ends[0]));
      const span = (dir) => { const at = corners.map((p) => G.vec.dot(p, dir)); return [Math.min(...at) - 4, Math.max(...at) + 4]; };
      const [u, v] = [span(along), span(n)];
      ring = [[u[0], v[0]], [u[1], v[0]], [u[1], v[1]], [u[0], v[1]]].map(([du, dv]) => G.vec.add(ends[0], G.vec.add(G.vec.mul(along, du), G.vec.mul(n, dv))));
    } else {
      const [u, v] = [0, 1, 2].filter((i) => i !== c.axis);
      const corner = (highU, highV) => {
        const p = [0, 0, 0];
        p[c.axis] = c.at;
        p[u] = highU ? box[u + 3] + 4 : box[u] - 4;
        p[v] = highV ? box[v + 3] + 4 : box[v] - 4;
        return p;
      };
      ring = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
      cutCorners = ring;
    }
    cutGuide = ring.flatMap((p, i) => [...p, ...ring[(i + 1) % 4]]);
  }
  view.setCutLine(ends);
  renderDists();
}

// What to do next for a cut along a line.
function cutPrompt() {
  if (!cutFace()) return 'Tap a flat face to draw the line on';
  return state.cut.line ? '' : 'Drag across the face to draw the line';
}

function applyCut() {
  const c = state.cut;
  const b = c && cutTarget();
  if (!b || (c.axis === 'line' && !c.line)) return;
  const o = [0, 0, 0];
  let n = [0, 0, 0];
  if (c.axis === 'line') {
    // The cut stands square to the face the line is on.
    const [from, to] = cutEnds(c.line);
    o.splice(0, 3, ...from);
    n = G.vec.unit(G.vec.cross(G.vec.sub(to, from), c.line.plane.n));
  } else {
    o[c.axis] = c.at;
    n[c.axis] = 1;
  }
  cutBody(b.id, o, n);
}

function drawCutPanel() {
  const root = $('cut-panel');
  const c = state.cut;
  cutShown = c ? `${c.axis === 'line'}:${Boolean(c.line)}` : '';
  cutSync = () => {};
  root.hidden = !c;
  if (!c) return root.replaceChildren();
  const { children, sync } = panel(() => {
    const line = c.axis === 'line';
    const go = h('button', { type: 'button', class: 'btn-primary' }, 'Cut');
    go.disabled = line && !c.line;
    go.addEventListener('click', applyCut);
    const prompt = line ? h('p', { class: 'panel-prompt', role: 'status' }) : null;
    if (prompt) syncs.push(() => { prompt.textContent = cutPrompt(); });
    const turn = (angle) => {
      const { a, b } = state.cut.line;
      const half = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const dir = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
      Object.assign(state.cut.line, { a: [mid[0] - dir[0] * half, mid[1] - dir[1] * half], b: [mid[0] + dir[0] * half, mid[1] + dir[1] * half] });
      showCut();
      updateHandles();
    };
    return [
      pictureChoice([...['x', 'y', 'z'].map((name, axis) => [axis, axisLabel(name), `Cut across the ${name.toUpperCase()} axis`, `cut${name.toUpperCase()}`]),
        ['line', 'Line', 'Cut along a line drawn on a flat face', 'cutLine']], () => state.cut.axis, setCutAxis, 'is-small'),
      prompt,
      line && c.line ? numField({ label: 'Angle', unit: '°', digits: 1, min: 0, max: 180, title: 'Which way the line runs across the face', get: () => cutAngle(state.cut.line), set: turn }) : null,
      line ? null : numField({ label: 'At', title: 'Where along that axis the cut goes; or drag the arrows on its outline', get: () => state.cut.at, set: (value) => { state.cut.at = value; showCut(); updateHandles(); } }),
      h('div', {}, go)
    ].filter(Boolean);
  });
  root.replaceChildren(...children);
  cutSync = sync;
  sync();
  return undefined;
}

// Drawing the line to cut along, on the selected face: a drag from one end to the other.
function cutLabel(at) {
  const { a, b } = state.cut.line;
  setLabel(`${U.length(Math.hypot(b[0] - a[0], b[1] - a[1]))} · ${G.fmt(cutAngle(state.cut.line), 1)}°`, () => ({ x: at.x, y: at.y - 40 }));
}
function cutLineGesture(pending) {
  const face = cutFace();
  if (!face) return null;
  const had = state.cut.line;
  const { start, touch } = pending;
  // A drag on the line itself slides it across its face.
  if (had) {
    const [from, to] = cutEnds(had).map((p) => view.toScreen(V(p)));
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const t = Math.max(0, Math.min(1, ((start.x - from.x) * dx + (start.y - from.y) * dy) / (dx * dx + dy * dy || 1)));
    if (!from.behind && !to.behind && Math.hypot(start.x - (from.x + dx * t), start.y - (from.y + dy * t)) <= (touch ? 18 : 9)) return cutMoveGesture(start);
  }
  const hit = view.pick(start.x, start.y);
  if (!hit || hit.id !== face.bodyId || hit.face !== face.face) return null;
  const plane = G.planeFrom(face.point, face.n);
  const a = planeUV(plane, start);
  if (!a) return null;
  cursor('draw');
  return cutDrag((pos) => {
    const b = planeUV(plane, pos);
    if (!b) return false;
    state.cut.line = Math.hypot(b[0] - a[0], b[1] - a[1]) >= 1 ? { face: face.face, key: face.key, plane, a, b } : had;
    return state.cut.line !== had;
  }, had);
}

// One end of the line follows the pointer, which turns the line about its other end.
function cutEndGesture(end) {
  const had = state.cut.line;
  const fixed = end === 'a' ? had.b : had.a;
  cursor('dragging');
  return cutDrag((pos) => {
    const p = planeUV(had.plane, pos);
    if (!p || Math.hypot(p[0] - fixed[0], p[1] - fixed[1]) < 1) return false;
    state.cut.line = { ...had, [end]: p };
    return true;
  }, had);
}

function cutMoveGesture(start) {
  const had = state.cut.line;
  const from = planeRaw(had.plane, start);
  if (!from) return null;
  cursor('dragging');
  return cutDrag((pos) => {
    const to = planeRaw(had.plane, pos);
    if (!to) return false;
    const by = [G.snapTo(to[0] - from[0], state.snap), G.snapTo(to[1] - from[1], state.snap)];
    state.cut.line = { ...had, a: [had.a[0] + by[0], had.a[1] + by[1]], b: [had.b[0] + by[0], had.b[1] + by[1]] };
    return true;
  }, had);
}

// A drag that changes the line: place(pos) sets it and says whether to show its size.
function cutDrag(place, had) {
  const show = () => {
    showCut();
    updateHandles();
    cutSync();
  };
  const stop = () => {
    setLabel(null);
    cursor('');
  };
  return {
    type: 'drag',
    move(pos) {
      const sized = place(pos);
      show();
      if (sized) cutLabel(pos);
      else setLabel(null);
    },
    end() {
      stop();
      syncCut();
      updateHandles();
      updateChrome();
    },
    cancel() {
      stop();
      if (!state.cut) return;
      state.cut.line = had;
      show();
    }
  };
}

// Section: the view cut open across X, Y or Z, to look inside. The model itself is not changed.
let sectionSync = () => {};
function setSection(next) {
  const box = modelBox();
  if (next && !box) return void toast('There is nothing to look inside yet.');
  state.section = next && { flip: false, ...next, at: next.at != null ? next.at : (box[next.axis] + box[next.axis + 3]) / 2 };
  syncSection();
  drawSectionPanel();
  updateChrome();
}

function drawSectionPanel() {
  const root = $('section-panel');
  root.hidden = !state.section;
  sectionSync = () => {};
  if (!state.section) return root.replaceChildren();
  const { children, sync } = panel(() => {
    const span = () => { const box = modelBox(); const { axis } = state.section; return box ? [box[axis], box[axis + 3]] : [0, 0]; };
    const move = (at) => {
      state.section.at = at;
      syncSection();
      sync();
    };
    const flip = h('button', { type: 'button', class: 'btn-secondary' }, 'Show the other side');
    flip.addEventListener('click', () => setSection({ ...state.section, flip: !state.section.flip }));
    return [
      segmented(['X', 'Y', 'Z'].map((name, axis) => [axis, name, `Cut the view open across the ${name} axis`]), () => state.section.axis, (axis) => setSection({ axis })),
      numField({ label: 'At', title: 'Where along that axis the view is cut open; or drag the dashed frame', get: () => state.section.at, set: (value) => move(Math.max(span()[0], Math.min(span()[1], value))) }),
      h('div', {}, flip)
    ];
  });
  root.replaceChildren(...children);
  sectionSync = sync;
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
        pictureChoice([[false, 'Round', 'Round every edge', 'round'], [true, 'Chamfer', 'Cut a flat bevel along every edge', 'chamfer']], () => edgeAll.chamfer, (value) => { edgeAll.chamfer = value; draw(); }),
        numField({ label: 'Size', min: 0.1, max: 100, title: 'The radius of the rounding, or the width cut from each edge', get: () => edgeAll.size, set: (value) => { edgeAll.size = value; } }),
        h('div', {}, go)
      ];
    });
    root.replaceChildren(...children);
    sync();
  };
  draw();
}

// Millimeters or inches, for every size shown and typed (js/units.js). The model does not change:
// only the snap step does, to the one in the same place among the new unit's round steps.
function setUnits(inch) {
  if (U.isInch() === inch) return;
  numpad.close();
  U.setInch(inch);
  store(UNITS_KEY, inch);
  state.snap = U.snapNow(state.snap);
  scheduleSave();
  // Everything that names the unit is made again: the Inspector, this panel and the chips
  // (which are made again when their unit is not the one in use: see staleChips).
  inspectorKey = null;
  drawSettingsPanel();
  refresh();
}

// Settings that belong to the printer and the workspace rather than to what is selected.
let settingsSync = () => {};
function drawSettingsPanel() {
  const root = $('menu-settings');
  const heading = (html, title) => h('h3', { class: 'icard-label', html, title });
  const { children, sync } = panel(() => [
    heading('Units', 'Sizes are shown and typed in these; files and exports are always in millimeters'),
    segmented([[false, 'mm'], [true, 'in']], U.isInch, setUnits, 'seg-mono'),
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
    heading(`Snap (<span class="nocase">${U.unitName()}</span>)`, 'The step for moves, pulls and sizes dragged on the model'),
    segmented(U.snaps().map((value) => [value, value ? U.len(value, 3) : 'Off']), () => state.snap, (value) => {
      state.snap = value;
      sync();
      scheduleSave();
    }, 'seg-mono'),
    // Only on a device where a pen has been used.
    ...(penSeen ? [
      heading('Draw with', 'With Pencil only, a finger turns the view and selects, but never draws'),
      segmented([[false, 'Pencil or finger'], [true, 'Pencil only']], () => pencilOnly, (value) => {
        pencilOnly = value;
        store(PENCIL_ONLY_KEY, value);
        sync();
      })
    ] : [])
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
      if (!b || b.mesh) continue;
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
// with one object selected, the next tap chooses the face to leave open. It is offered once a
// face has been found that can be left open (canHollow).
function hollowButton() {
  const s = state.sel;
  if (s.type === 'face') return openHollowPad();
  if (selectedIds().length !== 1) return undefined;
  setTool(state.tool === 'pick-hollow' ? 'select' : 'pick-hollow');
  return undefined;
}

async function openHollowPad() {
  const s = state.sel;
  if (s.type !== 'face') return;
  if (liveValue() !== 0) return void toast('Select the face again to hollow from it.');
  const check = hollowCheck(s);
  // While the checker is busy with a hollow or a merge the face is not asked about yet.
  if (check.open === undefined && checkerTaken) return;
  if (check.open === undefined) {
    const done = slowNotice();
    await whenKnown(check);
    done();
  }
  if (state.sel !== s || check.open === undefined) return;
  // A face tapped after Hollow that cannot be left open: the next tap chooses another.
  if (check.open === false) {
    select({ type: 'bodies', ids: [s.bodyId] });
    setTool('pick-hollow');
    return void toast(MESSAGES.OTHER_HOLLOW_FACE);
  }
  // It takes no wall thicker than fits. Until the thickest wall is found, it starts from the
  // thickest found to fit so far if its own wall was found not to.
  const max = check.max ?? 100;
  const fits = check.max ?? (check.hi == null || hollowWall < check.hi ? hollowWall : check.lo);
  openPad({ name: 'Hollow', value: Math.min(hollowWall, fits), min: HOLLOW_MIN, max, apply: (wall) => { hollowWall = wall; hollowBody(s, wall); } });
}

// ---------- Offset ----------

// Offset from the toolbar, as Hollow: with a face selected, the number pad opens for the distance
// at once; with one object selected, the next tap chooses the face.
let offsetBy = -2; // millimeters: negative is inside the face
function offsetButton() {
  const s = state.sel;
  if (s.type === 'face') return openOffsetPad();
  if (selectedIds().length !== 1) return undefined;
  setTool(state.tool === 'pick-offset' ? 'select' : 'pick-offset');
  return undefined;
}

// Dome from the toolbar, as Hollow and Offset: with a flat face selected, its arrow domes it (and
// a second tap goes back to pulling); with one object selected, the next tap chooses the face.
function domeButton() {
  const s = state.sel;
  if (s.type === 'face' && s.planar) return setFaceMode(!s.dome);
  const ids = s.type === 'face' ? [s.bodyId] : selectedIds();
  if (ids.length !== 1) return undefined;
  if (s.type === 'face') select({ type: 'bodies', ids });
  setTool(state.tool === 'pick-dome' ? 'select' : 'pick-dome');
  return undefined;
}

// A curved face has no outline in one plane: another face is chosen while the object has a flat one.
function openOffsetPad() {
  const s = state.sel;
  if (s.type !== 'face') return;
  if (liveValue() !== 0) return void toast('Select the face again to offset it.');
  if (!s.planar) {
    const b = body(s.bodyId);
    if (!b || !payloads.get(b.key)?.facePlanar.includes(1)) return void toast('This object has no flat face to offset.');
    select({ type: 'bodies', ids: [b.id] });
    setTool('pick-offset');
    return void toast('Only a flat face can be offset. Tap a flat face.');
  }
  openPad({ name: 'Offset', value: offsetBy, min: -1000, max: 1000, apply: (dist) => { offsetBy = dist; offsetFace(s, dist); } });
}

// The face's outline, moved out (positive) or in (negative) by dist, as a drawing on the face, to
// pull out or push in like any other.
function offsetFace(s, dist) {
  return run(async () => {
    endLive();
    const b = bodyForFeature(s);
    if (!b) return;
    setTool('select', false);
    failText = 'That face could not be offset.';
    const plane = G.planeFrom(s.point, s.n);
    const { parts } = await kernel.call('offsetFace', { key: b.key, face: s.face, dist, plane });
    const sketch = { id: newId(), plane, profile: { kind: 'shape', parts, offset: true }, host: b.id };
    state.sel = { type: 'sketch', id: sketch.id };
    setDoc({ ...state.doc, sketches: [...state.doc.sketches, sketch] });
  });
}

// A menu of common beds; a size typed in that matches none shows as Custom.
function bedPicker() {
  const id = `field-${++fieldCount}`;
  const select = h('select', { id, class: 'bed-select' },
    h('option', { value: '' }, 'Custom'),
    ...BEDS.map(([w, d, names], i) => h('option', { value: String(i) }, `${U.len(w, 1)} × ${U.length(d, 1)}: ${names}`)));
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

// A choice made by picture tiles, as segmented: [value, label html, title, picture].
function pictureChoice(options, get, set, extra = '') {
  const el = h('div', { class: `pic-tiles ${extra}`, style: `--n:${options.length}`, role: 'group' });
  for (const [value, label, title, art] of options) {
    const button = h('button', { type: 'button', class: 'pic-tile', title, html: `${picArt(art)}<span>${label}</span>` });
    button.addEventListener('click', () => set(value));
    const sync = () => button.setAttribute('aria-pressed', String(get() === value));
    syncs.push(sync);
    sync();
    el.append(button);
  }
  return el;
}
const axisLabel = (axis) => `<span class="axis" style="color:${AXIS_COLORS[axis]}">${axis.toUpperCase()}</span>`;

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

// The outline of a coil's wire across the turns, about the line the wire follows: [out, up].
function wireOutline(shape, w) {
  if (shape === 'diamond') return [[-w / 2, 0], [0, -w / 2], [w / 2, 0], [0, w / 2]];
  if (shape === 'triangle') return [[0, -w / 2], [w / 2, 0], [0, w / 2]];
  if (shape === 'triangle-in') return [[0, -w / 2], [0, w / 2], [-w / 2, 0]];
  return null;
}

// A picture of a wire shape for its button, with the coil's outside to the right.
function wireArt(shape) {
  const outline = wireOutline(shape, 18);
  const shift = shape === 'triangle' ? -4.5 : shape === 'triangle-in' ? 4.5 : 0;
  const body = outline ? `<polygon points="${outline.map(([u, v]) => `${13 + u + shift},${13 - v}`).join(' ')}"/>` : '<circle cx="13" cy="13" r="8.5"/>';
  return `<svg viewBox="0 0 26 26" aria-hidden="true" focusable="false">${body}</svg>`;
}

// A coil cut through its axis, to its own proportions, with the size each field sets marked:
// the outer diameter above, the length on the left, the pitch on the right and the wire beside
// one turn. The size whose field is in use (lit()) is in the accent color. At most four turns
// are drawn, so the wire stays big enough to see; the length is still the whole coil's.
function coilFigure(get, lit) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'coil-fig');
  svg.setAttribute('aria-hidden', 'true');
  const W = 252, H = 156, L = 30, R = 42, T = 26, B = 6;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const redraw = () => {
    const p = get();
    const shape = p.shape || 'round';
    const shown = Math.min(p.turns, 4) * p.pitch;
    const s = Math.min((W - L - R) / p.dia, (H - T - B) / shown);
    const cx = L + (W - L - R) / 2;
    const X = (x) => +(cx + x * s).toFixed(2), Y = (z) => +(H - B - z * s).toFixed(2);
    const r = shape === 'triangle' ? p.dia / 2 - p.wire / 2 : shape === 'triangle-in' ? p.dia / 2 : (p.dia - p.wire) / 2;
    const outline = wireOutline(shape, p.wire);
    const turn = (side, z) => (outline
      ? `<polygon class="wire" points="${outline.map(([u, v]) => `${X(side * (r + u))},${Y(z + v)}`).join(' ')}"/>`
      : `<circle class="wire" cx="${X(side * r)}" cy="${Y(z)}" r="${+(p.wire / 2 * s).toFixed(2)}"/>`);
    let turns = '';
    for (let k = -1; k <= Math.ceil(shown / p.pitch) + 1; k++) turns += turn(1, (k + 0.5) * p.pitch) + turn(-1, k * p.pitch);
    const core = threaded(p) ? `<rect class="core" x="${X(-r)}" y="${Y(shown)}" width="${+(2 * r * s).toFixed(2)}" height="${+(shown * s).toFixed(2)}"/>` : '';
    const mark = (name, body) => `<g${lit() === name ? ' class="on"' : ''}>${body}</g>`;
    const text = (x, y, value, extra = '') => `<text class="dim-text" x="${x}" y="${y}"${extra}>${U.len(value)}</text>`;
    const [left, right, top] = [X(-p.dia / 2), X(p.dia / 2), Y(shown)];
    const dia = mark('dia', `<path class="ext" d="M${left} ${top - 2}V12M${right} ${top - 2}V12"/>`
      + `<path class="dim" d="M${left} 15H${right}M${left + 4} 12L${left} 15l4 3M${right - 4} 12L${right} 15l-4 3"/>${text(cx, 11, p.dia, ' text-anchor="middle"')}`);
    const length = mark('length', `<path class="dim" d="M12 ${Y(0)}V${top}M9 ${Y(0)}h6M9 ${top}h6"/>`
      + text(0, 0, p.pitch * p.turns, ` text-anchor="middle" transform="translate(8 ${(Y(0) + top) / 2}) rotate(-90)"`));
    const [z1, z2, xp] = [Y(0.5 * p.pitch), Y(1.5 * p.pitch), right + 12];
    const pitch = mark('pitch', `<path class="ext" d="M${right} ${z1}H${xp + 3}M${right} ${z2}H${xp + 3}"/><path class="dim" d="M${xp} ${z1}V${z2}"/>`
      + text(xp + 5, (z1 + z2) / 2 + 3.5, p.pitch));
    const [w1, w2] = [Y(p.pitch - p.wire / 2), Y(p.pitch + p.wire / 2)];
    const xw = X(-p.dia / 2 + coilDepth(p)) + 6;
    const wire = mark('wire', `<path class="dim" d="M${xw} ${w1}V${w2}M${xw - 3} ${w1}h6M${xw - 3} ${w2}h6"/>${text(xw + 5, (w1 + w2) / 2 + 3.5, p.wire)}`);
    svg.innerHTML = `<defs><clipPath id="coil-fig-clip"><rect x="0" y="${top}" width="${W}" height="${+(shown * s).toFixed(2)}"/></clipPath></defs>`
      + `${core}<g clip-path="url(#coil-fig-clip)">${turns}</g><path class="axis" d="M${cx} ${top - 4}V${H - 2}"/>${dia}${length}${pitch}${wire}`;
  };
  redraw();
  return { svg, redraw };
}

// A threaded hole cut through its axis, to its own proportions, with the size each field sets
// marked as on a coil's figure: the outer diameter above, the height on the left, the pitch on
// the right, the thread width beside one groove and the thread diameter below. Each wall is the
// block out to where the rod grown by the clearance reaches (threadedRod in kernel-core.js), and
// the two walls are half a pitch apart in height.
function holeFigure(get, lit) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'coil-fig');
  svg.setAttribute('aria-hidden', 'true');
  const W = 252, H = 174, L = 30, R = 42, T = 26, B = 24;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const redraw = () => {
    const p = get();
    const clear = p.clear || 0;
    const core = p.thread / 2 - p.wire / 2 + clear;
    const tooth = p.wire / 2 + clear * (Math.SQRT2 - 1);
    const reach = (z) => {
      const along = ((z % p.pitch) + p.pitch) % p.pitch;
      return core + Math.max(0, tooth - Math.min(along, p.pitch - along));
    };
    const s = Math.min((W - L - R) / p.dia, (H - T - B) / p.h);
    const cx = L + (W - L - R) / 2;
    const X = (x) => +(cx + x * s).toFixed(2), Y = (z) => +(H - B - z * s).toFixed(2);
    // The groove's corners, between the flat lands, so the outline is exact.
    const zs = [0, p.h];
    for (let k = -1; k * p.pitch <= p.h + p.pitch; k++) for (const u of [-tooth, 0, tooth]) zs.push(k * p.pitch + u, k * p.pitch + p.pitch / 2 + u);
    const heights = [...new Set(zs.filter((z) => z >= 0 && z <= p.h).map((z) => +z.toFixed(6)))].sort((a, b) => a - b);
    const wall = (side, shift) => `<polygon class="core" points="${[[p.dia / 2, 0], ...heights.map((z) => [reach(z + shift), z]), [p.dia / 2, p.h]]
      .map(([r, z]) => `${X(side * r)},${Y(z)}`).join(' ')}"/>`;
    const mark = (name, body) => `<g${lit() === name ? ' class="on"' : ''}>${body}</g>`;
    const text = (x, y, value, extra = '') => `<text class="dim-text" x="${x}" y="${y}"${extra}>${U.len(value)}</text>`;
    const [left, right, top, bottom] = [X(-p.dia / 2), X(p.dia / 2), Y(p.h), Y(0)];
    const dia = mark('dia', `<path class="ext" d="M${left} ${top - 2}V12M${right} ${top - 2}V12"/>`
      + `<path class="dim" d="M${left} 15H${right}M${left + 4} 12L${left} 15l4 3M${right - 4} 12L${right} 15l-4 3"/>${text(cx, 11, p.dia, ' text-anchor="middle"')}`);
    const height = mark('h', `<path class="dim" d="M12 ${bottom}V${top}M9 ${bottom}h6M9 ${top}h6"/>`
      + text(0, 0, p.h, ` text-anchor="middle" transform="translate(8 ${(bottom + top) / 2}) rotate(-90)"`));
    // The pitch from one groove's middle to the next, on the right wall, where its grooves are.
    const first = Math.min(p.pitch, Math.max(0, p.h - p.pitch));
    const [z1, z2, xp, xg] = [Y(first), Y(first + p.pitch), right + 12, X(core + tooth)];
    const pitch = mark('pitch', `<path class="ext" d="M${xg} ${z1}H${xp + 3}M${xg} ${z2}H${xp + 3}"/><path class="dim" d="M${xp} ${z1}V${z2}"/>`
      + text(xp + 5, (z1 + z2) / 2 + 3.5, p.pitch));
    // The left wall's grooves are half a pitch from the right's: the width across one of them.
    const zw = first + p.pitch / 2 <= p.h ? first + p.pitch / 2 : first - p.pitch / 2;
    const [w1, w2, xw] = [Y(zw - p.wire / 2), Y(zw + p.wire / 2), X(-core) + 6];
    const wire = mark('wire', `<path class="dim" d="M${xw} ${w1}V${w2}M${xw - 3} ${w1}h6M${xw - 3} ${w2}h6"/>${text(xw + 5, (w1 + w2) / 2 + 3.5, p.wire)}`);
    // The thread diameter: across the rod's thread, which the grooves clear by the clearance.
    const [t1, t2, yt] = [X(-p.thread / 2), X(p.thread / 2), H - 9];
    const thread = mark('thread', `<path class="ext" d="M${t1} ${bottom + 2}V${yt + 3}M${t2} ${bottom + 2}V${yt + 3}"/>`
      + `<path class="dim" d="M${t1} ${yt}H${t2}M${t1 + 4} ${yt - 3}L${t1} ${yt}l4 3M${t2 - 4} ${yt - 3}L${t2} ${yt}l-4 3"/>${text(cx, H - 1, p.thread, ' text-anchor="middle"')}`);
    svg.innerHTML = `${wall(1, 0)}${wall(-1, p.pitch / 2)}<path class="axis" d="M${cx} ${top - 4}V${bottom + 4}"/>${dia}${height}${pitch}${wire}${thread}`;
  };
  redraw();
  return { svg, redraw };
}

function card(title, ...children) {
  return h('section', { class: 'icard' }, title ? h('h3', { class: 'icard-label', html: title }) : null, ...children);
}

// What a gear's sizes come to: where it meshes, and how long a rack is.
function gearReadings(kind, p) {
  if (kind === 'gear') return readings([['Pitch diameter', () => `${U.length(p().module * Math.round(p().teeth))}`]]);
  if (kind === 'worm') {
    const lead = () => (Math.atan((Math.round(p().starts) * p().module) / (p().dia - 2 * p().module)) * 180) / Math.PI;
    const list = readings([['Pitch diameter', () => `${U.length(p().dia - 2 * p().module)}`], ['Lead angle', () => `${G.fmt(lead(), 1)}°`]]);
    list.lastChild.title = 'How far the thread leans: turn the worm this far from square to a spur gear, so its straight teeth fit the thread';
    return list;
  }
  if (kind === 'rack') return readings([['Length', () => `${U.length(Math.round(p().teeth) * Math.PI * p().module)}`]]);
  return null;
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
const sizeText = (box) => `${U.len(box[3] - box[0])}\u00a0× ${U.len(box[4] - box[1])}\u00a0× ${U.len(box[5] - box[2])}\u00a0${U.unitName()}`;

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
  // Any other color, from the system color picker: shown while it changes, one undo step when chosen.
  const picker = h('input', { type: 'color', 'aria-label': 'Custom color' });
  const custom = h('label', { class: 'swatch swatch-custom', title: 'Custom color' }, picker);
  // A palette color chosen here is that swatch's own.
  const picked = () => PALETTE.find((c) => c.toLowerCase() === picker.value.toLowerCase()) || picker.value.toLowerCase();
  picker.addEventListener('input', () => setColor(id, picked(), false));
  picker.addEventListener('change', () => setColor(id, picked()));
  syncs.push(() => {
    const color = get().color;
    custom.classList.toggle('is-set', !PALETTE.includes(color));
    custom.style.setProperty('--c', color);
    if (document.activeElement !== picker) picker.value = color;
  });
  swatches.append(custom);

  let size;
  // Measured along the object's own directions, so a turned one shows its real sizes.
  const scaleFields = () => [['Width', 0], ['Depth', 1], ['Height', 2]].map(([text, axis]) => numField({
    label: text, min: 0.1, max: 2000,
    get: () => ownSizes(get())[axis],
    set: (value) => (sizesLinked || get().mesh ? scaleBody(id, (b) => value / ownSizes(b)[axis]) : stretchBody(id, axis, value))
  }));
  if (b.prim && b.prim.kind === 'revolve') {
    // The angle is kept until the solid is reshaped, which scaling it does too.
    size = linkedCard([numField({
      label: 'Angle', unit: '°', digits: 1, min: 1, max: 360, title: 'How far the outline goes around the axis',
      get: () => get().prim.p.angle,
      set: (value) => setPrim(id, 'angle', value)
    }), ...scaleFields()]);
  } else if (b.prim && b.prim.kind === 'loft') {
    // Its height is kept until the solid is reshaped, as a revolve's angle is.
    size = linkedCard([numField({ label: 'Loft height', title: 'From the bottom drawing to the top one: the two outlines stay the size they are', min: 0.2, max: 2000,
      get: () => get().prim.p.h, set: (value) => setPrim(id, 'h', value) }), ...scaleFields()]);
  } else if (b.prim && b.prim.kind === 'sweep') {
    size = linkedCard([...sweepTool.solidFields(id, get), ...scaleFields()]);
  } else if (b.prim) {
    const lettering = b.prim.kind === 'text';
    const words = lettering && textField({ label: 'Words', get: () => get().prim.p.text, set: (value) => setPrim(id, 'text', value) });
    const counted = (name) => name in COUNTS;
    // A coil's length is its pitch times its turns: typing one changes the turns.
    const length = b.prim.kind === 'coil' && numField({ label: 'Length', title: 'Pitch times turns: a new length changes the turns', min: 0.1, max: 2000,
      get: () => get().prim.p.pitch * get().prim.p.turns, set: (value) => setPrim(id, 'turns', Math.max(COUNTS.turns[0], Math.min(COUNTS.turns[1], value / get().prim.p.pitch))) });
    const coil = b.prim.kind === 'coil';
    // A coil's card has a drawing of it cut through the middle, with the size each field sets
    // marked, and the wire's shape picked from pictures of it.
    const rod = coil && threaded(b.prim.p);
    let figure = null;
    let wireShape = null;
    let lit = '';
    const light = (name, field) => {
      if (!figure) return field;
      const input = field.querySelector('input');
      input.addEventListener('focus', () => { lit = name; figure.redraw(); field.classList.add('lit'); });
      input.addEventListener('blur', () => { if (lit === name) lit = ''; figure.redraw(); field.classList.remove('lit'); });
      return field;
    };
    if (b.prim.kind === 'tapped') {
      figure = holeFigure(() => get().prim.p, () => lit);
      syncs.push(figure.redraw);
    }
    if (coil) {
      figure = coilFigure(() => get().prim.p, () => lit);
      syncs.push(figure.redraw);
      // A spring's wire is picked from pictures of it; a threaded rod's is always its thread.
      if (!rod) {
        wireShape = h('div', { class: 'field' }, h('div', { class: 'seg wire-seg', style: `--n:${SPRING_WIRES.length}`, role: 'group', 'aria-label': 'Wire shape' },
          ...SPRING_WIRES.map(([value, name, tip]) => {
            const button = h('button', { type: 'button', 'aria-label': name, title: tip, html: wireArt(value) });
            button.addEventListener('click', () => { if ((get().prim.p.shape || 'round') !== value) setPrim(id, 'shape', value); });
            syncs.push(() => button.setAttribute('aria-pressed', String((get().prim.p.shape || 'round') === value)));
            return button;
          })));
      }
    }
    // A shaped wire is sized across the turns, along the axis.
    const across = coil && (b.prim.p.shape || 'round') !== 'round';
    size = card(lettering ? 'Text' : 'Size', words || null, lettering ? fontPicker(() => get().prim.p.font || '', (value) => setPrim(id, 'font', value), { body: id }) : null, figure && figure.svg, wireShape, ...PRIM_FIELDS[b.prim.kind].map(([name, text, title]) => light(name, numField({
      label: across && name === 'wire' ? (rod ? 'Thread width' : 'Wire width') : text,
      ...(across && name === 'wire' ? { title: 'Measured along the coil, across the turns' } : title ? { title } : {}),
      unit: counted(name) ? '' : 'mm',
      whole: WHOLE.includes(name),
      digits: WHOLE.includes(name) ? 0 : 2,
      min: counted(name) ? COUNTS[name][0] : name === 'top' || name === 'bore' || name === 'clear' ? 0 : 0.1,
      max: counted(name) ? COUNTS[name][1] : name === 'clear' ? 1 : 2000,
      // A prism's unset top follows its base.
      get: () => get().prim.p[name] ?? (name === 'top' ? get().prim.p.dia : undefined),
      set: (value) => setPrim(id, name, value)
    }))), length ? light('length', length) : null, gearReadings(b.prim.kind, () => get().prim.p));
    // A gear that meshes with others, or a threaded rod in a hole, has a link for scaling them
    // with it by a corner knob.
    const fitting = fitKind(b.prim);
    if (fitting) {
      const gears = fitting === 'gear';
      const button = h('button', { type: 'button', class: 'icon-btn link-btn', 'aria-label': gears ? 'Link meshing gears' : 'Link threaded parts' });
      const sync = () => {
        const b2 = get();
        button.hidden = !b2 || fittingSet(b2).length < 2;
        button.innerHTML = icon(fitsLinked ? 'link' : 'unlink');
        button.setAttribute('aria-pressed', String(fitsLinked));
        button.title = fitsLinked ? `${gears ? 'Meshing gears' : 'Threaded parts'} linked: a corner knob scales the ${gears ? 'gears this one meshes with' : 'rod and holes that fit this one'} too`
          : `${gears ? 'Meshing gears' : 'Threaded parts'} unlinked: a corner knob scales this one only`;
      };
      button.addEventListener('click', () => {
        fitsLinked = !fitsLinked;
        sync();
      });
      syncs.push(sync);
      sync();
      const label = size.querySelector('.icard-label');
      const head = h('div', { class: 'icard-head' });
      label.replaceWith(head);
      head.append(label, button);
    }
  } else {
    // A mesh has no end faces to move, so its sizes are always linked: it scales as a whole.
    size = b.mesh ? card('Size', ...scaleFields()) : linkedCard(scaleFields());
  }

  // Measured from where the object is when the move runs, after any command before it.
  const moveTo = (axis, value) => transformEach([id], (b) => {
    const k = meshOf(b).bbox;
    const d = [0, 0, 0];
    d[axis] = value - (axis === 2 ? k[2] : (k[axis] + k[axis + 3]) / 2);
    return translation(...d);
  });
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
    card(null, readings([['Overall size', () => sizeText(box())], ['Volume', () => U.volume(meshOf(get()).volume)]]))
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

const liveValue = () => state.live?.steps.preview != null ? pullStop(state.live, state.live.steps.preview).target : state.live?.steps.value ?? 0;
function liveField(text, min, title) {
  return numField({ label: text, title, min, max: 2000, get: liveValue, set: setLive });
}

// Pull or Dome for the selected face. A face already pulled or domed is made again the other way,
// and goes back to the way it was if that cannot be done.
function setFaceMode(dome) {
  if (state.sel.type !== 'face' || Boolean(state.sel.dome) === dome) return;
  const before = state.sel;
  const live = state.live;
  if (live?.finishing) {
    live.finishing.then(() => { if (state.sel === before) setFaceMode(dome); });
    return;
  }
  state.sel = { ...before, dome };
  if (live && (live.kind === 'pull' || live.kind === 'dome')) {
    clearLivePreview();
    const was = { kind: live.kind, sel: live.sel, value: live.steps.value };
    Object.assign(live, { kind: dome ? 'dome' : 'pull', sel: state.sel });
    if (was.value) {
      live.steps.request(was.value, true);
      liveCommit().then(() => {
        if (state.live !== live || !live.steps.failed) return;
        Object.assign(live, { kind: was.kind, sel: was.sel });
        state.sel = before;
        showSelection();
      });
    }
  }
  renderInspector();
  renderDims();
  updateHandles();
  updateChrome();
}

// Where the selected face's dome rises to: the top chosen with its knob, or the one the face's
// outline gives (G.domeTop). null where there is none.
function domeTopOf(s) {
  const mesh = payloads.get(s.key);
  const found = mesh && G.domeTop(mesh, s.face, s.n, s.top || null);
  return found ? found.top : null;
}

// Dragging the dome's top knob about the face, in Snap steps, and back onto the top the outline
// gives when it comes near. A place the whole outline cannot be seen from is passed over. A face
// already domed is domed again from the new top when the knob is let go.
function domeTopGesture() {
  const s = state.sel;
  const mesh = payloads.get(s.key);
  const home = mesh && G.domeTop(mesh, s.face, s.n);
  if (!home || state.live?.finishing) return idleGesture();
  // The knob is dragged across the plane of the vertex it rides on, and the top is on the face below it.
  const lift = G.vec.mul(s.n, liveValue());
  const plane = G.planeFrom(G.vec.add(s.point, lift), s.n);
  const homeAt = view.toScreen(V(G.vec.add(home.top, lift)));
  const before = s.top;
  let at = null;
  handles.setActive('dome-top');
  cursor('dragging');
  const place = (top) => {
    state.sel = { ...state.sel, top: top || undefined };
    if (state.live && state.live.kind === 'dome') {
      state.live.sel = state.sel;
      const value = state.live.steps.value;
      view.previewRound(state.live.bodyId, value ? G.domeOutline(mesh, s.face, s.n, value, top) : null);
    }
    updateHandles();
  };
  const finish = () => {
    handles.setActive(null);
    setLabel(null);
    cursor('');
  };
  return {
    type: 'drag',
    move(pos) {
      at = pos;
      const uv = planeUV(plane, pos);
      if (!uv) return;
      const near = Math.hypot(pos.x - homeAt.x, pos.y - homeAt.y) < 14;
      const want = near ? null : G.vec.sub(G.fromPlane(plane, ...uv), lift);
      const found = want && G.domeTop(mesh, s.face, s.n, want);
      if (want && !found) return void setLabel('The whole outline must be seen from the top', () => ({ x: at.x, y: at.y - 34 }), true);
      place(want);
      const off = want ? G.vec.len(G.vec.sub(want, home.top)) : 0;
      setLabel(off ? `${U.length(off)} from the middle` : 'Middle', () => ({ x: at.x, y: at.y - 34 }));
    },
    end() {
      finish();
      const live = state.live;
      if (live && live.kind === 'dome' && live.steps.value && !live.finishing) {
        clearLivePreview();
        if (state.sel.top !== before) {
          live.steps.request(live.steps.value, true);
          liveCommit().then(() => {
            if (state.live === live && live.steps.failed) {
              live.sel = state.sel = s;
              showSelection();
            }
          });
        }
      }
      updateChrome();
    },
    cancel() {
      finish();
      if (state.live?.kind === 'dome') state.live.sel = s;
      state.sel = s;
      clearLivePreview();
      updateHandles();
    }
  };
}

function inspectorCards() {
  const s = state.sel;
  if (s.type === 'bodies') return s.ids.length === 1 ? bodyCards(s.ids[0]) : groupCards(s.ids);
  if (s.type === 'face') {
    if (!s.planar) return [h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, 'Curved face'), h('p', { class: 'icard-note' }, 'Only flat faces can be pushed, pulled or domed.'))];
    const mode = (s.dome || G.canDome(payloads.get(s.key), s.face)) && segmented([[false, 'Pull', 'Move the whole face out or in'], [true, 'Dome', 'Raise the face into a smooth dome, or sink it into a dish']],
      () => state.sel.dome === true, setFaceMode);
    const size = s.dome ? liveField('Dome', -2000, 'The height of the dome at its top; negative sinks a dish into the face')
      : liveField('Pull', -2000, 'Positive pulls the face out; negative pushes it in');
    return [h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, 'Face'), ...(mode ? [mode] : []), size)];
  }
  if (s.type === 'edges') {
    const setStyle = (chamfer) => {
      const before = state.sel;
      if (Boolean(before.chamfer) === chamfer) return;
      const live = state.live;
      if (live?.finishing) {
        live.finishing.then(() => { if (state.sel === before) setStyle(chamfer); });
        return;
      }
      state.sel = { ...before, chamfer };
      for (const sync of syncs) sync();
      renderDims();
      if (live && live.steps.value) {
        live.steps.request(live.steps.value, true);
        liveCommit().then(() => {
          if (state.live === live && live.steps.failed) { state.sel = before; showSelection(); }
        });
      }
    };
    const size = edgeSize();
    const length = size && numField({
      label: size.kind === 'circle' ? 'Radius' : 'Length', min: 0.1, max: 2000,
      title: size.kind === 'circle' ? 'The radius of a plain round post or hole' : undefined,
      get: () => (edgeSize() || size).value, set: setEdgeSize, disabled: () => liveValue() !== 0
    });
    const label = h('h3', { class: 'icard-label' }, s.edges.length === 1 ? 'Edge' : `${s.edges.length} edges`);
    // A straight edge's link button chooses what its Length does: linked, the object stretches
    // along the edge; unlinked, the edge alone changes and the object tapers.
    let head = label;
    if (size && size.kind !== 'circle') {
      const button = h('button', { type: 'button', class: 'icon-btn link-btn', 'aria-label': 'Link the length' });
      const sync = () => {
        button.innerHTML = icon(edgeLinked ? 'link' : 'unlink');
        button.setAttribute('aria-pressed', String(edgeLinked));
        button.title = edgeLinked ? 'Linked: a new length stretches the object along the edge'
          : 'Unlinked: a new length changes this edge alone, centered, and tapers the face nearer you';
      };
      button.addEventListener('click', () => {
        edgeLinked = !edgeLinked;
        sync();
      });
      syncs.push(sync);
      sync();
      head = h('div', { class: 'icard-head' }, label, button);
    }
    return [h('section', { class: 'icard icard-top' }, head,
      length,
      segmented([[false, 'Round'], [true, 'Chamfer']], () => state.sel.chamfer === true, setStyle),
      liveField('Size', 0, 'The radius of a round edge, or the width cut from a chamfered one'))];
  }
  if (s.type === 'sketch') return sketchCards(s.id);
  if (s.type === 'sketches') {
    // In the order they were picked: the first is the one the others are merged into or cut from.
    const list = h('ol', { class: 'multi-list' }, ...s.ids.map((id) => h('li', {}, drawName(sketchOf(id).profile))));
    const pair = s.ids.length === 2 && s.ids.every((id) => !sketchOf(id).axis);
    return [h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, `${s.ids.length} drawings`), list,
      h('div', { class: 'mini-actions is-split' }, action('trash', 'Delete', remove, 'danger'))),
      // Two drawings: the second can be swept along the first.
      ...(pair ? [sweepTool.pairCard(s.ids)] : [])];
  }
  return [
    h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, 'Model'),
      textField({ label: 'Name', title: 'Names the files that are saved and exported', get: () => state.doc.name, set: setModelName }),
      readings([['Overall size', () => (modelBox() ? sizeText(modelBox()) : '–')]]))
  ];
}

// The taper or twist of the drawing being pulled (name): how far its sides lean in, or how far it
// turns, as it rises. A solid already pulled up is made again with it, and keeps the one it had if
// that cannot be done.
function setPullShape(id, name, value) {
  const change = { [name]: value || undefined };
  const live = state.live;
  if (live?.finishing && live.kind === 'extrude') {
    return live.finishing.then(() => { if (state.live === live) setPullShape(id, name, value); });
  }
  if (!(live && live.kind === 'extrude' && live.steps.value !== 0)) return changeSketch(id, change);
  const before = live.sketch;
  live.sketch = { ...before, ...change };
  live.steps.request(live.steps.value, true);
  return liveCommit().then(() => {
    if (state.live === live && live.steps.failed) live.sketch = before;
    renderInspector();
  });
}

// The radius of a curved side of a polygon, and the side bent to a wanted radius: the shorter
// way round, bowing to the side it already does. Returns what changes in the profile, or null.
const sideOf = (f, i) => [f.pts[i], f.pts[(i + 1) % f.pts.length]];
function arcPatch(f, i, radius) {
  const [a, b] = sideOf(f, i);
  const half = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
  if (radius < half - 1e-9) {
    toast(`This side is ${U.length(half * 2)} long, so its radius is at least ${U.length(half)}.`);
    return null;
  }
  const bulge = Math.sign(f.bulges[i]) * (radius - Math.sqrt(Math.max(0, radius * radius - half * half)));
  const bulges = f.bulges.map((value, j) => (j === i ? bulge : value));
  if (G.crossesItself(G.outline2d({ ...f, bulges }))) {
    toast('With that radius the outline would cross itself.');
    return null;
  }
  return { bulges };
}

const drawName = (f) => (f.kind === 'circle' && f.ry ? 'Ellipse' : f.kind === 'shape' && f.offset ? 'Offset outline' : DRAW_NAMES[f.kind]);
const COMBO_WORDS = { merge: 'Added', subtract: 'Cut away', intersect: 'Overlap with' };

// The fields for a drawing's own sizes (see sizeSpecs). first: its profile as the fields are
// built; f: its profile now; edit(change, fail): changes it, where change(profile) gives what is
// new in it, or null. font: the picker for text, if it has one.
function profileFields(first, f, edit, still, axis, font) {
  const { kind } = first;
  const size = (text, get, set, more = {}) => numField({ label: text, min: 0.1, max: 2000, get: () => get(f()), set: (value) => edit((p) => set(value, p)), disabled: still, ...more });
  const fields = sizeSpecs(first, axis).map((spec) => size(spec.name, spec.get, spec.set));
  if (kind === 'poly') {
    fields.push(readings([['Corners', () => String(f().pts.length)]]));
    let arcs = 0;
    (first.bulges || []).forEach((bulge, i) => {
      if (bulge) fields.push(numField({ label: `Arc ${++arcs}`, title: 'The radius of this curved side', min: 0.1, max: 1e5, get: () => (G.arcOf(...sideOf(f(), i), f().bulges[i]) || { radius: 0 }).radius, set: (radius) => edit((p) => arcPatch(p, i, radius)), disabled: still }));
    });
  } else if (kind === 'text') {
    fields.push(
      textField({ label: 'Words', get: () => f().text, set: (text) => edit(() => ({ text }), 'Those words cannot be made in this font.'), disabled: still }),
      font ? font() : null,
      size('Letter size', (p) => p.size, (value) => ({ size: value })),
      numField({ label: 'Angle', unit: '°', digits: 1, min: -360, max: 360, get: () => f().angle || 0, set: (angle) => edit(() => ({ angle })), disabled: still }));
  } else if (kind === 'shape') {
    const width = (p) => { const box = G.box2d(G.rimOf({ profile: p })); return box[2] - box[0]; };
    fields.push(
      size('Width', width, (value, p) => {
        const c = G.profileCenter(p);
        const by = value / width(p);
        return G.movedProfile(p, [c[0] * (1 - by), c[1] * (1 - by)], by);
      }, { title: 'Its height changes with it' }),
      readings([['Size', () => G.profileLabel(f())]]));
  } else if (kind === 'free') fields.push(readings([['Size', () => G.profileLabel(f())]]));
  return fields.filter(Boolean);
}

// The fields for where a drawing is (see placeSpecs). k: the drawing now.
function placeFields(first, i, k, still) {
  return placeSpecs(first, i).map((spec) => numField({ label: spec.name, title: spec.title, min: spec.min, max: 2000, get: () => spec.get(k()),
    set: (value) => slideProfile(first.id, i, spec.shift(value, k())), disabled: still }));
}

// The cards for a drawing: its own sizes, and then what makes a solid of it.
function sketchCards(id) {
  const first = activeSketch();
  const k = () => activeSketch() || first;
  const f = () => k().profile;
  const { kind } = first.profile;
  const axis = Boolean(first.axis);
  const still = () => liveValue() !== 0; // its sizes are settled once it is being pulled
  const edit = (change, fail) => editProfile(id, null, change, fail);
  const fields = profileFields(first.profile, f, edit, still, axis, () => fontPicker(() => f().font || '', (font) => setSketchFont(id, font), { sketch: id }, still));
  // The outline of what a drawing has no sizes of its own for: what it comes to.
  const rimSize = () => {
    const rim = G.rimOf(k());
    if (!rim.length) return '–';
    const box = G.box2d(rim);
    return `${U.len(box[2] - box[0], 1)} × ${U.length(box[3] - box[1], 1)}`;
  };
  if (kind === 'combo') fields.push(readings([['Size', rimSize]]));
  else fields.push(...placeFields(first, null, k, still));

  // A wall along the outline in place of the whole area.
  if (WALLED.includes(kind)) {
    fields.push(numField({ label: 'Wall', min: 0, max: 500, title: 'Keeps only a wall this thick along the outline; 0 fills the drawing', get: () => (k().wall ? k().wall.t : 0), disabled: still,
      set: (t) => changeSketch(id, (now) => ({ wall: t > 0 ? { t, out: Boolean(now.wall && now.wall.out) } : undefined }), MESSAGES.NO_WALL) }));
    if (first.wall) {
      fields.push(segmented([[false, 'Inside', 'The wall goes inside the outline'], [true, 'Outside', 'The wall goes around the outline']], () => Boolean(k().wall && k().wall.out), (out) => {
        if (!still()) changeSketch(id, (now) => (now.wall && Boolean(now.wall.out) !== out ? { wall: { ...now.wall, out } } : null), MESSAGES.NO_WALL);
      }));
    }
  }
  const cards = [h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, drawName(first.profile)),
    ...fields, h('div', { class: 'mini-actions is-split' },
      kind === 'combo' ? action('separate', 'Separate', () => separateSketch(id)) : null,
      action('trash', 'Delete', remove, 'danger')))];

  // Each of the drawings combined into this one keeps its own sizes, and its place: beside the
  // axis as any drawing there, and elsewhere from the middle of the first to its own middle.
  if (kind === 'combo') {
    first.profile.parts.forEach((part, i) => {
      const now = () => (f().parts[i] || part).profile;
      const own = [...profileFields(part.profile, now, (change, fail) => editProfile(id, i, change, fail), still, axis, null), ...placeFields(first, i, k, still)];
      cards.push(card(i ? `${COMBO_WORDS[first.profile.op]}: ${drawName(part.profile).toLowerCase()}` : drawName(part.profile), ...own));
    });
  }

  if (axis) {
    const go = h('button', { type: 'button', class: 'btn-primary' }, 'Revolve');
    go.addEventListener('click', () => revolveSketch(id));
    cards.push(card('Make solid', h('div', {}, go)));
    return cards;
  }
  cards.push(card('Make solid',
    liveField('Height', -2000, first.host != null ? 'Positive adds to the object; negative cuts into it' : undefined),
    numField({ label: 'Taper', unit: '°', digits: 1, min: -60, max: 60, title: 'Leans the sides in as they rise; negative leans them out', get: () => k().taper || 0, set: (value) => setPullShape(id, 'taper', value) }),
    numField({ label: 'Twist', unit: '°', digits: 1, min: -720, max: 720, title: 'Turns the shape about its middle as it rises; negative turns it clockwise', get: () => k().twist || 0, set: (value) => setPullShape(id, 'twist', value) })));

  // A plain circle on a face can become a hole for a screw, right through the object.
  if (kind === 'circle' && !first.profile.ry && !first.wall && first.host != null) {
    const fid = `field-${++fieldCount}`;
    const sizes = h('select', { id: fid, class: 'bed-select' }, h('option', { value: '' }, 'Choose a size'), ...SCREWS.map(([name, dia]) => h('option', { value: name }, `${name} · ${U.length(dia)} hole`)));
    const go = h('button', { type: 'button', class: 'btn-primary' }, 'Make the hole');
    sizes.addEventListener('change', () => {
      const chosen = SCREWS.find(([name]) => name === sizes.value);
      if (chosen && !still()) edit(() => ({ r: chosen[1] / 2 }));
    });
    go.addEventListener('click', () => makeHole(id));
    syncs.push(() => {
      const fits = screwFor(k());
      sizes.value = fits ? fits[0] : '';
      sizes.disabled = still();
      go.disabled = !fits || still();
    });
    cards.push(card('Screw hole',
      h('div', { class: 'field' }, h('label', { for: fid, class: 'field-stack-label', title: 'Sets the circle to the clearance hole for that screw' }, 'Screw'), sizes),
      segmented([[false, 'Plain'], [true, 'Countersunk', 'Widened at the face for a flat-headed screw']], () => screwSunk, (sunk) => {
        screwSunk = sunk;
        for (const sync of syncs) sync();
      }),
      h('div', {}, go)));
  }
  // Last: its outline can be the path of a sweep, where it is one outline.
  if (!['combo', 'text'].includes(kind) && !(kind === 'shape' && (first.profile.parts.length !== 1 || first.profile.parts[0].holes.length))) cards.push(sweepTool.pathCard(id));
  return cards;
}

// Every object, each a button that selects it (one inside another cannot be tapped), with what
// would stop it printing as placed, and an eye and a padlock that hide and lock it: a hidden or
// locked object cannot be tapped, so it is brought back from here. The objects of a group are
// listed under it; the group's own row selects, hides and locks them together. The list stays
// under whatever is selected, so that with Select several or Shift an object can be added or
// taken out from here too. Hidden on an empty bed.
function objectsCard() {
  const list = h('ul', { class: 'issue-list' });
  const section = card('Objects', list);
  let doc, selection;
  const pick = (ids, event) => {
    if (!(event.shiftKey || state.multi)) return select({ type: 'bodies', ids });
    const had = selectedIds();
    const next = ids.every((id) => had.includes(id)) ? had.filter((id) => !ids.includes(id)) : [...had, ...ids.filter((id) => !had.includes(id))];
    return select(next.length ? { type: 'bodies', ids: next } : NONE);
  };
  // The eye and the padlock of an object, or of a group (named by its first object).
  const marks = (b, name) => [['hidden', 'eyeOff', 'eye', 'Show', 'Hide'], ['locked', 'lock', 'unlock', 'Unlock', 'Lock']].map(([flag, onIcon, offIcon, undo, verb]) => {
    const on = Boolean(b[flag]);
    const button = h('button', { type: 'button', class: 'obj-mark', 'aria-pressed': String(on), 'aria-label': `${on ? undo : verb} ${name}`, title: on ? undo : verb, html: icon(on ? onIcon : offIcon) });
    button.addEventListener('click', () => setMark(b.id, flag, !on));
    return button;
  });
  const sync = () => {
    if (doc === state.doc && selection === state.sel) return;
    doc = state.doc;
    selection = state.sel;
    const issues = printIssues();
    const chosen = selectedIds();
    section.hidden = !state.doc.bodies.length;
    const row = (b) => {
      const text = issues.get(b.id);
      const button = h('button', { type: 'button', class: 'issue', 'aria-pressed': String(chosen.includes(b.id)), disabled: !O.isFree(b) }, h('span', { class: 'multi-dot', style: `--c:${b.color}` }), h('span', { class: 'issue-name' }, b.name), text ? h('span', { class: 'issue-text' }, text) : null);
      button.addEventListener('click', (event) => pick([b.id], event));
      return button;
    };
    list.replaceChildren(...O.listRows(state.doc).map(({ group, bodies }) => {
      const [first] = bodies;
      const markClass = `${first.hidden ? ' is-hidden' : ''}${first.locked ? ' is-locked' : ''}`;
      if (!group) return h('li', { class: `obj-row${markClass}` }, row(first), ...marks(first, first.name));
      const ids = bodies.map((b) => b.id);
      const head = h('button', { type: 'button', class: 'issue obj-group-name', 'aria-pressed': String(ids.every((id) => chosen.includes(id))), disabled: !O.isFree(first), html: icon('group') }, h('span', { class: 'issue-name' }, 'Group'));
      head.addEventListener('click', (event) => pick(ids, event));
      return h('li', { class: `obj-group${markClass}` }, h('div', { class: 'obj-row' }, head, ...marks(first, 'the group')),
        h('ul', { class: 'issue-list obj-members' }, ...bodies.map((b) => h('li', {}, row(b)))));
    }));
  };
  syncs.push(sync);
  sync();
  return section;
}

// Hides or locks an object, or shows or unlocks it, and the group it is in with it.
function setMark(id, flag, on) {
  return run(async () => {
    endLive();
    setDoc(O.flagged(state.doc, id, flag, on));
  });
}

// Group, on the toolbar: the selected objects become a group, or the group they are of is taken
// apart (O.groupAction says which). only: 'group' or 'ungroup', for the keys that do just one.
function groupButton(only = null) {
  const ids = selectedIds();
  const action = O.groupAction(state.doc, ids);
  if (!action || (only && only !== action)) return undefined;
  return run(async () => {
    endLive();
    setDoc(action === 'group' ? O.grouped(state.doc, ids) : O.ungrouped(state.doc, ids));
  });
}

// The Group button reads Ungroup while the selection is a group, or part of one.
function syncGroupButton(ids) {
  const button = $('btn-group');
  const action = O.groupAction(state.doc, ids);
  const name = action === 'ungroup' ? 'ungroup' : 'group';
  button.disabled = !action;
  if (button.dataset.icon === name && button.title) return;
  button.dataset.icon = name;
  button.querySelector('svg')?.remove();
  button.insertAdjacentHTML('afterbegin', icon(name));
  button.setAttribute('aria-label', name === 'group' ? 'Group (Ctrl+G)' : 'Ungroup (Ctrl+Shift+G)');
  button.title = name === 'group' ? 'Group (Ctrl+G): the selected objects stay separate, and a tap selects them together' : 'Ungroup (Ctrl+Shift+G): the objects are selected one by one again';
}

function renderInspector() {
  const s = state.sel;
  let key = s.type;
  // A coil's wire shape is in the key too, since a shaped wire's size is labeled differently.
  if (s.type === 'bodies') {
    const prim = s.ids.length === 1 && body(s.ids[0]).prim;
    // What the primitive now is (a cone, a frustum, a threaded rod) names the card, so a change redraws it.
    key += `:${s.ids.join(',')}:${prim ? `${prim.kind}:${shapeOf(prim)}` : ''}${prim && prim.kind === 'coil' ? `:${prim.p.shape || 'round'}` : ''}`;
  }
  else if (s.type === 'face') key += `:${s.bodyId}:${s.face}:${Boolean(s.dome)}`;
  else if (s.type === 'edges') key += `:${s.bodyId}:${s.edges.join(',')}`;
  else if (s.type === 'sketches') key += `:${s.ids.join(',')}`;
  else if (s.type === 'sketch') {
    const k = activeSketch();
    if (k) key += `:${s.id}:${G.profileShape(k.profile)}:${Boolean(k.wall)}:${k.host}:${Boolean(k.axis)}`;
  }
  if (key === inspectorKey) {
    for (const sync of syncs) sync();
    return;
  }
  inspectorKey = key;
  syncs = [];
  $('inspector-body').replaceChildren(...inspectorCards(), objectsCard());
  for (const sync of syncs) sync();
}

// ---------- Toolbar, shapes rail and status ----------

// Status-bar text: the next tap an action is waiting for, or what is selected. Empty otherwise.
function hintText() {
  if (!state.ready) return '';
  if (state.busy) return 'Working…';
  // On an upright board the drawing tools draw on the board alone.
  return state.upright ? toolHint().replace('on the bed or a flat face', 'on the board') : toolHint();
}

function toolHint() {
  const s = state.sel;
  switch (state.tool) {
    case 'rect': return 'Drag on the bed or a flat face';
    case 'circle': return 'Drag out from the center';
    case 'ellipse': return 'Drag from the center to a corner';
    case 'poly':
      if (!state.poly) return 'Tap each corner on the bed or a flat face';
      return state.poly.pts.length >= 3 ? 'Tap the first or last corner to close' : 'Tap the next corner';
    case 'free': return state.poly ? 'Draw on, or end on the first point to close' : 'Draw the outline on the bed or a flat face';
    case 'revolve':
      if (state.revolve.shape === 'rect') return 'Drag a rectangle beside the axis';
      if (state.revolve.shape === 'circle') return 'Drag out from the center';
      if (state.revolve.shape === 'ellipse') return 'Drag from the center to a corner';
      if (state.revolve.shape === 'poly') {
        if (!state.poly) return 'Tap each corner of half the outline';
        return state.poly.pts.length >= 2 ? 'Tap the last corner again to finish' : 'Tap the next corner';
      }
      if (state.poly && state.poly.pts.length >= 2) return 'Draw on, or tap the last point to finish';
      return state.poly ? 'Draw on, or tap the next corner' : 'Draw half the outline beside the axis';
    case 'pick-hollow': return 'Tap the face to leave open';
    case 'pick-offset': return 'Tap the flat face to offset';
    case 'pick-dome': return 'Tap the flat face to dome';
    case 'ruler':
      if (state.ruler && !state.ruler.b) return state.ruler.size && state.ruler.size.center ? 'Tap it again to keep its size' : 'Tap the second point';
      return 'Tap two points to measure';
    default:
  }
  if (state.cut && state.cut.axis === 'line') return cutPrompt();
  if (s.type === 'bodies' && s.ids.length === 1) return `${body(s.ids[0]).name} · ${sizeText(meshOf(body(s.ids[0])).bbox)}`;
  if (s.type === 'bodies') return `${s.ids.length} objects selected`;
  if (s.type === 'sketches') return `${s.ids.length} drawings selected`;
  if (s.type === 'face') return s.planar ? 'Flat face' : 'Curved face';
  if (s.type === 'edges') return s.edges.length === 1 ? 'Edge' : `${s.edges.length} edges`;
  if (s.type === 'sketch') {
    const k = activeSketch();
    if (!k) return '';
    if (s.part != null) return 'Shape in a combined drawing';
    return k.profile.kind === 'combo' ? 'Combined drawing' : `Drawing${k.axis ? ' beside the axis' : ''}`;
  }
  return '';
}

// The first-steps card on an empty bed can be put away for good. Where the browser keeps nothing
// (a private window), it stays away until the page is reloaded.
let introHidden = stored(INTRO_KEY);

function updateChrome() {
  const ids = selectedIds();
  $('btn-undo').disabled = !state.ready || state.at <= 0;
  $('btn-redo').disabled = !state.ready || state.at >= state.history.length - 1;
  $('btn-multi').setAttribute('aria-pressed', String(state.multi));
  // Two objects or more are combined, or two drawings or more.
  for (const kind of Object.keys(BOOL_OPS)) $(`btn-${kind}`).disabled = !(ids.length >= 2 || state.sel.type === 'sketches');
  $('btn-loft').disabled = !loftPair();
  syncGroupButton(ids);
  $('btn-duplicate').disabled = !(ids.length || selectedSketches().length);
  $('btn-mirror').disabled = !(ids.length || selectedSketches().length);
  $('btn-turn').disabled = !ids.length;
  $('btn-repeat').disabled = ids.length !== 1;
  $('btn-align').disabled = ids.length < 2;
  $('btn-hollow').disabled = !canHollow();
  $('btn-offset').disabled = !canOffset();
  $('btn-dome').disabled = !canDome();
  $('btn-dome').setAttribute('aria-pressed', String(state.tool === 'pick-dome' || (state.sel.type === 'face' && state.sel.planar && Boolean(state.sel.dome))));
  $('btn-round').disabled = !ids.length || ids.some((id) => body(id)?.mesh); // a mesh's edges are its triangles'
  $('draw-on').hidden = !DRAW_TOOLS.includes(state.tool);
  for (const button of $('draw-on').querySelectorAll('[data-on]')) button.setAttribute('aria-pressed', String(state.drawOn === button.dataset.on));
  $('btn-cut').disabled = !cutTarget();
  $('btn-cut').setAttribute('aria-pressed', String(Boolean(state.cut)));
  $('btn-section').setAttribute('aria-pressed', String(Boolean(state.section)));
  $('btn-overhang').setAttribute('aria-pressed', String(state.overhangs));
  $('btn-hollow').setAttribute('aria-pressed', String(state.tool === 'pick-hollow'));
  $('btn-offset').setAttribute('aria-pressed', String(state.tool === 'pick-offset'));
  $('btn-drop').disabled = !ids.length;
  if (!$('menu-more').hidden) $('menu-more').querySelectorAll('[data-source]').forEach(syncMoreTool);
  $('btn-delete').disabled = !(ids.length || selectedSketches().length || state.rulerSel != null);
  $('btn-ruler').disabled = !state.ready || !O.shownBodies(state.doc).length;
  $('btn-ruler').setAttribute('aria-pressed', String(state.tool === 'ruler'));
  $('btn-new').disabled = isBlank();
  for (const tile of document.querySelectorAll('.part')) {
    // Revolve draws freehand itself, so that tool rests while its board is up.
    tile.disabled = !state.ready || (tile.dataset.draw === 'free' && Boolean(state.revolve));
    if (tile.dataset.draw) tile.setAttribute('aria-pressed', String([state.tool, drawTool()].includes(tile.dataset.draw)));
  }
  for (const item of document.querySelectorAll('[data-export]')) item.disabled = !O.shownBodies(state.doc).length;
  $('hint').textContent = hintText();
  $('empty-state').hidden = introHidden || !(state.ready && state.tool === 'select' && !state.doc.bodies.length && !state.doc.sketches.length);
  if (state.tool !== 'select') cursor(PICK_TOOLS.includes(state.tool) ? 'pointer' : 'draw');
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
  const groups = [['Draw', DRAW_LIST, true], ['Solids', SOLIDS, false]];
  $('shape-list').replaceChildren(...groups.map(([title, items, draws]) => {
    const grid = h('div', { class: 'shape-grid' });
    for (const [kind, text] of items) {
      const starts = FAMILY_STARTS.includes(kind) ? ' family-start' : '';
      const look = kind === 'revolve' ? ' part-make' : draws ? ' part-draw' : '';
      const tile = h('button', { type: 'button', class: `part${look}${starts}`, disabled: true, html: `${shapeArt(kind)}<span class="part-name">${text}</span>` });
      if (TOOL_TILES.includes(kind)) {
        tile.dataset.draw = kind;
        tile.setAttribute('aria-pressed', 'false');
        tile.addEventListener('click', () => {
          endLive();
          state.sel = NONE;
          // While the Revolve board is up, the shape tools draw on it.
          if (state.revolve && BOARD_SHAPES.includes(kind)) {
            if (state.tool !== 'revolve') setTool('revolve', false);
            setBoardShape(kind);
          } else setTool(state.tool === kind ? 'select' : kind, false);
          refresh();
        });
      } else if (kind === 'parts') {
        // The Parts tile opens its menu beside the rail (RAIL_MENUS, placeRailMenu); a chevron marks it.
        Object.assign(tile, { id: 'btn-parts', title: 'Spring, threaded rod, threaded hole, spur gear, rack or worm' });
        tile.setAttribute('aria-haspopup', 'menu');
        tile.setAttribute('aria-expanded', 'false');
        tile.setAttribute('aria-controls', 'menu-parts');
        tile.insertAdjacentHTML('beforeend', '<svg class="part-more" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 6l6 6-6 6"/></svg>');
        tile.classList.remove('family-start');
        grid.append(h('div', { class: 'menu-wrap family-start' }, tile));
        continue;
      } else if (kind === 'text') {
        // The Text tile asks for the words in a box beside the rail (RAIL_MENUS, placeRailMenu).
        tile.id = 'btn-text';
        tile.setAttribute('aria-haspopup', 'dialog');
        tile.setAttribute('aria-expanded', 'false');
        tile.setAttribute('aria-controls', 'menu-text');
        tile.classList.remove('family-start');
        grid.append(h('div', { class: 'menu-wrap family-start' }, tile));
        continue;
      } else {
        tile.addEventListener('click', () => addSolid(kind));
      }
      grid.append(tile);
    }
    return h('div', { class: 'shape-group' }, h('h3', { class: 'ds-label' }, title), grid);
  }));
  scrollHints($('shape-list'));
}

function fitView() {
  view.fit(modelBox());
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
    const face = h('button', { type: 'button', class: `cube-face cube-${name}`, style: `transform: matrix3d(${[...x, 0, ...y, 0, ...n, 0, ...corner, 1].join(',')})` }, name);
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
  $('btn-home').addEventListener('click', () => view.setView('home', modelBox()));
}

// ---------- Files ----------

// The BREP text of each shape, in order. A shape never changes, so its text is asked of the kernel
// once and kept until the shape is freed (collect).
async function brepsOf(keys) {
  const missing = [...new Set(keys)].filter((key) => !brepTexts.has(key));
  if (missing.length) (await kernel.call('brep', { keys: missing })).forEach((text, i) => brepTexts.set(missing[i], text));
  return keys.map((key) => brepTexts.get(key));
}

// A document as a file holds it. brepOf(body): what stands for the body's shape.
function docData(doc, brepOf) {
  return {
    format: 'panphy3d',
    version: 1,
    units: 'mm',
    name: doc.name,
    bed: doc.bed,
    snap: state.snap,
    nozzle: state.nozzle,
    bodies: doc.bodies.map((b) => ({ name: b.name, color: b.color, prim: b.prim, brep: brepOf(b), ...O.savedMarks(b) })),
    sketches: doc.sketches.map((k) => ({ plane: k.plane, profile: k.profile, host: doc.bodies.findIndex((b) => b.id === k.host), ...(k.wall ? { wall: k.wall } : {}), ...(k.taper ? { taper: k.taper } : {}), ...(k.twist ? { twist: k.twist } : {}), ...(k.axis ? { axis: true } : {}) }))
  };
}

async function modelData() {
  const doc = state.doc;
  await brepsOf(doc.bodies.map((b) => b.key));
  return docData(doc, (b) => brepTexts.get(b.key));
}

// The last undo steps, for the autosave (see js/history-store.js): null where there are none.
async function historyData() {
  const { history, at } = state;
  if (at < 1) return null;
  // The text of every shape the steps that may be kept use, so that their sizes are known.
  await brepsOf(history.slice(Math.max(0, at - STEPS_KEPT), at + 1).flatMap((doc) => doc.bodies.map((b) => b.key)));
  const steps = stepsToKeep(history, at, (key) => brepTexts.get(key)?.length);
  if (steps.length < 2) return null;
  return {
    version: 1,
    shapes: Object.fromEntries(extraKeys(steps).map((key) => [key, brepTexts.get(key)])),
    steps: steps.map((doc) => ({ ...docData(doc, (b) => `#${b.key}`), ids: { bodies: doc.bodies.map((b) => b.id), sketches: doc.sketches.map((k) => k.id) } }))
  };
}

// The undo steps saved with the model come back behind it, once the model itself is shown.
function restoreHistory() {
  return run(async () => {
    const shownDoc = state.doc;
    let docs = null;
    try {
      docs = await restoredSteps(await autosave.loadHistory(), shownDoc, {
        clean: cleanModel,
        load: async (texts) => (await kernel.call('load', { breps: texts })).map((mesh) => keep(mesh).key),
        shown: (sketch) => withShown(sketch),
        newId
      });
    } catch { /* the model is back without its steps */ }
    // Nothing has been done meanwhile: commands run one after another, and this one was first.
    if (!docs || state.doc !== shownDoc || state.history.length !== 1) return;
    state.history = [...docs, shownDoc];
    state.at = docs.length;
    updateChrome();
  });
}

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const isPoint = (value, n) => Array.isArray(value) && value.length === n && value.every(isNumber);

const isPlane = (plane) => Boolean(plane) && isPoint(plane.o, 3) && isPoint(plane.x, 3) && isPoint(plane.n, 3);
const isPoints = (pts, least) => Array.isArray(pts) && pts.length >= least && pts.length <= 500 && pts.every((pt) => isPoint(pt, 2));
// One loop of an imported shape: where it starts, then its sides, straight or curved.
const isLoop = (loop) => Array.isArray(loop) && loop.length >= 2 && loop.length <= 5001 && isPoint(loop[0], 2) && loop.slice(1).every((side) => isPoint(side, 2) || isPoint(side, 6));

// A drawing's profile from a file, with only what belongs to it, or null if it is not one. Drawings
// combined into one may themselves be combined ones, a few deep.
function cleanProfile(f, depth = 0) {
  if (!f) return null;
  if (f.kind === 'combo') {
    if (depth >= 6 || !BOOL_OPS[f.op] || !Array.isArray(f.parts) || f.parts.length < 2 || f.parts.length > 60) return null;
    const parts = f.parts.map((part) => {
      const profile = part && cleanProfile(part.profile, depth + 1);
      const wall = profile && WALLED.includes(profile.kind) ? cleanWall(part.wall) : null;
      return profile && { profile, ...(wall ? { wall } : {}) };
    });
    return parts.every(Boolean) ? { kind: 'combo', op: f.op, parts } : null;
  }
  if (f.kind === 'rect') return [f.cx, f.cy, f.w, f.h].every(isNumber) && f.w > 0 && f.h > 0 ? { kind: 'rect', cx: f.cx, cy: f.cy, w: f.w, h: f.h } : null;
  if (f.kind === 'circle') {
    if (![f.cx, f.cy, f.r].every(isNumber) || f.r <= 0) return null;
    return { kind: 'circle', cx: f.cx, cy: f.cy, r: f.r, ...(isNumber(f.ry) && f.ry > 0 ? { ry: f.ry } : {}) };
  }
  if (f.kind === 'poly') {
    const bent = Array.isArray(f.bulges) && f.bulges.length === (f.pts || []).length && f.bulges.every(isNumber) && f.bulges.some(Boolean);
    return isPoints(f.pts, bent ? 2 : 3) ? { kind: 'poly', pts: f.pts, ...(bent ? { bulges: f.bulges } : {}) } : null;
  }
  if (f.kind === 'free') {
    if (!isPoints(f.pts, 3)) return null;
    // Curved stretches among straight sides: in order, three points or more, none round the end.
    const runs = Array.isArray(f.runs) ? f.runs : [];
    const good = runs.every((run, i) => Array.isArray(run) && run.length === 2 && run.every(Number.isInteger)
      && run[0] >= (i ? runs[i - 1][1] : 0) && run[1] > run[0] + 1 && run[1] <= f.pts.length);
    if (!good || !runs.length) return { kind: 'free', pts: f.pts };
    // Among the curves, sides that are arcs.
    const bent = Array.isArray(f.bulges) && f.bulges.length === f.pts.length && f.bulges.every(isNumber) && f.bulges.some(Boolean);
    return { kind: 'free', pts: f.pts, runs: runs.map((run) => [run[0], run[1]]), ...(bent ? { bulges: f.bulges } : {}) };
  }
  if (f.kind === 'text') {
    if (typeof f.text !== 'string' || !f.text.trim() || f.text.length > TEXT_MAX || ![f.size, f.cx, f.cy].every(isNumber) || f.size <= 0) return null;
    return { kind: 'text', text: f.text, size: f.size, font: typeof f.font === 'string' ? f.font.slice(0, 40) : '', cx: f.cx, cy: f.cy, angle: isNumber(f.angle) ? f.angle : 0 };
  }
  if (f.kind === 'shape') {
    const good = Array.isArray(f.parts) && f.parts.length >= 1 && f.parts.length <= 400
      && f.parts.every((part) => part && isLoop(part.outer) && Array.isArray(part.holes) && part.holes.length <= 400 && part.holes.every(isLoop));
    return good ? { kind: 'shape', parts: f.parts.map((part) => ({ outer: part.outer, holes: part.holes })), ...(f.offset === true ? { offset: true } : {}) } : null;
  }
  return null;
}
const cleanWall = (wall) => (wall && isNumber(wall.t) && wall.t > 0 ? { t: wall.t, out: wall.out === true } : null);
// Whether a plane is one a Revolve board stands on: upright across the view from the front, with
// its origin, where the axis stands, on the bed.
const isAxisPlane = (plane) => Math.abs(plane.o[2]) < 1e-6 && Math.hypot(plane.x[0] - 1, plane.x[1], plane.x[2]) < 1e-6 && Math.hypot(plane.n[0], plane.n[1] + 1, plane.n[2]) < 1e-6;

// Checks a saved model before any of it is used: files can come from anywhere.
function cleanModel(data) {
  if (!data || data.format !== 'panphy3d' || !Array.isArray(data.bodies) || data.bodies.length > 500) throw new Error('BAD_FILE');
  const size = (value) => (isNumber(value) ? Math.max(20, Math.min(1000, value)) : 180);
  const bodies = data.bodies.map((b) => {
    if (!b || typeof b.brep !== 'string') throw new Error('BAD_FILE');
    let prim = null;
    const r = b.prim && b.prim.kind === 'revolve' && b.prim.p;
    // A revolved drawing; before drawings were kept beside the axis, a revolved outline.
    const spun = r && isPoint(b.prim.m, 16) && isNumber(r.angle) && r.angle > 0 && r.angle <= 360 && cleanProfile(r.profile);
    if (spun) {
      const wall = WALLED.includes(spun.kind) ? cleanWall(r.wall) : null;
      prim = { kind: 'revolve', p: { profile: spun, ...(wall ? { wall } : {}), angle: r.angle }, m: b.prim.m };
    } else if (r && isPoint(b.prim.m, 16) && isNumber(r.angle) && r.angle > 0 && r.angle <= 360 && Array.isArray(r.pts)
      && r.pts.length >= 2 && r.pts.length <= 500 && r.pts.every((pt) => isPoint(pt, 2))) {
      prim = { kind: 'revolve', p: { pts: r.pts, closed: r.closed === true, smooth: r.smooth === true, angle: r.angle }, m: b.prim.m };
      const runs = Array.isArray(r.runs) ? r.runs : [];
      // Curves in order, each over at least two points, apart from one another.
      const good = runs.every((run, i) => Array.isArray(run) && run.length === 2 && run.every(Number.isInteger)
        && run[0] >= (i ? runs[i - 1][1] : 0) && run[1] > run[0] + 1 && run[1] < r.pts.length);
      if (!good) prim = null;
      else {
        if (runs.length) prim.p.runs = runs.map((run) => [run[0], run[1]]);
        if (Array.isArray(r.bulges) && r.bulges.length === r.pts.length && r.bulges.every(isNumber) && r.bulges.some(Boolean)) prim.p.bulges = r.bulges;
      }
    }
    // A loft, with the drawings it was made from.
    const drawn = (part) => {
      const profile = part && cleanProfile(part.profile);
      const wall = profile && WALLED.includes(profile.kind) ? cleanWall(part.wall) : null;
      return profile && { profile, ...(wall ? { wall } : {}) };
    };
    const made = b.prim && b.prim.kind === 'loft' && isPoint(b.prim.m, 16) && b.prim.p;
    if (made && isNumber(made.h) && made.h > 0 && drawn(made.a) && drawn(made.b)) {
      prim = { kind: 'loft', p: { a: drawn(made.a), b: drawn(made.b), h: made.h }, m: b.prim.m };
    }
    const swept = b.prim && b.prim.kind === 'sweep' && isPoint(b.prim.m, 16) && cleanSweep(b.prim.p, { cleanProfile, cleanWall, walled: WALLED });
    if (swept) prim = { kind: 'sweep', p: swept, m: b.prim.m };
    const t = b.prim && b.prim.kind === 'text' && b.prim.p;
    if (t && isPoint(b.prim.m, 16) && typeof t.text === 'string' && t.text.trim() && t.text.length <= TEXT_MAX
      && isNumber(t.size) && t.size > 0 && isNumber(t.h) && t.h > 0) {
      const font = typeof t.font === 'string' ? t.font.slice(0, 40) : '';
      prim = { kind: 'text', p: { text: t.text, size: t.size, h: t.h, font }, m: b.prim.m };
    }
    const p = b.prim && PRIM_DEFAULTS[b.prim.kind] && b.prim.p;
    if (p && isPoint(b.prim.m, 16) && Object.keys(PRIM_DEFAULTS[b.prim.kind]).every((name) => isNumber(p[name]) && p[name] >= 0)) {
      prim = { kind: b.prim.kind, p: Object.fromEntries(Object.keys(PRIM_DEFAULTS[b.prim.kind]).map((name) => [name, p[name]])), m: b.prim.m };
      if (b.prim.kind === 'coil' && COIL_SHAPES.includes(p.shape) && p.shape !== 'round') prim.p.shape = p.shape;
      if (b.prim.kind === 'coil' && p.solid === true) prim.p.solid = true;
      // A cylinder's or prism's top is kept once it is set.
      if ((b.prim.kind === 'cylinder' || b.prim.kind === 'prism') && isNumber(p.top) && p.top >= 0) prim.p.top = p.top;
      if (b.prim.kind === 'coil' && isNumber(p.clear) && p.clear > 0 && p.clear <= 1) prim.p.clear = p.clear;
    }
    return { name: String(b.name || 'Solid').slice(0, 40), color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : PALETTE[0], prim, brep: b.brep, ...O.cleanMarks(b) };
  });
  const sketches = (Array.isArray(data.sketches) ? data.sketches : []).slice(0, 500).map((k) => {
    const profile = k && isPlane(k.plane) && cleanProfile(k.profile);
    if (!profile) return null;
    const wall = WALLED.includes(profile.kind) ? cleanWall(k.wall) : null;
    const taper = isNumber(k.taper) && k.taper && Math.abs(k.taper) <= 60 ? k.taper : 0;
    const twist = isNumber(k.twist) && k.twist && Math.abs(k.twist) <= 720 ? k.twist : 0;
    const axis = k.axis === true && isAxisPlane(k.plane);
    return { plane: { o: k.plane.o, x: k.plane.x, n: k.plane.n }, profile, host: axis || !Number.isInteger(k.host) ? -1 : k.host, ...(wall ? { wall } : {}), ...(taper && !axis ? { taper } : {}), ...(twist && !axis ? { twist } : {}), ...(axis ? { axis } : {}) };
  }).filter(Boolean);
  const name = typeof data.name === 'string' ? data.name.trim().slice(0, TEXT_MAX) : '';
  return { name, bed: { w: size(data.bed && data.bed.w), d: size(data.bed && data.bed.d) }, snap: U.isSnap(data.snap) ? data.snap : 1, nozzle: NOZZLES.includes(data.nozzle) ? data.nozzle : 0.4, bodies, sketches };
}

async function loadModel(data, record, fallbackName = MODEL_NAME) {
  const model = cleanModel(data);
  const meshes = model.bodies.length ? await kernel.call('load', { breps: model.bodies.map((b) => b.brep) }) : [];
  clearRulers(); // only once the file has opened
  const bodies = model.bodies.map((b, i) => ({ id: newId(), name: b.name, color: b.color, key: keep(meshes[i]).key, prim: b.prim, ...O.cleanMarks(b) }));
  // What a drawing with a wall, or one of text, looks like is worked out again. Text in a font
  // that is not on this device is drawn in the built-in one; a drawing that still cannot be
  // worked out is left out.
  const sketches = [];
  for (const { host, ...k } of model.sketches) {
    for (const text of G.textsIn(k.profile)) if (!fontKnown(text.font)) text.font = '';
    try {
      sketches.push(await withShown({ id: newId(), ...k, host: bodies[host] ? bodies[host].id : null }));
    } catch { /* left out */ }
  }
  for (const b of bodies) {
    const [, base, n] = b.name.match(/^(.*) (\d+)$/) || [];
    if (base) nameCount[base] = Math.max(nameCount[base] || 0, Number(n));
  }
  colorCount = Math.max(colorCount, bodies.length);
  state.snap = U.snapNow(model.snap); // as one of the steps of the unit in use
  state.nozzle = model.nozzle;
  state.sel = NONE;
  inspectorKey = null;
  setDoc({ bodies, sketches, bed: model.bed, name: model.name || fallbackName }, record);
}

let saveTimer = 0;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try { await autosave.save(await modelData(), await historyData()); } catch { /* the shapes changed meanwhile: the next save has them */ }
  }, 900);
}

// The model's name as a file name: without the characters file systems refuse.
const fileName = () => state.doc.name.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || MODEL_NAME;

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
      // An outline half drawn on the old model goes with it.
      setTool('select');
      fitView();
    } catch {
      toast('That file could not be opened as a PanPhy3D model.');
    }
  });
}

// New model removes every object and drawing and resets the name in one step that Undo brings
// back; the bed size stays.
const isBlank = () => !state.doc.bodies.length && !state.doc.sketches.length && state.doc.name === MODEL_NAME;

function newModel() {
  if (isBlank()) return undefined;
  return run(async () => {
    endLive();
    setTool('select', false);
    state.sel = NONE;
    clearRulers();
    setDoc({ ...emptyDoc(), bed: state.doc.bed });
    view.setView('home');
    toast('New model. Undo brings the old one back.');
  });
}

// New model asks first, until the person ticks Don't show again.
function newButton() {
  if (stored(NEW_WARN_KEY)) {
    newModel();
    return;
  }
  closeMenus();
  $('new-skip').checked = false;
  $('new-dialog').returnValue = '';
  $('new-dialog').showModal();
}

function exportModel(kind) {
  return run(async () => {
    endLive();
    refresh();
    // What is shown is what is exported: a hidden object is left out.
    const bodies = O.shownBodies(state.doc);
    if (!bodies.length) return;
    const left = state.doc.bodies.length - bodies.length;
    if (left) toast(left === 1 ? 'The hidden object was left out of the file.' : `The ${left} hidden objects were left out of the file.`);
    failText = 'The file could not be made from this model.';
    const keys = bodies.map((b) => b.key);
    if (kind === 'step') {
      download(`${fileName()}.step`, new Blob([await kernel.call('step', { keys })], { type: 'model/step' }));
      return;
    }
    const parts = await kernel.call('fine', { keys });
    if (kind === 'stl') download(`${fileName()}.stl`, stlBinary(parts));
    else download(`${fileName()}.3mf`, await threeMf(parts, bodies.map((b) => b.name), bodies.map((b) => b.color)));
  });
}

// ---------- Wiring ----------

const MENUS = [['btn-file', 'menu-file'], ['btn-export', 'menu-export'], ['btn-loft', 'menu-loft'], ['btn-mirror', 'menu-mirror'], ['btn-repeat', 'menu-repeat'],
  ['btn-align', 'menu-align'], ['btn-turn', 'menu-turn'], ['btn-round', 'menu-round'], ['btn-more', 'menu-more'],
  ['btn-settings', 'menu-settings'], ['btn-parts', 'menu-parts'], ['btn-text', 'menu-text']];
const RAIL_MENUS = { 'menu-parts': 'btn-parts', 'menu-text': 'btn-text' }; // opened beside a tile of the rail
// Beside its rail tile, its middle level with the tile's, kept on the screen.
function placeRailMenu(id) {
  const tile = $(RAIL_MENUS[id]).getBoundingClientRect();
  const menu = $(id);
  const top = tile.top + tile.height / 2 - menu.offsetHeight / 2;
  menu.style.left = `${tile.right + 10}px`;
  menu.style.top = `${Math.max(8, Math.min(window.innerHeight - menu.offsetHeight - 8, top))}px`;
}

// Returns whether a menu was open. keep: whether a menu stays open, given its element.
function closeMenus(keep = () => false) {
  let was = false;
  for (const [button, menu] of MENUS) {
    if ($(menu).hidden || keep($(menu))) continue;
    was = true;
    if ($(menu).contains(document.activeElement)) $(button).focus({ preventScroll: true });
    $(menu).hidden = true;
    $(button).setAttribute('aria-expanded', 'false');
  }
  return was;
}

// The Align and Turn panels act on the selection again and again, so they stay open while objects
// are picked on the model.
const actsOnSelection = (menu) => Boolean(menu.querySelector('.align-grid, .turn-axes'));

function wireMenus() {
  const fill = { 'menu-loft': () => drawLoftPanel(), 'menu-repeat': () => drawRepeatPanel(), 'menu-align': () => drawAlignPanel(), 'menu-turn': () => drawTurnPanel(), 'menu-round': () => drawRoundPanel(), 'menu-more': drawMoreMenu,
    'menu-settings': () => drawSettingsPanel(), 'menu-text': () => { $('text-words').value = lastWords; } };
  for (const [button, menu] of MENUS) {
    $(button).addEventListener('click', () => {
      const open = $(menu).hidden;
      closeMenus();
      if (open && fill[menu]) fill[menu]();
      $(menu).hidden = !open;
      $(button).setAttribute('aria-expanded', String(open));
      if (open && RAIL_MENUS[menu]) placeRailMenu(menu);
      if (open && menu === 'menu-text') $('text-words').select();
    });
  }
  // The Parts menu lies over the stage, beside its tile, since the rail scrolls and clips.
  for (const [part, name] of PARTS) {
    const choice = h('button', { type: 'button', role: 'menuitem', class: 'part', 'data-part': part, html: `${shapeArt(part)}<span class="part-name">${name}</span>` });
    choice.addEventListener('click', () => {
      closeMenus();
      addSolid(part);
    });
    $('menu-parts').append(choice);
  }
  // The Text box: one line for the words, added with its button or Enter.
  const words = h('input', { id: 'text-words', type: 'text', class: 'text-entry-input', 'aria-label': 'Words', maxlength: String(TEXT_MAX), autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  const addWords = () => {
    const text = words.value.trim();
    if (!text) return;
    closeMenus();
    addText(text);
  };
  words.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') event.stopPropagation();
    // Kept from the Text tile, which takes the focus back and would open the box again.
    if (event.key === 'Enter') { event.preventDefault(); addWords(); }
  });
  const ok = h('button', { type: 'button', class: 'text-entry-ok', 'aria-label': 'Add text', title: 'Add text', html: icon('check') });
  ok.addEventListener('click', addWords);
  $('menu-text').append(words, ok);
  // Each follows its tile as the rail scrolls or the window changes, and closes once the tile is out of sight.
  const follow = () => {
    for (const id of Object.keys(RAIL_MENUS)) {
      if ($(id).hidden) continue;
      const tile = $(RAIL_MENUS[id]).getBoundingClientRect();
      const list = $('shape-list').getBoundingClientRect();
      if (tile.bottom < list.top || tile.top > list.bottom) closeMenus((menu) => menu.id !== id);
      else placeRailMenu(id);
    }
  };
  $('shape-list').addEventListener('scroll', follow, { passive: true });
  window.addEventListener('resize', follow);
  for (const el of document.querySelectorAll('.axis[class*="axis-"]')) el.style.color = AXIS_COLORS[el.className.match(/axis-([xyz])/)[1]];
  for (const el of $('menu-mirror').querySelectorAll('[data-mirror]')) el.insertAdjacentHTML('afterbegin', picArt(`mirror${el.dataset.mirror.toUpperCase()}`));
  $('menu-mirror').addEventListener('click', (event) => {
    const item = event.target.closest('[data-mirror]');
    if (!item) return;
    closeMenus();
    mirrorSelection(item.dataset.mirror);
  });
  for (const button of $('draw-on').querySelectorAll('[data-on]')) button.addEventListener('click', () => setDrawOn(button.dataset.on));
  // A press outside the menus closes them, but not one that only changes the view: a drag on the
  // model (turning, panning, a pinch) or the view cube and its buttons. On the model a menu closes
  // when the press ends where it began, a tap (Align and Turn stay open for picking objects).
  document.addEventListener('pointerdown', (event) => {
    const inside = (selector) => event.target instanceof Element && event.target.closest(selector);
    if (!inside('#numpad, #dims, #dists')) numpad.close();
    if (inside('.menu-wrap, #menu-parts, #menu-text, #viewcube')) return;
    if (event.target !== canvas) {
      closeMenus();
      return;
    }
    const [x, y] = [event.clientX, event.clientY];
    const up = (end) => {
      if (end.pointerId !== event.pointerId) return;
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      if (end.type === 'pointerup' && Math.hypot(end.clientX - x, end.clientY - y) < TAP_SLOP) closeMenus(actsOnSelection);
    };
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  });
  $('menu-file').addEventListener('click', (event) => {
    const item = event.target.closest('[data-file]');
    if (!item) return;
    closeMenus();
    if (item.dataset.file === 'save') saveFile();
    else $({ open: 'file-input', import: 'import-input', picture: 'picture-input' }[item.dataset.file]).click();
  });
  $('menu-export').addEventListener('click', (event) => {
    const item = event.target.closest('[data-export]');
    if (!item) return;
    closeMenus();
    exportModel(item.dataset.export);
  });
  $('font-input').addEventListener('change', (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    fontChosen(file);
  });
  $('import-input').addEventListener('change', (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (file) importFile(file);
  });
  $('picture-input').addEventListener('change', (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (file) importPicture(file);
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
    store(INTRO_KEY, true);
    updateChrome();
    canvas.focus({ preventScroll: true });
  });
  $('btn-stop').addEventListener('click', stopWork);
  $('btn-undo').addEventListener('click', () => step(-1));
  $('btn-redo').addEventListener('click', () => step(1));
  $('btn-multi').addEventListener('click', () => {
    state.multi = !state.multi;
    updateChrome();
  });
  for (const kind of Object.keys(BOOL_OPS)) $(`btn-${kind}`).addEventListener('click', () => boolButton(kind));
  $('btn-duplicate').addEventListener('click', duplicate);
  $('btn-group').addEventListener('click', () => groupButton());
  $('btn-dome').addEventListener('click', domeButton);
  $('btn-hollow').addEventListener('click', hollowButton);
  $('btn-offset').addEventListener('click', offsetButton);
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
  $('btn-new').addEventListener('click', newButton);
  $('new-dialog').addEventListener('close', () => {
    if ($('new-dialog').returnValue !== 'new') return;
    if ($('new-skip').checked) store(NEW_WARN_KEY, true);
    newModel();
  });
  $('btn-fit').addEventListener('click', fitView);
  $('btn-ruler').addEventListener('click', () => setTool(state.tool === 'ruler' ? 'select' : 'ruler'));
  // The button beside an outline beside the Revolve axis revolves it at once.
  $('btn-revolve').addEventListener('click', () => polyClose(false, true));
  $('btn-cut-go').addEventListener('click', applyCut);
  $('btn-back').addEventListener('click', () => {
    polyBack();
    canvas.focus({ preventScroll: true });
  });
  $('btn-cut').addEventListener('click', toggleCut);
  $('btn-section').addEventListener('click', () => setSection(state.section ? null : { axis: 1 }));
  $('btn-overhang').addEventListener('click', () => {
    state.overhangs = !state.overhangs;
    refresh();
    if (state.overhangs && !unsupported().marks.size) toast('Nothing overhangs: every face can be printed without support.');
  });

  // The inspector is a column on wide screens and slides over the model on tablets and narrow
  // screens (the same query as in css/app.css).
  const narrow = matchMedia(INSPECTOR_OVER);
  const toggle = $('btn-show-inspector');
  const shown = () => (narrow.matches ? document.body.classList.contains('show-inspector') : !document.body.classList.contains('hide-inspector'));
  let kept = null;
  try { kept = localStorage.getItem(INSPECTOR_KEY); } catch { /* the defaults */ }
  const show = (on) => {
    document.body.classList.toggle('show-inspector', on);
    document.body.classList.toggle('hide-inspector', !on);
  };
  const remember = () => {
    kept = shown() ? '1' : '0';
    store(INSPECTOR_KEY, kept === '1');
  };
  const sync = () => {
    toggle.setAttribute('aria-expanded', String(shown()));
    toggle.setAttribute('aria-label', shown() ? 'Hide inspector' : 'Show inspector');
    toggle.title = shown() ? 'Hide inspector' : 'Show inspector';
  };
  toggle.addEventListener('click', () => {
    show(!shown());
    remember();
    sync();
  });
  $('btn-close-inspector').addEventListener('click', () => {
    show(false);
    remember();
    sync();
  });
  // The kept choice holds as the screen turns between a column and a sliding inspector.
  const apply = () => {
    if (kept === '1' || kept === '0') show(kept === '1');
    sync();
  };
  narrow.addEventListener('change', apply);
  apply();
}

function wireKeys() {
  for (const type of ['keydown', 'keyup']) {
    window.addEventListener(type, (event) => {
      if (event.key === 'Shift' && gesture && gesture.shiftKey) gesture.shiftKey(type === 'keydown');
    });
  }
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
    else if (command && key === 'g') groupButton(event.shiftKey ? 'ungroup' : 'group');
    else if (command && key === 'c' && selectedIds().length && !String(window.getSelection())) copySelection();
    else if (command && key === 'v' && state.clipboard) paste();
    else if (command) used = false;
    else if (key === 'Escape') {
      // A drag in progress is called off; the pointer that is still down then does nothing.
      if (gesture && !['pending', 'idle', 'look', 'pinch'].includes(gesture.type)) {
        cancelGesture();
        gesture = idleGesture();
      } else if (state.tool !== 'select') setTool('select');
      else if (state.cut) toggleCut(); // a cut being set up is put away
      else select(NONE);
    } else if (key === 'Enter' && state.poly) polyClose();
    else if (key === 'Delete' || key === 'Backspace') {
      if (state.poly) polyBack();
      else remove();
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
  openPickers();
  for (const el of document.querySelectorAll('[data-icon]')) el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
  buildShapes();
  scrollHints($('inspector-body'));
  buildCube();
  wireMenus();
  wireToolbar();
  wireKeys();
  createTips();
  window.addEventListener('panphy:theme-change', () => {
    view.applyTheme();
    updateHandles(); // the cut's grip takes the outline's color
  });
  refresh();
  view.fit(null, false);
  try {
    await kernel.call('ping');
  } catch {
    $('loader').classList.add('is-error');
    $('loader-part').textContent = '';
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
        if (modelBox()) view.fit(modelBox(), false);
        // Said, so the model is not taken for a sample: New model starts a blank one.
        if (state.doc.bodies.length || state.doc.sketches.length) toast('Your model from last time is back. New model starts a blank one.');
      } catch { /* an unreadable autosave is dropped */ }
    });
  }
  state.ready = true;
  $('loader').hidden = true;
  refresh();
  if (saved) restoreHistory();
}

start();

