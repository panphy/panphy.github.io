// The QR codes for a table's link. The two whole codes were read back with Apple's reader when they were made.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { qr } from '../js/qr.js';

const mark = (text) => createHash('sha256').update(JSON.stringify(qr(text))).digest('hex').slice(0, 16);

test('known codes come out the same', () => {
  assert.equal(mark('https://panphy.app/beta/mahjong.html?table=1204'), '6ad5bd15abc4c32f');
  assert.equal(mark('https://x.y/'.padEnd(106, 'aZ09-?=')), '99f61ea6cfb236a3');
});

test('a code is as small as its text allows, and too long a text gets none', () => {
  for (const [length, size] of [[14, 21], [15, 25], [26, 25], [27, 29], [42, 29], [43, 33], [62, 33], [63, 37], [84, 37], [85, 41], [106, 41]]) assert.equal(qr('x'.repeat(length)).length, size, `${length}`);
  assert.equal(qr('x'.repeat(107)), null);
  assert.equal(qr('打'.repeat(36)), null);
});
