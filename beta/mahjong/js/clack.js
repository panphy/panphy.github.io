/* The sound of mahjong tiles, worked out from how they knock together. No recordings, no page: numbers in, samples out.
     tile     two tiles touching: a very short, bright contact
     board    a tile put down on the wooden board: the contact, then the board answers
     slam     a tile brought down hard: a deep board, and the tile rattles
     slide    a tile pushed along the paper on the table
     room     the echo of a small tiled flat, for a convolver
   A tile is a small solid block, so its own notes are mostly too high to hear and die in a few thousandths of a second. What
   is heard is the contact (shorter and brighter the harder the knock), the tile shaking on whatever it touches, and the board. */

export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// How strongly a contact lasting `long` seconds drives a note at f.
const drive = (f, long) => { const x = f * long; return Math.abs(1 - 4 * x * x) < 1e-3 ? Math.PI / 4 : Math.abs(Math.cos(Math.PI * x) / (1 - 4 * x * x)); };

// One knock added to `out` at `at` seconds.
function knock(out, rate, random, { at = 0, hard = .5, board = 0, deep = 1, size = 1 }) {
  const near = (x, by) => x * (1 + (random() - .5) * 2 * by);
  const long = near(.00034 - .00021 * hard, .12) * (board ? 1.35 : 1);
  const start = Math.floor(at * rate);
  const ring = (f, level, fade) => {
    if (f > rate * .45) return;
    const n = Math.min(out.length - start, Math.ceil(fade * 7 * rate)); const w = 2 * Math.PI * f / rate; const phase = random() * .6;
    const amp = level * drive(f, long) * hard; const rise = Math.max(1, long * rate);
    for (let i = 0; i < n; i++) out[start + i] += amp * Math.min(1, i / rise) * Math.exp(-i / (fade * rate)) * Math.sin(w * i + phase);
  };
  // the block itself
  for (const [f, level, fade] of [[7100, .30, .0030], [9800, .30, .0024], [12600, .24, .0019], [15400, .16, .0015]]) ring(near(f, .07) / size, level, near(fade, .25));
  // the tile shaking against what it touches: the body of the clack
  for (const [f, level, fade] of [[2350, .85, .0042], [3300, 1, .0036], [4700, .75, .0028]]) ring(near(f, .09) / size * (board ? .84 : 1), level * (board ? .8 : 1), near(fade, .2));
  // rough faces meeting
  let last = 0; const n = Math.min(out.length - start, Math.ceil(.006 * rate));
  for (let i = 0; i < n; i++) { const x = random() * 2 - 1; out[start + i] += (x - last * .55) * hard * .34 * Math.exp(-i / (.0011 * rate)); last = x; }
  // the board, held down by its paper: many low notes, each dying quickly
  if (board) for (const [f, level, fade] of [[132, .55, .040], [187, .8, .036], [263, .9, .030], [341, .75, .026], [452, .7, .021], [598, .6, .017], [780, .5, .013], [1040, .42, .010], [1390, .34, .008], [1820, .26, .006]]) ring(near(f, .03) / deep, level * board * (f < 300 ? deep : 1), near(fade, .12) * deep);
}

function finish(out, rate, fade = .004, peak = 0) {
  if (peak) { const top = out.reduce((m, x) => Math.max(m, Math.abs(x)), 0); for (let i = 0; i < out.length; i++) out[i] *= peak / top; }
  const n = Math.floor(fade * rate); for (let i = 0; i < n; i++) out[out.length - 1 - i] *= i / n;
  return out;
}
const blank = (seconds, rate) => new Float32Array(Math.ceil(seconds * rate));

export const KINDS = {
  tile(rate, random) {
    const out = blank(.05, rate); const hard = .55 + random() * .3;
    knock(out, rate, random, { hard, size: .94 + random() * .12 });
    if (random() < .55) knock(out, rate, random, { at: .004 + random() * .011, hard: hard * (.2 + random() * .25) });
    return finish(out, rate, .004, .8);
  },
  // It meets the board on an edge, then falls flat with a few quick bounces.
  board(rate, random) {
    const out = blank(.30, rate); let hard = .62 + random() * .16;
    knock(out, rate, random, { hard, board: .14 });
    let at = .016 + random() * .012; let gap = at;
    for (let i = 0; i < 4; i++) { hard *= .42 + random() * .16; knock(out, rate, random, { at, hard, board: .1 }); gap *= .5 + random() * .12; at += gap; }
    return finish(out, rate, .004, .8);
  },
  slam(rate, random) {
    const out = blank(.5, rate);
    knock(out, rate, random, { hard: 1, board: .27, deep: 1.18 }); knock(out, rate, random, { at: .0021, hard: .7 });
    let at = .034 + random() * .01; let gap = at; let hard = .36;
    for (let i = 0; i < 6; i++) { knock(out, rate, random, { at, hard, board: .09 }); gap *= .66 + random() * .1; at += gap; hard *= .66; }
    return finish(out, rate, .004, .8);
  },
  slide(rate, random) {
    const out = blank(.22, rate); let low = 0; let high = 0; let grip = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / out.length; const x = random() * 2 - 1;
      if (random() < 420 / rate) grip = .5 + random(); grip *= 1 - 260 / rate; // the paper catches the tile again and again
      low += (x - low) * .2; high += (low - high) * .07;
      out[i] = (low - high) * Math.sin(Math.PI * t ** .7) * (.16 + grip * .3);
    }
    return finish(out, rate, .004, .4);
  }
};

// Bare walls, a tiled floor and a low ceiling: a few clear echoes, then a short tail that loses its brightness first.
export function room(rate, random, seconds = .42) {
  return [0, 1].map(() => {
    const out = blank(seconds, rate); let smooth = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / rate; if (t < .009) continue;
      smooth += (random() * 2 - 1 - smooth) * Math.max(.12, .72 - t * 2.2);
      out[i] = smooth * Math.exp(-t / .072) * .16;
    }
    for (const [t, level] of [[.0061, .5], [.0094, .42], [.0137, .36], [.0192, .27], [.0268, .2]]) { const i = Math.floor((t + random() * .0022) * rate); out[i] += level * (random() < .5 ? -1 : 1); out[i + 1] += level * .4; }
    return finish(out, rate, .05);
  });
}

// Four pairs of hands pushing tiles in circles: when each knock falls, how hard, and where from (-1 left to 1 right).
export function washing(seconds, random, rateOf = 78) {
  const hands = [-.6, -.1, .25, .65].map((x) => ({ x, beat: 1.25 + random() * .55, phase: random() * Math.PI * 2 }));
  const list = [];
  for (let at = 0; at < seconds; at += -Math.log(1 - random() * .999) / rateOf) {
    const whole = Math.min(1, at / .18) * Math.min(1, (seconds - at) / .32);
    const hand = hands[Math.floor(random() * 4)]; const push = .5 + .5 * Math.sin(at * hand.beat * Math.PI * 2 + hand.phase);
    if (random() > whole * (.25 + .75 * push)) continue;
    list.push({ at, loud: (.10 + .55 * random() ** 3) * (.55 + .45 * push), pan: Math.max(-1, Math.min(1, hand.x + (random() - .5) * .5)), kind: random() < .8 ? 'tile' : 'board' });
  }
  return list;
}
