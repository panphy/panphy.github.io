/* PanPhy3D icons: 24px line icons for the toolbar, small drawings for the shape tiles and 3D art for the Align, Mirror, Repeat, Round edges and Cut panels. */

// They are drawn on one grid, 17 or so of the 24 units across and high, so that they look one size.
// What a tool makes, or acts on, is tinted blue (.tint, css/app.css), where that helps to tell it.
const ICONS = {
  undo: '<path d="M9 14.5L3.5 9 9 3.5"/><path d="M3.5 9H15a5.75 5.75 0 010 11.5h-3.5"/>',
  redo: '<path d="M15 14.5L20.5 9 15 3.5"/><path d="M20.5 9H9a5.75 5.75 0 000 11.5h3.5"/>',
  multi: '<path d="M3 3l8.2 3.3-3.5 1.4-1.4 3.5z"/><rect class="tint" x="10" y="10" width="10.8" height="10.8" rx="2"/><path d="M15.4 12.7v5.4M12.7 15.4h5.4"/>',
  merge: '<path class="tint" d="M3.5 3.5h10.5v6.5h6.5v10.5H10V14H3.5z"/>',
  subtract: '<path class="tint" d="M3.5 3.5h11V9.5h-5v5h-6z"/><rect x="9.5" y="9.5" width="11" height="11" rx=".8" stroke-dasharray="2.2 2.2"/>',
  intersect: '<rect x="3.5" y="3.5" width="12" height="12" rx=".8" stroke-dasharray="2.2 2.2"/><rect x="8.5" y="8.5" width="12" height="12" rx=".8" stroke-dasharray="2.2 2.2"/><rect class="tint" x="8.5" y="8.5" width="7" height="7"/>',
  duplicate: '<path d="M16 8.5V5.5a2 2 0 00-2-2H5.5a2 2 0 00-2 2V14a2 2 0 002 2h3"/><rect class="tint" x="8.5" y="8.5" width="12" height="12" rx="2"/>',
  copy: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V4.5A1.5 1.5 0 0110.5 3h3A1.5 1.5 0 0115 4.5V5M9 11h6M9 15h4"/>',
  paste: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V4.5A1.5 1.5 0 0110.5 3h3A1.5 1.5 0 0115 4.5V5M12 9.5v7M9 13.5l3 3 3-3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  // Group: a square and a circle in one selection frame. Ungroup: the two come apart.
  group: '<g fill="currentColor" stroke="none"><circle cx="4" cy="4" r="1.5"/><circle cx="20" cy="4" r="1.5"/><circle cx="4" cy="20" r="1.5"/><circle cx="20" cy="20" r="1.5"/></g><path d="M7.6 4h8.8M7.6 20h8.8M4 7.6v8.8M20 7.6v8.8" stroke="var(--accent)" opacity=".55"/><path class="tint" d="M11.38 13.5H8a.8.8 0 01-.8-.8V8a.8.8 0 01.8-.8h4.7a.8.8 0 01.8.8v3.38a3.4 3.4 0 00-2.12 2.12z"/><circle cx="14.6" cy="14.6" r="3.2"/>',
  ungroup: '<rect class="tint" x="3.5" y="3.5" width="7.5" height="7.5" rx=".8"/><circle cx="16.5" cy="16.5" r="4"/><path d="M14.6 3.5l-.4 2.4M18.2 5l-1.8 2M20.5 8.7l-2.5.9M3.5 14.6l2.4-.4M5 18.2l2-1.8M8.7 20.5l.9-2.5"/>',
  note: '<path d="M5.5 3.5h13a2 2 0 012 2V14l-6.5 6.5H5.5a2 2 0 01-2-2v-13a2 2 0 012-2z"/><path class="tint" d="M20.5 14h-4.5a2 2 0 00-2 2v4.5z"/><path d="M7.5 8.5h9M7.5 12.5h4.5"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.75"/>',
  eyeOff: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" opacity=".55"/><path d="M4.5 4.5l15 15"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>',
  unlock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 017.6-1.75"/>',
  separate: '<rect x="3.5" y="3.5" width="8" height="8" rx="1"/><circle cx="16.5" cy="16.5" r="4"/><path d="M13.5 6.5h5M16.5 4.5l2 2-2 2" opacity=".55"/>',
  drop: '<rect class="tint" x="7" y="3.5" width="10" height="7.5" rx=".8"/><path d="M12 13.3v4M9.7 15.3l2.3 2.3 2.3-2.3M3.5 20.8h17"/>',
  fit: '<path d="M3.5 8.5v-5h5M15.5 3.5h5v5M20.5 15.5v5h-5M8.5 20.5h-5v-5"/><rect class="tint" x="7.7" y="7.7" width="8.6" height="8.6" rx=".8"/>',
  settings: '<g transform="translate(1.92 1.92) scale(.84)" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/></g>',
  link: '<path d="M9.5 7.5H7a4.5 4.5 0 000 9h2.5M14.5 7.5H17a4.5 4.5 0 010 9h-2.5"/><path d="M8.5 12h7"/>',
  // A gear's or a threaded part's link with the parts that fit it (beside the link of its sizes).
  meshing: '<circle cx="8.5" cy="9" r="3.4"/><path d="M8.5 3v2.6M8.5 12.4V15M2.5 9h2.6M11.9 9h2.6M4.3 4.8l1.8 1.8M10.9 11.4l1.8 1.8M4.3 13.2l1.8-1.8M10.9 6.6l1.8-1.8"/><circle cx="17" cy="17" r="2.4"/><path d="M17 12.6v2M17 19v2M12.6 17h2M19 17h2"/>',
  threads: '<path d="M10 3.5h4v3h-4z"/><path d="M10.5 6.5v14h3v-14"/><path d="M10.5 9l3 1.5M10.5 11.5l3 1.5M10.5 17l3 1.5"/><path d="M5.5 13.5h13v3h-13z"/>',
  unlink: '<path d="M9.5 7.5H7a4.5 4.5 0 000 9h2.5M14.5 7.5H17a4.5 4.5 0 010 9h-2.5"/><path d="M5 4l14 16"/>',
  home: '<path d="M3.3 11.3L12 3.5l8.7 7.8"/><path d="M5.9 9.2v11.3h12.2V9.2"/>',
  panelRight: '<rect x="3.5" y="4" width="17" height="16" rx="2.3"/><path class="tint" d="M14.5 4h3.7a2.3 2.3 0 012.3 2.3v11.4a2.3 2.3 0 01-2.3 2.3h-3.7z"/>',
  folder: '<path d="M3.5 7.5a2 2 0 012-2h4l2 2.2h7a2 2 0 012 2V17a2 2 0 01-2 2h-13a2 2 0 01-2-2z"/>',
  guide: '<path d="M4 5.5c2.7-1.3 5.4-1.3 8 0v14c-2.6-1.3-5.3-1.3-8 0zM20 5.5c-2.7-1.3-5.4-1.3-8 0v14c2.6-1.3 5.3-1.3 8 0z"/>',
  export: '<path d="M12 3.5v11M7.5 10L12 14.5 16.5 10"/><path d="M4.5 15.5v2.5a2 2 0 002 2h11a2 2 0 002-2v-2.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  chevron: '<path d="M6 9.5l6 6 6-6"/>',
  backspace: '<path d="M9 5.5h10a2 2 0 012 2v9a2 2 0 01-2 2H9L3 12z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  mirror: '<path d="M12 3.2v17.6" stroke-dasharray="2 2.2"/><path d="M8.8 5.5L3.3 18.5h5.5z"/><path class="tint" d="M15.2 5.5l5.5 13h-5.5z"/>',
  // The part that fits a threaded rod or hole: a nut and a bolt.
  match: '<path class="tint" d="M8 6.8l4.5 2.6v5.2L8 17.2l-4.5-2.6V9.4z"/><circle cx="8" cy="12" r="1.7" fill="var(--surface-2)"/><path d="M14.8 3.5h5.9V7h-5.9z"/><path d="M16 7v13.5h3.5V7M16 11.2l3.5-1.3M16 14.4l3.5-1.3M16 17.6l3.5-1.3"/>',
  repeat: '<rect class="tint" x="3.3" y="5.5" width="4.6" height="13" rx=".8"/><rect x="9.7" y="5.5" width="4.6" height="13" rx=".8"/><rect x="16.1" y="5.5" width="4.6" height="13" rx=".8"/>',
  align: '<path d="M3.7 3.3v17.4"/><rect class="tint" x="7" y="5" width="13.5" height="5" rx=".8"/><rect class="tint" x="7" y="14" width="8.5" height="5" rx=".8"/>',
  round: '<path class="tint" stroke="none" d="M3.5 20.5V12a8.5 8.5 0 018.5-8.5h8.5v17z"/><path d="M3.5 20.5V12a8.5 8.5 0 018.5-8.5h8.5"/><path d="M3.5 20.5h17v-17" stroke-dasharray="2 2.25"/>',
  newModel: '<path d="M9.5 3l6.5 3.2v8.4l-6.5 3.2L3 14.6V6.2z"/><path d="M3 6.2l6.5 3.2L16 6.2M9.5 9.4v8.4"/><path d="M19 14.5v7M15.5 18h7"/>',
  ruler: '<path d="M3.5 15.5l12-12 5 5-12 12z"/><path d="M7.5 11.5l2 2M10 9l1.5 1.5M12.5 6.5l2 2M5 14l1.5 1.5"/>',
  chamfer: '<path class="tint" stroke="none" d="M3.5 20.5V11.5l8-8h9v17z"/><path d="M3.5 20.5V11.5l8-8h9"/><path d="M3.5 20.5h17v-17" stroke-dasharray="2 2.25"/>',
  angle: '<path class="tint" stroke="none" d="M3.5 19.5L8.7 12.1a9 9 0 013.8 7.4z"/><path d="M20.5 19.5h-17L14.3 4.2"/><path d="M12.5 19.5a9 9 0 00-3.8-7.4"/>',
  more: '<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></g>',
  cut: '<path class="tint" stroke="none" d="M6 12h12v7a1.5 1.5 0 01-1.5 1.5h-9A1.5 1.5 0 016 19z"/><rect x="6" y="3.5" width="12" height="17" rx="1.5"/><path d="M2.7 12h1.3M8.3 12h2.2M13.5 12h2.2M20 12h1.3"/>',
  section: '<path class="tint" stroke="none" d="M12 3.5a8.5 8.5 0 010 17z"/><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M12 8.6l5.4-2.5M12 12.8l7.6-3.5M12 17l7.9-3.6"/>',
  overhang: '<path class="tint" stroke="none" d="M11 3.5h9.5V10.5H11z"/><path d="M3.5 20.5v-17h17v7H11v10z"/><path d="M16.7 13.5v7M14 17.9l2.7 2.6 2.7-2.6"/>',
  thinWall: '<path class="tint" d="M9.8 3.5h4.4v17H9.8z"/><path d="M2.5 12h5M5.2 9.3L7.9 12l-2.7 2.7M21.5 12h-5M18.8 9.3L16.1 12l2.7 2.7"/>',
  loft: '<path class="tint" stroke="none" d="M3.5 17.3L7 5.5h10l3.5 11.8L12 20.8z"/><path d="M3.5 17.3L12 14.2l8.5 3.1L12 20.5z"/><ellipse cx="12" cy="5.5" rx="5" ry="2"/><path d="M3.5 17.3L7 5.5M20.5 17.3L17 5.5"/>',
  swap: '<path d="M7.5 4v16M4 16.5L7.5 20l3.5-3.5M16.5 20V4M13 7.5L16.5 4 20 7.5"/>',
  offset: '<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><rect class="tint" x="7.8" y="7.8" width="8.4" height="8.4" rx=".5" stroke-dasharray="2 2"/>',
  dome: '<path class="tint" stroke="none" d="M3.5 13.3a8.5 8.5 0 0117 0z"/><path d="M3.5 13.3v6h17v-6a8.5 8.5 0 00-17 0z"/><path d="M5.7 13.3h12.8" stroke-dasharray="2 2.2"/>',
  lowPoly: '<path class="tint" stroke="none" d="M4 7.5h16L12 21z"/><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5h16L12 21z"/>',
  hollow: '<path class="tint" d="M7.6 4H3.5l1.6 14.5a2.2 2.2 0 002.2 2h9.4a2.2 2.2 0 002.2-2L20.5 4h-4.1l-1.3 12.3H8.9z"/><path d="M10.8 4h2.4"/>',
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
  // Face to face: a bar lying beside the block is turned up onto its end, on the block's top.
  faceToFace: G([0, 2.4, 0.4, 2.4, 0, 1.1]) + plane('z', 1.1, [0.8, 1.6], [1.0, 1.8]) + A([0.8, 1.6, 1.0, 1.8, 1.1, 2.9]) + ghost([2.6, 3.8, 0.2, 1.0, 0, 0.8]) + arrow([3.2, 0.6, 1.2], [2.0, 1.4, 2.3])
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
  pyramid: '<path class="s-fill" d="M24 3L39 26 24 33 9 26z"/><path d="M9 26l15 7 15-7M24 3L9 26M24 3v30M24 3l15 23"/><path d="M9 26l15-7 15 7M24 3v16" stroke-dasharray="2 2.4"/>',
  torus: '<path class="s-fill" fill-rule="evenodd" d="M24 8c9.4 0 17 4.5 17 10s-7.6 10-17 10S7 23.5 7 18 14.6 8 24 8zm0 6.5c-4.4 0-8 1.3-8 3s3.6 3 8 3 8-1.3 8-3-3.6-3-8-3z"/><ellipse cx="24" cy="18" rx="17" ry="10"/><ellipse cx="24" cy="17.5" rx="8" ry="3"/>',
  coil: '<path class="s-coil-back" d="M12.5 25.0L12.6 24.2L12.9 23.4L13.4 22.6L14.0 21.9L14.9 21.2L15.9 20.6L17.0 20.0L18.2 19.5L19.6 19.1L21.0 18.7L22.5 18.4L24.0 18.3L25.5 18.1L27.0 18.1L28.4 18.2L29.7 18.3L31.0 18.6L32.1 18.8L33.1 19.2L34.0 19.6L34.6 20.0L35.1 20.5L35.4 21.0L35.5 21.5M12.5 18.0L12.6 17.2L12.9 16.4L13.4 15.6L14.0 14.9L14.9 14.2L15.9 13.6L17.0 13.0L18.3 12.5L19.6 12.1L21.0 11.7L22.5 11.4L24.0 11.3L25.5 11.1L27.0 11.1L28.4 11.2L29.7 11.3L31.0 11.6L32.1 11.8L33.1 12.2L34.0 12.6L34.6 13.0L35.1 13.5L35.4 14.0L35.5 14.5M12.5 11.0L12.6 10.2L12.9 9.4L13.4 8.6L14.0 7.9L14.9 7.2L15.9 6.6L17.0 6.0L18.2 5.5L19.6 5.1L21.0 4.7L22.5 4.4L24.0 4.2L25.5 4.1L27.0 4.1L28.4 4.2L29.8 4.3L31.0 4.6L32.1 4.8L33.1 5.2L34.0 5.6L34.6 6.0L35.1 6.5L35.4 7.0L35.5 7.5"/><path class="s-coil-edge" d="M35.5 28.5L35.4 29.0L35.1 29.5L34.6 30.0L34.0 30.4L33.1 30.8L32.1 31.2L31.0 31.4L29.8 31.7L28.4 31.8L27.0 31.9L25.5 31.9L24.0 31.8L22.5 31.6L21.0 31.3L19.6 30.9L18.3 30.5L17.0 30.0L15.9 29.4L14.9 28.8L14.0 28.1L13.4 27.4L12.9 26.6L12.6 25.8L12.5 25.0M35.5 21.5L35.4 22.0L35.1 22.5L34.6 23.0L34.0 23.4L33.1 23.8L32.1 24.2L31.0 24.4L29.8 24.7L28.4 24.8L27.0 24.9L25.5 24.9L24.0 24.8L22.5 24.6L21.0 24.3L19.6 23.9L18.3 23.5L17.0 23.0L15.9 22.4L14.9 21.8L14.0 21.1L13.4 20.4L12.9 19.6L12.6 18.8L12.5 18.0M35.5 14.5L35.4 15.0L35.1 15.5L34.6 16.0L34.0 16.4L33.1 16.8L32.1 17.2L31.0 17.4L29.8 17.7L28.4 17.8L27.0 17.9L25.5 17.9L24.0 17.8L22.5 17.6L21.0 17.3L19.6 16.9L18.2 16.5L17.0 16.0L15.9 15.4L14.9 14.8L14.0 14.1L13.4 13.4L12.9 12.6L12.6 11.8L12.5 11.0"/><path class="s-coil-tube" d="M35.5 28.5L35.4 29.0L35.1 29.5L34.6 30.0L34.0 30.4L33.1 30.8L32.1 31.2L31.0 31.4L29.8 31.7L28.4 31.8L27.0 31.9L25.5 31.9L24.0 31.8L22.5 31.6L21.0 31.3L19.6 30.9L18.3 30.5L17.0 30.0L15.9 29.4L14.9 28.8L14.0 28.1L13.4 27.4L12.9 26.6L12.6 25.8L12.5 25.0M35.5 21.5L35.4 22.0L35.1 22.5L34.6 23.0L34.0 23.4L33.1 23.8L32.1 24.2L31.0 24.4L29.8 24.7L28.4 24.8L27.0 24.9L25.5 24.9L24.0 24.8L22.5 24.6L21.0 24.3L19.6 23.9L18.3 23.5L17.0 23.0L15.9 22.4L14.9 21.8L14.0 21.1L13.4 20.4L12.9 19.6L12.6 18.8L12.5 18.0M35.5 14.5L35.4 15.0L35.1 15.5L34.6 16.0L34.0 16.4L33.1 16.8L32.1 17.2L31.0 17.4L29.8 17.7L28.4 17.8L27.0 17.9L25.5 17.9L24.0 17.8L22.5 17.6L21.0 17.3L19.6 16.9L18.2 16.5L17.0 16.0L15.9 15.4L14.9 14.8L14.0 14.1L13.4 13.4L12.9 12.6L12.6 11.8L12.5 11.0"/>',
  // The Parts tile: a gear and a threaded rod.
  parts: '<path class="s-fill" fill-rule="evenodd" d="M27.5 20.2L30.2 21.9L29.2 24.6L26.1 24.2L24.5 26.0L25.5 29.0L22.9 30.5L20.8 28.2L18.5 28.6L17.3 31.5L14.4 31.0L14.3 27.8L12.2 26.6L9.4 28.1L7.5 25.8L9.5 23.4L8.6 21.1L5.6 20.5L5.6 17.5L8.6 16.9L9.5 14.6L7.5 12.2L9.4 9.9L12.2 11.4L14.3 10.2L14.4 7.0L17.3 6.5L18.5 9.4L20.8 9.8L22.9 7.5L25.5 9.0L24.5 12.0L26.1 13.8L29.2 13.4L30.2 16.1L27.5 17.8zM14.8 19a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0z"/><path d="M27.5 20.2L30.2 21.9L29.2 24.6L26.1 24.2L24.5 26.0L25.5 29.0L22.9 30.5L20.8 28.2L18.5 28.6L17.3 31.5L14.4 31.0L14.3 27.8L12.2 26.6L9.4 28.1L7.5 25.8L9.5 23.4L8.6 21.1L5.6 20.5L5.6 17.5L8.6 16.9L9.5 14.6L7.5 12.2L9.4 9.9L12.2 11.4L14.3 10.2L14.4 7.0L17.3 6.5L18.5 9.4L20.8 9.8L22.9 7.5L25.5 9.0L24.5 12.0L26.1 13.8L29.2 13.4L30.2 16.1L27.5 17.8z"/><circle cx="18" cy="19" r="3.2"/><path class="s-fill" d="M35.2 7.8L40.8 7.8L42.5 9.8L40.8 11.2L42.5 12.8L40.8 14.2L42.5 15.8L40.8 17.2L42.5 18.8L40.8 20.2L42.5 21.8L40.8 23.2L42.5 24.8L40.8 26.2L42.5 27.8L40.8 29.2L42.5 30.8L40.8 32.2L35.2 32.2L33.5 30L35.2 28.5L33.5 27L35.2 25.5L33.5 24L35.2 22.5L33.5 21L35.2 19.5L33.5 18L35.2 16.5L33.5 15L35.2 13.5L33.5 12L35.2 10.5L33.5 9z"/><path d="M35.2 7.8L40.8 7.8L42.5 9.8L40.8 11.2L42.5 12.8L40.8 14.2L42.5 15.8L40.8 17.2L42.5 18.8L40.8 20.2L42.5 21.8L40.8 23.2L42.5 24.8L40.8 26.2L42.5 27.8L40.8 29.2L42.5 30.8L40.8 32.2L35.2 32.2L33.5 30L35.2 28.5L33.5 27L35.2 25.5L33.5 24L35.2 22.5L33.5 21L35.2 19.5L33.5 18L35.2 16.5L33.5 15L35.2 13.5L33.5 12L35.2 10.5L33.5 9z"/><path d="M33.5 9L42.5 9.8M33.5 12L42.5 12.8M33.5 15L42.5 15.8M33.5 18L42.5 18.8M33.5 21L42.5 21.8M33.5 24L42.5 24.8M33.5 27L42.5 27.8M33.5 30L42.5 30.8" stroke-width="1.1"/>',
  rod: '<path class="s-fill" d="M18 3.8L30 3.8L33 6.1L30 8.3L33 10.5L30 12.7L33 14.9L30 17.1L33 19.3L30 21.5L33 23.7L30 25.9L33 28.1L30 30.3L30 32.2L18 32.2L18 29.2L15 27L18 24.8L15 22.6L18 20.4L15 18.2L18 16L15 13.8L18 11.6L15 9.4L18 7.2L15 5z"/><path d="M18 3.8L30 3.8L33 6.1L30 8.3L33 10.5L30 12.7L33 14.9L30 17.1L33 19.3L30 21.5L33 23.7L30 25.9L33 28.1L30 30.3L30 32.2L18 32.2L18 29.2L15 27L18 24.8L15 22.6L18 20.4L15 18.2L18 16L15 13.8L18 11.6L15 9.4L18 7.2L15 5z"/><path d="M15 5L33 6.1M15 9.4L33 10.5M15 13.8L33 14.9M15 18.2L33 19.3M15 22.6L33 23.7M15 27L33 28.1" stroke-width="1.1"/>',
  // A threaded hole: a round block cut in half through its hole, the thread on the cut.
  tapped: '<path class="s-fill" d="M9 10A15 5.5 0 0 1 39 10L29.5 10A5.5 2 0 0 0 18.5 10z"/><path class="s-fill" d="M9.0 10.0L18.5 10.0L17.5 11.6L19.5 13.2L17.5 14.8L19.5 16.4L17.5 18.0L19.5 19.6L17.5 21.2L19.5 22.8L17.5 24.4L19.5 26.0L9.0 26.0zM39.0 10.0L29.5 10.0L30.5 11.6L28.5 13.2L30.5 14.8L28.5 16.4L30.5 18.0L28.5 19.6L30.5 21.2L28.5 22.8L30.5 24.4L28.5 26.0L39.0 26.0z"/><path class="s-fill" d="M9.0 10.0L18.5 10.0L17.5 11.6L19.5 13.2L17.5 14.8L19.5 16.4L17.5 18.0L19.5 19.6L17.5 21.2L19.5 22.8L17.5 24.4L19.5 26.0L9.0 26.0zM39.0 10.0L29.5 10.0L30.5 11.6L28.5 13.2L30.5 14.8L28.5 16.4L30.5 18.0L28.5 19.6L30.5 21.2L28.5 22.8L30.5 24.4L28.5 26.0L39.0 26.0z"/><path d="M19.5 12.0L28.5 13.6M19.5 15.2L28.5 16.8M19.5 18.4L28.5 20.0M19.5 21.6L28.5 23.2" stroke-width="1" opacity="0.6"/><path d="M9 10A15 5.5 0 0 1 39 10M18.5 10A5.5 2 0 0 1 29.5 10"/><path d="M9.0 10.0L18.5 10.0L17.5 11.6L19.5 13.2L17.5 14.8L19.5 16.4L17.5 18.0L19.5 19.6L17.5 21.2L19.5 22.8L17.5 24.4L19.5 26.0L9.0 26.0zM39.0 10.0L29.5 10.0L30.5 11.6L28.5 13.2L30.5 14.8L28.5 16.4L30.5 18.0L28.5 19.6L30.5 21.2L28.5 22.8L30.5 24.4L28.5 26.0L39.0 26.0z"/>',
  gear: '<path class="s-fill" fill-rule="evenodd" d="M35.4 15.7L38.9 16.4L38.9 19.6L35.4 20.3L34.6 22.8L37.0 25.5L35.1 28.1L31.8 26.6L29.7 28.1L30.1 31.7L27.1 32.7L25.3 29.5L22.7 29.5L20.9 32.7L17.9 31.7L18.3 28.1L16.2 26.6L12.9 28.1L11.0 25.5L13.4 22.8L12.6 20.3L9.1 19.6L9.1 16.4L12.6 15.7L13.4 13.2L11.0 10.5L12.9 7.9L16.2 9.4L18.3 7.9L17.9 4.3L20.9 3.3L22.7 6.5L25.3 6.5L27.1 3.3L30.1 4.3L29.7 7.9L31.8 9.4L35.1 7.9L37.0 10.5L34.6 13.2zM20.0 18a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z"/><path d="M35.4 15.7L38.9 16.4L38.9 19.6L35.4 20.3L34.6 22.8L37.0 25.5L35.1 28.1L31.8 26.6L29.7 28.1L30.1 31.7L27.1 32.7L25.3 29.5L22.7 29.5L20.9 32.7L17.9 31.7L18.3 28.1L16.2 26.6L12.9 28.1L11.0 25.5L13.4 22.8L12.6 20.3L9.1 19.6L9.1 16.4L12.6 15.7L13.4 13.2L11.0 10.5L12.9 7.9L16.2 9.4L18.3 7.9L17.9 4.3L20.9 3.3L22.7 6.5L25.3 6.5L27.1 3.3L30.1 4.3L29.7 7.9L31.8 9.4L35.1 7.9L37.0 10.5L34.6 13.2z"/><circle cx="24" cy="18" r="4"/>',
  rack: '<path class="s-fill" d="M5.0 29.0L43.0 29.0L43.0 21.0L42.1 21.0L40.6 12.0L37.8 12.0L36.3 21.0L34.5 21.0L33.0 12.0L30.2 12.0L28.7 21.0L26.9 21.0L25.4 12.0L22.6 12.0L21.1 21.0L19.3 21.0L17.8 12.0L15.0 12.0L13.5 21.0L11.7 21.0L10.2 12.0L7.4 12.0L5.9 21.0L5.0 21.0z"/><path d="M5.0 29.0L43.0 29.0L43.0 21.0L42.1 21.0L40.6 12.0L37.8 12.0L36.3 21.0L34.5 21.0L33.0 12.0L30.2 12.0L28.7 21.0L26.9 21.0L25.4 12.0L22.6 12.0L21.1 21.0L19.3 21.0L17.8 12.0L15.0 12.0L13.5 21.0L11.7 21.0L10.2 12.0L7.4 12.0L5.9 21.0L5.0 21.0z"/>',
  worm: '<path class="s-fill" d="M9.0 9.5L10.5 5.5L12.3 5.5L13.8 9.5L15.0 9.5L16.5 5.5L18.3 5.5L19.8 9.5L21.0 9.5L22.5 5.5L24.3 5.5L25.8 9.5L27.0 9.5L28.5 5.5L30.3 5.5L31.8 9.5L33.0 9.5L34.5 5.5L36.3 5.5L37.8 9.5L39.0 9.5L39.0 26.5L38.1 30.5L36.3 30.5L34.8 26.5L33.6 26.5L32.1 30.5L30.3 30.5L28.8 26.5L27.6 26.5L26.1 30.5L24.3 30.5L22.8 26.5L21.6 26.5L20.1 30.5L18.3 30.5L16.8 26.5L15.6 26.5L14.1 30.5L12.3 30.5L10.8 26.5L9.0 26.5z"/><path d="M9.0 9.5L10.5 5.5L12.3 5.5L13.8 9.5L15.0 9.5L16.5 5.5L18.3 5.5L19.8 9.5L21.0 9.5L22.5 5.5L24.3 5.5L25.8 9.5L27.0 9.5L28.5 5.5L30.3 5.5L31.8 9.5L33.0 9.5L34.5 5.5L36.3 5.5L37.8 9.5L39.0 9.5L39.0 26.5L38.1 30.5L36.3 30.5L34.8 26.5L33.6 26.5L32.1 30.5L30.3 30.5L28.8 26.5L27.6 26.5L26.1 30.5L24.3 30.5L22.8 26.5L21.6 26.5L20.1 30.5L18.3 30.5L16.8 26.5L15.6 26.5L14.1 30.5L12.3 30.5L10.8 26.5L9.0 26.5z"/><path d="M11.4 5.5L13.2 30.5M17.4 5.5L19.2 30.5M23.4 5.5L25.2 30.5M29.4 5.5L31.2 30.5M35.4 5.5L37.2 30.5" stroke-width="1.2"/><path d="M5 18h38" stroke-dasharray="5 2 1 2"/>',
  // A hinge most of the way closed, in 3D, nearer pieces drawn over the ones behind them.
  hinge: '<path class="s-shade" d="M28.2 13.7L11.1 21.4L14.3 11.9L31.4 4.2z"/><path class="s-shade" d="M9.5 19.7L12.6 10.2L14.3 11.9L11.1 21.4z"/><path class="s-lit" d="M29.7 2.5L12.6 10.2L14.3 11.9L31.4 4.2z"/><path d="M31.4 4.2L29.7 2.5L12.6 10.2L9.5 19.7L11.1 21.4L28.2 13.7z"/><path class="s-solid" d="M30.2 17.7L30.1 17.1L30 16.5L29.8 15.9L29.5 15.3L29.2 14.8L28.8 14.3L28.4 13.9L27.9 13.6L27.5 13.4L27.1 13.3L26.7 13.4L21 15.9L20.6 16.1L20.4 16.4L20.1 16.8L20 17.3L20 17.8L20 18.4L20.1 19L20.4 19.6L20.6 20.2L21 20.8L21.4 21.3L21.8 21.7L22.2 22L22.7 22.2L23.1 22.2L23.5 22.2L29.2 19.6L29.5 19.4L29.8 19.2L30 18.8L30.1 18.3z"/><path class="s-solid" d="M24.5 20.3L24.4 19.7L24.3 19.1L24.1 18.5L23.8 17.9L23.5 17.3L23.1 16.8L22.7 16.4L22.2 16.1L21.8 15.9L21.4 15.9L21 15.9L15.3 18.5L14.9 18.7L14.6 19L14.4 19.3L14.3 19.8L14.3 20.4L14.3 21L14.4 21.6L14.6 22.2L14.9 22.8L15.3 23.4L15.7 23.8L16.1 24.2L16.5 24.5L17 24.7L17.4 24.8L17.8 24.7L23.5 22.2L23.8 22L24.1 21.7L24.3 21.3L24.4 20.9z"/><path class="s-solid" d="M18.8 22.9L18.7 22.3L18.6 21.7L18.4 21L18.1 20.4L17.8 19.9L17.4 19.4L17 19L16.5 18.7L16.1 18.5L15.7 18.4L15.3 18.5L9.6 21.1L9.2 21.2L8.9 21.5L8.7 21.9L8.6 22.4L8.6 22.9L8.6 23.5L8.7 24.1L8.9 24.8L9.2 25.4L9.6 25.9L10 26.4L10.4 26.8L10.8 27.1L11.3 27.3L11.7 27.4L12.1 27.3L17.8 24.7L18.1 24.6L18.4 24.3L18.6 23.9L18.7 23.4z"/><path class="s-solid" d="M8.6 22.9L8.6 22.4L8.7 21.9L8.9 21.5L9.2 21.2L9.6 21.1L10 21L10.4 21.1L10.8 21.3L11.3 21.6L11.7 22L12.1 22.5L12.4 23L12.7 23.6L12.9 24.2L13 24.8L13.1 25.4L13 26L12.9 26.5L12.7 26.9L12.4 27.1L12.1 27.3L11.7 27.4L11.3 27.3L10.8 27.1L10.4 26.8L10 26.4L9.6 25.9L9.2 25.4L8.9 24.8L8.7 24.1L8.6 23.5z"/><path class="s-lit" d="M30.2 18.4L13.1 26.1L22.3 31.2L39.4 23.5z"/><path class="s-shade" d="M13.1 28.4L22.3 33.5L22.3 31.2L13.1 26.1z"/><path class="s-shade" d="M39.4 25.8L22.3 33.5L22.3 31.2L39.4 23.5z"/><path d="M39.4 23.5L30.2 18.4L13.1 26.1L13.1 28.4L22.3 33.5L39.4 25.8z"/>',
  prism: '<path class="s-fill" d="M14 5h20l7 6v14l-7 6H14l-7-6V11z"/><path d="M14 5h20l7 6-7 6H14l-7-6z"/><path d="M7 11v14l7 6h20l7-6V11M14 17v14M34 17v14"/>',
  // Sweep: a round bar along a line that turns a corner, the line dashed down its middle.
  line: '<path class="s-fill" d="M3 31V16A13 13 0 0 1 16 3h25v8H16a5 5 0 0 0-5 5v15z"/><path d="M3 31V16A13 13 0 0 1 16 3h25M11 31V16a5 5 0 0 1 5-5h25"/><ellipse cx="41" cy="7" rx="1.9" ry="4"/><path d="M3 31a4 1.9 0 0 0 8 0"/><path d="M7 30V16a9 9 0 0 1 9-9h23" stroke-dasharray="2 2.4"/>',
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
// A grid of 3 by 2, the first block gray; staggered, the back row moves half a step along X.
function gridOf(staggered = false) {
  const s = 0.7, step = 1.05;
  return [0, 1].flatMap((r) => [0, 1, 2].map((c) => {
    const at = [c * step + (staggered && r ? step / 2 : 0), r * step * 1.2];
    const first = !r && !c;
    return cuboid(at[0], at[0] + s, at[1], at[1] + s, 0, s * 0.8, first ? 'g' : 'a', first ? '' : appear([-at[0], -at[1], 0], (r * 3 + c - 1) * 0.08));
  }));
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

// A loft's sides, as the kernel makes them from a rectangle to a triangle above it, a corner of the
// triangle to the front. Flat: the faces that wrap both, a triangle for each side of either that
// faces a corner of the other, and a trapezoid at the back where two sides are parallel. Smooth:
// the triangle's corners joined to the rectangle's that face most nearly the same way, and the
// rectangle's front left corner to a point along the triangle's left side, the sides one surface.
// Faint seams run up where corners meet; the lone corner is rounded off as the side rises, its
// crease gone a quarter of the way up.
function loftSidesArt(smooth) {
  const W = 1.7, D = 1.2, H = 1.2;
  const base = [[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0]];
  const tri = [[0.85, 0.25, H], [1.4, 0.95, H], [0.3, 0.95, H]];
  const center = mean3([...base, ...tri]);
  const ends = [{ ps: base }, { ps: tri }];
  const [A0, A1, A2, A3] = base, [T0, T1, T2] = tri;
  if (!smooth) {
    const sides = [[A0, T0, T2], [A0, A1, T0], [A1, T1, T0], [A1, A2, T1], [A2, A3, T2, T1], [A3, A0, T2]];
    return picture([{ faces: [...ends, ...sides.map((ps) => ({ ps }))], center, tone: 'a' }]);
  }
  const along = (u, v, s) => u.map((x, i) => x + (v[i] - x) * s);
  const tops = [along(T2, T0, D / (D + W)), T0, T1, T2];
  // Points round the outlines, close together near the lone corner (A0, the first) and the rest
  // eight to a side; seams marks the corners that meet corners.
  const m = 4, reach = 0.35 * Math.min(W, D);
  const shares = [
    [...Array.from({ length: m }, (_, k) => (reach * k) / m / W), 0.25, 0.375, 0.5, 0.625, 0.75, 0.875],
    Array.from({ length: 8 }, (_, k) => k / 8),
    Array.from({ length: 8 }, (_, k) => k / 8),
    [0, 0.125, 0.25, 0.375, 0.5, 0.625, ...Array.from({ length: m }, (_, k) => 1 - (reach * (m - k)) / m / D)]
  ];
  const low = [], high = [], seams = [];
  shares.forEach((list, k) => list.forEach((t, i) => {
    if (!i && k) seams.push(low.length);
    low.push(along(base[k], base[(k + 1) % 4], t));
    high.push(along(tops[k], tops[(k + 1) % 4], t));
  }));
  const n = low.length;
  const row = (v) => {
    const pts = low.map((p, i) => along(p, high[i], v));
    const up = v / 0.25, g = up >= 1 ? 1 : up * up * (3 - 2 * up);
    const [a, c, b] = [pts[n - m], pts[0], pts[m]];
    for (let k = -m; k <= m; k++) {
      const t = (k + m) / (2 * m), i = (k + n) % n;
      const curve = [0, 1, 2].map((x) => a[x] * (1 - t) * (1 - t) + c[x] * 2 * t * (1 - t) + b[x] * t * t);
      pts[i] = along(pts[i], curve, g);
    }
    return pts;
  };
  const rows = [0, 0.06, 0.12, 0.18, 0.25, 0.5, 0.75, 1].map(row);
  const faces = [...ends];
  for (let j = 0; j + 1 < rows.length; j++) {
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n, [lo, hi] = [rows[j], rows[j + 1]];
      const ps = [lo[i], lo[k], hi[k], hi[i]];
      const edge = [...(j ? [] : [[ps[0], ps[1]]]), ...(j + 2 < rows.length ? [] : [[ps[2], ps[3]]])];
      faces.push({ ps, smooth: true, ends: edge, seams: seams.includes(i) ? [[ps[3], ps[0]]] : [] });
    }
  }
  return picture([{ faces, center, tone: 'a' }]);
}

// Face to face: a gray block stays; a blue bar stands on its end on the block's top, the face set
// down in orange (as the app marks the face tapped), its rim showing round the bar's foot. The
// bar is 1.3 tall and 0.8 × 0.45 across; the block's top is at 0.7.
const MATE = { x: [1.2, 3], y: [0, 1.6], top: 0.7, L: 1.3, W: 0.8, T: 0.45 };
function mateArt(kind) {
  const { top, L, W, T } = MATE;
  const block = cuboid(...MATE.x, ...MATE.y, 0, top, 'g');
  const rim = 0.13;
  const cx = 2.1, cy = 0.8;
  const after = { cls: 'm-after', style: '' };
  // Center: the bar slid across to the middle of the top, or let straight down where it is; a
  // dashed outline shows where it was and an arrow the way it went.
  const standing = (x0, y0, motion) => [cuboid(x0, x0 + T, y0, y0 + W, top + 0.02, top + L, 'a', motion), cuboid(x0 - rim, x0 + T + rim, y0 - rim, y0 + W + rim, top - 0.001, top + 0.02, 'p', motion)];
  const outline = ([x0, x1, y0, y1, z0, z1]) => [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1]];
  // An arrow from a to b, its head a flat triangle whose width lies along side.
  const arrow = (a, b, side) => ({ poly, line }) => {
    const d = [0, 1, 2].map((k) => b[k] - a[k]), l = Math.hypot(...d), u = d.map((v) => v / l), head = 0.24, w = 0.13;
    const neck = b.map((v, k) => v - u[k] * head);
    return line([a, neck], 'a3-move') + poly([b, neck.map((v, k) => v + side[k] * w), neck.map((v, k) => v - side[k] * w)], 'a3-movehead');
  };
  const both = (...draws) => (tools) => draws.map((draw) => draw(tools)).join('');
  if (kind === 'lined') {
    const shift = 0.72;
    const from = [cx - T / 2 + shift, cx + T / 2 + shift, cy - W / 2, cy + W / 2, top, top + L];
    const front = cy - W / 2 - rim - 0.12;
    return picture([block, ...standing(cx - T / 2, cy - W / 2, appear([shift, 0, 0]))], {
      over: both(({ poly }) => poly(outline(from), 'a3-ghost'), arrow([cx + shift, front, top + 0.02], [cx + 0.12, front, top + 0.02], [0, 1, 0]))
    });
  }
  if (kind === 'kept') {
    const [x0, y0, lift] = [2.4, 0.15, 0.75];
    return picture([block, ...standing(x0, y0, appear([0, 0, lift]))], {
      over: both(({ poly }) => poly(outline([x0, x0 + T, y0, y0 + W, top + lift, top + L + lift]), 'a3-ghost'),
        arrow([x0 + T + 0.2, y0, top + L + lift - 0.1], [x0 + T + 0.2, y0, top + L - 0.05], [1, 0, 0]))
    });
  }
  // Spin: the bar standing in the middle, turned part way about the top, under an arc with a head
  // at each end: it turns either way, up to a quarter turn.
  const turnedBar = (deg) => {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    return [[-T / 2, -W / 2], [T / 2, -W / 2], [T / 2, W / 2], [-T / 2, W / 2]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
  };
  const ring = [];
  const R = 0.78, z = top + L + 0.12;
  for (let k = 0; k <= 30; k++) {
    const t = (-110 + (k / 30) * 180) * (Math.PI / 180);
    ring.push([cx + R * Math.cos(t), cy + R * Math.sin(t), z]);
  }
  const head = (p, q, deg) => {
    const tip = q.map((v, k) => v + (q[k] - p[k]) * 2.2);
    const out = (deg * Math.PI) / 180;
    return arrow(p, tip, [Math.cos(out), Math.sin(out), 0]);
  };
  return picture([block,
    prism(turnedBar(0), 'z', top, top + L, 'a', { cls: 'm-before', style: '' }),
    prism(turnedBar(35), 'z', top, top + L, 'a', after)], {
    over: ({ line, poly }) => line(ring.slice(1, -1), 'a3-move')
      + head(ring[2], ring[1], -110)({ line: () => '', poly }) + head(ring[ring.length - 3], ring[ring.length - 2], 70)({ line: () => '', poly })
  });
}

const PIC_ART = {
  loft: loftArt,
  mateLined: () => mateArt('lined'),
  mateKept: () => mateArt('kept'),
  mateSpin: () => mateArt('spin'),
  mirrorX: () => picture([...postSlab(0, 0, 0, null, 'g'), ...postSlab(1.75, 0, 0, 'x', 'a', appear([-1.2, 0, 0]))],
    { under: square([[1.675, -0.25, -0.1], [1.675, 1.45, -0.1], [1.675, 1.45, 1.6], [1.675, -0.25, 1.6]]) }),
  mirrorY: () => picture([...postSlab(0, 0, 0, null, 'g'), ...postSlab(0, 1.35, 0, 'y', 'a', appear([0, -1, 0]))],
    { under: square([[-0.25, 1.275, -0.1], [1.85, 1.275, -0.1], [1.85, 1.275, 1.6], [-0.25, 1.275, 1.6]]) }),
  mirrorZ: () => picture([...postSlab(0, 0, 0, null, 'g'), ...postSlab(0, 0, 1.55, 'z', 'a', appear([0, 0, -1.1]))],
    { over: square([[-0.25, -0.25, 1.525], [1.85, -0.25, 1.525], [1.85, 1.45, 1.525], [-0.25, 1.45, 1.525]]) }),
  row: () => picture(rowOf('x')),
  alongX: () => picture(rowOf('x')),
  alongY: () => picture(rowOf('y')),
  grid: () => picture(gridOf()),
  gridStraight: () => picture(gridOf(false)),
  gridStaggered: () => picture(gridOf(true)),
  ring: () => {
    const r = 1.25, s = 0.55, count = 6, ring = [];
    const at = (i) => [r * Math.cos((i / count) * 2 * Math.PI - Math.PI / 2), r * Math.sin((i / count) * 2 * Math.PI - Math.PI / 2)];
    for (let i = 0; i <= 48; i++) ring.push([r * Math.cos((i / 48) * 2 * Math.PI), r * Math.sin((i / 48) * 2 * Math.PI), 0]);
    return picture(Array.from({ length: count }, (_, i) => {
      const [x, y] = at(i), [px, py] = at(i - 1);
      return cuboid(x - s / 2, x + s / 2, y - s / 2, y + s / 2, 0, s, i ? 'a' : 'g', i ? appear([px - x, py - y, 0], (i - 1) * 0.12) : '');
    }), { under: ({ line }) => line(ring, 'a3-cutline') });
  },
  loftFlat: () => loftSidesArt(false),
  loftSmooth: () => loftSidesArt(true),
  round: () => edged(false),
  chamfer: () => edged(true),
  cutX: () => cutAcross('x'),
  cutY: () => cutAcross('y'),
  cutZ: () => cutAcross('z')
};
const picCache = {};
export function picArt(name) {
  return (picCache[name] ||= PIC_ART[name]());
}
