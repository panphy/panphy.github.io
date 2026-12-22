/* PanPhy3D app: the status line, the toolbar's state, the shapes rail and the view cube. One of
   the app's parts, which run in the order js/app.js lists. */
import './app-inspector.js?v=20261222e';
import * as THREE from 'three';
import * as G from './geom.js?v=20261222e';
import * as O from './objects.js?v=20261222e';
import { shapeArt } from './icons.js?v=20261222e';
import { problemSummary } from './beds.js?v=20261222e';
import {
  $, BOOL_OPS, DRAW_LIST, DRAW_TOOLS, FAMILY_STARTS, INTRO_KEY, MAKE_LIST, NONE, PICK_TOOLS, SOLIDS,
  TOOL_TILES, boardDrawings, body, onBoard, canvas, faceLoft, h, historyFloor, isLine, loftPair, makeTool, meshOf, revolveDrawings,
  selectedIds, selectedSketches, sketchOf, stackedPair, state, stored, view, PART_NOT, isPart
} from './app-state.js?v=20261222e';
import { workText } from './app-kernel.js?v=20261222e';
import { objectsBox, refresh } from './app-document.js?v=20261222e';
import { activeSketch } from './app-knobs.js?v=20261222e';
import { endLive } from './app-live.js?v=20261222e';
import { addSolid, allLowPoly, boxesApart, lowPolyTargets, matchOf } from './app-commands.js?v=20261222e';
import { canDome, canHollow, canOffset } from './app-hollow.js?v=20261222e';
import { BOARD_SHAPES, LINE_SHAPES, boardTile, drawTool, lineTile, setTool } from './app-tools.js?v=20261222e';
import { cursor } from './app-gestures.js?v=20261222e';
import { printIssues } from './app-import.js?v=20261222e';
import { canNote, syncNotes } from './app-notes.js?v=20261222e';
import { cutTarget, syncAlign, syncMoreTool } from './app-panels.js?v=20261222e';
import { flashHidden, sizeText, syncGroupButton } from './app-inspector.js?v=20261222e';
import { isBlank } from './app-files.js?v=20261222e';
import { changeSketch } from './app-values.js?v=20261222e';
import { strokeHistory } from './app-draw.js?v=20261222e';

// ---------- Toolbar, shapes rail and status ----------

// What a measuring tool or the Note tool waits for, said at the top of the canvas, near where the taps go.
function toolPrompt() {
  if (!state.ready) return '';
  if (state.tool === 'note') return 'Tap an object or a drawing';
  if (state.tool === 'ruler') return state.ruler ? 'Tap the second point' : 'Tap two points to measure';
  if (state.tool !== 'angle') return '';
  if (state.ruler) return state.ruler.v ? 'Tap the third point' : 'Tap the corner';
  return 'Tap a point, the corner, then a third point';
}

// Status-bar text: the next tap an action is waiting for, or what is selected. Empty otherwise.
function hintText() {
  if (!state.ready) return '';
  if (state.busy) return workText();
  // On an upright board the drawing tools draw on the board alone.
  return state.upright?.plane ? toolHint().replace('on the bed or a flat face', 'on the board') : toolHint();
}

function toolHint() {
  const s = state.sel;
  switch (state.tool) {
    case 'section':
      if (state.sweepBoard.shape === 'rect') return 'Drag a rectangle on the board';
      if (state.sweepBoard.shape === 'circle') return 'Drag out from the center';
      if (state.sweepBoard.shape === 'ellipse') return 'Drag from the center to a corner';
      if (state.sweepBoard.shape === 'poly') {
        if (!state.poly) return 'Tap each corner of the section';
        return state.poly.pts.length >= 3 ? 'Tap the first or last corner to close' : 'Tap the next corner';
      }
      return state.poly ? 'Draw on, or end on the first point to close' : 'Draw the shape of the section on the board';
    case 'line':
      if (state.lineShape === 'rect') return 'Drag on the bed or a flat face';
      if (state.lineShape === 'circle') return 'Drag out from the center';
      if (state.lineShape === 'ellipse') return 'Drag from the center to a corner';
      if (!state.poly) return 'Tap corners or draw curves on the bed or a flat face';
      return state.poly.pts.length >= 2 ? 'Draw on, or tap the last point to finish' : 'Draw on, or tap the next corner';
    case 'rect': return 'Drag on the bed or a flat face';
    case 'circle': return 'Drag out from the center';
    case 'ellipse': return 'Drag from the center to a corner';
    case 'poly':
      if (!state.poly) return 'Tap each corner on the bed or a flat face';
      return state.poly.pts.length >= 3 ? 'Tap the first or last corner to close' : 'Tap the next corner';
    case 'free': return state.poly ? 'Draw on, or end on the first point to close' : 'Draw the outline on the bed or a flat face';
    case 'revolve':
      if (state.revolve.shape === 'rect') return 'Drag a rectangle beside the axis';
      if (state.revolve.shape === 'circle') return 'Drag out from the center';
      if (state.revolve.shape === 'ellipse') return 'Drag from the center to a corner';
      if (state.revolve.shape === 'poly') {
        if (!state.poly) return 'Tap each corner of half the outline';
        return state.poly.pts.length >= 2 ? 'Tap the last corner again to finish' : 'Tap the next corner';
      }
      if (state.poly && state.poly.pts.length >= 2) return 'Draw on, or tap the last point to finish';
      return state.poly ? 'Draw on, or tap the next corner' : 'Draw half the outline beside the axis';
    case 'pick-hollow': return 'Tap the face to leave open';
    case 'select':
      if (state.resume === 'revolve' && s.type === 'none') return 'Choose a Draw tool to draw beside the axis';
      break;
    case 'pick-offset': return 'Tap the flat face to offset';
    case 'pick-dome': return 'Tap the flat face to dome';
    case 'pick-mate': return state.mate && state.mate.from ? 'Tap the face to meet' : 'Tap the face to move';
    case 'note':
    case 'ruler':
    case 'angle': return ''; // said on the canvas (toolPrompt)
    default:
  }
  if (s.type === 'bodies' && s.ids.length === 1) return `${body(s.ids[0]).name} · ${sizeText(meshOf(body(s.ids[0])).bbox)}`;
  if (s.type === 'bodies' && O.wholeGroup(state.doc, s.ids)) return `Group ${body(s.ids[0]).group} · ${s.ids.length} objects`;
  if (s.type === 'bodies') return `${s.ids.length} objects selected`;
  if (s.type === 'sketches') return `${s.ids.length} drawings selected`;
  if (s.type === 'face') return s.planar ? 'Flat face' : 'Curved face';
  if (s.type === 'edges') return s.edges.length === 1 ? 'Edge' : `${s.edges.length} edges`;
  if (s.type === 'corners') return s.pts.length === 1 ? 'Corner' : `${s.pts.length} corners`;
  if (s.type === 'sketch') {
    const k = activeSketch();
    if (!k) return '';
    if (s.part != null) return 'Shape in a combined drawing';
    if (isLine(k)) return `Line · ${G.profileLabel(k.profile)}`;
    return k.profile.kind === 'combo' ? 'Combined drawing' : `Drawing${k.axis ? ' beside the axis' : ''}`;
  }
  return '';
}

// In the middle of the status bar: what would go wrong when printing the model, then how many
// objects are hidden, since nothing on the canvas says so. Only what has changed is drawn, so that
// a screen reader says it once.
let warningsShown = '';
function showWarnings() {
  const list = state.ready ? problemSummary([...printIssues().values()]) : [];
  // The model is out of sight while a sweep's section is on its board.
  const hidden = state.ready && !state.sweepBoard ? state.doc.bodies.filter((b) => b.hidden).length : 0;
  const text = [...list, hidden].join('|');
  if (text === warningsShown) return;
  warningsShown = text;
  const items = list.map((one) => h('span', {}, one));
  if (hidden) {
    const note = h('button', { type: 'button', class: 'hidden-note' }, `${hidden} hidden`);
    note.addEventListener('click', flashHidden);
    items.push(h('span', {}, note));
  }
  $('print-warnings').replaceChildren(...items);
}

// The first-steps card on an empty bed can be put away until the page is reloaded or, with Don't
// show again ticked, for good (where the browser keeps anything; a private window does not).
let introHidden = stored(INTRO_KEY);
export const setIntroHidden = (value) => (introHidden = value); // introHidden is set from another part of the app

// The own titles of the buttons a Part's selection turns off, which then say why.
const LOW_POLY_TITLE = 'Low poly: curves into flat facets';
const HOLLOW_TITLE = 'Shell: hollow it out';
const OFFSET_TITLE = 'Offset: a smaller or larger outline of a face';
const DOME_TITLE = 'Dome: curve a flat face';
const ROUND_TITLE = 'Round edges';
export function updateChrome() {
  const ids = selectedIds();
  // While an outline or a Sweep's line is drawn, they take back and put back its sections.
  const strokes = strokeHistory();
  $('btn-undo').disabled = !state.ready || (strokes && state.poly ? !strokes.undo : !state.ruler && state.at <= historyFloor());
  $('btn-redo').disabled = !state.ready || (strokes ? !strokes.redo : state.at >= state.history.length - 1);
  $('btn-multi').setAttribute('aria-pressed', String(state.multi));
  // Two objects or more are combined, or two drawings or more.
  // A line has no area to combine.
  const areas = state.sel.type === 'sketches' && !state.sel.ids.some((id) => isLine(sketchOf(id)));
  // Objects whose boxes already show they cannot be combined (apart, or for Intersect, not all
  // overlapping) leave the button off.
  const boxes = ids.length >= 2 ? ids.map((id) => body(id)).filter(Boolean).map((b) => meshOf(b).bbox) : [];
  for (const kind of Object.keys(BOOL_OPS)) $(`btn-${kind}`).disabled = !((boxes.length >= 2 && !boxesApart(kind, boxes)) || areas);
  $('btn-loft').disabled = !loftPair() && !stackedPair() && !faceLoft();
  syncGroupButton(ids);
  // Text round a round face stays on it: it is not copied or mirrored.
  const flatDrawings = selectedSketches().filter((id) => !sketchOf(id)?.wrap).length;
  $('btn-duplicate').disabled = !(ids.length || flatDrawings);
  // A shape for a sweep's section stays on its board, which a mirror would turn it off.
  $('btn-mirror').disabled = !(ids.length || flatDrawings) || Boolean(state.sweepBoard);
  $('btn-repeat').disabled = ids.length !== 1 && !O.wholeGroup(state.doc, ids); // an object, or a whole group
  // One threaded rod or hole makes the part that fits it; the button is named for that part.
  const match = ids.length === 1 && matchOf(body(ids[0]));
  const matchName = match ? `Matching ${match.kind === 'tapped' ? 'hole' : 'rod'}` : 'Matching part';
  $('btn-match').disabled = !match;
  $('btn-match').setAttribute('aria-label', matchName);
  $('btn-match').title = match ? matchName : 'Matching part: a rod or hole that fits';
  // Align lines up two objects or drawings or more; its Face to face needs two solids in the model, selected or not.
  // Face to face, at the foot of its panel, also sets one drawing on a face of an object.
  const drawingToFace = selectedSketches().length === 1 && state.doc.bodies.some((b) => !b.mesh);
  $('btn-align').disabled = ids.length < 2 && selectedSketches().length < 2 && !drawingToFace && state.doc.bodies.filter((b) => O.isFree(b) && !b.mesh).length < 2 && state.tool !== 'pick-mate';
  $('btn-align').setAttribute('aria-pressed', String(state.tool === 'pick-mate'));
  syncAlign();
  $('btn-hollow').disabled = !canHollow();
  $('btn-offset').disabled = !canOffset();
  $('btn-lowpoly').disabled = !lowPolyTargets().length;
  // Off for a Part, it says why: a long press on it shows that on a touch screen.
  const part = (state.sel.type === 'face' ? [state.sel.bodyId] : ids).some((id) => isPart(body(id)));
  // A Part already low poly (from a file saved earlier) can still be made smooth: the title is its own then.
  $('btn-lowpoly').title = part && !lowPolyTargets().length ? `Low poly: ${PART_NOT}` : LOW_POLY_TITLE;
  $('btn-hollow').title = part ? `Shell: ${PART_NOT}` : HOLLOW_TITLE;
  $('btn-offset').title = part ? `Offset: ${PART_NOT}` : OFFSET_TITLE;
  $('btn-lowpoly').setAttribute('aria-pressed', String(allLowPoly()));
  $('btn-dome').disabled = !canDome();
  $('btn-dome').title = part ? `Dome: ${PART_NOT}` : DOME_TITLE;
  $('btn-dome').setAttribute('aria-pressed', String(state.tool === 'pick-dome' || (state.sel.type === 'face' && state.sel.planar && Boolean(state.sel.dome))));
  $('btn-round').disabled = !ids.length || ids.some((id) => body(id)?.mesh || isPart(body(id))); // a mesh's edges are its triangles'
  $('btn-round').title = part ? `Round edges: ${PART_NOT}` : ROUND_TITLE;
  $('draw-on').hidden = !DRAW_TOOLS.includes(state.tool) && !state.upright; // a plane drawn on stays up with Select
  for (const button of $('draw-on').querySelectorAll('[data-on]')) button.setAttribute('aria-pressed', String(state.drawOn === button.dataset.on));
  $('btn-cut').disabled = !cutTarget();
  $('btn-cut').setAttribute('aria-pressed', String(Boolean(state.cut)));
  $('btn-section').setAttribute('aria-pressed', String(Boolean(state.section)));
  $('btn-overhang').setAttribute('aria-pressed', String(state.overhangs));
  $('btn-thin').setAttribute('aria-pressed', String(state.thinWalls));
  $('btn-hollow').setAttribute('aria-pressed', String(state.tool === 'pick-hollow'));
  $('btn-offset').setAttribute('aria-pressed', String(state.tool === 'pick-offset'));
  // With a flat face of an object that is free to move selected, that face goes down on the bed.
  const faceDown = state.sel.type === 'face' && state.sel.planar && O.isFree(body(state.sel.bodyId));
  $('btn-drop').disabled = !ids.length && !faceDown;
  $('btn-drop').title = faceDown ? 'Place the face on the bed' : 'Place on the bed';
  if (!$('menu-more').hidden) $('menu-more').querySelectorAll('[data-source]').forEach(syncMoreTool);
  $('btn-delete').disabled = !(ids.length || selectedSketches().length || state.rulerSel != null);
  for (const id of ['btn-ruler', 'btn-angle']) $(id).disabled = !state.ready || !O.shownBodies(state.doc).length || Boolean(state.sweepBoard);
  // The bed, the nozzle and the Snap step are the model's: not to be set before the saved one is back.
  $('btn-settings').disabled = !state.ready;
  $('btn-note').disabled = state.tool !== 'note' && !canNote();
  $('btn-note').setAttribute('aria-pressed', String(state.tool === 'note'));
  syncNotes();
  $('btn-board-use').disabled = !boardDrawings().length;
  // Revolve, at the top of the view, is there whenever the Revolve board is, to make solids of
  // what is drawn on it.
  const go = $('btn-make-go');
  go.hidden = !state.revolve;
  go.disabled = !state.ready || state.busy || !(revolveDrawings().length || (state.poly && state.poly.revolve && state.poly.pts.length >= 2));
  $('btn-ruler').setAttribute('aria-pressed', String(state.tool === 'ruler'));
  $('btn-angle').setAttribute('aria-pressed', String(state.tool === 'angle'));
  $('btn-new').disabled = isBlank();
  for (const tile of document.querySelectorAll('.part')) {
    // While the board for a sweep's section is up, only the tools that draw on it are there to use.
    tile.disabled = !state.ready || (Boolean(state.sweepBoard) && !BOARD_TILES.includes(tile.dataset.draw));
    // Revolve stays lit while it is on. On its board, the Draw tile drawing there is lit (Freehand
    // for an outline drawn by hand), and on the board for a sweep's section Freehand is the
    // board's own way of drawing.
    const shape = state.tool === 'revolve' ? state.revolve.shape || 'free' : null;
    if (tile.dataset.draw) tile.setAttribute('aria-pressed', String([state.tool, drawTool(), makeTool(), shape].includes(tile.dataset.draw) || (tile.dataset.draw === 'free' && state.tool === 'section' && !state.sweepBoard.shape)));
  }
  for (const item of document.querySelectorAll('[data-export]')) item.disabled = !O.shownBodies(state.doc).length;
  $('hint').textContent = hintText();
  $('tool-prompt').textContent = toolPrompt();
  showWarnings();
  // With Don't show again ticked, the card stays away once a shape is started, even if that is undone.
  const started = !!(state.doc.bodies.length || state.doc.sketches.length || state.tool !== 'select');
  if (state.ready && started && $('intro-skip').checked) introHidden = true;
  $('empty-state').hidden = introHidden || !state.ready || started;
  if (state.tool === 'note') cursor('');
  else if (state.tool !== 'select') cursor(PICK_TOOLS.includes(state.tool) || state.tool === 'pick-mate' ? 'pointer' : 'draw');
  else if (canvas.dataset.cursor === 'draw') cursor('');
}

// A list with no scrollbar fades, with a chevron, at each edge that has more to scroll to.
// The chevrons are the list's siblings; new or resized children update them too.
export function scrollHints(list) {
  const up = list.parentElement.querySelector('.more-up');
  const down = list.parentElement.querySelector('.more-down');
  const update = () => {
    const above = list.scrollTop > 2;
    const below = list.scrollTop + list.clientHeight < list.scrollHeight - 2;
    list.classList.toggle('more-above', above);
    list.classList.toggle('more-below', below);
    up.hidden = !above;
    down.hidden = !below;
  };
  for (const button of [up, down]) {
    button.addEventListener('click', () => list.scrollBy({ top: Number(button.dataset.dir) * list.clientHeight * 0.7, behavior: 'smooth' }));
  }
  list.addEventListener('scroll', update, { passive: true });
  const resize = new ResizeObserver(update);
  resize.observe(list);
  new MutationObserver(() => {
    for (const child of list.children) resize.observe(child);
    update();
  }).observe(list, { childList: true });
  for (const child of list.children) resize.observe(child);
}

// The selected drawing, a rectangle, circle, ellipse, polygon or freehand outline, made a line
// round its outline (G.lineOf), in its place and still selected. Returns whether there was one.
function outlineToLine() {
  const k = state.sel.type === 'sketch' ? sketchOf(state.sel.id) : null;
  if (!k || k.axis || onBoard(k) || !G.lineOf(k.profile)) return false;
  changeSketch(k.id, (now) => ({ profile: G.lineOf(now.profile), wall: undefined, taper: undefined, twist: undefined }), 'That drawing cannot be made a line.');
  return true;
}

// The Draw tiles that draw on the board for a sweep's section.
const BOARD_TILES = [...BOARD_SHAPES, 'free'];

export function buildShapes() {
  const groups = [['Draw', DRAW_LIST, ' part-draw'], ['Make', MAKE_LIST, ' part-make'], ['Solids', SOLIDS, '']];
  $('shape-list').replaceChildren(...groups.map(([title, items, look]) => {
    const grid = h('div', { class: 'shape-grid' });
    for (const [kind, text] of items) {
      const starts = FAMILY_STARTS.includes(kind) ? ' family-start' : '';
      const tile = h('button', { type: 'button', class: `part${look}${starts}`, disabled: true, html: `${shapeArt(kind)}<span class="part-name">${text}</span>` });
      if (TOOL_TILES.includes(kind)) {
        tile.dataset.draw = kind;
        tile.setAttribute('aria-pressed', 'false');
        tile.addEventListener('click', () => {
          endLive();
          // While the Revolve board is up, the shape tools draw on it; and so they, and
          // Freehand, do on the board for a sweep's section.
          if (state.sweepBoard && BOARD_TILES.includes(kind)) {
            boardTile(kind);
            return void refresh();
          }
          // While Sweep is on, a rectangle, circle or ellipse is drawn as its line.
          if (state.tool === 'line' && LINE_SHAPES.includes(kind)) {
            lineTile(kind);
            return void refresh();
          }
          // Sweep with one drawing selected takes its outline for the line, to sweep along.
          if (kind === 'line' && state.tool !== 'line' && outlineToLine()) return undefined;
          state.sel = NONE;
          // Revolve puts its board up drawing by hand; once a shape is drawn the tool is put down
          // (addSketch). A Draw tile then draws on the board, and the lit one tapped again puts
          // its tool down, leaving Revolve on.
          if (kind === 'revolve') setTool(makeTool() === 'revolve' ? 'select' : 'revolve', false);
          else if (state.revolve && (BOARD_SHAPES.includes(kind) || kind === 'free')) {
            const lit = state.tool === 'revolve' && (state.revolve.shape || 'free') === kind;
            if (lit) setTool('select', false, 'revolve');
            else {
              setTool('revolve', false);
              state.revolve.shape = kind === 'free' ? undefined : kind;
            }
          } else setTool(state.tool === kind ? 'select' : kind, false);
          refresh();
        });
      } else if (kind === 'parts') {
        // The Parts tile opens its menu beside the rail (RAIL_MENUS, placeRailMenu); a chevron marks it.
        Object.assign(tile, { id: 'btn-parts' });
        tile.setAttribute('aria-haspopup', 'menu');
        tile.setAttribute('aria-expanded', 'false');
        tile.setAttribute('aria-controls', 'menu-parts');
        tile.insertAdjacentHTML('beforeend', '<svg class="part-more" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 6l6 6-6 6"/></svg>');
        tile.classList.remove('family-start');
        grid.append(h('div', { class: 'menu-wrap family-start' }, tile));
        continue;
      } else if (kind === 'text') {
        // The Text tile asks for the words in a box beside the rail (RAIL_MENUS, placeRailMenu).
        tile.id = 'btn-text';
        tile.setAttribute('aria-haspopup', 'dialog');
        tile.setAttribute('aria-expanded', 'false');
        tile.setAttribute('aria-controls', 'menu-text');
        tile.classList.remove('family-start');
        grid.append(h('div', { class: 'menu-wrap family-start' }, tile));
        continue;
      } else {
        tile.addEventListener('click', () => addSolid(kind));
      }
      grid.append(tile);
    }
    return h('div', { class: 'shape-group' }, h('h3', { class: 'ds-label' }, title), grid);
  }));
  scrollHints($('shape-list'));
}

export function fitView() {
  view.fit(objectsBox());
}

// View cube: a small cube that turns with the camera; its faces are view buttons.
export function buildCube() {
  const size = 46;
  const faces = [
    ['top', [0, 0, 1], [1, 0, 0], [0, -1, 0]],
    ['bottom', [0, 0, -1], [1, 0, 0], [0, 1, 0]],
    ['front', [0, -1, 0], [1, 0, 0], [0, 0, -1]],
    ['back', [0, 1, 0], [-1, 0, 0], [0, 0, -1]],
    ['right', [1, 0, 0], [0, 1, 0], [0, 0, -1]],
    ['left', [-1, 0, 0], [0, -1, 0], [0, 0, -1]]
  ];
  const cube = $('cube');
  for (const [name, n, x, y] of faces) {
    // Each face is placed by where its right, down and outward directions point on the cube.
    const corner = [0, 1, 2].map((i) => (n[i] - x[i] - y[i]) * (size / 2));
    const face = h('button', { type: 'button', class: `cube-face cube-${name}`, style: `transform: matrix3d(${[...x, 0, ...y, 0, ...n, 0, ...corner, 1].join(',')})` }, name);
    face.addEventListener('click', () => view.setView(name));
    cube.append(face);
  }
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const back = new THREE.Vector3();
  view.onBeforeRender(() => {
    view.camera.matrixWorld.extractBasis(right, up, back);
    const m = [right.x, -up.x, back.x, 0, right.y, -up.y, back.y, 0, right.z, -up.z, back.z, 0, 42, 42, 0, 1];
    cube.style.transform = `matrix3d(${m.map((value) => value.toFixed(5)).join(',')})`;
  });
}
