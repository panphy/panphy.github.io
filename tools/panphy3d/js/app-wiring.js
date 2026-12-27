/* PanPhy3D app: menus, the toolbar, keys, and starting the app. One of the app's parts, which run
   in the order js/app.js lists. */
import './app-context.js?v=20261227c';
import { closeContext, openContextByKeys } from './app-context.js?v=20261227c';
import * as O from './objects.js?v=20261227c';
import * as U from './units.js?v=20261227c';
import { AXIS_COLORS } from './handles.js?v=20261227c';
import { autosave, fontStore } from './files.js?v=20261227c';
import { icon, shapeArt, picArt } from './icons.js?v=20261227c';
import { createTips } from './tips.js?v=20261227c';
import {
  $, BOOL_OPS, INSPECTOR_KEY, INSPECTOR_OVER, INTRO_KEY, NEW_WARN_KEY, NONE, PARTS, TAP_SLOP, TEXT_MAX,
  canvas, h, kernel, penHover, selectedIds, selectedSketches, state, store, thinnest, toast, view
} from './app-state.js?v=20261227c';
import { remeshFromPrims, run, stopWork } from './app-kernel.js?v=20261227c';
import { objectsBox, refresh, select } from './app-document.js?v=20261227c';
import { keepShownSize, rulerBack } from './app-ruler.js?v=20261227c';
import { updateHandles } from './app-knobs.js?v=20261227c';
import { dropGaps, dropDrag, numpad, typeDragValue } from './app-values.js?v=20261227c';
import {
  addMatching, addSolid, addText, boolButton, copySelection, duplicate, lastWords, lowPolyButton, mirrorSelection, paste, placeOnBed,
  remove
} from './app-commands.js?v=20261227c';
import {
  importFile, importPicture, nudge, openPickers, step, thinWalls, unsupported
} from './app-import.js?v=20261227c';
import { closeBoard, setTool } from './app-tools.js?v=20261227c';
import { revolveAll, useSection } from './app-commands.js?v=20261227c';
import { clearOutline, polyBack, polyClose, setDrawOn, strokeStep } from './app-draw.js?v=20261227c';
import { cancelGesture, gesture, idleGesture, setGesture } from './app-gestures.js?v=20261227c';
import { joinHinge } from './app-hinge.js?v=20261227c';
import { closePeek, noteButton } from './app-notes.js?v=20261227c';
import {
  addFont, applyCut, drawAlignPanel, drawLoftPanel, drawMoreMenu, drawRepeatPanel, drawRoundPanel,
  drawSettingsPanel, fitToolbar, fontChosen, hollowButton, setSection, toggleCut
} from './app-panels.js?v=20261227c';
import { domeButton, groupButton, offsetButton } from './app-inspector.js?v=20261227c';
import {
  buildCube, buildShapes, fitView, say, scrollHints, setIntroHidden, updateChrome, whyOff
} from './app-chrome.js?v=20261227c';
import {
  checkOtherTabs, exportModel, loadModel, newButton, newModel, openFile, restoreHistory, saveFile, watchOtherTabs
} from './app-files.js?v=20261227c';

// ---------- Wiring ----------

const MENUS = [['btn-file', 'menu-file'], ['btn-export', 'menu-export'], ['btn-loft', 'menu-loft'], ['btn-mirror', 'menu-mirror'], ['btn-repeat', 'menu-repeat'],
  ['btn-align', 'menu-align'], ['btn-round', 'menu-round'], ['btn-more', 'menu-more'],
  ['btn-settings', 'menu-settings'], ['btn-parts', 'menu-parts'], ['btn-text', 'menu-text']];
const RAIL_MENUS = { 'menu-parts': 'btn-parts', 'menu-text': 'btn-text' }; // opened beside a tile of the rail
// Beside its rail tile, its middle level with the tile's, kept on the screen and above an on-screen keyboard.
function placeRailMenu(id) {
  const tile = $(RAIL_MENUS[id]).getBoundingClientRect();
  const menu = $(id);
  const top = tile.top + tile.height / 2 - menu.offsetHeight / 2;
  const seen = window.visualViewport;
  const bottom = seen ? Math.min(window.innerHeight, seen.offsetTop + seen.height) : window.innerHeight;
  menu.style.left = `${tile.right + 10}px`;
  menu.style.top = `${Math.max(8, Math.min(bottom - menu.offsetHeight - 8, top))}px`;
}

// Returns whether a menu was open. keep: whether a menu stays open, given its element.
export function closeMenus(keep = () => false) {
  let was = false;
  for (const [button, menu] of MENUS) {
    if ($(menu).hidden || keep($(menu))) continue;
    was = true;
    if ($(menu).contains(document.activeElement)) $(button).focus({ preventScroll: true });
    $(menu).hidden = true;
    $(button).setAttribute('aria-expanded', 'false');
  }
  return was;
}

// The Align panel acts on the selection again and again, so it stays open while objects are
// picked on the model.
const actsOnSelection = (menu) => Boolean(menu.querySelector('.align-grid'));

// A file chosen while the app is still starting waits until the model of last time is back, which
// otherwise came after it and took its place.
let started;
const starting = new Promise((resolve) => { started = resolve; });

function wireMenus() {
  const fill = { 'menu-loft': () => drawLoftPanel(), 'menu-repeat': () => drawRepeatPanel(), 'menu-align': () => drawAlignPanel(), 'menu-round': () => drawRoundPanel(), 'menu-more': drawMoreMenu,
    'menu-settings': () => drawSettingsPanel(), 'menu-text': () => { $('text-words').value = lastWords; } };
  for (const [button, menu] of MENUS) {
    $(button).addEventListener('click', () => {
      const open = $(menu).hidden;
      closeMenus();
      if (open && fill[menu]) fill[menu]();
      $(menu).hidden = !open;
      $(button).setAttribute('aria-expanded', String(open));
      if (open && RAIL_MENUS[menu]) placeRailMenu(menu);
      if (open && menu === 'menu-text') $('text-words').select();
    });
  }
  // The Parts menu lies over the stage, beside its tile, since the rail scrolls and clips.
  for (const [part, name] of PARTS) {
    const choice = h('button', { type: 'button', role: 'menuitem', class: 'part', 'data-part': part, html: `${shapeArt(part)}<span class="part-name">${name}</span>` });
    choice.addEventListener('click', () => {
      closeMenus();
      addSolid(part);
    });
    $('menu-parts').append(choice);
  }
  // The Text box: one line for the words, added with its button or Enter.
  const words = h('input', { id: 'text-words', type: 'text', class: 'text-entry-input', 'aria-label': 'Words', maxlength: String(TEXT_MAX), autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  const addWords = () => {
    const text = words.value.trim();
    if (!text) return;
    closeMenus();
    addText(text);
  };
  words.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') event.stopPropagation();
    // Kept from the Text tile, which takes the focus back and would open the box again.
    if (event.key === 'Enter') { event.preventDefault(); addWords(); }
  });
  const ok = h('button', { type: 'button', class: 'text-entry-ok', 'aria-label': 'Add text', title: 'Add text', html: icon('check') });
  ok.addEventListener('click', addWords);
  $('menu-text').append(words, ok);
  // Each follows its tile as the rail scrolls or the window changes, and closes once the tile is out of sight.
  const follow = () => {
    for (const id of Object.keys(RAIL_MENUS)) {
      if ($(id).hidden) continue;
      const tile = $(RAIL_MENUS[id]).getBoundingClientRect();
      const list = $('shape-list').getBoundingClientRect();
      if (tile.bottom < list.top || tile.top > list.bottom) closeMenus((menu) => menu.id !== id);
      else placeRailMenu(id);
    }
  };
  $('shape-list').addEventListener('scroll', follow, { passive: true });
  window.addEventListener('resize', follow);
  window.visualViewport?.addEventListener('resize', follow);
  window.visualViewport?.addEventListener('scroll', follow);
  for (const el of document.querySelectorAll('.axis[class*="axis-"]')) el.style.setProperty('--axis', AXIS_COLORS[el.className.match(/axis-([xyz])/)[1]]);
  for (const el of $('menu-mirror').querySelectorAll('[data-mirror]')) el.insertAdjacentHTML('afterbegin', picArt(`mirror${el.dataset.mirror.toUpperCase()}`));
  $('menu-mirror').addEventListener('click', (event) => {
    const item = event.target.closest('[data-mirror]');
    if (!item) return;
    closeMenus();
    mirrorSelection(item.dataset.mirror);
  });
  for (const button of $('draw-on').querySelectorAll('[data-on]')) button.addEventListener('click', () => setDrawOn(button.dataset.on));
  // A press outside the menus closes them, but not one that only changes the view: a drag on the
  // model (turning, panning, a pinch) or the view cube and its buttons. On the model a menu closes
  // when the press ends where it began, a tap (Align and Turn stay open for picking objects).
  document.addEventListener('pointerdown', (event) => {
    const inside = (selector) => event.target instanceof Element && event.target.closest(selector);
    // What was typed in a field is taken at a press anywhere else. The press may take the field
    // away before it loses the focus, and Safari then says nothing of what was typed.
    const typing = document.activeElement;
    if ((typing instanceof HTMLTextAreaElement || (typing instanceof HTMLInputElement && typing.type === 'text')) && !typing.parentElement.contains(event.target)) typing.blur();
    if (!inside('#numpad, #dims, #dists')) numpad.close();
    if (inside('.menu-wrap, #menu-parts, #menu-text, #viewcube, #view-tools')) return;
    if (event.target !== canvas) {
      closeMenus();
      return;
    }
    const [x, y] = [event.clientX, event.clientY];
    const up = (end) => {
      if (end.pointerId !== event.pointerId) return;
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      if (end.type === 'pointerup' && Math.hypot(end.clientX - x, end.clientY - y) < TAP_SLOP) closeMenus(actsOnSelection);
    };
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  });
  $('menu-file').addEventListener('click', (event) => {
    const item = event.target.closest('[data-file]');
    if (!item) return;
    closeMenus();
    if (item.dataset.file === 'save') saveFile();
    else $({ open: 'file-input', import: 'import-input', picture: 'picture-input' }[item.dataset.file]).click();
  });
  $('menu-export').addEventListener('click', (event) => {
    const item = event.target.closest('[data-export]');
    if (!item) return;
    closeMenus();
    exportModel(item.dataset.export);
  });
  $('font-input').addEventListener('change', (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    fontChosen(file);
  });
  $('import-input').addEventListener('change', (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (file) starting.then(() => importFile(file));
  });
  $('picture-input').addEventListener('change', (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (file) starting.then(() => importPicture(file));
  });
  $('file-input').addEventListener('change', (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (file) starting.then(() => openFile(file));
  });
}

// Undo and Redo: the sections of an outline or a Sweep's line being drawn, or the points of a
// measurement being made, else the model.
const undoRedo = (by) => strokeStep(by) || (by < 0 && rulerBack()) || step(by);

// A measuring tool selects nothing but measurements, so that Delete never takes the object measured.
function toggleMeasure(tool) {
  if (state.tool === tool) return void setTool('select');
  if (state.sel.type !== 'none') select(NONE);
  setTool(tool);
}

// A tap on a tool that is off says what it needs (whyOff), at the top of the canvas; a long press
// shows its name as ever (tips.js). A disabled button gets no click, and on a touch screen no
// pointer events either, so it is found by where the press is. The press goes no further: a
// button on the canvas would otherwise pass it on to the drawing or the model behind.
function wireOffTools() {
  const offAt = (event) => [...document.querySelectorAll('.toolbar button:disabled, .workspace button:disabled, .part:disabled')].find((el) => {
    const r = el.getBoundingClientRect();
    return r.width && event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
  });
  let press = null; // { id, x, y, at, el }
  document.addEventListener('pointerdown', (event) => {
    press = null;
    if (!event.isPrimary || event.button || !(event.target instanceof Element)) return;
    const el = offAt(event);
    // What lies over the button (a dialog, an open menu) takes the press itself.
    if (!el || !(el.contains(event.target) || event.target === canvas || event.target.contains(el))) return;
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp, el };
    if (event.target === canvas) event.stopPropagation();
  }, true);
  document.addEventListener('pointerup', (event) => {
    const done = press;
    press = null;
    if (!done || event.pointerId !== done.id || event.timeStamp - done.at > 450 || Math.hypot(event.clientX - done.x, event.clientY - done.y) > TAP_SLOP) return;
    const why = done.el.disabled && whyOff(done.el.dataset.source || done.el.id || (done.el.matches('.part') ? 'part' : ''));
    if (!why) return;
    closeMenus(); // More would cover it
    say(why);
  }, true);
}

function wireToolbar() {
  $('btn-hide-intro').addEventListener('click', () => {
    setIntroHidden(true);
    updateChrome();
    canvas.focus({ preventScroll: true });
  });
  $('intro-skip').addEventListener('change', (e) => store(INTRO_KEY, e.target.checked));
  $('btn-stop').addEventListener('click', stopWork);
  $('btn-board-use').addEventListener('click', useSection);
  $('btn-board-cancel').addEventListener('click', closeBoard);
  $('btn-undo').addEventListener('click', () => undoRedo(-1));
  $('btn-redo').addEventListener('click', () => undoRedo(1));
  $('btn-multi').addEventListener('click', () => {
    state.multi = !state.multi;
    updateChrome();
  });
  for (const kind of Object.keys(BOOL_OPS)) $(`btn-${kind}`).addEventListener('click', () => boolButton(kind));
  $('btn-duplicate').addEventListener('click', duplicate);
  $('btn-group').addEventListener('click', () => groupButton());
  $('btn-dome').addEventListener('click', domeButton);
  $('btn-hollow').addEventListener('click', hollowButton);
  $('btn-lowpoly').addEventListener('click', lowPolyButton);
  $('btn-offset').addEventListener('click', offsetButton);
  // Checked again a frame later too: the inspector column can still be settling when the size changes.
  const refit = () => {
    fitToolbar();
    requestAnimationFrame(fitToolbar);
  };
  new ResizeObserver(refit).observe(document.querySelector('.stage'));
  document.fonts.ready.then(refit);
  refit();
  $('btn-drop').addEventListener('click', placeOnBed);
  $('btn-match').addEventListener('click', () => addMatching());
  $('btn-delete').addEventListener('click', () => clearOutline() || remove());
  $('btn-note').addEventListener('click', noteButton);
  $('btn-new').addEventListener('click', newButton);
  watchOtherTabs();
  $('new-dialog').addEventListener('close', () => {
    if ($('new-dialog').returnValue !== 'new') return;
    if ($('new-skip').checked) store(NEW_WARN_KEY, true);
    newModel();
  });
  $('btn-home').addEventListener('click', () => view.setView('home')); // the bed framed from the starting angle, as the app opens
  $('btn-fit').addEventListener('click', fitView);
  $('btn-ruler').addEventListener('click', () => toggleMeasure('ruler'));
  $('ruler-label').addEventListener('click', keepShownSize);
  $('btn-angle').addEventListener('click', () => toggleMeasure('angle'));
  // Revolve, at the top of the view, makes a solid of every drawing on the Revolve board.
  $('btn-make-go').addEventListener('click', revolveAll);
  $('btn-hinge-join').addEventListener('click', joinHinge);
  // In the prompt's place: Sweep finishes a line being drawn and sweeps it at once, Close shape an outline.
  $('btn-sweep').addEventListener('click', () => polyClose(false, true));
  $('btn-close-shape').addEventListener('click', () => {
    polyClose(true);
    canvas.focus({ preventScroll: true });
  });
  $('drag-value').addEventListener('click', typeDragValue);
  $('btn-cut-go').addEventListener('click', applyCut);
  $('btn-cut').addEventListener('click', toggleCut);
  $('btn-section').addEventListener('click', () => setSection(state.section ? null : { axis: 1 }));
  $('btn-overhang').addEventListener('click', () => {
    state.overhangs = !state.overhangs;
    refresh();
    if (state.overhangs && !unsupported().marks.size) toast('Nothing overhangs: every face can be printed without support.');
  });
  $('btn-thin').addEventListener('click', () => {
    state.thinWalls = !state.thinWalls;
    refresh();
    if (state.thinWalls && !thinWalls().size) toast(`No thin walls: every wall is at least ${U.length(thinnest())} across, twice the nozzle.`);
  });

  // The inspector is a column on wide screens and slides over the model on tablets and narrow
  // screens (the same query as in css/app.css).
  const narrow = matchMedia(INSPECTOR_OVER);
  const toggle = $('btn-show-inspector');
  const shown = () => (narrow.matches ? document.body.classList.contains('show-inspector') : !document.body.classList.contains('hide-inspector'));
  let kept = null;
  try { kept = localStorage.getItem(INSPECTOR_KEY); } catch { /* the defaults */ }
  const show = (on) => {
    document.body.classList.toggle('show-inspector', on);
    document.body.classList.toggle('hide-inspector', !on);
  };
  const remember = () => {
    kept = shown() ? '1' : '0';
    store(INSPECTOR_KEY, kept === '1');
  };
  const sync = () => {
    toggle.setAttribute('aria-expanded', String(shown()));
    toggle.setAttribute('aria-label', shown() ? 'Hide inspector' : 'Show inspector');
    toggle.title = shown() ? 'Hide inspector' : 'Show inspector';
  };
  toggle.addEventListener('click', () => {
    show(!shown());
    remember();
    sync();
  });
  $('btn-close-inspector').addEventListener('click', () => {
    show(false);
    remember();
    sync();
  });
  // The kept choice holds as the screen turns between a column and a sliding inspector.
  const apply = () => {
    if (kept === '1' || kept === '0') show(kept === '1');
    sync();
  };
  narrow.addEventListener('change', apply);
  apply();
}

// A value chip that appears under a finger, as a tap selects a corner or an edge, or the menu of a
// finger that rests, is not tapped by that same finger: a touch's click goes to whatever is under it
// once the finger lifts, and opened the chip's number pad or deleted the object. They take a click
// only where the press began on them (or from the keyboard).
function wireChipTaps() {
  let pressed = null;
  window.addEventListener('pointerdown', (event) => { pressed = event.target; }, true);
  window.addEventListener('click', (event) => {
    const chip = event.target instanceof Element && event.target.closest('#dims button, #dists button, #sizes button, #notes button, #menu-context button');
    if (!chip || event.detail === 0 || (pressed instanceof Node && chip.contains(pressed))) return;
    event.stopPropagation();
    event.preventDefault();
  }, true);
}

// While a menu is open the arrows, Home and End go through it, wherever the focus is, and Page Up and
// Page Down do nothing: a menu opened by a press leaves the focus outside, and they moved the
// selected object behind it. Returns whether the key was the menu's.
function menuKeys(event) {
  const menu = document.querySelector('[role="menu"]:not([hidden])');
  if (!menu || event.ctrlKey || event.metaKey || event.altKey || (event.target instanceof Element && event.target.closest('input, select, textarea, dialog'))) return false;
  if (event.key === 'Tab') return closeContext();
  const all = [...menu.querySelectorAll('button:not(:disabled):not([hidden])')];
  const on = all.indexOf(document.activeElement);
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
  if (event.key === 'Home' || (on < 0 && step > 0)) all[0]?.focus();
  else if (event.key === 'End' || (on < 0 && step < 0)) all.at(-1)?.focus();
  else if (step) all[(on + step + all.length) % all.length].focus();
  else return event.key === 'PageUp' || event.key === 'PageDown';
  return true;
}

// Ctrl+A selects every object that a tap could, and never the text of the page. A field to type in
// and the manual's dialog keep their own; a drag, and the board of a sweep's section, which leaves
// the objects out, keep the selection they have. Face to face, which moves the object of the face
// tapped, is put away, as Shell, Offset and Dome are (refresh). Returns whether the key was handled.
function selectAll(event) {
  if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || event.key.toLowerCase() !== 'a') return false;
  const on = event.target instanceof Element ? event.target : document.body;
  if (on.closest('textarea, dialog, input:not([type="range"], [type="checkbox"], [type="color"])')) return false;
  const dragging = gesture && !['pending', 'idle', 'look', 'pinch'].includes(gesture.type);
  const ids = O.freeIds(state.doc);
  if (state.ready && ids.length && !dragging && !state.sweepBoard && !on.closest('input, select, [role="menu"]')) {
    if (state.tool === 'pick-mate') setTool('select', false);
    select({ type: 'bodies', ids });
  }
  return true;
}

function wireKeys() {
  for (const type of ['keydown', 'keyup']) {
    window.addEventListener(type, (event) => {
      if (event.key === 'Shift' && gesture && gesture.shiftKey) gesture.shiftKey(type === 'keydown');
    });
  }
  window.addEventListener('keydown', (event) => {
    if (numpad.keydown(event)) return void event.preventDefault();
    // Escape closes an open menu and nothing more.
    if (event.key === 'Escape' && (closeContext() || closeMenus())) return void event.preventDefault();
    if (menuKeys(event)) return void event.preventDefault();
    if (selectAll(event)) return void event.preventDefault();
    // Keys typed into a field, a menu or the manual's dialog are not shortcuts.
    const typing = event.target instanceof Element && event.target.closest('input, select, textarea, [role="menu"], dialog');
    if (!state.ready || typing) return;
    const command = event.ctrlKey || event.metaKey;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (key === 'ContextMenu' || (key === 'F10' && event.shiftKey)) {
      event.preventDefault();
      return void openContextByKeys();
    }
    let used = true;
    // Not while a stroke or a drag is under way: it would change what the drag holds.
    if (command && ['z', 'y'].includes(key) && gesture && !['pending', 'idle', 'look', 'pinch'].includes(gesture.type)) event.preventDefault();
    else if (command && key === 'z') undoRedo(event.shiftKey ? 1 : -1);
    else if (command && key === 'y') undoRedo(1);
    else if (command && key === 'd') duplicate();
    else if (command && key === 'g') groupButton(event.shiftKey ? 'ungroup' : 'group');
    else if (command && key === 'c' && (selectedIds().length || selectedSketches().length) && !String(window.getSelection())) copySelection();
    else if (command && key === 'v' && (state.clipboard || state.copiedSketches)) paste();
    else if (command) used = false;
    else if (key === 'Escape') {
      // A drag in progress is called off; the pointer that is still down then does nothing.
      if (gesture && !['pending', 'idle', 'look', 'pinch'].includes(gesture.type)) {
        cancelGesture();
        setGesture(idleGesture());
      } else if (dropDrag()) { /* and so is the value of a turn or a move */
      } else if (dropGaps()) { /* the gaps of a drag are let go first, and the sizes come back */
      } else if (closePeek()) { /* a note open without its tool is closed */
      } else if (state.tool === 'revolve') setTool('select', true, 'revolve'); // a tool drawing on the Revolve board is put down, and the board stays
      else if (state.tool !== 'select') setTool('select');
      else if (state.resume && state.sel.type !== 'none') select(NONE); // with Revolve on, the drawing selected is let go
      else if (state.resume) setTool('select'); // and then Revolve is put away
      else if (state.cut) toggleCut(); // a cut being set up is put away
      else if (state.sweepBoard && state.sel.type === 'none') closeBoard(); // and so is the board for a sweep's section
      else if (state.upright?.kept && state.sel.type === 'none') setDrawOn(state.drawOn); // and a plane left up after drawing, back to the view before
      else select(NONE);
    // Enter on a button, as the one that sweeps the line, presses it.
    } else if (key === 'Enter' && state.poly && !(event.target instanceof HTMLButtonElement)) polyClose();
    else if (key === 'Delete' || key === 'Backspace') {
      if (state.poly && key === 'Backspace') polyBack();
      else if (!clearOutline()) remove();
    } else if (key === 'f') fitView();
    else if (key === 'ArrowLeft') nudge(-1, 0, 0);
    else if (key === 'ArrowRight') nudge(1, 0, 0);
    else if (key === 'ArrowUp') nudge(0, 1, 0);
    else if (key === 'ArrowDown') nudge(0, -1, 0);
    else if (key === 'PageUp') nudge(0, 0, 1);
    else if (key === 'PageDown') nudge(0, 0, -1);
    else used = false;
    if (used) event.preventDefault();
  });
}

export async function start() {
  openPickers();
  for (const el of document.querySelectorAll('[data-icon]')) el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
  buildShapes();
  scrollHints($('inspector-body'));
  buildCube();
  wireMenus();
  wireToolbar();
  wireOffTools();
  wireKeys();
  wireChipTaps();
  createTips();
  // A Pencil held over the screen moves a hover pointer, which lit buttons and tiles as it passed:
  // while the last pointer is a Pencil, the page shows no hover (see app.css), unless Pencil hover
  // is on in Settings.
  for (const type of ['pointerover', 'pointermove', 'pointerdown']) {
    document.addEventListener(type, (event) => document.documentElement.classList.toggle('pen-pointer', event.pointerType === 'pen' && !penHover), { capture: true, passive: true });
  }
  window.addEventListener('panphy:theme-change', () => {
    view.applyTheme();
    updateHandles(); // the cut's grip takes the outline's color
  });
  refresh();
  view.fit(null, false);
  try {
    await kernel.call('ping');
  } catch {
    $('loader').classList.add('is-error');
    $('loader-part').textContent = '';
    $('loader-text').textContent = 'The 3D engine could not be loaded. Check the internet connection and reload the page.';
    return;
  }
  // The loader stays until the saved model and its undo steps are back, so nothing can be added
  // under it and no "Working…" follows it.
  for (const { name, data } of await fontStore.load()) await addFont(name, data);
  const saved = await autosave.load();
  let back = false;
  let unread = false;
  if (saved) {
    // The engine is here, and how long the model takes is not known: the bar slides again.
    $('loader').classList.remove('is-progress');
    $('loader-bar').removeAttribute('aria-valuenow');
    $('loader-bar').setAttribute('aria-label', 'Your model');
    $('loader-part').textContent = '';
    $('loader-text').textContent = 'Loading your model…';
    await run(async () => {
      try {
        await loadModel(saved, false);
        state.history = [state.doc];
        state.at = 0;
        if (objectsBox()) view.fit(objectsBox(), false);
        back = state.doc.bodies.length > 0 || state.doc.sketches.length > 0;
      } catch {
        unread = true; // dropped, and said: an empty bed alone would look as if nothing had been kept
      }
    });
    await restoreHistory();
  }
  state.ready = true;
  $('loader').hidden = true;
  refresh();
  checkOtherTabs(); // one may have saved while this one opened
  remeshFromPrims(); // the saved model's threads and the like made lighter, now it is up
  // Said, so the model is not taken for a sample: New model starts a blank one.
  if (back) toast('Your model from last time is back. New model starts a blank one.');
  else if (unread) toast('The model kept in this browser from last time could not be opened.');
  started();
}
