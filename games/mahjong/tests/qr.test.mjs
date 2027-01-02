// The QR codes for a table's link. The two whole codes were read back with Apple's reader when they were made.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { qr } from '../js/qr.js';
import { tileCode } from '../js/qrtile.js';

const mark = (text) => createHash('sha256').update(JSON.stringify(qr(text))).digest('hex').slice(0, 16);

test('known codes come out the same', () => {
  assert.equal(mark('https://panphy.app/games/mahjong.html?table=1204'), '95a010fd4800ef60');
  assert.equal(mark('https://x.y/'.padEnd(106, 'aZ09-?=')), '99f61ea6cfb236a3');
});

test('a code is as small as its text allows, and too long a text gets none', () => {
  for (const [length, size] of [[14, 21], [15, 25], [26, 25], [27, 29], [42, 29], [43, 33], [62, 33], [63, 37], [84, 37], [85, 41], [106, 41]]) assert.equal(qr('x'.repeat(length)).length, size, `${length}`);
  assert.equal(qr('x'.repeat(107)), null);
  assert.equal(qr('打'.repeat(36)), null);
});

test('the tile shows every module of the code', () => {
  for (const code of ['482915', '775577', '999999']) {
    const rows = qr(`https://panphy.app/games/mahjong.html?table=${code}`); const n = rows.length; const svg = tileCode(rows);
    const eye = (x, y) => (x < 7 && (y < 7 || y > n - 8)) || (x > n - 8 && y < 7);
    const dark = rows.flat().filter((d, i) => d && !eye(i % n, Math.floor(i / n))).length;
    const count = (mark) => svg.split(mark).length - 1;
    assert.equal((count('H') - 1) / 2 + count('r=".5"') + count('height="1.04"'), dark); // strokes with two H each (and one in the shine on the side), dots, bamboo
  }
});
