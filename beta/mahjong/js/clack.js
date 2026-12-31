/* The sound of mahjong tiles, built to match measurements of real ones. No recordings, no page: numbers in, samples out.
     tile     two tiles clicking together
     board    a tile put down on the table: a dry slap, then it settles
     slam     a tile brought down hard
     rattle   a second and a half of a heap of tiles rubbing together
     room     a little of the room, for a convolver
   What real tiles do: a hit is not a note but a crack spread from 500 Hz to 13 kHz, with a hump that sits somewhere else every
   time (700-1300 Hz when a flat side meets the table, 3-7 kHz when edges meet). It is made of a few contacts within some
   thousandths of a second, loses most of itself in the first five, and the rest fades more slowly. */

export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Loudness of an average hit, third of an octave by third, from 100 Hz up, in decibels.
const PLAIN = [-24, -22, -21, -19, -17, -14, -12, -10, -7, -5, -4, -4, -5, -5, -5, -5, -6, -6, -6, -6, -8, -12, -21];
const plain = (f) => { const x = Math.max(0, Math.min(21.99, Math.log2(f / 100) * 3)); const i = Math.floor(x); return 10 ** ((PLAIN[i] + (PLAIN[i + 1] - PLAIN[i]) * (x - i)) / 20); };
const FADE = [[.62, .0032], [.30, .0135], [.085, .036]];

// One contact. humps: [middle in Hz, width in octaves, strength]
function contact(rate, random, humps, { floor = .4, seconds = .11 } = {}) {
  const n = Math.ceil(seconds * rate); const out = new Float32Array(n); const N = 150; const top = Math.min(15500, rate * .45);
  const curves = FADE.map(([level, fall]) => { const c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = level * Math.exp(-i / rate / fall); return c; });
  const sums = curves.map(() => new Float32Array(n));
  for (let m = 0; m < N; m++) {
    const f = 120 * (top / 120) ** ((m + random()) / N); let level = plain(f) * floor;
    for (const [mid, width, strength] of humps) level += strength * Math.exp(-.5 * (Math.log2(f / mid) / width) ** 2);
    const a = level * (.35 + 1.3 * random()); const w = 2 * Math.PI * f / rate; const phase = random() * 2 * Math.PI;
    const turn = 2 * Math.cos(w);
    sums.forEach((s, k) => { // each part of the fade holds its own share of every note
      const b = a * (.6 + .8 * random()); let y1 = b * Math.sin(phase - w); let y2 = b * Math.sin(phase - 2 * w); const last = k ? n : Math.min(n, Math.ceil(.03 * rate));
      for (let i = 0; i < last; i++) { const y = turn * y1 - y2; s[i] += y; y2 = y1; y1 = y; }
    });
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) out[i] += sums[k][i] * curves[k][i];
  const rise = Math.ceil(.00012 * rate); for (let i = 0; i < rise; i++) out[i] *= i / rise;
  return out;
}
const between = (random, a, b) => a + random() * (b - a);
const slap = (rate, random) => contact(rate, random, [[between(random, 680, 1250), .45, 1], [between(random, 1900, 3300), .3, .55], [between(random, 4200, 7000), .4, .3]]);
const click = (rate, random) => { const f = between(random, 3000, 6600); return contact(rate, random, [[f, .42, 1], [f * between(random, 1.5, 1.9), .3, .5], [between(random, 900, 1900), .4, .16]], { floor: .28 }); };

function add(out, wave, at, level) { const s = Math.floor(at); for (let i = Math.max(0, -s); i < wave.length && s + i < out.length; i++) out[s + i] += wave[i] * level; }
function finish(out, rate, peak) {
  const top = out.reduce((m, x) => Math.max(m, Math.abs(x)), 0) || 1; const n = Math.floor(.006 * rate);
  for (let i = 0; i < out.length; i++) out[i] *= peak / top * Math.min(1, (out.length - 1 - i) / n);
  return out;
}
const blank = (seconds, rate) => new Float32Array(Math.ceil(seconds * rate));

export const KINDS = {
  tile(rate, random) {
    const out = blank(.13, rate); let at = 0; let level = 1;
    for (let i = 0; i < 1 + Math.floor(random() * 3); i++) { add(out, click(rate, random), at * rate, level); at += between(random, .0006, .0032); level *= between(random, .35, .85); }
    return finish(out, rate, .9);
  },
  board(rate, random) {
    const out = blank(.24, rate);
    if (random() < .7) add(out, click(rate, random), 0, .22); // an edge touches first
    let at = between(random, .0004, .0024); add(out, slap(rate, random), at * rate, 1);
    if (random() < .6) add(out, slap(rate, random), (at + between(random, .001, .003)) * rate, .5);
    let level = between(random, .16, .34);
    for (let i = 0; i < 1 + Math.floor(random() * 3); i++) { at += between(random, .009, .042); add(out, random() < .5 ? click(rate, random) : slap(rate, random), at * rate, level); level *= .55; }
    return finish(out, rate, .9);
  },
  slam(rate, random) {
    const out = blank(.34, rate); const low = () => contact(rate, random, [[between(random, 420, 720), .5, .9], [between(random, 900, 1400), .4, .9], [between(random, 2300, 3600), .5, .7]], { floor: .7, seconds: .16 });
    add(out, low(), 0, 1); add(out, low(), between(random, .0012, .003) * rate, .8); add(out, click(rate, random), .0008 * rate, .6);
    let at = .02; let level = .34; for (let i = 0; i < 5; i++) { at += between(random, .012, .03); add(out, random() < .6 ? click(rate, random) : slap(rate, random), at * rate, level); level *= .72; }
    return finish(out, rate, .95);
  },
  rattle(rate, random) {
    const n = Math.ceil(1.5 * rate); const long = new Float32Array(n); const bank = Array.from({ length: 14 }, () => click(rate, random)); bank.push(slap(rate, random), slap(rate, random), slap(rate, random), slap(rate, random));
    for (let i = 0; i < 950; i++) { // runs round, so that it can repeat without a seam
      const wave = bank[Math.floor(random() * bank.length)]; const s = Math.floor(random() * n); const level = (random() < .5 ? -1 : 1) * (.06 + random() ** 5);
      for (let k = 0; k < wave.length; k++) long[(s + k) % n] += wave[k] * level;
    }
    const top = long.reduce((m, x) => Math.max(m, Math.abs(x)), 0); return long.map((x) => x / top * .9);
  }
};

export function room(rate, random, seconds = .22) {
  return [0, 1].map(() => {
    const out = blank(seconds, rate); let smooth = 0;
    for (let i = Math.floor(.007 * rate); i < out.length; i++) { smooth += (random() * 2 - 1 - smooth) * .55; out[i] = smooth * Math.exp(-i / rate / .04) * .12; }
    for (const [t, level] of [[.0071, .3], [.0113, .24], [.0174, .16]]) out[Math.floor((t + random() * .002) * rate)] += level * (random() < .5 ? -1 : 1);
    return out.map((x, i) => x * Math.min(1, (out.length - 1 - i) / (.03 * rate)));
  });
}
