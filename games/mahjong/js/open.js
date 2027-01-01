/* Before the first hand (執位, 擲莊): everyone draws a wind tile for a seat. Whoever drew East throws three dice, and their total is counted
   round the table from East, to the right. Where it ends sits the first dealer.
   Opening the wall, as at a Hong Kong table: the dealer throws three dice once. Their total is counted round the walls, the
   dealer's own first and then to the right, and again along the wall it ends at, from its right-hand end. The tiles are taken from
   the next pair on, clockwise: four at a time three times round, then one each, the dealer's two with a pair between them (跳牌). */
import { secureInt } from './tiles.js';

export const rollDice = (randomInt = secureInt) => [0, 0, 0].map(() => randomInt(6) + 1);
export const totalOf = (dice) => dice.reduce((sum, n) => sum + n, 0);
export function drawSeats(randomInt = secureInt) {
  const east = randomInt(4); const dice = rollDice(randomInt); return { east, dice, dealer: (east + totalOf(dice) - 1) % 4 };
}
// Places in the walls count pairs of tiles from seat 0's right-hand end, clockwise: seat 0, then 3, 2 and 1.
export const wallStart = (seat) => (4 - seat) % 4 * 36;
export function opening(dice, dealer) {
  const total = totalOf(dice); const seat = (dealer + total - 1) % 4;
  return { total, seat, first: (wallStart(seat) + total * 2) % 144 };
}
// Who takes which tiles: [{ k, tiles }], k places after the dealer, tiles in the order of the wall.
export const TURNS = [
  ...Array.from({ length: 12 }, (_, i) => ({ k: i % 4, tiles: [0, 1, 2, 3].map((n) => i * 4 + n) })),
  { k: 0, tiles: [48, 52] }, { k: 1, tiles: [49] }, { k: 2, tiles: [50] }, { k: 3, tiles: [51] }
];
// How long the page takes over each part, in milliseconds. The table server waits as long before anybody's time runs.
export const PACE = { draw: 3900, mark: 1700, wash: 8000, build: 1750, dice: 2300, look: 900, wall: 210, pair: 115, stop: 500, first: 880, four: 620, last: 520, sort: 550 };
export const drawTime = (dice) => PACE.draw + PACE.dice + PACE.look + totalOf(dice) * PACE.wall + PACE.mark; // longer for the first hand
export const turnTime = (i) => (i < 4 ? PACE.first : i < 12 ? PACE.four : PACE.last);
export const openingTime = (dice) => PACE.wash + PACE.build + PACE.dice + PACE.look + totalOf(dice) * (PACE.wall + PACE.pair) + PACE.stop
  + TURNS.reduce((sum, _, i) => sum + turnTime(i), 0) + PACE.sort + 1200;
