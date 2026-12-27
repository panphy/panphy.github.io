/* PanPhy3D app: the sizes of a selected solid beside its box, its scaling handle, and where the
   chips and labels sit. One of the app's parts, which run in the order js/app.js lists. */
import './app-values.js?v=20261227c';
import * as THREE from 'three';
import * as G from './geom.js?v=20261227c';
import * as O from './objects.js?v=20261227c';
import * as U from './units.js?v=20261227c';
import {
  $, COUNTS, GEAR_KINDS, HANDLE_COLOR, PRIM_FIELDS, SCALED, SIZE_CHIPS, SIZE_SLOT, V, axisSketch, body,
  boxMiddle, boxOf, canvas, h, handles, lineSketch, loftPair, meshOf, openPad, sketchOf, snapSize, staleChips,
  state, stepsFromMatrix, sweepPair, threaded, toast, translation, view, withBody
} from './app-state.js?v=20261227c';
import { busyAt, moved, op, run, setFailText } from './app-kernel.js?v=20261227c';
import { setDoc } from './app-document.js?v=20261227c';
import { label, setLabel, updateHandles } from './app-knobs.js?v=20261227c';
import { dims, dists, heldPad, numpad, padHeld } from './app-values.js?v=20261227c';
import { endLive } from './app-live.js?v=20261227c';
import {
  detailOf, endPreview, grownLowPoly, ownSizes, pickedFace, scaleBody, scaledHosted, setDetail, setPrim, showPreview, stretchBody
} from './app-commands.js?v=20261227c';
import { hingeLeaves, setHinge } from './app-hinge.js?v=20261227c';
import { closable, sweepable } from './app-draw.js?v=20261227c';
import { cursor, idleGesture } from './app-gestures.js?v=20261227c';
import { placeRuler } from './app-ruler.js?v=20261227c';
import { cutGuide, fontKnown, fontReady } from './app-panels.js?v=20261227c';
import { sizesLinked } from './app-inspector.js?v=20261227c';

// ---------- Sizes and corner knobs on a selected solid ----------

// A single selected solid shows its sizes beside it, each tied by a short line to the edge of its
// box that it measures; tapping one opens the number pad. Each changes the object as its field in
// the Inspector does.
export let sizes = []; // [{ name, short, slot, value, min, max, count?, apply }]: count, a number of things and no length
let sizeAt = null; // where the chip whose number pad is open was, on the screen

function soleBody() {
  const s = state.sel;
  return s.type === 'bodies' && s.ids.length === 1 ? body(s.ids[0]) : null;
}

// The objects of a group when the selection is that whole group, which then scales as one: its
// sizes are those of the box around them all, and its corner knobs are on that box.
function soleGroup() {
  const s = state.sel;
  return s.type === 'bodies' && O.wholeGroup(state.doc, s.ids) ? s.ids.map(body) : null;
}

// What scales as one: a single selected solid or a whole group, with the box around it.
function scaledSet() {
  // A hinge scales whole, though one of its leaves is selected.
  const leaves = hingeLeaves();
  if (leaves.length === 2) return { ids: leaves.map((one) => one.id), box: G.unionBox(leaves.map((one) => meshOf(one).bbox)), b: null, wall: leaves[0].prim.p.wall };
  const b = soleBody();
  if (b) return { ids: [b.id], box: meshOf(b).bbox, b };
  const list = soleGroup();
  return list && { ids: list.map((one) => one.id), box: G.unionBox(list.map((one) => meshOf(one).bbox)), b: null };
}

function sizeList() {
  if (state.tool !== 'select') return [];
  const leaves = hingeLeaves();
  if (leaves.length) return hingeSizes(leaves[0].prim);
  const b = soleBody();
  const list = b ? null : soleGroup();
  if (list) {
    // A group's width, depth and height, each scaling the whole group evenly about the middle of its base.
    const ids = list.map((one) => one.id);
    const boxNow = () => G.unionBox(ids.map(body).filter(Boolean).map((one) => meshOf(one).bbox));
    const box = boxNow();
    return [['Width', 'W', 'x'], ['Depth', 'D', 'y'], ['Height', 'H', 'z']].map(([name, short, slot], axis) => ({
      name, short, slot, value: box[axis + 3] - box[axis], min: 0.1, max: 2000,
      apply: (value) => {
        const [x0, y0, z0, x1, y1, z1] = boxNow();
        const size = [x1 - x0, y1 - y0, z1 - z0][axis];
        return size > 0 ? scaleFromCorner(ids, value / size, [(x0 + x1) / 2, (y0 + y1) / 2, z0]) : undefined;
      }
    }));
  }
  // A curved face made low poly by itself has its own Detail.
  const face = pickedFace();
  if (face?.low) return [detailSize(face.b, face.face)];
  if (!b) return [];
  const id = b.id;
  const chips = b.prim && SIZE_CHIPS[b.prim.kind];
  if (chips) {
    const p = b.prim.p;
    // A primitive turned a quarter about Z measures its own width along Y: its chips swap sides.
    const m = new THREE.Matrix4().fromArray(b.prim.m).elements;
    const swapped = Math.abs(m[1]) > Math.abs(m[0]);
    // A top as wide as the base says nothing the base's chip does not: it is typed in the Inspector.
    const shown = chips.filter(([field]) => !(field === 'top' && Math.abs((p.top ?? p.dia) - p.dia) < 1e-9));
    return shown.map(([field, short]) => {
      const named = (PRIM_FIELDS[b.prim.kind].find(([f]) => f === field) || [field, 'Length'])[1];
      let slot = SIZE_SLOT[field];
      if (swapped && (slot === 'x' || slot === 'y')) slot = slot === 'x' ? 'y' : 'x';
      if (field === 'length') {
        const length = b.prim.kind === 'coil' ? p.pitch * p.turns : p.length;
        const alone = (value) => (b.prim.kind === 'coil' ? setPrim(id, 'turns', Math.max(COUNTS.turns[0], Math.min(COUNTS.turns[1], value / p.pitch))) : setPrim(id, 'length', value));
        const apply = (value) => primSize(id, 'length', value, length, () => alone(value));
        return { name: named, short, slot, value: length, min: 0.1, max: 2000, apply };
      }
      const now = p[field] ?? (field === 'top' ? p.dia : 0);
      return { name: named, short, slot, value: now, min: field === 'top' ? 0 : 0.1, max: 2000, apply: (value) => primSize(id, field, value, now, () => setPrim(id, field, value)) };
    });
  }
  // Any other solid: its own width, depth and height, linked or not as in the Inspector.
  const own = [['Width', 'W', 'x'], ['Depth', 'D', 'y'], ['Height', 'H', 'z']].map(([name, short, slot], axis) => ({
    name, short, slot, value: ownSizes(b)[axis], min: 0.1, max: 2000,
    apply: (value) => (sizesLinked || b.mesh ? scaleBody(id, (bb) => value / ownSizes(bb)[axis]) : stretchBody(id, axis, value))
  }));
  // A low-poly one has its Detail too, a count over its top.
  return detailOf(b) ? [...own, detailSize(b)] : own;
}

// A hinge's own sizes, each beside the edge it runs along.
function hingeSizes({ p, m }) {
  const swapped = Math.abs(m[1]) > Math.abs(m[0]);
  return [['Length', 'L', 'length', swapped ? 'y' : 'x'], ['Leaf width', 'Leaf', 'leaf', swapped ? 'x' : 'y'], ['Knuckle diameter', 'Ø', 'dia', 'z']]
    .filter(([, , field]) => !(p.wall && field === 'leaf'))
    .map(([name, short, field, slot]) => ({ name, short, slot, value: p[field], min: 0.1, max: 2000, apply: (value) => setHinge(field, value) }));
}

const detailSize = (b, face = null) => ({ name: 'Detail', short: 'Detail', slot: 'top', ...detailOf(b, face), count: face == null ? 'faces' : 'facets', apply: (value) => setDetail(b.id, Math.round(value), face) });

const sizePad = () => numpad.isOpen() && sizes.some((size) => size.name === numpad.name());

export function renderSizes() {
  sizes = sizeList();
  const root = $('sizes');
  if (root.children.length !== sizes.length || staleChips(root) || [...root.children].some((chip, i) => chip.dataset.name !== sizes[i].name)) {
    root.replaceChildren(...sizes.map((size, i) => {
      const chip = h('button', { type: 'button', class: 'dim', 'data-name': size.name, 'aria-label': size.name },
        h('span', { class: 'dim-name' }, size.short), ' ', h('span', { class: 'dim-value' }), ' ', h('span', { class: 'dim-unit' }, size.count ? '' : U.unitName()));
      chip.addEventListener('click', () => {
        const now = sizes[i];
        if (!now) return;
        const r = chip.getBoundingClientRect();
        const origin = canvas.getBoundingClientRect();
        sizeAt = { x: r.right - origin.left, y: r.top - origin.top };
        // The size it has already is no change, and no undo step.
        const pad = { name: now.name, value: now.value, min: now.min, max: now.max, apply: (value) => (Math.abs(value - now.value) > 1e-9 ? now.apply(value) : undefined) };
        if (now.count) numpad.open({ ...pad, unit: now.count });
        else openPad(pad);
      });
      return chip;
    }));
  }
  [...root.children].forEach((chip, i) => { chip.querySelector('.dim-value').textContent = sizes[i].count ? String(sizes[i].value) : U.len(sizes[i].value); });
}

// Each chip sits out from the middle of its edge: a width or diameter on the bottom edge nearest the
// viewer that runs along X, a depth on the one along Y, a height on the upright edge furthest right,
// and a top diameter over the top's furthest edge. They hide while anything is dragged or worked
// on or a cut is set up, and when the object is too small on the screen to tell them apart. Chips
// that would meet, or cover a box in taken (as floatAt has them), go one above another.
function placeSizes(taken) {
  const root = $('sizes');
  const lines = $('size-lines');
  const face = pickedFace();
  const set = face?.low ? { box: meshOf(face.b).bbox } : scaledSet();
  const open = sizePad();
  // The sizes give way to the gaps of a drag while they stay.
  const show = set && sizes.length && state.ready && !state.busy && !state.cut && !label.text && !state.previewM && !state.live && !open && !heldPad() && !dists.some((d) => d.edit);
  if (open && sizeAt) floatAt($('numpad'), sizeAt.x + 8, sizeAt.y - 20);
  if (!show) {
    root.hidden = true;
    lines.replaceChildren();
    return;
  }
  const [x0, y0, z0, x1, y1, z1] = set.box;
  const at = (x, y, z) => view.toScreen(new THREE.Vector3(x, y, z));
  const cols = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const bottom = cols.map(([x, y]) => at(x, y, z0));
  const top = cols.map(([x, y]) => at(x, y, z1));
  const middle = at((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const ends = [...bottom, ...top];
  const span = Math.max(...ends.map((p) => Math.hypot(p.x - middle.x, p.y - middle.y)));
  // Out of the view, its sizes would wait at the edge, over the buttons there.
  const { w, h: high0 } = view.size;
  const out = ends.every((p) => p.x < 0) || ends.every((p) => p.x > w) || ends.every((p) => p.y < 0) || ends.every((p) => p.y > high0);
  root.hidden = span < 30 || middle.behind || out;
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
    floatAt(chip, to.x - chip.offsetWidth / 2, to.y - chip.offsetHeight / 2, taken);
    parts.push(`M${mid.x.toFixed(1)} ${mid.y.toFixed(1)}L${(mid.x + dx * 16).toFixed(1)} ${(mid.y + dy * 16).toFixed(1)}`);
  });
  lines.innerHTML = `<path d="${parts.join('')}"/>`;
}

// Knobs on the top corners of a single selected solid's box, or a whole group's, to scale it by
// dragging. Each sits on its corner; one too near another on the screen to tell them apart is hidden.
export function cornerKnobs() {
  const set = scaledSet();
  if (!set || set.wall) return []; // a hinge on two walls is as big as they let it be
  const [x0, y0, , x1, y1, z1] = set.box;
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y], i) => {
    const origin = V([x, y, z1]);
    if (state.previewM) origin.applyMatrix4(state.previewM);
    return { id: `s-${i}`, kind: 'knob', origin, color: HANDLE_COLOR, radius: 3.25, crowd: true };
  });
}

// Dragging a corner knob scales the object evenly about the bottom corner across from it, which
// stays put, in Snap steps of its largest size, or of its module or pitch (snapSize). A primitive
// keeps its own sizes, each grown by the same factor; any other solid is scaled as a whole. The
// gears that mesh with a gear, and a threaded rod and the holes it is in, grow with it, and move
// with it, so they still fit. A whole group scales as one, about a corner of the box around it.
export function cornerGesture(handle) {
  const set = scaledSet();
  if (!set) return idleGesture();
  const { b } = set;
  const ids = b && b.prim && fitKind(b.prim) && fitsLinked ? fittingSet(b).map((g) => g.id) : set.ids;
  const snaps = b && b.prim && snapSize(b.prim);
  const [x0, y0, z0, x1, y1, z1] = set.box;
  const cols = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const i = Number(handle.id.slice(2));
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

// A primitive's length typed in its Size card or a chip beside it. Linked (sizesLinked, the link
// on every solid's Size card), the whole solid scales by as much about the middle of its base, as
// a corner knob scales it, taking the parts that fit it where those are linked too; a count, an
// angle or a clearance still changes alone, and so does every size of an ISO thread, whose pitch
// goes with its diameter by the standard. Unlinked, or from nothing, alone() changes it alone.
export function primSize(id, name, value, old, alone) {
  const b = body(id);
  const scales = Boolean(b && b.prim) && !b.prim.p.iso && (name === 'length' || (SCALED[b.prim.kind] || []).includes(name));
  if (!sizesLinked || !scales || !(old > 0) || !(value > 0) || value === old) return alone();
  const ids = (fitsLinked && fitKind(b.prim) ? fittingSet(b) : [b]).map((one) => one.id);
  const [x0, y0, z0, x1, y1] = meshOf(b).bbox;
  return scaleFromCorner(ids, value / old, [(x0 + x1) / 2, (y0 + y1) / 2, z0]);
}

// ids: the object scaled, then any parts that fit it; or the objects of a group. A primitive keeps
// its own sizes, each grown by k; any other solid is scaled whole. All of it is one undo step.
export function scaleFromCorner(ids, k, anchor) {
  const list = ids.map(body).filter(Boolean);
  const b = list[0];
  if (!b) return endPreview();
  if (list.length === 1 && !(b.prim && SCALED[b.prim.kind])) return scaleBody(b.id, k, anchor).finally(endPreview);
  return run(async () => {
    endLive();
    setFailText('A solid cannot be made with those sizes.');
    let doc = state.doc;
    for (const one of list) {
      if (!(one.prim && SCALED[one.prim.kind])) {
        const mesh = await op('xform', { key: one.key, steps: [{ s: { k, center: anchor } }] });
        moved(mesh, one.key, translation(...anchor).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(translation(-anchor[0], -anchor[1], -anchor[2])));
        doc = await scaledHosted(withBody(doc, one.id, { key: mesh.key, prim: grownLowPoly(one, k, anchor) }), one.id, k, anchor);
        continue;
      }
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
      moved(mesh, one.key, translation(...anchor).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(translation(-anchor[0], -anchor[1], -anchor[2])));
      doc = await scaledHosted(withBody(doc, one.id, { key: mesh.key, prim: { ...one.prim, p, m: next.toArray() } }), one.id, k, anchor);
    }
    setDoc(doc);
  }).finally(endPreview);
}

// Parts that fit others: 'gear' for gears, racks and worms, 'rod' and 'hole' for threads.
export function fitKind(prim) {
  if (GEAR_KINDS.includes(prim.kind)) return 'gear';
  if (prim.kind === 'coil' && threaded(prim.p)) return 'rod';
  return prim.kind === 'tapped' ? 'hole' : null;
}
// Whether two parts fit: gears of one module, or a threaded rod and a hole of its thread (both
// PanPhy3D's or both ISO, which has no thread width of its own).
function fits(a, b) {
  const same = (x, y) => Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x));
  const [ka, kb] = [fitKind(a), fitKind(b)];
  if (ka === 'gear' && kb === 'gear') return same(a.p.module, b.p.module);
  const [rod, hole] = ka === 'rod' && kb === 'hole' ? [a, b] : ka === 'hole' && kb === 'rod' ? [b, a] : [];
  return Boolean(rod) && Boolean(rod.p.iso) === Boolean(hole.p.iso) && same(rod.p.dia, hole.p.thread) && same(rod.p.pitch, hole.p.pitch)
    && (rod.p.iso || same(rod.p.wire, hole.p.wire));
}
// The parts that fit b, b first, and those that fit them in turn: their boxes overlap, since
// meshed teeth reach into each other's boxes and a rod runs into its hole.
export let fitsLinked = true;
export const setFitsLinked = (value) => (fitsLinked = value); // fitsLinked is set from another part of the app
export function fittingSet(b) {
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
// A size or label that would cover the Note and Delete buttons or the view cube, in the bottom corners, goes
// up above it, so both can still be tapped; one that would lie under Undo and Redo goes below them, and one
// under the view buttons to their left. The number pad opens over them all. taken: the boxes of the
// elements placed before it, which it goes up clear of too, or down with no room above ([left, top, right, bottom]); its own is added.
const CORNER_BUTTONS = (w, h) => [[10, h - 104, 54], [w - 94, h - 94, w - 10]]; // [left, top, right], down to h - 10 (app.css)
export function floatAt(el, x, y, taken = null) {
  const { w, h } = view.size;
  let left = Math.max(8, Math.min(w - el.offsetWidth - 8, x));
  let top = Math.max(8, Math.min(h - el.offsetHeight - 8, y));
  if (el.id !== 'numpad') {
    if (top < 232 && left + el.offsetWidth > w - 56) left = Math.max(8, w - 56 - el.offsetWidth); // .view-tools
    if (top < 60 && left < 110) top = 60; // .history
    for (const [x0, y0, x1] of CORNER_BUTTONS(w, h)) {
      if (left < x1 + 6 && left + el.offsetWidth > x0 - 6 && top + el.offsetHeight > y0 - 6) top = Math.max(8, y0 - 6 - el.offsetHeight);
    }
  }
  if (taken) {
    const [width, height] = [el.offsetWidth, el.offsetHeight];
    let down = false; // with no room left above, it goes down instead
    for (let k = 0; k <= 2 * taken.length; k++) {
      const hit = taken.find(([x0, y0, x1, y1]) => left < x1 + 4 && left + width > x0 - 4 && top < y1 + 4 && top + height > y0 - 4);
      if (!hit) break;
      down ||= hit[1] - 4 - height < 8;
      top = down ? hit[3] + 4 : hit[1] - 4 - height;
    }
    taken.push([left, top, left + width, top + height]);
  }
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
// Where an element is in the view, as floatAt's taken has it.
function chipBox(el) {
  const r = el.getBoundingClientRect();
  const origin = canvas.getBoundingClientRect();
  return [r.left - origin.left, r.top - origin.top, r.right - origin.left, r.bottom - origin.top];
}
// The value of the turn or the move just made (state.dragHeld) sits by the knob or the head of its arrow: straight out from
// it, or as near that as is clear of the handles, the sizes and the buttons. It keeps a place that is still
// clear as the view turns, rather than hop between two.
const VALUE_SPOTS = [16, 32, 52, 76].flatMap((reach) => [0, 30, -30, 60, -60, 90, -90].map((way) => [reach, (way * Math.PI) / 180]));
function placeDragValue() {
  const el = $('drag-value');
  const held = state.dragHeld;
  const item = held && handles.items().find((it) => it.id === held.id && !it.hidden);
  const at = item && handles.valueSpot(item);
  el.hidden = !at || at.behind || Boolean(label.text) || numpad.isOpen();
  if (el.hidden) return;
  const [w, height] = [el.offsetWidth, el.offsetHeight];
  const chips = [...$('sizes').children, ...$('dims').children, ...$('dists').children, $('btn-cut-go')].filter((one) => one.getClientRects().length);
  const taken = [...handles.boxes(), ...chips.map(chipBox)];
  const spots = VALUE_SPOTS.map(([out, way]) => {
    const [dx, dy] = [at.dx * Math.cos(way) - at.dy * Math.sin(way), at.dx * Math.sin(way) + at.dy * Math.cos(way)];
    const reach = out + (Math.abs(dx) * w + Math.abs(dy) * height) / 2;
    return [at.x + dx * reach - w / 2, at.y + dy * reach - height / 2];
  });
  const clear = ([x, y]) => x >= 8 && y >= 8 && x + w <= view.size.w - 8 && y + height <= view.size.h - 8
    && !taken.some(([x0, y0, x1, y1]) => x < x1 + 4 && x + w > x0 - 4 && y < y1 + 4 && y + height > y0 - 4);
  if (held.spot == null || !clear(spots[held.spot])) held.spot = Math.max(0, spots.findIndex(clear));
  floatAt(el, ...spots[held.spot]);
}
const besideShape = (item, el) => besideKnobs(el) || besideHandle(item, el);

// Places what floats over the model: before every frame, and as the number pad opens or closes.
export function placeValues() {
  placeBusy();
  placeRuler();
  const poly = state.poly;
  if (label.draft && !poly) setLabel(null);
  // The tick and the cross of the board for a sweep's section go while an outline is half drawn; their
  // place stays, so that what is under them does not jump.
  $('board-actions').hidden = !state.sweepBoard;
  $('board-actions').classList.toggle('is-away', Boolean(poly));
  $('btn-sweep').hidden = !sweepable();
  $('btn-close-shape').hidden = !closable();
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
  // A curved face has no arrow. Anchor its Shell pad at the point that was tapped.
  // Corners' values sit beside their push/pull arrow.
  const item = handles.items().find((it) => it.id === 'op' || it.id === 'corner-n')
    || (s.type === 'face' && !s.planar && numpad.isOpen() ? { origin: V(s.point), dir: V(s.n) } : null);
  // A Revolve or Loft button sits beside the drawing.
  const spun = !item && state.tool === 'select' && dims.length ? looseCorner() : null;
  const chips = $('dims');
  if (!item && !spun && numpad.isOpen() && !sizePad() && !heldPad()) numpad.close();
  chips.hidden = !(item || spun) || !dims.length || Boolean(label.text) || numpad.isOpen();
  if (item && !chips.hidden) besideShape(item, chips);
  if (item && numpad.isOpen()) besideShape(item, $('numpad'));
  if (spun) {
    const corner = spun;
    if (!chips.hidden) floatAt(chips, corner.x + 22, corner.y - 58);
    if (numpad.isOpen()) floatAt($('numpad'), corner.x + 22, corner.y - 58);
  }
  if (heldPad()) floatAt($('numpad'), padHeld.x + 8, padHeld.y - 20);
  // A low-poly face has its Detail beside its arrow's value, and clear of it.
  placeSizes(chips.hidden ? [] : [chipBox(chips)]);
  // Each distance sits just past the edge it is measured from, and further out where it would
  // cover the chips beside the handle.
  const far = $('dists');
  // A gap shows beside the label of the drag it is of; the other distances give way to a label.
  far.hidden = !dists.length || (Boolean(label.text) && !dists.every((d) => d.mid)) || numpad.isOpen();
  if (far.hidden) return;
  const taken = chips.hidden ? null : chips.getBoundingClientRect();
  const origin = canvas.getBoundingClientRect();
  // A gap's chip sits above the middle of the gap, clear of the drag's label, of the arrows and of other gaps.
  const placed = [];
  const shown = $('value-label');
  if (label.text && !shown.hidden) placed.push(chipBox(shown));
  // The heads of the move arrows, 12 to 64 pixels out (ARROW in handles.js), can be taken hold of beside them.
  if (dists.some((d) => d.edit)) {
    for (const { kind, origin: start, dir } of handles.items()) {
      if (kind !== 'arrow') continue;
      const head = view.toScreen(start.clone().addScaledVector(dir, 56 * view.wpp(start)));
      placed.push([head.x - 10, head.y - 10, head.x + 10, head.y + 10]);
    }
  }
  dists.forEach((d, i) => {
    const chip = far.children[i];
    const w = chip.offsetWidth;
    const height = chip.offsetHeight;
    const from = view.toScreen(V(d.from));
    const to = view.toScreen(V(d.to));
    if (d.mid) {
      floatAt(chip, (from.x + to.x) / 2 - w / 2, (from.y + to.y) / 2 - height - 10, placed);
      return;
    }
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
view.onBeforeRender(placeDragValue); // once the rest has its place

// Where the chips go for drawings that have no arrow, on the screen; null with none selected.
function looseCorner() {
  const list = loftPair() || sweepPair() ? state.sel.ids.map(sketchOf) : [axisSketch() || lineSketch()].filter(Boolean);
  const corners = list.map((k) => {
    const box = G.box2d(G.rimOf(k));
    return view.toScreen(V(G.fromPlane(k.plane, box[2], box[3])));
  }).filter((corner) => !corner.behind);
  return corners.sort((p, q) => q.x - p.x)[0] || null;
}

// The working label sits over what is being worked on, or in the middle of the view.
export function placeBusy() {
  const el = $('busy-label');
  el.hidden = !state.busy || !state.ready; // while the app opens, the loader says so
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
