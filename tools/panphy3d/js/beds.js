/* PanPhy3D print beds. A bed is { w, d } in millimeters, with custom: true where the size was typed
   or Custom was chosen. Only a printer chosen from the menu has a height limit: a custom bed has
   none, even at the size of a listed printer. A bed saved before Custom was kept has no mark, and
   counts as the printer of its size, if there is one. Also what keeps an object from printing on
   a bed, and the words for it. */
import * as U from './units.js?v=20261212g';

// Common print beds, width by depth by the tallest print in millimeters, with printers that have
// them. The sizes are the makers' own.
export const BEDS = [
  [180, 180, 180, 'Bambu Lab A1 mini, Prusa MINI+'],
  [220, 220, 250, 'Creality Ender-3'],
  [250, 210, 220, 'Prusa MK4'],
  [256, 256, 256, 'Bambu Lab A1, P1S, X1C'],
  [300, 300, 400, 'Creality CR-10']
];

// The shortest and longest side a bed may have.
export const BED_MIN = 20;
export const BED_MAX = 1000;

// The place in BEDS of the printer a bed belongs to, or -1 for a custom one.
export const printerOf = (bed) => (bed.custom ? -1 : BEDS.findIndex(([w, d]) => w === bed.w && d === bed.d));

// The tallest print the bed's printer can make, or Infinity where that is not known.
export const heightOf = (bed) => BEDS[printerOf(bed)]?.[2] ?? Infinity;

// A bed from a file, which can come from anywhere, as one the app can use.
export function cleanBed(data) {
  const side = (value) => (Number.isFinite(value) ? Math.max(BED_MIN, Math.min(BED_MAX, value)) : 180);
  return { w: side(data?.w), d: side(data?.d), ...(data?.custom === true ? { custom: true } : {}) };
}

const TOL = 0.01;

// Everything that would go wrong when printing an object with this box on this bed, as
// { kind, by }, by being the length in question, if any. held: it rests on the bed or on something
// that does; overhangs: it has faces that need support, which is left out while the object is above
// or below the bed, where its underside always does.
export function problemsOf(box, bed, { held, overhangs }) {
  const tallest = heightOf(bed);
  const below = box[2] < -TOL;
  const floating = !below && !held;
  return [
    (box[0] < -bed.w / 2 - TOL || box[3] > bed.w / 2 + TOL || box[1] < -bed.d / 2 - TOL || box[4] > bed.d / 2 + TOL) && { kind: 'off' },
    below && { kind: 'below' },
    floating && { kind: 'floating', by: box[2] },
    box[5] > tallest + TOL && { kind: 'tall', by: box[5] - tallest },
    overhangs && !below && !floating && { kind: 'overhangs' }
  ].filter(Boolean);
}

// Each kind's words for one object, and for a number of them.
const WORDS = {
  off: [() => 'Off the bed', (n) => `${n} off the bed`],
  below: [() => 'Below the bed', (n) => `${n} below the bed`],
  floating: [(by) => `Floating ${U.length(by)} up`, (n) => `${n} floating`],
  tall: [(by) => `Too tall by ${U.length(by)}`, (n) => `${n} too tall`],
  overhangs: [() => 'Overhangs need support', (n) => `${n} need support`]
};
export const problemText = ({ kind, by }) => WORDS[kind][0](by);

// The problems of all the objects (a list for each) in a few words: each kind once, with how many
// objects have it where more than one does, so that it stays short however many objects there are.
export function problemSummary(lists) {
  const all = lists.flat();
  return Object.keys(WORDS).flatMap((kind) => {
    const found = all.filter((one) => one.kind === kind);
    if (!found.length) return [];
    return [found.length === 1 ? problemText(found[0]) : WORDS[kind][1](found.length)];
  });
}
