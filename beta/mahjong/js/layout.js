/* Where every tile goes for what one player sees (game.js, view). Distances on the table are in meters; the
   player's own tiles are placed on the screen, in base pixels (844 across). */
import { Quaternion, Vector3 } from 'three';
import { settle } from './settle.js';
import { PLACES, THROWN } from './scatter.js';
import { TILE } from './table3d.js';
import { kindOf } from './tiles.js';

const Z = new Vector3(0, 0, 1); const X = new Vector3(1, 0, 0); const Y = new Vector3(0, 1, 0);
const about = (axis, angle) => new Quaternion().setFromAxisAngle(axis, angle);
const UP = about(X, Math.PI / 2); const OVER = about(Y, Math.PI);
export const HAND = { w: 48.5, y: 43, gap: 10, right: 792 }; // y: up from the bottom of the screen to the middle of a tile

// Places 0 to 3 round the table: 0 the player, 1 to the right, 2 opposite, 3 to the left.
const TURN = [0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => about(Z, a));
// Discards are thrown into the middle, at any angle and in no order. A tile keeps its place while it lies there. The pile grows
// from the middle outwards, each tile a little toward whoever threw it.
const LEAN = [[0, -.05], [.09, 0], [0, .05], [-.09, 0]];
let places = PLACES; let size = THROWN; // the same places, moved apart on a deeper table
let thrown = new Map(); // tile → place in PLACES
export const pile = { get: () => [...thrown], set: (list) => { thrown = new Map(Array.isArray(list) ? list : []); }, clear: () => { thrown = new Map(); } };
function placeOf(tile, at) {
  if (thrown.has(tile)) return thrown.get(tile);
  const taken = new Set(thrown.values()); let best = 0; let least = Infinity;
  PLACES.forEach(([x, y], i) => {
    const far = Math.hypot((x - LEAN[at][0]) / 1.6, y - .055 - LEAN[at][1]) + Math.random() * .055 + (taken.has(i) ? 10 : 0);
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

// Washing: a heap wider than the pile of discards, and then the four walls, each eighteen long and two high.
export const HEAP = { s: .66, box: [-.29, .29, -.115, .195] }; export const WALLS = [];
export const heapPose = (t, i) => ({ // up: 1 face up, 0 face down, turning over between
  p: new Vector3(t.x, t.y, TILE.d * HEAP.s / 2 + Math.sin(Math.PI * t.up) * .013 + i * 2e-6), q: about(Z, t.a).multiply(about(Y, Math.PI * (1 - t.up))), s: HEAP.s, face: kindOf(i)
});
const WALL = { s: .60, x: .1880, near: -.112, far: .196 }; let depth = null;
export function setUp(table) { // for a table this deep
  const { deep } = table;
  if (deep === depth) return;
  depth = deep; const g = larger(deep); HEAP.s = .66 * g;
  const within = (near, far, most) => { const half = Math.min(far + deep - near, Math.max(most, far - near)) / 2; const mid = (near + far + deep) / 2; return [mid - half, mid + half]; }; // in the middle of it, and no deeper than `most`
  HEAP.box.splice(2, 2, ...within(-.115, .195, .40 * g)); const [near, far] = within(WALL.near, WALL.far, .37 * g); const middle = (near + far) / 2;
  WALLS.splice(0, Infinity, ...[0, 1, 2, 3].flatMap((side) => Array.from({ length: 36 }, (_, i) => {
    const along = ((i >> 1) - 8.5) * .0182 * g; const up = 1 - i % 2; // the upper tile of each pair is taken first
    const [x, y] = [[-along, near], [WALL.x * g, middle - along], [along, far], [-WALL.x * g, middle + along]][side];
    return { side, up, p: new Vector3(x, y, TILE.d * WALL.s * g * (.5 + up)), q: TURN[side].clone().multiply(OVER), s: WALL.s * g, face: -1 };
  })));
  if (!deep) { places = PLACES; size = THROWN; return; }
  const rows = racks(table)[1]; const slope = Math.tan(-rows.turn); const k = 1 + Math.min(.5, deep * .7); size = THROWN * k; const [low, high] = within(-.026, .139, .165 * k * k * 1.5);
  const half = Math.min(rows.x - (rows.y - high) * slope, rows.x - (rows.y - low) * slope) - .0117 * k; // between the rows at the sides
  places = settle(PLACES.map(([x, y, a]) => ({ x: x / .268 * half, y: low + (y + .026) / .165 * (high - low), a })), { w: TILE.w * size, h: TILE.h * size, box: [-half, half, low, high] }).t.map((p) => [p.x, p.y, p.a]);
}
setUp({ deep: 0 });

export function layout(seen, table, { lifted = null, reveal = false, peek = false } = {}) {
  const poses = new Map(); const rows = racks(table);
  const place = (seat) => (seat - seen.seat + 4) % 4;
  const lying = new Set(seen.players.flatMap((p) => p.discards));
  for (const tile of thrown.keys()) if (!lying.has(tile)) thrown.delete(tile);
  const last = seen.last && seen.phase !== 'turn' ? seen.last.tile : seen.last && seen.players[seen.last.seat].discards.at(-1) === seen.last.tile ? seen.last.tile : null;
  seen.players.forEach((p, seat) => {
    const at = place(seat);
    p.discards.forEach((tile) => {
      const [x, y, turn] = places[placeOf(tile, at)];
      const over = tile === last;
      poses.set(`t${tile}`, { p: new Vector3(x, y, TILE.d * size / 2 + (over ? .003 : 0) + tile * 1e-6), q: about(Z, turn), s: size, face: kindOf(tile), mark: over ? 1 : 0 });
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
