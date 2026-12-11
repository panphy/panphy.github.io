/* PanPhy3D sweep: a section carried along a line (a drawing of kind `line`, made with the Sweep
   tool: see outline2d in geom.js). This is the Inspector's side of it: the Sweep card of a line,
   or of a line and the drawing to carry along it, and the fields of a solid made by one, a
   primitive of kind `sweep` that keeps what it was made from:
     p = { path: { profile }, section: 'round' | 'square' | { profile, wall? }, size?, preset?, open? }
   A drawing is set on the line by the middle of the box round it. One drawn for the purpose, on
   the board Custom puts up, is a shape alone: it is made the size the Section field says (the
   longer side of its box), and that field scales it afterwards.
   The section is one of the common ones (SECTIONS), or a drawing. A round or a square one is kept
   by its name and size. Any other common one is kept as the drawing it comes to (presetSection),
   which is all the kernel needs, with what it was made from beside it (preset: { name, size,
   height, wall }), so its sizes can still be changed.
   Before there were lines the path was the outline of a drawing, which a polygon or a freehand
   one could be followed along without its closing side (open): such solids are still read, and
   their fields still shown. The geometry is alongPath in kernel-core.js. The app's own pieces
   come in through `app`, so this file needs none of the app's parts (app-*.js). */

export const SWEEP_MESSAGES = {
  NO_SWEEP: 'A sweep carries a section of one outline along one line.',
  TIGHT_SWEEP: 'The path bends too tightly for a section that wide. Make the section smaller, or the bend wider.',
  SHARP_SWEEP: 'The line turns too sharply there for this section. Open up the corner, or choose a round section.'
};

// In a sweep made along a drawing's outline, a polygon or freehand outline can be followed without
// the side that closes it. A line has its own two ends, or is closed.
export const canOpen = (profile) => profile.kind === 'poly' || profile.kind === 'free';

// The common sections: [name, what it is called, the sizes it has]. size is how wide it is;
// height, how tall, where that is not its width; wall, how thick its walls are.
export const SECTIONS = [
  ['round', 'Round', ['size']],
  ['tube', 'Tube', ['size', 'wall']],
  ['half', 'Half round', ['size']],
  ['square', 'Square', ['size']],
  ['flat', 'Flat bar', ['size', 'height']],
  ['angle', 'Angle', ['size', 'wall']],
  ['channel', 'Channel', ['size', 'height', 'wall']]
];
const sizesOf = (name) => (SECTIONS.find(([one]) => one === name) || [0, 0, []])[2];
const isSize = (value) => typeof value === 'number' && value > 0 && value <= 2000;

// A common section as a drawing, { profile, wall }: across is to the outside of the path, up is
// up. Null for a round or a square one, which the kernel is asked for by name, and for a name
// that is none of them. A wall is never so thick that nothing is left of the shape.
export function presetSection({ name, size, height, wall }) {
  const [w, tall] = [size, height];
  if (name === 'tube') return { profile: { kind: 'circle', cx: 0, cy: 0, r: w / 2 }, wall: { t: Math.min(wall, 0.45 * w), out: false } };
  // Flat side down, so it lies on the bed.
  if (name === 'half') return { profile: { kind: 'poly', pts: [[-w / 2, 0], [w / 2, 0]], bulges: [0, w / 2] } };
  if (name === 'flat') return { profile: { kind: 'rect', cx: 0, cy: 0, w, h: tall } };
  if (name === 'angle') {
    const t = Math.min(wall, 0.9 * w);
    return { profile: { kind: 'poly', pts: [[0, 0], [w, 0], [w, t], [t, t], [t, w], [0, w]] } };
  }
  if (name === 'channel') {
    const t = Math.min(wall, 0.45 * w, 0.9 * tall);
    return { profile: { kind: 'poly', pts: [[0, 0], [w, 0], [w, tall], [w - t, tall], [w - t, t], [t, t], [t, tall], [0, tall]] } };
  }
  return null;
}

// What a choice of section comes to in a sweep's p: every one of section, size and preset, with
// undefined for those it has not, so that it can replace another choice's.
// choice: { section: a name, size, height, wall }.
export function sectionOf(choice) {
  const drawn = presetSection({ ...choice, name: choice.section });
  if (!drawn) return { section: choice.section === 'square' ? 'square' : 'round', size: choice.size, preset: undefined };
  const preset = { name: choice.section, size: choice.size };
  for (const one of sizesOf(choice.section).slice(1)) preset[one] = choice[one];
  return { section: drawn, size: undefined, preset };
}

// The choice a sweep's p was made with, to show and to change: its section is 'custom' where it
// is a drawing of the user's own.
export function chosenOf(p, fallback = {}) {
  if (typeof p.section === 'string') return { ...fallback, section: p.section, size: p.size };
  return p.preset ? { ...fallback, ...p.preset, section: p.preset.name } : { ...fallback, section: 'custom' };
}

// What the kernel is asked to make. path: a line; section: a drawing ({ profile, wall }), or null
// for one of the common sections, as choice says.
export function sweepOf(path, section, choice) {
  const made = section ? { section: { profile: section.profile, ...(section.wall ? { wall: section.wall } : {}) } } : sectionOf(choice);
  return {
    path: { profile: path.profile },
    ...Object.fromEntries(Object.entries(made).filter(([, value]) => value !== undefined)),
    ...(choice.open && canOpen(path.profile) ? { open: true } : {})
  };
}

// A sweep read from a file, checked: cleanProfile and cleanWall are the app's own checks of a
// drawing. Null for anything that is not one.
export function cleanSweep(p, { cleanProfile, cleanWall, walled }) {
  const profile = p && p.path && cleanProfile(p.path.profile);
  if (!profile) return null;
  const open = p.open === true && canOpen(profile) ? { open: true } : {};
  if (p.section === 'round' || p.section === 'square') {
    return typeof p.size === 'number' && p.size > 0 && p.size <= 2000 ? { path: { profile }, section: p.section, size: p.size, ...open } : null;
  }
  // A common section is made again from what it was made from, so the two always agree.
  const from = p.preset;
  if (from && presetSection({ name: from.name, size: 1, height: 1, wall: 1 }) && sizesOf(from.name).every((one) => isSize(from[one]))) {
    const { section, preset } = sectionOf({ ...from, section: from.name });
    return { path: { profile }, section, preset, ...open };
  }
  const shape = p.section && cleanProfile(p.section.profile);
  if (!shape) return null;
  const wall = walled.includes(shape.kind) ? cleanWall(p.section.wall) : null;
  return { path: { profile }, section: { profile: shape, ...(wall ? { wall } : {}) }, ...open };
}

const ENDS = [[false, 'Closed', 'Follow the whole outline, back to where it starts'], [true, 'Open', 'Leave out the side that closes the outline, for a path with two ends']];
const SIZE_TEXT = {
  size: ['Section', 'How wide the section is'],
  height: ['Section height', 'How tall the section is'],
  wall: ['Wall', 'How thick the walls of the section are']
};
// A picture of each section, cut across, for its button: the outside of the path is to the right.
const SECTION_ART = {
  round: '<circle cx="13" cy="13" r="8.5"/>',
  tube: '<path fill-rule="evenodd" d="M13 4.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zm0 3.6a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.8z"/>',
  half: '<path d="M3.5 18a9.5 9.5 0 0 1 19 0z"/>',
  square: '<rect x="5" y="5" width="16" height="16"/>',
  flat: '<rect x="3.5" y="9" width="19" height="8"/>',
  angle: '<path d="M5 5h4.5v11.5H21V21H5z"/>',
  channel: '<path d="M4 6h4.5v10.5h9V6H22v15H4z"/>',
  custom: '<path class="is-open" d="M6 17c-3-5 1-11 7-11 3 0 4 2 6 2 3 0 4 5 1 9-2 3-6 4-9 3-2-.6-4-1-5-3z"/>'
};
const sectionArt = (name) => `<svg viewBox="0 0 26 26" aria-hidden="true" focusable="false">${SECTION_ART[name]}</svg>`;

export function createSweep(app) {
  const { h, card, numField, segmented, readings } = app;
  const choice = { section: 'round', size: 6, height: 3, wall: 1.5, open: false }; // as last chosen, for the next sweep

  const goButton = (run) => {
    const go = h('button', { type: 'button', class: 'btn-primary' }, 'Sweep');
    go.addEventListener('click', run);
    return h('div', {}, go);
  };
  const ends = (profile, get, set) => (canOpen(profile) ? [segmented(ENDS, get, set)] : []);

  // The sections to choose from, as pictures: the common ones, and Custom, which is drawn on a
  // board at the start of the line (pick puts it up). get() says which is chosen.
  const picker = (get, set, pick) => h('div', { class: 'field' }, h('div', { class: 'seg wire-seg section-seg', style: '--n:4', role: 'group', 'aria-label': 'Section' },
    ...[...SECTIONS, ['custom', 'Custom']].map(([name, text]) => {
      const title = name === 'custom' ? 'Custom: draw the shape of the section on a board' : text;
      const button = h('button', { type: 'button', 'aria-label': text, title, html: sectionArt(name) });
      button.addEventListener('click', () => (name === 'custom' ? pick() : set(name)));
      // While the section is being drawn, Custom is the one that is lit.
      app.onSync(() => button.setAttribute('aria-pressed', String(app.drawing() ? name === 'custom' : get() === name)));
      return button;
    })));
  // The sizes of the section that is chosen: now() is the choice, set(name, value) changes it.
  const sizeFields = (name, now, set) => sizesOf(name).map((one) => numField({ label: SIZE_TEXT[one][0], title: SIZE_TEXT[one][1], min: 0.2, max: 500, get: () => now()[one], set: (value) => set(one, value) }));

  // For a selected line: one of the common sections along it, or a drawing that is tapped.
  function pathCard(id) {
    return card('Sweep',
      picker(() => choice.section, (name) => {
        choice.section = name;
        app.redraw(); // another section has other sizes
      }, () => app.drawSection()),
      ...sizeFields(choice.section, () => choice, (name, value) => {
        choice[name] = value;
        app.syncFields();
      }),
      goButton(() => app.sweep(id, null, choice)));
  }

  // For a line and a drawing, both selected: the drawing, as the section, along the line.
  function pairCard([pathId, sectionId]) {
    const section = app.sketchOf(sectionId);
    return card('Sweep',
      readings([['Section', () => app.drawName(section.profile)]]),
      goButton(() => app.sweep(pathId, sectionId, choice)));
  }

  // The fields of a solid made by a sweep, above its Width, Depth and Height: what was chosen for
  // it can still be changed, until it is reshaped. Another section takes the sizes last used
  // for what the solid's own does not say.
  function solidFields(id, get) {
    const p = () => get().prim.p;
    const now = () => chosenOf(p(), choice);
    const change = (patch) => app.setPrim(id, sectionOf({ ...now(), ...patch }));
    // A section of the user's own is a shape: Section is the longer side of the box round it,
    // and changing it scales the shape.
    const own = now().section === 'custom' ? [numField({ label: SIZE_TEXT.size[0], title: 'The longer of the section’s width and height', min: 0.2, max: 500,
      get: () => app.sideOf(p().section.profile), set: (value) => app.setPrim(id, { section: { ...p().section, profile: app.fitted(p().section.profile, value) } }) })] : [];
    return [
      picker(() => now().section, (name) => { if (name !== now().section) change({ section: name }); }, () => app.drawSection()),
      ...sizeFields(now().section, now, (name, value) => change({ [name]: value })),
      ...own,
      ...ends(p().path.profile, () => Boolean(p().open), (value) => app.setPrim(id, 'open', value))
    ];
  }

  return { pathCard, pairCard, solidFields, choice };
}
