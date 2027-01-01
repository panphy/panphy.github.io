/* Where every tile goes for what one player sees (game.js, view). Distances on the table are in meters; the
   player's own tiles are placed on the screen, in base pixels (844 across). */
import { Quaternion, Vector3 } from 'three';
import { settle } from './settle.js';
import { PLACES, THROWN } from './scatter.js';
import { TILE } from './table3d.js';
import { opening, wallStart } from './open.js';
import { kindOf } from './tiles.js';

const Z = new Vector3(0, 0, 1); const X = new Vector3(1, 0, 0); const Y = new Vector3(0, 1, 0);
const about = (axis, angle) => new Quaternion().setFromAxisAngle(axis, angle);
const UP = about(X, Math.PI / 2); const OVER = about(Y, Math.PI);
export const HAND = { w: 48.5, y: 43, gap: 10, right: 792 }; // y: up from the bottom of the screen to the middle of a tile

// Places 0 to 3 round the table: 0 the player, 1 to the right, 2 opposite, 3 to the left.
const TURN = [0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => about(Z, a));
// Discards are thrown into the middle, at any angle and in no order. A tile keeps its place while it lies there. The pile grows
// from the middle outwards, each tile a little toward whoever threw it.
const LEAN = [[0, -.35], [.35, 0], [0, .35], [-.35, 0]]; // in parts of the way to the walls
const RAISED = 1.12; // the latest is held just above the others, and a little larger, until the next one lands
let places = PLACES; let size = THROWN; // the same places, moved apart on a deeper table
let thrown = new Map(); // tile → place in PLACES
export const pile = { get: () => [...thrown], set: (list) => { thrown = new Map(Array.isArray(list) ? list : []); }, clear: () => { thrown = new Map(); } };
// The middle is that of the square the four walls make, whether they still stand or not, and tiles stay inside it while there is room.
let felt = { x: .17, low: -.03, high: .11 }; let hidden = new Set(); // hidden: the places behind the player's own portrait
function reach([x, y], at) { // how far from the middle, a little less toward whoever throws
  const u = x / felt.x; const v = (y - (felt.low + felt.high) / 2) / ((felt.high - felt.low) / 2); const outside = Math.max(Math.abs(u) - .94, Math.abs(v) - .94, 0);
  return Math.hypot(u - LEAN[at][0], v - LEAN[at][1]) + Math.random() * .3 + (outside ? 2 + outside : 0);
}
const inTheWay = ([x, y]) => standing.some(({ p, s, side }) => { // of a wall, or behind it
  const [along, beyond] = [[x - p.x, p.y - y], [y - p.y, x - p.x], [x - p.x, y - p.y], [y - p.y, p.x - x]][side];
  return (beyond > 0 && Math.abs(along) < .02) || Math.hypot(x - p.x, y - p.y) < TILE.h * (s + size * RAISED) * .62;
});
function placeOf(tile, at) {
  if (thrown.has(tile)) return thrown.get(tile);
  const taken = new Set(thrown.values()); let best = 0; let least = Infinity;
  places.forEach((place, i) => {
    if (taken.has(i)) return;
    const far = reach(place, at) + (hidden.has(i) ? 10 : 0) + (inTheWay(place) ? 20 : 0);
    if (far < least) { least = far; best = i; }
  });
  thrown.set(tile, best);
  return best;
}
// A taller screen has a deeper table (table.deep, in meters): the others sit farther out, and their tiles and the discards are larger.
const larger = (deep) => 1 + Math.min(.32, deep * .6);
// The others' hands with their exposed sets first; gap is a part of a step. The side rows follow the sides of the screen, so they
// close in a little toward the player, and their tiles turn with the row so that they stand edge to edge.
const ROW = { far: .1310, near: -.1441, out: [366.7, 399.8] }; // on a phone: from where to where, and how far out on the screen
function racks(table) {
  const { deep } = table; const g = larger(deep); const long = ROW.far - ROW.near; const far = ROW.far + deep - (deep - long * (g - 1)) * .5;
  const near = far - long * g; const middle = table.project(new Vector3(0, 0, 0)).x; const wider = (g - 1) * 14;
  const at = (y, out) => (out - wider) / (table.project(new Vector3(1e-3, y, 0)).x - middle) * 1e-3;
  const x = at(far, ROW.out[0]); const close = Math.atan2(x - at(near, ROW.out[1]), far - near); const step = [.0207 * g * Math.sin(close), -.0207 * g * Math.cos(close)];
  return [null,
    { s: .68 * g, x, y: far, step: [-step[0], step[1]], gap: .19, turn: -close },
    { s: .75 * g, x: .1300 * g, y: .1560 + deep, step: [-.0232 * g, 0], gap: .2, turn: 0 },
    { s: .68 * g, x: -x, y: far, step, gap: .19, turn: close }];
}
export const PILE = () => ({ p: new Vector3(0, .062 + depth / 2, .02), q: OVER.clone(), s: .5 });

export const clearing = () => [-felt.x, felt.x, felt.low, felt.high]; // the bare felt between the walls

// Washing: a heap wider than the pile of discards, and then the four walls.
export const HEAP = { s: .66, box: [-.29, .29, -.115, .195] }; export const WALLS = []; // filled by setUp
export const heapPose = (t, i) => ({ // up: 1 face up, 0 face down, turning over between
  p: new Vector3(t.x, t.y, TILE.d * HEAP.s / 2 + Math.sin(Math.PI * t.up) * .013 + i * 2e-6), q: about(Z, t.a).multiply(about(Y, Math.PI * (1 - t.up))), s: HEAP.s, face: kindOf(i)
});
// The four wind tiles drawn for seats, large: in a ring in the middle, turned by `angle`, or `taken` to the seat each is in front of.
export function windPose(seat, kind, { angle = 0, taken = false, up = 0 } = {}) {
  const s = HEAP.s * 1.7; const [left, right, low, high] = clearing(); const way = angle + (seat - 1) * Math.PI / 2; const wall = wallStart(seat);
  const at = taken ? WALLS[wall + 16].p.clone().add(WALLS[wall + 18].p).divideScalar(2) : new Vector3((left + right) / 2 + Math.cos(way) * TILE.h * s * .95, (low + high) / 2 + Math.sin(way) * TILE.h * s * .95, 0);
  return { p: at.setZ(TILE.d * s / 2), q: about(Z, taken ? 0 : angle).multiply(about(Y, Math.PI * (1 - up))), s, face: kind };
}
let depth = null;
export function setUp(table) { // for a table this deep
  const { deep } = table; const { slots, square } = walls(table); WALLS.splice(0, Infinity, ...slots);
  const low = Math.max(square.low, deep ? -.036 : -.03); felt = { ...square, low };
  if (deep !== depth) {
    depth = deep; const g = larger(deep); HEAP.s = .66 * g;
    const half = Math.min(.31 + deep, Math.max(.40 * g, .31)) / 2; HEAP.box.splice(2, 2, .04 + deep / 2 - half, .04 + deep / 2 + half); // in the middle, and no deeper than it needs to be
    places = PLACES; size = THROWN;
    if (deep) {
      const { x, y, turn } = racks(table)[1]; const edge = (at) => x + (y - at) * Math.tan(turn); // the row at the side
      const k = 1 + Math.min(.5, deep * .7); size = THROWN * k; const room = .0884 * k * k * 1.1; // what the pile needs
      const high = Math.min(.139 + deep, Math.max(square.high, low + room / (2 * (Math.min(edge(0), x) - .04))));
      const wide = Math.min(Math.max(square.x, room / (high - low) / 2), Math.min(edge(high), edge(low)) - .0117 * k);
      places = settle(PLACES.map(([px, py, a]) => ({ x: px / .268 * wide, y: low + (py + .026) / .165 * (high - low), a })), { w: TILE.w * size, h: TILE.h * size, box: [-wide, wide, low, high] }).t.map((p) => [p.x, p.y, p.a]);
    }
  }
  hidden = new Set(places.flatMap(([x, y], i) => { const at = table.project(new Vector3(x, y, 0)); return at.x < 150 && at.y > table.area.h - 158 ? [i] : []; }));
}

// The walls, two high and eighteen long, in the order tiles are drawn: from the right-hand end of the player's own wall, clockwise.
// The dice say where in that round the first tile is (open.js). Everyone pushes the right-hand end of their wall forward, and no tile lies quite straight.
function walls(table) {
  const [, right, , left] = racks(table); const { deep } = table; const g = right.s / .68; const gap = .0004;
  const a = Math.min(.062, .022 + deep * .33); const lean = about(Z, a);
  const sizeFor = (y) => Math.min(.68 * g, ((ROW.far + deep - y) / 17.6 - gap) / TILE.w, // as large as the others' tiles where there is room, with the corners apart
    (right.x - TILE.d * .34 * g - .033) / (TILE.w * 17 * (.5 + Math.sin(a)) + TILE.w / 2 + TILE.h));
  let near = -.05; while (near > -.10 && table.project(new Vector3(right.x * .85, near - .011, 0)).y < table.area.h - 82) near -= .001; // just clear of the player's own tiles
  const end = (y) => { const k = sizeFor(y); return table.project(new Vector3(-TILE.w * k * 9 - gap * 8.5, y - TILE.h * k / 2, 0)); };
  while (near < .02 && end(near).x < 215 && end(near).y > table.area.h - 131) near += .001; // and, where it is long enough to reach it, of the player's name
  const s = sizeFor(near);
  const pitch = TILE.w * s + gap; const long = pitch * 17; const swing = Math.sin(a) * long; const thick = TILE.h * s / 2;
  const close = TILE.d * .34 * g + thick + .004; const corner = long / 2 + TILE.w * s / 2 + thick + .014;
  const out = close + Math.max(0, Math.min(.048, right.x - close - swing - corner)); // from the hand at the side to its wall
  const across = .1560 + deep - TILE.h * .375 * g - thick - .024 * s - .010 - Math.min(.034, deep * .28);
  const level = new Vector3(1, 0, 0).applyQuaternion(lean);
  const atSide = (row, inward) => { const top = Math.max(row.y, near + long); const x = row.x + (top - row.y) * row.step[0] / row.step[1] + inward * (out + (inward < 0 ? swing : 0));
    return { from: new Vector3(x, top, 0), way: new Vector3(row.step[0], row.step[1], 0).normalize().applyQuaternion(lean), turn: about(Z, row.turn) }; };
  const flat = (y, end) => ({ from: new Vector3(end * long / 2, y, 0).addScaledVector(level, -(end + 1) / 2 * long), way: level, turn: new Quaternion() });
  const lines = [[0, flat(near, -1), true], [3, atSide(left, 1), true], [2, flat(across, 1), false], [1, atSide(right, -1), false]]; // side, line, and whether it is drawn from its far end
  const slots = lines.flatMap(([side, { from, way, turn }, back]) => Array.from({ length: 36 }, (_, i) => {
    const up = 1 - i % 2; const n = back ? 17 - (i >> 1) : i >> 1; const off = (m) => ((side * 36 + i) * m % 17) / 16 - .5; // the upper tile of each pair is taken first
    const p = from.clone().addScaledVector(way, n * pitch).addScaledVector(new Vector3(-way.y, way.x, 0), off(7) * .0028 * s).setZ(TILE.d * s * (.5 + up));
    return { side, up, p, q: about(Z, a + off(5) * .035).multiply(turn).multiply(TURN[side]).multiply(OVER), s, face: -1 };
  }));
  return { slots, square: { x: right.x - out - swing / 2 - thick, low: near + thick * 2, high: across + swing / 2 - thick - TILE.d * s } }; // square: the clear felt between them
}
// Where the tile stands that is the i-th to be drawn.
export const firstOf = (seen) => (seen.dice ? opening(seen.dice, seen.dealer).first : 0);
export const drawnAt = (seen, i) => WALLS[(firstOf(seen) + i) % WALLS.length];
// Tiles carried together from the walls to a place at the table, as they lay, held over `to`.
export function carried(slots, to, place) {
  const middle = slots.reduce((sum, { p }) => sum.add(p), new Vector3()).divideScalar(slots.length); const way = TURN[place].clone().multiply(TURN[slots[0].side].clone().invert());
  return slots.map(({ p, q, s }) => ({ p: p.clone().sub(middle).applyQuaternion(way).add(to), q: way.clone().multiply(q), s, face: -1 }));
}
// What still stands. Replacements for flowers and kongs come off the other end; `undone` counts those that have not been taken yet.
function wallOf(seen) {
  const left = seen.wallLeft ?? 0; const first = firstOf(seen);
  const back = seen.players.reduce((n, p) => n + p.flowers.length + p.melds.filter((m) => m.type === 'kong').length, 0) - (seen.undone ?? 0);
  const end = WALLS.length - back; const start = Math.max(0, end - left);
  return Array.from({ length: Math.max(0, end - start) }, (_, k) => { const i = start + k === end - 1 && end % 2 ? end : start + k; return { ...WALLS[(first + i) % WALLS.length], i }; }); // the last pair, too, loses its upper tile first
}
export const wallEnd = (end) => { const { i, side, up, ...pose } = (end === 'back' ? standing.at(-1) : standing[0]) ?? { ...PILE() }; return pose; }; // where the next tile is drawn from
let standing = [];
export function layout(seen, table, { lifted = null, reveal = false, peek = false } = {}) {
  const poses = new Map(); const rows = racks(table);
  standing = wallOf(seen); for (const { i, side, up, ...pose } of standing) poses.set(`w${i}`, pose);
  const place = (seat) => (seat - seen.seat + 4) % 4;
  const lying = new Set(seen.players.flatMap((p) => p.discards));
  for (const tile of thrown.keys()) if (!lying.has(tile)) thrown.delete(tile);
  const last = seen.last && seen.phase !== 'turn' ? seen.last.tile : seen.last && seen.players[seen.last.seat].discards.at(-1) === seen.last.tile ? seen.last.tile : null;
  seen.players.forEach((p, seat) => {
    const at = place(seat);
    p.discards.forEach((tile) => {
      const [x, y, turn] = places[placeOf(tile, at)];
      const over = tile === last;
      const s = over ? size * RAISED : size;
      poses.set(`t${tile}`, { p: new Vector3(x, y, TILE.d * (s / 2 + (over ? size * 1.02 : 0)) + tile * 1e-6), q: about(Z, turn), s, face: kindOf(tile), mark: over ? 1 : 0 });
    });
    if (at === 0) own(p); else rack(p, seat, at);
  });

  function rack(p, seat, at) {
    const r = rows[at]; let x = r.x; let y = r.y;
    const q = about(Z, r.turn).multiply(TURN[at]);
    const lay = (key, face, { up = 0, stand = false, back = false } = {}) => poses.set(key, {
      p: new Vector3(x, y, (stand ? TILE.h / 2 : TILE.d / 2 + up * TILE.d) * r.s),
      q: stand ? q.clone().multiply(UP) : back ? q.clone().multiply(OVER) : q.clone(), s: r.s, face
    });
    const step = (n = 1) => { x += r.step[0] * n; y += r.step[1] * n; };
    p.melds.forEach((m, i) => {
      m.tiles.slice(0, 3).forEach((tile, j) => {
        lay(tile === null ? `m${seat}-${i}-${j}` : `t${tile}`, tile === null ? -1 : kindOf(tile), { back: m.concealed && tile === null });
        if (m.type === 'kong' && j === 1) lay(m.tiles[3] === null ? `m${seat}-${i}-3` : `t${m.tiles[3]}`, m.tiles[3] === null ? -1 : kindOf(m.tiles[3]), { up: 1, back: m.tiles[3] === null });
        step();
      });
      step(r.gap);
    });
    const hand = p.hand ?? new Array(p.count).fill(null);
    hand.forEach((tile, i) => {
      if (seen.drawn === null && p.hand === null && p.count % 3 === 2 && i === p.count - 1) step(.3);
      lay(tile === null ? `h${seat}-${i}` : `t${tile}`, tile === null ? -1 : kindOf(tile), { stand: tile === null || !reveal });
      step();
    });
  }

  function own(p) {
    const w = HAND.w; const small = 34;
    const melds = p.melds.length * (small * 3 + 7); const n = p.hand.length;
    const drawn = p.hand.includes(seen.drawn) && n % 3 === 2 ? seen.drawn : null;
    const hand = drawn === null ? p.hand : [...p.hand.filter((t) => t !== drawn), drawn];
    const total = melds + n * w + (drawn === null ? 0 : HAND.gap);
    const right = table.area.w / 2 + 370;
    let x = Math.min(right - total, table.area.w / 2 + 14 - (melds + (n - (n % 3 === 2 ? 1 : 0)) * w) / 2);
    const y = table.area.h - HAND.y;
    p.melds.forEach((m) => {
      m.tiles.slice(0, 3).forEach((tile, j) => {
        poses.set(`t${tile}`, table.heldPose(x + small / 2, y + 9, small * .985, { face: kindOf(tile), flip: m.concealed }));
        if (m.type === 'kong' && j === 1) poses.set(`t${m.tiles[3]}`, table.heldPose(x + small / 2, y - 6, small, { face: kindOf(m.tiles[3]), near: .9 }));
        x += small;
      });
      x += 7;
    });
    const spots = [];
    hand.forEach((tile) => {
      if (tile === drawn) x += HAND.gap;
      const up = tile === lifted;
      poses.set(`t${tile}`, table.heldPose(x + w / 2, y - (up ? 13 : 0), w * .985, { face: kindOf(tile) }));
      spots.push({ tile, x, w });
      x += w;
    });
    poses.hand = spots;
  }
  return poses;
}
