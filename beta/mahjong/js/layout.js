/* Where every tile goes for what one player sees (game.js, view). Distances on the table are in meters; the
   player's own tiles are placed on the screen, in base pixels (844 across). */
import { Quaternion, Vector3 } from 'three';
import { TILE } from './table3d.js';
import { kindOf } from './tiles.js';

const Z = new Vector3(0, 0, 1); const X = new Vector3(1, 0, 0); const Y = new Vector3(0, 1, 0);
const about = (axis, angle) => new Quaternion().setFromAxisAngle(axis, angle);
const UP = about(X, Math.PI / 2); const OVER = about(Y, Math.PI);
export const HAND = { w: 48.5, y: 43, gap: 10, right: 792 }; // y: up from the bottom of the screen to the middle of a tile

// Places 0 to 3 round the table: 0 the player, 1 to the right, 2 opposite, 3 to the left.
const TURN = [0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => about(Z, a));
// Discards: a tile's scale, tiles in a row, the first tile and the steps along the row and to the next row.
const RIVER = [
  { s: .88, row: 11, x: -.1375, y: .0325, along: [.0275, 0], next: [0, -.0368] },
  { s: .76, row: 7, x: .1710, y: -.0153, along: [0, .0238], next: [.0320, 0] },
  { s: .88, row: 11, x: .1375, y: .0850, along: [-.0275, 0], next: [0, .0368] },
  { s: .76, row: 7, x: -.1710, y: .1275, along: [0, -.0238], next: [-.0320, 0] }
];
// The others' hands with their exposed sets first; gap is a part of a step.
const RACK = [
  null,
  { s: .68, x: .2990, y: .1340, step: [-.0026, -.0211], gap: .19 },
  { s: .75, x: .1300, y: .1560, step: [-.0232, 0], gap: .2 },
  { s: .68, x: -.2990, y: .1340, step: [.0026, -.0211], gap: .19 }
];
export const PILE = () => ({ p: new Vector3(0, .062, .02), q: OVER.clone(), s: .5 });

export function layout(seen, table, { lifted = null, reveal = false, peek = false } = {}) {
  const poses = new Map();
  const place = (seat) => (seat - seen.seat + 4) % 4;
  const last = seen.last && seen.phase !== 'turn' ? seen.last.tile : seen.last && seen.players[seen.last.seat].discards.at(-1) === seen.last.tile ? seen.last.tile : null;
  seen.players.forEach((p, seat) => {
    const at = place(seat);
    const river = RIVER[at];
    const pitch = p.discards.length > river.row * (at % 2 ? 3 : 2) ? Math.ceil(p.discards.length / (at % 2 ? 3 : 2)) : river.row;
    p.discards.forEach((tile, i) => {
      const a = (i % pitch) * river.row / pitch; const row = Math.floor(i / pitch);
      const mark = tile === last;
      poses.set(`t${tile}`, {
        p: new Vector3(river.x + river.along[0] * a + river.next[0] * row, river.y + river.along[1] * a + river.next[1] * row, TILE.d * river.s / 2 + (mark ? .003 : 0) + i * 1e-6),
        q: TURN[at].clone(), s: river.s, face: kindOf(tile), mark: mark ? 1 : 0
      });
    });
    if (at === 0) own(p); else rack(p, seat, at);
  });

  function rack(p, seat, at) {
    const r = RACK[at]; let x = r.x; let y = r.y;
    const q = TURN[at];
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
