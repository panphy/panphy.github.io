import test from 'node:test'; import assert from 'node:assert/strict';
import { faceName, neighbors, playerName, setLanguage, setPeople } from '../js/text.js';
globalThis.Path2D ??= class { ellipse() {} }; const { WHO } = await import('../js/faces.js'); // drawn only in a browser

test('four different neighbors sit down, the same ones for the same seed', () => {
  const met = new Set();
  for (let seed = 0; seed < 5000; seed++) {
    const four = neighbors(seed); assert.deepEqual(four, neighbors(String(seed))); assert.equal(four.length, 4);
    for (const lang of [0, 1]) assert.equal(new Set(four.map((p) => p[lang])).size, 4, `${seed}: ${four}`);
    assert.equal(new Set(four.map((p) => p[0][0])).size, 4); assert.equal(new Set(four.map((p) => p[0].slice(1))).size, 4);
    for (const [zh, en] of four) { assert.match(zh, /^(\p{Script=Han}{2,3}|[A-Z][a-z]+)$/u); assert.match(en, /^((Mrs|Mr)\. |Uncle |Auntie |Chef |Nurse |Ah )?[A-Z][a-z]+$/); met.add(zh); }
  }
  assert.equal(met.size, 30 * 6 + 20 * 3 + 20 * 3 + 10 * 3); // everyone turns up in time
});

test('everyone at a table with friends sees the same computer players', () => {
  setLanguage('zh'); const four = neighbors('1204').map((p) => p[0]);
  setPeople(['Ann', 1, 'Bo', 3], '1204'); assert.deepEqual([1, 2, 3].map(playerName), [four[1], 'Bo', four[3]]);
  setPeople(['Bo', 3, 'Ann', 1], '1204'); assert.deepEqual([1, 2, 3].map(playerName), [four[3], 'Ann', four[1]]);
  setPeople(null, 7); assert.deepEqual([0, 1, 2, 3].map(playerName), ['你', ...neighbors(7).slice(1).map((p) => p[0])]);
});

test('a face chosen for a seat brings a name to match, and nobody else has it', () => {
  const faces = WHO;
  const calls = { sinaai: '師奶', taai: '太', saang: '生', baak: '伯', ze: '姐', ji: '姨', go: '哥', suk: '叔', popo: '婆婆', zai: '仔', chyu: '師傅', gunoeng: '姑娘', sam: '嬸' };
  for (let seed = 0; seed < 4000; seed++) {
    const list = [0, 1, 2, 3].map((i) => (i && (seed >> i) & 1 ? null : faces[(seed * 7 + i * 5 + (seed % 11) * i) % faces.length]));
    if (new Set(list.filter(Boolean)).size < list.filter(Boolean).length) continue;
    const four = neighbors(seed, list); assert.deepEqual(four, neighbors(seed, list));
    const sat = [list[0], ...four.slice(1).map((p) => p[2])]; assert.equal(new Set(sat).size, 4, `${seed} ${list}: ${sat}`);
    for (const s of [1, 2, 3]) { if (list[s]) assert.equal(four[s][2], list[s]); assert.ok(four[s][0].endsWith(calls[four[s][2]] ?? '') && !/undefined/.test(four[s])); }
    assert.equal(new Set(four.slice(1).map((p) => p[0])).size, 3);
  }
});

test('eighteen faces, each with a name in both languages that the server takes', () => {
  assert.equal(WHO.length, 18);
  for (const lang of ['zh', 'en']) { setLanguage(lang); assert.equal(new Set(WHO.map(faceName)).size, 18); }
  for (const face of WHO) assert.match(face, /^[a-z]{2,12}$/);
});
