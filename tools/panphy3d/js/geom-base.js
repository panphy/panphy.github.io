/* PanPhy3D geometry: vectors, numbers as shown and typed, and the planes drawings lie in.
   Part of geom.js, which other files import. Points are [x, y, z] arrays in millimeters. */

export const GROUND = { o: [0, 0, 0], x: [1, 0, 0], n: [0, 0, 1] };

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const vec = { sub, add, mul, dot, cross, len, unit };

// Numbers for display: up to two decimals, no trailing zeros, no negative zero.
export function fmt(value, digits = 2) {
  const rounded = Number(value.toFixed(digits));
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

// The number typed in a field, or NaN for what is not one, such as 3/8, of which only the 3 would
// count. A decimal comma, a power of ten (1e3) and a unit after the number are taken.
// A comma between groups of three digits (1,000 or 1,234.5) is one that marks off thousands, for a
// reader whose language writes a decimal point: taken for a decimal comma, 1,000 was 1. For a
// reader who writes a decimal comma (decimalComma: by the browser's language), 1,000 stays 1.
const writesComma = (() => {
  try {
    return new Intl.NumberFormat().formatToParts(1.5).some((part) => part.type === 'decimal' && part.value === ',');
  } catch {
    return false;
  }
})();
export function typedNumber(text, decimalComma = writesComma) {
  let typed = text.replace('\u2212', '-');
  if (!decimalComma && /^\s*[+-]?[1-9]\d{0,2}(?:,\d{3})+(?:\.\d*)?(?:\s|[a-z°%"]|$)/i.test(typed)) typed = typed.replace(/,/g, '');
  const [, number] = /^\s*([+-]?(?:\d+[.,]?\d*|[.,]\d+)(?:e[+-]?\d+)?)\s*(?:mm|in|°|%|")?\s*$/i.exec(typed) || [];
  return number === undefined ? NaN : Number(number.replace(',', '.'));
}

// A value typed just outside a range whose ends were shown rounded to a step: the end itself.
export function withinShown(value, min, max, step) {
  const near = step * 0.5 + 1e-9;
  return value < min && value >= min - near ? min : value > max && value <= max + near ? max : value;
}

export function snapTo(value, step) {
  return step > 0 ? Math.round(value / step) * step : Math.round(value * 100) / 100;
}

// Where the copies of a grid go (Repeat), as [dx, dy] moves from the original, which stays in the
// first place: row by row toward +Y, each row toward +X. Staggered, every other row (the second,
// fourth, ...) is moved half a step along X, as bricks or the rings of a chainmail sheet are.
export function gridSteps(cols, rows, stepX, stepY, staggered = false) {
  const moves = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (r || c) moves.push([c * stepX + (staggered && r % 2 ? stepX / 2 : 0), r * stepY]);
  }
  return moves;
}

// How many steps (a vector) a copy made at a point goes from it: the fewest, at least one, that
// leave it on none of the points already taken, so that copies pasted again land side by side.
export function clearSteps(point, step, taken) {
  let n = 1;
  while (taken.some((one) => len(sub(one, add(point, mul(step, n)))) < 0.01)) n++;
  return n;
}

// ---------- Drawing planes ----------

// The plane through a point with a normal. Its origin is the point of the plane nearest the world
// origin and its x axis is level, so a snapped drawing lands on whole millimeters of the world.
export function planeFrom(point, normal) {
  const n = unit(unit(normal).map((value) => Math.round(value * 1e6) / 1e6));
  const level = Math.abs(n[2]) > 0.999 ? [1, 0, 0] : unit(cross([0, 0, 1], n));
  return { o: mul(n, Math.round(dot(n, point) * 1e5) / 1e5), x: level, n };
}

function planeY(plane) {
  return cross(plane.n, plane.x);
}

export function toPlane(plane, point) {
  const d = sub(point, plane.o);
  return [dot(d, plane.x), dot(d, planeY(plane))];
}

export function fromPlane(plane, u, v) {
  return add(plane.o, add(mul(plane.x, u), mul(planeY(plane), v)));
}

// Where the origin of plane b is in plane a's own coordinates, when the two are one flat surface
// read the same way round (so a drawing on b is one on a, slid that far); null when they are not.
export function planeShift(a, b) {
  const same = dot(a.n, b.n) > 1 - 1e-9 && dot(a.x, b.x) > 1 - 1e-9 && Math.abs(dot(sub(b.o, a.o), a.n)) < 1e-4;
  return same ? toPlane(a, b.o).map((value) => Math.round(value * 1e6) / 1e6 + 0) : null;
}
