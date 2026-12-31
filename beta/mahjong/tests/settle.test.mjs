import assert from 'node:assert/strict';
import test from 'node:test';
import { PLACES, THROWN } from '../js/scatter.js';
import { settle } from '../js/settle.js';

test('thrown tiles find places apart from one another on a deeper table, always the same ones', () => {
  for (const [half, far, k] of [[.268, .195, 1.04], [.27, .26, 1.08], [.28, .34, 1.14], [.33, .53, 1.5]]) {
    const size = THROWN * k; const box = [-half, half, -.026, far];
    const go = () => settle(PLACES.map(([x, y, a]) => ({ x: x / .268 * half, y: -.026 + (y + .026) / .165 * (far + .026), a })), { w: .030 * size, h: .040 * size, box });
    const { t, worst } = go();
    assert.ok(worst < .0006, `${worst}`); // within the gap round a tile, so none touch
    assert.ok(t.every((p) => p.x > box[0] && p.x < box[1] && p.y > box[2] && p.y < box[3]));
    assert.deepEqual(go().t, t);
  }
});
