// Scatters resting places for the thrown tiles over the middle of the table: any angle, none touching.
//   node beta/mahjong/art/scatter.mjs [places] [tile scale]     writes ../js/scatter.js
import { writeFileSync } from 'node:fs';
const [N, S] = [Number(process.argv[2] ?? 90), Number(process.argv[3] ?? .72)];
const W = .030 * S / 2 + .0006; const H = .040 * S / 2 + .0006; // half a tile and half the gap round it
const BOX = [-.268, .268, -.026, .139]; // left, right, near and far edge
let best = null;
for (let seed = 1; seed <= 12; seed++) {
  let z = seed * 7919; const rnd = () => (z = z * 16807 % 2147483647) / 2147483647;
  const t = Array.from({ length: N }, () => ({ x: BOX[0] + rnd() * (BOX[1] - BOX[0]), y: BOX[2] + rnd() * (BOX[3] - BOX[2]), a: rnd() * Math.PI * 2 }));
  const push = (p, q) => { // the shortest way out of an overlap
    const dx = q.x - p.x; const dy = q.y - p.y; if (dx * dx + dy * dy > 4 * (W * W + H * H)) return null;
    let least = null;
    for (const a of [p.a, p.a + Math.PI / 2, q.a, q.a + Math.PI / 2]) {
      const ux = Math.cos(a); const uy = Math.sin(a); const reach = (r) => W * Math.abs(Math.cos(r.a - a)) + H * Math.abs(Math.sin(r.a - a));
      const d = dx * ux + dy * uy; const over = reach(p) + reach(q) - Math.abs(d);
      if (over <= 0) return null;
      if (!least || over < least.over) least = { over, x: ux * Math.sign(d || 1), y: uy * Math.sign(d || 1) };
    }
    return least;
  };
  let worst = 1;
  for (let step = 0; step < 5000 && worst > 1e-5; step++) {
    worst = 0;
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const o = push(t[i], t[j]); if (!o) continue;
      worst = Math.max(worst, o.over); const k = o.over * .52;
      t[i].x -= o.x * k; t[i].y -= o.y * k; t[j].x += o.x * k; t[j].y += o.y * k;
      const turn = (rnd() - .5) * Math.min(.5, o.over * 90); t[i].a += turn; t[j].a -= turn;
    }
    for (const p of t) { const ex = W * Math.abs(Math.cos(p.a)) + H * Math.abs(Math.sin(p.a)); const ey = W * Math.abs(Math.sin(p.a)) + H * Math.abs(Math.cos(p.a)); p.x = Math.min(BOX[1] - ex, Math.max(BOX[0] + ex, p.x)); p.y = Math.min(BOX[3] - ey, Math.max(BOX[2] + ey, p.y)); }
  }
  if (!best || worst < best.worst) best = { worst, t };
  if (worst <= 1e-5) break;
}
console.log(`${N} places at ${S}, largest overlap ${(best.worst * 1000).toFixed(3)} mm`);
const n = (v, d) => String(Number(v.toFixed(d))).replace(/^(-?)0\./, '$1.');
writeFileSync(new URL('../js/scatter.js', import.meta.url), `// Made by ../art/scatter.mjs: resting places for thrown tiles, as [x, y, angle].\nexport const THROWN = ${S};\nexport const PLACES = [${best.t.map((p) => `[${n(p.x, 4)}, ${n(p.y, 4)}, ${n(((p.a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), 2)}]`).join(', ')}];\n`);
