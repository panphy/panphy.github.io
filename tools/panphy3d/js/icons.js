/* PanPhy3D icons: 24px line icons for the toolbar, small drawings for the shape tiles and 3D art for the Align, Mirror, Repeat, Round edges and Cut panels. */

const ICONS = {
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 000 10h3"/>',
  multi: '<path d="M3 3l8 4-3.5 1L6 11.5z"/><rect x="11" y="11" width="10" height="10" rx="2"/><path d="M16 13.5v5M13.5 16h5"/>',
  merge: '<path d="M3.5 3.5h10v6h7v11h-11v-6h-6z"/>',
  subtract: '<path d="M3.5 3.5h13v6h-7v7h-6z"/><rect x="10" y="10" width="10.5" height="10.5" rx="1" stroke-dasharray="2.2 2.2"/>',
  intersect: '<rect x="3.5" y="3.5" width="12" height="12" rx="1" stroke-dasharray="2.2 2.2"/><rect x="8.5" y="8.5" width="12" height="12" rx="1" stroke-dasharray="2.2 2.2"/><rect x="8.5" y="8.5" width="7" height="7" fill="currentColor" fill-opacity=".3"/>',
  duplicate: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  separate: '<rect x="3.5" y="3.5" width="8" height="8" rx="1"/><circle cx="16.5" cy="16.5" r="4"/><path d="M13.5 6.5h5M16.5 4.5l2 2-2 2" opacity=".55"/>',
  drop: '<path d="M12 3v11M7.5 9.5L12 14l4.5-4.5"/><path d="M4 19.5h16"/>',
  fit: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><rect x="8" y="8" width="8" height="8" rx="1"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/>',
  link: '<path d="M9.5 7.5H7a4.5 4.5 0 000 9h2.5M14.5 7.5H17a4.5 4.5 0 010 9h-2.5"/><path d="M8.5 12h7"/>',
  unlink: '<path d="M9.5 7.5H7a4.5 4.5 0 000 9h2.5M14.5 7.5H17a4.5 4.5 0 010 9h-2.5"/><path d="M5 4l14 16"/>',
  home: '<path d="M4 11l8-7 8 7"/><path d="M6.5 9.5V20h11V9.5"/>',
  panelRight: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M15 4v16"/><path d="M16 5h3a1 1 0 011 1v12a1 1 0 01-1 1h-3z" fill="currentColor" stroke="none" opacity=".2"/>',
  folder: '<path d="M3.5 7.5a2 2 0 012-2h4l2 2.2h7a2 2 0 012 2V17a2 2 0 01-2 2h-13a2 2 0 01-2-2z"/>',
  guide: '<path d="M4 5.5c2.7-1.3 5.4-1.3 8 0v14c-2.6-1.3-5.3-1.3-8 0zM20 5.5c-2.7-1.3-5.4-1.3-8 0v14c2.6-1.3 5.3-1.3 8 0z"/>',
  export: '<path d="M12 3.5v11M7.5 10L12 14.5 16.5 10"/><path d="M4.5 15.5v2.5a2 2 0 002 2h11a2 2 0 002-2v-2.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  backspace: '<path d="M9 5.5h10a2 2 0 012 2v9a2 2 0 01-2 2H9L3 12z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  mirror: '<path d="M12 3v18" stroke-dasharray="2 2.2"/><path d="M9 6.5L3.5 18H9z"/><path d="M15 6.5l5.5 11.5H15z"/>',
  repeat: '<rect x="3" y="8" width="5" height="8" rx="1"/><rect x="9.5" y="8" width="5" height="8" rx="1"/><rect x="16" y="8" width="5" height="8" rx="1"/>',
  align: '<path d="M4.5 3.5v17"/><rect x="7.5" y="6" width="12" height="4.5" rx="1"/><rect x="7.5" y="13.5" width="7.5" height="4.5" rx="1"/>',
  // Align: X and Z seen from the front; Y as footprints on a floor seen at a slant, its near edge the front.
  // Touch: the first object (filled) stays; the second moves, along the arrow, until they meet.
  pin: '<path d="M9 3.5h6M10 3.5v6l-3 4h10l-3-4v-6M12 13.5v7"/>',
  turn: '<path d="M19.5 12a7.5 7.5 0 11-2.2-5.3"/><path d="M19.5 3.5v4.5H15"/>',
  round: '<path d="M4.5 20V12a7.5 7.5 0 017.5-7.5h7.5"/><path d="M4.5 20h15V4.5" stroke-dasharray="2 2.2"/>',
  newModel: '<path d="M9.5 3l6.5 3.2v8.4l-6.5 3.2L3 14.6V6.2z"/><path d="M3 6.2l6.5 3.2L16 6.2M9.5 9.4v8.4"/><path d="M19 14.5v7M15.5 18h7"/>',
  ruler: '<path d="M3.5 15.5l12-12 5 5-12 12z"/><path d="M7.5 11.5l2 2M10 9l1.5 1.5M12.5 6.5l2 2M5 14l1.5 1.5"/>',
  more: '<circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/>',
  cut: '<rect x="6" y="3.5" width="12" height="17" rx="1.5"/><path d="M2.5 12h1.5M8 12h2.5M13.5 12h2.5M20 12h1.5"/>',
  section: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17"/><path d="M12 8.6l5.4-2.5M12 12.8l7.6-3.5M12 17l7.9-3.6"/>',
  overhang: '<path d="M4.5 20.5v-16h15v6.5h-8v9.5z"/><path d="M16.5 13.5v7M14 18l2.5 2.5L19 18"/>',
  text: '<path d="M5 7V5h14v2M12 5v14M9.5 19h5"/>',
  loft: '<ellipse cx="12" cy="18.5" rx="8" ry="2.5"/><path d="M7.5 4.5h9v3h-9z"/><path d="M4 18.5L7.5 6M20 18.5L16.5 6"/>',
  swap: '<path d="M7.5 4v16M4 16.5L7.5 20l3.5-3.5M16.5 20V4M13 7.5L16.5 4 20 7.5"/>',
  hollow: '<path d="M7.8 5.5H4.5l1.6 13.2a2 2 0 002 1.8h7.8a2 2 0 002-1.8l1.6-13.2h-3.3l-1.2 11h-5.6z"/><path d="M10.9 5.5h2.2"/>'
};

export function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
}

// Align panel art: two blocks in a three-quarter view (X right, Y back, Z up). The gray block stays,
// the blue one moves; a blue plane marks where they line up, and a dashed outline and arrow show a move.
const PROJ = [[1, 0.2], [0.52, -0.34], [0, -1]];
const proj = (x, y, z) => [x * PROJ[0][0] + y * PROJ[1][0], x * PROJ[0][1] + y * PROJ[1][1] - z];
const seen = [];
const pts = (list) => list.map((p) => { const q = proj(...p); seen.push(q); return q.map((v) => +v.toFixed(3)).join(','); }).join(' ');
function block([x0, x1, y0, y1, z0, z1], tone) {
  return `<g class="a3-${tone}"><polygon class="t" points="${pts([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]])}"/>`
    + `<polygon class="f" points="${pts([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]])}"/>`
    + `<polygon class="s" points="${pts([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]])}"/></g>`;
}
const G = (b) => block(b, 'g'), A = (b) => block(b, 'a');
function plane(axis, v, [a0, a1], [b0, b1]) {
  const at = { x: (a, b) => [v, a, b], y: (a, b) => [a, v, b], z: (a, b) => [a, b, v] }[axis];
  return `<polygon class="a3-plane" points="${pts([at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)])}"/>`;
}
function ghost([x0, x1, y0, y1, z0, z1]) {
  return `<polygon class="a3-ghost" points="${pts([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1]])}"/>`;
}
function arrow(from, to) {
  const [ax, ay] = proj(...from), [bx, by] = proj(...to);
  const len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len, hx = bx - ux * 0.42, hy = by - uy * 0.42, w = 0.28;
  const f = (v) => +v.toFixed(3);
  seen.push([ax, ay], [bx, by]);
  return `<g class="a3-arrow"><path d="M${f(ax)},${f(ay)}L${f(hx)},${f(hy)}"/><polygon points="${f(bx)},${f(by)} ${f(hx - uy * w)},${f(hy + ux * w)} ${f(hx + uy * w)},${f(hy - ux * w)}"/></g>`;
}
const PX = [[-0.3, 3.2], [-0.3, 1.8]], PY = [[-0.3, 3.7], [-0.3, 1.8]], PZ = [[-0.3, 3.7], [-0.3, 1.7]];
const ALIGN_ART = {
  alignXLow: plane('x', 0, ...PX) + G([0, 3.4, 1.7, 3.0, 0, 1.3]) + A([0, 1.9, 0, 1.3, 0, 1.3]),
  alignXMid: G([0.2, 3.6, 1.7, 3.0, 0, 1.3]) + A([0.95, 2.85, 0, 1.3, 0, 1.3]) + plane('x', 1.9, ...PX),
  alignXHigh: G([0.2, 3.6, 1.7, 3.0, 0, 1.3]) + A([1.7, 3.6, 0, 1.3, 0, 1.3]) + plane('x', 3.6, ...PX),
  alignYLow: G([0, 1.4, 0, 3.0, 0, 1.3]) + A([2.0, 3.4, 0, 1.3, 0, 1.3]) + plane('y', 0, ...PY),
  alignYMid: G([0, 1.4, 0, 3.0, 0, 1.3]) + A([2.0, 3.4, 0.85, 2.15, 0, 1.3]) + plane('y', 1.5, ...PY),
  alignYHigh: plane('y', 3.0, ...PY) + G([0, 1.4, 0, 3.0, 0, 1.3]) + A([2.0, 3.4, 1.7, 3.0, 0, 1.3]),
  alignZLow: plane('z', 0, ...PZ) + G([0, 1.4, 0, 1.4, 0, 2.7]) + A([2.0, 3.4, 0, 1.4, 0, 1.4]),
  alignZMid: G([0, 1.4, 0, 1.4, 0, 2.7]) + A([2.0, 3.4, 0, 1.4, 0.65, 2.05]) + plane('z', 1.35, ...PZ),
  alignZHigh: G([0, 1.4, 0, 1.4, 0, 2.7]) + A([2.0, 3.4, 0, 1.4, 1.3, 2.7]) + plane('z', 2.7, ...PZ),
  touchX: G([0, 1.8, 0.2, 2.0, 0, 1.8]) + ghost([2.6, 3.8, 0.5, 1.7, 0, 1.2]) + A([1.8, 3.0, 0.5, 1.7, 0, 1.2]) + arrow([3.9, 1.1, 1.75], [2.5, 1.1, 1.75]),
  touchY: ghost([1.0, 2.4, 2.5, 3.5, 0, 2.0]) + A([1.0, 2.4, 1.4, 2.4, 0, 2.0]) + G([0.3, 3.1, 0, 1.4, 0, 1.0]) + arrow([1.7, 3.6, 2.45], [1.7, 2.0, 2.45]),
  touchZ: G([0.3, 3.3, 0.2, 2.2, 0, 1.2]) + ghost([1.1, 2.5, 0.7, 1.7, 1.9, 2.8]) + A([1.1, 2.5, 0.7, 1.7, 1.2, 2.1]) + arrow([3.0, 1.2, 3.0], [3.0, 1.2, 1.9])
};
const ALIGN_VIEWBOX = (() => {
  const xs = seen.map((q) => q[0]), ys = seen.map((q) => q[1]), pad = 0.12;
  const x = Math.min(...xs) - pad, y = Math.min(...ys) - pad, w = Math.max(...xs) + pad - x, h = Math.max(...ys) + pad - y, m = Math.max(w, h);
  return [x - (m - w) / 2, y - (m - h) / 2, m, m].map((v) => +v.toFixed(3)).join(' ');
})();

export function alignArt(name) {
  return `<svg class="align-art" viewBox="${ALIGN_VIEWBOX}" aria-hidden="true" focusable="false">${ALIGN_ART[name] || ''}</svg>`;
}

// Shape tiles, drawn in a 48 × 36 box. The .s-fill parts take the tile's tint.
const SHAPE_ART = {
  box: '<path class="s-fill" d="M24 4l15 7v15l-15 7-15-7V11z"/><path d="M24 4l15 7v15l-15 7-15-7V11z"/><path d="M9 11l15 7 15-7M24 18v15"/>',
  cylinder: '<path class="s-fill" d="M10 9c0-6.5 28-6.5 28 0v18c0 6.5-28 6.5-28 0z"/><ellipse cx="24" cy="9" rx="14" ry="5"/><path d="M10 9v18c0 6.5 28 6.5 28 0V9"/>',
  sphere: '<circle class="s-fill" cx="24" cy="18" r="14.5"/><circle cx="24" cy="18" r="14.5"/><path d="M9.5 18c0 5 29 5 29 0"/>',
  cone: '<path class="s-fill" d="M24 3.5L37.6 28c1.4 6.4-28.6 6.4-27.2 0z"/><path d="M24 3.5L10.4 28M24 3.5L37.6 28"/><path d="M10.4 28c-1.4 6.4 28.6 6.4 27.2 0"/><path d="M10.4 28c1.5-4.8 25.7-4.8 27.2 0" stroke-dasharray="2 2.4"/>',
  torus: '<path class="s-fill" fill-rule="evenodd" d="M24 8c9.4 0 17 4.5 17 10s-7.6 10-17 10S7 23.5 7 18 14.6 8 24 8zm0 6.5c-4.4 0-8 1.3-8 3s3.6 3 8 3 8-1.3 8-3-3.6-3-8-3z"/><ellipse cx="24" cy="18" rx="17" ry="10"/><ellipse cx="24" cy="17.5" rx="8" ry="3"/>',
  coil: '<path class="s-coil-back" d="M12.5 25.9L12.6 25.3L12.9 24.7L13.4 24.2L14.0 23.6L14.9 23.1L15.9 22.7L17.0 22.3L18.2 21.9L19.6 21.6L21.0 21.3L22.5 21.1L24.0 21.0L25.5 20.9L27.0 20.9L28.4 20.9L29.7 21.0L31.0 21.2L32.1 21.4L33.1 21.6L34.0 21.9L34.6 22.2L35.1 22.5L35.4 22.9L35.5 23.3M12.5 20.6L12.6 20.0L12.9 19.5L13.4 18.9L14.0 18.4L14.9 17.9L15.9 17.4L17.0 17.0L18.3 16.6L19.6 16.3L21.0 16.1L22.5 15.9L24.0 15.7L25.5 15.6L27.0 15.6L28.4 15.7L29.7 15.8L31.0 15.9L32.1 16.1L33.1 16.4L34.0 16.6L34.6 17.0L35.1 17.3L35.4 17.6L35.5 18.0M12.5 15.4L12.6 14.8L12.9 14.2L13.4 13.7L14.0 13.1L14.9 12.6L15.9 12.2L17.0 11.8L18.2 11.4L19.6 11.1L21.0 10.8L22.5 10.6L24.0 10.5L25.5 10.4L27.0 10.4L28.4 10.4L29.8 10.5L31.0 10.7L32.1 10.9L33.1 11.1L34.0 11.4L34.6 11.7L35.1 12.0L35.4 12.4L35.5 12.7M12.5 10.1L12.6 9.5L12.9 9.0L13.4 8.4L14.0 7.9L14.9 7.4L15.9 6.9L17.0 6.5L18.2 6.1L19.6 5.8L21.0 5.6L22.5 5.4L24.0 5.2L25.5 5.1L27.0 5.1L28.4 5.2L29.8 5.3L31.0 5.4L32.1 5.6L33.1 5.9L34.0 6.1L34.6 6.5L35.1 6.8L35.4 7.1L35.5 7.5"/><path class="s-coil-edge" d="M35.5 28.5L35.4 28.9L35.1 29.2L34.6 29.5L34.0 29.9L33.1 30.1L32.1 30.4L31.0 30.6L29.8 30.7L28.4 30.8L27.0 30.9L25.5 30.9L24.0 30.8L22.5 30.6L21.0 30.4L19.6 30.2L18.3 29.9L17.0 29.5L15.9 29.1L14.9 28.6L14.0 28.1L13.4 27.6L12.9 27.0L12.6 26.5L12.5 25.9M35.5 23.3L35.4 23.6L35.1 24.0L34.6 24.3L34.0 24.6L33.1 24.9L32.1 25.1L31.0 25.3L29.7 25.5L28.4 25.6L27.0 25.6L25.5 25.6L24.0 25.5L22.5 25.4L21.0 25.2L19.6 24.9L18.3 24.6L17.0 24.2L15.9 23.8L14.9 23.4L14.0 22.9L13.4 22.3L12.9 21.8L12.6 21.2L12.5 20.6M35.5 18.0L35.4 18.4L35.1 18.7L34.6 19.0L34.0 19.4L33.1 19.6L32.1 19.9L31.0 20.1L29.8 20.2L28.4 20.3L27.0 20.4L25.5 20.4L24.0 20.3L22.5 20.1L21.0 19.9L19.6 19.7L18.2 19.4L17.0 19.0L15.9 18.6L14.9 18.1L14.0 17.6L13.4 17.1L12.9 16.5L12.6 16.0L12.5 15.4M35.5 12.7L35.4 13.1L35.1 13.5L34.6 13.8L34.0 14.1L33.1 14.4L32.1 14.6L31.0 14.8L29.8 15.0L28.4 15.1L27.0 15.1L25.5 15.1L24.0 15.0L22.5 14.9L21.0 14.7L19.6 14.4L18.2 14.1L17.0 13.7L15.9 13.3L14.9 12.9L14.0 12.4L13.4 11.8L12.9 11.3L12.6 10.7L12.5 10.1"/><path class="s-coil-tube" d="M35.5 28.5L35.4 28.9L35.1 29.2L34.6 29.5L34.0 29.9L33.1 30.1L32.1 30.4L31.0 30.6L29.8 30.7L28.4 30.8L27.0 30.9L25.5 30.9L24.0 30.8L22.5 30.6L21.0 30.4L19.6 30.2L18.3 29.9L17.0 29.5L15.9 29.1L14.9 28.6L14.0 28.1L13.4 27.6L12.9 27.0L12.6 26.5L12.5 25.9M35.5 23.3L35.4 23.6L35.1 24.0L34.6 24.3L34.0 24.6L33.1 24.9L32.1 25.1L31.0 25.3L29.7 25.5L28.4 25.6L27.0 25.6L25.5 25.6L24.0 25.5L22.5 25.4L21.0 25.2L19.6 24.9L18.3 24.6L17.0 24.2L15.9 23.8L14.9 23.4L14.0 22.9L13.4 22.3L12.9 21.8L12.6 21.2L12.5 20.6M35.5 18.0L35.4 18.4L35.1 18.7L34.6 19.0L34.0 19.4L33.1 19.6L32.1 19.9L31.0 20.1L29.8 20.2L28.4 20.3L27.0 20.4L25.5 20.4L24.0 20.3L22.5 20.1L21.0 19.9L19.6 19.7L18.2 19.4L17.0 19.0L15.9 18.6L14.9 18.1L14.0 17.6L13.4 17.1L12.9 16.5L12.6 16.0L12.5 15.4M35.5 12.7L35.4 13.1L35.1 13.5L34.6 13.8L34.0 14.1L33.1 14.4L32.1 14.6L31.0 14.8L29.8 15.0L28.4 15.1L27.0 15.1L25.5 15.1L24.0 15.0L22.5 14.9L21.0 14.7L19.6 14.4L18.2 14.1L17.0 13.7L15.9 13.3L14.9 12.9L14.0 12.4L13.4 11.8L12.9 11.3L12.6 10.7L12.5 10.1"/>',
  prism: '<path class="s-fill" d="M14 5h20l7 6v14l-7 6H14l-7-6V11z"/><path d="M14 5h20l7 6-7 6H14l-7-6z"/><path d="M7 11v14l7 6h20l7-6V11M14 17v14M34 17v14"/>',
  rect: '<rect class="s-fill" x="8" y="8" width="32" height="20" rx="1"/><rect x="8" y="8" width="32" height="20" rx="1"/><circle class="s-dot" cx="8" cy="8" r="2.4"/><circle class="s-dot" cx="40" cy="28" r="2.4"/>',
  circle: '<circle class="s-fill" cx="24" cy="18" r="13.5"/><circle cx="24" cy="18" r="13.5"/><circle class="s-dot" cx="24" cy="18" r="2.4"/><path d="M24 18h13.5" stroke-dasharray="2 2.4"/>',
  ellipse: '<ellipse class="s-fill" cx="24" cy="18" rx="17" ry="11"/><ellipse cx="24" cy="18" rx="17" ry="11"/><circle class="s-dot" cx="24" cy="18" r="2.4"/><path d="M24 18h17M24 18v-11" stroke-dasharray="2 2.4"/>',
  free: '<path class="s-fill" d="M12 21c-4-7 1-15 9-15 5 0 6 3 11 3 7 0 9 8 5 14-3 5-9 7-14 5-4-1.5-8-2-11-7z"/><path d="M12 21c-4-7 1-15 9-15 5 0 6 3 11 3 7 0 9 8 5 14-3 5-9 7-14 5-4-1.5-8-2-11-7z"/><circle class="s-dot" cx="12" cy="21" r="2.4"/>',
  revolve: '<path class="s-fill" d="M24 5c7 0 11 3 10 8-1 4-5 5-4 10 .6 3 4 4 4 8H24z"/><path d="M24 5c7 0 11 3 10 8-1 4-5 5-4 10 .6 3 4 4 4 8"/><path d="M24 5c-7 0-11 3-10 8 1 4 5 5 4 10-.6 3-4 4-4 8" stroke-dasharray="2 2.4"/><path d="M24 2v32" stroke-dasharray="5 2 1 2"/><circle class="s-dot" cx="34" cy="31" r="2.4"/>',
  text: '<path class="s-fill" d="M10 31L20.5 5h7L38 31h-7l-2.2-6H19.2L17 31z"/><path d="M10 31L20.5 5h7L38 31h-7l-2.2-6H19.2L17 31z"/><path d="M21.3 19h5.4L24 11.6z"/>',
  poly: '<path class="s-fill" d="M9 27L13 8l18-3 9 14-10 12z"/><path d="M9 27L13 8l18-3 9 14-10 12z"/><circle class="s-dot" cx="9" cy="27" r="2.4"/><circle class="s-dot" cx="13" cy="8" r="2.4"/><circle class="s-dot" cx="31" cy="5" r="2.4"/><circle class="s-dot" cx="40" cy="19" r="2.4"/><circle class="s-dot" cx="30" cy="31" r="2.4"/>'
};

export function shapeArt(name) {
  return `<svg viewBox="0 0 48 36" aria-hidden="true" focusable="false">${SHAPE_ART[name] || ''}</svg>`;
}

// Picture tiles for the Mirror, Repeat, Round edges and Cut panels, in the Align art's view and
// colors: gray is what there is, blue is what the button makes. Solids are convex prisms whose
// hidden faces are culled; a tile that plays its motion moves the parts marked m-in, m-split,
// m-before and m-after (app.css).
const VIEW = [1, -1.923, 0.854]; // toward the viewer, for PROJ
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mean3 = (ps) => ps.reduce((s, p) => [s[0] + p[0] / ps.length, s[1] + p[1] / ps.length, s[2] + p[2] / ps.length], [0, 0, 0]);
function normal(ps) {
  const n = [0, 0, 0];
  ps.forEach((p, i) => {
    const q = ps[(i + 1) % ps.length];
    n[0] += (p[1] - q[1]) * (p[2] + q[2]);
    n[1] += (p[2] - q[2]) * (p[0] + q[0]);
    n[2] += (p[0] - q[0]) * (p[1] + q[1]);
  });
  const l = Math.hypot(...n) || 1;
  return n.map((v) => v / l);
}
// A convex outline in the plane across an axis, extruded from lo to hi along it. Sides listed in
// smooth are one curved surface: drawn without seams, outlined only where the surface ends.
function prism(outline, axis, lo, hi, tone, motion = '', smooth = []) {
  const at = (u, w, t) => (axis === 'z' ? [u, w, t] : axis === 'y' ? [u, t, w] : [t, u, w]);
  const a = outline.map(([u, w]) => at(u, w, lo)), b = outline.map(([u, w]) => at(u, w, hi));
  const sides = outline.map((_, i) => {
    const j = (i + 1) % outline.length;
    return { ps: [a[i], a[j], b[j], b[i]], smooth: smooth.includes(i), ends: [[a[i], a[j]], [b[j], b[i]]] };
  });
  return { faces: [{ ps: a }, { ps: b }, ...sides], center: mean3([...a, ...b]), tone, motion };
}
const cuboid = (x0, x1, y0, y1, z0, z1, tone, motion) => prism([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'z', z0, z1, tone, motion);

function picture(solids, extras = {}) {
  const pts = [];
  const xy = (p) => { const q = proj(...p); pts.push(q); return q.map((v) => +v.toFixed(3)).join(','); };
  const poly = (ps, cls, style = '') => `<polygon class="${cls}"${style} points="${ps.map(xy).join(' ')}"/>`;
  const line = (ps, cls) => `<polyline class="${cls}" points="${ps.map(xy).join(' ')}"/>`;
  const solid = (o) => {
    const seen = o.faces.map((face) => {
      let n = normal(face.ps);
      if (dot3(n, mean3(face.ps).map((v, k) => v - o.center[k])) < 0) n = n.map((v) => -v);
      return { ...face, n };
    }).filter((face) => dot3(face.n, VIEW) > 1e-6);
    const shade = (n) => (n[2] > 0.6 ? 't' : -n[1] > n[0] ? 'f' : 's');
    const smooth = seen.filter((face) => face.smooth);
    // The curved surface first, its strips stroked in their own color, then the flat faces with
    // their outlines over it, then the curve's ends.
    return `<g class="a3-${o.tone}${o.motion ? ` ${o.motion.cls}` : ''}"${o.motion ? ` style="${o.motion.style}"` : ''}>`
      + smooth.map((face) => {
        // Shaded from the top's color to the side's as the surface turns.
        const paint = `color-mix(in srgb, var(--a3-${o.tone}-t) ${Math.round(Math.max(0, Math.min(1, face.n[2])) * 100)}%, var(--a3-${o.tone}-s))`;
        return poly(face.ps, '', ` style="fill:${paint};stroke:${paint}"`);
      }).join('')
      + seen.filter((face) => !face.smooth).map((face) => poly(face.ps, shade(face.n))).join('')
      + smooth.map((face) => face.ends.map((end) => line(end, 'a3-edge')).join('') + (face.seams || []).map((seam) => line(seam, 'a3-seam')).join('')).join('') + '</g>';
  };
  const under = extras.under ? extras.under({ poly, line }) : '';
  const body = solids.slice().sort((p, q) => dot3(p.center, VIEW) - dot3(q.center, VIEW)).map(solid).join('');
  const over = extras.over ? extras.over({ poly, line }) : '';
  for (const p of extras.fit || []) xy(p);
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), pad = 0.14;
  const x = Math.min(...xs) - pad, y = Math.min(...ys) - pad, w = Math.max(...xs) + pad - x, h = Math.max(...ys) + pad - y;
  return `<svg class="align-art pic-art" viewBox="${[x, y, w, h].map((v) => +v.toFixed(3)).join(' ')}" aria-hidden="true" focusable="false">${under}${body}${over}</svg>`;
}
// Where a part starts or ends its motion, as a screen offset from its place.
const offset = (prop, v) => { const [x, y] = proj(...v); return `--${prop}x:${+x.toFixed(3)}px;--${prop}y:${+y.toFixed(3)}px;`; };
const appear = (from, delay = 0) => ({ cls: 'm-in', style: offset('f', from) + (delay ? `animation-delay:${delay}s;` : '') });

// A low slab with a post at its left front corner: unlike a box, it looks different mirrored any way.
function postSlab(x0, y0, z0, flip, tone, motion) {
  const W = 1.6, D = 1.2, H = 1.5, t = 0.55, low = 0.45;
  const span = (o, size, a, b, f) => (f ? [o + size - b, o + size - a] : [o + a, o + b]);
  const [fx, fy, fz] = ['x', 'y', 'z'].map((axis) => flip === axis);
  return [
    cuboid(...span(x0, W, 0, t, fx), ...span(y0, D, 0, t, fy), ...span(z0, H, low, H, fz), tone, motion),
    cuboid(...span(x0, W, 0, W, fx), ...span(y0, D, 0, D, fy), ...span(z0, H, 0, low, fz), tone, motion)
  ];
}
const square = (points) => ({ poly }) => poly(points, 'a3-plane');
function rowOf(along) {
  const s = 0.8, step = 1.25;
  return [0, 1, 2].map((i) => {
    const at = along === 'x' ? [i * step, 0] : [0, i * step];
    return cuboid(at[0], at[0] + s, at[1], at[1] + s, 0, s, i ? 'a' : 'g', i ? appear(along === 'x' ? [-step, 0, 0] : [0, -step, 0], (i - 1) * 0.2) : '');
  });
}
// A block with every edge of its top worked the same way, shown on the two that face the viewer:
// the outline across x is extruded along y.
function edged(chamfer) {
  const W = 1.8, D = 1.5, H = 1.2, r = 0.5;
  const outline = chamfer ? [[0, 0], [W, 0], [W, H - r], [W - r, H], [0, H]] : [[0, 0], [W, 0]];
  if (!chamfer) {
    for (let i = 0; i <= 8; i++) outline.push([W - r + r * Math.cos((i / 8) * Math.PI / 2), H - r + r * Math.sin((i / 8) * Math.PI / 2)]);
    outline.push([0, H]);
  }
  const smooth = chamfer ? [] : [2, 3, 4, 5, 6, 7, 8, 9];
  return picture([
    prism([[0, 0], [W, 0], [W, H], [0, H]], 'y', 0, D, 'g', { cls: 'm-before', style: '' }),
    prism(outline, 'y', 0, D, 'a', { cls: 'm-after', style: '' }, smooth)
  ], { fit: [[0, 0, 0], [W, D, H]] });
}
function cutAcross(axis) {
  const W = 2, D = 1.4, H = 1.4, g = 0.32, c = { x: 1, y: 0.7, z: 0.7 }[axis];
  const lo = { x: [0, c, 0, D, 0, H], y: [0, W, 0, c, 0, H], z: [0, W, 0, D, 0, c] }[axis];
  const off = { x: [g, 0, 0], y: [0, g, 0], z: [0, 0, g] }[axis];
  const hi = { x: [c, W, 0, D, 0, H], y: [0, W, c, D, 0, H], z: [0, W, 0, D, c, H] }[axis]
    .map((v, k) => v + off[Math.floor(k / 2)]);
  const e = 0.22;
  const plane = {
    x: [[c + g / 2, -e, -e], [c + g / 2, D + e, -e], [c + g / 2, D + e, H + e], [c + g / 2, -e, H + e]],
    y: [[-e, c + g / 2, -e], [W + e, c + g / 2, -e], [W + e, c + g / 2, H + e], [-e, c + g / 2, H + e]],
    z: [[-e, -e, c + g / 2], [W + e, -e, c + g / 2], [W + e, D + e, c + g / 2], [-e, D + e, c + g / 2]]
  }[axis];
  // The pieces start together and part; the plane sits in the gap they leave.
  return picture([cuboid(...lo, 'g'), cuboid(...hi, 'a', { cls: 'm-split', style: offset('s', off.map((v) => -v)) })],
    axis === 'z' ? { over: square(plane) } : { under: square(plane) });
}
function cutAlong() {
  const W = 2.2, D = 1.6, H = 0.7, a = (68 * Math.PI) / 180, cx = W / 2, cy = D / 2, dx = Math.cos(a), dy = Math.sin(a);
  const rect = [[0, 0], [W, 0], [W, D], [0, D]];
  const side = (p) => (p[0] - cx) * dy - (p[1] - cy) * dx;
  const clip = (keep) => {
    const out = [];
    rect.forEach((p, i) => {
      const q = rect[(i + 1) % 4], sp = side(p), sq = side(q);
      if (keep(sp)) out.push(p);
      if ((sp > 0) !== (sq > 0)) {
        const t = sp / (sp - sq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    });
    return out;
  };
  const g = 0.34, n = [dy * g, -dx * g];
  const moved = clip((s) => s > 0).map(([x, y]) => [x + n[0], y + n[1]]);
  const l = 1.05;
  return picture([prism(clip((s) => s <= 0), 'z', 0, H, 'g'), prism(moved, 'z', 0, H, 'a', { cls: 'm-split', style: offset('s', [-n[0], -n[1], 0]) })], {
    over: ({ line }) => line([[cx - dx * l, cy - dy * l, H], [cx + dx * l, cy + dy * l, H]].map(([x, y, z]) => [x + n[0] / 2, y + n[1] / 2, z]), 'a3-cutline')
  });
}

// Loft: a circle and a square drawn flat (before) become the solid between them (after), the
// square lifted to its top. As the kernel makes it, each side of the square runs down to a
// quarter of the circle in straight lines, point for point, so the sides are smooth; only a faint
// seam runs down from each corner of the square.
function loftArt() {
  const R = 1.05, S = 0.42, H = 1.6, steps = 10;
  const at = (deg) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  const corner = (k) => at(45 + 90 * k).map((v) => v * S * Math.SQRT2);
  const base = [], top = [];
  for (let k = 0; k < 4; k++) {
    const [a, b] = [corner(k), corner(k + 1)];
    for (let m = 0; m < steps; m++) {
      const t = m / steps;
      base.push([...at(45 + 90 * (k + t)).map((v) => v * R), 0]);
      top.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, H]);
    }
  }
  const n = base.length;
  const faces = [{ ps: base }, { ps: [0, 1, 2, 3].map((k) => [...corner(k), H]) }];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    // The seams: down from each corner of the square, drawn where the strip that starts there is seen.
    faces.push({ ps: [base[i], base[j], top[j], top[i]], smooth: true, ends: [[base[i], base[j]]], seams: i % steps ? [] : [[top[i], base[i]]] });
  }
  const flat = (outline, z) => prism(outline, 'z', z, z + 0.03, 'g', { cls: 'm-before', style: '' });
  return picture([flat(base.map(([x, y]) => [x, y]), 0), flat([0, 1, 2, 3].map(corner), 0.03),
    { faces, center: mean3([...base, ...top]), tone: 'a', motion: { cls: 'm-after', style: '' } }]);
}

const PIC_ART = {
  loft: loftArt,
  mirrorX: () => picture([...postSlab(0, 0, 0, null, 'g'), ...postSlab(1.75, 0, 0, 'x', 'a', appear([-1.2, 0, 0]))],
    { under: square([[1.675, -0.25, -0.1], [1.675, 1.45, -0.1], [1.675, 1.45, 1.6], [1.675, -0.25, 1.6]]) }),
  mirrorY: () => picture([...postSlab(0, 0, 0, null, 'g'), ...postSlab(0, 1.35, 0, 'y', 'a', appear([0, -1, 0]))],
    { under: square([[-0.25, 1.275, -0.1], [1.85, 1.275, -0.1], [1.85, 1.275, 1.6], [-0.25, 1.275, 1.6]]) }),
  mirrorZ: () => picture([...postSlab(0, 0, 0, null, 'g'), ...postSlab(0, 0, 1.55, 'z', 'a', appear([0, 0, -1.1]))],
    { over: square([[-0.25, -0.25, 1.525], [1.85, -0.25, 1.525], [1.85, 1.45, 1.525], [-0.25, 1.45, 1.525]]) }),
  row: () => picture(rowOf('x')),
  alongX: () => picture(rowOf('x')),
  alongY: () => picture(rowOf('y')),
  ring: () => {
    const r = 1.25, s = 0.55, count = 6, ring = [];
    const at = (i) => [r * Math.cos((i / count) * 2 * Math.PI - Math.PI / 2), r * Math.sin((i / count) * 2 * Math.PI - Math.PI / 2)];
    for (let i = 0; i <= 48; i++) ring.push([r * Math.cos((i / 48) * 2 * Math.PI), r * Math.sin((i / 48) * 2 * Math.PI), 0]);
    return picture(Array.from({ length: count }, (_, i) => {
      const [x, y] = at(i), [px, py] = at(i - 1);
      return cuboid(x - s / 2, x + s / 2, y - s / 2, y + s / 2, 0, s, i ? 'a' : 'g', i ? appear([px - x, py - y, 0], (i - 1) * 0.12) : '');
    }), { under: ({ line }) => line(ring, 'a3-cutline') });
  },
  round: () => edged(false),
  chamfer: () => edged(true),
  cutX: () => cutAcross('x'),
  cutY: () => cutAcross('y'),
  cutZ: () => cutAcross('z'),
  cutLine: cutAlong
};
const picCache = {};
export function picArt(name) {
  return (picCache[name] ||= PIC_ART[name]());
}
