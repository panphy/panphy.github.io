// The ship as a real 3D model for the ending film: a low-poly mesh built to match the game's
// sprite (white fuselage, glass canopy, red swept wings with gold tips, the engine at the tail),
// drawn by a tiny software renderer at the field's own resolution so it stays pixel art: flat
// shading from one light, quantized to the game's palette with ordered dithering, a z-buffer,
// and a one-pixel ink outline around the silhouette.
//
// Model space: x right, y up, z forward (the nose), about 2 units long and 1.6 across the wings. Camera
// space is the same with the camera at the origin looking along +z; a point lands on screen at
// (cx + x * f / z, cy - y * f / z).
import { W, H, PAL } from './art.js?v=20261129-ship3d';

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const NEAR = 0.2; // triangles with a corner closer than this are left out

// Shading ramps, dark to light, for each material.
const RAMPS = {
  body: ['#2b2f52', '#3b4459', PAL.slate, PAL.steel, PAL.pale, PAL.white],
  hull: ['#3d1114', '#5a1a1e', PAL.hullDark, '#c2412f', PAL.hull, '#f2876a', '#ffc2a8'],
  glass: ['#0e1630', '#14203a', '#27466b', '#2f8fae', PAL.glass, PAL.glassHi],
  gold: ['#5e3a0c', '#8a5a14', '#c98a2a', PAL.amber, PAL.gold, '#fff1c2'],
  metal: ['#0d0b1a', '#1f2433', '#2b2f52', '#3b4459', PAL.slate],
  engine: ['#d9542b', PAL.amber, PAL.gold, '#fff1c2', PAL.white], // glows: lit from inside
};

function hexToAbgr(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (255 << 24 | (n & 255) << 16 | ((n >> 8) & 255) << 8 | (n >> 16) & 255) >>> 0;
}
const PACKED = Object.fromEntries(Object.entries(RAMPS).map(([k, list]) => [k, list.map(hexToAbgr)]));
const INK = hexToAbgr(PAL.ink);

/* -----------------------------------------------------------
 * The mesh.
 * ----------------------------------------------------------- */
function buildMesh() {
  const tris = [];
  const tri = (a, b, c, mat) => tris.push({ a, b, c, mat });
  const quad = (a, b, c, d, mat) => { tri(a, b, c, mat); tri(a, c, d, mat); };

  // Fuselage: eight-sided rings along the length, closed by a point at the nose.
  const SIDES = 8;
  const stations = [ // [z, half-width, half-height, centre height]
    [0.78, 0.11, 0.1, 0], [0.4, 0.19, 0.16, 0.01], [-0.1, 0.24, 0.18, 0.01],
    [-0.6, 0.24, 0.17, 0], [-0.9, 0.19, 0.14, 0],
  ];
  const ring = ([z, w, h, c]) => Array.from({ length: SIDES }, (_, k) => {
    const a = (k / SIDES) * Math.PI * 2;
    return [Math.cos(a) * w, c + Math.sin(a) * h, z];
  });
  const rings = stations.map(ring);
  const nose = [0, 0, 1.08];
  for (let k = 0; k < SIDES; k += 1) tri(nose, rings[0][k], rings[0][(k + 1) % SIDES], 'body');
  for (let i = 0; i + 1 < rings.length; i += 1) {
    for (let k = 0; k < SIDES; k += 1) {
      const k2 = (k + 1) % SIDES;
      quad(rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k], 'body');
    }
  }
  // The tail: a dark cap with the glowing nozzle set into it.
  const tail = rings[rings.length - 1];
  const tailCentre = [0, 0, -0.9];
  for (let k = 0; k < SIDES; k += 1) tri(tailCentre, tail[k], tail[(k + 1) % SIDES], 'metal');
  const nozzle = Array.from({ length: SIDES }, (_, k) => {
    const a = (k / SIDES) * Math.PI * 2;
    return [Math.cos(a) * 0.11, Math.sin(a) * 0.09, -0.93];
  });
  const nozzleCentre = [0, 0, -0.94];
  for (let k = 0; k < SIDES; k += 1) tri(nozzleCentre, nozzle[k], nozzle[(k + 1) % SIDES], 'engine');

  // Canopy: a glass bubble on the spine, half-ellipse sections between two points.
  const canopy = [[0.42, 0.075, 0.07], [0.22, 0.1, 0.11], [0.0, 0.1, 0.1], [-0.18, 0.07, 0.06]];
  const top = (z) => 0.15 + 0.02 * (z > 0 ? 0 : 1);
  const arcs = canopy.map(([z, w, h]) => Array.from({ length: 5 }, (_, k) => {
    const a = (k / 4) * Math.PI;
    return [Math.cos(a) * w, top(z) + Math.sin(a) * h, z];
  }));
  const front = [0, 0.15, 0.6];
  const back = [0, 0.17, -0.3];
  for (let k = 0; k < 4; k += 1) tri(front, arcs[0][k], arcs[0][k + 1], 'glass');
  for (let i = 0; i + 1 < arcs.length; i += 1) {
    for (let k = 0; k < 4; k += 1) quad(arcs[i][k], arcs[i][k + 1], arcs[i + 1][k + 1], arcs[i + 1][k], 'glass');
  }
  for (let k = 0; k < 4; k += 1) tri(back, arcs[arcs.length - 1][k], arcs[arcs.length - 1][k + 1], 'glass');

  // A slab: a flat outline (x, z) with a top and bottom face and walls; `lift` raises the outer
  // end for a little dihedral.
  function slab(outline, mat, thick = 0.035, lift = 0.07) {
    const y = (x) => Math.abs(x) * lift;
    const topV = outline.map(([x, z]) => [x, y(x) + thick, z]);
    const botV = outline.map(([x, z]) => [x, y(x) - thick, z]);
    for (let k = 1; k + 1 < outline.length; k += 1) {
      tri(topV[0], topV[k], topV[k + 1], mat);
      tri(botV[0], botV[k], botV[k + 1], mat);
    }
    for (let k = 0; k < outline.length; k += 1) {
      const k2 = (k + 1) % outline.length;
      quad(topV[k], topV[k2], botV[k2], botV[k], mat);
    }
  }
  for (const side of [1, -1]) {
    // Swept wing from the fuselage out to the tip, then the gold tip itself.
    slab([[0.18 * side, 0.12], [0.7 * side, -0.48], [0.7 * side, -0.82], [0.18 * side, -0.8]], 'hull');
    slab([[0.7 * side, -0.48], [0.8 * side, -0.58], [0.8 * side, -0.88], [0.7 * side, -0.82]], 'gold');
  }
  return tris;
}

/* -----------------------------------------------------------
 * The renderer.
 * ----------------------------------------------------------- */
export function createShip3D() {
  const mesh = buildMesh();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  const image = g.createImageData(W, H);
  const pixels = new Uint32Array(image.data.buffer);
  const depth = new Float32Array(W * H);
  // Light from the upper left and a little in front.
  const light = (() => {
    const v = [-0.45, 0.75, -0.5];
    const n = Math.hypot(...v);
    return v.map((c) => c / n);
  })();

  // Rotates a model point by roll (about z), pitch (about x, nose up) and yaw (about y, nose
  // right), in that order, then moves it to `at`, scaled by `size`.
  function placer({ at, yaw = 0, pitch = 0, roll = 0, size = 1 }) {
    const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
    const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
    const [cyw, syw] = [Math.cos(yaw), Math.sin(yaw)];
    return ([x, y, z]) => {
      let x1 = x * cr - y * sr;
      let y1 = x * sr + y * cr;
      let z1 = z;
      const y2 = y1 * cp + z1 * sp;
      const z2 = -y1 * sp + z1 * cp;
      y1 = y2;
      z1 = z2;
      const x3 = x1 * cyw + z1 * syw;
      const z3 = -x1 * syw + z1 * cyw;
      x1 = x3;
      return [at[0] + x1 * size, at[1] + y1 * size, at[2] + z3 * size];
    };
  }

  // Draws the ship. opts: at [x, y, z] in camera space, yaw, pitch, roll, size, f (focal
  // length), cx, cy (screen centre), clip [top, bottom] rows. Returns the engine's screen
  // position and how big a unit is there, or null when the engine faces away.
  function draw(ctx, { f, cx, cy, clip = [0, H], ...pose }) {
    const place = placer(pose);
    let minX = W;
    let minY = H;
    let maxX = -1;
    let maxY = -1;
    const shaded = [];
    for (const t of mesh) {
      const a = place(t.a);
      const b = place(t.b);
      const c = place(t.c);
      if (a[2] < NEAR || b[2] < NEAR || c[2] < NEAR) continue;
      // Normal, turned toward the camera: the mesh is closed, so the faces that can be seen
      // are the ones facing it, and this needs no care over winding.
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const len = Math.hypot(...n) || 1;
      n = n.map((k) => k / len);
      const centre = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
      if (n[0] * centre[0] + n[1] * centre[1] + n[2] * centre[2] > 0) n = n.map((k) => -k);
      const lit = t.mat === 'engine'
        ? 0.75
        : 0.12 + 0.88 * Math.max(0, n[0] * light[0] + n[1] * light[1] + n[2] * light[2]);
      const pts = [a, b, c].map(([x, y, z]) => [cx + (x * f) / z, cy - (y * f) / z, 1 / z]);
      shaded.push({ pts, ramp: PACKED[t.mat], lit });
      for (const [x, y] of pts) {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      }
    }
    // The area to draw, with a pixel to spare for the outline.
    const x0 = Math.max(0, Math.floor(minX) - 1);
    const y0 = Math.max(clip[0], Math.floor(minY) - 1);
    const x1 = Math.min(W - 1, Math.ceil(maxX) + 1);
    const y1 = Math.min(clip[1] - 1, Math.ceil(maxY) + 1);
    if (x1 < x0 || y1 < y0) return engine();
    for (let y = y0; y <= y1; y += 1) {
      pixels.fill(0, y * W + x0, y * W + x1 + 1);
      depth.fill(0, y * W + x0, y * W + x1 + 1);
    }
    for (const { pts, ramp, lit } of shaded) fill(pts, ramp, lit, x0, y0, x1, y1);
    // Ink outline: every empty pixel beside the ship.
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const i = y * W + x;
        if (pixels[i] && pixels[i] !== INK) continue;
        if ((x > x0 && pixels[i - 1] && pixels[i - 1] !== INK) || (x < x1 && pixels[i + 1] && pixels[i + 1] !== INK)
          || (y > y0 && pixels[i - W] && pixels[i - W] !== INK) || (y < y1 && pixels[i + W] && pixels[i + W] !== INK)) {
          pixels[i] = INK;
          depth[i] = -1; // marks an outline pixel, so its neighbours don't spread it
        }
      }
    }
    g.putImageData(image, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    ctx.drawImage(canvas, x0, y0, x1 - x0 + 1, y1 - y0 + 1, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    return engine();

    function engine() {
      // The nozzle shows when the tail is turned toward the camera.
      const p = place([0, 0, -0.97]);
      const q = place([0, 0, -0.6]);
      if (p[2] < NEAR) return null;
      const back = [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
      if (back[0] * p[0] + back[1] * p[1] + back[2] * p[2] > 0) return null;
      const unit = (f * (pose.size || 1)) / p[2];
      return { x: cx + (p[0] * f) / p[2], y: cy - (p[1] * f) / p[2], unit };
    }
  }

  // Fills one triangle into the buffer, testing depth by 1/z (larger is nearer).
  function fill(pts, ramp, lit, x0, y0, x1, y1) {
    const [[ax, ay, az], [bx, by, bz], [qx, qy, qz]] = pts;
    const area = (bx - ax) * (qy - ay) - (by - ay) * (qx - ax);
    if (Math.abs(area) < 1e-6) return;
    const left = Math.max(x0, Math.floor(Math.min(ax, bx, qx)));
    const right = Math.min(x1, Math.ceil(Math.max(ax, bx, qx)));
    const topRow = Math.max(y0, Math.floor(Math.min(ay, by, qy)));
    const bottom = Math.min(y1, Math.ceil(Math.max(ay, by, qy)));
    const steps = ramp.length - 1;
    for (let y = topRow; y <= bottom; y += 1) {
      const py = y + 0.5;
      for (let x = left; x <= right; x += 1) {
        const px = x + 0.5;
        const w0 = ((bx - px) * (qy - py) - (by - py) * (qx - px)) / area;
        const w1 = ((qx - px) * (ay - py) - (qy - py) * (ax - px)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const iz = w0 * az + w1 * bz + w2 * qz;
        const i = y * W + x;
        if (iz <= depth[i]) continue;
        depth[i] = iz;
        const v = lit * steps;
        const k = Math.min(steps, Math.floor(v) + ((v % 1) > BAYER4[(y & 3) * 4 + (x & 3)] ? 1 : 0));
        pixels[i] = ramp[k];
      }
    }
  }

  return { draw };
}
