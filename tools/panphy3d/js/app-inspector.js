/* PanPhy3D app: Offset and Dome, the Settings panel, and the Inspector's cards. One of the app's
   parts, which run in the order js/app.js lists. */
import './app-panels.js?v=20261221b';
import { AXIS_COLORS } from './handles.js?v=20261221b';
import * as G from './geom.js?v=20261221b';
import { chosenOf } from './sweep-path.js?v=20261221b';
import * as O from './objects.js?v=20261221b';
import * as U from './units.js?v=20261221b';
import { BEDS, printerOf, problemText } from './beds.js?v=20261221b';
import { TWISTS, TWIST_MOST } from './kernel-core.js?v=20261221b';
import { icon, picArt } from './icons.js?v=20261221b';
import {
  $, COUNTS, DRAW_NAMES, ISO_CLEAR, ISO_THREADS, MESSAGES, NONE, PALETTE, PRIM_FIELDS, SCREWS, SPRING_WIRES, V, WALLED, WHOLE,
  boardDrawings, body, boxOf, centerOf, coilDepth, h, handles, kernel, kindName, meshOf, modelBox, newId, onBoard, openPad, payloads,
  isoNamed, isoNearest, selectedIds, shapeOf, sketchOf, state, sweepPair, threaded, toast, translation, view, lastGroup, isPart, PART_NOT
} from './app-state.js?v=20261221b';
import { run, setFailText } from './app-kernel.js?v=20261221b';
import { bodyForFeature, select, setDoc, showSelection } from './app-document.js?v=20261221b';
import { activeSketch, cornerPartNames, setLabel, updateHandles } from './app-knobs.js?v=20261221b';
import {
  changeSketch, edgeSize, editProfile, placeSpecs, renderDims, sizeSpecs, slideProfile
} from './app-values.js?v=20261221b';
import { fitKind, fitsLinked, fittingSet, primSize, setFitsLinked } from './app-sizes.js?v=20261221b';
import { checkDomeTop, clearLivePreview, cornerParts, endLive, liveCommit, pullStop, setCornerPart, setLive, twistSlow, twistless } from './app-live.js?v=20261221b';
import {
  addMatching, cylinderOf, detailOf, dropToBed, edgeLinked, isLowPoly, lowPolyButton, mateShown, ownSizes, pickedFace, previewMate, remove, revolveAll, scaleBody, separateSketch, setColor, setEdgeLinked, setFaceColor,
  setDetail, setEdgeSize, setMate, SPIN_MAX, setModelName, setName, setPrim, setThreaded, stretchBody, sweepTool, transformEach
} from './app-commands.js?v=20261221b';
import {
  holeIso, holeThread, holeThreaded, holeWithRod, makeHole, printIssues, screwFor, screwSunk, setBed, setHoleThreaded, setHoleWithRod, setScrewSunk, threadTrouble
} from './app-import.js?v=20261221b';
import { closeBoard, setTool } from './app-tools.js?v=20261221b';
import { useSection } from './app-commands.js?v=20261221b';
import { planeUV } from './app-draw.js?v=20261221b';
import { cursor, idleGesture } from './app-gestures.js?v=20261221b';
import {
  fieldCount, fontPicker, inspectorKey, numField, refill, setFieldCount, setInspectorKey, setSketchFont, setSyncs,
  syncs, textField
} from './app-panels.js?v=20261221b';
import { updateChrome } from './app-chrome.js?v=20261221b';
import { rulerMove, rulerRows, savedRuler, selectRuler, setRulerHidden, setRulerLength } from './app-ruler.js?v=20261221b';

// ---------- Offset ----------

// Offset from the toolbar, as Shell: with a face selected, the number pad opens for the distance
// at once; with one object selected, the next tap chooses the face.
let offsetBy = -2; // millimeters: negative is inside the face
export function offsetButton() {
  const s = state.sel;
  if (s.type === 'face') return openOffsetPad();
  if (selectedIds().length !== 1) return undefined;
  setTool(state.tool === 'pick-offset' ? 'select' : 'pick-offset');
  return undefined;
}

// Dome from the toolbar, as Shell and Offset: with a flat face selected, its arrow domes it (and
// a second tap goes back to pulling); with one object selected, the next tap chooses the face.
export function domeButton() {
  const s = state.sel;
  if (s.type === 'face' && s.planar) return setFaceMode(!s.dome);
  const ids = s.type === 'face' ? [s.bodyId] : selectedIds();
  if (ids.length !== 1) return undefined;
  if (s.type === 'face') select({ type: 'bodies', ids });
  setTool(state.tool === 'pick-dome' ? 'select' : 'pick-dome');
  return undefined;
}

// A curved face has no outline in one plane: another face is chosen while the object has a flat one.
export function openOffsetPad() {
  const s = state.sel;
  if (s.type !== 'face') return;
  if (isPart(body(s.bodyId))) return void toast(`Offset is ${PART_NOT}`);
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
    setFailText('That face could not be offset.');
    const plane = G.planeFrom(s.point, s.n);
    const { parts } = await kernel.call('offsetFace', { key: b.key, face: s.face, dist, plane });
    const sketch = { id: newId(), plane, profile: { kind: 'shape', parts, offset: true }, host: b.id };
    state.sel = { type: 'sketch', id: sketch.id };
    setDoc({ ...state.doc, sketches: [...state.doc.sketches, sketch] });
  });
}

// A menu of common printers, each shown with its bed's width and depth; its height limit is only
// enforced. Custom keeps the size as it is, without a height limit, and a size typed in is a custom one.
export function bedPicker() {
  const id = `field-${setFieldCount(fieldCount + 1)}`;
  const select = h('select', { id, class: 'bed-select' },
    h('option', { value: '' }, 'Custom'),
    ...BEDS.map(([w, d, , names], i) => h('option', { value: String(i) }, `${names}: ${U.len(w, 1)} × ${U.length(d, 1)}`)));
  const sync = () => {
    const i = printerOf(state.doc.bed);
    select.value = i < 0 ? '' : String(i);
  };
  select.addEventListener('change', () => {
    if (select.value === '') return setBed({ ...state.doc.bed, custom: true });
    const [w, d] = BEDS[Number(select.value)];
    return setBed({ w, d });
  });
  syncs.push(sync);
  sync();
  return h('div', { class: 'field' }, h('label', { for: id, class: 'field-stack-label' }, 'Printer'), select);
}

// A loft's sides: a flat face for each side of the outlines, or one curved face all round.
export const LOFT_SIDES = [[false, 'Flat', 'A face for each side', 'loftFlat'], [true, 'Smooth', 'One curved face all round: a corner that meets no corner is rounded off as the sides rise', 'loftSmooth']];

export function segmented(options, get, set, extra = '') {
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
export function pictureChoice(options, get, set, extra = '') {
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
export const axisLabel = (axis) => `<span class="axis" style="color:${AXIS_COLORS[axis]}">${axis.toUpperCase()}</span>`;

// The link button on every solid's Size card chooses what typing one size does: linked, the whole
// object scales; unlinked, that size changes alone (a reshaped solid stretches that way only).
// One choice for every solid.
export let sizesLinked = true;
function sizesLink(unlinked = 'Sizes unlinked: changing one stretches the object that way only') {
  const button = h('button', { type: 'button', class: 'icon-btn link-btn' });
  const sync = () => {
    button.innerHTML = icon(sizesLinked ? 'link' : 'unlink');
    button.setAttribute('aria-pressed', String(sizesLinked));
    button.setAttribute('aria-label', 'Link sizes');
    button.title = sizesLinked ? 'Sizes linked: changing one scales the whole object' : unlinked;
  };
  button.addEventListener('click', () => {
    sizesLinked = !sizesLinked;
    sync();
  });
  syncs.push(sync);
  sync();
  return button;
}
// A reshaped solid's Size card.
function linkedCard(fields) {
  return h('section', { class: 'icard' }, h('div', { class: 'icard-head' }, h('h3', { class: 'icard-label' }, 'Size'), sizesLink()), ...fields);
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
    // A threaded rod is drawn from its thread's outline (threadProfile in geom.js), as it is made:
    // the core, and the thread beyond it on each side, half a pitch apart.
    const rodThread = threaded(p) && G.threadProfile({ dia: p.dia, wire: p.wire, pitch: p.pitch, iso: p.iso, grow: p.iso ? -(p.clear || 0) : 0 });
    const r = rodThread ? rodThread.low : shape === 'triangle-in' ? p.dia / 2 : (p.dia - p.wire) / 2;
    const outline = wireOutline(shape, p.wire);
    const turn = (side, z) => (outline
      ? `<polygon class="wire" points="${outline.map(([u, v]) => `${X(side * (r + u))},${Y(z + v)}`).join(' ')}"/>`
      : `<circle class="wire" cx="${X(side * r)}" cy="${Y(z)}" r="${+(p.wire / 2 * s).toFixed(2)}"/>`);
    const side = (sign, shift) => {
      const zs = [];
      for (let k = -1; k * p.pitch <= shown + p.pitch; k++) for (const u of rodThread.breaks) zs.push(k * p.pitch + u - shift);
      const heights = [...new Set([0, shown, ...zs.filter((z) => z >= 0 && z <= shown)].map((z) => +z.toFixed(6)))].sort((a, b) => a - b);
      return `<polygon class="wire" points="${[[r, 0], ...heights.map((z) => [rodThread.reach(z + shift), z]), [r, shown]].map(([x, z]) => `${X(sign * x)},${Y(z)}`).join(' ')}"/>`;
    };
    let turns = '';
    if (rodThread) turns = side(1, 0) + side(-1, p.pitch / 2);
    else for (let k = -1; k <= Math.ceil(shown / p.pitch) + 1; k++) turns += turn(1, (k + 0.5) * p.pitch) + turn(-1, k * p.pitch);
    const core = rodThread ? `<rect class="core" x="${X(-r)}" y="${Y(shown)}" width="${+(2 * r * s).toFixed(2)}" height="${+(shown * s).toFixed(2)}"/>` : '';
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
    const wire = p.iso ? '' : mark('wire', `<path class="dim" d="M${xw} ${w1}V${w2}M${xw - 3} ${w1}h6M${xw - 3} ${w2}h6"/>${text(xw + 5, (w1 + w2) / 2 + 3.5, p.wire)}`);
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
    const outline = G.threadProfile({ dia: p.thread, wire: p.wire, pitch: p.pitch, iso: p.iso, grow: p.clear || 0 });
    const { reach } = outline;
    const core = outline.low;
    const s = Math.min((W - L - R) / p.dia, (H - T - B) / p.h);
    const cx = L + (W - L - R) / 2;
    const X = (x) => +(cx + x * s).toFixed(2), Y = (z) => +(H - B - z * s).toFixed(2);
    // The groove's corners, between the flat lands, so the outline is exact.
    const zs = [0, p.h];
    for (let k = -1; k * p.pitch <= p.h + p.pitch; k++) for (const u of outline.breaks) zs.push(k * p.pitch + u, k * p.pitch + p.pitch / 2 + u);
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
    const [z1, z2, xp, xg] = [Y(first), Y(first + p.pitch), right + 12, X(outline.high)];
    const pitch = mark('pitch', `<path class="ext" d="M${xg} ${z1}H${xp + 3}M${xg} ${z2}H${xp + 3}"/><path class="dim" d="M${xp} ${z1}V${z2}"/>`
      + text(xp + 5, (z1 + z2) / 2 + 3.5, p.pitch));
    // The left wall's grooves are half a pitch from the right's: the width across one of them.
    const zw = first + p.pitch / 2 <= p.h ? first + p.pitch / 2 : first - p.pitch / 2;
    const [w1, w2, xw] = [Y(zw - p.wire / 2), Y(zw + p.wire / 2), X(-core) + 6];
    const wire = p.iso ? '' : mark('wire', `<path class="dim" d="M${xw} ${w1}V${w2}M${xw - 3} ${w1}h6M${xw - 3} ${w2}h6"/>${text(xw + 5, (w1 + w2) / 2 + 3.5, p.wire)}`);
    // The thread diameter: across the rod's thread, which the grooves clear by the clearance.
    const [t1, t2, yt] = [X(-p.thread / 2), X(p.thread / 2), H - 9];
    const thread = mark('thread', `<path class="ext" d="M${t1} ${bottom + 2}V${yt + 3}M${t2} ${bottom + 2}V${yt + 3}"/>`
      + `<path class="dim" d="M${t1} ${yt}H${t2}M${t1 + 4} ${yt - 3}L${t1} ${yt}l4 3M${t2 - 4} ${yt - 3}L${t2} ${yt}l-4 3"/>${text(cx, H - 1, p.thread, ' text-anchor="middle"')}`);
    svg.innerHTML = `${wall(1, 0)}${wall(-1, p.pitch / 2)}<path class="axis" d="M${cx} ${top - 4}V${bottom + 4}"/>${dia}${height}${pitch}${wire}${thread}`;
  };
  redraw();
  return { svg, redraw };
}

// A thread's form, PanPhy3D's own or ISO metric (threadProfile in geom.js), and, for ISO, a list
// of the metric sizes that sets the diameter and pitch together: choose(name, diameter, pitch).
function threadForm(get, set) {
  return segmented([[false, 'PanPhy3D', "PanPhy3D's own thread, with 45° sides: a printed rod screws into a printed hole"],
    [true, 'ISO metric', "A metal bolt's or nut's thread, with 60° sides, made looser by the clearance"]], get, set);
}
function isoSizes(getDia, getPitch, choose) {
  const id = `field-${setFieldCount(fieldCount + 1)}`;
  const list = h('select', { id, class: 'bed-select' }, h('option', { value: '' }, 'Custom'), ...ISO_THREADS.map(([name, , pitch]) => h('option', { value: name }, `${name} × ${pitch}`)));
  list.addEventListener('change', () => {
    const chosen = ISO_THREADS.find(([name]) => name === list.value);
    if (chosen) choose(...chosen);
  });
  syncs.push(() => {
    const named = isoNamed(getDia(), getPitch()); // another pitch is no longer that size: Custom
    list.value = named ? named[0] : '';
  });
  return h('div', { class: 'field' }, h('label', { for: id, class: 'field-stack-label', title: 'Sets the diameter and the coarse pitch of that metric size' }, 'Size'), list);
}
// A size a thread of PanPhy3D's needs on coming back from ISO: a width narrower than the pitch.
const ownWire = (p) => (p.wire < p.pitch ? p.wire : +((p.pitch * 6) / 7).toFixed(2));

export function card(title, ...children) {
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

export function readings(rows) {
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
export const sizeText = (box) => `${U.len(box[3] - box[0])}\u00a0× ${U.len(box[4] - box[1])}\u00a0× ${U.len(box[5] - box[2])}\u00a0${U.unitName()}`;

// A threaded rod's or hole's card ends with a button for the part that fits it (addMatching).
function matchButton(id, rod) {
  const button = h('button', { type: 'button', class: 'btn-primary' }, rod ? 'Make the matching hole' : 'Make the matching rod');
  button.title = rod ? 'A threaded hole that this rod screws into, beside it' : 'A threaded rod that screws into this hole, beside it';
  button.addEventListener('click', () => addMatching(id));
  return h('div', { class: 'match-go' }, button);
}

// The palette's swatches and a custom color. get() is the color chosen (null for none);
// set(color, record) chooses one, with record false while the system color picker shows it
// changing (one undo step when it is chosen). same(), where given, is the object's own color, on a
// first swatch that chooses null: a face with no color of its own. Where get() gives undefined the
// color is not known, and no swatch is shown as chosen.
function swatchRow(get, set, same = null) {
  const swatches = h('div', { class: 'swatches', role: 'group', 'aria-label': 'Color' });
  if (same) {
    const button = h('button', { type: 'button', class: 'swatch swatch-same', 'aria-label': "The object's color", title: "The object's color" });
    button.addEventListener('click', () => set(null));
    syncs.push(() => {
      button.style.setProperty('--c', same());
      button.setAttribute('aria-pressed', String(get() === null));
    });
    swatches.append(button);
  }
  PALETTE.forEach((color, index) => {
    const button = h('button', { type: 'button', class: 'swatch', style: `--c:${color}`, 'aria-label': `Color ${index + 1}` });
    button.addEventListener('click', () => set(color));
    syncs.push(() => button.setAttribute('aria-pressed', String(get() === color)));
    swatches.append(button);
  });
  const picker = h('input', { type: 'color', 'aria-label': 'Custom color' });
  const custom = h('label', { class: 'swatch swatch-custom', title: 'Custom color' }, picker);
  // A palette color chosen here is that swatch's own.
  const picked = () => PALETTE.find((c) => c.toLowerCase() === picker.value.toLowerCase()) || picker.value.toLowerCase();
  picker.addEventListener('input', () => set(picked(), false));
  picker.addEventListener('change', () => set(picked()));
  syncs.push(() => {
    const color = get();
    const shown = color || (same ? same() : PALETTE[0]);
    custom.classList.toggle('is-set', Boolean(color) && !PALETTE.includes(color));
    custom.style.setProperty('--c', shown);
    if (document.activeElement !== picker) picker.value = shown.toLowerCase();
  });
  swatches.append(custom);
  return swatches;
}

// A selected face's own color: not while a pull or dome of it is under way, which makes the face
// anew (the solid shown is then another, and which of its faces this one became is not known).
function faceSwatches() {
  const s = state.sel;
  const owner = () => body(s.bodyId);
  const row = swatchRow(() => (owner()?.key === s.key ? owner().faceColors?.[s.face] || null : undefined),
    (color, record) => setFaceColor(s, color, record), () => owner()?.color || PALETTE[0]);
  syncs.push(() => {
    for (const control of row.querySelectorAll('button, input')) control.disabled = liveValue() !== 0;
  });
  return row;
}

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
  const swatches = swatchRow(() => get().color, (color, record) => setColor(id, color, record));

  let size;
  let low = null; // the card of a low-poly solid
  // A cylinder, a circle pulled straight up included, can be made a threaded rod, and a threaded rod a cylinder again.
  const isRod = () => Boolean(get().prim && get().prim.kind === 'coil' && threaded(get().prim.p));
  const threadChoice = (isRod() || cylinderOf(b)) && segmented([[false, 'Plain', 'A smooth cylinder'],
    [true, 'Threaded', "A thread round it, its tips at the cylinder's diameter, so it screws into a threaded hole of that size"]], isRod, (on) => {
    if (on !== isRod()) setThreaded(id, on);
  });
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
      get: () => get().prim.p.h, set: (value) => setPrim(id, 'h', value) }),
    numField({ label: 'Twist', unit: '°', digits: 1, min: -720, max: 720, title: 'Turns the top about its middle as the sides rise; negative turns it clockwise',
      get: () => get().prim.p.twist || 0, set: (value) => setPrim(id, 'twist', value) }),
    pictureChoice(LOFT_SIDES, () => Boolean(get().prim.p.smooth), (smooth) => setPrim(id, { smooth: smooth || undefined })), ...scaleFields()]);
  } else if (isLowPoly(b)) {
    low = lowPolyCard(id);
    size = linkedCard(scaleFields());
  } else if (b.prim && b.prim.kind === 'sweep') {
    size = linkedCard([...sweepTool.solidFields(id, get), ...scaleFields()]);
  } else if (b.prim) {
    const lettering = b.prim.kind === 'text';
    const words = lettering && textField({ label: 'Words', get: () => get().prim.p.text, set: (value) => setPrim(id, 'text', value) });
    const counted = (name) => name in COUNTS;
    // Linked, a typed length scales the whole solid (primSize).
    const typedSize = (name, value, old, alone = () => setPrim(id, name, value)) => primSize(id, name, value, old, alone);
    // A coil's length is its pitch times its turns: typing one changes the turns.
    const length = b.prim.kind === 'coil' && numField({ label: 'Length', title: 'Pitch times turns: a new length changes the turns', min: 0.1, max: 2000,
      get: () => get().prim.p.pitch * get().prim.p.turns,
      set: (value) => typedSize('length', value, get().prim.p.pitch * get().prim.p.turns, () => setPrim(id, 'turns', Math.max(COUNTS.turns[0], Math.min(COUNTS.turns[1], value / get().prim.p.pitch)))) });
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
    // A threaded rod's or hole's thread is PanPhy3D's or ISO metric. Choosing ISO takes the metric
    // size nearest the thread's diameter, with its coarse pitch; a hole's block grows if its wall
    // would be too thin. Coming back, the thread width is made narrower than the pitch if need be.
    const tapping = b.prim.kind === 'tapped';
    const threadPart = rod || tapping;
    const threadDia = tapping ? 'thread' : 'dia';
    const isoSized = (p, dia, pitch) => (tapping ? { thread: dia, pitch, dia: Math.max(p.dia, Math.ceil(dia + 4 * (p.clear || 0) + 3)) } : { dia, pitch });
    let threadControls = null;
    if (threadPart) {
      threadControls = h('div', {},
        threadForm(() => Boolean(get().prim.p.iso), (iso) => {
          const p = get().prim.p;
          if (iso === Boolean(p.iso)) return;
          if (!iso) return void setPrim(id, { iso: undefined, wire: ownWire(p), ...(rod ? { clear: undefined } : {}) });
          const [, dia, pitch] = isoNamed(p[threadDia]) || isoNearest(p[threadDia]);
          setPrim(id, { iso: true, ...isoSized(p, dia, pitch), ...(rod ? { clear: p.clear ?? ISO_CLEAR } : {}) });
        }),
        isoSizes(() => get().prim.p[threadDia], () => get().prim.p.pitch, (name, dia, pitch) => setPrim(id, isoSized(get().prim.p, dia, pitch))));
      const list = threadControls.lastChild;
      syncs.push(() => { list.hidden = !get().prim.p.iso; });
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
    // An ISO thread has no thread width of its own; an ISO rod has a clearance, as a hole has.
    const isoHidden = (name, field) => {
      if (threadPart && name === 'wire') syncs.push(() => { field.hidden = Boolean(get().prim.p.iso); });
      return field;
    };
    const rodClear = rod && numField({ label: 'Clearance', min: 0, max: 1, title: 'How much smaller than the bolt it is made all round, so a metal nut turns on it; 0.2 mm suits most printers',
      get: () => get().prim.p.clear ?? ISO_CLEAR, set: (value) => setPrim(id, 'clear', value) });
    if (rodClear) syncs.push(() => { rodClear.hidden = !get().prim.p.iso; });
    size = card(lettering ? 'Text' : 'Size', words || null, lettering ? fontPicker(() => get().prim.p.font || '', (value) => setPrim(id, 'font', value), { body: id }) : null, threadChoice || null, figure && figure.svg, wireShape, threadControls, ...PRIM_FIELDS[b.prim.kind].map(([name, text, title]) => isoHidden(name, light(name, numField({
      label: across && name === 'wire' ? (rod ? 'Thread width' : 'Wire width') : text,
      ...(across && name === 'wire' ? { title: 'Measured along the coil, across the turns' } : title ? { title } : {}),
      unit: counted(name) ? '' : 'mm',
      whole: WHOLE.includes(name),
      digits: WHOLE.includes(name) ? 0 : 2,
      min: counted(name) ? COUNTS[name][0] : name === 'top' || name === 'bore' || name === 'clear' ? 0 : 0.1,
      max: counted(name) ? COUNTS[name][1] : name === 'clear' ? 1 : 2000,
      // A prism's unset top follows its base.
      get: () => get().prim.p[name] ?? (name === 'top' ? get().prim.p.dia : undefined),
      set: (value) => typedSize(name, value, get().prim.p[name] ?? (name === 'top' ? get().prim.p.dia : undefined))
    })))), rodClear || null, length ? light('length', length) : null,
    // Not a size: typed, it changes the twist alone, whatever the link says.
    TWISTS.includes(b.prim.kind) ? numField({ label: 'Twist', unit: '°', digits: 1, min: -TWIST_MOST, max: TWIST_MOST, title: 'Turns the solid about its middle as it rises; negative turns it clockwise',
      get: () => get().prim.p.twist || 0, set: (value) => setPrim(id, { twist: value || undefined }) }) : null,
    gearReadings(b.prim.kind, () => get().prim.p),
    threadPart ? matchButton(id, rod) : null);
    // A gear that meshes with others, or a threaded rod in a hole, has a link for scaling them
    // with it by a corner knob, before the link for its sizes.
    const label = size.querySelector('.icard-label');
    const head = h('div', { class: 'icard-head' });
    label.replaceWith(head);
    head.append(label);
    const fitting = fitKind(b.prim);
    if (fitting) {
      const gears = fitting === 'gear';
      const button = h('button', { type: 'button', class: 'icon-btn link-btn', 'aria-label': gears ? 'Link meshing gears' : 'Link threaded parts' });
      const sync = () => {
        const b2 = get();
        button.hidden = !b2 || fittingSet(b2).length < 2;
        // Gears or a bolt and nut, lit while linked, so it is not taken for the link of its sizes beside it.
        button.innerHTML = icon(gears ? 'meshing' : 'threads');
        button.setAttribute('aria-pressed', String(fitsLinked));
        button.title = fitsLinked ? `${gears ? 'Meshing gears' : 'Threaded parts'} linked: a corner knob scales the ${gears ? 'gears this one meshes with' : 'rod and holes that fit this one'} too`
          : `${gears ? 'Meshing gears' : 'Threaded parts'} unlinked: a corner knob scales this one only`;
      };
      button.addEventListener('click', () => {
        setFitsLinked(!fitsLinked);
        sync();
      });
      syncs.push(sync);
      sync();
      head.append(button);
    }
    head.append(sizesLink('Sizes unlinked: changing one changes it alone'));
  } else {
    // A mesh has no end faces to move, so its sizes are always linked: it scales as a whole.
    size = b.mesh ? card('Size', ...scaleFields()) : linkedCard([...(threadChoice ? [threadChoice] : []), ...scaleFields()]);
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
  const issue = h('div', { class: 'print-issue' }); // the status bar announces it
  syncs.push(() => {
    const found = printIssues().get(id) || [];
    issue.replaceChildren(...found.map((one) => h('p', {}, problemText(one))));
    issue.hidden = !found.length;
  });
  const position = card('Position', issue,
    numField({ label: 'X', title: 'Center, left to right', get: () => (box()[0] + box()[3]) / 2, set: (v) => moveTo(0, v) }),
    numField({ label: 'Y', title: 'Center, front to back', get: () => (box()[1] + box()[4]) / 2, set: (v) => moveTo(1, v) }),
    numField({ label: 'Z', title: 'Height of the underside above the bed', get: () => box()[2], set: (v) => moveTo(2, v) }),
    onBed);

  const head = h('section', { class: 'icard icard-top' },
    h('div', { class: 'insp-head' }, swatch, h('div', { class: 'insp-names' }, h('p', { class: 'icard-label insp-kind' }, kindName(b)), title)), swatches);

  // Not for a mesh, whose edges are its triangles', nor for a ball or a torus, which has none, nor
  // for a Part (isPart): merged with another solid first, it has it.
  const frame = b.mesh || isPart(b) ? null : sweepTool.allCard(id);
  if (frame) syncs.push(() => { frame.hidden = !G.hasEdges(meshOf(get())); });
  return [
    head,
    ...(low ? [low] : []),
    size,
    position,
    ...(frame ? [frame] : []),
    card(null, readings([['Overall size', () => sizeText(box())], ['Volume', () => U.volume(meshOf(get()).volume)]]))
  ];
}

function groupCards(ids) {
  const list = h('ol', { class: 'multi-list' });
  for (const id of ids) {
    const b = body(id);
    list.append(h('li', {}, h('span', { class: 'multi-dot', style: `--c:${b.color}` }), b.name));
  }
  // A whole group goes by its name, as in the Objects list: also once the objects selected are made one.
  const head = h('h3', { class: 'icard-label' });
  syncs.push(() => { head.textContent = O.wholeGroup(state.doc, ids) ? `Group ${body(ids[0]).group}` : `${ids.length} objects`; });
  return [
    h('section', { class: 'icard icard-top' }, head, list),
    card(null, readings([['Overall size', () => sizeText(boxOf(selectedIds()))]]))
  ];
}

export const liveValue = () => state.live?.steps.preview != null ? pullStop(state.live, state.live.steps.preview).target : state.live?.steps.value ?? 0;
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

// The twist of the face being pulled: how far it turns as it goes. A face already pulled is
// pulled again with it, and keeps the twist it had if that cannot be done.
export function setFaceTwist(value) {
  const before = state.sel;
  if (before.type !== 'face' || (before.twist || 0) === value) return;
  const live = state.live;
  if (live?.finishing) {
    live.finishing.then(() => { if (state.sel === before) setFaceTwist(value); });
    return;
  }
  state.sel = { ...before, twist: value || undefined };
  if (!(live && live.kind === 'pull')) return;
  live.sel = state.sel;
  if (twistSlow(state.sel)) live.steps.slow = true;
  if (!live.steps.value) return;
  clearLivePreview();
  live.steps.request(live.steps.value, true);
  liveCommit().then(() => {
    if (state.live !== live || !live.steps.failed) return;
    live.sel = state.sel = before;
    showSelection();
    renderInspector();
  });
}

// Where the selected face's dome rises to: the top chosen with its knob, or the one the face's
// outline gives (G.domeTop). null where there is none.
export function domeTopOf(s) {
  const mesh = payloads.get(s.key);
  const found = mesh && G.domeTop(mesh, s.face, s.n, s.top || null);
  return found ? found.top : null;
}

// Dragging the dome's top knob about the face, in Snap steps, and back onto the top the outline
// gives when it comes near. A place the whole outline cannot be seen from is passed over. A face
// already domed is domed again from the new top when the knob is let go; until then the kernel
// tries each new top the knob rests on, and the dome turns red with the reason where it refuses.
export function domeTopGesture() {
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
  let text = '';
  let fault = null; // why the kernel refused the dome from the knob's top, as it is shown
  handles.setActive('dome-top');
  cursor('dragging');
  const sameTop = (a, b) => (a && b ? G.vec.len(G.vec.sub(a, b)) < 1e-9 : !a && !b);
  const place = (top) => {
    state.sel = { ...state.sel, top: top || undefined };
    const live = state.live;
    if (live && live.kind === 'dome') {
      live.sel = state.sel;
      const value = live.steps.value;
      const draw = (why) => {
        fault = why;
        view.previewRound(live.bodyId, value ? G.domeOutline(mesh, s.face, s.n, value, top) : null, Boolean(why));
        if (at) setLabel(why || text, () => ({ x: at.x, y: at.y - 34 }), Boolean(why));
      };
      // Back on the top already made, there is nothing to try.
      if (value && !live.finishing && !sameTop(top, before)) checkDomeTop(live, draw);
      else {
        checkDomeTop(live, null);
        draw(null);
      }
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
      const off = want ? G.vec.len(G.vec.sub(want, home.top)) : 0;
      text = off ? `${U.length(off)} from the middle` : 'Middle';
      // A step that keeps the knob's top keeps what was found of it.
      if (sameTop(want, state.sel.top)) return void setLabel(fault || text, () => ({ x: at.x, y: at.y - 34 }), Boolean(fault));
      fault = null;
      setLabel(text, () => ({ x: at.x, y: at.y - 34 }));
      place(want);
    },
    end() {
      finish();
      const live = state.live;
      if (live?.kind === 'dome') checkDomeTop(live, null, true);
      if (live && live.kind === 'dome' && live.steps.value && !live.finishing) {
        clearLivePreview();
        if (!sameTop(state.sel.top, before)) {
          // A check of this top, if one was made, is the dome to keep.
          live.steps.request(live.steps.value, true, true);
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
      if (state.live?.kind === 'dome') {
        checkDomeTop(state.live, null);
        state.live.sel = s;
      }
      state.sel = s;
      clearLivePreview();
      updateHandles();
    }
  };
}

// While a sweep's section is drawn on its board: what takes the drawing for the section, and
// what puts the board away, as the tick and the cross on the board do.
function boardCard(top = false) {
  const go = h('button', { type: 'button', class: 'btn-primary' }, 'Use this shape');
  go.addEventListener('click', useSection);
  const sync = () => { go.disabled = !boardDrawings().length; };
  syncs.push(sync);
  return h('section', { class: `icard${top ? ' icard-top' : ''}` }, h('h3', { class: 'icard-label' }, 'Section'), h('div', {}, go),
    h('div', { class: 'mini-actions is-split' }, action('close', 'Cancel', closeBoard)));
}

// Face to face, just placed: how the faces meet, offered until anything else changes. Each
// choice is a picture of a bar, its face in orange, set on a block that way; the picture plays
// when the tile is picked, pointed at or focused. Spin is typed, or dragged on its slider, which
// places the object again when it is let go.
function mateCard() {
  const opts = () => (state.mate ? state.mate.opts : {});
  const labeled = (text, control) => h('div', { class: 'field' }, h('span', { class: 'field-stack-label' }, text), control);
  const spin = numField({ label: 'Spin', unit: '°', digits: 1, min: -SPIN_MAX, max: SPIN_MAX, title: 'Turns the object about the other face, keeping the faces where they meet; negative turns it clockwise',
    get: () => opts().spin || 0, set: (value) => setMate({ spin: value }) });
  const row = spin.querySelector('.field-row');
  const typed = row.querySelector('input');
  const slider = h('input', { type: 'range', class: 'spin-slider', min: String(-SPIN_MAX), max: String(SPIN_MAX), step: '1', 'aria-label': 'Spin', title: 'Spin' });
  // While it is dragged the objects turn on the model and the angle shows beside them; let go,
  // they are placed there. Let go where it started, nothing changes.
  // The spin shown can catch on an angle where edges run the same way, between the slider's steps.
  // Dragged, the catch reaches as far as the slider goes in 4 pixels (6 for a pen or finger), at
  // most 4°, and holds a little (previewMate); stepped with the keys, it stays small, so each step
  // shows. The slider is short, two degrees and more to a pixel: a wider reach left no spin free.
  let shown = null;
  let dragged = null; // the pointer's kind while the slider is dragged
  slider.addEventListener('pointerdown', (event) => { dragged = event.pointerType || 'mouse'; });
  for (const type of ['pointerup', 'pointercancel']) slider.addEventListener(type, () => { dragged = null; });
  slider.addEventListener('input', () => {
    const width = slider.getBoundingClientRect().width;
    const reach = dragged && width > 0 ? Math.min(4, Math.max(1.5, ((dragged === 'mouse' ? 4 : 6) * 2 * SPIN_MAX) / width)) : undefined;
    shown = previewMate({ spin: Number(slider.value) }, reach, Boolean(dragged)) ?? Number(slider.value);
    typed.value = G.fmt(shown, 1);
  });
  slider.addEventListener('change', () => setMate({ spin: shown ?? Number(slider.value) }));
  const settle = () => { if (Number(slider.value) === (opts().spin || 0)) previewMate(null); };
  for (const type of ['pointerup', 'keyup', 'blur']) slider.addEventListener(type, settle);
  syncs.push(() => { if (document.activeElement !== slider) slider.value = String(opts().spin || 0); });
  slider.value = String(opts().spin || 0);
  spin.classList.add('mate-spin');
  // Gap moves the objects on the model as it is typed, the gap beside them; leaving the field (or
  // Enter) places them there, and leaving it unchanged puts them back.
  const gap = numField({ label: 'Gap', min: 0, max: 2000, title: 'How far the object stays off the other face', get: () => opts().gap || 0, set: (value) => setMate({ gap: value }) });
  const gapInput = gap.querySelector('input');
  const typedGap = () => U.typed(G.typedNumber(gapInput.value));
  gapInput.addEventListener('input', () => {
    const value = typedGap();
    previewMate(Number.isFinite(value) && value >= 0 && value <= 2000 ? { gap: value } : null);
  });
  gapInput.addEventListener('blur', () => { if (!(Math.abs(typedGap() - (opts().gap || 0)) > 1e-9)) previewMate(null); });
  spin.prepend(h('div', { class: 'mate-spin-head' }, row.querySelector('label'), h('span', { class: 'mate-spin-art', html: picArt('mateSpin') })));
  row.insertBefore(slider, row.querySelector('.num'));
  return h('section', { class: 'icard icard-top mate-card' }, h('h3', { class: 'icard-label' }, 'Face to face'),
    labeled('Center', pictureChoice([
      [true, 'Lined up', 'The middle of the face\'s outline over the middle of the other\'s', 'mateLined'],
      [false, 'Where it is', 'Moved only straight toward the other face', 'mateKept']
    ], () => opts().center, (center) => setMate({ center }))),
    ...(state.mate?.from?.sketchId != null ? [] : [gap]), // a drawing lies on the face
    spin);
}

// Round or Chamfer for the edges selected; rounded already, they are made again the other way,
// and keep the way they had if that cannot be done.
export function setEdgeStyle(chamfer) {
  const before = state.sel;
  if (Boolean(before.chamfer) === chamfer) return;
  const live = state.live;
  if (live?.finishing) {
    live.finishing.then(() => { if (state.sel === before) setEdgeStyle(chamfer); });
    return;
  }
  state.sel = { ...before, chamfer };
  if (live) live.sel = state.sel;
  for (const sync of syncs) sync();
  renderDims();
  if (live && live.steps.value) {
    live.steps.request(live.steps.value, true);
    liveCommit().then(() => {
      if (state.live === live && live.steps.failed) { live.sel = state.sel = before; showSelection(); }
    });
  }
}

// The Detail of a low-poly solid, or of one face of it, and the way back to its smooth one.
function lowPolyCard(id, face = null) {
  const back = h('button', { type: 'button', class: 'btn-secondary' }, 'Make smooth');
  back.addEventListener('click', lowPolyButton);
  const has = detailOf(body(id), face);
  if (!has) return card('Low poly', back); // single faces, each with its own
  const { value, min, max } = has;
  return card('Low poly', numField({ label: 'Detail', unit: '', whole: true, digits: 0, min, max,
    title: face != null ? 'How many facets this face has' : 'How many faces it has',
    get: () => detailOf(body(id), face)?.value ?? value, set: (asked) => setDetail(id, asked, face) }), back);
}

function inspectorCards() {
  const s = state.sel;
  if (s.type === 'bodies' && mateShown()) return [mateCard(), ...(s.ids.length === 1 ? bodyCards(s.ids[0]) : groupCards(s.ids))];
  if (s.type === 'bodies') return s.ids.length === 1 ? bodyCards(s.ids[0]) : groupCards(s.ids);
  if (s.type === 'face') {
    const picked = pickedFace();
    const low = picked?.low ? [lowPolyCard(s.bodyId, picked.face)] : [];
    if (!s.planar) return [h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, 'Curved face'), h('p', { class: 'icard-note' }, 'Only flat faces can be pushed, pulled or domed.'), faceSwatches()), ...low];
    const mode = (s.dome || (!isPart(body(s.bodyId)) && G.canDome(payloads.get(s.key), s.face))) && segmented([[false, 'Pull', 'Move the whole face out or in'], [true, 'Dome', 'Raise the face into a smooth dome, or sink it into a dish']],
      () => state.sel.dome === true, setFaceMode);
    const size = s.dome ? liveField('Dome', -2000, 'The height of the dome at its top; negative sinks a dish into the face')
      : liveField('Pull', -2000, 'Positive pulls the face out; negative pushes it in');
    // A threaded rod's or worm's end is pulled straight.
    const twist = !s.dome && !twistless(s) && numField({ label: 'Twist', unit: '°', digits: 1, min: -TWIST_MOST, max: TWIST_MOST,
      title: 'Turns the face about its middle as it is pulled out; negative turns it clockwise. A push goes straight in',
      get: () => (liveValue() < 0 ? 0 : state.sel.twist || 0), set: setFaceTwist, disabled: () => liveValue() < 0 });
    return [h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, 'Face'), ...(mode ? [mode] : []), size, twist || null, faceSwatches()), ...low];
  }
  if (s.type === 'edges') {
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
        setEdgeLinked(!edgeLinked);
        sync();
      });
      syncs.push(sync);
      sync();
      head = h('div', { class: 'icard-head' }, label, button);
    }
    // A Part's edges are not rounded or chamfered (isPart): merged with another solid first, they can be.
    const rounds = !isPart(body(s.bodyId));
    return [h('section', { class: 'icard icard-top' }, head,
      length,
      rounds && segmented([[false, 'Round'], [true, 'Chamfer']], () => state.sel.chamfer === true, setEdgeStyle),
      rounds && liveField('Size', 0, 'The radius of a round edge, or the width cut from a chamfered one')),
    sweepTool.edgeCard(s.bodyId, s.edges)];
  }
  if (s.type === 'corners') {
    // How far the corners have moved across their plane and off it: typed, they move that far,
    // as a face's Pull does (setCornerPart).
    const fields = cornerPartNames().map(([label, title], k) => numField({
      label, title, min: -2000, max: 2000, get: () => cornerParts()[k], set: (value) => setCornerPart(k, value)
    }));
    return [h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, s.pts.length === 1 ? 'Corner' : `${s.pts.length} corners`), ...fields)];
  }
  if (s.type === 'sketch') return mateShown() ? [mateCard(), ...sketchCards(s.id)] : sketchCards(s.id);
  if (s.type === 'sketches') {
    // In the order they were picked: the first is the one the others are merged into or cut from.
    const list = h('ol', { class: 'multi-list' }, ...s.ids.map((id) => h('li', {}, drawName(sketchOf(id).profile))));
    const pair = sweepPair();
    return [h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, `${s.ids.length} drawings`), list,
      h('div', { class: 'mini-actions is-split' }, action('trash', 'Delete', remove, 'danger'))),
      // A line and a drawing: the drawing can be swept along the line.
      ...(pair ? [sweepTool.pairCard([pair.path.id, pair.section.id])] : []),
      ...(state.sweepBoard ? [boardCard()] : [])];
  }
  if (state.sweepBoard) return [boardCard(true)];
  // A length measured to an object that can move: typed, the object moves along it (rulerMove).
  const measured = state.rulerSel != null && rulerMove(savedRuler(state.rulerSel));
  if (measured) {
    return [h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, 'Measurement'),
      numField({ label: 'Length', min: 0, max: 5000, title: 'Moves the object at one end along the measurement, the other end staying',
        get: () => rulerMove(savedRuler(state.rulerSel))?.length ?? 0, set: setRulerLength }))];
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
export function setPullShape(id, name, value) {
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
export const sideOf = (f, i) => [f.pts[i], f.pts[(i + 1) % f.pts.length]];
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

export const drawName = (f) => (f.kind === 'circle' && f.ry ? 'Ellipse' : f.kind === 'shape' && f.offset ? 'Offset outline' : DRAW_NAMES[f.kind]);
const COMBO_WORDS = { merge: 'Added', subtract: 'Cut away', intersect: 'Overlap with' };

// The fields for a drawing's own sizes (see sizeSpecs). first: its profile as the fields are
// built; f: its profile now; edit(change, fail): changes it, where change(profile) gives what is
// new in it, or null. font: the picker for text, if it has one.
function profileFields(first, f, edit, still, axis, font) {
  const { kind } = first;
  const size = (text, get, set, more = {}) => numField({ label: text, min: 0.1, max: 2000, get: () => get(f()), set: (value) => edit((p) => set(value, p)), disabled: still, ...more });
  const fields = sizeSpecs(first, axis).map((spec) => size(spec.name, spec.get, spec.set));
  // A rectangle and an ellipse keep the angle they are turned by, as text does (below). Beside the
  // Revolve axis they are kept clear of the axis and the bed.
  if (kind === 'rect' || (kind === 'circle' && first.ry)) {
    fields.push(numField({ label: 'Angle', unit: '°', digits: 1, min: -360, max: 360, get: () => f().angle || 0, disabled: still,
      set: (angle) => edit((p) => {
        const next = G.turnedProfile(p, angle - (p.angle || 0), [p.cx, p.cy]);
        return axis ? G.movedProfile(next, G.clearOfAxis(G.outline2d(p), G.outline2d(next))) : next;
      }) }));
  }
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
  // A line is the path of a sweep, and nothing else is made of it.
  if (kind === 'line') {
    return [h('section', { class: 'icard icard-top' }, h('h3', { class: 'icard-label' }, drawName(first.profile)),
      readings([['Length', () => G.profileLabel(f())]]),
      h('div', { class: 'mini-actions is-split' }, action('trash', 'Delete', remove, 'danger'))),
    sweepTool.pathCard(id)];
  }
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

  // A shape drawn for a sweep's section is not pulled up: it is taken for the section.
  if (onBoard(first)) return [...cards, boardCard()];
  if (axis) {
    const go = h('button', { type: 'button', class: 'btn-primary' }, 'Revolve');
    go.addEventListener('click', revolveAll);
    cards.push(card('Make solid', h('div', {}, go)));
    return cards;
  }
  // Text round a round face stands straight out from it: no taper or twist.
  if (first.wrap) {
    cards.push(card('Make solid', liveField('Height', -2000, 'Positive raises the letters; negative engraves them')));
    return cards;
  }
  cards.push(card('Make solid',
    liveField('Height', -2000, first.host != null ? 'Positive adds to the object; negative cuts into it' : undefined),
    numField({ label: 'Taper', unit: '°', digits: 1, min: -60, max: 60, title: 'Leans the sides in as they rise; negative leans them out', get: () => k().taper || 0, set: (value) => setPullShape(id, 'taper', value) }),
    numField({ label: 'Twist', unit: '°', digits: 1, min: -720, max: 720, title: 'Turns the shape about its middle as it rises; negative turns it clockwise', get: () => k().twist || 0, set: (value) => setPullShape(id, 'twist', value) })));

  // A plain circle on a face can become a hole right through the object: for a screw, or
  // threaded for a rod or bolt of the circle's diameter, PanPhy3D's thread or ISO metric.
  if (kind === 'circle' && !first.profile.ry && !first.wall && first.host != null) {
    const fid = `field-${setFieldCount(fieldCount + 1)}`;
    const sizes = h('select', { id: fid, class: 'bed-select' }, h('option', { value: '' }, 'Choose a size'), ...SCREWS.map(([name, dia]) => h('option', { value: name }, `${name} · ${U.length(dia)} hole`)));
    const go = h('button', { type: 'button', class: 'btn-primary' }, 'Make the hole');
    sizes.addEventListener('change', () => {
      const chosen = SCREWS.find(([name]) => name === sizes.value);
      if (chosen && !still()) edit(() => ({ r: chosen[1] / 2 }));
    });
    go.addEventListener('click', () => makeHole(id));
    const resync = () => { for (const sync of syncs) sync(); };
    const screw = h('div', {},
      h('div', { class: 'field' }, h('label', { for: fid, class: 'field-stack-label', title: 'Sets the circle to the clearance hole for that screw' }, 'Screw'), sizes),
      segmented([[false, 'Plain'], [true, 'Countersunk', 'Widened at the face for a flat-headed screw']], () => screwSunk, (sunk) => {
        setScrewSunk(sunk);
        resync();
      }));
    // The thread's sizes are those of the form chosen: PanPhy3D's (holeThread) or ISO (holeIso).
    const keepThread = (name) => (value) => {
      (holeIso.on ? holeIso : holeThread)[name] = value;
      resync();
    };
    const width = numField({ label: 'Thread width', min: 0.2, max: 20, title: 'Measured along the axis', get: () => holeThread.wire, set: keepThread('wire') });
    const sizeList = isoSizes(() => k().profile.r * 2, () => holeIso.pitch, (name, dia, pitch) => {
      holeIso.pitch = pitch;
      if (!still()) edit(() => ({ r: dia / 2 }));
      resync();
    });
    const thread = h('div', { class: 'hole-thread' },
      threadForm(() => holeIso.on, (on) => {
        holeIso.on = on;
        // The pitch of the metric size nearest the circle.
        if (on) holeIso.pitch = isoNearest(k().profile.r * 2)[2];
        resync();
      }),
      sizeList,
      numField({ label: 'Pitch', min: 0.2, max: 20, title: 'How far the thread rises in one turn', get: () => (holeIso.on ? holeIso.pitch : holeThread.pitch), set: keepThread('pitch') }),
      width,
      numField({ label: 'Clearance', min: 0, max: 2, title: 'The gap left round a rod or bolt of the same thread; 0.2 mm suits most printers',
        get: () => (holeIso.on ? holeIso.clear : holeThread.clear), set: keepThread('clear') }));
    // A threaded hole is cut alone, or with the rod that fits it made beside the object.
    const withRod = segmented([[false, 'Hole only'], [true, 'Hole and rod', 'Also makes the threaded rod that fits it, beside the object']], () => holeWithRod, (on) => {
      setHoleWithRod(on);
      resync();
    });
    syncs.push(() => {
      const threaded = holeThreaded;
      const fits = screwFor(k());
      screw.hidden = threaded;
      thread.hidden = !threaded;
      withRod.hidden = !threaded;
      go.textContent = threaded ? 'Make' : 'Make the hole';
      sizeList.hidden = !holeIso.on;
      width.hidden = holeIso.on;
      sizes.value = fits ? fits[0] : '';
      sizes.disabled = still();
      go.disabled = still() || (threaded ? Boolean(threadTrouble(k())) : !fits);
      go.title = threaded ? threadTrouble(k()) || '' : '';
    });
    cards.push(card('Hole',
      segmented([[false, 'Screw', 'A hole for a screw to pass through'], [true, 'Threaded', "A thread for a rod or bolt of the circle's diameter"]], () => holeThreaded, (threaded) => {
        setHoleThreaded(threaded);
        resync();
      }),
      screw, thread,
      withRod,
      h('div', { class: 'hole-go' }, go)));
  }
  return cards;
}

// Every object, each a button that selects it (one inside another cannot be tapped), with what
// would stop it printing as placed, and an eye and a padlock that hide and lock it: a hidden or
// locked object cannot be tapped, so it is brought back from here. The objects of a group are
// listed under it; the group's own row selects, hides and locks them together. The list stays
// under whatever is selected, so that with Select several or Shift an object can be added or
// taken out from here too. Hidden on an empty bed.
// The Objects and Measurements lists show their first rows and fold the rest away under a fade,
// with an arrow to unfold them, which is then Show fewer in the heading, pinned while the list scrolls, so a
// long list folds again from anywhere in it; a row reached by the keyboard unfolds them too. Each stays as it
// was left while the app is open (open: { on }). rowsOf: the rows that count, which stand in
// order; total: how many things the list holds, and noun what they are; changed: called when the
// list is unfolded or folded, before it is measured, by a list that makes only the rows that show.
const FOLDED_ROWS = 5;
const objectsOpen = { on: false };
const rulersOpen = { on: false };
function foldedCard(title, list, rowsOf, open, total, noun, changed = () => {}) {
  const wrap = h('div', { class: 'obj-fold' }, list);
  const more = h('button', { type: 'button', class: 'obj-more', html: icon('chevron') }, h('span', { class: 'obj-fewer' }, 'Show fewer'));
  const head = h('div', { class: 'fold-head' }, h('h3', { class: 'icard-label' }, title));
  const section = card(null, head, wrap, more);
  const fold = () => {
    const all = rowsOf();
    const extra = all.length > FOLDED_ROWS;
    const folded = extra && !open.on;
    more.hidden = !extra;
    const label = folded ? `Show all ${total()} ${noun}` : `Show fewer ${noun}`;
    more.setAttribute('aria-expanded', String(!folded));
    more.setAttribute('aria-label', label);
    more.title = label;
    const unfolded = extra && !folded;
    head.classList.toggle('is-open', unfolded);
    const place = unfolded ? head : section;
    if (more.parentNode !== place) {
      const focused = document.activeElement === more;
      place.append(more);
      if (focused) more.focus({ preventScroll: true });
    }
    wrap.classList.toggle('is-folded', folded);
    const cut = folded ? all[FOLDED_ROWS].getBoundingClientRect().top - list.getBoundingClientRect().top : 0;
    wrap.style.maxHeight = cut > 0 ? `${cut}px` : '';
  };
  more.addEventListener('click', () => {
    open.on = !open.on;
    changed();
    fold();
    if (!open.on) section.scrollIntoView({ block: 'nearest' });
  });
  wrap.addEventListener('focusin', (event) => {
    if (open.on || !wrap.classList.contains('is-folded')) return;
    if (rowsOf().slice(FOLDED_ROWS).some((row) => row.contains(event.target))) {
      open.on = true;
      changed();
      fold();
    }
  });
  // The rows are measured once they are laid out: the Inspector can be hidden when they are made.
  new ResizeObserver(() => fold()).observe(section);
  return { section, fold };
}

function objectsCard() {
  const list = h('ul', { class: 'issue-list' });
  // Each row is an object or a group's heading; only those past the first few are folded away.
  const rows = () => [...list.querySelectorAll('.obj-row, .obj-members > li')];
  // Folded, only the rows that show are made: a grid of copies has hundreds, and every change of
  // the model or the selection made them all again.
  const { section, fold } = foldedCard('Objects', list, rows, objectsOpen, () => state.doc.bodies.length, 'objects', () => sync(true));
  section.classList.add('is-objects');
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
  const sync = (anyway) => {
    if (anyway !== true && doc === state.doc && selection === state.sel) return;
    doc = state.doc;
    selection = state.sel;
    const issues = printIssues();
    const chosen = new Set(selectedIds());
    section.hidden = !state.doc.bodies.length;
    const row = (b) => {
      const found = issues.get(b.id) || [];
      const button = h('button', { type: 'button', class: 'issue', 'aria-pressed': String(chosen.has(b.id)), disabled: !O.isFree(b) }, h('span', { class: 'multi-dot', style: `--c:${b.color}` }), h('span', { class: 'issue-name' }, b.name), ...found.map((one) => h('span', { class: 'issue-text' }, problemText(one))));
      button.addEventListener('click', (event) => pick([b.id], event));
      return button;
    };
    // One row more than show folded, so the fold knows there are more and where to cut.
    let room = objectsOpen.on ? Infinity : FOLDED_ROWS + 1;
    const items = [];
    for (const { group, bodies } of O.listRows(state.doc)) {
      if (room <= 0) break;
      const [first] = bodies;
      const markClass = `${first.hidden ? ' is-hidden' : ''}${first.locked ? ' is-locked' : ''}`;
      if (!group) {
        items.push(h('li', { class: `obj-row${markClass}` }, row(first), ...marks(first, first.name)));
        room -= 1;
        continue;
      }
      const ids = bodies.map((b) => b.id);
      const name = `Group ${group}`; // by its number, which it keeps while it lasts, as an object keeps its name
      const head = h('button', { type: 'button', class: 'issue obj-group-name', 'aria-pressed': String(ids.every((id) => chosen.has(id))), disabled: !O.isFree(first), html: icon('group') }, h('span', { class: 'issue-name' }, name));
      head.addEventListener('click', (event) => pick(ids, event));
      const members = bodies.slice(0, Math.max(0, room - 1)); // the heading is a row too
      room -= 1 + members.length;
      items.push(h('li', { class: `obj-group${markClass}` }, h('div', { class: 'obj-row' }, head, ...marks(first, name)),
        h('ul', { class: 'issue-list obj-members' }, ...members.map((b) => h('li', {}, row(b))))));
    }
    refill(list, items);
    fold();
  };
  syncs.push(sync);
  sync();
  return section;
}

// Every measurement made, as the Objects list lists objects: each a button that selects it, with
// an eye that hides it. A hidden measurement cannot be tapped, so it is brought back from here; one
// on a hidden object is listed as hidden with it. Hidden while there are none. The list is
// brought up to date whenever the measurements are drawn (syncRulerCard, from showRuler).
let rulerCardSync = null;
export const syncRulerCard = () => rulerCardSync && rulerCardSync();
function measurementsCard() {
  const list = h('ul', { class: 'issue-list' });
  const rows = () => [...list.children];
  const { section, fold } = foldedCard('Measurements', list, rows, rulersOpen, () => rows().length, 'measurements');
  section.classList.add('is-measurements');
  let shown = '';
  const sync = () => {
    const all = rulerRows();
    const name = `${state.rulerSel} ${all.map((r) => `${r.id}:${r.hidden}:${r.withHidden}:${r.stale}:${r.name}:${r.value}`).join()}`;
    if (name === shown) return;
    shown = name;
    section.hidden = !all.length;
    refill(list, all.map((r) => {
      const away = r.hidden || r.withHidden;
      const button = h('button', { type: 'button', class: 'issue', 'aria-pressed': String(state.rulerSel === r.id), disabled: away },
        h('span', { class: 'multi-dot', style: `--c:${r.color}` }), h('span', { class: 'issue-name' }, r.name, ' ', h('span', { class: 'meas-value' }, r.value)));
      button.addEventListener('click', () => selectRuler(r.id));
      const label = `${r.name} ${r.value}`;
      const eye = h('button', { type: 'button', class: 'obj-mark', 'aria-pressed': String(r.hidden), 'aria-label': `${r.hidden ? 'Show' : 'Hide'} ${label}`, title: r.hidden ? 'Show' : 'Hide', html: icon(r.hidden ? 'eyeOff' : 'eye') });
      eye.addEventListener('click', () => setRulerHidden(r.id, !r.hidden));
      const row = h('li', { class: `obj-row is-single${away ? ' is-hidden' : ''}` }, button, eye);
      if (r.withHidden && !r.hidden) row.title = 'Hidden with its object';
      // Its label on the model says so too, but takes no pointer, so its tooltip is never seen.
      else if (r.stale && !away) button.title = `The object has changed here: with the ${r.name === 'Angle' ? 'Angle' : 'Measurement'} tool, drag the faint end to measure again`;
      return row;
    }));
    fold();
  };
  rulerCardSync = sync;
  syncs.push(sync);
  sync();
  return section;
}

// Shows the hidden objects on the canvas for a moment, and marks their rows in the Objects list if
// the Inspector is open. The view moves only if the middle of one of them is out of sight.
export function flashHidden() {
  const hidden = state.doc.bodies.filter((b) => b.hidden);
  if (!hidden.length) return;
  const { w, h: high } = view.size;
  const inSight = ({ x, y, behind }) => !behind && x > 0 && x < w && y > 0 && y < high;
  if (!hidden.every((b) => inSight(view.toScreen(centerOf([b.id]))))) view.fit(G.unionBox([boxOf(hidden.map((b) => b.id)), modelBox()].filter(Boolean)));
  view.flash(hidden.map((b) => ({ color: b.color, payload: meshOf(b), soft: Boolean(b.mesh) })));
  const body = $('inspector-body');
  const objects = body.querySelector('.is-objects');
  const rows = objects ? [...objects.querySelectorAll('.is-hidden')] : [];
  if (!rows.length || $('btn-show-inspector').getAttribute('aria-expanded') !== 'true') return;
  if (objects.querySelector('.obj-fold.is-folded')) objects.querySelector('.obj-more').click(); // none of them stays folded away
  const [at, room] = [rows[0].getBoundingClientRect(), body.getBoundingClientRect()];
  if (at.top < room.top || at.bottom > room.bottom) body.scrollTop += (at.top + at.bottom - room.top - room.bottom) / 2;
  for (const row of rows) {
    row.classList.remove('is-found');
    void row.offsetWidth; // so that another tap starts it again
    row.classList.add('is-found');
  }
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
export function groupButton(only = null) {
  const ids = selectedIds();
  const action = O.groupAction(state.doc, ids);
  if (!action || (only && only !== action)) return undefined;
  return run(async () => {
    endLive();
    setDoc(action === 'group' ? O.grouped(state.doc, ids, lastGroup()) : O.ungrouped(state.doc, ids));
  });
}

// The Group button reads Ungroup while the selection is a group, or part of one.
export function syncGroupButton(ids) {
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

export function renderInspector() {
  const s = state.sel;
  let key = s.type;
  // A coil's wire shape is in the key too, since a shaped wire's size is labeled differently.
  if (s.type === 'bodies') {
    const prim = s.ids.length === 1 && body(s.ids[0]).prim;
    // What the primitive now is (a cone, a frustum, a threaded rod) names the card, so a change redraws it.
    key += `:${s.ids.join(',')}:${prim ? `${prim.kind}:${shapeOf(prim)}` : s.ids.length === 1 && cylinderOf(body(s.ids[0])) ? 'post' : ''}${prim && prim.kind === 'coil' ? `:${prim.p.shape || 'round'}` : ''}${prim && prim.kind === 'sweep' ? `:${chosenOf(prim.p).section}` : ''}${prim && prim.p.only ? `:${Object.keys(prim.p.only).length}` : ''}`;
  }
  else if (s.type === 'face') key += `:${s.bodyId}:${s.face}:${Boolean(s.dome)}${pickedFace()?.low ? `:${pickedFace().face}` : ''}`;
  else if (s.type === 'edges') key += `:${s.bodyId}:${s.edges.join(',')}`;
  else if (s.type === 'corners') key += `:${s.bodyId}:${s.pts.length}:${cornerPartNames()[0][0]}`;
  else if (s.type === 'sketches') key += `:${s.ids.join(',')}`;
  else if (s.type === 'sketch') {
    const k = activeSketch();
    if (k) key += `:${s.id}:${G.profileShape(k.profile)}:${Boolean(k.wall)}:${k.host}:${Boolean(k.axis)}`;
  }
  if (state.sweepBoard) key += ':board';
  if (s.type === 'bodies' && mateShown()) key += ':mate';
  // A length that can be typed has a card of its own while its measurement is selected.
  if (s.type === 'none' && state.rulerSel != null && rulerMove(savedRuler(state.rulerSel))) key += `:ruler${state.rulerSel}`;
  if (key === inspectorKey) {
    for (const sync of syncs) sync();
    return;
  }
  setInspectorKey(key);
  setSyncs([]);
  // The model is out of sight while a sweep's section is drawn, and so is the list of its objects.
  rulerCardSync = null;
  // A row of the Objects or Measurements list that was pressed with the keyboard keeps the focus,
  // though the lists are made anew with the cards above them (see refill).
  const at = document.activeElement;
  const list = at?.closest?.('.is-objects, .is-measurements');
  const place = list && { card: list.classList.contains('is-objects') ? '.is-objects' : '.is-measurements', at: [...list.querySelectorAll('button')].indexOf(at) };
  $('inspector-body').replaceChildren(...inspectorCards(), ...(state.sweepBoard ? [] : [objectsCard(), measurementsCard()]));
  for (const sync of syncs) sync();
  if (place) {
    const now = [...document.querySelectorAll(`#inspector-body ${place.card} button`)];
    [...now.slice(Math.min(place.at, now.length - 1)), ...now.slice(0, place.at).reverse()].find((one) => !one.disabled && !one.hidden)?.focus({ preventScroll: true });
  }
}
