/* PanPhy3D app: cutting in two, screw and threaded holes and text on a face; importing; Repeat; print checks;
   the bed; Undo and nudging. One of the app's parts, which run in the order js/app.js lists. */
import './app-hinge.js?v=20261227c';
import * as THREE from 'three';
import { FILE_LIMIT, PRIM_DEFAULTS, STL_LIMIT, meshShares, stlTriangles } from './kernel-sizes.js?v=20261227c';
import * as G from './geom.js?v=20261227c';
import * as O from './objects.js?v=20261227c';
import * as U from './units.js?v=20261227c';
import { problemsOf } from './beds.js?v=20261227c';
import { thinWallsOf } from './thin-walls.js?v=20261227c';
import { svgShape } from './svg.js?v=20261227c';
import { tracePicture } from './trace.js?v=20261227c';
import {
  $, AXES, COUNTS, IMPORT_LIMIT, ISO_CLEAR, MESSAGES, PRESETS, SCREWS, TEXT_DEFAULT, body, boxMiddle, countNames, kernel, kindName, meshOf, newId,
  MOST_OBJECTS, historyFloor, historyTop, nextColor, nextName, selectedIds, sketchOf, state, thinnest, toast, translation, turnAbout, withBody, lastGroup
} from './app-state.js?v=20261227c';
import { keep, op, pieces, placed, run, setBusyAt, setFailText } from './app-kernel.js?v=20261227c';
import { bodyForFeature, refresh, setDoc } from './app-document.js?v=20261227c';
import { throughDepth, withShown } from './app-values.js?v=20261227c';
import { endLive } from './app-live.js?v=20261227c';
import { besideBox, copiesOf, landingSpot, transformBodies } from './app-commands.js?v=20261227c';
import { setTool } from './app-tools.js?v=20261227c';
import { fontReady, lastFont, settingsSync, textOp } from './app-panels.js?v=20261227c';
import { liveValue } from './app-inspector.js?v=20261227c';
import { fitView } from './app-chrome.js?v=20261227c';
import { scheduleSave } from './app-files.js?v=20261227c';

// ---------- Cut in two, and screw holes ----------

// Cuts an object in two along the plane through o with normal n. Both parts stay, selected.
// key: the shape the cut was set up on. A second press of Cut, before the first has cut it, would
// cut the part that kept the object's place along its own cut face, and say that it missed.
export function cutBody(id, o, n, key) {
  return run(async () => {
    endLive();
    const b = body(id);
    if (!b || b.key !== key) return undefined;
    setFailText('This object could not be cut there.');
    let parts;
    try {
      parts = await kernel.call('split', { key: b.key, o, n });
    } catch (error) {
      if (error.message !== 'EMPTY') throw error;
      return toast('The cut misses the object.');
    }
    parts.forEach(keep);
    const other = { id: newId(), name: nextName(kindName(b)), color: nextColor(), ...(b.faceColors ? { faceColors: b.faceColors } : {}), key: parts[1].key, prim: null, ...(b.group ? { group: b.group } : {}), ...(b.mesh ? { mesh: true } : {}), ...(b.facets ? { facets: true } : {}) }; // the piece stays in its object's group
    pieces.set(id, [...(pieces.get(id) || []), other.id]);
    state.sel = { type: 'bodies', ids: [id, other.id] };
    const doc = withBody(state.doc, id, { key: parts[0].key, prim: null });
    // A drawing that lies on the piece cut away, and not on the one that stays, goes with it.
    const lies = (k, mesh) => G.faceAt(mesh, k.plane, G.sketchCenter(k)) >= 0;
    const sketches = doc.sketches.map((k) => (k.host === id && lies(k, parts[1]) && !lies(k, parts[0]) ? { ...k, host: other.id } : k));
    setDoc({ ...doc, bodies: [...doc.bodies, other], sketches });
    return undefined;
  });
}

// A hole where a circle was drawn on a face, straight through the object: for a screw, plain or
// countersunk for a flat-headed screw, or threaded, for the Threaded rod of the circle's diameter.
export let holeThreaded = false;
export const setHoleThreaded = (value) => (holeThreaded = value); // holeThreaded is set from another part of the app
// A threaded hole is cut alone, or with the threaded rod that fits it made beside the object.
export let holeWithRod = false;
export const setHoleWithRod = (value) => (holeWithRod = value); // holeWithRod is set from another part of the app
export let screwSunk = false;
export const setScrewSunk = (value) => (screwSunk = value); // screwSunk is set from another part of the app
// The thread of a threaded hole: PanPhy3D's, the Threaded rod tile's with a Threaded hole's
// clearance, or ISO metric (holeIso), for a metal bolt, its pitch set with its size.
export const holeThread = { pitch: PRESETS.rod[1].pitch, wire: PRESETS.rod[1].wire, clear: PRIM_DEFAULTS.tapped.clear };
export const holeIso = { on: false, pitch: 1, clear: ISO_CLEAR };
const threadOf = () => (holeIso.on ? { iso: true, wire: 0, pitch: holeIso.pitch, clear: holeIso.clear } : { ...holeThread });
export const screwFor = (sketch) => SCREWS.find(([, dia]) => Math.abs(dia - sketch.profile.r * 2) < 1e-6);
// Why a threaded hole cannot be made at the circle's size, if it cannot.
export function threadTrouble(sketch) {
  const thread = threadOf();
  if (!thread.iso && !(thread.wire < thread.pitch)) return 'The thread width must be less than the pitch.';
  if (!(G.threadProfile({ dia: sketch.profile.r * 2, ...thread, grow: thread.clear }).low > 0)) return 'The circle is too small for this thread.';
  return null;
}
export function makeHole(id) {
  return run(async () => {
    endLive();
    const sketch = sketchOf(id);
    const host = sketch && sketch.host != null && body(sketch.host);
    if (!host) return undefined;
    const where = { key: host.key, plane: sketch.plane, at: [sketch.profile.cx, sketch.profile.cy], depth: throughDepth(sketch) + 1 };
    let mesh;
    if (holeThreaded) {
      const trouble = threadTrouble(sketch);
      if (trouble) return toast(trouble);
      setFailText('The threaded hole could not be made there.');
      mesh = await op('threadHole', { ...where, thread: sketch.profile.r * 2, ...threadOf() });
    } else {
      const size = screwFor(sketch);
      if (!size) return undefined;
      const [, dia, head] = size;
      setFailText('The hole could not be made there.');
      mesh = await op('hole', { ...where, dia, head: screwSunk ? head : 0 });
    }
    // The rod that fits it, as long as the hole is deep and a little more (matchingPart in geom.js).
    let rod = null;
    if (holeThreaded && holeWithRod) {
      const thread = threadOf();
      const p = { thread: sketch.profile.r * 2, wire: holeIso.on ? holeThread.wire : thread.wire, pitch: thread.pitch, h: throughDepth(sketch), ...(thread.iso ? { iso: true } : {}) };
      const part = G.matchingPart({ kind: 'tapped', p }, ISO_CLEAR);
      part.p.turns = Math.min(COUNTS.turns[1], part.p.turns);
      try {
        // Level with the hole's axis, as Matching part puts it, however much is beside the object.
        rod = await besideBox(mesh.bbox, part, G.fromPlane(sketch.plane, sketch.profile.cx, sketch.profile.cy)[1]);
      } catch (error) {
        if (error.message === 'STOPPED') throw error; // Stop takes back the hole too: run says so
        toast('The hole is cut, but the rod that fits it could not be made.');
      }
    }
    state.sel = { type: 'bodies', ids: [host.id] };
    const doc = withBody(state.doc, host.id, { key: mesh.key, prim: null, ...O.joinedNotes([body(host.id), sketch]) });
    setDoc({ ...doc, bodies: rod ? [...doc.bodies, rod] : doc.bodies, sketches: doc.sketches.filter((k) => k.id !== id) });
    return undefined;
  });
}

// Text drawn on a flat face, in the middle of it: pulled out it stands proud of the face, and
// pushed in it is engraved.
export function addFaceText(s, words) {
  // Once the face is pulled, its place and its index in the mesh are those of the old face.
  if (liveValue() !== 0) return toast('Select the face again to put text on it.');
  return run(async () => {
    endLive();
    const b = bodyForFeature(s);
    if (!b) return;
    setTool('select', false);
    setFailText('The lettering could not be made.');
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

// Text wrapped round a round face (a post or the wall of a hole): centered round from where the
// face was tapped, or on the middle of a face that does not go all the way round, half-way along
// it. Pulled out it stands proud of the face, and pushed in it is engraved, straight out from the
// surface. A face of another shape cannot take it.
const WRAP_SMALLEST = 2; // mm, the least radius text goes round
export function addWrappedText(s, words) {
  if (liveValue() !== 0) return toast('Select the face again to put text on it.');
  return run(async () => {
    endLive();
    const b = bodyForFeature(s);
    if (!b) return;
    const found = await kernel.call('faceCylinder', { key: b.key, face: s.face, p: s.point });
    if (!found) return void toast(MESSAGES.NO_WRAP_FACE);
    if (found.wrap.r < WRAP_SMALLEST) return void toast('This round face is too small for text.');
    setTool('select', false);
    setFailText('The lettering could not be made.');
    const profile = { kind: 'text', text: words, size: TEXT_DEFAULT.size, font: (await fontReady(lastFont)) ? lastFont : '', cx: 0, cy: 0, angle: 0 };
    const id = newId();
    let sketch = await textOp(profile, (q) => withShown({ id, plane: found.plane, wrap: found.wrap, profile: q, host: b.id }));
    // Letters too big for the face are made smaller: at most most of the way round it, and of its height.
    const box = G.box2d(G.rimOf(sketch));
    const room = Math.min(0.8 * found.span, 0.75 * 2 * Math.PI * found.wrap.r) / (box[2] - box[0]);
    const tall = (0.8 * found.height) / (box[3] - box[1]);
    const k = Math.min(room, tall);
    if (k < 1) {
      const size = Math.max(1, Math.floor(profile.size * k * 2) / 2);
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

export function importFile(file) {
  if (file.size > IMPORT_LIMIT) return void toast('That file is too large (the limit is 20 MB).');
  if (/\.(png|jpe?g)$/i.test(file.name) || /^image\/(png|jpeg)$/.test(file.type)) return importPicture(file);
  if (/\.svg$/i.test(file.name) || file.type === 'image/svg+xml') return importSvg(file);
  if (/\.stl$/i.test(file.name)) return importStl(file);
  if (/\.3mf$/i.test(file.name) || file.type === 'model/3mf') return importThreeMf(file);
  if (/\.ste?p$/i.test(file.name)) return importStep(file);
  // Where the picker offers every file (see openPickers), one of another kind can be chosen.
  return void toast('Import takes STEP, STL, 3MF and SVG files.');
}

// The Files picker of an iPad or a phone grays out every file of a kind it has no name for, and
// it has none for STEP, STL, 3MF or .pp3d files: with a list of kinds to accept, none of them could be
// chosen there. On a touch device the pickers for a model and for an import offer every file,
// and the app says so when one is not of a kind it takes. Fonts and pictures are kinds the picker
// knows.
export function openPickers() {
  if (!(navigator.maxTouchPoints > 0)) return;
  for (const id of ['file-input', 'import-input']) $(id).removeAttribute('accept');
}

// The parts of a STEP file become objects, standing together in a clear spot on the bed.
function importStep(file) {
  return run(async () => {
    endLive();
    setTool('select', false);
    setFailText(MESSAGES.BAD_STEP);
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

// Asks whether a file's `count` triangles, in so many meshes, are to be simplified: whether the
// answer was yes.
function askSimplify(kind, count, meshes = 1) {
  const dialog = $('stl-dialog');
  const number = (value) => value.toLocaleString('en-US');
  $('stl-dialog-title').textContent = meshes > 1 ? 'Simplify these meshes?' : 'Simplify this mesh?';
  $('stl-dialog-text').textContent = `This ${kind} has ${number(count)} triangles. ` + (meshes > 1
    ? `PanPhy3D makes a solid of up to ${number(STL_LIMIT)}, and takes up to ${number(FILE_LIMIT)} from a file, so its larger meshes will be simplified to fit: they keep their shapes, with a little less detail on their curves.`
    : `PanPhy3D makes a solid of up to ${number(STL_LIMIT)}, so the mesh will be simplified to fit: it keeps its shape, with a little less detail on its curves.`);
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((done) => dialog.addEventListener('close', () => done(dialog.returnValue === 'simplify'), { once: true }));
}

// The closed surfaces of an STL file become objects, standing together in a clear spot on the bed.
// Each is a mesh (`mesh` on the body): a solid with a flat face for every triangle, which can be
// moved, turned, scaled, cut and combined, but whose faces and edges are not there to pull or round.
export const MESH_TEXT = 'is an imported mesh, so its faces cannot be pulled and its edges cannot be rounded. It can be moved, scaled, cut and combined.';
// A mesh of more triangles than the kernel works with (STL_LIMIT) is simplified to fit, if the
// user agrees: a model with a few round parts has that many, as the app's own STL files do.
async function importStl(file) {
  const data = await file.arrayBuffer().catch(() => null); // a file can be gone, or not yet here from the cloud
  if (!data) return void toast(MESSAGES.BAD_STL);
  const count = stlTriangles(data);
  const simplify = count > STL_LIMIT;
  if (simplify && !(await askSimplify('STL', count))) return undefined;
  return run(async () => {
    endLive();
    setTool('select', false);
    setFailText('That STL could not be made solid. Repair it in your slicer or a mesh editor first.');
    const meshes = await kernel.call('importStl', { data, simplify });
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

// The objects of a 3MF file become objects with the names and colors it gives them, in their places
// beside one another, in a clear spot on the bed. Each is a mesh, as one from an STL is, and those
// the file puts together as one object are a group. The file is read in the kernel's worker, as a
// large one takes seconds, and before its meshes are sent to be made solid the user is asked
// whether any are to be simplified (see meshShares).
async function importThreeMf(file) {
  let found = null;
  await run(async () => {
    endLive();
    setFailText(MESSAGES.BAD_3MF);
    found = await kernel.call('readThreeMf', { data: await file.arrayBuffer() });
  });
  if (!found) return undefined;
  const counts = found.map(({ indices }) => indices.length / 3);
  const shares = meshShares(counts);
  const simplify = counts.some((count, i) => count > shares[i]);
  if (simplify && !(await askSimplify('3MF', counts.reduce((sum, count) => sum + count, 0), found.length))) return undefined;
  return run(async () => {
    endLive();
    setTool('select', false);
    setFailText('That 3MF could not be made solid. Repair it in your slicer or a mesh editor first.');
    let meshes;
    try {
      meshes = await kernel.call('importMeshes', { meshes: found.map(({ positions, indices }) => ({ positions, indices })), simplify });
    } catch (error) {
      if (error.message === 'STL_TOO_BIG') return toast(MESSAGES.BIG_3MF);
      const [, open] = /^OPEN_MESH (\d+)$/.exec(error.message) || [];
      if (open === undefined) throw error;
      const { name } = found[open];
      return toast(`${name && found.length > 1 ? `“${name}” in that 3MF` : 'That 3MF'} is not a closed surface, so it cannot be made solid. Repair it in your slicer or a mesh editor first.`);
    }
    meshes.forEach(keep);
    const box = G.unionBox(meshes.map((mesh) => mesh.bbox));
    const [x, y] = landingSpot((box[3] - box[0]) / 2, (box[4] - box[1]) / 2, [0, 0]);
    const groups = new Map(); // a set of two or more -> its group's number
    let group = lastGroup();
    for (const [i, { set }] of found.entries()) if (found[i + 1]?.set === set && !groups.has(set)) groups.set(set, ++group);
    countNames(found);
    const made = [];
    for (const [i, mesh] of meshes.entries()) {
      const { name, color, set } = found[i];
      const { key } = x || y ? await placed(mesh.key, translation(x, y, 0)) : mesh;
      made.push({ id: newId(), name: name || nextName('Mesh'), color: color || nextColor(), key, prim: null, ...(groups.has(set) ? { group: groups.get(set) } : {}), mesh: true });
    }
    state.sel = { type: 'bodies', ids: made.map((b) => b.id) };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, ...made] });
    fitView();
    return undefined;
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
export async function importPicture(file) {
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
    setFailText('The traced outline could not be drawn.');
    const k = Math.min(TRACED_SIDE, 0.8 * Math.min(state.doc.bed.w, state.doc.bed.d)) / Math.max(shape.w, shape.h);
    const sketch = await withShown({ id: newId(), plane: G.GROUND, profile: G.movedProfile({ kind: 'shape', parts: shape.parts }, [0, 0], k), host: null });
    state.sel = { type: 'sketch', id: sketch.id };
    setDoc({ ...state.doc, sketches: [...state.doc.sketches, sketch] });
  });
}

// Copies of an object, or of a whole group, in a row (each step its size plus the gap along X or Y)
// or in a ring about a center on the bed, or in a grid of columns along X and rows along Y, each
// with its own gap (below 0, neighbors overlap, as the rings of chainmail do), every other row
// staggered by half a step if asked. The count includes the object itself. Each copy of a group
// is a group of its own.
export const repeat = { mode: 'row', count: 3, gap: 5, along: 'x', cx: 0, cy: 0, cols: 3, rows: 3, gapX: 5, gapY: 5, staggered: false };
export let hollowWall = 2; // millimeters
export const setHollowWall = (value) => (hollowWall = value); // hollowWall is set from another part of the app
// Where the copies of these objects go as Repeat is set: { box, matrices }, or { problem }, the
// words for what stands in the way. The panel asks before it closes, so a grid that cannot be made
// is put right there.
export function repeatPlan(list) {
  const box = G.unionBox(list.map((b) => meshOf(b).bbox));
  const n = repeat.count;
  const steps = Array.from({ length: n - 1 }, (_, k) => k + 1);
  let matrices;
  if (repeat.mode === 'grid') {
    const [stepX, stepY] = [box[3] - box[0] + repeat.gapX, box[4] - box[1] + repeat.gapY];
    // A gap of minus the size or less would put copies on top of each other, or behind.
    if ((repeat.cols > 1 && stepX <= 0) || (repeat.rows > 1 && stepY <= 0)) return { problem: 'The gap overlaps the copies by their whole size or more: they would sit on top of each other.' };
    matrices = G.gridSteps(repeat.cols, repeat.rows, stepX, stepY, repeat.staggered).map(([dx, dy]) => translation(dx, dy, 0));
    if (!matrices.length) return { problem: 'A grid of one makes no copies: choose more columns or rows.' };
  } else if (repeat.mode === 'row') {
    const i = repeat.along === 'x' ? 0 : 1;
    const step = box[i + 3] - box[i] + repeat.gap;
    matrices = steps.map((k) => translation(i === 0 ? k * step : 0, i === 1 ? k * step : 0, 0));
  } else {
    const center = new THREE.Vector3(repeat.cx, repeat.cy, 0);
    matrices = steps.map((k) => turnAbout(center, AXES.z, (360 * k) / n));
  }
  if (state.doc.bodies.length + matrices.length * list.length > MOST_OBJECTS) return { problem: MESSAGES.FULL };
  return { box, matrices };
}
export function repeatCopies(ids) {
  return run(async () => {
    endLive();
    const list = ids.map(body).filter(Boolean);
    if (!list.length) return;
    setFailText('The copies could not be made.');
    const { box, matrices, problem } = repeatPlan(list);
    if (problem) return void toast(problem);
    setBusyAt(boxMiddle(box));
    const top = lastGroup();
    const made = [];
    for (const [k, matrix] of matrices.entries()) {
      const copies = await copiesOf(list, () => matrix);
      made.push(...copies.map((c) => (c.group ? { ...c, group: top + k + 1 } : c))); // a group for each copy of a group
    }
    state.sel = { type: 'bodies', ids: [...list.map((b) => b.id), ...made.map((c) => c.id)] };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, ...made] });
  });
}

// The faces of each object that would be printed over thin air: those that lean more than 45°
// past upright, apart from level ones resting on the bed or on the flat top of another object,
// and from overhangs small enough to print as they are: a flat one less than 2 mm wide (a narrow
// bridge), level or leaning a little, as the strokes of Chinese letters do, and a curved one that
// drops less than 1 mm (a small round on a bottom edge). Gives the triangles to mark on each
// object that has any, for Show overhangs.
let overhangsFound = { doc: null };
// doc: the document shown, which during a pull preview is the one from before the drag.
export function unsupported(doc = state.doc) {
  if (overhangsFound.doc === doc) return overhangsFound;
  const tol = 0.05;
  const bodies = O.shownBodies(doc); // a hidden object is not printed, and holds nothing up
  const boxes = bodies.map((b) => meshOf(b).bbox);
  const marks = new Map();
  bodies.forEach((b, index) => {
    const found = G.overhangsOf(meshOf(b));
    const held = (face) => face.level && (Math.abs(face.box[2]) <= tol || boxes.some((box, i) => i !== index && Math.abs(box[5] - face.box[2]) <= tol
      && face.box[0] >= box[0] - tol && face.box[3] <= box[3] + tol && face.box[1] >= box[1] - tol && face.box[4] <= box[4] + tol));
    // A flat face's width: its narrower side, or its area over its length, for a strip at a slant.
    // A curved one is slight if it drops less than 1 mm (a small round), or if it is a band that
    // goes round under 2 mm wide, as a ledge is: the 30° sides of an ISO thread.
    const slight = (face) => {
      const [dx, dy] = [face.box[3] - face.box[0], face.box[4] - face.box[1]];
      return face.level || face.flat ? Math.min(dx, dy, face.area / Math.max(dx, dy)) < 2 : face.box[5] - face.box[2] < 1 || face.band < 2;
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
    marks.set(b.id, triangles);
  });
  overhangsFound = { doc, marks };
  return overhangsFound;
}

// The walls of each object too thin to print well, under two nozzle widths across, for Show thin
// walls: a map from an object that has any to where they are (thinWallsOf). doc: as for unsupported.
export function thinWalls(doc = state.doc) {
  const found = O.shownBodies(doc).map((b) => [b.id, thinWallsOf(meshOf(b), thinnest())]);
  return new Map(found.filter(([, corners]) => corners));
}

// What would go wrong when printing each object (see problemsOf), for those with anything. An
// object counts as held up when it rests on the bed or touches one that is. Hidden objects are
// left out, as they are from an export.
let issuesFound = { doc: null };
export function printIssues() {
  const { doc } = state;
  if (issuesFound.doc === doc) return issuesFound.issues;
  const tol = 0.01;
  const items = O.shownBodies(doc).map((b) => ({ b, box: meshOf(b).bbox }));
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
    const found = problemsOf(box, doc.bed, held.has(b.id));
    if (found.length) issues.set(b.id, found);
  }
  issuesFound = { doc, issues };
  return issues;
}

export function setBed(bed) {
  return run(async () => {
    endLive();
    setDoc({ ...state.doc, bed });
  }).then(() => settingsSync());
}

// A side typed in makes the bed a custom one, unless it is the size the bed already has.
export function setBedSide(side) {
  const { bed } = state.doc;
  if (Object.entries(side).every(([key, value]) => Math.abs(bed[key] - value) < 1e-6)) return undefined;
  return setBed({ ...bed, ...side, custom: true });
}

export function step(by) {
  return run(async () => {
    endLive();
    const at = state.at + by;
    if (at < historyFloor() || at > historyTop()) return void refresh(); // a pull may have ended
    state.at = at;
    state.doc = state.history[at];
    scheduleSave();
    refresh();
  });
}

export function nudge(dx, dy, dz) {
  const ids = selectedIds();
  if (!ids.length) return;
  const d = state.snap || 1;
  transformBodies(ids, translation(dx * d, dy * d, dz * d));
}
