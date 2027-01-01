/* Washing the tiles: 144 of them in a flat heap on the table, dragged about by the palms of four players. They bump, they never pass through one
   another, and the board slows them down. Nothing here knows about the screen or the sound.
     const wash = createWash({ w, h, box: [left, right, near, far], random });
     wash.step(seconds)   moves everything on and gives back the bumps of that moment, [{ x, y, hard }]
     wash.tiles           [{ x, y, a, up }]   up: 1 lying face up, 0 face down, between while it turns over
     wash.rest()          the hands slow down and stop, and turn over the last tiles that still show
     wash.hands           [{ x, y }] */
const PALM = .062; const REACH = [.24, .38]; const DRAG = 2; const LIFT = .5; const HEAVY = .88; // sizes in the table's own measure (.02 is a tile's width), times in seconds
export function createWash({ w, h, box, random, count = 144 }) {
  const [left, right, near, far] = box; const W = w / 2; const H = h / 2; const far2 = 4 * (W * W + H * H);
  const mid = [(left + right) / 2, (near + far) / 2]; const wide = right - left; const deep = far - near;
  const tiles = Array.from({ length: count }, () => ({ x: mid[0] + (random() + random() + random() - 1.5) * wide * .55, y: mid[1] + (random() + random() + random() - 1.5) * deep * .6, a: random() * Math.PI * 2, vx: 0, vy: 0, va: 0, up: random() < .3 ? 1 : 0, turning: false, held: 0 }));
  // Eight palms. Each presses down, drags the tiles under it a long way, then lifts and comes back empty to start somewhere else: a palm that went
  // round and round would bring every tile back to where it was.
  const spot = (turn, out) => [mid[0] + Math.cos(turn) * out * wide / 2, mid[1] + Math.sin(turn) * out * deep / 2];
  function stroke(g) { // from its owner's side of the table to somewhere well across, or back again
    const a = spot(g.side + (random() - .5) * 1.5, .75 + random() * .3); let b; let tries = 0;
    do b = spot(random() * Math.PI * 2, random() * .75); while (Math.hypot(b[0] - a[0], b[1] - a[1]) < REACH[0] && ++tries < 9);
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const k = Math.min(1, REACH[1] / d); b = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    g.lift = [g.x, g.y]; [g.a, g.b] = random() < .8 ? [a, b] : [b, a]; g.bow = (random() - .5) * .5; g.long = DRAG + random() * .4; g.at = -LIFT; g.spin = (random() - .5) * 1.2;
  }
  const hands = Array.from({ length: 8 }, (_, i) => { const g = { side: (i + .5) / 8 * Math.PI * 2, x: 0, y: 0, vx: 0, vy: 0, turn: 0, press: 0, r: PALM }; [g.x, g.y] = spot(g.side, .8); stroke(g); g.at = random() * g.long * .5; return g; });
  let time = 0; let calm = false; let pace = 0;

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
        const give = p.held === q.held ? .5 : p.held ? 1 - HEAVY : HEAVY; // a tile under a palm hardly gives way, a loose one is pushed aside
        const k = o.over * give; const m = o.over - k; p.x -= o.x * k; p.y -= o.y * k; q.x += o.x * m; q.y += o.y * m;
        if (!bumps || round) return;
        const closing = (p.vx - q.vx) * o.x + (p.vy - q.vy) * o.y; if (closing <= 0) return;
        const push = closing * 1.24; p.vx -= o.x * push * give; p.vy -= o.y * push * give; q.vx += o.x * push * (1 - give); q.vy += o.y * push * (1 - give);
        const side = (p.vx - q.vx) * -o.y + (p.vy - q.vy) * o.x; // edges catch and spin one another
        const reach = ((q.x - p.x) * -o.y + (q.y - p.y) * o.x) / cell; p.va += side * 4 - reach * closing * 14; q.va += side * 4 - reach * closing * 14;
        if (closing > .05) bumps.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, hard: closing });
      });
      for (const t of tiles) keepIn(t);
    }
  }

  function step(dt) {
    time += dt; const bumps = [];
    pace = Math.max(0, Math.min(1, pace + (calm ? -dt / .35 : dt / .3))); const going = pace * pace * (3 - 2 * pace); // the hands set off and come to rest gently
    for (const g of hands) {
      g.at += dt * going; if (g.at > g.long) stroke(g);
      const down = g.at >= 0; const p = down ? g.at / g.long : 1 + g.at / LIFT; const k = p * p * (3 - 2 * p); const [a, b] = down ? [g.a, g.b] : [g.lift, g.a];
      const bow = down ? Math.sin(k * Math.PI) * g.bow : 0; g.press = down ? Math.min(1, p * 8, (1 - p) * 8) * pace : 0;
      const x = a[0] + (b[0] - a[0]) * k - (b[1] - a[1]) * bow; const y = a[1] + (b[1] - a[1]) * k + (b[0] - a[0]) * bow;
      g.vx = time > dt ? (x - g.x) / dt : 0; g.vy = time > dt ? (y - g.y) / dt : 0; g.x = x; g.y = y; g.turn = down ? g.spin * Math.sin(k * Math.PI) * pace : 0;
    }
    for (const t of tiles) {
      let held = 0;
      if (pace) for (const g of hands) {
        const d = Math.hypot(t.x - g.x, t.y - g.y); if (d > g.r || !g.press) continue;
        const grip = Math.min(1, (1 - (d / g.r) ** 4) * 70 * dt) * g.press; held = 1; // a palm carries every tile under it as one raft, turning with the hand
        t.vx += (g.vx - g.turn * (t.y - g.y) - t.vx) * grip; t.vy += (g.vy + g.turn * (t.x - g.x) - t.vy) * grip; t.va += (g.turn - t.va) * grip;
        if (t.up === 1 && !t.turning && random() < dt * 3) t.turning = true;
      }
      t.held = held;
      const v = Math.hypot(t.vx, t.vy); const slow = Math.max(0, 1 - (held ? .6 : 2.6) * dt / Math.max(v, 1e-6)); // the board takes the same speed off every moment
      t.vx *= slow; t.vy *= slow; const spin = Math.max(0, 1 - 45 * dt / Math.max(Math.abs(t.va), 1e-6)); t.va = Math.max(-5, Math.min(5, t.va * spin));
      t.x += t.vx * dt; t.y += t.vy * dt; t.a += t.va * dt;
      if (calm && t.wait !== undefined && (t.wait -= dt) < 0) { t.turning = t.up > 0; t.wait = undefined; }
      if (t.turning) { t.up = Math.max(0, t.up - dt / .16); if (!t.up) t.turning = false; }
    }
    separate(22, bumps);
    return bumps;
  }
  separate(260, null);
  return { tiles, hands, step, rest: () => { calm = true; for (const t of tiles) if (t.up === 1) t.wait = random() * .22; } };
}
