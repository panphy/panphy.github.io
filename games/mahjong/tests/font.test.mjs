import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { everyLetter, howLetters } from '../js/text.js';

test('the handwriting font has every Chinese character of the game', () => {
  const f = readFileSync(new URL('../fonts/hand.ttf', import.meta.url)); const has = new Set();
  let cmap = 0; for (let i = 0; i < f.readUInt16BE(4); i++) if (f.toString('latin1', 12 + i * 16, 16 + i * 16) === 'cmap') cmap = f.readUInt32BE(20 + i * 16);
  for (let i = 0; i < f.readUInt16BE(cmap + 2); i++) {
    const at = cmap + f.readUInt32BE(cmap + 8 + i * 8); const format = f.readUInt16BE(at);
    if (format === 12) for (let k = 0; k < f.readUInt32BE(at + 12); k++) for (let c = f.readUInt32BE(at + 16 + k * 12); c <= f.readUInt32BE(at + 20 + k * 12); c++) has.add(c);
    if (format === 4) { const n = f.readUInt16BE(at + 6); for (let k = 0; k < n; k += 2) for (let c = f.readUInt16BE(at + 16 + n + k); c <= f.readUInt16BE(at + 14 + k) && c < 0xffff; c++) has.add(c); }
  }
  assert.ok(has.size > 200); assert.equal([...everyLetter() + howLetters()].filter((c) => /\p{Script=Han}|[0-9，。、]/u.test(c) && !has.has(c.codePointAt(0))).join(''), '');
});
