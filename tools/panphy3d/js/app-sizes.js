/* PanPhy3D app: the sizes of a selected solid beside its box, its scaling handle, and where the
   chips and labels sit. One of the app's parts, which run in the order js/app.js lists. */
import './app-values.js?v=20261211h';
import * as THREE from 'three';
import * as G from './geom.js?v=20261211h';
import * as O from './objects.js?v=20261211h';
import * as U from './units.js?v=20261211h';
import {
  $, AXES, COUNTS, GEAR_KINDS, HANDLE_COLOR, PRIM_FIELDS, SCALED, SIZE_CHIPS, SIZE_SLOT, V, axisSketch, body,
  boxMiddle, boxOf, canvas, h, handles, loftPair, meshOf, openPad, sketchOf, snapSize, staleChips, state,
  stepsFromMatrix, threaded, toast, translation, view, withBody
} from './app-state.js?v=20261211h';
import { busyAt, failText, op, run, setFailText } from './app-kernel.js?v=20261211h';
import { setDoc } from './app-document.js?v=20261211h';
import { label, setLabel, updateHandles } from './app-knobs.js?v=20261211h';
import { dims, dists, numpad } from './app-values.js?v=20261211h';
import { endLive } from './app-live.js?v=20261211h';
import {
  endPreview, ownSizes, scaleBody, scaledHosted, setPrim, showPreview, stretchBody
} from './app-commands.js?v=20261211h';
import { cursor, idleGesture } from './app-gestures.js?v=20261211h';
import { placeRuler } from './app-ruler.js?v=20261211h';
import { cutGuide, fontKnown, fontReady } from './app-panels.js?v=20261211h';
import { sizesLinked } from './app-inspector.js?v=20261211h';

// ---------- Sizes and corner knobs on a selected solid ----------

// A single selected solid shows its sizes beside it, each tied by a short line to the edge of its
// box that it measures; tapping one opens the number pad. Each changes the object as its field in
// the Inspector does.
export let sizes = []; // [{ name, short, slot, value, min, max, apply }]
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

export function renderSizes() {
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
export function cornerKnobs(center) {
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
export function cornerGesture(handle) {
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
export function scaleFromCorner(ids, k, anchor) {
  const list = ids.map(body).filter(Boolean);
  const b = list[0];
  if (!b) return endPreview();
  if (!(b.prim && SCALED[b.prim.kind])) return scaleBody(b.id, k, anchor).finally(endPreview);
  return run(async () => {
    endLive();
    setFailText('A solid cannot be made with those sizes.');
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
export function fitKind(prim) {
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
export function floatAt(el, x, y) {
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
export function placeValues() {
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
export function placeBusy() {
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
