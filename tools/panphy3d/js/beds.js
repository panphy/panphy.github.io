/* PanPhy3D print beds. A bed is { w, d } in millimeters, with custom: true where the size was typed
   or Custom was chosen. Only a printer chosen from the menu has a height limit: a custom bed has
   none, even at the size of a listed printer. A bed saved before Custom was kept has no mark, and
   counts as the printer of its size, if there is one. */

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
