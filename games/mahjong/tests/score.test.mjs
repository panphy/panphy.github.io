// Faan and winning shapes. Expected values follow the Hong Kong Mahjong Association's general rules and the README.
//   node --test games/mahjong/tests/*.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { tilesAway } from '../js/bot.js';
import { isWinningShape, pointsFor, scoreFlowers, scoreHand, waits } from '../js/score.js';
import { KINDS, countKinds, nameOf, parse, seededInt } from '../js/tiles.js';

const kind = (text) => parse(text)[0];
const pong = (text) => ({ type: 'pong', kind: kind(text) });
const chow = (text) => ({ type: 'chow', kind: kind(text) });
const kong = (text, concealed = false) => ({ type: 'kong', kind: kind(text), concealed });
// Scores a hand for the East seat in the East round unless told otherwise; the last tile written is the winning one.
// One flower of another seat's is held, so flowers add nothing by themselves.
function score(hand, { melds = [], flowers = '夏', seat = 1, round = 2, ...win } = {}) {
  const kinds = parse(hand);
  return scoreHand({ hand: kinds, melds, flowers: flowers ? parse(flowers) : [], seatWind: seat, roundWind: round, win: { kind: kinds.at(-1), self: false, kongs: 0, ...win } });
}
const items = (result) => Object.fromEntries(result.items);
const plain = { flowers: '春' }; // seat 1 (南) holding 春, a flower of 東

test('a hand that does not win scores nothing', () => {
  assert.equal(score('123m456m789m123p5p6p'), null);
  assert.equal(score('11m22m44m55m77m99m東東'), null); // 七對子 is not used
});

test('one faan', () => {
  const open = [chow('1m'), chow('4p')];
  assert.deepEqual(items(score('789s234p東東', { ...plain, melds: open })), { allChows: 1 }); // honors as eyes are allowed
  assert.deepEqual(items(score('789s234p東東', { ...plain, melds: open, self: true })), { allChows: 1, selfDraw: 1 });
  assert.deepEqual(items(score('123m456p789s234p55p', plain)), { allChows: 1, concealed: 1 });
  assert.deepEqual(items(score('789s234p東東', { melds: open, flowers: '' })), { allChows: 1, noFlowers: 1 });
  assert.deepEqual(items(score('789s234p東東', { melds: open, flowers: '夏蘭冬' })), { allChows: 1, ownFlower: 2 });
  assert.deepEqual(items(score('789s55p中中中', { ...plain, melds: open })), { red: 1 });
  assert.deepEqual(items(score('789s55p發發發', { ...plain, melds: open })), { green: 1 });
  assert.deepEqual(items(score('789s55p白白白', { ...plain, melds: open })), { white: 1 });
  assert.deepEqual(items(score('789s55p南南南', { ...plain, melds: open })), { seatWind: 1 });
  assert.deepEqual(items(score('789s55p西西西', { ...plain, melds: open })), { roundWind: 1 });
  assert.deepEqual(items(score('789s55p南南南', { ...plain, melds: open, round: 1 })), { seatWind: 1, roundWind: 1 });
  assert.deepEqual(items(score('789s55p北北北', { ...plain, melds: open })), {});
  assert.deepEqual(items(score('789s55p北北北', { ...plain, melds: open, robbed: true })), { robKong: 1 });
  assert.deepEqual(items(score('789s55p北北北', { ...plain, melds: open, self: true, lastTile: true })), { selfDraw: 1, lastTile: 1 });
});

test('a concealed kong ends 門前清', () => {
  assert.equal(items(score('123m456p55p789s', { ...plain, melds: [kong('9m', true)] })).concealed, undefined);
});

test('flowers and kong draws', () => {
  const melds = [chow('1m'), chow('4p')];
  assert.deepEqual(items(score('789s55p北北北', { melds, flowers: '春夏秋冬' })), { ownFlower: 1, flowerSet: 2 });
  assert.deepEqual(items(score('789s55p北北北', { melds: [chow('1m'), kong('4p')], ...plain, self: true, kongs: 1 })), { kongDraw: 2 });
  assert.equal(score('789s55p北北北', { melds: [chow('1m'), kong('4p')], ...plain, self: true, kongs: 2 }).faan, 8);
  assert.deepEqual([scoreFlowers(7).faan, scoreFlowers(8).faan], [3, 10]);
});

test('three faan and more', () => {
  assert.deepEqual(items(score('789m55m北北北', { ...plain, melds: [chow('1m'), chow('4m')] })), { halfFlush: 3 });
  assert.deepEqual(items(score('888s55p北北北', { ...plain, melds: [pong('1m'), pong('4p')] })), { allPongs: 3 });
  assert.deepEqual(items(score('999s東東北北北', { ...plain, melds: [pong('1m'), pong('1p')] })), { allPongs: 3, mixedTerminals: 1 });
  assert.deepEqual(items(score('789s中中發發發', { ...plain, melds: [chow('1m'), pong('白')] })), { smallDragons: 5 });
  assert.deepEqual(items(score('789s55p中中中', { ...plain, melds: [pong('發'), pong('白')] })), { bigDragons: 8 });
  assert.deepEqual(items(score('789m東東北北北', { ...plain, melds: [pong('南'), pong('西')], seat: 0, flowers: '夏', round: 0 })), { smallWinds: 6 });
  assert.deepEqual(items(score('789m55m234m', { ...plain, melds: [chow('1m'), pong('4m')] })), { fullFlush: 7 });
  assert.deepEqual(items(score('55m333m999m', { ...plain, melds: [pong('1m'), pong('東')] })), { halfFlush: 3, allPongs: 3 });
  assert.equal(score('55m333m999m', { ...plain, melds: [pong('1m'), pong('7m')] }).faan, 10); // 7 + 3
});

test('the best reading counts', () => {
  // 111222333 is three pongs or three runs; with a pong elsewhere, 對對糊 is worth more.
  assert.equal(items(score('111222333m55p', { ...plain, melds: [pong('9s')] })).allPongs, 3);
  assert.equal(items(score('111222333m55p', { ...plain, melds: [chow('7s')] })).allChows, 1);
});

test('limit hands', () => {
  const limit = (hand, key, options) => { const s = score(hand, { ...plain, ...options }); assert.equal(s.faan, 10, key); assert.ok(s.items.some(([k]) => k === key), `${key} in ${JSON.stringify(s.items)}`); };
  limit('19m19p19s東南西北中發白白', 'thirteenOrphans');
  limit('19m19p19s東南西北中發白1m', 'thirteenOrphans');
  limit('東東東南南南西西北北北西55m', 'bigWinds');
  limit('55m北北北', 'bigWinds', { melds: [pong('東'), pong('南'), kong('西')] });
  limit('中中發發發', 'allHonors', { melds: [pong('東'), pong('南'), kong('白')] });
  limit('99s111m', 'allTerminals', { melds: [pong('9m'), pong('1p'), pong('9p')] });
  limit('55m', 'fourKongs', { melds: [kong('1m'), kong('2p'), kong('3s', true), kong('東')] });
  limit('123m456p789s55p東東東', 'heaven', { self: true, first: 'heaven' });
  limit('123m456p789s55p東東東', 'earth', { first: 'earth' });
  limit('123m456p789s55p東東東', 'man', { self: true, first: 'man' });
});

test('坎坎糊: a discard may only complete the pair', () => {
  assert.equal(score('111m444p777s北北北55p', plain).faan, 10);
  assert.equal(items(score('55p444p777s北北北111m', plain)).allPongs, 3); // the last pong came from a discard
  assert.equal(score('55p444p777s北北北111m', { ...plain, self: true }).faan, 10);
  // 暗槓 is one of the four, 明槓 is not.
  assert.ok(items(score('55p444p777s111m', { ...plain, self: true, melds: [kong('9m', true)] })).hiddenPongs);
  assert.equal(items(score('55p444p777s111m', { ...plain, self: true, melds: [kong('9m')] })).hiddenPongs, undefined);
});

test('九子連環: any shape when self-drawn, all nine waits on a discard', () => {
  assert.ok(items(score('1112345678999m5m', plain)).nineGates);
  assert.ok(items(score('1112345678999m9m', plain)).nineGates);
  assert.ok(items(score('1112355678999m4m', { ...plain, self: true })).nineGates);
  assert.equal(items(score('1112355678999m4m', plain)).nineGates, undefined);
  assert.equal(waits(parse('1112345678999m'), 0).length, 9);
});

test('points follow 半辣上', () => {
  assert.deepEqual([3, 4, 5, 6, 7, 8, 9, 10, 13].map(pointsFor), [8, 16, 24, 32, 48, 64, 96, 128, 128]);
});

// A second, slower way to tell a winning hand, to compare with: remove sets in every order.
const slowWin = (counts, sets) => {
  if (!sets) return counts.reduce((a, b) => a + b, 0) === 2 && counts.includes(2);
  for (let k = 0; k < KINDS; k++) {
    if (counts[k] >= 3) { const c = counts.slice(); c[k] -= 3; if (slowWin(c, sets - 1)) return true; }
    if (k < 27 && k % 9 < 7 && counts[k] && counts[k + 1] && counts[k + 2]) {
      const c = counts.slice(); c[k]--; c[k + 1]--; c[k + 2]--; if (slowWin(c, sets - 1)) return true;
    }
  }
  return false;
};

test('winning shapes and tiles away agree with a second method on thousands of hands', () => {
  const random = seededInt(7);
  let won = 0;
  for (let round = 0; round < 4000; round++) {
    // Half are built to win and then have one tile changed or not; half are random tiles of one suit.
    const counts = new Array(KINDS).fill(0);
    const sets = 1 + random(4);
    const suit = random(3) * 9;
    if (round % 2) {
      for (let i = 0; i < sets; i++) { if (random(2)) counts[random(KINDS)] += 3; else { const k = suit + random(7); counts[k]++; counts[k + 1]++; counts[k + 2]++; } }
      counts[random(KINDS)] += 2;
      if (random(2)) { const held = counts.flatMap((n, k) => (n ? [k] : [])); counts[held[random(held.length)]]--; counts[suit + random(9)]++; }
    } else for (let i = 0; i < sets * 3 + 2; i++) counts[suit + random(9)]++;
    if (counts.some((n) => n > 4)) continue;
    const truth = slowWin(counts, sets);
    if (truth) won++;
    const text = counts.flatMap((n, k) => new Array(n).fill(nameOf(k))).join('');
    if (sets < 4) assert.equal(isWinningShape(counts, 4 - sets), truth, text);
    assert.equal(tilesAway(counts, 4 - sets) === -1, truth, text);
  }
  assert.ok(won > 800, `only ${won} winning hands tried`);
});

test('tiles away falls by one with each helpful tile, never more', () => {
  const random = seededInt(3);
  for (let round = 0; round < 300; round++) {
    const wall = Array.from({ length: 136 }, (_, i) => i >> 2).sort(() => random(3) - 1);
    const counts = countKinds(wall.slice(0, 13));
    let away = tilesAway(counts, 0);
    for (let steps = 0; away >= 0; steps++) {
      assert.ok(steps < 12);
      let better = -1;
      for (let k = 0; k < KINDS && better < 0; k++) { if (counts[k] === 4) continue; counts[k]++; const next = tilesAway(counts, 0); assert.ok(next >= away - 1); if (next === away - 1) better = k; counts[k]--; }
      assert.ok(better >= 0 || away === 0, 'some tile must help');
      if (better < 0) break;
      counts[better]++; away--;
      if (away < 0) break;
      for (let k = 0; k < KINDS; k++) { if (!counts[k]) continue; counts[k]--; if (tilesAway(counts, 0) === away) break; counts[k]++; }
    }
  }
});
