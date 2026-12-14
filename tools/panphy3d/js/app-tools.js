/* PanPhy3D app: choosing a tool, the Revolve board, and what a tap selects. One of the app's
   parts, which run in the order js/app.js lists. */
import './app-import.js?v=20261214i';
import * as THREE from 'three';
import * as G from './geom.js?v=20261214i';
import * as O from './objects.js?v=20261214i';
import {
  MEASURE_TOOLS, NONE, TOOL_TILES, body, lineSketch, makeTool, meshOf, payloads, revolveDrawings, selectedIds, selectedSketches,
  sketchOf, sketchSel, state, sweepLines, toast, view
} from './app-state.js?v=20261214i';
import { leaveBoard, refresh, select, showBodies } from './app-document.js?v=20261214i';
import { updateHandles } from './app-knobs.js?v=20261214i';
import { partAt } from './app-values.js?v=20261214i';
import { endLive } from './app-live.js?v=20261214i';
import { landingSpot, mateTap } from './app-commands.js?v=20261214i';
import { MESH_TEXT } from './app-import.js?v=20261214i';
import { canDrawAt, polyTap, showUpright } from './app-draw.js?v=20261214i';
import { setHoverKey } from './app-gestures.js?v=20261214i';
import {
  clearRuler, rulerAt, rulerEndAt, rulerGripAt, rulerTap, rulerToolOf, selectRuler, showRuler
} from './app-ruler.js?v=20261214i';
import { openHollowPad, syncCut } from './app-panels.js?v=20261214i';
import { liveValue, openOffsetPad } from './app-inspector.js?v=20261214i';
import { updateChrome } from './app-chrome.js?v=20261214i';
import { closeMenus } from './app-wiring.js?v=20261214i';

// ---------- Tools ----------

// resume: Revolve or Sweep (`line`), left for a moment to work on a drawing (resumeTool).
export function setTool(tool, redraw = true, resume = null) {
  const was = state.tool;
  state.tool = tool;
  state.resume = resume;
  // Face to face put away before its second face was tapped.
  if (tool !== 'pick-mate' && state.mate && !state.mate.base) state.mate = null;
  // A measurement not finished is let go with its tool; those made stay.
  if (tool !== was && state.ruler) clearRuler();
  if (tool !== 'select' && !MEASURE_TOOLS.includes(tool)) state.rulerSel = null;
  if (tool !== 'select' && state.cut) syncCut(); // a cut being set up is put away
  syncBoards();
  state.poly = null;
  view.setDraft(null);
  view.setHover(null);
  setHoverKey('');
  if (redraw) {
    updateHandles();
    updateChrome();
  }
}

// Where the Revolve board stands, if it should be up: [x, y] of its axis. It is up while the
// Revolve tool is on, and while a drawing beside its axis is selected, so that the drawing can be
// sized, combined with another and revolved where it was drawn. A new axis stands where a new
// solid would land, but in front of everything on the bed, so nothing hides the board.
function boardSpot() {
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
  // The shape tool chosen on the board lasts only while the Revolve tool is on.
  if (state.revolve && makeTool() !== 'revolve') delete state.revolve.shape;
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

// On the Revolve board the outline can be drawn with these tools too: the tool stays Revolve, and
// state.revolve.shape is the one chosen. Freehand is the board's own way of drawing (none chosen).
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
export const toolBoard = () => (state.tool === 'revolve' ? state.revolve : state.tool === 'section' ? state.sweepBoard : null);
export const drawTool = () => (toolBoard() && toolBoard().shape) || state.tool;
export function setBoardShape(kind) {
  const board = toolBoard();
  const before = board.shape || null;
  board.shape = before === kind ? null : kind;
  // An outline of corners carries over between Polygon and the board's own way of drawing.
  if ([before, board.shape].some((shape) => shape && shape !== 'poly')) {
    state.poly = null;
    view.setDraft(null);
  }
}

// Revolve and Sweep are places to draw: with either on, the tool stays on after each shape or line
// is made, to draw the next, until the Revolve or Sweep button makes solids of them all. A tap on
// a drawing there puts the tool down for a moment, with the drawing selected, to be sized, moved
// or combined with the Select tool's knobs and fields (setTool's resume); a tap or a drag where a
// drawing can begin then takes the tool up again (resumeTool), and draws.

// The drawing under a tap that Revolve or Sweep lets be selected: on the Revolve board, one of
// its drawings; with Sweep, any drawing not behind an object. Its id, or null.
function makeDrawingAt(pos, touch) {
  const hit = view.pickSketch(pos.x, pos.y, touch ? 16 : 8);
  if (!hit) return null;
  if (makeTool() === 'revolve') return revolveDrawings().some((k) => k.id === hit.id) ? hit.id : null;
  const front = view.pick(pos.x, pos.y);
  return front && front.distance < hit.distance - 0.1 ? null : hit.id;
}
// Puts the Revolve or Sweep tool down for a moment, with a drawing selected.
function pauseTool(id) {
  const tool = makeTool();
  endLive();
  state.sel = { type: 'sketch', id };
  setTool('select', false, tool);
  refresh();
}
// Takes up again the Revolve or Sweep tool put down for a moment, with nothing selected; returns
// whether there was one.
export function resumeTool() {
  const tool = state.resume;
  if (!tool) return false;
  endLive();
  state.sel = NONE;
  setTool(tool, false);
  refresh();
  return true;
}
// A press that may draw while Revolve or Sweep is put down: where a drawing can begin, the tool
// is taken up again, and whether it was is returned.
export const resumeAt = (pos) => Boolean(state.resume) && canDrawAt(pos) && resumeTool();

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
// What the section is for is kept with the board (target: { line: a drawing's id } or { body: a
// sweep's id }), since nothing of the model is selected while it is up. With Sweep on, it is the
// section every line is to be swept with (target: { choice: true }), and the board stands across
// the start of the line selected, or else of the first line drawn.
const SECTION_HALF = 30; // millimeters from the middle of the board to its sides
export function sectionBoard() {
  if (state.sweepBoard) return void closeBoard();
  endLive();
  const choosing = makeTool() === 'line';
  const line = lineSketch() || (choosing ? sweepLines()[0] : null);
  const [id] = selectedIds();
  const b = !line && selectedIds().length === 1 ? body(id) : null;
  const swept = b && b.prim && b.prim.kind === 'sweep' && b.prim.p.path.profile.kind === 'line' ? b : null;
  if (choosing && !line) return void toast('Draw a line first: its section is drawn across its start.');
  if (!line && !swept) return undefined;
  // A sweep's line is where its matrix puts the plane it was drawn on.
  const m = swept && new THREE.Matrix4().fromArray(swept.prim.m);
  const plane = line ? line.plane : { o: new THREE.Vector3().setFromMatrixPosition(m).toArray(), x: new THREE.Vector3().setFromMatrixColumn(m, 0).normalize().toArray(), n: new THREE.Vector3().setFromMatrixColumn(m, 2).normalize().toArray() };
  if (swept && m.determinant() < 0) return void toast('A mirrored sweep keeps the section it has.');
  const profile = line ? line.profile : swept.prim.p.path.profile;
  state.sweepBoard = { plane: G.sectionPlane(profile, plane), half: SECTION_HALF, target: choosing ? { choice: true } : line ? { line: line.id } : { body: swept.id }, back: view.pose(),
    from: state.doc, old: new Set(state.doc.sketches.map((k) => k.id)) };
  state.sel = NONE;
  setTool('section');
  view.setBoard(state.sweepBoard);
  view.faceBoard(state.sweepBoard);
  return undefined;
}

// The board is put away with nothing taken from it: the line, or the sweep, it was for is
// selected again, as it was. For Sweep's lines, Sweep is on again.
export function closeBoard() {
  endLive();
  const board = leaveBoard();
  if (!board) return;
  const { line, body: swept, choice } = board.target;
  state.sel = line != null && sketchOf(line) ? { type: 'sketch', id: line } : swept != null && body(swept) ? { type: 'bodies', ids: [swept] } : NONE;
  setTool(choice ? 'line' : 'select', false);
  view.look(board.back);
  refresh();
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
  const focus = additive ? null : s.type === 'bodies' && s.ids.length === 1 ? s.ids[0] : s.type === 'face' || s.type === 'edges' ? s.bodyId : null;
  // With edges selected, Select several or Shift adds an edge of that object too, as a plain tap does.
  // A mesh's faces and edges are its triangles: a tap on the selected mesh selects none of them.
  if (focus != null && hit && hit.id === focus && body(focus)?.mesh && !(sketch && sketch.distance < hit.distance)) return { type: 'mesh', id: focus };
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

export function tap(pos, touch, shift, finger = false) {
  // With Revolve or Sweep on and nothing half drawn, a tap on a drawing selects it.
  if ((state.tool === 'revolve' || state.tool === 'line') && !state.poly) {
    const id = makeDrawingAt(pos, touch);
    if (id != null) return void pauseTool(id);
  }
  // A finger tap places no corner and no Ruler point when drawing is for the Pencil only.
  if (finger && [...TOOL_TILES, 'section'].includes(drawTool())) return undefined;
  if (['line', 'poly', 'free', 'revolve', 'section'].includes(drawTool())) return polyTap(pos, touch);
  // A tap on a measurement's line or length selects it; with the Select tool, a tap on its length or
  // an end also takes up its tool, to adjust it. With the Measurement or Angle tool, a tap on an end
  // of one it made starts a new measurement there (a drag moves the end).
  // Adding to a selection, with Select several or Shift, passes over measurements: they cannot join it.
  const adding = state.tool === 'select' && (shift || state.multi);
  const measuring = MEASURE_TOOLS.includes(state.tool);
  if ((state.tool === 'select' || (measuring && !state.ruler)) && !state.cut && !adding) {
    const grip = state.tool === 'select' && rulerGripAt(pos, touch);
    if (grip) {
      setTool(rulerToolOf(grip));
      return void selectRuler(grip.id);
    }
    const r = !rulerEndAt(pos, touch) && rulerAt(pos, touch);
    if (r) return void selectRuler(r.id);
    if (state.rulerSel != null) {
      state.rulerSel = null;
      showRuler();
      updateChrome();
    }
  }
  if (measuring) return finger ? undefined : rulerTap(pos, touch);
  if (state.tool === 'pick-mate') return void mateTap(view.pick(pos.x, pos.y));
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
  const additive = shift || state.multi;
  // With Revolve or Sweep put down for a moment, a tap on another of its drawings selects that
  // one (or adds it, with Select several or Shift), and a tap anywhere else takes the tool up
  // again, and places a corner there, as the tool's own tap would. A finger that only selects
  // places none.
  const focused = state.sel.type === 'sketch' ? sketchOf(state.sel.id) : null;
  if (state.resume && makeDrawingAt(pos, touch) == null && !(focused && partAt(focused, pos) != null)) {
    resumeTool();
    if (!finger && ['poly', 'revolve', 'line'].includes(drawTool())) polyTap(pos, touch);
    return undefined;
  }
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
  if (target.type === 'edge') {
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
    const had = selectedSketches();
    state.sel = sketchSel(!additive ? [target.id] : had.includes(target.id) ? had.filter((id) => id !== target.id) : [...had, target.id]);
  } else if (target.type === 'mesh') {
    toast(`${body(target.id).name} ${MESH_TEXT}`);
  } else if (target.type === 'locked') {
    if (!additive && !state.revolve) state.sel = NONE;
    toast(`${body(target.id).name} is locked. Unlock it in the Objects list to change it.`);
  } else if (!shift) {
    // A tap on empty space selects nothing, with Select several on too, and closes any open menu.
    // While the Revolve board is up the drawing on it stays selected: without it the board would
    // go, and the view would turn away. Esc or the Revolve tile puts the board away.
    if (!state.revolve) state.sel = NONE;
    closeMenus();
  }
  refresh();
  return undefined;
}
