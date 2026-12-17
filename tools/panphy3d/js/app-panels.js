/* PanPhy3D app: fields, fonts, the toolbar's panels and the More menu, and Cut in two as a mode.
   One of the app's parts, which run in the order js/app.js lists. */
import './app-ruler.js?v=20261217d';
import { AXIS_COLORS } from './handles.js?v=20261217d';
import * as G from './geom.js?v=20261217d';
import { fontStore } from './files.js?v=20261217d';
import * as U from './units.js?v=20261217d';
import { BED_MAX, BED_MIN } from './beds.js?v=20261217d';
import { icon, alignArt, picArt } from './icons.js?v=20261217d';
import {
  $, FONT_LIMIT, MESSAGES, NOZZLES, PENCIL_ONLY_KEY, PEN_HOVER_KEY, TEXT_MAX, UNITS_KEY, V, body, bodyIn, h,
  faceLoft, kernel, loftPair, meshOf, stackedPair, modelBox, openPad, penHover, penSeen, pencilOnly, selectedIds, selectedSketches, setPenHover, setPencilOnly, sketchOf,
  state, store, toast, view, withBody
} from './app-state.js?v=20261217d';
import { op, run, slowNotice } from './app-kernel.js?v=20261217d';
import { refresh, select, setDoc, syncSection } from './app-document.js?v=20261217d';
import { setLabel, updateHandles } from './app-knobs.js?v=20261217d';
import { changeSketch, numpad, renderDims, renderDists } from './app-values.js?v=20261217d';
import { endLive } from './app-live.js?v=20261217d';
import {
  addMatching, alignSelection, faceToFaceTool, loftHeight, loftSketches, loftSmooth, loftTwist, mirrorSelection, placeOnBed, setLoftHeight, setLoftSmooth, setLoftTwist, setPrim, touchSelection
} from './app-commands.js?v=20261217d';
import { HOLLOW_MIN, checkerTaken, hollowBody, hollowCheck, whenKnown } from './app-hollow.js?v=20261217d';
import {
  cutBody, hollowWall, repeat, repeatCopies, setBedSide, setHollowWall
} from './app-import.js?v=20261217d';
import { setTool } from './app-tools.js?v=20261217d';
import { planeRaw, planeUV } from './app-draw.js?v=20261217d';
import { cursor } from './app-gestures.js?v=20261217d';
import {
  axisLabel, bedPicker, domeButton, drawName, groupButton, liveValue, offsetButton, pictureChoice, readings,
  renderInspector, segmented, LOFT_SIDES
} from './app-inspector.js?v=20261217d';
import { updateChrome } from './app-chrome.js?v=20261217d';
import { scheduleSave } from './app-files.js?v=20261217d';
import { closeMenus } from './app-wiring.js?v=20261217d';

// ---------- Inspector ----------

export let inspectorKey = null;
export const setInspectorKey = (value) => (inspectorKey = value); // inspectorKey is set from another part of the app
export let syncs = [];
export const setSyncs = (value) => (syncs = value); // syncs is set from another part of the app
export let fieldCount = 0;
export const setFieldCount = (value) => (fieldCount = value); // fieldCount is set from another part of the app

export function numField({ label: text, unit = 'mm', get, set, min = -1e5, max = 1e5, digits = 2, title, whole, disabled }) {
  const id = `field-${++fieldCount}`;
  const input = h('input', { id, type: 'text', inputmode: 'decimal', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  const length = unit === 'mm'; // a length: shown and typed in the unit in use (js/units.js)
  let waiting = false;
  const sync = () => {
    waiting = false;
    if (disabled) input.disabled = disabled();
    if (document.activeElement === input) return;
    input.value = length ? U.len(get(), digits) : G.fmt(get(), digits);
  };
  input.addEventListener('change', () => {
    // A length is typed in the unit in use, and kept in millimeters.
    const number = G.typedNumber(input.value);
    // Either end of the range may be typed as it is shown, rounded.
    const value = G.withinShown(length ? U.typed(number) : number, min, max, length ? U.typed(10 ** -(U.isInch() ? digits + 1 : digits)) : 10 ** -digits);
    if (!Number.isFinite(value) || value < min - 1e-9 || value > max + 1e-9) {
      const range = length ? `${U.len(min)} to ${U.length(max)}` : `${G.fmt(min)} to ${G.fmt(max)}${unit ? ` ${unit}` : ''}`;
      toast(Number.isFinite(value) ? `${text} goes from ${range}.` : `${text} needs a number.`);
      // The field shows the value kept again, so it never disagrees with the model.
      input.value = length ? U.len(get(), digits) : G.fmt(get(), digits);
      if (document.activeElement === input) input.select();
      return undefined;
    }
    // A setter that only keeps the value returns nothing, and the field shows it as kept on blur.
    const done = set(whole ? Math.round(value) : value);
    waiting = Boolean(done);
    return done;
  });
  input.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter') input.blur();
  });
  input.addEventListener('focus', () => input.select());
  input.addEventListener('blur', () => { if (!waiting) sync(); });
  syncs.push(sync);
  sync();
  return h('div', { class: 'field' }, h('div', { class: 'field-row' }, h('label', { for: id, title }, text),
    h('div', { class: 'num' }, input, unit ? h('span', { class: 'unit' }, length ? U.unitName() : unit) : null)));
}

export function textField({ label: text, get, set, title, disabled }) {
  const id = `field-${++fieldCount}`;
  const input = h('input', { id, type: 'text', class: 'text-input', maxlength: String(TEXT_MAX), autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  const sync = () => {
    if (disabled) input.disabled = disabled();
    if (document.activeElement !== input) input.value = get();
  };
  input.addEventListener('change', () => {
    const value = input.value.trim();
    if (!value) return sync();
    return set(value);
  });
  input.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter') input.blur();
  });
  syncs.push(sync);
  sync();
  return h('div', { class: 'field' }, h('label', { for: id, class: 'field-stack-label', title }, text), input);
}

// Fonts for text: the built-in ones, those added, and a way to add another. Figtree is the
// kernel's own; the other built-in fonts are fetched the first time they are used. All are the
// site's OFL fonts as static TTFs with overlapping outlines removed (see fonts/).
const CJK_FONT = 'Noto Sans HK';
const BUILT_IN_FONTS = [
  ['', 'Figtree', null],
  ['IBM Plex Mono', 'IBM Plex Mono', 'ibm-plex-mono-600-latin.ttf'],
  ['Manrope', 'Manrope', 'manrope-800-latin.ttf'],
  ['Unbounded', 'Unbounded', 'unbounded-700-latin.ttf'],
  // Chinese: all of Big5 and HKSCS, about 7 MB (see fonts/).
  [CJK_FONT, 'Noto Sans HK (中文)', 'noto-sans-hk-700-common.ttf']
];
const fonts = []; // names of the fonts added, in the order they were added
export const builtInLoads = new Map(); // name -> promise of whether the kernel has it
export let lastFont = ''; // the font new text is made in
const builtInFont = (name) => BUILT_IN_FONTS.find(([value]) => value === name);
export const fontKnown = (name) => !name || fonts.includes(name) || Boolean(builtInFont(name));

// Makes sure the kernel has a font before text is made in it. Returns false if it cannot be had:
// a built-in one that would not download, or an added one that is not on this device.
export function fontReady(name) {
  const built = builtInFont(name);
  if (!name || !built || !built[2]) return Promise.resolve(!name || fonts.includes(name) || Boolean(built));
  if (!builtInLoads.has(name)) {
    builtInLoads.set(name, fetch(new URL(`../fonts/${built[2]}`, import.meta.url))
      .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error('FONT_FETCH'))))
      .then((data) => kernel.call('font', { name, data }))
      .then(() => true, () => {
        builtInLoads.delete(name);
        return false;
      }));
  }
  return builtInLoads.get(name);
}

// Makes text with make(p). Words with a character the font lacks (typed in Chinese, say) are
// made in the Chinese font instead, p.font changed to it, when that has them all.
export async function textOp(p, make) {
  try {
    return await make(p);
  } catch (error) {
    if (error.message !== 'NO_GLYPH' || p.font === CJK_FONT || !(await fontReady(CJK_FONT))) throw error;
    p.font = CJK_FONT;
    return make(p);
  }
}

// target: what a font added from the menu is for, { body: id } or { sketch: id }.
export function fontPicker(current, set, target, disabled) {
  const fid = `field-${++fieldCount}`;
  const added = h('optgroup', { label: 'Added' }, ...fonts.map((name) => h('option', { value: name }, name)));
  const select = h('select', { id: fid, class: 'bed-select' },
    h('optgroup', { label: 'Built in' }, ...BUILT_IN_FONTS.map(([value, label]) => h('option', { value }, label))),
    fonts.length ? added : null,
    h('option', { value: '+' }, 'Add a font…'));
  const sync = () => {
    const name = current();
    if (disabled) select.disabled = disabled();
    // A font that is not here (a model from another device) still shows by name.
    if (!fontKnown(name) && ![...select.options].some((o) => o.value === name)) select.insertBefore(h('option', { value: name }, `${name} (not added)`), select.lastChild);
    select.value = name;
  };
  select.addEventListener('change', () => {
    if (select.value === '+') {
      sync();
      fontTarget = target;
      $('font-input').click();
      return;
    }
    lastFont = select.value;
    set(select.value);
  });
  syncs.push(sync);
  sync();
  return h('div', { class: 'field' }, h('label', { for: fid, class: 'field-stack-label' }, 'Font'), select);
}

// Adds a font to the kernel under a name not yet taken; returns the name, or null if it cannot be read.
export async function addFont(name, data) {
  try {
    await kernel.call('font', { name, data });
  } catch {
    return null;
  }
  if (!fonts.includes(name)) fonts.push(name);
  return name;
}

export const setSketchFont = (id, font) => changeSketch(id, (k) => (k.profile.kind === 'text' ? { profile: { ...k.profile, font } } : null), 'The lettering cannot be made in that font.');

let fontTarget = null; // the text a font being added is for
export async function fontChosen(file) {
  const target = fontTarget || {};
  fontTarget = null;
  if (!file) return;
  if (file.size > FONT_LIMIT) return void toast('That font file is too large (the limit is 10 MB).');
  const data = await file.arrayBuffer();
  let name = file.name.replace(/\.(ttf|otf|woff)$/i, '').trim().slice(0, 40) || 'Font';
  const taken = (one) => fonts.includes(one) || builtInFont(one);
  if (taken(name)) {
    let n = 2;
    while (taken(`${name} ${n}`)) n++;
    name = `${name} ${n}`;
  }
  const added = await addFont(name, data.slice(0));
  if (!added) return void toast('That file is not a font this app can read. Use a TTF, OTF or WOFF file.');
  const stored = await fontStore.load();
  await fontStore.save([...stored.filter((f) => f.name !== name), { name, data }]);
  lastFont = name;
  inspectorKey = null;
  const b = target.body != null && body(target.body);
  if (b && b.prim && b.prim.kind === 'text') setPrim(b.id, 'font', name);
  else if (target.sketch != null && sketchOf(target.sketch)) setSketchFont(target.sketch, name);
  else renderInspector();
}

// The Repeat and Align panels under their toolbar buttons, built each time one opens. Their fields
// keep their own syncs, apart from the inspector's.
function panel(build) {
  const saved = syncs;
  syncs = [];
  const children = build();
  const own = syncs;
  syncs = saved;
  return { children, sync: () => { for (const sync of own) sync(); } };
}

export function drawRepeatPanel(root = $('menu-repeat')) {
  const draw = () => {
    const { children, sync } = panel(() => {
      const ring = repeat.mode === 'ring';
      const go = h('button', { type: 'button', class: 'btn-primary' }, 'Repeat');
      go.addEventListener('click', () => {
        closeMenus();
        const ids = selectedIds();
        if (ids.length) repeatCopies(ids);
      });
      return [
        pictureChoice([['row', 'Row', 'Copies in a row', 'row'], ['ring', 'Ring', 'Copies in a ring', 'ring']], () => repeat.mode, (value) => { repeat.mode = value; draw(); }),
        numField({ label: 'Count', unit: '', whole: true, digits: 0, min: 2, max: 60, title: 'How many in all, this one included', get: () => repeat.count, set: (value) => { repeat.count = value; } }),
        ...(ring ? [
          numField({ label: 'Center X', title: 'Middle of the ring, left to right', get: () => repeat.cx, set: (value) => { repeat.cx = value; } }),
          numField({ label: 'Center Y', title: 'Middle of the ring, front to back', get: () => repeat.cy, set: (value) => { repeat.cy = value; } })
        ] : [
          numField({ label: 'Gap', min: 0, max: 1000, title: 'Space between neighbors', get: () => repeat.gap, set: (value) => { repeat.gap = value; } }),
          pictureChoice([['x', `Along ${axisLabel('x')}`, 'The row runs left to right', 'alongX'], ['y', `Along ${axisLabel('y')}`, 'The row runs front to back', 'alongY']],
            () => repeat.along, (value) => { repeat.along = value; draw(); }, 'is-small')
        ]),
        h('div', {}, go)
      ];
    });
    root.replaceChildren(...children);
    sync();
  };
  draw();
}

export function drawAlignPanel(root = $('menu-align')) {
  const button = (name, text, title, onClick, axis) => {
    const el = h('button', { type: 'button', class: 'align-btn', title, html: `${alignArt(name)}<span>${text}</span>` });
    if (axis) el.dataset.axis = axis;
    el.addEventListener('click', onClick);
    return el;
  };
  const mate = h('button', { type: 'button', class: 'align-btn align-mate', title: 'Tap a flat face of the object to move, or a drawing, then the flat face it meets',
    'aria-pressed': String(state.tool === 'pick-mate'), html: `${alignArt('faceToFace')}<span>Face to face</span>` });
  mate.addEventListener('click', () => {
    closeMenus();
    faceToFaceTool();
  });
  const row = (axis, names, touch) => [
    h('span', { class: 'axis', style: `color:${AXIS_COLORS[axis]}` }, axis.toUpperCase()),
    ...names.map(([text, title], k) => button(`align${axis.toUpperCase()}${['Low', 'Mid', 'High'][k]}`, text, `Line up the ${title}`, () => alignSelection(axis, k / 2), axis)),
    h('span', { class: 'align-rule', 'aria-hidden': 'true' }),
    button(`touch${axis.toUpperCase()}`, touch[0], touch[1], () => touchSelection(axis), axis)
  ];
  root.classList.add('menu-panel');
  root.replaceChildren(h('div', { class: 'align-grid' },
    ...row('x', [['Left', 'left sides'], ['Center', 'centers, left to right'], ['Right', 'right sides']],
      ['Beside', 'Put each object against the right side of the one selected before it']),
    ...row('y', [['Front', 'fronts'], ['Center', 'centers, front to back'], ['Back', 'backs']],
      ['Behind', 'Put each object against the back of the one selected before it']),
    ...row('z', [['Bottom', 'bottoms'], ['Middle', 'middles'], ['Top', 'tops']],
      ['On top', 'Put each object on top of the one selected before it']),
    mate));
  syncAlign();
}

// Lining up needs two objects or two drawings selected; Face to face chooses its own two by their faces. The panel
// stays open while objects are picked, so its buttons follow the selection (updateChrome).
// Drawings slide only within their own planes: an axis none of the selected drawings can move
// along (Z for drawings on the bed, say) has nothing to line up.
export function syncAlign() {
  const few = Math.max(selectedIds().length, selectedSketches().length) < 2;
  const drawings = selectedSketches().map(sketchOf).filter(Boolean);
  const along = (k, i) => Math.hypot(k.plane.x[i], G.vec.cross(k.plane.n, k.plane.x)[i]) > 1e-3;
  const movable = (axis) => !drawings.length || drawings.some((k) => along(k, 'xyz'.indexOf(axis)));
  for (const button of document.querySelectorAll('.align-grid .align-btn:not(.align-mate)')) button.disabled = few || !movable(button.dataset.axis);
  // Face to face meets the faces of solids; of drawings, it sets one on a face, and has nothing
  // to do with several.
  for (const button of document.querySelectorAll('.align-grid .align-mate')) button.disabled = drawings.length > 1 && state.tool !== 'pick-mate';
}

// The More menu, when the toolbar is too narrow for all its buttons: the icons of what is folded
// into it, and then the chosen one's panel in the same place.
export function drawMoreMenu() {
  const root = $('menu-more');
  root.classList.remove('menu-panel', 'menu-tiles');
  root.classList.add('menu-icons');
  const item = (source, open) => {
    const button = h('button', { type: 'button', role: 'menuitem', class: 'tool' });
    button.dataset.source = source.id;
    syncMoreTool(button);
    button.addEventListener('click', () => {
      root.classList.remove('menu-icons');
      open();
    });
    return button;
  };

  const mirrors = () => {
    root.classList.add('menu-tiles');
    root.replaceChildren(...[...$('menu-mirror').children].map((source) => {
      const button = source.cloneNode(true);
      button.addEventListener('click', () => {
        closeMenus();
        mirrorSelection(button.dataset.mirror);
      });
      return button;
    }));
  };
  const act = (fn) => () => { closeMenus(); fn(); };
  const open = {
    'btn-loft': () => { root.classList.add('menu-panel'); drawLoftPanel(root); },
    'btn-mirror': mirrors,
    'btn-repeat': () => { root.classList.add('menu-panel'); drawRepeatPanel(root); },
    'btn-align': () => drawAlignPanel(root),
    'btn-drop': act(placeOnBed),
    'btn-round': () => drawRoundPanel(root),
    'btn-dome': act(domeButton),
    'btn-hollow': act(hollowButton),
    'btn-offset': act(offsetButton),
    'btn-cut': act(toggleCut),
    'btn-match': act(() => addMatching()),
    'btn-group': act(groupButton)
  };
  const folded = foldedTools();
  root.style.setProperty('--cols', Math.min(folded.length, 5));
  root.replaceChildren(...folded.map((button) => item(button, open[button.id])));
}

// Keep the open menu in step with the toolbar, including asynchronous Hollow checks, and the
// names and icons of buttons that change with the selection (Matching part, Group).
export function syncMoreTool(button) {
  const source = $(button.dataset.source);
  button.disabled = source.disabled;
  button.setAttribute('aria-label', MORE_TEXT[source.id] || source.getAttribute('aria-label'));
  button.title = source.title;
  if (button.dataset.icon !== source.dataset.icon) {
    button.dataset.icon = source.dataset.icon;
    button.innerHTML = icon(source.dataset.icon);
  }
  if (source.hasAttribute('aria-pressed')) {
    button.setAttribute('role', 'menuitemcheckbox');
    button.setAttribute('aria-checked', source.getAttribute('aria-pressed'));
  }
}

// What the More menu's icons are called: panels end in an ellipsis.
const MORE_TEXT = {
  'btn-loft': 'Loft…', 'btn-mirror': 'Mirror…', 'btn-repeat': 'Repeat…', 'btn-align': 'Align…',
  'btn-drop': 'Place on the bed', 'btn-round': 'Round edges…', 'btn-dome': 'Dome', 'btn-hollow': 'Hollow', 'btn-offset': 'Offset', 'btn-cut': 'Cut in two'
};

// The toolbar buttons folded into More, in toolbar order.
function foldedTools() {
  return [...document.querySelectorAll('.toolbar [data-fold].is-folded')].map((el) => (el.matches('button') ? el : el.querySelector('button')));
}

// Loft, from the toolbar, for two selected drawings: which is the bottom and which the top, and
// how far apart they are. For one drawing on a face, the face is the bottom.
export function drawLoftPanel(root = $('menu-loft')) {
  const draw = () => {
    const { children, sync } = panel(() => {
      const pair = loftPair() || stackedPair();
      const top = pair ? null : faceLoft();
      const swap = h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Swap the bottom and the top', title: 'Swap the bottom and the top', html: icon('swap') });
      swap.addEventListener('click', () => {
        endLive();
        // Both drawings are selected the other way round: a one-tap loft's bottom becomes the top.
        state.sel = { type: 'sketches', ids: [pair.b.id, pair.a.id] };
        refresh();
        draw();
      });
      const go = h('button', { type: 'button', class: 'btn-primary', title: 'Joins the two outlines with straight sides' }, 'Loft');
      go.addEventListener('click', () => {
        closeMenus();
        loftSketches();
      });
      const name = (k) => () => drawName(k.profile);
      return [
        h('div', { class: 'make-art', html: picArt('loft') }),
        pair ? h('div', { class: 'icard-head loft-ends' }, readings([['Bottom', name(pair.a)], ['Top', name(pair.b)]]), swap) : null,
        top ? h('div', { class: 'icard-head loft-ends' }, readings([['Bottom', () => 'Face'], ['Top', name(top)]])) : null,
        numField({ label: 'Height', min: 0.2, max: 2000, title: top ? 'From the face to the drawing' : 'From the bottom drawing to the top one', get: () => loftHeight, set: (value) => { setLoftHeight(value); } }),
        numField({ label: 'Twist', unit: '°', digits: 1, min: -720, max: 720, title: 'Turns the top about its middle as the sides rise; negative turns it clockwise', get: () => loftTwist, set: (value) => { setLoftTwist(value); } }),
        pictureChoice(LOFT_SIDES, () => loftSmooth, (value) => { setLoftSmooth(value); sync(); }),
        h('div', {}, go)
      ].filter(Boolean);
    });
    root.replaceChildren(...children);
    sync();
  };
  draw();
}

// Folds buttons into More, one at a time in their data-fold order, whenever the toolbar would
// otherwise wrap; a group left empty is hidden with them.
export function fitToolbar() {
  const bar = document.querySelector('.toolbar');
  const tops = () => new Set([...bar.querySelectorAll('.tool:not(.menu .tool)')].filter((b) => b.offsetParent).map((b) => Math.round(b.getBoundingClientRect().top))).size;
  const foldable = [...bar.querySelectorAll('[data-fold]')].sort((a, b) => a.dataset.fold - b.dataset.fold);
  const groups = [...bar.querySelectorAll('.tool-group')];
  const tidy = () => {
    bar.classList.toggle('is-compact', foldable.some((el) => el.classList.contains('is-folded')));
    // More counts only while it is shown; the last group shown has no line after it.
    const shown = (el) => !el.classList.contains('is-folded') && !(el.classList.contains('tool-more') && !bar.classList.contains('is-compact'));
    for (const group of groups) group.classList.toggle('is-folded', ![...group.children].some(shown));
    const last = groups.filter((group) => !group.classList.contains('is-folded')).pop();
    for (const group of groups) group.classList.toggle('is-last', group === last);
  };
  const wasFolded = !$('menu-more').hidden && foldedTools();
  for (const el of foldable) el.classList.remove('is-folded');
  tidy();
  for (const el of foldable) {
    if (tops() <= 1) break;
    el.classList.add('is-folded');
    tidy();
  }
  if (wasFolded && wasFolded.length !== foldedTools().length) closeMenus((menu) => menu.id !== 'menu-more');
}

// Cut in two: across X, Y or Z at a typed place, or along a line drawn on a flat face. While its
// panel is open the cut is outlined on the model, and the line can be moved and turned.
let cutAxis = 2; // the axis last cut across
export let cutGuide = []; // the outline of the cut, as the ends of lines in the world
export let cutCorners = []; // the corners of that outline, for a cut across an axis
// The color the outline is drawn in, for the grip that drags it.
export const guideColor = () => getComputedStyle(document.documentElement).getPropertyValue('--p3-sketch').trim();
let cutShown = ''; // what the panel was last built for
export let cutSync = () => {};

// The object a cut would divide: the one selected, or the one whose face or edge is.
export function cutTarget() {
  const s = state.sel;
  const id = s.type === 'bodies' && s.ids.length === 1 ? s.ids[0] : s.type === 'face' || s.type === 'edges' || s.type === 'corners' ? s.bodyId : null;
  return id != null ? body(id) : null;
}
const cutMiddle = (b, axis) => { const box = meshOf(b).bbox; return (box[axis] + box[axis + 3]) / 2; };
export const cutEnds = (line) => [line.a, line.b].map((p) => G.fromPlane(line.plane, ...p));
// The selected flat face, which the line is drawn on.
export const cutFace = () => (state.cut && state.cut.axis === 'line' && state.sel.type === 'face' && state.sel.planar ? state.sel : null);
// The line's angle on its face, from 0° up to 180°.
function cutAngle({ a, b }) {
  const angle = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  return ((Math.round(angle * 10) / 10) % 180 + 180) % 180;
}

export function toggleCut() {
  const b = !state.cut && cutTarget();
  if (b) {
    endLive();
    if (state.tool !== 'select') setTool('select');
    // With a flat face picked already, the cut is along a line on it.
    const axis = state.sel.type === 'face' && state.sel.planar ? 'line' : cutAxis;
    state.cut = { bodyId: b.id, axis, at: axis === 'line' ? 0 : cutMiddle(b, axis), line: null };
  } else state.cut = null;
  syncCut();
  updateHandles();
  renderDims();
  updateChrome();
}

function setCutAxis(axis) {
  const b = cutTarget();
  if (!b || state.cut.axis === axis) return;
  Object.assign(state.cut, { axis, line: null, at: axis === 'line' ? 0 : cutMiddle(b, axis) });
  if (axis !== 'line') cutAxis = axis;
  syncCut();
  updateHandles();
  updateChrome();
}

// Keeps the cut with what is selected: it ends when no one object is, starts again on another
// object, and loses its line when the line's face is no longer the one selected.
export function syncCut() {
  const c = state.cut;
  const b = c && state.tool === 'select' ? cutTarget() : null;
  if (c && !b) state.cut = null;
  else if (c) {
    if (c.bodyId !== b.id) Object.assign(c, { bodyId: b.id, line: null, at: c.axis === 'line' ? 0 : cutMiddle(b, c.axis) });
    const s = state.sel;
    if (c.line && !(s.type === 'face' && s.face === c.line.face && s.key === c.line.key)) c.line = null;
  }
  showCut();
  const shown = state.cut ? `${state.cut.axis === 'line'}:${Boolean(state.cut.line)}` : '';
  if (shown !== cutShown) drawCutPanel();
  else cutSync();
}

// The cut on the model: its plane, outlined and faintly filled, around the object and, for a cut
// along a line, the line.
export function showCut() {
  const c = state.cut;
  const b = c && cutTarget();
  cutGuide = [];
  cutCorners = [];
  let ends = null;
  let ring = null;
  if (b && (c.axis !== 'line' || c.line)) {
    const box = meshOf(b).bbox;
    if (c.axis === 'line') {
      ends = cutEnds(c.line);
      const along = G.vec.unit(G.vec.sub(ends[1], ends[0]));
      const { n } = c.line.plane;
      // As far along the line, and as deep, as the object goes.
      const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => G.vec.sub([box[k & 1 ? 3 : 0], box[k & 2 ? 4 : 1], box[k & 4 ? 5 : 2]], ends[0]));
      const span = (dir) => { const at = corners.map((p) => G.vec.dot(p, dir)); return [Math.min(...at) - 4, Math.max(...at) + 4]; };
      const [u, v] = [span(along), span(n)];
      ring = [[u[0], v[0]], [u[1], v[0]], [u[1], v[1]], [u[0], v[1]]].map(([du, dv]) => G.vec.add(ends[0], G.vec.add(G.vec.mul(along, du), G.vec.mul(n, dv))));
    } else {
      const [u, v] = [0, 1, 2].filter((i) => i !== c.axis);
      const corner = (highU, highV) => {
        const p = [0, 0, 0];
        p[c.axis] = c.at;
        p[u] = highU ? box[u + 3] + 4 : box[u] - 4;
        p[v] = highV ? box[v + 3] + 4 : box[v] - 4;
        return p;
      };
      ring = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
      cutCorners = ring;
    }
    cutGuide = ring.flatMap((p, i) => [...p, ...ring[(i + 1) % 4]]);
  }
  view.setCutLine(ends);
  view.setCutPlane(ring);
  renderDists();
}

// What to do next for a cut along a line.
export function cutPrompt() {
  if (!cutFace()) return 'Tap a flat face to draw the line on';
  return state.cut.line ? '' : 'Drag across the face to draw the line';
}

export function applyCut() {
  const c = state.cut;
  const b = c && cutTarget();
  if (!b || (c.axis === 'line' && !c.line)) return;
  const o = [0, 0, 0];
  let n = [0, 0, 0];
  if (c.axis === 'line') {
    // The cut stands square to the face the line is on.
    const [from, to] = cutEnds(c.line);
    o.splice(0, 3, ...from);
    n = G.vec.unit(G.vec.cross(G.vec.sub(to, from), c.line.plane.n));
  } else {
    o[c.axis] = c.at;
    n[c.axis] = 1;
  }
  cutBody(b.id, o, n);
}

function drawCutPanel() {
  const root = $('cut-panel');
  const c = state.cut;
  cutShown = c ? `${c.axis === 'line'}:${Boolean(c.line)}` : '';
  cutSync = () => {};
  root.hidden = !c;
  if (!c) return root.replaceChildren();
  const { children, sync } = panel(() => {
    const line = c.axis === 'line';
    const go = h('button', { type: 'button', class: 'btn-primary' }, 'Cut');
    go.disabled = line && !c.line;
    go.addEventListener('click', applyCut);
    const prompt = line ? h('p', { class: 'panel-prompt', role: 'status' }) : null;
    if (prompt) syncs.push(() => { prompt.textContent = cutPrompt(); });
    const turn = (angle) => {
      const { a, b } = state.cut.line;
      const half = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const dir = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
      Object.assign(state.cut.line, { a: [mid[0] - dir[0] * half, mid[1] - dir[1] * half], b: [mid[0] + dir[0] * half, mid[1] + dir[1] * half] });
      showCut();
      updateHandles();
    };
    return [
      pictureChoice([...['x', 'y', 'z'].map((name, axis) => [axis, axisLabel(name), `Cut across the ${name.toUpperCase()} axis`, `cut${name.toUpperCase()}`]),
        ['line', 'Line', 'Cut along a line drawn on a flat face', 'cutLine']], () => state.cut.axis, setCutAxis, 'is-small'),
      prompt,
      line && c.line ? numField({ label: 'Angle', unit: '°', digits: 1, min: 0, max: 180, title: 'Which way the line runs across the face', get: () => cutAngle(state.cut.line), set: turn }) : null,
      line ? null : numField({ label: 'At', title: 'Where along that axis the cut goes; or drag the arrows on its outline', get: () => state.cut.at, set: (value) => { state.cut.at = value; showCut(); updateHandles(); } }),
      h('div', {}, go)
    ].filter(Boolean);
  });
  root.replaceChildren(...children);
  cutSync = sync;
  sync();
  return undefined;
}

// Drawing the line to cut along, on the selected face: a drag from one end to the other.
function cutLabel(at) {
  const { a, b } = state.cut.line;
  setLabel(`${U.length(Math.hypot(b[0] - a[0], b[1] - a[1]))} · ${G.fmt(cutAngle(state.cut.line), 1)}°`, () => ({ x: at.x, y: at.y - 40 }));
}
export function cutLineGesture(pending) {
  const face = cutFace();
  if (!face) return null;
  const had = state.cut.line;
  const { start, touch } = pending;
  // A drag on the line itself slides it across its face.
  if (had) {
    const [from, to] = cutEnds(had).map((p) => view.toScreen(V(p)));
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const t = Math.max(0, Math.min(1, ((start.x - from.x) * dx + (start.y - from.y) * dy) / (dx * dx + dy * dy || 1)));
    if (!from.behind && !to.behind && Math.hypot(start.x - (from.x + dx * t), start.y - (from.y + dy * t)) <= (touch ? 18 : 9)) return cutMoveGesture(start);
  }
  const hit = view.pick(start.x, start.y);
  if (!hit || hit.id !== face.bodyId || hit.face !== face.face) return null;
  const plane = G.planeFrom(face.point, face.n);
  const a = planeUV(plane, start);
  if (!a) return null;
  cursor('draw');
  return cutDrag((pos) => {
    const b = planeUV(plane, pos);
    if (!b) return false;
    state.cut.line = Math.hypot(b[0] - a[0], b[1] - a[1]) >= 1 ? { face: face.face, key: face.key, plane, a, b } : had;
    return state.cut.line !== had;
  }, had);
}

// One end of the line follows the pointer, which turns the line about its other end.
export function cutEndGesture(end) {
  const had = state.cut.line;
  const fixed = end === 'a' ? had.b : had.a;
  cursor('dragging');
  return cutDrag((pos) => {
    const p = planeUV(had.plane, pos);
    if (!p || Math.hypot(p[0] - fixed[0], p[1] - fixed[1]) < 1) return false;
    state.cut.line = { ...had, [end]: p };
    return true;
  }, had);
}

function cutMoveGesture(start) {
  const had = state.cut.line;
  const from = planeRaw(had.plane, start);
  if (!from) return null;
  cursor('dragging');
  return cutDrag((pos) => {
    const to = planeRaw(had.plane, pos);
    if (!to) return false;
    const by = [G.snapTo(to[0] - from[0], state.snap), G.snapTo(to[1] - from[1], state.snap)];
    state.cut.line = { ...had, a: [had.a[0] + by[0], had.a[1] + by[1]], b: [had.b[0] + by[0], had.b[1] + by[1]] };
    return true;
  }, had);
}

// A drag that changes the line: place(pos) sets it and says whether to show its size.
function cutDrag(place, had) {
  const show = () => {
    showCut();
    updateHandles();
    cutSync();
  };
  const stop = () => {
    setLabel(null);
    cursor('');
  };
  return {
    type: 'drag',
    move(pos) {
      const sized = place(pos);
      show();
      if (sized) cutLabel(pos);
      else setLabel(null);
    },
    end() {
      stop();
      syncCut();
      updateHandles();
      updateChrome();
    },
    cancel() {
      stop();
      if (!state.cut) return;
      state.cut.line = had;
      show();
    }
  };
}

// Section: the view cut open across X, Y or Z, to look inside. The model itself is not changed.
export let sectionSync = () => {};
export function setSection(next) {
  const box = modelBox();
  if (next && !box) return void toast('There is nothing to look inside yet.');
  state.section = next && { flip: false, ...next, at: next.at != null ? next.at : (box[next.axis] + box[next.axis + 3]) / 2 };
  syncSection();
  drawSectionPanel();
  updateChrome();
}

export function drawSectionPanel() {
  const root = $('section-panel');
  root.hidden = !state.section;
  sectionSync = () => {};
  if (!state.section) return root.replaceChildren();
  const { children, sync } = panel(() => {
    const span = () => { const box = modelBox(); const { axis } = state.section; return box ? [box[axis], box[axis + 3]] : [0, 0]; };
    const move = (at) => {
      state.section.at = at;
      syncSection();
      sync();
    };
    const flip = h('button', { type: 'button', class: 'btn-secondary' }, 'Show the other side');
    flip.addEventListener('click', () => setSection({ ...state.section, flip: !state.section.flip }));
    return [
      segmented(['X', 'Y', 'Z'].map((name, axis) => [axis, name, `Cut the view open across the ${name} axis`]), () => state.section.axis, (axis) => setSection({ axis })),
      numField({ label: 'At', title: 'Where along that axis the view is cut open; or drag the dashed frame', get: () => state.section.at, set: (value) => move(Math.max(span()[0], Math.min(span()[1], value))) }),
      h('div', {}, flip)
    ];
  });
  root.replaceChildren(...children);
  sectionSync = sync;
  sync();
}

// Rounds or chamfers every edge of each selected object.
const edgeAll = { chamfer: false, size: 1 };
export function drawRoundPanel(root = $('menu-round')) {
  root.classList.add('menu-panel');
  const draw = () => {
    const { children, sync } = panel(() => {
      const go = h('button', { type: 'button', class: 'btn-primary' }, 'Apply');
      go.addEventListener('click', () => {
        closeMenus();
        roundAll(selectedIds());
      });
      return [
        pictureChoice([[false, 'Round', 'Round every edge', 'round'], [true, 'Chamfer', 'Cut a flat bevel along every edge', 'chamfer']], () => edgeAll.chamfer, (value) => { edgeAll.chamfer = value; draw(); }),
        numField({ label: 'Size', min: 0.1, max: 100, title: 'The radius of the rounding, or the width cut from each edge', get: () => edgeAll.size, set: (value) => { edgeAll.size = value; } }),
        h('div', {}, go)
      ];
    });
    root.replaceChildren(...children);
    sync();
  };
  draw();
}

// Millimeters or inches, for every size shown and typed (js/units.js). The model does not change:
// only the snap step does, to the one in the same place among the new unit's round steps.
function setUnits(inch) {
  if (U.isInch() === inch) return;
  numpad.close();
  U.setInch(inch);
  store(UNITS_KEY, inch);
  state.snap = U.snapNow(state.snap);
  scheduleSave();
  // Everything that names the unit is made again: the Inspector, this panel and the chips
  // (which are made again when their unit is not the one in use: see staleChips).
  inspectorKey = null;
  drawSettingsPanel();
  refresh();
}

// Settings that belong to the printer and the workspace rather than to what is selected.
export let settingsSync = () => {};
export function drawSettingsPanel() {
  const root = $('menu-settings');
  const heading = (html, title) => h('h3', { class: 'icard-label', html, title });
  const { children, sync } = panel(() => [
    heading('Units', 'Sizes are shown and typed in these; files and exports are always in millimeters'),
    segmented([[false, 'mm'], [true, 'in']], U.isInch, setUnits, 'seg-mono'),
    heading('Print bed'),
    bedPicker(),
    numField({ label: 'Width', min: BED_MIN, max: BED_MAX, get: () => state.doc.bed.w, set: (w) => setBedSide({ w }) }),
    numField({ label: 'Depth', min: BED_MIN, max: BED_MAX, get: () => state.doc.bed.d, set: (d) => setBedSide({ d }) }),
    heading('Nozzle (<span class="nocase">mm</span>)', 'A push into a face stops when twice this is left behind it'),
    segmented(NOZZLES.map((value) => [value, G.fmt(value)]), () => state.nozzle, (value) => {
      state.nozzle = value;
      sync();
      scheduleSave();
    }, 'seg-mono'),
    heading(`Snap (<span class="nocase">${U.unitName()}</span>)`, 'The step for moves, pulls and sizes dragged on the model'),
    segmented(U.snaps().map((value) => [value, value ? U.len(value, 3) : 'Off']), () => state.snap, (value) => {
      state.snap = value;
      sync();
      scheduleSave();
    }, 'seg-mono'),
    // Only on a device where a pen has been used.
    ...(penSeen ? [
      heading('Draw with', 'With Pencil only, a finger turns the view and selects, but never draws'),
      segmented([[false, 'Pencil or finger'], [true, 'Pencil only']], () => pencilOnly, (value) => {
        setPencilOnly(value);
        store(PENCIL_ONLY_KEY, value);
        sync();
      }),
      heading('Pencil hover', 'Light up buttons and tiles under the Pencil held over the screen, as under a mouse'),
      segmented([[false, 'Off'], [true, 'On']], () => penHover, (value) => {
        setPenHover(value);
        store(PEN_HOVER_KEY, value);
        document.documentElement.classList.remove('pen-pointer');
        sync();
      })
    ] : [])
  ]);
  root.replaceChildren(...children);
  settingsSync = sync;
  sync();
}

function roundAll(ids) {
  return run(async () => {
    endLive();
    let doc = state.doc;
    const done = edgeAll.chamfer ? 'chamfered' : 'rounded';
    const left = [];
    let unfinished = false;
    for (const id of ids) {
      const b = bodyIn(doc, id);
      if (!b || b.mesh) continue;
      const payload = meshOf(b);
      const edges = Array.from({ length: payload.edgeGroups.length / 2 }, (_, e) => e).filter((e) => !G.isSeam(payload, e));
      let mesh;
      try {
        mesh = await op('fillet', { key: b.key, edges, radius: edgeAll.size, chamfer: edgeAll.chamfer, most: true });
      } catch (error) {
        toast(error.message === 'ROUND_TIMEOUT'
          ? `${b.name} has too many edges to try them all in time: none were ${done}. Select the edges to ${edgeAll.chamfer ? 'chamfer' : 'round'} instead.`
          : `No edge of ${b.name} can be ${done} that much. Try a smaller size.`);
        continue;
      }
      if (mesh.rounded < edges.length) left.push(`${mesh.rounded} of ${edges.length} edges of ${b.name}`);
      if (mesh.unfinished) unfinished = true;
      doc = withBody(doc, id, { key: mesh.key, prim: null });
    }
    if (doc !== state.doc) setDoc(doc);
    // Edges that could not take the size are left as they were.
    // On a shape with very many edges the search for them stops after a while (fillet in kernel-core.js).
    if (left.length) toast(`${left.join('; ')} were ${done}: the others are too short or tight for that size${unfinished ? ', or too many to try them all' : ''}.`);
  });
}

// Hollow from the toolbar: with a face selected, the number pad opens for the wall at once;
// with one object selected, the next tap chooses the face to leave open. It is offered once a
// face has been found that can be left open (canHollow).
export function hollowButton() {
  const s = state.sel;
  if (s.type === 'face') return openHollowPad();
  if (selectedIds().length !== 1) return undefined;
  setTool(state.tool === 'pick-hollow' ? 'select' : 'pick-hollow');
  return undefined;
}

export async function openHollowPad() {
  const s = state.sel;
  if (s.type !== 'face') return;
  if (liveValue() !== 0) return void toast('Select the face again to hollow from it.');
  const check = hollowCheck(s);
  // While the checker is busy with a hollow or a merge the face is not asked about yet.
  if (check.open === undefined && checkerTaken) return;
  if (check.open === undefined) {
    const done = slowNotice();
    await whenKnown(check);
    done();
  }
  if (state.sel !== s || check.open === undefined) return;
  // A face tapped after Hollow that cannot be left open: the next tap chooses another.
  if (check.open === false) {
    select({ type: 'bodies', ids: [s.bodyId] });
    setTool('pick-hollow');
    return void toast(MESSAGES.OTHER_HOLLOW_FACE);
  }
  // It takes no wall thicker than fits. Until the thickest wall is found, it starts from the
  // thickest found to fit so far if its own wall was found not to.
  const max = check.max ?? 100;
  const fits = check.max ?? (check.hi == null || hollowWall < check.hi ? hollowWall : check.lo);
  openPad({ name: 'Hollow', value: Math.min(hollowWall, fits), min: HOLLOW_MIN, max, apply: (wall) => { setHollowWall(wall); hollowBody(s, wall); } });
}
