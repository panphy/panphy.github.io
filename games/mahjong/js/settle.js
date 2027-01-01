/* Moves rectangles lying about at any angle, [{ x, y, a }], out of one another's way and into a box, [left, right, near, far].
   Used for the resting places of the thrown tiles: by ../art/scatter.mjs to find them, and by layout.js to fit them to the screen. */
export function settle(t, { w, h, box, random = null, steps = 600, gap = .0006 }) {
  const W = w / 2 + gap; const H = h / 2 + gap; const reach2 = 4 * (W * W + H * H);
  const push = (p, q) => { // the shortest way out of an overlap
    const dx = q.x - p.x; const dy = q.y - p.y; if (dx * dx + dy * dy > reach2) return null;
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
  for (let step = 0; step < steps && worst > 1e-5; step++) {
    worst = 0;
    for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) {
      const o = push(t[i], t[j]); if (!o) continue;
      worst = Math.max(worst, o.over); const k = o.over * .52;
      t[i].x -= o.x * k; t[i].y -= o.y * k; t[j].x += o.x * k; t[j].y += o.y * k;
      if (random) { const turn = (random() - .5) * Math.min(.5, o.over * 90); t[i].a += turn; t[j].a -= turn; }
    }
    for (const p of t) { const c = Math.abs(Math.cos(p.a)); const s = Math.abs(Math.sin(p.a)); const ex = W * c + H * s; const ey = W * s + H * c; p.x = Math.min(box[1] - ex, Math.max(box[0] + ex, p.x)); p.y = Math.min(box[3] - ey, Math.max(box[2] + ey, p.y)); }
  }
  return { t, worst };
}
