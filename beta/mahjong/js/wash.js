/* Washing the tiles: 144 of them in a flat heap on the table, dragged about by the palms of four players. They bump, they never pass through one
   another, and the board slows them down. Nothing here knows about the screen or the sound.
     const wash = createWash({ w, h, box: [left, right, near, far], random });
     wash.step(seconds)   moves everything on and gives back the bumps of that moment, [{ x, y, hard }]
     wash.tiles           [{ x, y, a, up }]   up: 1 lying face up, 0 face down, between while it turns over
     wash.rest()          the hands slow down and stop
     wash.hands           [{ x, y }] */
export function createWash({ w, h, box, random, count = 144 }) {
  const [left, right, near, far] = box; const W = w / 2; const H = h / 2; const far2 = 4 * (W * W + H * H);
  const mid = [(left + right) / 2, (near + far) / 2]; const wide = right - left; const deep = far - near;
  const tiles = Array.from({ length: count }, () => ({ x: mid[0] + (random() + random() + random() - 1.5) * wide * .55, y: mid[1] + (random() + random() + random() - 1.5) * deep * .6, a: random() * Math.PI * 2, vx: 0, vy: 0, va: 0, up: random() < .3 ? 1 : 0, turning: false }));
  // Two palms for each player. Each goes round its own broad loop in a second and a half to two seconds, never quite the same way twice, and turns a little at the wrist.
  const hands = [[-.16, -.22], [.10, -.24], [.27, -.05], [.24, .16], [.08, .22], [-.13, .24], [-.27, .10], [-.25, -.08]].map(([x, y], i) => ({
    cx: mid[0] + x * wide, cy: mid[1] + y * deep, rx: wide * (.135 + random() * .035), ry: deep * (.23 + random() * .06),
    beat: (i % 2 ? 1 : -1) * (3.3 + random() * 1), at: random() * Math.PI * 2, sway: 1 + random() * .7, x: 0, y: 0, vx: 0, vy: 0, turn: 0, r: .050
  }));
  let time = 0; let strokes = 0; let calm = false; let pace = 0;

  // The shortest way out of an overlap, or null.
  function overlap(p, q) {
    const dx = q.x - p.x; const dy = q.y - p.y; if (dx * dx + dy * dy > far2) return null;
    let least = null;
    for (const a of [p.a, p.a + Math.PI / 2, q.a, q.a + Math.PI / 2]) {
      const ux = Math.cos(a); const uy = Math.sin(a); const d = dx * ux + dy * uy;
      const over = W * (Math.abs(Math.cos(p.a - a)) + Math.abs(Math.cos(q.a - a))) + H * (Math.abs(Math.sin(p.a - a)) + Math.abs(Math.sin(q.a - a))) - Math.abs(d);
      if (over <= 0) return null;
      if (!least || over < least.over) { const s = d < 0 ? -1 : 1; least = { over, x: ux * s, y: uy * s }; }
    }
    return least;
  }

  const cell = Math.sqrt(far2); const cols = Math.ceil(wide / cell) + 2;
  function pairs(act) {
    const grid = new Map(); const key = (t) => Math.floor((t.x - left) / cell) + 1 + (Math.floor((t.y - near) / cell) + 1) * cols;
    tiles.forEach((t, i) => { const k = key(t); const list = grid.get(k); if (list) list.push(i); else grid.set(k, [i]); });
    for (const [k, list] of grid) for (const next of [0, 1, cols - 1, cols, cols + 1]) {
      const other = next ? grid.get(k + next) : list; if (!other) continue;
      for (let i = 0; i < list.length; i++) for (let j = next ? 0 : i + 1; j < other.length; j++) act(tiles[list[i]], tiles[other[j]]);
    }
  }
  function keepIn(t) {
    const x = (t.x - mid[0]) / (wide / 2); const y = (t.y - mid[1]) / (deep / 2); const out = Math.hypot(x, y);
    if (out > .93) { const back = (out - .93) / out * .3; t.x -= (t.x - mid[0]) * back; t.y -= (t.y - mid[1]) * back; } // strays are drawn back into the heap
    const c = Math.abs(Math.cos(t.a)); const s = Math.abs(Math.sin(t.a)); const ex = W * c + H * s; const ey = W * s + H * c;
    if (t.x < left + ex) { t.x = left + ex; t.vx = Math.max(0, t.vx); } else if (t.x > right - ex) { t.x = right - ex; t.vx = Math.min(0, t.vx); }
    if (t.y < near + ey) { t.y = near + ey; t.vy = Math.max(0, t.vy); } else if (t.y > far - ey) { t.y = far - ey; t.vy = Math.min(0, t.vy); }
  }
  function separate(rounds, bumps) {
    for (let round = 0; round < rounds; round++) {
      pairs((p, q) => {
        const o = overlap(p, q); if (!o) return;
        const k = o.over * .5; p.x -= o.x * k; p.y -= o.y * k; q.x += o.x * k; q.y += o.y * k;
        if (!bumps || round) return;
        const closing = (p.vx - q.vx) * o.x + (p.vy - q.vy) * o.y; if (closing <= 0) return;
        const push = closing * .62; p.vx -= o.x * push; p.vy -= o.y * push; q.vx += o.x * push; q.vy += o.y * push;
        const side = (p.vx - q.vx) * -o.y + (p.vy - q.vy) * o.x; // edges catch and spin one another
        const reach = ((q.x - p.x) * -o.y + (q.y - p.y) * o.x) / cell; p.va += side * 4 - reach * closing * 14; q.va += side * 4 - reach * closing * 14;
        if (closing > .05) bumps.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, hard: closing });
      });
      for (const t of tiles) keepIn(t);
    }
  }

  function step(dt) {
    time += dt; const bumps = [];
    pace = Math.max(0, Math.min(1, pace + (calm ? -dt / .35 : dt / .3))); strokes += dt * pace * pace * (3 - 2 * pace); // the hands set off and come to rest gently
    for (const g of hands) {
      const at = g.at + g.beat * strokes + Math.sin(strokes * g.sway) * .5; const size = .85 + .22 * Math.sin(strokes * g.sway * 1.7 + g.at);
      const x = g.cx + Math.cos(at) * g.rx * size; const y = g.cy + Math.sin(at) * g.ry * size;
      g.vx = time > dt ? (x - g.x) / dt : 0; g.vy = time > dt ? (y - g.y) / dt : 0; g.x = x; g.y = y; g.turn = Math.cos(at) * .5 * Math.sign(g.beat) * pace;
    }
    for (const t of tiles) {
      let held = 0;
      if (pace) for (const g of hands) {
        const d = Math.hypot(t.x - g.x, t.y - g.y); if (d > g.r) continue;
        const grip = Math.min(1, (1 - (d / g.r) ** 4) * 70 * dt); held = 1; // a palm carries every tile under it as one raft, turning with the hand
        t.vx += (g.vx - g.turn * (t.y - g.y) - t.vx) * grip; t.vy += (g.vy + g.turn * (t.x - g.x) - t.vy) * grip; t.va += (g.turn - t.va) * grip;
        if (t.up === 1 && !t.turning && random() < dt * 3) t.turning = true;
      }
      const v = Math.hypot(t.vx, t.vy); const slow = Math.max(0, 1 - (held ? .6 : 2.6) * dt / Math.max(v, 1e-6)); // the board takes the same speed off every moment
      t.vx *= slow; t.vy *= slow; const spin = Math.max(0, 1 - 45 * dt / Math.max(Math.abs(t.va), 1e-6)); t.va = Math.max(-5, Math.min(5, t.va * spin));
      t.x += t.vx * dt; t.y += t.vy * dt; t.a += t.va * dt;
      if (t.turning) { t.up = Math.max(0, t.up - dt / .16); if (!t.up) t.turning = false; }
    }
    separate(14, bumps);
    return bumps;
  }
  separate(260, null);
  return { tiles, hands, step, rest: () => { calm = true; } };
}
