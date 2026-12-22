/* PanPhy3D app: the second kernel, which tries Shell and combining ahead of the main one. One of
   the app's parts, which run in the order js/app.js lists. */
import './app-commands.js?v=20261222l';
import { createKernelClient } from './kernel.js?v=20261222l';
import * as G from './geom.js?v=20261222l';
import { body, isPart, kernel, payloads, selectedIds, state, toast, withBody } from './app-state.js?v=20261222l';
import { keep, op, run, setFailText } from './app-kernel.js?v=20261222l';
import { isLowPoly, partOf } from './app-commands.js?v=20261222l';
import { bodyForFeature, setDoc } from './app-document.js?v=20261222l';
import { renderDims } from './app-values.js?v=20261222l';
import { endLive } from './app-live.js?v=20261222l';
import { hollowWall } from './app-import.js?v=20261222l';
import { updateChrome } from './app-chrome.js?v=20261222l';

// ---------- Shell checks ----------

// What a hollow can do with each selected face is asked of a second kernel, on a copy of the
// solid, because a wall inside spline faces (a coil, a thread, a loft) takes seconds to try and
// would hold up the first; the hollow itself is made there too (hollowBody). Answers by solid key
// and face: open is true or false once known, and max is the thickest wall that fits, found by
// halving between walls that fit and walls that do not, starting with the chip's own wall. A try
// that fails or takes longer than CHECK_LIMIT counts as no (the checker is restarted), so a shape
// the kernel cannot handle is never offered Shell. The flat faces of a selected object are asked
// about ahead (checkFlatFaces). A key names one solid for good, so an answer never goes stale.
export const HOLLOW_MIN = 0.4; // millimeters: the thinnest wall the number pad takes
const CHECK_STUCK = 4000; // milliseconds a try for a face no longer selected may run before the checker is restarted
const CHECK_LIMIT = 12000; // milliseconds any one try may take
const HOLLOW_LIMIT = 20000; // milliseconds a hollow may take
const MIXED_LIMIT = 60000; // and one of a solid with facets and curved faces both
const CHECK_IDLE = 120000; // milliseconds the checker is kept, with its engine, after its last try
export const hollowChecks = new Map();
export let checker = null; // { kernel, copies: Map(key -> promise of the copy's key), since: when its running try started }
let checkWanted = null; // the face selection waiting to be asked about
let checkSoon = { key: null, faces: [] }; // flat faces of the selected object, asked about only whether they can be left open
export const setCheckSoon = (value) => (checkSoon = value); // checkSoon is set from another part of the app
let checking = null; // the run of tries under way, which settles when it ends
export let checkerTaken = false; // a hollow, or a merge, subtract or intersect, is being worked out on the checker
let checkingId = null; // the face being asked about
let checkingAhead = false; // it is not selected, so only whether it can be left open is asked
let checkerIdle = null;

// A face no longer waiting to be asked about lets go of anyone awaiting its answer (whenKnown).
function dropWanted() {
  if (checkWanted) hollowChecks.get(`${checkWanted.key}:${checkWanted.face}`)?.settle(undefined);
  checkWanted = null;
}

export function hollowCheck(s) {
  const id = `${s.key}:${s.face}`;
  let check = hollowChecks.get(id);
  // A Part's faces are not asked about: Shell is not for it (canHollow).
  if (isPart(body(s.bodyId))) return check || newCheck();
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
export function stopChecker(own, why = 'STOPPED') {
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
// else is, so that Shell is usually there by the time a face is tapped. A curved face is left to
// be asked about when it is selected: those of lofts and coils never could be left open in testing.
// With several selected, the checker is started for a merge, subtract or intersect (combined).
export function checkFlatFaces() {
  const s = state.sel;
  const b = s.type === 'face' ? body(s.bodyId) : s.type === 'bodies' && s.ids.length === 1 ? body(s.ids[0]) : null;
  // A mesh is never hollowed, nor is a Part (isPart). A low-poly solid has too many faces to ask
  // about, and nearly any of them can be left open.
  const payload = b && !b.mesh && !b.facets && !isPart(b) && payloads.get(b.key);
  if (!payload) {
    checkSoon = { key: null, faces: [] };
    if (s.type === 'bodies' && (s.ids.length > 1 || b?.facets)) warmChecker();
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
export const whenKnown = (check) => (check.open !== undefined ? Promise.resolve(check.open) : new Promise((resolve) => check.waiting.push(resolve)));

// What Shell is told of a low-poly solid: 'cut' once it has been reshaped (shelled in kernel-shell.js).
// Some of its curved faces are facets and others not. Walls for it take the kernel seconds (partShell
// and meshedShell in kernel-shell.js), so they are not tried out ahead.
const mixed = (b) => Boolean(b?.facets && payloads.get(b.key)?.facePlanar.includes(0));
const facetsOf = (b) => (b?.facets ? (isLowPoly(b) ? 'whole' : 'cut') : false);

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
  if (mixed(body(s.bodyId))) {
    const box = payloads.get(s.key).bbox;
    check.settle(true);
    check.max = Math.floor(10 * Math.min(100, ...[0, 1, 2].map((i) => box[i + 3] - box[i]))) / 10;
    check.done = true;
    return void shown();
  }
  const own = warmChecker();
  const facets = facetsOf(body(s.bodyId));
  const ask = async (op, args) => askChecker(own, op, { ...args, facets, part: await partOf(body(s.bodyId)) });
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
// Not for a Part (isPart), nor any of its faces.
export function canDome() {
  const s = state.sel;
  const ids = s.type === 'face' ? [s.bodyId] : selectedIds();
  const b = ids.length === 1 && body(ids[0]);
  if (isPart(b)) return false;
  if (s.type === 'face' && s.planar) return Boolean(s.dome) || G.canDome(payloads.get(s.key), s.face);
  const mesh = b && !b.mesh && payloads.get(b.key);
  return Boolean(mesh) && Array.from(mesh.facePlanar, (_, face) => face).some((face) => G.canDome(mesh, face));
}

// Whether Offset can be offered: the selected face is flat, or with one object, or a curved face of
// it, selected, it has a flat face.
// Neither Offset, Shell nor Dome is for a Part (isPart), nor any of its faces: merged with another
// solid first, it can have them.
export function canOffset() {
  const s = state.sel;
  const ids = s.type === 'face' ? [s.bodyId] : selectedIds();
  const b = ids.length === 1 && body(ids[0]);
  if (isPart(b)) return false;
  if (s.type === 'face' && s.planar) return true;
  return Boolean(b && !b.mesh && payloads.get(b.key)?.facePlanar.includes(1));
}

// Whether Shell can be offered: the selected face, or with one object selected any of its faces,
// has been found to be one that can be left open. A low-poly solid's faces are asked about only when
// selected, so with the solid selected it is always offered.
export function canHollow() {
  const s = state.sel;
  const ok = (key, face) => hollowChecks.get(`${key}:${face}`)?.open === true;
  if (s.type === 'face') return !isPart(body(s.bodyId)) && ok(s.key, s.face);
  const ids = selectedIds();
  const b = ids.length === 1 && body(ids[0]);
  if (!b || isPart(b)) return false;
  if (b.facets) return true;
  const faces = (b && payloads.get(b.key)?.facePlanar.length) || 0;
  return Array.from({ length: faces }, (_, face) => face).some((face) => ok(b.key, face));
}

// Whether a face Shell could be offered for (canHollow) is still to be asked about.
export function hollowPending() {
  const s = state.sel;
  const b = body(s.type === 'face' ? s.bodyId : selectedIds()[0]);
  const count = (b && payloads.get(b.key)?.facePlanar.length) || 0;
  const faces = s.type === 'face' ? [s.face] : Array.from({ length: count }, (_, face) => face);
  return faces.some((face) => hollowChecks.get(`${b.key}:${face}`)?.open === undefined);
}

// The face is one found to open, so the walls are made on the checker, which is stopped if they
// take longer than HOLLOW_LIMIT, and loaded into the main kernel.
export function hollowBody(s, wall) {
  return run(async () => {
    endLive();
    const b = bodyForFeature(s);
    if (!b) return undefined;
    setFailText(`This object cannot be made a shell with walls that thick.${isLowPoly(b) ? ' More Detail or thinner walls may work.' : ''}`);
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
      brep = await askChecker(own, 'hollowBrep', { key, face: s.face, wall, facets: facetsOf(b), part: await partOf(b) }, mixed(b) ? MIXED_LIMIT : HOLLOW_LIMIT);
    } catch (error) {
      if (error.message !== 'TOO_SLOW' && error.message !== 'STOPPED') {
        if (checker) dropCopy(checker, b.key);
        throw error;
      }
      if (error.message === 'STOPPED') return void toast('Stopped. Nothing changed.');
      // Walls this thick are not offered again: the same wait would come to the same end.
      const check = hollowChecks.get(`${s.key}:${s.face}`);
      if (check && wall <= HOLLOW_MIN + 1e-9) check.open = false;
      else if (check) check.max = Math.max(HOLLOW_MIN, Math.min(check.max ?? 100, Math.floor(wall * 10 - 1) / 10));
      if (check) check.done = true;
      updateChrome();
      return void toast('Making this shell took too long, so it was stopped. Nothing changed.');
    } finally {
      giveBack();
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
export async function combined(boolOp, keys) {
  const { out, quick } = await triedFirst(keys, (copies) => ['boolBrep', { op: boolOp, keys: copies }], BOOL_LIMIT);
  if (quick) return op('bool', { op: boolOp, keys });
  return loadedWhole(out);
}

// A shape made on the checker, loaded into the main kernel: one with a face that cannot be drawn is
// refused, as the kernel refuses what it makes itself.
async function loadedWhole(brep) {
  const [mesh] = (await kernel.call('load', { breps: [brep] })).map(keep);
  for (let f = 0; f < mesh.faceGroups.length / 2; f++) if (!mesh.faceGroups[f * 2 + 1]) throw new Error('FAILED');
  return mesh;
}

// A section along every edge of an object, or those in edges, in the same way: a gear's frame can take minutes. The
// limit leaves room for a tablet: a round frame on a gear of 20 teeth takes a fast computer a minute.
const FRAME_LIMIT = 180000; // milliseconds
export async function framedAlong({ key, section, size, edges }) {
  const { out, quick } = await triedFirst([key], ([copy]) => ['sweepAllBrep', { key: copy, section, size, edges }], FRAME_LIMIT);
  if (quick) return op('sweepAll', { key, section, size, edges });
  return { ...await loadedWhole(out.brep), swept: out.swept, edges: out.edges };
}

// Runs call (an operation and its arguments, given the keys of the checker's copies) on the checker:
// what it answers, and whether it was so quick that the main kernel can do it again.
async function triedFirst(keys, call, limit) {
  checkerTaken = true;
  dropWanted();
  checkSoon.faces = [];
  try {
    if (checker?.since) stopChecker(checker);
    await checking;
    const own = warmChecker();
    const copies = await askChecker(own, 'adopt', { breps: await kernel.call('brep', { keys }) }, COPY_LIMIT);
    try {
      const start = Date.now();
      const out = await askChecker(own, ...call(copies), limit);
      return { out, quick: Date.now() - start < REDO_LIMIT };
    } finally {
      if (checker === own) own.kernel.call('free', { keys: copies }).catch(() => {});
    }
  } catch (error) {
    if (error.message !== 'ENGINE_UNAVAILABLE') throw error;
    return { out: null, quick: true };
  } finally {
    giveBack();
    idleChecker();
  }
}

// The checker is free again after a command: the faces it was not asked about meanwhile are asked
// about now, since the solid may be as it was (a refusal, Stop).
function giveBack() {
  checkerTaken = false;
  checkWanted = null;
  checkSoon = { key: null, faces: [] };
  checkFlatFaces();
  if (state.sel.type === 'face') hollowCheck(state.sel);
}
