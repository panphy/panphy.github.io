// The 144 tiles. Each has its own number, 0 to 143, so that the table can follow one tile about.
// kindOf(tile) is what it shows:
//   0–8 characters (萬), 9–17 dots (筒), 18–26 bamboo (索), 27–30 winds 東南西北, 31–33 dragons 中發白,
//   34–37 seasons 春夏秋冬, 38–41 flowers 梅蘭菊竹 (one of each; four of every other kind).
export const EAST = 27;
export const RED = 31;
export const FLOWER = 34;
export const KINDS = 34; // kinds that make up a hand

export const kindOf = (tile) => (tile < 136 ? tile >> 2 : FLOWER + tile - 136);
export const isFlower = (tile) => tile >= 136;
export const isHonor = (kind) => kind >= EAST;
export const suitOf = (kind) => (kind >= EAST ? 3 : Math.floor(kind / 9));
export const rankOf = (kind) => (kind >= EAST ? 0 : (kind % 9) + 1);
export const isTerminal = (kind) => kind < EAST && (kind % 9 === 0 || kind % 9 === 8);
// The wind a flower belongs to: 0 東 … 3 北.
export const flowerWind = (kind) => (kind - FLOWER) % 4;

export const NAMES = [
  ...['萬', '筒', '索'].flatMap((suit) => [...'一二三四五六七八九'].map((n) => n + suit)),
  ...'東南西北中發白春夏秋冬梅蘭菊竹'
];
export const nameOf = (kind) => NAMES[kind];

// '123m55p東東' as kinds, for tests and debugging: m 萬, p 筒, s 索.
export function parse(text) {
  const kinds = [];
  let digits = [];
  for (const c of text.replace(/\s/g, '')) {
    if (/[1-9]/.test(c)) { digits.push(Number(c)); continue; }
    const suit = 'mps'.indexOf(c);
    if (suit >= 0) { kinds.push(...digits.map((d) => suit * 9 + d - 1)); digits = []; continue; }
    const kind = NAMES.indexOf(c);
    if (kind < 0 || digits.length) throw new Error(`Cannot read tiles: ${text}`);
    kinds.push(kind);
  }
  if (digits.length) throw new Error(`Cannot read tiles: ${text}`);
  return kinds;
}

export function countKinds(kinds) {
  const counts = new Array(KINDS).fill(0);
  for (const kind of kinds) counts[kind]++;
  return counts;
}

// A whole number from 0 to n − 1 from the browser's or server's secure source, so that nobody can work
// out the wall. Values that would favor some numbers are thrown away.
export function secureInt(n) {
  const limit = Math.floor(0x100000000 / n) * n;
  const box = new Uint32Array(1);
  do crypto.getRandomValues(box); while (box[0] >= limit);
  return box[0] % n;
}

// A repeatable source for tests and practice games.
export function seededInt(seed) {
  let a = seed >>> 0;
  return (n) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 0x100000000) * n);
  };
}

export function shuffledWall(randomInt = secureInt) {
  const wall = Array.from({ length: 144 }, (_, i) => i);
  for (let i = wall.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [wall[i], wall[j]] = [wall[j], wall[i]];
  }
  return wall;
}
