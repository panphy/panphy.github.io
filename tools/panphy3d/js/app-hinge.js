/* PanPhy3D app: hinges. A hinge is two objects, its leaves, grouped so that a tap selects both; the
   sizes of one are always the other's (js/hinge.js). With two objects selected it goes on their
   walls, and Join, at the top of the canvas, makes each leaf one with its object. One of the app's
   parts, which run in the order js/app.js lists. */
import './app-hollow.js?v=20261223b';
import * as THREE from 'three';
import * as O from './objects.js?v=20261223b';
import * as U from './units.js?v=20261223b';
import { PRIM_DEFAULTS } from './kernel-sizes.js?v=20261223b';
import { facingWalls, hingeIssue, hingeOf, hingeThere, isPair, wallBeside, wallSizes } from './hinge.js?v=20261223b';
import {
  body, isPart, kernel, lastGroup, meshOf, newId, nextColor, nextName, roomFor, selectedIds, state, stepsFromMatrix, toast, translation, withBody
} from './app-state.js?v=20261223b';
import { op, placed, run, setBusyAt, setFailText } from './app-kernel.js?v=20261223b';
import { setDoc } from './app-document.js?v=20261223b';
import { endLive } from './app-live.js?v=20261223b';
import { landingSpot, movedPlane, movedPrim, primHalf } from './app-commands.js?v=20261223b';
import { combined } from './app-hollow.js?v=20261223b';
import { setTool } from './app-tools.js?v=20261223b';
import { card, renderInspector } from './app-inspector.js?v=20261223b';
import { numField, syncs } from './app-panels.js?v=20261223b';

const NEAR = 1e-3; // mm

// Both leaves of the hinge that is selected, leaf 0 first, or the only one there is; or []. The
// other leaf is found though it is not selected, so that no size is ever changed on one alone.
export function hingeLeaves(ids = selectedIds()) {
  const b = ids.length && ids.length <= 2 ? body(ids[0]) : null;
  if (b?.prim?.kind !== 'hinge') return [];
  const others = state.doc.bodies.filter((one) => one !== b && O.isFree(one) && isPair(b.prim, one.prim));
  const other = others.find((one) => one.group === b.group) || others[0];
  if (ids.length === 2 && other?.id !== ids[1]) return [];
  return other ? [b, other].sort((p, q) => p.prim.p.side - q.prim.p.side) : [b];
}

const leafOp = (p, side, m) => op('prim', { kind: 'hinge', p: { ...p, side }, steps: stepsFromMatrix(m) });

// The two leaves with these sizes, at m, as one group.
async function hingeMade(p, m, colors) {
  const bodies = [];
  for (const side of [0, 1]) {
    const mesh = await leafOp(p, side, m);
    bodies.push({ id: newId(), name: nextName('Hinge leaf'), color: colors[side], key: mesh.key, prim: { kind: 'hinge', p: { ...p, side }, m: m.toArray() } });
  }
  return bodies;
}

// An object moved, with the drawings on its faces.
async function shifted(doc, b, matrix) {
  const { key } = await placed(b.key, matrix);
  const next = withBody(doc, b.id, { key, prim: movedPrim(b, matrix) });
  return { ...next, sketches: next.sketches.map((k) => (k.host === b.id ? { ...k, plane: movedPlane(k.plane, matrix) } : k)) };
}

// A wall as the kernel has it, since a display mesh is single precision: the way it faces, how far
// along that it lies, and how high its rim is.
async function exactWall(b, wall) {
  const { n, lines } = await kernel.call('faceFrame', { key: b.key, face: wall.face, n: wall.n });
  const rim = Math.max(...lines.flat().map((p) => p[2]));
  const way = new THREE.Vector3(n[0], n[1], 0).normalize();
  return { n: way, at: way.dot(new THREE.Vector3(...lines[0][0])), rim };
}

// The Hinge tile: with two objects selected, a hinge on their facing walls; or else one with flat
// leaves, on the bed.
export function addHinge() {
  const pair = selectedIds().map(body).filter(Boolean);
  if (pair.length === 2 && !pair.some(isPart)) return addWallHinge(...pair.map((b) => b.id));
  if (!roomFor(2)) return undefined;
  return run(async () => {
    endLive();
    setTool('select', false);
    const p = { ...PRIM_DEFAULTS.hinge };
    const [x, y] = landingSpot(...primHalf('hinge', p));
    setBusyAt([x, y, 5]);
    const made = await hingeMade(p, translation(x, y, 0), [nextColor(), nextColor()]);
    state.sel = { type: 'bodies', ids: made.map((b) => b.id) };
    setDoc(O.grouped({ ...state.doc, bodies: [...state.doc.bodies, ...made] }, state.sel.ids, lastGroup()));
    return undefined;
  });
}

// The first object stays, and the second comes as near it, or goes as far from it, as the hinge needs.
function addWallHinge(boxId, lidId) {
  if (!roomFor(2)) return undefined;
  return run(async () => {
    endLive();
    const [box, lid] = [body(boxId), body(lidId)];
    if (!box || !lid) return undefined;
    const found = facingWalls(meshOf(box), meshOf(lid));
    if (!found) return toast('To hinge a box and its lid, stand them side by side, open side up, with straight walls facing each other and their rims level.');
    if (state.doc.bodies.some((b) => { const on = b.prim?.p.wall && b.prim.p.side === 0 && hingeWalls(hingeLeaves([b.id])); return on && [on.box.id, on.lid.id].every((id) => id === boxId || id === lidId); })) {
      return toast('Join the hinge these two already have first.');
    }
    const p = wallSizes(PRIM_DEFAULTS.hinge, found);
    if (!p) return toast(hingeThere(found) ? 'There is no room left on these walls for another hinge.' : found.proud > NEAR ? 'Something stands above the rims, so the lid could not close.' : 'These walls are too short or too low for a hinge.');
    setTool('select', false);
    setFailText('A hinge could not be made there.');
    const { a, b, span } = found;
    const { reach, up } = hingeOf(p);
    const [near, far] = [await exactWall(box, a), await exactWall(lid, b)];
    const { n } = near;
    const x = new THREE.Vector3(n.y, -n.x, 0);
    const middle = Math.round((span[0] + span[1]) * 5e4) / 1e5; // along the rim, where nothing has to meet
    const at = x.clone().multiplyScalar(middle).addScaledVector(n, near.at + reach).setZ(near.rim - up);
    const m = new THREE.Matrix4().makeBasis(x, n, new THREE.Vector3(0, 0, 1)).setPosition(at);
    setBusyAt(at.toArray());
    const by = n.clone().multiplyScalar(2 * reach + near.at + far.at).setZ(near.rim - far.rim); // far faces the other way
    let doc = state.doc;
    if (by.length() > 1e-9) doc = await shifted(doc, lid, translation(...by.toArray()));
    const made = await hingeMade(p, m, [box.color, lid.color]);
    state.multi = false;
    state.sel = { type: 'bodies', ids: made.map((b) => b.id) };
    setDoc(O.grouped({ ...doc, bodies: [...doc.bodies, ...made] }, state.sel.ids, lastGroup()));
    return undefined;
  });
}

// The two objects whose walls a wall hinge is on, { box, lid, room, walls }: box beside leaf 0.
// Null while either leaf is away from a wall that fits it.
let wallsAt = { doc: null }; // the last asked for, since the toolbar asks at every change
export function hingeWalls(leaves = hingeLeaves()) {
  if (leaves.length !== 2 || !leaves[0].prim.p.wall) return null;
  if (wallsAt.doc === state.doc && wallsAt.leaf === leaves[0]) return wallsAt.on;
  const { p, m } = leaves[0].prim;
  const { reach, up } = hingeOf(p);
  const frame = new THREE.Matrix4().fromArray(m);
  const [, y, z] = [0, 1, 2].map((i) => new THREE.Vector3().setFromMatrixColumn(frame, i));
  const middle = new THREE.Vector3(0, 0, up).applyMatrix4(frame).toArray();
  const on = [null, null];
  if (z.z > 1 - 1e-9) {
    for (const side of [0, 1]) {
      const way = y.clone().multiplyScalar(side ? 1 : -1).toArray();
      for (const b of state.doc.bodies) {
        if (on[side] || b.prim?.kind === 'hinge' || !O.isFree(b)) continue;
        const beside = wallBeside(meshOf(b), { middle, way, reach, length: p.length });
        if (beside) on[side] = { b, ...beside };
      }
    }
  }
  const both = on[0] && on[1] && on[0].b !== on[1].b
    ? { box: on[0].b, lid: on[1].b, room: Math.min(on[0].room, on[1].room), high: Math.min(...on.map(({ wall }) => wall.top - wall.low)),
      proud: Math.max(...on.map(({ b, wall }) => meshOf(b).bbox[5] - wall.top)) } : null;
  wallsAt = { doc: state.doc, leaf: leaves[0], on: both };
  return both;
}
export const hingeJoinable = () => state.tool === 'select' && !state.multi && !state.live && Boolean(hingeWalls());

// A size of the selected hinge, on both its leaves. One on two walls keeps its axis level with the
// rims, and the lid moves to stay as far off as the knuckles need.
export function setHinge(name, value) {
  const ids = selectedIds();
  return run(async () => {
    endLive();
    const leaves = hingeLeaves(ids);
    if (!leaves.length) return undefined;
    const was = leaves[0].prim.p;
    const p = { ...was, [name]: value };
    const refuse = (text) => { toast(text); return renderInspector(); };
    const on = hingeWalls(leaves);
    const [old, next] = [hingeOf(was), hingeOf(p)];
    const by = next.reach - old.reach;
    const room = on && on.room - (on.proud > NEAR ? 2 * p.clear : 0); // clear of a hinge already there
    const issue = hingeIssue(p)
      || (on && p.length > was.length && p.length > room + 2 * NEAR ? `A hinge here can be ${U.length(Math.floor(room * 100 + 0.2) / 100)} long at most.` : '')
      || (on && next.deep > on.high + NEAR ? 'The knuckles are too wide for walls this low.' : '')
      || (on && Math.abs(by) > 1e-9 && on.proud > NEAR ? 'These objects are already hinged, so another hinge needs the same knuckle diameter and clearance.' : '');
    if (issue) return refuse(issue);
    setFailText('A hinge cannot be made with those sizes.');
    const m = new THREE.Matrix4().fromArray(leaves[0].prim.m);
    const across = new THREE.Vector3().setFromMatrixColumn(m, 1);
    if (p.wall) m.multiply(translation(0, on ? by : 0, old.up - next.up));
    let { doc } = state;
    if (on && Math.abs(by) > 1e-9) doc = await shifted(doc, on.lid, translation(...across.multiplyScalar(2 * by).toArray()));
    for (const leaf of leaves) {
      const mesh = await leafOp(p, leaf.prim.p.side, m);
      doc = withBody(doc, leaf.id, { key: mesh.key, prim: { kind: 'hinge', p: { ...p, side: leaf.prim.p.side }, m: m.toArray() } });
    }
    setDoc(doc);
    return undefined;
  });
}

// Each leaf becomes one with the object whose wall it is on, in one undo step.
export function joinHinge() {
  return run(async () => {
    endLive();
    const leaves = hingeLeaves();
    const on = hingeWalls(leaves);
    if (!on) return undefined;
    setFailText('The hinge could not be joined to these objects.');
    let { doc } = state;
    try {
      for (const [b, leaf] of [[on.box, leaves[0]], [on.lid, leaves[1]]]) {
        const mesh = await combined('fuse', [b.key, leaf.key]);
        doc = withBody(doc, b.id, { ...O.joinedNotes([b, leaf]), key: mesh.key, prim: null });
        doc = { ...doc, bodies: doc.bodies.filter((one) => one.id !== leaf.id), sketches: doc.sketches.map((k) => (k.host === leaf.id ? { ...k, host: b.id } : k)) };
      }
    } catch (error) {
      if (error.message === 'STOPPED') return toast('Stopped. Nothing changed.');
      if (error.message === 'TOO_SLOW') return toast('Joining the hinge took too long, so it was stopped. Nothing changed.');
      throw error;
    }
    state.sel = { type: 'bodies', ids: [on.box.id, on.lid.id] };
    setDoc(doc);
    return undefined;
  });
}

// ---------- The Hinge card ----------

// The first two joints of the hinge cut through along its axis, to scale, with the size being typed marked.
function hingeFigure(get, lit) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'coil-fig');
  svg.setAttribute('aria-hidden', 'true');
  const [W, H, L, R, T, B] = [252, 116, 34, 10, 26, 10];
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const redraw = () => {
    const p = get();
    const { r, c, cone, socket, tip, knuckles, long } = hingeOf(p);
    const shown = knuckles.slice(0, 3);
    const x0 = shown[0].x0;
    const wide = shown.at(-1).x1 - x0 + (shown.at(-1).cone ? cone : 0);
    const s = Math.min((W - L - R) / wide, (H - T - B) / (2 * r));
    const left = L + (W - L - R - wide * s) / 2;
    const middle = T + (H - T - B) / 2;
    const at = (x, y) => `${(left + (x - x0) * s).toFixed(2)},${(middle - y * s).toFixed(2)}`;
    const parts = shown.map((k) => {
      const inner = (base, x) => [[x, base], [x + base - tip, tip], [x + base - tip, -tip], [x, -base]];
      const points = [[k.x0, r], [k.x1, r], ...(k.cone ? inner(cone, k.x1) : []), [k.x1, -r], [k.x0, -r], ...(k.socket ? inner(socket, k.x0).reverse() : [])];
      return `<polygon class="${k.side ? 'core' : 'wire'}" points="${points.map(([x, y]) => at(x, y)).join(' ')}"/>`;
    });
    const mark = (name, inside) => `<g${lit() === name ? ' class="on"' : ''}>${inside}</g>`;
    const [top, bottom] = [middle - r * s, middle + r * s];
    const xd = left - 12;
    const dia = mark('dia', `<path class="dim" d="M${xd} ${bottom}V${top}M${xd - 3} ${bottom}h6M${xd - 3} ${top}h6"/>`
      + `<text class="dim-text" text-anchor="middle" transform="translate(${xd - 5} ${middle}) rotate(-90)">${U.len(p.dia)}</text>`);
    const [g0, g1] = [left + long * s, left + (long + c) * s];
    const clear = mark('clear', `<path class="ext" d="M${g0} ${top - 2}V${top - 11}M${g1} ${top - 2}V${top - 11}"/><path class="dim" d="M${g0 - 12} ${top - 8}H${g0}M${g1} ${top - 8}H${g1 + 12}M${g0 - 4} ${top - 11}l4 3l-4 3M${g1 + 4} ${top - 11}l-4 3l4 3"/>`
      + `<text class="dim-text" x="${g1 + 16}" y="${top - 4.5}">${U.len(c)}</text>`);
    svg.innerHTML = `${parts.join('')}<path class="axis" d="M${left - 4} ${middle}H${left + wide * s + 4}"/>${dia}${clear}`;
  };
  redraw();
  return { svg, redraw };
}

// One card for the hinge, whether both its leaves are selected or one: [] for anything else.
export function hingeCards(ids) {
  if (!hingeLeaves(ids).length) return [];
  let last = hingeLeaves(ids)[0].prim.p;
  const get = () => (last = hingeLeaves(ids)[0]?.prim.p || last);
  let lit = '';
  const figure = hingeFigure(get, () => lit);
  syncs.push(figure.redraw);
  const field = (label, name, more = {}) => {
    const row = numField({ label, min: 0.1, max: 2000, ...more, get: () => get()[name], set: (value) => setHinge(name, value) });
    const input = row.querySelector('input');
    input.addEventListener('focus', () => { lit = name; figure.redraw(); });
    input.addEventListener('blur', () => { if (lit === name) lit = ''; figure.redraw(); });
    return row;
  };
  return [card('Hinge', figure.svg,
    field('Length', 'length'),
    ...(last.wall ? [] : [field('Leaf width', 'leaf'), field('Leaf thickness', 'thick')]),
    field('Knuckle diameter', 'dia'),
    field('Knuckles', 'knuckles', { unit: '', whole: true, digits: 0, min: 2, max: 99 }),
    field('Clearance', 'clear', { min: 0.05, max: 1, title: '0.3 mm suits most printers' }))];
}
