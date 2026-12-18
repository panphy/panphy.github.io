/* PanPhy3D units. Every length is millimeters in the model, in files and in what is exported.
   This is only how lengths are shown and typed: in millimeters, or in inches. Everything that
   shows or reads a length goes through here, so the choice is made in one place (setInch). */

export const MM_PER_INCH = 25.4;
let inch = false;

export const isInch = () => inch;
export const setInch = (on) => { inch = Boolean(on); };
export const unitName = () => (inch ? 'in' : 'mm');

// A length in millimeters as the number shown, and a number typed as millimeters.
export const shown = (mm) => (inch ? mm / MM_PER_INCH : mm);
export const typed = (value) => (inch ? value * MM_PER_INCH : value);

// Rounded first to twelve figures: 3/16 in, kept as 4.7625 mm, came back a hair under 0.1875 and
// was shown as 0.187 where 1/16 shows as 0.063.
const plain = (value, digits) => {
  const rounded = Number(Number(value.toPrecision(12)).toFixed(digits));
  return String(Object.is(rounded, -0) ? 0 : rounded);
};

// A length as text without its unit. digits: the decimal places in millimeters; an inch being
// some 25 of them, inches are given one place more.
export const len = (mm, digits = 2) => plain(shown(mm), inch ? digits + 1 : digits);
// The same with its unit: "12.5 mm", "0.492 in".
export const length = (mm, digits = 2) => `${len(mm, digits)} ${unitName()}`;
// A volume in cubic millimeters, as cubic centimeters or cubic inches.
export const volume = (mm3) => (inch ? `${plain(mm3 / MM_PER_INCH ** 3, 3)} in³` : `${plain(mm3 / 1000, 2)} cm³`);

// The steps a drag can snap to, in millimeters, 0 for none: round numbers in each unit.
const SNAPS = { mm: [0, 0.1, 0.5, 1, 5], in: [0, 0.005, 0.025, 0.05, 0.25].map((step) => step * MM_PER_INCH) };
export const snaps = () => SNAPS[unitName()];
const nearly = (a, b) => Math.abs(a - b) < 1e-9;
export const isSnap = (step) => [...SNAPS.mm, ...SNAPS.in].some((one) => nearly(one, step));
// A snap step as one of the unit now shown: the step in the same place among the other unit's.
export function snapNow(step) {
  const list = snaps();
  if (list.some((one) => nearly(one, step))) return list.find((one) => nearly(one, step));
  const other = SNAPS[inch ? 'mm' : 'in'];
  const at = other.findIndex((one) => nearly(one, step));
  return list[at < 0 ? 3 : at];
}
