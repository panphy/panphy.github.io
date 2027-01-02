// What a hand is waiting for (叫糊), from what its own player can see.
import { countKinds, kindOf } from './tiles.js';
import { isWinningShape, scoreHand, waits } from './score.js';

const mine = (seen) => {
  const p = seen.players[seen.seat];
  return {
    melds: p.melds.map((m) => ({ type: m.type, kind: Math.min(...m.tiles.map(kindOf)), concealed: m.concealed })),
    flowers: p.flowers.map(kindOf), seatWind: (seen.seat - seen.dealer + 4) % 4, roundWind: seen.round
  };
};

// For a hand of 13 (or 10, 7, 4, 1) tiles: [{ kind, left, faan }], left being how many are not in sight and faan
// what a discard would be worth. Self-drawing may add to it.
export function waiting(seen, hand) {
  const me = mine(seen);
  const kinds = hand.map(kindOf);
  const sight = countKinds(kinds);
  for (const p of seen.players) for (const t of [...p.discards, ...p.melds.flatMap((m) => m.tiles)]) if (t !== null) sight[kindOf(t)]++;
  return waits(kinds, me.melds.length).map((kind) => ({
    kind, left: Math.max(0, 4 - sight[kind]),
    faan: scoreHand({ ...me, hand: [...kinds, kind], win: { kind, self: false, robbed: false, lastTile: false, kongs: 0, first: null } })?.faan ?? 0
  }));
}

// True when the player's 14 tiles make a hand that is worth too little to win.
export const tooCheap = (seen) => {
  const p = seen.players[seen.seat];
  return p.hand.length % 3 === 2 && !seen.actions.some((a) => a.type === 'win') && isWinningShape(countKinds(p.hand.map(kindOf)), p.melds.length);
};

// The tiles in the player's hand that may not go out this turn: 食換, straight after 上 or 碰.
export function refused(seen) {
  const me = seen.players[seen.seat];
  if (seen.phase !== 'turn' || seen.drawn !== null || !me.melds.length || !seen.actions.length) return [];
  return me.hand.filter((tile) => !seen.actions.some((a) => a.type === 'discard' && a.tile === tile));
}
