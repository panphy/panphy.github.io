// The things on the tables, each modeled here from simple solids; meters, z up. A color stands for a whole part, and table3d.js
// gives it its light side, its shade side and its outline.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tinted = (geometry, color) => {
  const c = color ? [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255) : [-1, 0, 0];
  const n = geometry.attributes.position.count;
  geometry.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => c[i % 3]), 3));
  geometry.deleteAttribute('uv');
  return geometry.index ? geometry.toNonIndexed() : geometry;
};
const lathe = (points, color, segments = 56) => {
  const g = new THREE.LatheGeometry(points.map(([r, z]) => new THREE.Vector2(r, z)), segments);
  return tinted(g.rotateX(Math.PI / 2), color);
};

const mandarin = (x, y, r, turn, leaf) => {
  const g = new THREE.SphereGeometry(r, 72, 48).rotateX(Math.PI / 2); const p = g.attributes.position; const top = r * .80;
  for (let i = 0; i < p.count; i++) {
    const X_ = p.getX(i); const Y_ = p.getY(i); const Z_ = p.getZ(i); const a = Math.atan2(Y_, X_); const d = Math.hypot(X_, Y_) / r; const up = Math.max(0, Z_ / r);
    const k = 1 + .013 * Math.sin(a * 9) * up * d + .012 * Math.sin(a * 2 + 1); p.setXYZ(i, X_ * k, Y_ * k, Z_ * .80 - (Z_ > 0 ? r * .11 * Math.exp(-((d / .22) ** 2)) : 0));
  }
  g.computeVertexNormals();
  const parts = [tinted(g, '#f08a1e'), tinted(new THREE.ConeGeometry(r * .17, r * .07, 5).rotateX(Math.PI / 2).translate(0, 0, top - r * .06), '#4d8a3f'), tinted(new THREE.CylinderGeometry(r * .035, r * .05, r * .26, 8).rotateX(Math.PI / 2).translate(0, 0, top + r * .06), '#6b5a34')];
  if (leaf) {
    const l = new THREE.PlaneGeometry(1, 2, 12, 2); const q = l.attributes.position;
    for (let i = 0; i < q.count; i++) { const t = q.getX(i) + .5; const v = q.getY(i); q.setXYZ(i, r * (.04 + 1.15 * t), r * .30 * v * Math.sin(Math.PI * Math.min(1, t * .95 + .03)) ** .8, top + r * (.14 + .30 * t - .42 * t * t + .10 * Math.abs(v))); }
    l.computeVertexNormals(); parts.push(tinted(l, '#3f9f5e'));
  }
  return parts.map((m) => m.rotateZ(turn).translate(x, y, r * .79)); // resting on the table
};
// Home: an enamel mug of milk tea and two mandarins.
function home() {
  const R = .041; const NAVY = '#27538f'; const RED = '#cc2a1c'; const WHITE = '#f4f1e6';
  const mug = [
    lathe([[0, 0], [.036, 0], [.0395, .0016], [R, .005], [R, .077]], WHITE), lathe([[.0393, .077], [.0391, .006]], '#e9e3d0'),
    lathe([[.0391, .0762], [.0396, .0792], [.0415, .0804], [.0432, .0790], [.0430, .0766], [.0410, .0757]], NAVY),
    lathe([[.0392, .0662], [0, .0663]], '#b3652f'), lathe([[.0392, .0664], [.0372, .0665]], '#cf8a4e'),
    lathe([[R, .0098], [.0417, .0116], [R, .0134]], NAVY), lathe([[R, .0156], [.0415, .0163], [R, .0170]], NAVY)
  ];
  for (const [x, y, a, w, h] of [[-.004, .004, .5, .017, .0045], [.012, -.012, -.4, .011, .003], [-.016, -.014, 1.1, .008, .0026]]) mug.push(tinted(new THREE.CircleGeometry(1, 28).scale(w, h, 1).rotateZ(a).translate(x, y, .0666), '#cf8a4e'));
  const handle = new THREE.CatmullRomCurve3([[.039, .067], [.056, .0685], [.066, .054], [.061, .033], [.039, .023]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
  mug.push(tinted(new THREE.TubeGeometry(handle, 32, .0050, 14), NAVY).rotateZ(-.42));
  // Things laid on the mug's round side: angle from the front, height, half width and half height.
  const onSide = (angle, z, w, h, color) => {
    const g = new THREE.PlaneGeometry(2 * w, 2 * h, Math.max(1, Math.ceil(w / .0015)), 1); const p = g.attributes.position; const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const a = angle + p.getX(i) / R; n.setXYZ(i, Math.sin(a), -Math.cos(a), 0); p.setXYZ(i, Math.sin(a) * (R + .0004), -Math.cos(a) * (R + .0004), z + p.getY(i)); }
    mug.push(tinted(g, color));
  };
  // 囍
  for (const side of [-1, 1]) {
    const c = .10 + side * .165; const bar = (x, z, w, h) => onSide(c + x / R, .0415 + z, w / 2, h / 2, RED);
    bar(0, .0125, .0115, .0018); bar(0, .0122, .0018, .0064); bar(0, .0092, .0086, .0016); bar(0, .0062, .0098, .0016); bar(0, .0018, .0098, .0016); bar(-.0041, .0040, .0016, .0044); bar(.0041, .0040, .0016, .0044);
    bar(-.0026, -.0012, .0016, .0030); bar(.0026, -.0012, .0016, .0030); bar(0, -.0068, .0098, .0016); bar(0, -.0120, .0098, .0016); bar(-.0041, -.0094, .0016, .0052); bar(.0041, -.0094, .0016, .0052);
  }
  onSide(.10, .0415 - .0034, .0136, .0009, RED);
  for (const [a, z, r] of [[-.62, .010, .0022], [.78, .0735, .0018], [.98, .020, .0015]]) onSide(a, z, r, r * .7, '#2d3242');
  return [...mug.map((g) => g.translate(-.232, .222, 0)), ...mandarin(.236, .232, .031, .5, true), ...mandarin(.299, .220, .029, 2, false)];
}


const at = (parts, x, y, z = 0, turn = 0, size = 1) => parts.map((g) => g.scale(size, size, size).rotateZ(turn).translate(x, y, z));
const disc = (r, z, color, sides = 40) => tinted(new THREE.CircleGeometry(r, sides).translate(0, 0, z), color);
const block = (w, h, d, color, round = .002) => tinted(new RoundedBoxGeometry(w, h, d, 3, round).translate(0, 0, d / 2), color);
const tube = (points, r, color, n = 28) => tinted(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), n, r, 10), color);
// A tube that changes its thickness, bent in the xz plane: points are [x, z, radius].
const horn = (points, color, n = 48, sides = 20) => {
  const line = new THREE.CatmullRomCurve3(points.map(([x, z, r]) => new THREE.Vector3(x, z, r))); const position = []; const normal = []; const index = [];
  for (let i = 0; i <= n; i++) {
    const p = line.getPoint(i / n); const d = line.getTangent(i / n); const l = Math.hypot(d.x, d.y);
    for (let k = 0; k <= sides; k++) { const b = k / sides * Math.PI * 2; const u = Math.cos(b); const v = Math.sin(b); const q = [-d.y / l * u, v, d.x / l * u]; position.push(p.x + q[0] * p.z, q[1] * p.z, p.y + q[2] * p.z); normal.push(...q); }
    if (i < n) for (let k = 0; k < sides; k++) { const c = i * (sides + 1) + k; const e = c + sides + 1; index.push(c, e, c + 1, c + 1, e, e + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(position.length / 3 * 2), 2)); g.setIndex(index); return tinted(g, color);
};
const blob = (r, sx, sy, sz, color, detail = 28) => tinted(new THREE.SphereGeometry(r, detail, detail / 2 | 0).rotateX(Math.PI / 2).scale(sx, sy, sz), color);
const flat = (points, z, color) => tinted(new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))).translate(0, 0, z), color);

// The cafe: milk tea in a thick white cup, and a pineapple bun with a slab of butter.
function cafe() {
  const WHITE = '#f6f6f1'; const GREEN = '#2f8f68';
  const cup = [
    lathe([[0, .002], [.030, .002], [.056, .0095], [.0655, .0145], [.0645, .0162], [.0555, .0118], [.0385, .0062], [0, .0060]], WHITE), lathe([[.0590, .0139], [.0615, .0151]], GREEN),
    lathe([[.0385, .0064], [.0230, .0063]], '#b9c6c2'), lathe([[.0258, .0062], [.0258, .0072], [.0240, .0074]], '#2c4a3f'), // the dark under it, and the line where it stands
    lathe([[.0245, .0062], [.0245, .0120], [.0300, .0150], [.0362, .0240], [.0388, .0380], [.0396, .0570], [.0388, .0588], [.0362, .0586], [.0350, .0530]], WHITE),
    lathe([[.0390, .0445], [.0395, .0490]], GREEN), lathe([[.0389, .0412], [.0391, .0424]], GREEN),
    disc(.0354, .0535, '#b9794a'), tinted(new THREE.CircleGeometry(1, 28).scale(.014, .0040, 1).rotateZ(.5).translate(-.006, .012, .0538), '#d3a072'), tinted(new THREE.CircleGeometry(1, 28).scale(.007, .0024, 1).rotateZ(.5).translate(.012, .004, .0538), '#d3a072'),
    tube([[.0360, 0, .0500], [.0500, 0, .0530], [.0600, 0, .0470], [.0600, 0, .0350], [.0500, 0, .0260], [.0345, 0, .0240]], .0040, WHITE, 40)
  ];
  const STEEL = '#c9d1d3'; const spoon = [ // it lies along the front of the saucer
    blob(.0100, 1.35, .88, .30, STEEL).translate(-.030, 0, .0010), tinted(new THREE.SphereGeometry(.0078, 28, 14).rotateX(Math.PI / 2).scale(1.35, .84, .10).translate(-.0305, 0, .0036), '#9aa6aa'),
    tinted(new THREE.CylinderGeometry(.0030, .0015, .056, 14).rotateZ(-Math.PI / 2).scale(1, 1, .5).translate(.010, 0, .0016), STEEL), blob(.0034, 1.5, 1, .5, STEEL).translate(.038, 0, .0016)
  ].map((g) => g.rotateY(-.03).rotateZ(.10).translate(.007, -.0492, .0148));
  const bun = blob(.042, 1.06, 1, .62, '#d98b35', 48).translate(0, 0, .022); const crust = [];
  const dome = (x, y) => .022 + .042 * .62 * Math.sqrt(Math.max(0, 1 - (x / .0445) ** 2 - (y / .042) ** 2));
  for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) {
    const x = (i + k) * .0088; const y = (k - i) * .0078; if (Math.hypot(x, y) > .031) continue; const n = new THREE.Vector3(x / .0445 ** 2, y / .042 ** 2, (dome(x, y) - .022) / .026 ** 2).normalize();
    const w = .0066 + .0009 * Math.sin(i * 7 + k * 3); crust.push(tinted(new RoundedBoxGeometry(w * 1.42, w * 1.42, .0040, 2, .0016).rotateZ(Math.PI / 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)).translate(x, y, dome(x, y)), (i * 3 + k) % 4 ? '#f3c04e' : '#f7d06c'));
  }
  const plate = [lathe([[0, .002], [.040, .002], [.062, .0085], [.0655, .0105], [.0640, .0120], [.058, .0100], [.040, .0050], [0, .0050]], WHITE), lathe([[.0590, .0104], [.0615, .0114]], GREEN)];
  return [...at(cup, -.245, .238, 0, -.22, 1.05), ...at(spoon, -.245, .238, 0, 0, 1.05), ...at(plate, .255, .238), ...at([bun, ...crust, block(.046, .020, .0075, '#fbe79a', .0025).rotateZ(.25).translate(-.006, -.0385, .0135)], .255, .240, .003, .2)];
}
// The mahjong table: a blue and white teapot with two cups, and a dish of peanuts.
function parlor() {
  const WHITE = '#eff2ee'; const BLUE = '#2a5599'; const mouth = (r, color) => tinted(new THREE.CircleGeometry(r, 24).rotateY(-.98).translate(-.0863, 0, .0679), color);
  const pot = [
    lathe([[0, 0], [.024, 0], [.026, .003], [.044, .018], [.050, .036], [.043, .054], [.026, .064], [.023, .066]], WHITE), lathe([[.0502, .0325], [.0510, .0365], [.0498, .0405]], BLUE), lathe([[.0345, .0105], [.0385, .0130]], BLUE),
    lathe([[.0265, .0645], [.0255, .0680], [.015, .0735], [.004, .0755], [0, .0755]], WHITE), lathe([[.0270, .0640], [.0278, .0660], [.0262, .0682]], BLUE), blob(.0068, 1, 1, .9, BLUE).translate(0, 0, .0805),
    horn([[-.036, .021, .0165], [-.048, .025, .0125], [-.059, .034, .0088], [-.067, .047, .0066], [-.075, .059, .0056], [-.085, .067, .0053]], WHITE), horn([[-.0835, .0661, .0057], [-.0860, .0677, .0058]], BLUE, 4), mouth(.0046, '#1d2f52'),
    horn([[.038, .0555, .0056], [.053, .0635, .0052], [.069, .0600, .0048], [.077, .0460, .0046], [.071, .0300, .0045], [.057, .0205, .0046], [.040, .0175, .0050]], BLUE)
  ];
  // Plum blossoms painted on the round side: flat, a little proud of it.
  const wide = (z) => { const p = [[.026, .003], [.044, .018], [.050, .036], [.043, .054], [.026, .064]]; const i = Math.max(1, p.findIndex(([, h]) => h >= z)); const k = (z - p[i - 1][1]) / (p[i][1] - p[i - 1][1]); return p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k + .0005; };
  const spot = (a, z, u, v, w, h, turn, color) => { const g = new THREE.CircleGeometry(1, 20).scale(w, h, 1).rotateZ(turn).translate(u, v, 0); const p = g.attributes.position; const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const y = z + p.getY(i) * .9; const r = wide(y); const b = a + p.getX(i) / r; p.setXYZ(i, Math.sin(b) * r, -Math.cos(b) * r, y); n.setXYZ(i, Math.sin(b) * .94, -Math.cos(b) * .94, .34); } pot.push(tinted(g, color)); };
  for (const [a, z, turn, k] of [[-.62, .0465, .2, .9], [.22, .0475, .9, 1.1], [1.02, .0465, .5, .9]]) {
    for (const side of [-1, 1]) spot(a, z, side * .0088 * k, -.0022 * k, .0034 * k, .0013 * k, side * -.5, BLUE);
    for (let i = 0; i < 5; i++) { const b = turn + i * Math.PI * .4; spot(a, z, Math.cos(b) * .0036 * k, Math.sin(b) * .0036 * k, .0023 * k, .0021 * k, b, BLUE); }
  }
  const cup = () => [lathe([[0, 0], [.010, 0], [.0115, .003], [.0185, .014], [.0205, .025], [.0190, .0252], [.0180, .020]], WHITE), lathe([[.0200, .0200], [.0210, .0222]], BLUE), disc(.0184, .0205, '#b9862f'), tinted(new THREE.CircleGeometry(1, 20).scale(.007, .0022, 1).rotateZ(.5).translate(-.003, .005, .0207), '#dcb25a')];
  const nut = (x, y, z, a, long) => at([blob(.0062, 1, .92, .85, '#e6bd7c', 16).translate(-.0052, 0, 0), blob(.0066, 1, .92, .85, '#e6bd7c', 16).translate(.0055, 0, 0), blob(.0046, 1.2, 1, .85, '#c08d49', 12)], x, y, z, a, long);
  const dish = [lathe([[0, .001], [.030, .001], [.034, .004], [.056, .017], [.0545, .0185], [.034, .0075], [0, .0070]], '#c8402f'), lathe([[.0535, .0172], [.0565, .0178]], '#e9b85a')]; let z = 3; const random = () => (z = z * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 24; i++) { const a = i * 2.4; const q = Math.sqrt(i / 24) * .037; dish.push(...nut(Math.cos(a) * q, Math.sin(a) * q, .013 + (.037 - q) * .35, random() * 6, .92)); }
  return [...at(pot, -.252, .240, 0, .22, .95), ...at(cup(), -.160, .234), ...at(dish, .262, .252), ...nut(.175, .236, .0053, .6, 1), ...nut(.196, .262, .0053, 2.2, 1)];
}
// The rooftop on a summer evening: orange soda with a straw, a palm-leaf fan and slices of watermelon.
function rooftop() {
  const GLASS = '#e8742a'; const bottle = [
    lathe([[0, 0], [.0225, 0], [.0245, .003], [.0245, .050], [.0225, .058], [.0245, .066], [.0235, .082]], GLASS), lathe([[.0235, .082], [.0150, .104], [.0118, .120]], '#cfe3d6'), lathe([[.0118, .120], [.0135, .1215], [.0135, .1275], [.0115, .1285], [.0095, .1270]], '#e6f1e6'), disc(.0100, .1262, '#8c4a2a'),
    lathe([[.0249, .028], [.0253, .030], [.0253, .047], [.0249, .049]], '#fff3d6'), lathe([[.0254, .0325], [.0257, .0335], [.0257, .0360], [.0254, .0370]], '#d23b2c'), lathe([[.0254, .0410], [.0257, .0420], [.0257, .0440], [.0254, .0450]], '#d23b2c'),
    tube([[.002, 0, .110], [.004, 0, .135], [.010, 0, .158]], .0026, '#fbf5e4', 12), tube([[.010, 0, .158], [.013, 0, .164], [.026, 0, .170]], .0026, '#e0483a', 12)
  ];
  // The leaf is a broad heart: every pleat starts at the foot of the leaf, where the stalk comes in, and a woven band goes round the edge.
  const fan = []; const N = 47; const REACH = 2.72; const foot = .020; // the pleats meet a little above the end of the stalk
  const reach = (t) => { const k = Math.abs(t); return .104 * (1 - .20 * Math.sin(Math.min(k, 1.75) / 1.75 * Math.PI / 2) ** 2) * (k < 1.35 ? 1 : 1 - .50 * ((k - 1.35) / (REACH - 1.35)) ** 1.35); };
  const spot = (t, k, z) => [Math.sin(t) * reach(t) * k, foot * (1 - k) + Math.cos(t) * reach(t) * k, z];
  const pleat = (from, to, low, color, z) => { const g = new THREE.BufferGeometry(); const [a, b, c, d] = [spot(from, low, z), spot(from, 1, z), spot(to, 1, z), spot(to, low, z)]; g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...c, ...b, ...a, ...d, ...c], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 18 }, (_, k) => k % 3 === 2 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); fan.push(tinted(g, color)); };
  for (let i = 0; i < N; i++) { const t = (k) => ((i + k) / N * 2 - 1) * REACH; pleat(t(0), t(.62), .02, i % 3 ? '#eadfb6' : '#e4d5a4', .0045); pleat(t(.62), t(1), .02, '#d2be86', .0045); pleat(t(.56), t(.68), .10, '#a98d55', .0047); }
  const rim = [[0, foot - .004, .0048], ...Array.from({ length: 81 }, (_, i) => spot((i / 40 - 1) * REACH, 1, .0048)), [0, foot - .004, .0048]]; fan.push(tube(rim, .0021, '#b98f4f', 220));
  for (let i = 0; i < 52; i++) { const t = ((i + .5) / 26 - 1) * REACH; const [x, y] = spot(t, 1, 0); const [u, v] = spot(t + .01, 1, 0); fan.push(blob(.0024, .50, 1.15, 1.08, '#8f6632', 8).rotateZ(Math.atan2(v - y, u - x)).translate(x, y, .0048)); } // the stitches
  fan.push(tube([[0, .066, .0040], [0, .040, .0052], [0, .012, .0066], [0, -.030, .0062], [.001, -.084, .0052]], .0036, '#c49a58', 30), tube([[.001, -.070, .0055], [.001, -.084, .0052]], .0044, '#b5372b', 8));
  // A wedge of watermelon lying flat, its tip at the middle and its rind toward the player.
  const slice = () => { const parts = []; const R = .074; const T = .015; const H = .44;
    const wedge = (r, color, grow) => { const p = [new THREE.Vector2(0, grow / Math.sin(H))]; for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + (i / 10 - 1) * (H + grow / r); p.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); } parts.push(tinted(new THREE.ExtrudeGeometry(new THREE.Shape(p), { depth: T + grow, bevelEnabled: false, curveSegments: 1 }), color)); };
    wedge(R, '#2f7d46', 0); wedge(R - .0038, '#eef2cf', .0007); wedge(R - .0080, '#e8463f', .0014); for (const [x, y] of [[-.001, -.024], [-.008, -.040], [.009, -.043], [-.016, -.055], [.001, -.057], [.018, -.054]]) parts.push(blob(.0024, .75, 1.35, .5, '#2b1d1c', 10).rotateZ(Math.atan2(x, -y)).translate(x, y, T + .0014)); return parts; };
  const plate = [lathe([[0, .001], [.058, .001], [.082, .008], [.0805, .0098], [.058, .0045], [0, .0045]], '#dfe9ec'), lathe([[.0765, .0086], [.0790, .0096]], '#3f78a8')];
  return [...at(bottle, -.150, .232, 0, .4, .92), ...at(fan, -.262, .212, 0, .40, 1), ...at(plate, .262, .250), ...at(slice(), .255, .287, .0072, -.56), ...at(slice(), .271, .290, .0072, .60)];
}
const SETS = { home, cafe, parlor, rooftop }; const made = {};
export const propsOf = (name) => (made[name] ??= mergeGeometries(SETS[name]()));
