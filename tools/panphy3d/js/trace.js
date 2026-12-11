/* PanPhy3D: traces the dark parts of a picture (or its light parts) as the outlines of one flat
   shape to pull up, as svg.js reads them from an SVG file. The picture comes as its pixels,
   { width, height, data } with four bytes a pixel (red, green, blue, alpha), already made small
   enough to trace (TRACE_SIDE along its longer side). Pixels darker than the threshold are
   inside the shape. Its outlines follow the pixels' edges, so they are then straightened
   (simplified) and, away from their corners, rounded into curves. y points up in what comes
   back, and the shape is centered on the origin, a pixel to a unit. */

export const TRACE_SIDE = 360;
const MAX_LOOPS = 400;
const MAX_SIDES = 5000;
const SPECK = 6; // square pixels: smaller outlines are noise
const STRAIGHTEN = 1; // pixels: how far an outline may be moved to lose its steps
const CORNER = Math.cos((55 * Math.PI) / 180); // a turn sharper than 55° stays a corner
const BOW = 0.12; // pixels: a curve that bows less than this from its chord is drawn straight

// 1 for each pixel inside the shape: darker than the threshold (0 to 255), or lighter with
// light on. A see-through pixel counts as white paper showing through.
export function maskOf({ width, height, data }, threshold, light = false) {
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < mask.length; i++) {
    const a = data[i * 4 + 3] / 255;
    const lum = (0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) * a + 255 * (1 - a);
    mask[i] = (lum < threshold) !== light ? 1 : 0;
  }
  return mask;
}

// The borders between inside and outside, as closed loops of pixel corners [x, y] (y down) where
// the border turns, each walked with the inside on its right. Pixels that touch only at a corner
// are not joined.
export function bordersOf(mask, width, height) {
  const inside = (x, y) => x >= 0 && y >= 0 && x < width && y < height && mask[y * width + x] === 1;
  const W = width + 1;
  // For each corner, the edges that leave it, by direction: 0 east, 1 south, 2 west, 3 north.
  const out = new Map();
  const add = (x, y, dir) => {
    const key = y * W + x;
    if (!out.has(key)) out.set(key, []);
    out.get(key).push(dir);
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!inside(x, y)) continue;
      if (!inside(x, y - 1)) add(x, y, 0);
      if (!inside(x + 1, y)) add(x + 1, y, 1);
      if (!inside(x, y + 1)) add(x + 1, y + 1, 2);
      if (!inside(x - 1, y)) add(x, y + 1, 3);
    }
  }
  const STEP = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  // Where two borders cross at a corner, the turn to the right stays round the same pixels; then
  // straight on, then left.
  const chosen = (dirs, dir) => [(dir + 1) % 4, dir, (dir + 3) % 4].find((way) => dirs.includes(way));
  const loops = [];
  for (const [key, dirs] of out) {
    while (dirs.length) {
      const first = dirs.pop();
      const [x0, y0] = [key % W, Math.floor(key / W)];
      const loop = [[x0, y0]];
      let [x, y, dir] = [x0, y0, first];
      for (let guard = 0; guard < 4 * W * (height + 1); guard++) {
        x += STEP[dir][0];
        y += STEP[dir][1];
        const here = out.get(y * W + x) || [];
        // Back at the start, the edge the loop began with is one of the ways on.
        const home = x === x0 && y === y0;
        const next = chosen(home ? [...here, first] : here, dir);
        if (home && next === first) {
          if (dir === first) loop.shift(); // the start was part-way along a straight run
          break;
        }
        if (next === undefined) return loops; // a border with a loose end cannot happen
        here.splice(here.indexOf(next), 1);
        if (next !== dir) loop.push([x, y]);
        dir = next;
      }
      if (loop.length >= 4) loops.push(loop);
    }
  }
  return loops;
}

// A border with its pixel steps eased. A corner between two straight runs of LONG pixels or more
// is a corner of the picture, and stays where it is; any other is a step on a slant or a curve,
// and the middle of each run beside it takes its place, since the middles of a slant's steps lie
// along the slant. So the straight sides and square corners of a picture stay exact, and its
// slants and curves lose their steps.
const LONG = 3;
export function eased(loop) {
  const n = loop.length;
  const run = (i) => {
    const [a, b] = [loop[i], loop[(i + 1) % n]];
    return Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
  };
  const kept = loop.map((_, i) => run((i + n - 1) % n) >= LONG && run(i) >= LONG);
  const out = [];
  loop.forEach((a, i) => {
    const b = loop[(i + 1) % n];
    if (kept[i]) out.push(a);
    if (!(kept[i] && kept[(i + 1) % n])) out.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  });
  return out;
}

const areaOf = (pts) => pts.reduce((sum, p, i) => { const q = pts[(i + 1) % pts.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

// A closed loop with fewer points, none of the points left out further than tolerance from it.
export function simplified(loop, tolerance = STRAIGHTEN) {
  if (loop.length < 5) return loop;
  // Split at the point furthest from the first, and straighten each half between its ends.
  let far = 0;
  let most = -1;
  loop.forEach((p, i) => {
    const d = Math.hypot(p[0] - loop[0][0], p[1] - loop[0][1]);
    if (d > most) { most = d; far = i; }
  });
  const keep = new Uint8Array(loop.length + 1);
  const ring = [...loop, loop[0]];
  const span = (from, to) => {
    const [a, b] = [ring[from], ring[to]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let worst = from;
    let off = tolerance;
    for (let i = from + 1; i < to; i++) {
      const d = Math.abs((b[0] - a[0]) * (a[1] - ring[i][1]) - (a[0] - ring[i][0]) * (b[1] - a[1])) / length;
      if (d > off) { off = d; worst = i; }
    }
    if (worst === from) return;
    keep[worst] = 1;
    span(from, worst);
    span(worst, to);
  };
  keep[0] = 1;
  keep[far] = 1;
  span(0, far);
  span(far, loop.length);
  return loop.filter((_, i) => keep[i]);
}

// A loop as an outline for the kernel: its first point, then each side as its end [x, y], or as a
// curve [x1, y1, x2, y2, x, y]. A point where the loop turns sharply is a corner, with straight
// sides to its neighbors; through the other points runs a smooth curve.
export function outlined(pts) {
  const n = pts.length;
  const at = (i) => pts[((i % n) + n) % n];
  const corner = pts.map((p, i) => {
    const [a, b] = [at(i - 1), at(i + 1)];
    const [u, v] = [[p[0] - a[0], p[1] - a[1]], [b[0] - p[0], b[1] - p[1]]];
    return (u[0] * v[0] + u[1] * v[1]) / ((Math.hypot(...u) * Math.hypot(...v)) || 1) < CORNER;
  });
  const sides = [];
  for (let i = 0; i < n; i++) {
    const [p1, p2] = [at(i), at(i + 1)];
    const [c1, c2] = [corner[i], corner[(i + 1) % n]];
    if (c1 && c2) { sides.push(p2); continue; }
    // A curve through the points (Catmull-Rom), leaving a corner straight along its side.
    const p0 = c1 ? p1 : at(i - 1);
    const p3 = c2 ? p2 : at(i + 2);
    const curve = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]];
    // Where it would bow less than BOW from the straight line, it is the straight line.
    const length = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
    const off = (x, y) => Math.abs((p2[0] - p1[0]) * (p1[1] - y) - (p1[0] - x) * (p2[1] - p1[1])) / length;
    sides.push(Math.max(off(curve[0], curve[1]), off(curve[2], curve[3])) < BOW ? p2 : curve);
  }
  // The last side ends on the first point: a straight one is the closing side, which is left out.
  if (sides[n - 1].length === 2) sides.pop();
  return [pts[0], ...sides];
}

const within = (p, pts) => {
  let odd = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [a, b] = [pts[i], pts[j]];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) odd = !odd;
  }
  return odd;
};

// The shape traced from a picture: { parts: [{ outer, holes }], w, h }, as svgShape gives, in
// pixels. Throws NO_SHAPES where nothing is inside (or everything is), and TOO_MANY for a picture
// too busy to be an outline.
export function traced(image, threshold, light = false) {
  const { width, height } = image;
  const mask = maskOf(image, threshold, light);
  let loops = bordersOf(mask, width, height)
    .map((loop) => simplified(eased(loop)))
    .map((pts) => ({ pts, area: areaOf(pts) }))
    .filter((one) => Math.abs(one.area) >= SPECK && one.pts.length >= 3);
  if (!loops.length) throw new Error('NO_SHAPES');
  loops.sort((p, q) => Math.abs(q.area) - Math.abs(p.area));
  if (loops.length > MAX_LOOPS || loops.reduce((sum, one) => sum + one.pts.length, 0) > MAX_SIDES) throw new Error('TOO_MANY');
  // y up, and the middle of the picture's shape at the origin.
  const all = loops.flatMap((one) => one.pts);
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const [cx, cy] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  // Walked with the inside on the right and y down, an outline has a positive area and a hole a
  // negative one; turned over (y up) and run backward, outlines go counterclockwise and holes
  // clockwise, as the kernel takes them.
  loops = loops.map((one) => ({ hole: one.area < 0, size: Math.abs(one.area), pts: one.pts.map(([x, y]) => [x - cx, cy - y]).reverse() }));
  const parts = [];
  for (const one of loops) {
    if (!one.hole) { parts.push({ outer: one, holes: [] }); continue; }
    // A hole belongs to the smallest outline around it.
    const home = parts.filter((part) => part.outer.size > one.size && within(one.pts[0], part.outer.pts)).pop();
    if (home) home.holes.push(one);
  }
  const round = (side) => side.map((value) => Math.round(value * 1e3) / 1e3);
  const sides = (one) => outlined(one.pts).map(round);
  return { parts: parts.map((part) => ({ outer: sides(part.outer), holes: part.holes.map(sides) })), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

// ---------- The dialog ----------

// The threshold that best parts a picture's dark from its light (Otsu's method): between the two
// groups of pixels it makes, the brightnesses differ most. 128 for a picture of one brightness.
export function fairThreshold({ data }) {
  const count = new Uint32Array(256);
  const n = data.length / 4;
  for (let i = 0; i < n; i++) {
    const a = data[i * 4 + 3] / 255;
    count[Math.round((0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) * a + 255 * (1 - a))]++;
  }
  let total = 0;
  for (let v = 0; v < 256; v++) total += v * count[v];
  let [below, sum, best, at] = [0, 0, -1, 128];
  for (let v = 0; v < 255; v++) {
    below += count[v];
    sum += v * count[v];
    if (!below || below === n) continue;
    const gap = sum / below - (total - sum) / (n - below);
    const spread = below * (n - below) * gap * gap;
    if (spread > best) { best = spread; at = v + 1; }
  }
  return at;
}

// A picture file as pixels small enough to trace.
async function pixelsOf(file) {
  const bitmap = await createImageBitmap(file);
  const k = Math.min(1, TRACE_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * k));
  canvas.height = Math.max(1, Math.round(bitmap.height * k));
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return pen.getImageData(0, 0, canvas.width, canvas.height);
}

const TRACE_ERRORS = {
  NO_SHAPES: 'Nothing would be traced. Move the threshold.',
  TOO_MANY: 'That is too detailed to trace. Move the threshold, or use a simpler picture.'
};
let dialogCount = 0;

// Asks how to trace a picture: a dialog shows what would be inside the outline as the threshold
// moves. Gives the traced shape (see traced), or null if the dialog is closed without tracing.
// Throws BAD_PICTURE for a file that is no picture.
export async function tracePicture(file) {
  let image;
  try {
    image = await pixelsOf(file);
  } catch {
    throw new Error('BAD_PICTURE');
  }
  const el = (tag, attrs = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    node.append(...children);
    return node;
  };
  const id = `trace-${++dialogCount}`;
  const preview = el('canvas', { class: 'trace-preview', width: image.width, height: image.height, role: 'img', 'aria-label': 'What will be traced, in black' });
  const slider = el('input', { type: 'range', id: `${id}-level`, min: 1, max: 254, step: 1 });
  const typed = el('input', { type: 'number', min: 1, max: 254, step: 1, inputmode: 'numeric', 'aria-label': 'Threshold' });
  const parts = el('div', { class: 'seg', style: '--n:2', role: 'group', 'aria-label': 'What to trace' },
    el('button', { type: 'button' }, 'Dark parts'), el('button', { type: 'button' }, 'Light parts'));
  const note = el('p', { class: 'trace-note', role: 'status' });
  const cancel = el('button', { type: 'button', class: 'confirm-cancel' }, 'Cancel');
  const go = el('button', { type: 'button', class: 'confirm-go' }, 'Trace');
  const dialog = el('dialog', { class: 'confirm-dialog trace-dialog', 'aria-labelledby': `${id}-title` },
    el('h2', { id: `${id}-title`, class: 'confirm-title' }, 'Trace a picture'),
    preview,
    el('div', { class: 'trace-level' }, el('label', { for: `${id}-level` }, 'Threshold'), slider, typed),
    parts, note,
    el('div', { class: 'confirm-actions' }, cancel, go));

  let level = fairThreshold(image);
  let light = false;
  const pen = preview.getContext('2d');
  const show = () => {
    const mask = maskOf(image, level, light);
    const out = pen.createImageData(image.width, image.height);
    for (let i = 0; i < mask.length; i++) out.data.set(mask[i] ? [28, 32, 44, 255] : [255, 255, 255, 255], i * 4);
    pen.putImageData(out, 0, 0);
    slider.value = String(level);
    if (document.activeElement !== typed) typed.value = String(level);
    [...parts.children].forEach((button, i) => button.setAttribute('aria-pressed', String(Boolean(i) === light)));
    note.textContent = '';
  };
  const setLevel = (value) => {
    if (!Number.isFinite(value)) return;
    level = Math.max(1, Math.min(254, Math.round(value)));
    show();
  };
  slider.addEventListener('input', () => setLevel(Number(slider.value)));
  typed.addEventListener('input', () => setLevel(Number(typed.value)));
  typed.addEventListener('blur', show);
  [...parts.children].forEach((button, i) => button.addEventListener('click', () => {
    light = Boolean(i);
    show();
  }));

  document.body.append(dialog);
  show();
  dialog.showModal();
  return new Promise((resolve) => {
    let shape = null;
    cancel.addEventListener('click', () => dialog.close());
    go.addEventListener('click', () => {
      try {
        shape = traced(image, level, light);
        dialog.close();
      } catch (error) {
        note.textContent = TRACE_ERRORS[error.message] || 'This picture could not be traced.';
      }
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(shape);
    });
  });
}
