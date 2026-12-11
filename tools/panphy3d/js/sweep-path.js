/* PanPhy3D sweep: a section carried along the outline of a drawing. This is the Inspector's side
   of it: the Sweep card of a drawing (the path), or of two (the path, then the section), and the
   fields of a solid made by one, a primitive of kind `sweep` that keeps what it was made from:
     p = { path: { profile }, section: 'round' | 'square' | { profile, wall? }, size?, open? }
   The geometry is alongPath in kernel-core.js. The app's own pieces come in through `app`, so this
   file needs none of the app's parts (app-*.js). */

export const SWEEP_MESSAGES = {
  NO_SWEEP: 'A sweep follows one outline, with a section of one outline.',
  TIGHT_SWEEP: 'The path bends too tightly for a section that wide. Make the section smaller, or the bend wider.'
};

// A polygon or freehand outline can be followed without the side that closes it: a hook, a handle.
export const canOpen = (profile) => profile.kind === 'poly' || profile.kind === 'free';

// What the kernel is asked to make. path, section: drawings ({ profile, wall }); section null for
// a round or square one, of choice's kind and size.
export function sweepOf(path, section, choice) {
  return {
    path: { profile: path.profile },
    ...(section ? { section: { profile: section.profile, ...(section.wall ? { wall: section.wall } : {}) } } : { section: choice.section, size: choice.size }),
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
  const shape = p.section && cleanProfile(p.section.profile);
  if (!shape) return null;
  const wall = walled.includes(shape.kind) ? cleanWall(p.section.wall) : null;
  return { path: { profile }, section: { profile: shape, ...(wall ? { wall } : {}) }, ...open };
}

const SHAPES = [['round', 'Round'], ['square', 'Square']];
const ENDS = [[false, 'Closed', 'Follow the whole outline, back to where it starts'], [true, 'Open', 'Leave out the side that closes the outline, for a path with two ends']];

export function createSweep(app) {
  const { h, card, segmented, numField, readings, icon } = app;
  const choice = { section: 'round', size: 6, open: false }; // as last chosen, for the next sweep

  const goButton = (run) => {
    const go = h('button', { type: 'button', class: 'btn-primary' }, 'Sweep');
    go.addEventListener('click', run);
    return h('div', {}, go);
  };
  const ends = (profile, get, set) => (canOpen(profile) ? [segmented(ENDS, get, set)] : []);
  // A choice for the next sweep: the buttons that show it are brought into step.
  const choose = (name) => (value) => {
    choice[name] = value;
    app.syncFields();
  };

  // For one selected drawing: a round or square section along it.
  function pathCard(id) {
    const path = app.sketchOf(id);
    return card('Sweep',
      segmented(SHAPES, () => choice.section, choose('section')),
      numField({ label: 'Section', min: 0.2, max: 500, title: 'How wide the round or square section is', get: () => choice.size, set: choose('size') }),
      ...ends(path.profile, () => choice.open, choose('open')),
      goButton(() => app.sweep(id, null, choice)));
  }

  // For two selected drawings: the second, as the section, along the first.
  function pairCard([pathId, sectionId]) {
    const [path, section] = [app.sketchOf(pathId), app.sketchOf(sectionId)];
    const swap = h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Swap the path and the section', title: 'Swap the path and the section', html: icon('swap') });
    swap.addEventListener('click', () => app.selectSketches([sectionId, pathId]));
    return card('Sweep',
      h('div', { class: 'icard-head loft-ends' }, readings([['Path', () => app.drawName(path.profile)], ['Section', () => app.drawName(section.profile)]]), swap),
      ...ends(path.profile, () => choice.open, choose('open')),
      goButton(() => app.sweep(pathId, sectionId, choice)));
  }

  // The fields of a solid made by a sweep, above its Width, Depth and Height: what was chosen for
  // it can still be changed, until it is reshaped.
  function solidFields(id, get) {
    const p = () => get().prim.p;
    const round = typeof p().section === 'string';
    return [
      ...(round ? [segmented(SHAPES, () => p().section, (value) => app.setPrim(id, 'section', value)),
        numField({ label: 'Section', min: 0.2, max: 500, title: 'How wide the round or square section is', get: () => p().size, set: (value) => app.setPrim(id, 'size', value) })] : []),
      ...ends(p().path.profile, () => Boolean(p().open), (value) => app.setPrim(id, 'open', value))
    ];
  }

  return { pathCard, pairCard, solidFields, choice };
}
