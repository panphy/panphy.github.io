/* PanPhy3D app: choosing a tool, the Revolve board, and what a tap selects. One of the app's
   parts, which run in the order js/app.js lists. */
import './app-import.js?v=20261227b';
import * as THREE from 'three';
import * as G from './geom.js?v=20261227b';
import * as O from './objects.js?v=20261227b';
import {
  FACE_HINTS, MEASURE_TOOLS, MESSAGES, NONE, TOOL_TILES, V, body, cornerLists, kernel, lineSketch, makeTool, meshOf, payloads, selectedIds, selectedSketches, isPart,
  faceHints, setFaceHints, sketchOf, sketchSel, state, toast, view
} from './app-state.js?v=20261227b';
import { leaveBoard, refresh, select, showBodies } from './app-document.js?v=20261227b';
import { shownCorners, shownPlane, updateHandles } from './app-knobs.js?v=20261227b';
import { dropGaps, dropDrag, partAt, renderDims } from './app-values.js?v=20261227b';
import { endLive } from './app-live.js?v=20261227b';
import { landingSpot, mateTap } from './app-commands.js?v=20261227b';
import { MESH_TEXT } from './app-import.js?v=20261227b';
import { dropStrokes, keepOutline, polyTap, showUpright } from './app-draw.js?v=20261227b';
import { setHoverKey } from './app-gestures.js?v=20261227b';
import {
  clearRuler, rulerAt, rulerEndAt, rulerGripAt, rulerLabelAt, rulerTap, selectRuler, showRuler
} from './app-ruler.js?v=20261227b';
import { closePeek, noteTarget, openNote } from './app-notes.js?v=20261227b';
import { openHollowPad, syncCut } from './app-panels.js?v=20261227b';
import { liveValue, openOffsetPad } from './app-inspector.js?v=20261227b';
import { updateChrome } from './app-chrome.js?v=20261227b';
import { closeMenus } from './app-wiring.js?v=20261227b';

// ---------- Tools ----------

// resume: 'revolve' to keep Revolve on with no tool drawing on its board, as after a shape is
// drawn there (see makeTool in app-state.js).
export function setTool(tool, redraw = true, resume = null) {
  const was = state.tool;
  keepOutline();
  state.tool = tool;
  state.resume = resume;
  if (tool !== 'line') state.lineShape = null;
  // Face to face put away before its second face was tapped.
  if (tool !== 'pick-mate' && state.mate && !state.mate.base) state.mate = null;
  // A measurement not finished is let go with its tool; those made stay.
  if (tool !== was && state.ruler) clearRuler();
  if (tool !== 'select' && !MEASURE_TOOLS.includes(tool)) state.rulerSel = null;
  if (tool !== 'select' && state.cut) syncCut(); // a cut being set up is put away
  state.gapsHeld = null; // the gaps of a drag give way to any tool
  dropDrag(); // and so does the value of a turn or a move
  syncBoards();
  state.poly = null;
  view.setDraft(null);
  view.setHover(null);
  setHoverKey('');
  if (redraw) {
    updateHandles();
    // The sizes beside what is selected are the Select tool's, as its handles are.
    renderDims();
    updateChrome();
  }
}

// Where the Revolve board stands, if it should be up: [x, y] of its axis. It is up while Revolve
// is on, drawing on it or not, and while a drawing beside its axis is selected, so that the drawing can be
// sized, combined with another and revolved where it was drawn. A new axis stands where a new
// solid would land, but in front of everything on the bed, so nothing hides the board.
let revolveSpot = null; // where it stood for an outline that is being brought back (outlineBack)
export const setRevolveSpot = (at) => (revolveSpot = at);
function boardSpot() {
  if (revolveSpot) return revolveSpot;
  const k = selectedSketches().map(sketchOf).find((one) => one && one.axis);
  if (k) return [k.plane.o[0], k.plane.o[1]];
  if (makeTool() !== 'revolve') return null;
  if (state.revolve) return state.revolve.at;
  const [x, y] = landingSpot();
  const front = Math.min(y, ...O.shownBodies(state.doc).map((b) => meshOf(b).bbox[1] - 15));
  return [x, Math.max(-state.doc.bed.d / 2, G.snapTo(front, 5))];
}

// Puts the upright boards up or away to match the tool and the selection. A board turns the view
// to face it. Leaving it goes back to the view the model was seen from before; going from one
// board to another keeps that view.
export function syncBoards() {
  const had = state.revolve || state.upright || state.sweepBoard;
  const back = had ? had.back : view.pose();
  // The board for a sweep's section stays up while shapes are drawn on it and selected. Any other
  // tool puts it away, with what is on it.
  if (state.sweepBoard && !['section', 'select'].includes(state.tool)) {
    leaveBoard();
    showBodies(); // the model, left out while the section was drawn, is back
  }
  const at = boardSpot();
  // The Revolve board coming up for a drawing selected lets go of a plane left up after drawing:
  // the two boards are never up at once.
  if (at && !state.revolve && state.upright?.kept) {
    state.drawOn = null;
    delete state.upright.kept;
  }
  if (state.revolve && !(at && at[0] === state.revolve.at[0] && at[1] === state.revolve.at[1])) {
    view.setBoard(null);
    state.revolve = null;
  }
  showUpright(back);
  if (at && !state.revolve) {
    state.revolve = { at, plane: { o: [at[0], at[1], 0], x: [1, 0, 0], n: [0, -1, 0] }, back };
    view.faceOn(showBoard());
  }
  // The tool chosen to draw on the board lasts only while it draws there.
  if (state.revolve && state.tool !== 'revolve') delete state.revolve.shape;
  if (had && !state.revolve && !state.upright && !state.sweepBoard) view.look(back);
}

// The Revolve board, across the axis: a square the size of the bed, half of it each side of the
// axis. Returns the box it fills.
export const revolveHalf = () => Math.max(state.doc.bed.w, state.doc.bed.d) / 2;
export function showBoard() {
  const [x, y] = state.revolve.at;
  const half = revolveHalf();
  view.setBoard({ at: [x, y], half, height: half * 2 });
  return [x - half, y, 0, x + half, y, half * 2];
}

// The Revolve board is drawn on as the Bed, Front or Side plane is: Revolve puts it up drawing by
// hand (the tool `revolve`, with no state.revolve.shape: an outline beside the axis), and once a
// shape is drawn the tool is put down (addSketch), leaving Revolve on (the Select tool, with
// resume 'revolve'). A Draw tile then draws on it again (the tool is `revolve` meanwhile, and
// state.revolve.shape the one chosen; none for Freehand). Revolve, at the top of the view, makes
// solids of all its drawings (revolveAll).
// The same goes for the board a sweep's section is drawn on (state.sweepBoard, the tool `section`),
// where Freehand is the board's own way of drawing (boardTile).
export const BOARD_SHAPES = ['rect', 'circle', 'ellipse', 'poly'];
// A Draw tile tapped while the board for a sweep's section is up: its tool draws on the board,
// and the tile that is on puts its tool down, as anywhere.
export function boardTile(kind) {
  const shape = kind === 'free' ? null : kind;
  const on = state.tool === 'section' && (state.sweepBoard.shape || null) === shape;
  state.sel = NONE;
  state.sweepBoard.shape = shape;
  setTool(on ? 'select' : 'section', false);
}
// The board whose own tool is on, if one is.
const toolBoard = () => (state.tool === 'revolve' ? state.revolve : state.tool === 'section' ? state.sweepBoard : null);
// Sweep draws its line by hand, or as the outline of a Draw tile's shape (LINE_SHAPES): see lineTile.
export const drawTool = () => (toolBoard() && toolBoard().shape) || (state.tool === 'line' && state.lineShape) || state.tool;

// The Draw tiles whose shapes Sweep can take for a line, closed round their outline.
export const LINE_SHAPES = ['rect', 'circle', 'ellipse'];
// One of those tiles tapped while Sweep is on: the line is drawn as that shape (G.lineOf), and
// the tile that is lit puts its shape down, back to drawing the line by hand. Sweep stays on.
export function lineTile(kind) {
  keepOutline();
  state.lineShape = state.lineShape === kind ? null : kind;
  state.sel = NONE;
  state.poly = null;
  dropStrokes();
  view.setDraft(null);
}

// Custom, in a Sweep card: a board stands across the line where the sweep begins, the view turns
// to face it, and what is drawn on it is the shape of the section. The board is solid, and the
// model and the bed are left out of the view while it is up, so there is nothing but the board to
// read; the view keeps the board's own up upward, however the line's plane stands.
// The board is a place to work: the Draw tiles draw on it (the tool is `section` meanwhile;
// Freehand is its own way of drawing, as Revolve's board has), and what is drawn stays there as
// drawings, to be sized, moved and combined like any others (the tool is `select` then), until
// the tick takes it for the section (useSection in app-commands.js) or the board is put away
// (closeBoard). The drawings are in the document meanwhile, with their own undo steps, and leave
// it with the board (leaveBoard in app-document.js).
// What the section is for is kept with the board (target: { line: a drawing's id }, { body: a
// sweep's id } or { edgesOf: an object's id, edges }), since nothing of the model is selected
// while it is up. Along edges, the board stands where the kernel's sweep
// begins (edgeStart), its right the section's outside, its up the section's up.
const SECTION_HALF = 30; // millimeters from the middle of the board to its sides
export async function sectionBoard(edgeTarget = null) {
  if (state.sweepBoard) return void closeBoard();
  endLive();
  if (edgeTarget) {
    const b = body(edgeTarget.edgesOf);
    if (!b) return undefined;
    let plane;
    try {
      plane = await kernel.call('edgeStart', { key: b.key, edges: edgeTarget.edges });
    } catch (error) {
      return void toast(MESSAGES[error.message] || 'A section cannot be drawn for these edges.');
    }
    // Still as it was when asked.
    if (state.sweepBoard || body(b.id)?.key !== b.key) return undefined;
    return void putBoard(plane, edgeTarget);
  }
  const line = lineSketch();
  const [id] = selectedIds();
  const b = !line && selectedIds().length === 1 ? body(id) : null;
  const swept = b && b.prim && b.prim.kind === 'sweep' && b.prim.p.path.profile.kind === 'line' ? b : null;
  if (!line && !swept) return undefined;
  // A sweep's line is where its matrix puts the plane it was drawn on.
  const m = swept && new THREE.Matrix4().fromArray(swept.prim.m);
  const plane = line ? line.plane : { o: new THREE.Vector3().setFromMatrixPosition(m).toArray(), x: new THREE.Vector3().setFromMatrixColumn(m, 0).normalize().toArray(), n: new THREE.Vector3().setFromMatrixColumn(m, 2).normalize().toArray() };
  if (swept && m.determinant() < 0) return void toast('A mirrored sweep keeps the section it has.');
  const profile = line ? line.profile : swept.prim.p.path.profile;
  putBoard(G.sectionPlane(profile, plane), line ? { line: line.id } : { body: swept.id });
  return undefined;
}
function putBoard(plane, target) {
  state.sweepBoard = { plane, half: SECTION_HALF, target, back: view.pose(), from: state.doc, later: state.history[state.at + 1], old: new Set(state.doc.sketches.map((k) => k.id)) };
  state.sel = NONE;
  setTool('section');
  view.setBoard(state.sweepBoard);
  view.faceBoard(state.sweepBoard);
}

// The board is put away with nothing taken from it: the line, or the sweep, it was for is
// selected again, as it was.
export function closeBoard() {
  endLive();
  const board = leaveBoard();
  if (!board) return;
  const { line, body: swept, edgesOf, edges } = board.target;
  const owner = body(edgesOf ?? swept);
  if (line != null && sketchOf(line)) state.sel = { type: 'sketch', id: line };
  else if (edgesOf != null && owner) state.sel = { type: 'edges', bodyId: owner.id, key: owner.key, edges, chamfer: false, frame: G.edgeFrame(meshOf(owner), edges[edges.length - 1]) };
  else state.sel = owner ? { type: 'bodies', ids: [owner.id] } : NONE;
  setTool('select', false);
  view.look(board.back);
  refresh();
}

// ---------- Corners ----------

// The corners of an object that can move, once the kernel has listed them for its shape: null
// until then, and the list is asked for. A shape made by moving corners comes with its list. An
// imported mesh offers none, nor does a Part (isPart): merged with another solid first, it does.
// Where the kernel could not say, it is asked again a little later.
const CORNERS_RETRY = 2000; // ms
function cornersOf(b) {
  if (!b || b.mesh || isPart(b)) return null;
  const key = b.key;
  if (cornerLists.has(key)) return cornerLists.get(key);
  const given = payloads.get(key)?.corners;
  if (given) return given;
  cornerLists.set(key, null);
  kernel.call('corners', { key }).then((list) => {
    // Not for a shape let go meanwhile (collect in app-kernel.js).
    if (!cornerLists.has(key)) return;
    cornerLists.set(key, list);
    setHoverKey('');
    showCornerHints();
  }, () => setTimeout(() => cornerLists.delete(key), CORNERS_RETRY));
  return null;
}

// The corner of object id nearest (x, y) on the screen, within reach and in sight, or null.
const CORNER_REACH = { touch: 30, mouse: 16 }; // CSS pixels: wider than an edge's, since a corner wins over the edges that meet there
const CORNER_SHARE = 0.4; // of the way to the nearest other corner on the screen, at most
function cornerAt(x, y, id, touch) {
  const b = body(id);
  const list = cornersOf(b);
  if (!list || !list.length) return null;
  const most = touch ? CORNER_REACH.touch : CORNER_REACH.mouse;
  const eye = view.camera.position;
  const spots = list.map((p) => view.toScreen(V(p)));
  let best = null;
  list.forEach((p, i) => {
    const at = spots[i];
    const off = Math.hypot(at.x - x, at.y - y);
    if (off > most || (best && off >= best.off)) return;
    // Where corners crowd on the screen (a small object, far off), each reaches less, leaving room
    // to tap the faces and edges between them; a lone point keeps the whole reach.
    const gap = Math.min(...spots.map((q, j) => (j === i ? Infinity : Math.hypot(q.x - at.x, q.y - at.y))));
    if (off > Math.min(most, CORNER_SHARE * gap)) return;
    // Behind the object, or another, it cannot be tapped.
    const hit = view.pick(at.x, at.y);
    const far = V(p).distanceTo(eye);
    if (hit && hit.distance < far - Math.max(0.3, far * 2e-3)) return;
    best = { p, off };
  });
  return best && best.p;
}

// The movable corners of the object in focus are marked faintly, as long as there are few enough
// to make out. While a live operation builds its steps (a face pulled, an edge rounded or
// corners moved by a drag), the solid changes at each one: its corners are
// marked, and asked of the kernel, only once it has rested a moment, not for every step.
const CORNER_HINTS = 80;
const HINTS_REST = 250; // ms
let hintsLater = 0;
export function showCornerHints() {
  clearTimeout(hintsLater);
  const s = state.sel;
  const focus = state.tool !== 'select' ? null
    : s.type === 'bodies' && s.ids.length === 1 ? s.ids[0] : ['face', 'edges', 'corners'].includes(s.type) ? s.bodyId : null;
  // While a preview stands in for the solid (a slow drag), its corners are not where the list has
  // them; and a drag's solids come and go too fast to list them for.
  if (focus != null && (state.live?.steps.busy || state.live?.steps.preview != null || state.live?.dragging)) {
    view.setCornerHints(null);
    hintsLater = setTimeout(showCornerHints, HINTS_REST);
    return;
  }
  const list = focus != null ? cornersOf(body(focus)) : null;
  view.setCornerHints(list && list.length <= CORNER_HINTS ? list : null, focus);
}

const samePoint = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-5;
// The selection of corners pts of object b, or of the object where there are none.
// plane: the plane they slide across (G.planeWith).
// The plane is shown as far each way as half says: set from the object when its first corner is
// selected, grown to hold every corner selected (G.planeCover), and kept while those corners stay
// selected, however they move. Worked out from the object as it was at each step, it grew and
// shrank as a corner was dragged out and back; the corners move together, so they stay on it.
const planeHalf = (b) => {
  const box = meshOf(b).bbox;
  return Math.max(10, 0.65 * Math.max(box[3] - box[0], box[4] - box[1], box[5] - box[2]));
};
function cornerSel(b, pts, plane, half = plane?.half) {
  if (!pts.length || !plane) return { type: 'bodies', ids: [b.id] };
  return { type: 'corners', bodyId: b.id, key: b.key, pts, plane: { ...plane, half: Math.max(half ?? planeHalf(b), G.planeCover(plane, pts)) } };
}

// The selected corner under (x, y), or null.
export function selectedCornerAt(x, y, touch) {
  const s = state.sel;
  // While a cut is set up its plane alone is dragged, though the corners stay selected.
  if (s.type !== 'corners' || state.cut) return null;
  // Where they are shown: moved, while a move of them is open.
  const p = cornerAt(x, y, s.bodyId, touch);
  return p && shownCorners().find((q) => samePoint(p, q)) ? p : null;
}

// Whether (x, y) is on the square the selected corners' plane is shown as, or just off it: a drag
// anywhere on it slides them, since a corner close to others or to an edge is hard to take hold of.
export function onCornerPlane(x, y, touch) {
  if (state.sel.type !== 'corners' || state.cut) return false;
  const plane = shownPlane();
  if (!plane) return false;
  const { o, n, u, v } = plane;
  const p = view.planePoint(x, y, V(o), V(n));
  if (!p) return false;
  const reach = view.cornerPlaneHalf() + (touch ? 10 : 3) * view.wpp(p);
  const d = p.sub(V(o));
  return Math.abs(d.dot(V(u))) <= reach && Math.abs(d.dot(V(v))) <= reach;
}

// What a tap at (x, y) would select. With one object in focus its faces and edges come first.
export function targetAt(x, y, touch, additive) {
  const s = state.sel;
  const hit = view.pick(x, y);
  // A locked object is in the way of what lies behind it, but is not selected, nor is a drawing on it.
  const locked = (id) => id != null && Boolean(body(id)?.locked);
  const drawn = view.pickSketch(x, y, touch ? 16 : 8);
  const sketch = drawn && !locked(sketchOf(drawn.id)?.host) ? drawn : null;
  if (hit && locked(hit.id) && !(sketch && sketch.distance < hit.distance - 0.1)) return { type: 'locked', id: hit.id };
  const focus = additive ? null : s.type === 'bodies' && s.ids.length === 1 ? s.ids[0] : s.type === 'face' || s.type === 'edges' || s.type === 'corners' ? s.bodyId : null;
  // With edges selected, Select several or Shift adds an edge of that object too, as a plain tap does.
  // A mesh's faces and edges are its triangles: a tap on the selected mesh selects none of them.
  if (focus != null && hit && hit.id === focus && body(focus)?.mesh && !(sketch && sketch.distance < hit.distance)) return { type: 'mesh', id: focus };
  // A corner comes before the edges and faces that meet there; Select several or Shift adds one
  // to those selected, as a plain tap does.
  const cornered = focus ?? (s.type === 'corners' ? s.bodyId : null);
  const corner = cornered != null && !locked(cornered) && cornerAt(x, y, cornered, touch);
  if (corner && !(sketch && sketch.distance < V(corner).distanceTo(view.camera.position) - 0.1)) return { type: 'corner', id: cornered, p: corner };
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

// The first few taps that select one object say that another selects a face, until one has.
function tellFaces(additive) {
  const s = state.sel;
  state.faceHint = null;
  if (['face', 'edges', 'corners'].includes(s.type)) return setFaceHints(FACE_HINTS);
  if (additive || s.type !== 'bodies' || s.ids.length !== 1 || body(s.ids[0]).mesh || faceHints >= FACE_HINTS) return undefined;
  state.faceHint = { doc: state.doc, id: s.ids[0] };
  return setFaceHints(faceHints + 1);
}

// shift: whether the tap adds to what is selected, as Select several does; null for one that selects
// alone even so (the menu of a right-click).
export function tap(pos, touch, shift, finger = false) {
  // The gaps of a drag go with a tap on the model, and the sizes come back; so does the value of a turn or a move.
  dropGaps();
  dropDrag();
  closePeek();
  // A tap just after corners were dragged waits for the move to land, or the solid it lands as
  // would take the next corner tapped away from it.
  const moving = state.live?.kind === 'corners' && state.live.finishing;
  if (moving) return void moving.then(() => tap(pos, touch, shift, finger));
  // A finger tap places no corner and no Ruler point when drawing is for the Pencil only.
  if (finger && [...TOOL_TILES, 'section'].includes(drawTool())) return undefined;
  if (['line', 'poly', 'free', 'revolve', 'section'].includes(drawTool())) return polyTap(pos, touch);
  // A tap on a measurement's line or label selects it, and with the Select tool so does one on an
  // end. With the Measurement or Angle tool, a tap on an end starts a new measurement there (a drag
  // moves the end).
  // Adding to a selection, with Select several or Shift, passes over measurements: they cannot join it.
  const adding = state.tool === 'select' && shift !== null && (shift || state.multi);
  const measuring = MEASURE_TOOLS.includes(state.tool);
  if ((state.tool === 'select' || (measuring && !state.ruler)) && !state.cut && !adding) {
    const r = state.tool === 'select' ? rulerGripAt(pos, touch) || rulerAt(pos, touch) : rulerLabelAt(pos, touch) || (!rulerEndAt(pos, touch) && rulerAt(pos, touch));
    if (r) return void selectRuler(r.id);
    if (state.rulerSel != null) {
      state.rulerSel = null;
      showRuler();
      updateChrome();
    }
  }
  if (measuring) return finger ? undefined : rulerTap(pos, touch);
  if (state.tool === 'note') {
    const id = noteTarget(pos, touch);
    return id == null ? undefined : void openNote(id);
  }
  if (state.tool === 'pick-mate') return void mateTap(view.pick(pos.x, pos.y), view.pickSketch(pos.x, pos.y, touch ? 16 : 8));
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
  const additive = shift !== null && (shift || state.multi);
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
  if (target.type === 'corner') {
    const b = body(target.id);
    const had = s.type === 'corners' && s.bodyId === b.id && s.key === b.key ? s.pts : [];
    const removing = had.some((p) => samePoint(p, target.p));
    // Corners moved together slide across one plane, shown with them: level for the first, and
    // turned by its arcs as it is for the second; from the third on the one through them, fixed,
    // and one off it stays out.
    if (removing) {
      const left = had.filter((p) => !samePoint(p, target.p));
      state.sel = cornerSel(b, left, G.planeLeft(s.plane, left));
    } else {
      const plane = G.planeWith(had.length ? s.plane : null, had, target.p);
      if (!plane) return void toast(MESSAGES.CORNER_PLANE);
      state.sel = cornerSel(b, [...had, target.p], plane, had.length ? s.plane.half : undefined);
    }
  } else if (target.type === 'edge') {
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
    // Text round a round face is only ever selected alone: nothing that takes several drawings takes it.
    const had = selectedSketches();
    const alone = !additive || [target.id, ...had].some((id) => sketchOf(id)?.wrap);
    state.sel = sketchSel(alone ? [target.id] : had.includes(target.id) ? had.filter((id) => id !== target.id) : [...had, target.id]);
  } else if (target.type === 'mesh') {
    toast(`${body(target.id).name} ${MESH_TEXT}`);
  } else if (target.type === 'locked') {
    if (!additive && !state.revolve) state.sel = NONE;
    toast(`${body(target.id).name} is locked. Unlock it in the Objects list to change it.`);
  } else if (!shift) {
    // A tap on empty space selects nothing, with Select several on too, and closes any open menu.
    // While the Revolve board is up for a drawing selected, outside Revolve, the drawing stays
    // selected: without it the board would go, and the view would turn away. With Revolve on the
    // board stays anyway. Esc or the Revolve tile puts the board away.
    if (!state.revolve || state.resume) state.sel = NONE;
    closeMenus();
  }
  tellFaces(additive);
  refresh();
  return undefined;
}
