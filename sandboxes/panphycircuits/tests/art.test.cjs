// PanPhyCircuits artwork: node --test sandboxes/panphycircuits/tests/*.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

globalThis.PPC = globalThis.PPC || {};
require(path.join(__dirname, '../js/art-common.js'));
const { ptext } = globalThis.PPC.artCommon;

test('printing on a case lies along it and is never upside down', () => {
  for (let r = 0; r < 4; r += 0.5) {
    for (const f of [false, true]) {
      const [, fx, turn] = ptext({ r, f }, 0, 0, '0.40 A').match(/scale\((-?1) 1\) rotate\((\d+)\)/);
      assert.equal(Number(fx), f ? -1 : 1, 'the mirroring is undone');
      const angle = (r * 90 + Number(turn)) % 360; // on the screen
      assert.ok(angle < 90 || angle >= 270, `${r * 90}° reads at ${angle}°`);
    }
  }
});
