/* PanPhy3D app: what every part shares: the lists of shapes and tools, the state, the view and the
   kernel, and small helpers. One of the app's parts, which run in the order js/app.js lists. */
import * as THREE from 'three';
import { createView } from './view.js?v=20261227c';
import { createHandles } from './handles.js?v=20261227c';
import { createKernelClient } from './kernel.js?v=20261227c';
import { STL_LIMIT } from './kernel-sizes.js?v=20261227c';
import * as G from './geom.js?v=20261227c';
import * as O from './objects.js?v=20261227c';
import * as U from './units.js?v=20261227c';
import { SWEEP_MESSAGES } from './sweep-path.js?v=20261227c';
import { failText } from './app-kernel.js?v=20261227c';
import { numpad } from './app-values.js?v=20261227c';

export const $ = (id) => document.getElementById(id);
export const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

// Body colors. None is close to the orange that marks what is selected.
export const PALETTE = ['#5B8DEF', '#4DB6AC', '#E57373', '#9575CD', '#E0B84C', '#81C784', '#F06292', '#A9B2C3'];
// The common solids, then Text, then the Parts menu. Each solid with flat sides is followed by
// the round one it becomes with ever more sides: Prism then Cylinder, Pyramid then Cone. All four
// have a Top diameter: a pyramid is a prism with a top of 0, and a cone a cylinder with one.
export const SOLIDS = [['box', 'Box'], ['sphere', 'Sphere'], ['prism', 'Prism'], ['cylinder', 'Cylinder'], ['pyramid', 'Pyramid'], ['cone', 'Cone'], ['torus', 'Torus'],
  ['text', 'Text'], ['parts', 'Parts']];
export const FAMILY_STARTS = ['text', 'parts']; // a small gap above each
// The Parts tile opens these. A threaded rod is a coil of triangle wire with a solid middle, and
// a threaded hole a block that the same rod screws into; gears, racks and worms of one module mesh.
export const PARTS = [['coil', 'Spring'], ['rod', 'Threaded rod'], ['tapped', 'Threaded hole'], ['gear', 'Spur gear'], ['rack', 'Rack'], ['worm', 'Worm'], ['hinge', 'Hinge']];
// Tiles that make a primitive of another kind: [kind, its sizes].
export const PRESETS = {
  rod: ['coil', { dia: 10, wire: 1.5, pitch: 1.75, turns: 12, shape: 'triangle', solid: true }],
  pyramid: ['prism', { sides: 4, dia: 20, top: 0, h: 20 }]
};
// The sizes a selected solid shows beside it, as [field, chip name]: each sits on the edge of its
// box that it measures (SIZE_SLOT). A coil's or worm's Length is its pitch times turns, or its own.
export const SIZE_CHIPS = {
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
export const SIZE_SLOT = { w: 'x', dia: 'x', size: 'x', d: 'y', tube: 'y', h: 'z', length: 'z', top: 'top' };
// What grows when a corner knob scales a primitive (counts, a wire's shape and a clearance do not):
// every length, bores and threads included, so the whole part grows evenly.
export const SCALED = { box: ['w', 'd', 'h'], cylinder: ['dia', 'top', 'h'], cone: ['dia', 'top', 'h'], prism: ['dia', 'top', 'h'], sphere: ['dia'],
  torus: ['dia', 'tube'], coil: ['dia', 'wire', 'pitch'], text: ['size', 'h'], gear: ['module', 'h', 'bore'], rack: ['module', 'w', 'h'],
  worm: ['module', 'dia', 'length', 'bore'], tapped: ['dia', 'h', 'thread', 'wire', 'pitch'], hinge: ['length', 'leaf', 'thick', 'dia'] };
export const GEAR_KINDS = ['gear', 'rack', 'worm'];
// The size a corner drag snaps to round steps, [field, name, step], so a part it fits can be typed
// to match: a gear's module, and a threaded rod's or hole's pitch.
export function snapSize(prim) {
  if (GEAR_KINDS.includes(prim.kind)) return ['module', 'Module', 0.1];
  if (prim.kind === 'tapped' || (prim.kind === 'coil' && threaded(prim.p))) return ['pitch', 'Pitch', 0.05];
  return null;
}
// Parts are made for what they do, not how they look: Low poly, Sweep all edges, moving corners,
// Shell, Offset, Dome and rounded or chamfered edges are not for them, nor any of their faces. Merged with another solid, or reshaped, a Part is a solid like any other.
const PART_KINDS = ['coil', 'tapped', 'gear', 'rack', 'worm', 'hinge'];
export const isPart = (b) => Boolean(b?.prim) && (PART_KINDS.includes(b.prim.kind) || (b.prim.kind === 'lowpoly' && PART_KINDS.includes(b.prim.p.was?.kind)));
export const PART_NOT = 'not for a Part. Merge it with another solid first.';
export const solidName = (kind) => [...SOLIDS, ...PARTS, ['frustum', 'Frustum']].find(([k]) => k === kind)[1];
// What a primitive is now, for its name: a cylinder or prism with another top is a cone, a
// pyramid or a frustum, and a coil with a solid middle a threaded rod.
export function shapeOf({ kind, p }) {
  if (kind === 'coil') return threaded(p) ? 'rod' : 'coil';
  if (kind !== 'cylinder' && kind !== 'cone' && kind !== 'prism') return kind;
  const top = p.top ?? p.dia;
  if (Math.abs(top - p.dia) < 1e-9) return kind === 'prism' ? 'prism' : 'cylinder';
  if (top <= 0) return kind === 'prism' ? 'pyramid' : 'cone';
  return 'frustum';
}
export const TEXT_DEFAULT = { text: 'PanPhy', size: 10, h: 3, font: '' };
export const FONT_LIMIT = 10 * 1024 * 1024; // bytes
export const TEXT_MAX = 40;
const DRAWS = [['rect', 'Rectangle'], ['circle', 'Circle'], ['ellipse', 'Ellipse'], ['poly', 'Polygon'], ['free', 'Freehand']];
export const DRAW_LIST = DRAWS;
// The Make list, in a color of its own: what is drawn with these makes a solid at once. Sweep
// draws a line (the tool `line`) and carries a section along it; Revolve draws half an outline
// on its board and turns it round the axis.
export const MAKE_LIST = [['line', 'Sweep'], ['revolve', 'Revolve']];
export const DRAW_TOOLS = [...DRAWS.map(([kind]) => kind), 'line']; // tools that draw on the bed, a face or an upright board
export const TOOL_TILES = [...DRAW_TOOLS, 'revolve']; // tiles that choose a drawing tool
export const MEASURE_TOOLS = ['ruler', 'angle']; // Measurement (lengths and sizes) and Angle
export const DRAW_NAMES = { line: 'Line', rect: 'Rectangle', circle: 'Circle', poly: 'Polygon', free: 'Freehand', text: 'Text', shape: 'Imported shape', combo: 'Combined drawing' };
export const MADE_NAMES = { revolve: 'Revolve', loft: 'Loft', sweep: 'Sweep', lowpoly: 'Low poly' }; // solids that keep the drawings they were made from
// Screws: [name, clearance hole, countersunk head], in millimeters (ISO 273 medium fit; heads at 90°).
// ISO metric coarse threads, as bolts and nuts come: [name, diameter, pitch]. An ISO thread is made
// smaller (a rod) or bigger (a hole) by its clearance, ISO_CLEAR to begin with, so a printed part
// takes a metal one.
export const ISO_THREADS = [['M2', 2, 0.4], ['M2.5', 2.5, 0.45], ['M3', 3, 0.5], ['M4', 4, 0.7], ['M5', 5, 0.8], ['M6', 6, 1], ['M8', 8, 1.25],
  ['M10', 10, 1.5], ['M12', 12, 1.75], ['M16', 16, 2], ['M20', 20, 2.5], ['M24', 24, 3]];
export const ISO_CLEAR = 0.2;
// The metric size of a diameter, or of a diameter and a pitch.
export const isoNamed = (dia, pitch = null) => ISO_THREADS.find(([, size, coarse]) => Math.abs(size - dia) < 1e-6 && (pitch == null || Math.abs(coarse - pitch) < 1e-6));
// The ISO size nearest a diameter.
export const isoNearest = (dia) => ISO_THREADS.reduce((best, one) => (Math.abs(one[1] - dia) < Math.abs(best[1] - dia) ? one : best));
export const SCREWS = [['M2', 2.4, 4.4], ['M2.5', 2.9, 5.5], ['M3', 3.4, 6.7], ['M4', 4.5, 9], ['M5', 5.5, 11.2], ['M6', 6.6, 13.4], ['M8', 9, 17.9]];
// The wires a spring can be picked in, as [shape, name, tip]. The kernel still makes coils of the
// triangle wires (COIL_SHAPES), which a threaded rod is, and older files may hold.
export const SPRING_WIRES = [['round', 'Round', 'Round'], ['diamond', 'Diamond', 'Diamond: prints without support']];
// How deep a coil's wire reaches in from the outside, for a wire of size w along the axis.
export const threaded = (p) => p.shape === 'triangle' && Boolean(p.solid);
export const coilDepth = (p) => (String(p.shape).startsWith('triangle') ? p.wire / 2 : p.wire);
export const IMPORT_LIMIT = 20 * 1024 * 1024; // bytes
const MODULE_TIP = 'Tooth size. Parts mesh when their modules match';
// What the gears' sizes may be, and the counts among them. Others: 0.1 to 2000 mm.
export const COUNTS = { sides: [3, 48], turns: [0.25, 100], teeth: [6, 300], starts: [1, 6] };
export const WHOLE = ['sides', 'teeth', 'starts'];
export const PRIM_FIELDS = {
  box: [['w', 'Width'], ['d', 'Depth'], ['h', 'Height']],
  cylinder: [['dia', 'Base diameter'], ['top', 'Top diameter', '0 makes a cone'], ['h', 'Height']],
  sphere: [['dia', 'Diameter']],
  cone: [['dia', 'Base diameter'], ['top', 'Top diameter'], ['h', 'Height']],
  torus: [['dia', 'Ring diameter'], ['tube', 'Tube diameter']],
  prism: [['sides', 'Sides'], ['dia', 'Base diameter', 'Across the corners'], ['top', 'Top diameter', 'Across the corners; 0 makes a pyramid'], ['h', 'Height']],
  coil: [['dia', 'Outer diameter'], ['wire', 'Wire diameter'], ['pitch', 'Pitch', 'Rise in one turn'], ['turns', 'Turns']],
  tapped: [['dia', 'Outer diameter'], ['h', 'Height'], ['thread', 'Thread diameter', 'Outer diameter of the rod that fits'],
    ['pitch', 'Pitch', 'Rise in one turn'], ['wire', 'Thread width', 'Along the axis'],
    ['clear', 'Clearance', '0.2 mm suits most printers']],
  gear: [['teeth', 'Teeth'], ['module', 'Module', MODULE_TIP], ['h', 'Thickness'], ['bore', 'Bore', '0 for none']],
  rack: [['teeth', 'Teeth'], ['module', 'Module', MODULE_TIP], ['w', 'Width'], ['h', 'Height', 'To the tips of the teeth']],
  worm: [['module', 'Module', MODULE_TIP], ['starts', 'Starts', 'A gear turns one tooth per start each turn'],
    ['dia', 'Outer diameter'], ['length', 'Length'], ['bore', 'Bore', '0 for none']],
  text: [['size', 'Letter size'], ['h', 'Height']]
};
// Solids whose own shape is symmetric across their home x = 0 plane, so a mirrored copy keeps its
// sizes (a partial revolve is not, nor is text).
export const MIRROR_KEEPS = ['box', 'cylinder', 'sphere', 'cone', 'torus', 'prism', 'rack'];
// Nozzle widths in millimeters. A wall needs about two lines of plastic, so a push into a face
// stops when twice the nozzle is left behind it.
export const NOZZLES = [0.2, 0.4, 0.6, 0.8];
export const thinnest = () => 2 * state.nozzle;
export const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
export const TURNS = [['x', 'y', 'z'], ['y', 'z', 'x'], ['z', 'x', 'y']]; // each axis with the two directions across it
export const STROKE_STEP = 14; // pixels between the points kept from a freehand stroke
export const HANDLE_COLOR = '#F76808'; // --p3-select in the light theme
export const HISTORY_LIMIT = 80;
export const INTRO_KEY = 'panphy3d-intro-hidden';
// How many times a tap on an object has said that another selects a face: FACE_HINTS at most, and no
// more once a face, an edge or a corner has been selected.
const FACE_HINTS_KEY = 'panphy3d-face-hints';
export const FACE_HINTS = 3;
export let faceHints = (() => { try { return Number(localStorage.getItem(FACE_HINTS_KEY)) || 0; } catch { return 0; } })();
export function setFaceHints(count) {
  if (count === faceHints) return;
  faceHints = count;
  try { localStorage.setItem(FACE_HINTS_KEY, String(count)); } catch { /* kept until the page is reloaded */ }
}
export const NEW_WARN_KEY = 'panphy3d-new-warning-hidden';
// Draw with Apple Pencil only: offered once a pen has touched the canvas on this device.
export const PEN_SEEN_KEY = 'panphy3d-pen-seen';
export const PENCIL_ONLY_KEY = 'panphy3d-pencil-only';
// Buttons and tiles light up under a hovering Pencil, as under a mouse: off unless chosen.
export const PEN_HOVER_KEY = 'panphy3d-pen-hover';
export const UNITS_KEY = 'panphy3d-inches'; // sizes are shown and typed in inches
// Whether the inspector was last shown ('1') or hidden ('0'); with none kept, it starts shown where
// it is a column and hidden where it slides over the model.
export const INSPECTOR_KEY = 'panphy3d-inspector-shown';
export const stored = (key) => { try { return localStorage.getItem(key) === '1'; } catch { return false; } };
export const store = (key, on) => { try { localStorage.setItem(key, on ? '1' : '0'); } catch { /* kept until the page is reloaded */ } };
U.setInch(stored(UNITS_KEY));
export let penSeen = stored(PEN_SEEN_KEY);
export const setPenSeen = (value) => (penSeen = value); // penSeen is set from another part of the app
export let pencilOnly = penSeen && stored(PENCIL_ONLY_KEY);
export const setPencilOnly = (value) => (pencilOnly = value); // pencilOnly is set from another part of the app
export let penHover = stored(PEN_HOVER_KEY);
export const setPenHover = (value) => (penHover = value); // penHover is set from another part of the app
export const NONE = { type: 'none' };
export const TAP_SLOP = 5; // px a press on the model may move and still be a tap, not a drag to turn the view
// Where the inspector slides over the model instead of standing beside it: narrow screens, and
// touch tablets in landscape, so their toolbar has the whole width. As in css/app.css.
export const INSPECTOR_OVER = '(max-width: 900px), (max-width: 1366px) and (pointer: coarse)';
export const PICK_TOOLS = ['pick-hollow', 'pick-offset', 'pick-dome']; // tools whose next tap chooses a face of the selected object
export const WALLED = ['rect', 'circle', 'poly', 'free']; // the drawings that can be a wall along their outline
export const BOOL_OPS = { merge: 'fuse', subtract: 'cut', intersect: 'intersect' };
export const MESSAGES = {
  FAILED: 'That did not work on this shape.',
  FULL: 'A model can hold 5,000 objects at most.',
  EMPTY: 'Nothing would be left.',
  BAD_HINGE: 'The knuckles of a hinge would be too small to hold together at that size.',
  NO_ROUND: 'This edge runs into a point and cannot be rounded.',
  NO_RESIZE: 'This edge cannot be resized directly. Push or pull a face instead.',
  NO_EDGE_TAPER: 'This edge cannot change on its own: each end needs a flat face square to it.',
  NO_CORNER: 'This corner cannot move.',
  NO_WRAP_FACE: 'Text goes on a flat face or a round one, such as a post or the wall of a hole.',
  WRAP_MOVED: 'The round face this text was put on has changed. Put the text on it again.',
  WRAP_OFF: 'The letters reach off the round face. Make them smaller or move them onto it.',
  NO_WRAP: 'This text cannot go round that face.',
  CORNER_STIFF: 'A face here cannot bend to follow this corner.',
  CORNER_FOLD: 'The solid would pass through itself.',
  CORNER_PLANE: 'Corners selected together lie in one plane, the one shown. This one is off it.',
  OTHER_HOLLOW_FACE: 'This face cannot be left open. Tap another face to leave open.',
  NO_OFFSET: 'Nothing of the face is left at that offset.',
  NO_WALL: 'A wall that thick does not fit this drawing.',
  NO_TAPER: 'The sides cannot lean that far over this height.',
  TWIST_STEEP: 'That is too much twist over this height: twist it less, or make it taller.',
  NO_LOFT: 'Loft joins two drawings of one outline each, both with a wall or both without.',
  NO_LOFT_FACE: 'Loft from a face takes a drawing of one outline. A drawing with a wall needs a face with as many holes.',
  NO_FONT: 'The font for this text could not be loaded. Check the connection and try again.',
  NO_GLYPH: 'This font does not have every letter of these words. Choose another font: Noto Sans HK has Chinese.',
  BAD_STEP: 'That file could not be read as a STEP file.',
  TOO_MANY: 'That file has more than 200 parts.',
  BAD_STL: 'That file could not be read as an STL file.',
  STL_TOO_BIG: `That STL could not be simplified to ${STL_LIMIT.toLocaleString('en-US')} triangles, which is as many as can be made solid here. Reduce its triangles in a mesh editor first.`,
  OPEN_STL: 'That STL is not a closed surface, so it cannot be made solid. Repair it in your slicer or a mesh editor first.',
  BAD_3MF: 'That file could not be read as a 3MF file.',
  NO_3MF_MESH: 'That 3MF has no mesh in it.',
  BIG_3MF: 'That 3MF has too many triangles to bring in. Reduce them in your slicer or a mesh editor first.',
  NO_CURVES: 'This solid has no curved faces to turn into facets.',
  NO_LOW_POLY: 'This solid could not be made low poly.',
  NO_LOW_POLY_FACE: 'This face could not be made low poly.',
  LOW_POLY_FINE_FACE: 'This face has too much fine detail to be made low poly.',
  LOW_POLY_FINE: 'This solid has too much fine detail to be made low poly.',
  LOW_POLY_THIN: 'Facets that large would cut through the walls of this solid.',
  ENGINE_UNAVAILABLE: 'The 3D engine is not available. Reload the page.',
  ...SWEEP_MESSAGES
};

export const MODEL_NAME = 'PanPhy3D model';
// The document: what Undo steps through. name names the files that are saved and exported.
export const emptyDoc = () => ({ bodies: [], sketches: [], rulers: [], bed: { w: 180, d: 180 }, name: MODEL_NAME });

export const state = {
  doc: emptyDoc(),
  history: [],
  at: 0,
  sel: NONE,
  tool: 'select', // select | rect | circle | ellipse | poly | free | revolve | pick-hollow | pick-offset | pick-dome | pick-mate | ruler | angle | note
  mate: null, // Face to face, while its faces are tapped and while what it placed can be adjusted (see mateTap)
  gapsHeld: null, // the gaps of objects just dragged, shown until anything else is done (see holdGaps)
  dragHeld: null, // the turn or the move just made with an arrow, whose value can be typed until anything else is done (see holdDrag)
  faceHint: null, // the tap on an object that said another selects a face: { doc, id } (see tap)
  ruler: null, // the measurement being made with the Measurement or Angle tool: { a, b, size } or { kind: 'angle', a, v, b } (see rulerTap)
  // The measurements made, which stay until deleted: { id, a, b, size? } (size: see keepSize) or
  // { id, kind: 'angle', a, v, b }. They belong to the document, so that Undo takes them back.
  get rulers() { return this.doc.rulers || []; },
  rulerSel: null, // the id of the measurement selected
  notesFolded: new Set(), // the ids of the objects and drawings whose notes are folded (app-notes.js)
  multi: false,
  snap: 1,
  nozzle: 0.4,
  live: null, // the pull, rounding or extrusion being adjusted
  poly: null, // the outline drawn so far (see newOutline): a polygon, a freehand outline, or one beside the Revolve axis
  revolve: null, // the Revolve board while it is up (see syncBoards): its axis and drawing plane, the view to go back to, and the shape tool its outline is drawn with, if any
  // 'revolve' while Revolve is on with no tool drawing on its board: after each shape drawn there
  // (see setTool in app-tools.js).
  resume: null,
  lineShape: null, // the Draw tile (rect, circle or ellipse) a Sweep line is drawn with, as its outline; null to draw it by hand
  drawOn: null, // null, or bed | front | side: the plane the drawing tools face, chosen while one is in use
  cut: null, // the cut being set up: { bodyId, plane: { o, n, u, v } } (G.planeAxes)
  section: null, // the view cut open to look inside: { axis, at, flip }
  overhangs: false, // faces that need support are marked
  thinWalls: false, // walls too thin to print are marked
  upright: null, // the plane chosen to draw on (drawOn): the upright board, or the bed seen from the top, and the view to go back to
  // The board a sweep's own section is drawn on, while it is up (see sectionBoard in app-tools.js):
  // { plane, half, target, back, from: the document as it was when the board came up, old: the ids
  // of the drawings there were then, shape: the Draw tile in use }.
  sweepBoard: null,
  previewM: null, // the transform shown while objects are dragged
  previewIds: [], // the objects it is shown on
  busy: false, // a command has kept the kernel working for a moment
  clipboard: null, // bodies copied with Ctrl+C, as { copy, key, prim, color, group?, mesh?, facets? } (copy: see copySelection)
  copiedSketches: null, // or the drawings copied with it, as they were: one or the other
  ready: false
};
state.history = [state.doc];

export const canvas = $('scene-canvas');
export const view = createView(canvas);
// The bed axes show only while something on the page names an axis, so its X, Y and Z can be
// matched to the view: a panel's axis choice (Mirror, Repeat, Cut in two: span.axis; Align;
// Section view), or a Position field being typed in. Checked once a frame after the page changes.
const AXIS_NAMERS = 'span.axis, .align-grid, #section-panel';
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
export const handles = createHandles(view);
// The page started the kernel's worker before this module had loaded (see panphy3d.html), so the
// engine's download is already under way; the loader shows how much of it has come.
export const kernel = createKernelClient({ early: window.panphy3dEngine, onProgress: engineProgress });
function engineProgress(part) {
  const loader = $('loader');
  if (loader.hidden || loader.classList.contains('is-error')) return;
  loader.classList.add('is-progress');
  loader.style.setProperty('--p', String(part));
  $('loader-bar').setAttribute('aria-valuenow', String(Math.round(part * 100)));
  $('loader-part').textContent = `${Math.round(part * 100)}%`;
}
export const payloads = new Map(); // shape key -> display mesh
export const cornerLists = new Map(); // shape key -> the corners that can move, once the kernel has said
export const brepTexts = new Map(); // shape key -> its BREP text, once it has been asked for (see brepsOf)
export const fresh = new Set(); // keys made by the command in progress

let nextId = 1;
export const newId = () => nextId++;
const nameCount = {};
// Numbered on from the highest of the model's own objects, and from any named since the model
// began (forgetNames), so a name is never used twice, even after an undo.
export function nextName(base) {
  const own = state.doc.bodies.reduce((most, b) => {
    const [, named, n] = b.name.match(/^(.*) (\d+)$/) || [];
    return named === base ? Math.max(most, Number(n)) : most;
  }, 0);
  nameCount[base] = Math.max(nameCount[base] || 0, own) + 1;
  return `${base} ${nameCount[base]}`;
}
// Groups are numbered as objects are: on from the highest there has been since the model began.
// setDoc notes every document's (noteGroups).
let groupCount = 0;
export const noteGroups = (doc) => (groupCount = O.topGroup(doc, groupCount));
export const lastGroup = () => noteGroups(state.doc);
// A new model, or one opened, starts its numbers afresh.
export function forgetNames() {
  for (const base of Object.keys(nameCount)) delete nameCount[base];
  groupCount = 0;
}
// The numbers of objects that came with their names: nextName goes on from them.
export function countNames(bodies) {
  for (const b of bodies) {
    const [, base, n] = b.name.match(/^(.*) (\d+)$/) || [];
    if (base) nameCount[base] = Math.max(nameCount[base] || 0, Number(n));
  }
}
let colorCount = 0;
export const setColorCount = (value) => (colorCount = value); // colorCount is set from another part of the app
export const nextColor = () => PALETTE[colorCount++ % PALETTE.length];

// ---------- Small helpers ----------

// Whether a row of chips was made for the other unit, and so must be made again. Once asked, the
// row counts as made for the unit in use.
export function staleChips(root) {
  const stale = root.dataset.unit !== U.unitName();
  root.dataset.unit = U.unitName();
  return stale && root.children.length > 0;
}

// The number pad for a length: it shows and takes the length in the unit in use, and gives back
// millimeters. An inch takes the decimals of its fractions, down to 1/64 (0.015625).
export const openPad = ({ value, min, max, apply, ...rest }) => numpad.open({
  ...rest, unit: U.unitName(), ...(U.isInch() ? { decimals: 6 } : {}), value: U.shown(value), min: U.shown(min), max: U.shown(max), apply: (number) => apply(U.typed(number))
});

export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs || {})) {
    if (value == null || value === false) continue;
    if (name === 'html') el.innerHTML = value;
    else el.setAttribute(name, value === true ? '' : value);
  }
  for (const child of children.flat()) if (child != null) el.append(child);
  return el;
}

// A model holds this many objects at most: a file with more is not read (cleanModel in
// js/app-files.js), the autosave included, so none is made. roomFor says so where there is no
// room for more; setDoc refuses what passes it all the same.
export const MOST_OBJECTS = 5000;
export function roomFor(count = 1) {
  if (state.doc.bodies.length + count <= MOST_OBJECTS) return true;
  toast(MESSAGES.FULL);
  return false;
}
// An object of a document by its id. A document's list of objects is never changed once made, so
// each list is looked through once: with thousands of copies selected, finding each anew took
// most of a refresh.
const byId = new WeakMap(); // a document's bodies -> Map of id -> body
export function bodyIn(doc, id) {
  let found = byId.get(doc.bodies);
  if (!found) byId.set(doc.bodies, (found = new Map(doc.bodies.map((b) => [b.id, b]))));
  return found.get(id);
}
export const body = (id) => bodyIn(state.doc, id);
export const meshOf = (b) => payloads.get(b.key);
export const withBody = (doc, id, patch) => ({ ...doc, bodies: doc.bodies.map((b) => (b.id === id ? { ...b, ...patch } : b)) });
export const withSketch = (doc, id, next) => ({ ...doc, sketches: doc.sketches.map((k) => (k.id === id ? next : k)) });
export const selectedIds = () => (state.sel.type === 'bodies' ? state.sel.ids : []);
// A hinge is made of two objects: each is a leaf.
export const kindName = (b) => (b.mesh ? 'Mesh' : !b.prim ? 'Solid' : b.prim.kind === 'hinge' ? 'Hinge leaf' : MADE_NAMES[b.prim.kind] || solidName(shapeOf(b.prim)));
export const sketchOf = (id) => state.doc.sketches.find((k) => k.id === id);
// The drawings that are selected: one, or several picked with Select several or Shift.
export function selectedSketches() {
  const s = state.sel;
  return s.type === 'sketches' ? s.ids : s.type === 'sketch' ? [s.id] : [];
}
export const sketchSel = (ids) => (ids.length > 1 ? { type: 'sketches', ids } : ids.length ? { type: 'sketch', id: ids[0] } : NONE);

// The two selected drawings a loft is made from, { a, b }: from the first picked, the bottom, to
// the second, the top. Null unless two drawings are selected, neither beside a Revolve axis.
export function loftPair() {
  const s = state.sel;
  if (s.type !== 'sketches' || s.ids.length !== 2) return null;
  const [a, b] = s.ids.map(sketchOf);
  return a && b && !a.axis && !b.axis && !a.wrap && !b.wrap && !isLine(a) && !isLine(b) && !onBoard(a) ? { a, b } : null;
}

// The one selected drawing and a drawing it overlaps on the same flat surface, { a, b }: a loft
// goes up from that drawing, a, to the selected one, b, the top, with nothing else selected.
// Where several overlap it, the one it overlaps most (G.drawingUnder). It comes before a loft
// from the face the drawing is on (faceLoft). Null where none overlaps it.
export function stackedPair() {
  const b = state.sel.type === 'sketch' ? sketchOf(state.sel.id) : null;
  const loftable = (k) => k && !k.axis && !k.wrap && !isLine(k) && !onBoard(k);
  if (!loftable(b)) return null;
  const sameHost = (k) => (b.host == null ? k.host == null : k.host === b.host);
  const a = G.drawingUnder(b, state.doc.sketches.filter((k) => k.id !== b.id && loftable(k) && sameHost(k)));
  return a ? { a, b } : null;
}

// The one selected drawing a loft goes up to from the flat face it is drawn on, or null: a
// drawing of an area, on an object's face, not beside a Revolve axis.
export function faceLoft() {
  const k = state.sel.type === 'sketch' ? sketchOf(state.sel.id) : null;
  return k && k.host != null && body(k.host) && !k.axis && !k.wrap && !isLine(k) && !onBoard(k) ? k : null;
}

// While a sweep's own section is drawn, the drawings on its board are those that were not there
// when it came up. They are the shape of the section and nothing else: they are sized, moved and
// combined, but not pulled up or lofted.
export const onBoard = (k) => Boolean(state.sweepBoard && k && !state.sweepBoard.old.has(k.id));
export const boardDrawings = () => (state.sweepBoard ? state.doc.sketches.filter(onBoard) : []);
// The outline or line each drawing was closed from, as it was before that (polyClose), so that Undo
// can open it again. Kept until the page is reloaded.
export const drawnOutlines = new WeakMap();
// Undo goes back no further than the step the board came up on, and until something is drawn on it
// Redo goes no further on: the steps undone before are the model's, out of sight, and wait for the
// board to be put away.
export const historyFloor = () => (state.sweepBoard ? Math.max(0, state.history.indexOf(state.sweepBoard.from)) : 0);
export function historyTop() {
  const at = historyFloor();
  return state.sweepBoard?.later && state.history[at + 1] === state.sweepBoard.later ? at : state.history.length - 1;
}

// 'revolve' while Revolve is on, with a tool drawing on its board or not; else null.
export const makeTool = () => (state.tool === 'revolve' ? 'revolve' : state.resume);
// The drawings on the Revolve board that is up, which its Revolve button makes solids of.
export const revolveDrawings = () => {
  const board = state.revolve;
  return board ? state.doc.sketches.filter((k) => k.axis && k.plane.o[0] === board.at[0] && k.plane.o[1] === board.at[1]) : [];
};

// A line (drawn with the Line tool) is the path of a sweep and nothing else: it bounds no area,
// so it is not pulled, revolved, lofted or combined.
export const isLine = (k) => Boolean(k) && k.profile.kind === 'line';
// The selected drawing, where it is a line.
export function lineSketch() {
  const k = state.sel.type === 'sketch' ? sketchOf(state.sel.id) : null;
  return isLine(k) ? k : null;
}
// The two selected drawings a sweep is made from, { path, section }: a line, and a drawing to
// carry along it, in either order. Null unless they are those.
export function sweepPair() {
  const s = state.sel;
  if (s.type !== 'sketches' || s.ids.length !== 2) return null;
  const [a, b] = s.ids.map(sketchOf);
  if (!a || !b || isLine(a) === isLine(b)) return null;
  const [path, section] = isLine(a) ? [a, b] : [b, a];
  return section.axis || section.wrap ? null : { path, section };
}

// The selected drawing, where it is one beside a Revolve axis (`axis`): the axis runs up its
// plane from the plane's origin, and the drawing is revolved about it, not pulled.
export function axisSketch() {
  const k = state.sel.type === 'sketch' ? sketchOf(state.sel.id) : null;
  return k && k.axis ? k : null;
}

let toastTimer = 0;
const TOAST_CLEAR = 108; // pixels
export function toast(text) {
  const el = $('toast');
  el.textContent = text;
  // It sits over the middle of the canvas, clear of the Delete button and the view cube in its
  // bottom corners (TOAST_CLEAR: the cube's width and margin, and a gap).
  const box = canvas.getBoundingClientRect();
  if (box.width > 0) {
    el.style.left = `${box.left + box.width / 2}px`;
    el.style.maxWidth = `${Math.max(240, Math.min(560, box.width - 2 * TOAST_CLEAR))}px`;
  }
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4200);
}

// Says why a command failed: what the kernel named, or else what the command says of itself. The
// kernel's plain FAILED names nothing, so it comes last.
export function report(error) {
  const code = error && error.message;
  toast((code !== 'FAILED' && MESSAGES[code]) || failText || MESSAGES.FAILED);
}

// A rigid transform as kernel steps: a turn about the origin, then a move.
export function stepsFromMatrix(matrix) {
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

export const translation = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
export function turnAbout(center, axis, degrees) {
  return translation(center.x, center.y, center.z)
    .multiply(new THREE.Matrix4().makeRotationAxis(axis, (degrees * Math.PI) / 180))
    .multiply(translation(-center.x, -center.y, -center.z));
}

export function boxOf(ids) {
  return G.unionBox(ids.map(body).filter(Boolean).map((b) => meshOf(b).bbox));
}

// The box around every object that is shown, or null where there is none.
export const modelBox = () => G.unionBox(O.shownBodies(state.doc).map((b) => meshOf(b).bbox));
export const boxMiddle = (box) => [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2];
export const centerOf = (ids) => V(boxMiddle(boxOf(ids)));
