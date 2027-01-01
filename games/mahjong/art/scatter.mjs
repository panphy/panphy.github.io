// Scatters resting places for the thrown tiles over the middle of the table: any angle, none touching.
//   node games/mahjong/art/scatter.mjs [places] [tile scale]     writes ../js/scatter.js
import { writeFileSync } from 'node:fs';
import { settle } from '../js/settle.js';
const [N, S] = [Number(process.argv[2] ?? 90), Number(process.argv[3] ?? .72)];
const BOX = [-.268, .268, -.026, .139]; // left, right, near and far edge
let best = null;
for (let seed = 1; seed <= 12; seed++) {
  let z = seed * 7919; const rnd = () => (z = z * 16807 % 2147483647) / 2147483647;
  const t = Array.from({ length: N }, () => ({ x: BOX[0] + rnd() * (BOX[1] - BOX[0]), y: BOX[2] + rnd() * (BOX[3] - BOX[2]), a: rnd() * Math.PI * 2 }));
  const { worst } = settle(t, { w: .030 * S, h: .040 * S, box: BOX, random: rnd, steps: 5000 });
  if (!best || worst < best.worst) best = { worst, t };
  if (worst <= 1e-5) break;
}
console.log(`${N} places at ${S}, largest overlap ${(best.worst * 1000).toFixed(3)} mm`);
const n = (v, d) => String(Number(v.toFixed(d))).replace(/^(-?)0\./, '$1.');
writeFileSync(new URL('../js/scatter.js', import.meta.url), `// Made by ../art/scatter.mjs: resting places for thrown tiles, as [x, y, angle].\nexport const THROWN = ${S};\nexport const PLACES = [${best.t.map((p) => `[${n(p.x, 4)}, ${n(p.y, 4)}, ${n(((p.a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), 2)}]`).join(', ')}];\n`);
