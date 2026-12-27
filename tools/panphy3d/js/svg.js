/* PanPhy3D: reads the outlines of an SVG drawing as one flat shape to pull up. Lengths become
   millimeters, y points up, and the shape is centered on the origin. Paths, rectangles, circles,
   ellipses, polygons and filled polylines are read, with their transforms, and the copies <use> makes
   of them; strokes, text and images are not, nor what is hidden. Where outlines lie inside one another, every
   second one is a hole. */

const PX = 25.4 / 96; // millimeters to a CSS pixel
const UNITS = { mm: 1, cm: 10, in: 25.4, pt: 25.4 / 72, pc: 25.4 / 6, px: PX, '': PX };
const MAX_LOOPS = 400;
const MAX_SIDES = 5000;
const MAX_COPIED = 5000; // elements drawn by <use>: a few of them, each of several of the last, can come to billions
const MAX_DEEP = 500; // elements in one another where a <use> draws them
const SKIPPED = ['defs', 'clippath', 'mask', 'symbol', 'pattern', 'marker', 'style', 'metadata', 'title', 'desc'];
const NUMBER = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi;

const numbers = (text) => (String(text || '').match(NUMBER) || []).map(Number);
const identity = [1, 0, 0, 1, 0, 0];
// Matrices are [a, b, c, d, e, f], as in SVG: x' = a x + c y + e, y' = b x + d y + f.
const times = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const apply = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

// A style may give a turn its unit: degrees otherwise.
const ANGLES = { rad: 180 / Math.PI, grad: 0.9, turn: 360 };

function transformOf(text) {
  let m = identity;
  for (const [, word, args] of String(text || '').matchAll(/([a-z]+)\s*\(([^)]*)\)/gi)) {
    const name = word.toLowerCase(); // a style's are read in small letters
    const v = numbers(args);
    const unit = ANGLES[args.trim().match(/[\d.](rad|grad|turn)$/i)?.[1].toLowerCase()];
    if (unit && v.length === 1) v[0] *= unit;
    const turn = (degrees) => { const t = (degrees * Math.PI) / 180; return [Math.cos(t), Math.sin(t), -Math.sin(t), Math.cos(t), 0, 0]; };
    if (name === 'matrix' && v.length === 6) m = times(m, v);
    else if (name === 'translate') m = times(m, [1, 0, 0, 1, v[0] || 0, v[1] || 0]);
    else if (name === 'translatex') m = times(m, [1, 0, 0, 1, v[0] || 0, 0]);
    else if (name === 'translatey') m = times(m, [1, 0, 0, 1, 0, v[0] || 0]);
    else if (name === 'scale') m = times(m, [v[0] ?? 1, 0, 0, v[1] ?? v[0] ?? 1, 0, 0]);
    else if (name === 'rotate') m = times(m, times(times([1, 0, 0, 1, v[1] || 0, v[2] || 0], turn(v[0] || 0)), [1, 0, 0, 1, -(v[1] || 0), -(v[2] || 0)]));
    else if (name === 'skewx') m = times(m, [1, 0, Math.tan(((v[0] || 0) * Math.PI) / 180), 1, 0, 0]);
    else if (name === 'skewy') m = times(m, [1, Math.tan(((v[0] || 0) * Math.PI) / 180), 0, 1, 0, 0]);
  }
  return m;
}

// A length in millimeters: with its unit, or in pixels.
function lengthOf(text) {
  const [, value, unit] = String(text || '').trim().match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z%]*)$/i) || [];
  return value && unit.toLowerCase() in UNITS ? Number(value) * UNITS[unit.toLowerCase()] : null;
}

// An arc of an ellipse as cubic curves: from p0 to p1, as the path command A gives it.
function arcCurves(p0, rx, ry, turn, large, sweep, p1) {
  if (!rx || !ry || (p0[0] === p1[0] && p0[1] === p1[1])) return [{ to: p1 }];
  const phi = (turn * Math.PI) / 180;
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)];
  const dx = (p0[0] - p1[0]) / 2;
  const dy = (p0[1] - p1[1]) / 2;
  const x1 = cos * dx + sin * dy;
  const y1 = -sin * dx + cos * dy;
  let [a, b] = [Math.abs(rx), Math.abs(ry)];
  const over = (x1 * x1) / (a * a) + (y1 * y1) / (b * b);
  if (over > 1) [a, b] = [a * Math.sqrt(over), b * Math.sqrt(over)];
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (a * a * b * b - a * a * y1 * y1 - b * b * x1 * x1) / (a * a * y1 * y1 + b * b * x1 * x1)));
  const cx1 = (k * a * y1) / b;
  const cy1 = (-k * b * x1) / a;
  const center = [cos * cx1 - sin * cy1 + (p0[0] + p1[0]) / 2, sin * cx1 + cos * cy1 + (p0[1] + p1[1]) / 2];
  const angle = (x, y) => Math.atan2(y, x);
  const from = angle((x1 - cx1) / a, (y1 - cy1) / b);
  let span = angle((-x1 - cx1) / a, (-y1 - cy1) / b) - from;
  if (sweep && span < 0) span += 2 * Math.PI;
  if (!sweep && span > 0) span -= 2 * Math.PI;
  const steps = Math.max(1, Math.ceil(Math.abs(span) / (Math.PI / 2) - 1e-9));
  const at = (t) => [center[0] + a * Math.cos(t) * cos - b * Math.sin(t) * sin, center[1] + a * Math.cos(t) * sin + b * Math.sin(t) * cos];
  const along = (t) => [-a * Math.sin(t) * cos - b * Math.cos(t) * sin, -a * Math.sin(t) * sin + b * Math.cos(t) * cos];
  const out = [];
  for (let i = 0; i < steps; i++) {
    const t0 = from + (span * i) / steps;
    const t1 = from + (span * (i + 1)) / steps;
    const reach = (4 / 3) * Math.tan((t1 - t0) / 4);
    const [q0, q1, d0, d1] = [at(t0), at(t1), along(t0), along(t1)];
    out.push({ c1: [q0[0] + reach * d0[0], q0[1] + reach * d0[1]], c2: [q1[0] - reach * d1[0], q1[1] - reach * d1[1]], to: i === steps - 1 ? p1 : q1 });
  }
  return out;
}

// The subpaths of a path's d attribute: [{ start, sides: [{ to, c1, c2 }], closed }].
function subpaths(d) {
  const tokens = String(d || '').match(/[a-z]|[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi) || [];
  const out = [];
  let i = 0;
  let command = '';
  let at = [0, 0];
  let start = [0, 0];
  let path = null;
  let lastControl = null; // the last control point, for the smooth commands S and T
  let lastKind = '';
  const more = () => i < tokens.length && !/^[a-z]$/i.test(tokens[i]);
  const next = () => (more() ? Number(tokens[i++]) : NaN);
  // The two flags of an arc may be written with no space after them.
  const flag = () => {
    const token = tokens[i];
    if (token === undefined || !/^[01]/.test(token)) return NaN;
    if (token.length === 1) i++;
    else tokens[i] = token.slice(1);
    return Number(token[0]);
  };
  const begin = (point) => {
    path = { start: point, sides: [], closed: false };
    out.push(path);
    start = point;
  };
  const side = (to, c1, c2) => {
    if (!path) begin(at);
    path.sides.push(c1 ? { to, c1, c2 } : { to });
    at = to;
  };
  while (i < tokens.length) {
    if (/^[a-z]$/i.test(tokens[i])) command = tokens[i++];
    else if (!command) break;
    const relative = command === command.toLowerCase();
    const kind = command.toUpperCase();
    const point = () => { const x = next(); const y = next(); return relative ? [at[0] + x, at[1] + y] : [x, y]; };
    if (kind === 'Z') {
      if (path) path.closed = true;
      at = start;
      path = null;
      lastKind = kind;
      if (more()) throw new Error('BAD_SVG'); // numbers with no command to take them
      continue;
    }
    if (!more()) break;
    if (kind === 'M') {
      at = point();
      begin(at);
      command = relative ? 'l' : 'L'; // more pairs after a move are lines
    } else if (kind === 'L') side(point());
    else if (kind === 'H') { const x = next(); side([relative ? at[0] + x : x, at[1]]); }
    else if (kind === 'V') { const y = next(); side([at[0], relative ? at[1] + y : y]); }
    else if (kind === 'C') { const c1 = point(); const c2 = point(); const to = point(); side(to, c1, c2); lastControl = c2; }
    else if (kind === 'S') {
      const c1 = lastKind === 'C' || lastKind === 'S' ? [2 * at[0] - lastControl[0], 2 * at[1] - lastControl[1]] : at;
      const c2 = point();
      const to = point();
      side(to, c1, c2);
      lastControl = c2;
    } else if (kind === 'Q' || kind === 'T') {
      const q = kind === 'Q' ? point() : lastKind === 'Q' || lastKind === 'T' ? [2 * at[0] - lastControl[0], 2 * at[1] - lastControl[1]] : at;
      const to = point();
      side(to, [at[0] + (2 / 3) * (q[0] - at[0]), at[1] + (2 / 3) * (q[1] - at[1])], [to[0] + (2 / 3) * (q[0] - to[0]), to[1] + (2 / 3) * (q[1] - to[1])]);
      lastControl = q;
    } else if (kind === 'A') {
      const rx = next();
      const ry = next();
      const turn = next();
      const large = flag();
      const sweep = flag();
      const to = point();
      for (const curve of arcCurves(at, rx, ry, turn, large, sweep, to)) side(curve.to, curve.c1, curve.c2);
    } else break;
    lastKind = kind;
    if (!at.every(Number.isFinite)) throw new Error('BAD_SVG');
  }
  return out;
}

const ellipsePath = (cx, cy, rx, ry) => `M${cx + rx},${cy}A${rx},${ry} 0 1 1 ${cx - rx},${cy}A${rx},${ry} 0 1 1 ${cx + rx},${cy}Z`;

// A rectangle, with its corners rounded where rx or ry says so: one of them given stands for both,
// and neither is more than half its side, as SVG has it.
function rectPath(x, y, w, h, rx, ry) {
  const given = (text) => { const value = Number.parseFloat(text); return value >= 0 ? value : null; };
  let [a, b] = [given(rx), given(ry)];
  a = Math.min(a ?? b ?? 0, w / 2);
  b = Math.min(b ?? a, h / 2);
  if (!(a > 0 && b > 0)) return `M${x},${y}h${w}v${h}h${-w}Z`;
  const arc = (dx, dy) => `a${a},${b} 0 0 1 ${dx},${dy}`;
  const [along, down] = [w - 2 * a, h - 2 * b];
  return `M${x + a},${y}${along > 0 ? `h${along}` : ''}${arc(a, b)}${down > 0 ? `v${down}` : ''}${arc(-a, b)}${along > 0 ? `h${-along}` : ''}${arc(-a, -b)}${down > 0 ? `v${-down}` : ''}${arc(a, -b)}Z`;
}

// A shape's own size or place in the drawing's units: a plain number, or one with a unit of its own (10mm), or
// a percentage of the view, [width, height]: a background is often 100% of it.
const measure = (el, name, view) => sizeOf(styled(el, name), name, view);
function sizeOf(text, name, [w, h]) {
  const value = Number.parseFloat(text) || 0;
  if (/%\s*$/.test(text)) return (value / 100) * (['x', 'width', 'cx', 'rx'].includes(name) ? w : ['y', 'height', 'cy', 'ry'].includes(name) ? h : Math.hypot(w, h) / Math.SQRT2);
  return /[a-z]\s*$/i.test(text) ? (lengthOf(text) ?? value * PX) / PX : value;
}

// An element's outlines, in its own coordinates. view: how wide and high the drawing is in its units.
function outlinesOf(el, view) {
  const n = (name) => measure(el, name, view);
  const given = (name) => Number.parseFloat(styled(el, name)) >= 0;
  switch (el.localName.toLowerCase()) {
    case 'path': return subpaths(el.getAttribute('d'));
    case 'rect': return n('width') > 0 && n('height') > 0 ? subpaths(rectPath(n('x'), n('y'), n('width'), n('height'), ...['rx', 'ry'].map((name) => (given(name) ? n(name) : null)))) : [];
    case 'circle': return n('r') > 0 ? subpaths(ellipsePath(n('cx'), n('cy'), n('r'), n('r'))) : [];
    case 'ellipse': {
      // One radius given stands for both.
      const [rx, ry] = [n(given('rx') ? 'rx' : 'ry'), n(given('ry') ? 'ry' : 'rx')];
      return rx > 0 && ry > 0 ? subpaths(ellipsePath(n('cx'), n('cy'), rx, ry)) : [];
    }
    case 'polygon':
    case 'polyline': {
      const v = numbers(el.getAttribute('points'));
      if (v.length < 6) return [];
      return subpaths(`M${v.slice(0, v.length - (v.length % 2)).join(' ')}${el.localName.toLowerCase() === 'polygon' ? 'Z' : ''}`);
    }
    default: return [];
  }
}

// What an element's own style says of a property, or else its attribute of that name: lower case, '' if unset.
function styled(el, name) {
  const style = (el.getAttribute('style') || '').match(new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`, 'i'));
  return (style ? style[1] : el.getAttribute(name) || '').trim().toLowerCase();
}

// Hidden as drawing programs hide a layer or a shape, by its own style or a class (as Illustrator
// writes a hidden layer: .st0{display:none}): it is not part of the drawing.
const classed = (el, names) => (el.getAttribute('class') || '').split(/\s+/).some((name) => names.has(name));
const gone = (el, classes) => styled(el, 'display') === 'none' || classed(el, classes.gone);
// Whether an element can be seen, given whether what it is in can: one inside a hidden group may be shown again.
function seen(el, classes, around) {
  const own = styled(el, 'visibility');
  if (own && own !== 'inherit') return !['hidden', 'collapse'].includes(own);
  return around && !classed(el, classes.hidden);
}

// The fills the drawing's style sheets give to classes, as Illustrator writes them
// (.a{fill:none;stroke:#000}): class name -> fill, lower case; and the classes that hide what has them.
// Only rules for plain classes are read.
function classFills(root) {
  const fills = new Map();
  fills.hidden = new Set();
  fills.gone = new Set();
  for (const sheet of root.querySelectorAll('style')) {
    for (const [, names, body] of (sheet.textContent || '').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^}]*)\}/g)) {
      const fill = body.match(/(?:^|;)\s*fill\s*:\s*([^;]+)/i);
      const off = /(?:^|;)\s*display\s*:\s*none\s*(?:;|$)/i.test(body);
      const unseen = /(?:^|;)\s*visibility\s*:\s*(?:hidden|collapse)\s*(?:;|$)/i.test(body);
      for (const name of names.split(',')) {
        const plain = name.trim().match(/^\.([\w-]+)$/);
        if (plain && fill) fills.set(plain[1], fill[1].trim().toLowerCase());
        if (plain && off) fills.gone.add(plain[1]);
        if (plain && unseen) fills.hidden.add(plain[1]);
      }
    }
  }
  return fills;
}

// How a view, [width, height], is fitted within a width and height: [across, down, x, y], the scales and the
// share of what room is left that goes before it. The same scale both ways, the less of the two, and
// centered, unless preserveAspectRatio says otherwise.
function fitOf(el, view, w, h) {
  const [, align, how] = (el.getAttribute('preserveAspectRatio') || '').trim().match(/^(none|x(?:min|mid|max)y(?:min|mid|max))(?:\s+(meet|slice))?$/i) || [];
  const [across, down] = [w / view[0], h / view[1]];
  if (align?.toLowerCase() === 'none') return [across, down, 0, 0];
  const k = (how?.toLowerCase() === 'slice' ? Math.max : Math.min)(across, down);
  const share = (word) => ({ min: 0, max: 1 }[word?.toLowerCase()] ?? 0.5);
  return [k, k, share(align?.slice(1, 4)), share(align?.slice(5))];
}

// Where a <svg> inside the drawing puts what is in it, and the view its percentages are of: at x and y, its
// viewBox fitted to its width and height, which are all of the view around it where it gives none. null where
// it has no size, and so is not drawn. use: the <use> that draws it, whose own width and height go before its.
// Browsers take these two from the attributes alone, not from a style.
function nestedOf(el, around, use = null) {
  const n = (name) => measure(el, name, around);
  const box = numbers(el.getAttribute('viewBox'));
  const at = [1, 0, 0, 1, n('x'), n('y')];
  const [w, h] = ['width', 'height'].map((name, i) => {
    const given = use?.getAttribute(name) ?? (Number.isFinite(Number.parseFloat(el.getAttribute(name))) ? el.getAttribute(name) : null);
    return given === null ? around[i] || box[i + 2] : sizeOf(given, name, around);
  });
  if (w <= 0 || h <= 0 || (box.length === 4 && !(box[2] > 0 && box[3] > 0))) return null;
  if (box.length !== 4) return { m: at, view: [w, h] };
  const [across, down, left, top] = fitOf(el, [box[2], box[3]], w, h);
  return { m: times(at, [across, 0, 0, down, (w - across * box[2]) * left - across * box[0], (h - down * box[3]) * top - down * box[1]]), view: [box[2], box[3]] };
}

// Whether an element is filled, given whether what it is in is: by its own fill, from its style, else its
// class (fills, from classFills), else its attribute.
function filled(el, fills, around) {
  const own = (el.getAttribute('style') || '').match(/(?:^|;)\s*fill\s*:\s*([^;]+)/i);
  const byClass = !own && fills.size ? (el.getAttribute('class') || '').split(/\s+/).map((name) => fills.get(name)).find(Boolean) : null;
  const fill = (own ? own[1].trim() : byClass || el.getAttribute('fill') || 'inherit').toLowerCase();
  return fill === 'inherit' ? around : !['none', 'transparent'].includes(fill);
}

// The element of the same file a <use> draws, or null.
function usedBy(el, doc) {
  const [, name] = (el.getAttribute('href') ?? el.getAttribute('xlink:href') ?? '').match(/^#(.+)$/) || [];
  if (!name) return null;
  let written = name;
  try {
    written = decodeURIComponent(name);
  } catch { /* a % of its own */ }
  return doc.getElementById(name) || doc.getElementById(written);
}

// Points along a loop of sides, to measure it with.
function sampled(loop) {
  const out = [];
  let at = loop.start;
  for (const s of loop.sides) {
    if (!s.c1) out.push(s.to);
    else {
      for (let k = 1; k <= 8; k++) {
        const t = k / 8;
        const m = 1 - t;
        out.push([0, 1].map((c) => m * m * m * at[c] + 3 * m * m * t * s.c1[c] + 3 * m * t * t * s.c2[c] + t * t * t * s.to[c]));
      }
    }
    at = s.to;
  }
  return out;
}

function areaOf(pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) area += pts[i][0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * pts[i][1];
  return area / 2;
}

function inside(point, pts) {
  let within = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [a, b] = [pts[i], pts[j]];
    if ((a[1] > point[1]) !== (b[1] > point[1]) && point[0] < ((b[0] - a[0]) * (point[1] - a[1])) / (b[1] - a[1]) + a[0]) within = !within;
  }
  return within;
}

// The same loop, run the other way round.
function turnedRound(loop) {
  const ends = [loop.start, ...loop.sides.map((s) => s.to)];
  const sides = loop.sides.map((s, i) => (s.c1 ? { to: ends[i], c1: s.c2, c2: s.c1 } : { to: ends[i] })).reverse();
  return { start: ends[ends.length - 1], sides };
}

// The shape in an SVG file: { parts: [{ outer, holes }], w, h }, each loop as [start, ...sides]
// with a side an end [x, y] or a curve [x1, y1, x2, y2, x, y].
export function svgShape(text) {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const root = doc.documentElement;
  if (!root || root.localName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) throw new Error('BAD_SVG');

  // Millimeters to a user unit, across and down: from the drawing's stated width and height, as the whole of
  // the viewBox is fitted within them, or from the one that is stated; or else from pixels.
  const box = numbers(root.getAttribute('viewBox'));
  const said = ['width', 'height'].map((name) => lengthOf(root.getAttribute(name)) || 0);
  const each = box.length === 4 ? said.map((mm, i) => mm / box[i + 2]) : [];
  const some = each.filter((k) => k > 0 && k < Infinity);
  const [across, down] = some.length === 2 ? fitOf(root, [box[2], box[3]], ...said) : Array(2).fill(some[0] ?? PX);
  const whole = box.length === 4 ? [box[2], box[3]] : said.map((mm) => mm / PX);

  let loops = [];
  let sideCount = 0;
  const classes = classFills(root);
  let copied = 0;
  let copying = 0; // how many <use>s what is being drawn is in
  const open = []; // the elements being drawn, each in the one before: a <use> of one of them would never end
  const walk = (node, ...at) => { for (const el of node.children) if (!SKIPPED.includes(el.localName.toLowerCase())) draw(el, ...at); };
  // An element and all in it; one that a <use> draws may be a <symbol>. shown, fills: whether what it is in can be seen, and is filled; use: the <use> that draws it.
  const draw = (el, matrix, view, shown, fills, use = null) => {
    if (copying && (++copied > MAX_COPIED || open.length > MAX_DEEP)) throw new Error('TOO_MANY');
    const name = el.localName.toLowerCase();
    if (gone(el, classes)) return;
    open.push(el);
    const visible = seen(el, classes, shown);
    const m = times(matrix, transformOf(styled(el, 'transform')));
    const solid = filled(el, classes, fills);
    for (const path of visible ? outlinesOf(el, view) : []) {
      // An open outline is one only if it is filled, as it is then drawn closed.
      if (!path.sides.length || !(path.closed || solid)) continue;
      const move = (p) => { const [x, y] = apply(m, p); return [x, -y]; };
      const loop = { start: move(path.start), sides: path.sides.map((s) => (s.c1 ? { to: move(s.to), c1: move(s.c1), c2: move(s.c2) } : { to: move(s.to) })) };
      // A last straight side back to the start is the closing side itself.
      const last = loop.sides[loop.sides.length - 1];
      if (!last.c1 && Math.hypot(last.to[0] - loop.start[0], last.to[1] - loop.start[1]) < 1e-6) loop.sides.pop();
      sideCount += loop.sides.length;
      if (loops.length >= MAX_LOOPS || sideCount > MAX_SIDES) throw new Error('TOO_MANY');
      const pts = [loop.start, ...sampled(loop)];
      const area = areaOf(pts);
      if (Math.abs(area) > 1e-4) loops.push({ loop, pts, area });
    }
    if (name === 'svg' || name === 'symbol') {
      const nested = nestedOf(el, view, use);
      if (nested) walk(el, times(m, nested.m), nested.view, visible, solid);
    } else if (name === 'g' || name === 'a' || name === 'switch') walk(el, m, view, visible, solid);
    else if (name === 'use') {
      const used = usedBy(el, doc);
      const kind = used?.localName.toLowerCase();
      if (used && !open.includes(used) && (kind === 'symbol' || !SKIPPED.includes(kind))) {
        copying++;
        draw(used, times(m, [1, 0, 0, 1, measure(el, 'x', view), measure(el, 'y', view)]), view, visible, solid, el);
        copying--;
      }
    }
    open.pop();
  };
  open.push(root);
  walk(root, [across, 0, 0, down, 0, 0], whole, seen(root, classes, true), filled(root, classes, true));
  if (!loops.length) throw new Error('NO_SHAPES');

  // Largest first: a loop inside an even number of others is an outline, and one inside an odd
  // number is a hole in the smallest outline around it.
  loops.sort((p, q) => Math.abs(q.area) - Math.abs(p.area));
  loops = loops.map((one, i) => {
    // By most of its points: one that touches the other's outline can lie on it.
    const some = one.pts.filter((_, k) => k % Math.max(1, Math.floor(one.pts.length / 15)) === 0);
    const around = loops.slice(0, i).map((other, j) => (2 * some.filter((p) => inside(p, other.pts)).length > some.length ? j : -1)).filter((j) => j >= 0);
    return { ...one, around };
  });
  const all = loops.flatMap((one) => one.pts);
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const round = (value) => Math.round(value * 1e4) / 1e4;
  const at = ([x, y]) => [round(x - cx), round(y - cy)];
  // Outlines run counterclockwise and holes clockwise.
  const sides = (one, hole) => {
    const loop = (one.area > 0) === hole ? turnedRound(one.loop) : one.loop;
    return [at(loop.start), ...loop.sides.map((s) => (s.c1 ? [...at(s.c1), ...at(s.c2), ...at(s.to)] : at(s.to)))];
  };
  // Loops that overlap without nesting can leave a hole whose smallest container is itself a
  // hole: it goes in the smallest outline around it, or is an outline if there is none.
  const parts = new Map();
  loops.forEach((one, i) => {
    const parent = one.around.length % 2 === 1 ? one.around.findLast((j) => parts.has(j)) : undefined;
    if (parent === undefined) parts.set(i, { outer: sides(one, false), holes: [] });
    else parts.get(parent).holes.push(sides(one, true));
  });
  const [w, h] = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  // Numbers too large to be a drawing's (1e308) cannot be measured or scaled to fit.
  if (!(Math.max(w, h) < 1e9)) throw new Error('BAD_SVG');
  return { parts: [...parts.values()], w, h };
}
