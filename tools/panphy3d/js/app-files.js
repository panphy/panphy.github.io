/* PanPhy3D app: saving, opening and exporting, and the autosave. One of the app's parts, which run
   in the order js/app.js lists. */
import './app-chrome.js?v=20261223h';
import { PRIM_DEFAULTS, cleanSizes } from './kernel-sizes.js?v=20261223h';
import { DETAIL } from './low-poly.js?v=20261223h';
import * as G from './geom.js?v=20261223h';
import { stlBinary, threeMf, download, autosave, onOtherSave } from './files.js?v=20261223h';
import * as O from './objects.js?v=20261223h';
import * as U from './units.js?v=20261223h';
import { cleanBed } from './beds.js?v=20261223h';
import { stepsToKeep, extraKeys, namedTexts, restoredSteps, smoothText, withSmooth, STEPS_KEPT } from './history-store.js?v=20261223h';
import { cleanRulers, savedRulers, stepRulers, stepRulersInUse } from './rulers.js?v=20261223h';
import { cleanSweep } from './sweep-path.js?v=20261223h';
import {
  $, BOOL_OPS, MODEL_NAME, canvas, MOST_OBJECTS, NEW_WARN_KEY, NONE, NOZZLES, PALETTE, TEXT_MAX, WALLED, brepTexts,
  countNames, emptyDoc, forgetNames, kernel, newId, setColorCount, state, stored, toast, view
} from './app-state.js?v=20261223h';
import { keep, loadShapes, pieces, remeshFromPrims, run, setFailText } from './app-kernel.js?v=20261223h';
import { refresh, setDoc } from './app-document.js?v=20261223h';
import { withShown } from './app-values.js?v=20261223h';
import { endLive } from './app-live.js?v=20261223h';
import { setTool } from './app-tools.js?v=20261223h';
import { clearRuler, rulersFrom, spotOn, takeRulers } from './app-ruler.js?v=20261223h';
import { fontKnown, setInspectorKey } from './app-panels.js?v=20261223h';
import { fitView, updateChrome } from './app-chrome.js?v=20261223h';
import { closeMenus } from './app-wiring.js?v=20261223h';

// ---------- Files ----------

// The BREP text of each shape, in order. A shape never changes, so its text is asked of the kernel
// once and kept until the shape is freed (collect).
export async function brepsOf(keys) {
  const missing = [...new Set(keys)].filter((key) => !brepTexts.has(key));
  if (missing.length) (await kernel.call('brep', { keys: missing })).forEach((text, i) => brepTexts.set(missing[i], text));
  return keys.map((key) => brepTexts.get(key));
}

// A shape read from its text keeps that text, so that a save just after has it at once: asked of the
// kernel, it came too late for a page being closed.
function textKept(key, text) {
  brepTexts.set(key, text);
  return key;
}

// A document as a file holds it. brepOf(body): what stands for the body's shape. nameOf(text): what
// stands for the text of the smooth solid behind a low-poly one; without it, a text that several
// share is written once, in `smooth`, and its place there stands for it.
function docData(doc, brepOf, nameOf = null) {
  const uses = new Map();
  for (const b of doc.bodies) if (smoothText(b)) uses.set(smoothText(b), (uses.get(smoothText(b)) || 0) + 1);
  const shared = nameOf ? null : namedTexts();
  const name = nameOf || ((text) => (uses.get(text) > 1 ? shared.nameOf(text) : text));
  const prims = doc.bodies.map((b) => (smoothText(b) ? withSmooth(b.prim, name(smoothText(b))) : b.prim));
  const folded = (one) => (one.note && state.notesFolded.has(one.id) ? { noteFolded: true } : {});
  return {
    format: 'panphy3d',
    version: 1,
    units: 'mm',
    name: doc.name,
    bed: doc.bed,
    snap: state.snap,
    nozzle: state.nozzle,
    ...(shared && shared.texts.length ? { smooth: shared.texts } : {}),
    bodies: doc.bodies.map((b, i) => ({ name: b.name, color: b.color, ...(b.faceColors ? { faceColors: b.faceColors } : {}), prim: prims[i], brep: brepOf(b), ...O.savedMarks(b), ...folded(b) })),
    sketches: doc.sketches.map((k) => ({ plane: k.plane, profile: k.profile, host: doc.bodies.findIndex((b) => b.id === k.host), ...(k.wall ? { wall: k.wall } : {}), ...(k.taper ? { taper: k.taper } : {}), ...(k.twist ? { twist: k.twist } : {}), ...(k.axis ? { axis: true } : {}), ...(k.wrap ? { wrap: k.wrap } : {}), ...(k.note ? { note: k.note } : {}), ...folded(k) }))
  };
}

// What is drawn on the board for a sweep's section is no part of the model until it is taken.
async function modelData() {
  const doc = state.sweepBoard ? state.sweepBoard.from : state.doc;
  const rulers = savedRulers(state.rulers, doc.bodies); // as they are on this document, which can change meanwhile
  await brepsOf(doc.bodies.map((b) => b.key));
  return { ...docData(doc, (b) => brepTexts.get(b.key)), ...(rulers.length ? { rulers } : {}) };
}

// With nothing on the bed there is nothing to come back to: a model left empty opens afresh, with
// no undo steps.
const isEmpty = (doc) => !doc.bodies.length && !doc.sketches.length;

// The last undo steps, for the autosave (see js/history-store.js): null where there are none.
async function historyData() {
  const { history, at } = state;
  if (at < 1 || isEmpty(state.doc)) return null;
  // The text of every shape the steps that may be kept use, so that their sizes are known.
  await brepsOf(history.slice(Math.max(0, at - STEPS_KEPT), at + 1).flatMap((doc) => doc.bodies.map((b) => b.key)));
  const steps = stepsToKeep(history, at, (key) => brepTexts.get(key)?.length);
  if (steps.length < 2) return null;
  const { texts, nameOf } = namedTexts(state.doc.bodies);
  return {
    version: 1,
    shapes: Object.fromEntries(extraKeys(steps).map((key) => [key, brepTexts.get(key)])),
    smooth: texts,
    rulers: stepRulers(steps, pieces, spotOn),
    steps: steps.map((doc) => ({ ...docData(doc, (b) => `#${b.key}`, nameOf), ids: { bodies: doc.bodies.map((b) => b.id), sketches: doc.sketches.map((k) => k.id) } }))
  };
}

// The undo steps saved with the model come back behind it, before the loader goes.
export function restoreHistory() {
  if (isEmpty(state.doc)) return undefined; // an older save may have steps behind an empty model
  return run(async () => {
    const shownDoc = state.doc;
    let docs = null;
    let rulers = null;
    try {
      const record = await autosave.loadHistory();
      docs = await restoredSteps(record, shownDoc, {
        clean: cleanModel,
        load: async (texts) => (await loadShapes(texts)).map((mesh, i) => textKept(keep(mesh).key, texts[i])),
        shown: (sketch) => withShown(sketch),
        newId,
        names: (now) => { rulers = stepRulersInUse(record.rulers, { ...now, newId }); }
      });
    } catch { /* the model is back without its steps */ }
    // Nothing has been done meanwhile: commands run one after another, and this one was first.
    if (!docs || state.doc !== shownDoc || state.history.length !== 1) return;
    state.history = [...docs, shownDoc];
    state.at = docs.length;
    if (rulers) takeRulers(rulers);
    updateChrome();
    remeshFromPrims();
  });
}

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const isPoint = (value, n) => Array.isArray(value) && value.length === n && value.every(isNumber);

const cleanWrap = (w) => (w && isNumber(w.r) && w.r > 0 && w.r <= 1e5 ? { r: w.r, inner: w.inner === true } : null);
const isPlane = (plane) => Boolean(plane) && isPoint(plane.o, 3) && isPoint(plane.x, 3) && isPoint(plane.n, 3);
// More than anything drawn in the app has, so that nothing drawn is lost when it is opened again.
const MOST_POINTS = 5000;
const MOST_PARTS = 400; // in a combined drawing, which can itself be made of combined ones
const MOST_DEEP = 50;
const isPoints = (pts, least) => Array.isArray(pts) && pts.length >= least && pts.length <= MOST_POINTS && pts.every((pt) => isPoint(pt, 2));
// One loop of an imported shape: where it starts, then its sides, straight or curved.
const isLoop = (loop) => Array.isArray(loop) && loop.length >= 2 && loop.length <= 5001 && isPoint(loop[0], 2) && loop.slice(1).every((side) => isPoint(side, 2) || isPoint(side, 6));

// A drawing's profile from a file, with only what belongs to it, or null if it is not one. Drawings
// combined into one may themselves be combined ones.
function cleanProfile(f, depth = 0) {
  if (!f) return null;
  if (f.kind === 'combo') {
    if (depth >= MOST_DEEP || !BOOL_OPS[f.op] || !Array.isArray(f.parts) || f.parts.length < 2 || f.parts.length > MOST_PARTS) return null;
    const parts = f.parts.map((part) => {
      const profile = part && cleanProfile(part.profile, depth + 1);
      const wall = profile && WALLED.includes(profile.kind) ? cleanWall(part.wall) : null;
      return profile && { profile, ...(wall ? { wall } : {}) };
    });
    return parts.every(Boolean) ? { kind: 'combo', op: f.op, parts } : null;
  }
  const angle = isNumber(f.angle) && G.tidyAngle(f.angle) ? { angle: G.tidyAngle(f.angle) } : {}; // of a rectangle or an ellipse that has been turned
  if (f.kind === 'rect') return [f.cx, f.cy, f.w, f.h].every(isNumber) && f.w > 0 && f.h > 0 ? { kind: 'rect', cx: f.cx, cy: f.cy, w: f.w, h: f.h, ...angle } : null;
  if (f.kind === 'circle') {
    if (![f.cx, f.cy, f.r].every(isNumber) || f.r <= 0) return null;
    return { kind: 'circle', cx: f.cx, cy: f.cy, r: f.r, ...(isNumber(f.ry) && f.ry > 0 ? { ry: f.ry, ...angle } : {}) };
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
  if (f.kind === 'line') {
    // Two ends, or closed; its curved stretches in order, none round the end unless it is closed.
    const closed = f.closed === true;
    if (!isPoints(f.pts, 2)) return null;
    const runs = Array.isArray(f.runs) ? f.runs : [];
    const good = runs.every((run, i) => Array.isArray(run) && run.length === 2 && run.every(Number.isInteger)
      && run[0] >= (i ? runs[i - 1][1] : 0) && run[1] > run[0] + 1 && run[1] <= f.pts.length - (closed ? 0 : 1));
    if (!good) return null;
    const bent = Array.isArray(f.bulges) && f.bulges.length === f.pts.length && f.bulges.every(isNumber) && f.bulges.some(Boolean);
    return { kind: 'line', pts: f.pts, ...(runs.length ? { runs: runs.map((run) => [run[0], run[1]]) } : {}), ...(bent ? { bulges: f.bulges } : {}), ...(closed ? { closed: true } : {}) };
  }
  if (f.kind === 'text') {
    if (typeof f.text !== 'string' || !f.text.trim() || f.text.length > TEXT_MAX || ![f.size, f.cx, f.cy].every(isNumber) || f.size <= 0) return null;
    return { kind: 'text', text: f.text, size: f.size, font: typeof f.font === 'string' ? f.font.slice(0, 40) : '', cx: f.cx, cy: f.cy, angle: isNumber(f.angle) ? f.angle : 0, ...(f.mirrored === true ? { mirrored: true } : {}) };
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
// A body's colors of single faces as a file gives them: { [face]: '#rrggbb' }, or null.
function cleanFaceColors(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const out = {};
  for (const [face, color] of Object.entries(value).slice(0, 100000)) {
    if (/^\d{1,6}$/.test(face) && /^#[0-9a-f]{6}$/i.test(color)) out[Number(face)] = color;
  }
  return Object.keys(out).length ? out : null;
}

// The faces of a low-poly solid made so by themselves (see app-commands.js), or null where they do
// not fit together.
function cleanPart({ only, facets, from }) {
  const count = (value) => Number.isInteger(value) && value > 0;
  // A face's facets, or, in a file from before they were kept, how many were asked for.
  const good = (one) => one === null || count(one) || (Array.isArray(one?.p) && Array.isArray(one.t) && one.p.length > 0 && one.t.length > 0 && one.p.length % 3 === 0 && one.t.length % 3 === 0
    && one.p.length < 1e6 && one.t.length < 1e6 && one.p.every(isNumber) && one.t.every((v) => Number.isInteger(v) && v >= 0 && v < one.p.length / 3));
  const faces = only && typeof only === 'object' ? Object.keys(only) : [];
  if (!faces.length || faces.length > 5000 || !faces.every((face) => /^\d{1,6}$/.test(face) && good(only[face]) && count(facets?.[face]))) return null;
  if (!Array.isArray(from) || from.length > 50000 || !from.every((face) => Number.isInteger(face) && face >= -1)) return null;
  const own = (of) => Object.fromEntries(faces.map((face) => [face, of[face]?.p ? { p: of[face].p, t: of[face].t } : of[face]]));
  return { only: own(only), facets: own(facets), from: from.slice(), detail: faces.reduce((sum, face) => sum + facets[face], 0) };
}

// What a solid from a file was made of, or null: its own sizes, or the drawings or the solid behind it.
function cleanPrim(b, texts = []) {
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
    const twist = isNumber(made.twist) && Math.abs(made.twist) <= 720 ? made.twist : 0;
    prim = { kind: 'loft', p: { a: drawn(made.a), b: drawn(made.b), h: made.h, ...(twist ? { twist } : {}), ...(made.smooth === true ? { smooth: true } : {}) }, m: b.prim.m };
  }
  const swept = b.prim && b.prim.kind === 'sweep' && isPoint(b.prim.m, 16) && cleanSweep(b.prim.p, { cleanProfile, cleanWall, walled: WALLED });
  if (swept) prim = { kind: 'sweep', p: swept, m: b.prim.m };
  const t = b.prim && b.prim.kind === 'text' && b.prim.p;
  if (t && isPoint(b.prim.m, 16) && typeof t.text === 'string' && t.text.trim() && t.text.length <= TEXT_MAX
    && isNumber(t.size) && t.size > 0 && isNumber(t.h) && t.h > 0) {
    const font = typeof t.font === 'string' ? t.font.slice(0, 40) : '';
    prim = { kind: 'text', p: { text: t.text, size: t.size, h: t.h, font }, m: b.prim.m };
  }
  const p = b.prim && Object.hasOwn(PRIM_DEFAULTS, b.prim.kind) && isPoint(b.prim.m, 16) && cleanSizes(b.prim.kind, b.prim.p);
  if (p) prim = { kind: b.prim.kind, p, m: b.prim.m };
  // A low-poly solid, with the smooth one it was made from.
  const low = b.prim && b.prim.kind === 'lowpoly' && isPoint(b.prim.m, 16) && b.prim.p;
  const place = low && /^#s(\d+)$/.exec(low.brep);
  const brep = place ? texts[place[1]] : low && low.brep;
  if (low && typeof brep === 'string' && brep && isNumber(low.detail)) {
    const was = low.was && low.was.kind !== 'lowpoly' ? cleanPrim({ prim: low.was }) : null;
    const frame = Array.isArray(low.frame) && low.frame.length === 3 && low.frame.every((row) => isPoint(row, 3) && Math.abs(Math.hypot(...row) - 1) < 1e-6) ? low.frame : null;
    const detail = Math.round(Math.max(DETAIL.least, Math.min(DETAIL.most, low.detail)));
    const p = { brep, detail, k: isNumber(low.k) && low.k > 0 ? low.k : 1, was, frame, ...(low.cut === true ? { cut: true } : {}) };
    const part = low.only === undefined ? {} : cleanPart(low);
    if (part) prim = { kind: 'lowpoly', p: { ...p, ...part }, m: b.prim.m };
  }
  return prim;
}

function cleanModel(data) {
  if (!data || data.format !== 'panphy3d' || !Array.isArray(data.bodies) || data.bodies.length > MOST_OBJECTS) throw new Error('BAD_FILE');
  const folded = (one) => (one.noteFolded === true ? { noteFolded: true } : {});
  const bodies = data.bodies.map((b) => {
    if (!b || typeof b.brep !== 'string') throw new Error('BAD_FILE');
    const prim = cleanPrim(b, Array.isArray(data.smooth) ? data.smooth : []);
    const faceColors = cleanFaceColors(b.faceColors);
    return { name: String(b.name || 'Solid').slice(0, 40), color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : PALETTE[0], ...(faceColors ? { faceColors } : {}), prim, brep: b.brep, ...O.cleanMarks(b), ...folded(b) };
  });
  const sketches = (Array.isArray(data.sketches) ? data.sketches : []).slice(0, MOST_OBJECTS).map((k) => {
    const profile = k && isPlane(k.plane) && cleanProfile(k.profile);
    if (!profile) return null;
    const wall = WALLED.includes(profile.kind) ? cleanWall(k.wall) : null;
    const taper = isNumber(k.taper) && k.taper && Math.abs(k.taper) <= 60 ? k.taper : 0;
    const twist = isNumber(k.twist) && k.twist && Math.abs(k.twist) <= 720 ? k.twist : 0;
    const axis = k.axis === true && isAxisPlane(k.plane);
    // Text round a round face is on an object, and goes only where it was.
    const wrap = k.wrap === undefined ? null : cleanWrap(k.wrap);
    if (k.wrap !== undefined && !(wrap && profile.kind === 'text' && Number.isInteger(k.host) && k.host >= 0)) return null;
    const note = { ...(O.cleanNote(k.note) ? { note: O.cleanNote(k.note) } : {}), ...folded(k) };
    if (wrap) return { plane: { o: k.plane.o, x: k.plane.x, n: k.plane.n }, profile, host: k.host, wrap, ...note };
    return { plane: { o: k.plane.o, x: k.plane.x, n: k.plane.n }, profile, host: axis || !Number.isInteger(k.host) ? -1 : k.host, ...(wall ? { wall } : {}), ...(taper && !axis ? { taper } : {}), ...(twist && !axis ? { twist } : {}), ...(axis ? { axis } : {}), ...note };
  }).filter(Boolean);
  const name = typeof data.name === 'string' ? data.name.trim().slice(0, TEXT_MAX) : '';
  return { name, bed: cleanBed(data.bed), snap: U.isSnap(data.snap) ? data.snap : 1, nozzle: NOZZLES.includes(data.nozzle) ? data.nozzle : 0.4, bodies, sketches, rulers: cleanRulers(data.rulers, (i) => Number.isInteger(i) && i >= 0 && i < bodies.length) };
}

export async function loadModel(data, record, fallbackName = MODEL_NAME) {
  const model = cleanModel(data);
  const meshes = await loadShapes(model.bodies.map((b) => b.brep));
  clearRuler(); // only once the file has opened
  const bodies = model.bodies.map((b, i) => ({ id: newId(), name: b.name, color: b.color, ...(b.faceColors ? { faceColors: b.faceColors } : {}), key: textKept(keep(meshes[i]).key, b.brep), prim: b.prim, ...O.cleanMarks(b) }));
  // What a drawing with a wall, or one of text, looks like is worked out again. Text in a font
  // that is not on this device is drawn in the built-in one; a drawing that still cannot be
  // worked out is left out.
  const sketches = [];
  const notesFolded = new Set(bodies.filter((_, i) => model.bodies[i].noteFolded).map((b) => b.id));
  for (const { host, noteFolded, ...k } of model.sketches) {
    // Text round a round face goes only with its object.
    if (k.wrap && !bodies[host]) continue;
    for (const text of G.textsIn(k.profile)) if (!fontKnown(text.font)) text.font = '';
    try {
      sketches.push(await withShown({ id: newId(), ...k, host: bodies[host] ? bodies[host].id : null }));
      if (noteFolded) notesFolded.add(sketches[sketches.length - 1].id);
    } catch { /* left out */ }
  }
  forgetNames();
  countNames(bodies);
  setColorCount(bodies.length);
  state.snap = U.snapNow(model.snap); // as one of the steps of the unit in use
  state.nozzle = model.nozzle;
  state.notesFolded = notesFolded;
  state.sel = NONE;
  setInspectorKey(null);
  // A model never named, saved under a name chosen for its file, is called by that name.
  setDoc({ bodies, sketches, bed: model.bed, name: (model.name !== MODEL_NAME && model.name) || fallbackName }, record, rulersFrom(model.rulers, bodies));
  remeshFromPrims(); // once the model is up, its threads and the like are made lighter
}

let saveTimer = 0;
let unsaved = false; // changed since it was last saved, or read from there
let behind = false; // another tab has saved a newer model: this one saves nothing until told how to go on
export function scheduleSave() {
  // While a sweep's board is up the model is as it was last saved; and while the app starts, the saved
  // model is not back yet: the empty bed there is would take its place.
  if (state.sweepBoard || !state.ready) return;
  unsaved = true;
  if (behind) return;
  clearTimeout(saveTimer);
  // Behind another app, or closing, the page may not be there that much later.
  saveTimer = setTimeout(save, document.visibilityState === 'hidden' ? 0 : 900);
}
// The model is as it was, with new shapes (after Stop): saved only if it was still to be.
export const resumeSave = () => { if (unsaved) scheduleSave(); };
// The model shown is the one just read from the autosave.
export function shownAsSaved() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  unsaved = false;
  setBehind(false);
  checkOtherTabs(); // it may have saved again meanwhile
}
let saveFull = false; // the last save was more than the browser would keep, and has said so
let saves = 0; // begun
let lastSave = 0; // the latest of them to have had its shapes' text
async function save() {
  saveTimer = 0;
  const turn = ++saves;
  try {
    const model = await modelData();
    const steps = await historyData();
    if (behind || turn < lastSave) return; // one begun later was sooner ready
    lastSave = turn;
    const kept = await autosave.save(model, steps);
    if (kept === 'behind') return void setBehind(true);
    if (kept === true && turn === saves && !saveTimer) unsaved = false;
    // Said once, when it first happens: until then a reload silently opened an older model.
    if (kept === 'full' && !saveFull) toast('This model is too large for the browser to keep between visits. Use File, Save as…, so it is not lost.');
    saveFull = kept === 'full';
  } catch { /* the shapes changed meanwhile: the next save has them */ }
}
// Left within that moment (closed, reloaded, or put behind another app), the page saves at once.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'hidden') return void checkOtherTabs();
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  save();
});

// ---------- Two tabs ----------

// Every tab saves to the same place (makeAutosave in js/files.js). When another has saved a newer
// model, this tab stops saving and says so above the status bar, with the two ways to go on.
function setBehind(on) {
  behind = on;
  if (on) {
    clearTimeout(saveTimer);
    saveTimer = 0;
  }
  const notice = $('tab-notice');
  // A button pressed there goes with it: the model has the keys again.
  if (!on && notice.contains(document.activeElement)) canvas.focus({ preventScroll: true });
  notice.hidden = !on;
}
// Once another tab says it has saved, or this one is back in front.
export async function checkOtherTabs() {
  if (state.ready && !behind && await autosave.newer()) setBehind(true);
}
export function watchOtherTabs() {
  onOtherSave(checkOtherTabs);
  $('btn-tab-mine').addEventListener('click', useThisModel);
  $('btn-tab-other').addEventListener('click', loadOtherModel);
}
async function useThisModel() {
  if (!behind) return;
  await autosave.takeOver();
  setBehind(false);
  unsaved = true;
  await save();
}
// The other tab's model comes as a step that Undo takes back, as an opened file does.
function loadOtherModel() {
  return run(async () => {
    if (!behind) return; // tapped twice
    endLive();
    const saved = await autosave.load();
    try {
      await loadModel(saved, true);
    } catch (error) {
      if (error.message === 'STOPPED') throw error;
      return void toast('The model from the other tab could not be opened.');
    }
    shownAsSaved();
    forgetFileName();
    state.drawOn = null;
    setTool('select');
    fitView();
    toast('The model from the other tab is here. Undo brings the old one back.');
  });
}

// The model's name as a file name: without the characters file systems refuse.
const fileName = () => state.doc.name.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || MODEL_NAME;

// Where the browser can hand a file of any kind to another app (Safari's share sheet: AirDrop, Files,
// a slicer), the dialog that asks for its name offers that too. Chrome's takes only pictures, text
// and the like, and refuses these once asked.
const canShare = (() => {
  try {
    return /^Apple/.test(navigator.vendor) && navigator.canShare({ files: [new File(['.'], 'model.3mf', { type: 'model/3mf' })] });
  } catch { return false; }
})();

// The name a file is saved or exported under, and whether it is to be shared, as { name, share }: asked each time, starting from the one chosen last
// for this model (while it keeps its name) or else the model's name. Null when canceled. A name
// with nothing left in it cannot be chosen: the button is off, and Enter does nothing.
let chosen = null; // { name, model }: the last name chosen, and the model's name then
// Another model, new or opened, starts from its own name, though it may be called the same.
const forgetFileName = () => (chosen = null);
function askFileName(ext, title) {
  const dialog = $('name-dialog');
  const input = $('name-input');
  input.value = chosen && chosen.model === state.doc.name ? chosen.name : fileName();
  $('name-ext').textContent = `.${ext}`;
  $('name-dialog-title').textContent = title;
  const go = $('name-go');
  go.textContent = title === 'Save as' ? 'Save' : 'Export';
  const share = $('name-share');
  share.hidden = !canShare;
  input.oninput = () => { go.disabled = share.disabled = !cleanFileName(input.value); };
  input.oninput();
  dialog.returnValue = '';
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      const name = cleanFileName(input.value);
      if (!['save', 'share'].includes(dialog.returnValue) || !name) return resolve(null);
      chosen = { name, model: state.doc.name };
      resolve({ name: `${name}.${ext}`, share: dialog.returnValue === 'share' });
    }, { once: true });
    // Typing is the name's alone: no shortcut of the app's. Enter saves, but not the Enter that
    // chooses a word being composed, as Chinese is typed. Save is the form's one submit button,
    // so a keyboard that submits the form itself saves too, and not while the button is off.
    input.onkeydown = (event) => {
      event.stopPropagation();
      if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      if (!go.disabled) dialog.close('save');
    };
    $('name-cancel').onclick = () => dialog.close('cancel');
    share.onclick = () => dialog.close('share');
    dialog.showModal();
    input.focus();
    input.select();
  });
}
// A typed name without the characters file systems refuse, and without the extension typed again.
const cleanFileName = (text) => text.replace(/[\\/:*?"<>|]+/g, ' ').trim().replace(/\.(pp3d|stl|3mf|step|stp)$/i, '').replace(/\s+/g, ' ').slice(0, 120).replace(/[. ]+$/, '').trim();

// Makes a file as a command and hands it over: a download, or the share sheet. make() gives its blob, or null.
async function handOver({ name, share }, make) {
  let blob = null;
  await run(async () => {
    endLive();
    refresh();
    blob = await make();
    if (blob && !share) download(name, blob);
  });
  // The sheet is no command: the app can be used while it is up.
  if (blob && share) await shareFile(new File([blob], name, { type: blob.type }));
}

// A browser opens the sheet only just after a tap: where the file took longer to make than that,
// it is asked for once more, with the file ready.
async function shareFile(file, asked = false) {
  try {
    await navigator.share({ files: [file] });
  } catch (error) {
    if (error.name === 'AbortError') return; // closed without choosing
    if (error.name !== 'NotAllowedError' || asked) return void toast('The file could not be shared. Export or Save as… keeps it on this device.');
    const dialog = $('share-dialog');
    $('share-name').textContent = file.name;
    $('share-go').onclick = () => {
      dialog.close();
      shareFile(file, true);
    };
    dialog.showModal();
  }
}

export async function saveFile() {
  const to = await askFileName('pp3d', 'Save as');
  if (to) await handOver(to, async () => new Blob([JSON.stringify(await modelData())], { type: 'application/json' }));
}

export function openFile(file) {
  return run(async () => {
    endLive();
    try {
      // The file's name stands in for a model that has none of its own (a browser's "(2)" after
      // the name every model starts with is no name).
      const named = file.name.replace(/\.[^.]*$/, '').trim().slice(0, TEXT_MAX);
      await loadModel(JSON.parse(await file.text()), true, named.startsWith(MODEL_NAME) ? MODEL_NAME : named || MODEL_NAME);
      forgetFileName();
      // An outline half drawn on the old model goes with it, as does a plane left up after drawing.
      state.drawOn = null;
      setTool('select');
      fitView();
    } catch (error) {
      if (error.message === 'STOPPED') throw error; // Stop is no fault of the file: run says so
      toast('That file could not be opened as a PanPhy3D model.');
    }
  });
}

// New model removes every object and drawing and resets the name in one step that Undo brings
// back; the bed size stays.
export const isBlank = () => isEmpty(state.doc) && state.doc.name === MODEL_NAME;

export function newModel() {
  if (isBlank()) return undefined;
  return run(async () => {
    endLive();
    state.drawOn = null; // a plane left up after drawing goes too
    setTool('select', false);
    state.sel = NONE;
    forgetNames();
    forgetFileName();
    setColorCount(0);
    setDoc({ ...emptyDoc(), bed: state.doc.bed }, true, []);
    view.setView('home');
    toast('New model. Undo brings the old one back.');
  });
}

// New model asks first, until the person ticks Don't show again.
export function newButton() {
  if (stored(NEW_WARN_KEY)) {
    newModel();
    return;
  }
  closeMenus();
  $('new-skip').checked = false;
  $('new-dialog').returnValue = '';
  $('new-dialog').showModal();
}

export async function exportModel(kind) {
  if (!O.shownBodies(state.doc).length) return undefined;
  const to = await askFileName(kind, `Export ${{ stl: 'STL', '3mf': '3MF', step: 'STEP' }[kind]}`);
  if (!to) return undefined;
  return handOver(to, async () => {
    // What is shown is what is exported: a hidden object is left out.
    const bodies = O.shownBodies(state.doc);
    if (!bodies.length) return null;
    const left = state.doc.bodies.length - bodies.length;
    if (left) toast(left === 1 ? 'The hidden object was left out of the file.' : `The ${left} hidden objects were left out of the file.`);
    setFailText('The file could not be made from this model.');
    const keys = bodies.map((b) => b.key);
    if (kind === 'step') return new Blob([await kernel.call('step', { keys })], { type: 'model/step' });
    const parts = await kernel.call('fine', { keys, faces: kind === '3mf' && bodies.some((b) => b.faceColors) });
    // Gaps no mesh setting closes are left as they are, and said so.
    const gapped = bodies.filter((_, i) => parts[i].open);
    if (gapped.length) toast(`${gapped.length === 1 ? gapped[0].name : `${gapped.length} objects`} could not be meshed without small gaps. Most slicers mend them.`);
    const far = bodies.filter((_, i) => parts[i].far);
    if (far.length) toast(`${far.length === 1 ? far[0].name : `${far.length} objects`} could not be meshed accurately. Check the file in your slicer.`);
    if (kind === 'stl') return stlBinary(parts);
    return threeMf(parts, bodies.map((b) => b.name), bodies.map((b) => b.color), bodies.map((b) => b.faceColors || null));
  });
}
