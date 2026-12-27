/* PanPhy3D app: the sizes of a drawing shown beside it, and changing a drawing. One of the app's
   parts, which run in the order js/app.js lists. */
import './app-knobs.js?v=20261227c';
import * as G from './geom.js?v=20261227c';
import * as O from './objects.js?v=20261227c';
import * as U from './units.js?v=20261227c';
import { createNumpad } from './numpad.js?v=20261227c';
import {
  $, V, body, canvas, h, kernel, lineSketch, loftPair, meshOf, onBoard, openPad, payloads, sketchOf, staleChips, state,
  sweepPair, translation, view, withSketch, isPart
} from './app-state.js?v=20261227c';
import { run, setFailText } from './app-kernel.js?v=20261227c';
import { refresh, setDoc } from './app-document.js?v=20261227c';
import { scheduleSave } from './app-files.js?v=20261227c';
import { activeSketch, cornerPartNames } from './app-knobs.js?v=20261227c';
import { placeValues, renderSizes, sizes } from './app-sizes.js?v=20261227c';
import { cornerParts, endLive, setCornerPart, setLive } from './app-live.js?v=20261227c';
import { loftSketches, setEdgeSize, sweepLine, transformEach } from './app-commands.js?v=20261227c';
import { hollowCheck } from './app-hollow.js?v=20261227c';
import { cutGuide, fontReady } from './app-panels.js?v=20261227c';
import { liveValue, renderInspector } from './app-inspector.js?v=20261227c';

// ---------- Values on the canvas ----------

// The sizes of what is selected sit beside its handle. Tapping one opens the number pad, so an
// exact value can be typed without a keyboard covering the model.
export const numpad = createNumpad($('numpad'), () => {
  if (!numpad.isOpen()) padHeld.name = null;
  placeValues();
  view.invalidate(); // the value of a turn or a move gives way to it
});
// A value asked for from the menu of a right-click (app-context.js) has no chip to stand by: the
// pad stays up under its name, at the point of the canvas the menu was opened from.
export const padHeld = { name: null, x: 0, y: 0, sel: null }; // sel: what was selected then
export const heldPad = () => numpad.isOpen() && padHeld.name === numpad.name();
const heldFor = () => JSON.stringify([state.sel.type, state.sel.ids ?? state.sel.id ?? state.sel.bodyId, state.sel.face]);
export const holdPad = (name, { x, y }) => Object.assign(padHeld, { name, x, y, sel: heldFor() });
export let dims = []; // [{ name, value, min, max, apply }]

// What the one selected edge measures: a length, a radius, or null for any other curve.
export function edgeSize() {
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
      // A Part's edges are not rounded.
      ...(isPart(body(s.bodyId)) ? [] : [{ name: s.chamfer ? 'Chamfer' : 'Round', value, min: 0, max: 2000, apply: setLive }])
    ];
  }
  if (s.type === 'corners') {
    // How far they have moved across their plane and off it, as their fields show it.
    const parts = cornerParts();
    return cornerPartNames().map(([name], k) => ({ name, value: parts[k], min: -2000, max: 2000, apply: (v) => setCornerPart(k, v) }));
  }
  if (s.type === 'face') {
    // Beside the arrow, only what it drags. The face is asked about for Shell on the toolbar.
    hollowCheck(s);
    return s.planar ? [{ name: s.dome ? 'Dome' : 'Pull', value, min: -2000, max: 2000, apply: setLive }] : [];
  }
  // Two drawings that can be lofted have the button that does it beside them.
  if (loftPair()) return [{ name: 'Loft', go: true, action: loftSketches }];
  // A line, alone or with the drawing to carry along it, has the button that sweeps it.
  if (sweepPair() || lineSketch()) return [{ name: 'Sweep', go: true, action: sweepLine }];
  const sketch = s.type === 'sketch' && activeSketch();
  if (sketch) {
    // What makes a solid of the drawing comes first, then its own sizes, which are settled once
    // it is being pulled.
    // A shape drawn for a sweep's section has its own sizes alone, and so has one on the Revolve
    // board, which has its Revolve button at the top of the view.
    const list = onBoard(sketch) || sketch.axis ? [] : [{ name: 'Height', value, min: -2000, max: 2000, apply: setLive }];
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
export function sizeSpecs(f, axis) {
  const deep = axis ? 'Height' : 'Depth';
  if (f.kind === 'rect') {
    const grown = (p, by) => { const [cx, cy] = G.turnedProfile({ kind: 'line', pts: [by] }, p.angle || 0, [0, 0]).pts[0]; return axis ? { cx: p.cx + cx, cy: p.cy + cy } : {}; };
    return [{ name: 'Width', get: (p) => p.w, set: (w, p) => ({ w, ...grown(p, [(w - p.w) / 2, 0]) }) },
      { name: deep, get: (p) => p.h, set: (d, p) => ({ h: d, ...grown(p, [0, (d - p.h) / 2]) }) }];
  }
  if (f.kind !== 'circle') return [];
  return f.ry ? [{ name: 'Width', get: (p) => p.r * 2, set: (w) => ({ r: w / 2 }) }, { name: deep, get: (p) => p.ry * 2, set: (d) => ({ ry: d / 2 }) }]
    : [{ name: 'Diameter', get: (p) => p.r * 2, set: (d) => ({ r: d / 2 }) }];
}

// A drawing's profile, or that of one of the drawings combined into it.
export const partProfile = (sketch, i) => (i == null ? sketch.profile : sketch.profile.parts[i].profile);

// Where a drawing is, as typed: [{ name, min, title, get(sketch), shift(value, sketch) }], where
// shift gives how far to slide it for a wanted value. Beside the Revolve axis that is how far it
// is from the axis and, for one of several combined into one, above the bed. Elsewhere, one that
// is combined into another is placed from the middle of the first to its own middle. i: which of
// the combined drawings, or null for the drawing itself.
export function placeSpecs(sketch, i) {
  const now = (k) => partProfile(k, i);
  if (sketch.axis) {
    if (!G.outline2d(now(sketch)).length) return [];
    const foot = (p) => (p.kind === 'circle' && !p.angle ? p.cy - (p.ry || p.r) : Math.min(...G.outline2d(p).map((q) => q[1])));
    const list = [{ name: 'From axis', min: 0, title: 'Center of a circle or ellipse, nearest point of other shapes',
      get: (k) => G.fromAxis(now(k)), shift: (value, k) => [value - G.fromAxis(now(k)), 0] }];
    if (i != null) list.push({ name: 'Above bed', min: -2000, get: (k) => foot(now(k)), shift: (value, k) => [0, value - foot(now(k))] });
    return list;
  }
  if (!i) return [];
  const away = (k, c) => G.profileCenter(now(k))[c] - G.profileCenter(k.profile.parts[0].profile)[c];
  const title = 'From the middle of the first shape';
  return [{ name: 'X', min: -2000, title, get: (k) => away(k, 0), shift: (value, k) => [value - away(k, 0), 0] },
    { name: 'Y', min: -2000, title, get: (k) => away(k, 1), shift: (value, k) => [0, value - away(k, 1)] }];
}

// A profile with what is new in it; what is new and undefined is taken out.
export const patched = (f, patch) => Object.fromEntries(Object.entries({ ...f, ...patch }).filter(([, value]) => value !== undefined));

// Changes a drawing's profile, or that of one of the drawings combined into it (i): change(profile)
// gives what is new in it, or null to leave it alone.
export function editProfile(id, i, change, fail) {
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
export const slideProfile = (id, i, by) => editProfile(id, i, (p) => G.movedProfile(p, by));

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
export function partAt(sketch, pos) {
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
export function throughDepth(sketch) {
  const b = sketch.host != null && !sketch.wrap && body(sketch.host);
  if (!b) return 0;
  const { positions } = meshOf(b);
  let depth = 0;
  for (let i = 0; i < positions.length; i += 3) depth = Math.max(depth, G.vec.dot(G.vec.sub(sketch.plane.o, [positions[i], positions[i + 1], positions[i + 2]]), sketch.plane.n));
  return depth > 1e-6 ? depth : 0;
}

// How far a selected drawing on a face is from the face's edges: from its two nearest straight
// edges that are not parallel, so that both distances place it. A circle is measured from its
// center, as holes are; any other shape from its nearest point. Typing a distance moves it.
export let dists = []; // [{ name, label, mid?, edit?, value, min, max, apply, from, to }], from and to in the world; mid: a gap, its chip beside its middle; edit: one that can be typed
function distList() {
  const s = state.sel;
  if (state.ready && s.type === 'bodies') return gapList(s.ids);
  if (!state.ready || state.tool !== 'select' || s.type !== 'sketch' || liveValue() !== 0) return [];
  const sketch = activeSketch();
  const host = sketch && sketch.host != null && !sketch.wrap && body(sketch.host);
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
    name: 'From edge', label: 'Distance from the edge', value: o.value, min: 0, max: 2000,
    from: G.fromPlane(plane, c[0] - o.out[0] * o.reach, c[1] - o.out[1] * o.reach),
    to: G.fromPlane(plane, ...o.foot),
    apply: (wanted) => moveSketch(sketch.id, [o.out[0] * (wanted - o.value), o.out[1] * (wanted - o.value)])
  }));
}

// How far the selected objects are from the nearest objects beside them, left or right and in
// front or behind, surface to surface (G.meshGaps): while they are dragged, where the drag has
// them (a turn has none); and once let go, where they are, until anything else is done
// (gapsHeld), when a gap can be typed to move them that way.
function gapList(ids) {
  const m = state.previewM && state.previewM.elements;
  const moving = m && ids.length && ids.every((id) => state.previewIds.includes(id));
  const sliding = moving && [0, 1, 2, 4, 5, 6, 8, 9, 10].every((n) => Math.abs(m[n] - (n % 5 === 0 ? 1 : 0)) <= 1e-9);
  const held = !m && gapsHeld(ids);
  if (!sliding && !held) return [];
  return (sliding ? slidingGaps(ids, [m[12], m[13], m[14]]) : heldGaps(ids)).map((g) => ({
    name: 'Gap', label: `Gap along ${'XY'[g.axis]}`, mid: true, value: g.value, rough: sliding || !g.exact, from: g.from, to: g.to,
    ...(held ? { edit: true, min: 0, max: 2000, apply: (wanted) => typeGap(ids, g, wanted) } : {})
  }));
}
// The objects selected and those round about, as G.meshGaps takes them.
function besides(ids) {
  const gone = new Set(ids);
  return { list: ids.map(body).filter((b) => b && meshOf(b)), others: O.shownBodies(state.doc).filter((b) => !gone.has(b.id) && meshOf(b)) };
}

// While objects are dragged, the gaps follow as they move. Where working them out takes longer than a
// frame (threads beside threads), that would hold the objects back from the pointer: they are
// then out of sight while it moves, and worked out once it rests (GAPS_REST), from the start where an
// object has as many triangles as a thread. What is got ready of the objects is got ready one at a time.
const GAPS_LONG = 12; // milliseconds
const GAPS_REST = 90; // milliseconds
const GAPS_MANY = 10000; // triangles: a spring has 20,000, a gear under 2,000
let slide = null; // { ids, doc, at, gaps, to: where the drag has them, since: since when, slow, timer }
function slidingGaps(ids, at) {
  const first = !slide || slide.doc !== state.doc || slide.ids.join() !== ids.join();
  if (first) {
    clearTimeout(slide?.timer);
    const many = O.shownBodies(state.doc).some((b) => meshOf(b) && meshOf(b).indices.length > 3 * GAPS_MANY);
    slide = { ids: ids.slice(), doc: state.doc, at: null, gaps: [], to: null, since: 0, slow: many, timer: 0 };
  }
  const now = performance.now();
  const there = (p) => p && p.every((value, k) => value === at[k]);
  if (!there(slide.to)) Object.assign(slide, { to: at, since: now });
  // Not in a drag's first frame, which has its edges to find too: just after it.
  const due = slide.slow ? slide.since + GAPS_REST : first ? now + 1 : now;
  if (!there(slide.at) && now >= due) {
    const { list, others } = besides(ids);
    const gaps = G.meshGaps(list.map(meshOf), others.map(meshOf), at, { trees: 1 });
    slide.slow = performance.now() - now > GAPS_LONG;
    if (gaps) Object.assign(slide, { at, gaps });
  }
  if (!there(slide.at) && !slide.timer) {
    const own = slide;
    own.timer = setTimeout(() => {
      own.timer = 0;
      if (own === slide && state.previewM) renderDists();
    }, Math.max(0, due - now) + 8);
  }
  return slide.slow && !there(slide.at) ? [] : slide.gaps;
}

// Once they are let go, the gaps are worked out once, first from the display meshes, whose round
// faces lie a hair inside the true ones, then exactly (exactGap).
function heldGaps(ids) {
  const held = state.gapsHeld;
  const { doc } = state;
  if (held.found?.doc !== doc) {
    const { list, others } = besides(ids);
    const gaps = G.meshGaps(list.map(meshOf), others.map(meshOf), [0, 0, 0], { ways: held.ways, trees: 1 });
    if (!gaps) { // more to get ready first, one at a time
      setTimeout(() => { if (state.gapsHeld === held && !state.previewM) renderDists(); });
      return [];
    }
    const found = { doc, gaps };
    held.found = found;
    for (const gap of found.gaps) exactGap(gap, list, others, QUICK).then((value) => {
      if (value == null) return;
      gap.exact = true;
      gap.value = value;
      gap.to = gap.from.slice();
      gap.to[gap.axis] += gap.way * value;
      if (state.gapsHeld === held && held.found === found && state.doc === doc) renderDists();
    });
  }
  return held.found.gaps;
}
// A gap between the true surfaces (the kernel's slideGap), or as the meshes have it where all is flat;
// null where the kernel does not find it, or would have more than most pairs of faces to look at.
// ROUND: how far two round faces' meshes may lie inside them. QUICK: pairs enough for two gears, but
// not for two threads, which take it a second.
const ROUND = 0.25;
const QUICK = 9;
async function exactGap(gap, list, others, most = Infinity) {
  const [a, b] = [list[gap.mine], others[gap.theirs]];
  if (![a, b].some((one) => meshOf(one).facePlanar.includes(0))) return gap.value;
  const [mine, theirs] = G.gapFaces(gap, list.map(meshOf), others.map(meshOf), ROUND);
  if (mine.length * theirs.length > most) return null;
  return kernel.call('slideGap', { key: a.key, other: b.key, mine, theirs, axis: gap.axis, way: gap.way, most: gap.value + ROUND }).catch(() => null);
}

// A gap typed: the objects move along it until it is so. How far is worked out when the move runs,
// as they may have moved since the gap was shown, and from its own side, though the gap on the
// other is now the smaller.
function typeGap(ids, { axis, way }, wanted) {
  const ways = [];
  ways[axis] = way;
  let matrix = null;
  const move = async () => {
    const { list, others } = besides(ids);
    const gap = G.meshGaps(list.map(meshOf), others.map(meshOf), [0, 0, 0], { ways }).find((g) => g.axis === axis);
    if (!gap) return null;
    const d = [0, 0, 0];
    d[axis] = -gap.way * (wanted - (await exactGap(gap, list, others) ?? gap.value));
    return translation(...d);
  };
  return holdGaps(ids, transformEach(ids, () => (matrix ||= move())), ways);
}

// The gaps stay after a drag (state.gapsHeld: { ids, docs, ways, found }) while the same objects are
// selected with the Select tool and the model is as the drag, or a gap typed since, left it (docs).
// A tap on the model, Esc or another tool lets them go, and the sizes come back. ways: the side each
// axis's gap was typed on, which it stays on.
export function holdGaps(ids, moving, ways = []) {
  const held = { ids: ids.slice(), docs: [state.doc], ways, found: null };
  state.gapsHeld = held;
  return Promise.resolve(moving).then(() => {
    if (state.gapsHeld !== held) return;
    held.docs.push(state.doc);
    renderDists();
  });
}
// Lets them go, and says whether there were any to see.
export function dropGaps() {
  if (!state.gapsHeld) return false;
  const seen = dists.some((d) => d.edit);
  state.gapsHeld = null;
  renderDims();
  return seen;
}
function gapsHeld(ids) {
  const held = state.gapsHeld;
  return Boolean(held && state.tool === 'select' && !state.live && !state.cut && held.docs.includes(state.doc)
    && held.ids.length === ids.length && held.ids.every((id) => ids.includes(id)));
}

// ---------- The angle of a turn, and the distance of a move ----------

// The value stays by its arrow after a turn or a move, or a tap on the arrow, to be typed
// (state.dragHeld), while the same things are selected and nothing else has changed: { id: the arrow,
// value: the angle, or the distance (length: true), base: the angle there was before it, which shows
// with it, done(value): makes the turn or the move from where it began, plane(): the plane it turned,
// for a turn of a plane, which is no step of the document, before: the document it changed,
// doc: the one it made, sel, landed }.
const draggedNow = () => `${heldFor()} ${state.sel.part}`; // what is selected, down to a shape within a combined drawing
export function holdDrag(drag, moving) {
  const held = { base: 0, ...drag, sel: draggedNow() };
  state.dragHeld = held;
  return landDrag(held, moving);
}
async function landDrag(held, moving) {
  held.landed = false;
  await moving;
  // Undone, or followed by another change, before it landed: there is nothing to type any more.
  const { history, at } = state;
  held.made = !held.plane && state.doc !== held.before;
  if (state.dragHeld !== held) return;
  if (held.made && (history[at - 1] !== held.before || !held.value)) return void dropDrag();
  if (!held.made && !held.plane && held.value) return void dropDrag();
  Object.assign(held, { doc: state.doc, at: held.plane?.(), landed: true });
  renderDrag();
}
const dragShown = (held) => (held.base ? G.tidyAngle(held.base + held.value) : held.value);
export function renderDrag() {
  const held = state.dragHeld;
  if (!held) return;
  if (held.sel !== draggedNow() || (held.landed && (state.doc !== held.doc || held.plane?.() !== held.at))) return void dropDrag();
  const chip = $('drag-value');
  const value = dragShown(held);
  const text = held.length ? U.len(value) : `${G.fmt(value)}°`;
  chip.querySelector('.dim-value').textContent = text;
  chip.querySelector('.dim-unit').textContent = held.length ? U.unitName() : '';
  chip.setAttribute('aria-label', held.length ? `Distance, ${text} ${U.unitName()}` : `Angle, ${text}`);
  view.invalidate();
}
// Lets it go, and says whether there was one.
export function dropDrag() {
  if (!state.dragHeld) return false;
  const typing = state.dragHeld.typing && heldPad();
  state.dragHeld = null;
  if (typing) numpad.close();
  view.invalidate();
  return true;
}
export function typeDragValue() {
  const held = state.dragHeld;
  if (!held) return;
  const r = $('drag-value').getBoundingClientRect();
  const origin = canvas.getBoundingClientRect();
  const name = held.length ? 'Distance' : 'Angle';
  holdPad(name, { x: r.right - origin.left, y: r.top - origin.top });
  held.typing = true;
  const value = dragShown(held);
  const most = Math.max(held.length ? 2000 : 360, Math.ceil(Math.abs(value)));
  const pad = { name, value, min: -most, max: most, apply: unlessSame({ value, apply: (typed) => dragTo(held, typed - held.base) }) };
  if (held.length) openPad(pad);
  else numpad.open({ ...pad, unit: '°' });
}
// The turn or the move made again by another value, from where it began, so that both are one step to undo.
async function dragTo(held, value) {
  if (state.dragHeld !== held) return;
  if (held.plane) {
    held.value = value;
    held.landed = false;
    return void landDrag(held, held.done(value));
  }
  let back = null; // the document as the drag had left it
  let ready = false;
  await run(async () => {
    if (state.dragHeld !== held || !held.landed || state.doc !== held.doc) return;
    ready = true;
    held.value = value;
    held.landed = false;
    if (!held.made) return;
    back = state.doc;
    state.at--;
    state.doc = state.history[state.at];
    if (value) return;
    scheduleSave();
    refresh();
  });
  if (!ready) return;
  const moving = Promise.resolve(value ? held.done(value) : null).then(() => {
    // It could not be made: what the drag made comes back.
    if (!value || !back || state.doc !== held.before || state.history[state.at + 1] !== back) return;
    state.at++;
    state.doc = back;
    refresh();
  });
  await landDrag(held, moving);
}

// A drawing slid across its own plane by (du, dv).
export function shiftedSketch(sketch, [du, dv]) {
  const moved = ([u, v]) => [u + du, v + dv];
  const shown = sketch.shown && sketch.shown.map((part) => ({ outer: part.outer.map(moved), holes: part.holes.map((hole) => hole.map(moved)) }));
  return { ...sketch, profile: G.movedProfile(sketch.profile, [du, dv]), ...(shown ? { shown } : {}) };
}

// What a drawing with a wall, one of text, one combined from others or one beside the Revolve
// axis looks like is worked out by the kernel and kept with it as `shown`.
export async function withShown(sketch) {
  const { shown, ...plain } = sketch;
  const texts = G.textsIn(plain.profile);
  if (!plain.wall && !plain.axis && !texts.length && plain.profile.kind !== 'combo') return plain;
  for (const text of texts) if (!(await fontReady(text.font))) throw new Error('NO_FONT');
  const { parts } = await kernel.call('outline', { profile: plain.profile, wall: plain.wall, axis: Boolean(plain.axis) });
  return { ...plain, shown: parts };
}

// Changes the drawing: patch holds what is new, or works it out from the drawing as it is (and
// may return null to leave it alone).
export function changeSketch(id, patch, fail = 'The drawing cannot be made that way.') {
  return run(async () => {
    endLive();
    const sketch = sketchOf(id);
    const change = sketch && (typeof patch === 'function' ? patch(sketch) : patch);
    if (!change) return renderInspector();
    setFailText(fail);
    const merged = { ...sketch, ...change };
    for (const name of Object.keys(merged)) if (merged[name] === undefined) delete merged[name];
    const next = await withShown(merged);
    return setDoc(withSketch(state.doc, id, next));
  });
}

export function moveSketch(id, offset) {
  return run(async () => {
    endLive();
    const sketch = sketchOf(id);
    if (!sketch) return;
    // Beside the Revolve axis, how much of the drawing lies across the axis changes as it moves.
    const moved = sketch.axis ? await withShown(shiftedSketch(sketch, offset)) : shiftedSketch(sketch, offset);
    setDoc(withSketch(state.doc, id, moved));
  });
}

// A value typed that a chip's has already is no change, and no undo step.
const unlessSame = ({ value, apply }) => (typed) => (Math.abs(typed - value) > 1e-9 ? apply(typed) : undefined);

export function renderDists() {
  dists = distList();
  const root = $('dists');
  const kind = (d) => (d.edit ? 'gap-edit' : d.mid ? 'gap' : 'edge');
  if (root.children.length !== dists.length || staleChips(root) || [...root.children].some((chip, i) => chip.dataset.kind !== kind(dists[i]))) {
    root.replaceChildren(...dists.map((d, i) => {
      // A gap shows as objects are dragged, and is typed once they are let go.
      if (kind(d) === 'gap') return h('span', { class: 'dim', 'data-kind': 'gap' }, h('span', { class: 'dim-value' }), ' ', h('span', { class: 'dim-unit' }, U.unitName()));
      const chip = h('button', { type: 'button', class: 'dim', 'data-kind': kind(d) }, h('span', { class: 'dim-value' }), ' ', h('span', { class: 'dim-unit' }, U.unitName()));
      chip.addEventListener('click', () => {
        const now = dists[i];
        if (!now) return;
        // An object has no arrow for the pad to stand by: it stays up where the gap's chip was.
        if (now.edit) {
          const r = chip.getBoundingClientRect();
          const origin = canvas.getBoundingClientRect();
          holdPad(now.name, { x: r.right - origin.left, y: r.top - origin.top });
        }
        openPad({ name: now.name, value: now.value, min: now.min, max: now.max, apply: unlessSame(now) });
      });
      return chip;
    }));
  }
  [...root.children].forEach((chip, i) => {
    const d = dists[i];
    // Measured on the display meshes, a gap is not right to a hundredth.
    const value = U.len(d.value, d.rough ? 1 : 2);
    chip.querySelector('.dim-value').textContent = value;
    chip.setAttribute('aria-label', `${d.label}, ${value} ${U.unitName()}`);
  });
  view.setGuides([...dists.flatMap((d) => [...d.from, ...d.to]), ...cutGuide]);
  view.setFocus(focusGuide());
}

export function renderDims() {
  renderDrag();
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
        else if (now) openPad({ name: now.name, value: now.value, min: now.min, max: now.max, apply: unlessSame(now) });
      });
      return chip;
    }));
  }
  [...root.children].forEach((chip, i) => { if (!dims[i].action) chip.querySelector('.dim-value').textContent = U.len(dims[i].value); });
  renderDists();
  // The pad stays open for one of the values shown, or for a toolbar action on the selected face.
  const facePad = ['Offset', 'Shell'].includes(numpad.name()) && state.sel.type === 'face';
  renderSizes();
  // It goes when what it was asked for is no longer selected.
  if (!numpad.isOpen() || padHeld.sel !== heldFor()) padHeld.name = null;
  if (numpad.isOpen() && !facePad && !heldPad() && ![...dims, ...dists, ...sizes].some((dim) => dim.name === numpad.name())) numpad.close();
  view.invalidate();
}
