// A QR code for a short text (byte mode, error correction M, up to 106 bytes): an array of rows of true for dark, or null
// if the text is too long. The numbers are from ISO/IEC 18004, for versions 1 to 6.
const TOTAL = [26, 44, 70, 100, 134, 172]; const CHECK = [10, 16, 26, 18, 24, 16]; const BLOCKS = [1, 1, 1, 2, 2, 4];

// Arithmetic in GF(256)
const EXP = []; const LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
const times = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

function checkWords(data, n) {
  let factor = [1];
  for (let i = 0; i < n; i++) factor = [...factor, 0].map((c, k) => c ^ times(factor[k - 1] ?? 0, EXP[i]));
  const rest = [...data, ...new Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const lead = rest[i]; if (lead) factor.forEach((c, k) => { rest[i + k] ^= times(c, lead); }); }
  return rest.slice(data.length);
}

function words(bytes, v) {
  const room = TOTAL[v] - CHECK[v] * BLOCKS[v];
  const bits = [0, 1, 0, 0]; const add = (value, n) => { for (let i = n - 1; i >= 0; i--) bits.push((value >> i) & 1); };
  add(bytes.length, 8); bytes.forEach((b) => add(b, 8)); add(0, Math.min(4, room * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const all = []; for (let i = 0; i < bits.length; i += 8) all.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0xec; all.length < room; pad ^= 0xec ^ 0x11) all.push(pad);
  // The words of the blocks take turns; these versions have blocks of one length.
  const long = room / BLOCKS[v]; const blocks = Array.from({ length: BLOCKS[v] }, (_, i) => all.slice(i * long, (i + 1) * long));
  const checks = blocks.map((b) => checkWords(b, CHECK[v]));
  return [blocks, checks].flatMap((set) => set[0].flatMap((_, i) => set.map((b) => b[i])));
}

const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
  (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];

// How hard a pattern is to read, by the four rules of the standard.
function trouble(m) {
  const n = m.length; let sum = 0; let dark = 0;
  for (const line of [...m, ...m.map((_, x) => m.map((row) => row[x]))]) {
    const s = line.map(Number).join('');
    for (const run of s.match(/0+|1+/g)) if (run.length > 4) sum += run.length - 2;
    for (const mark of ['10111010000', '00001011101']) for (let i = s.indexOf(mark); i >= 0; i = s.indexOf(mark, i + 1)) sum += 40;
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (m[y][x]) dark++;
    if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) sum += 3;
  }
  return sum + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
}

export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const v = TOTAL.findIndex((total, i) => bytes.length + 2 <= total - CHECK[i] * BLOCKS[i]);
  if (v < 0) return null;
  const n = 21 + v * 4; const m = Array.from({ length: n }, () => new Array(n).fill(null));
  const square = (cx, cy, r, dark) => { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (m[y]?.[x] !== undefined) m[y][x] = dark(Math.max(Math.abs(x - cx), Math.abs(y - cy))); };
  for (const [x, y] of [[3, 3], [n - 4, 3], [3, n - 4]]) square(x, y, 4, (d) => d < 2 || d === 3);
  if (v) square(n - 7, n - 7, 2, (d) => d !== 1);
  for (let i = 8; i < n - 8; i++) m[6][i] = m[i][6] = i % 2 === 0;
  // Two copies of the format: the level and the mask
  const format = (to, mask) => {
    let rest = mask << 10; for (let i = 14; i >= 10; i--) if ((rest >> i) & 1) rest ^= 0x537 << (i - 10); // level M is 00
    const bits = ((mask << 10) | rest) ^ 0x5412; const bit = (i) => Boolean((bits >> i) & 1);
    for (let i = 0; i < 15; i++) {
      to[i < 6 ? i : i < 8 ? i + 1 : n - 15 + i][8] = bit(i);
      to[8][i < 8 ? n - 1 - i : i === 8 ? 7 : 14 - i] = bit(i);
    }
    to[n - 8][8] = true;
  };
  format(m, 0);
  const free = []; // where the data goes: up and down in columns two wide
  for (let right = n - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right--;
    for (let i = 0; i < n; i++) for (const x of [right, right - 1]) { const y = up ? n - 1 - i : i; if (m[y][x] === null) free.push([x, y]); }
  }
  const data = words(bytes, v).flatMap((w) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => (w >> i) & 1));
  return MASKS.map((mask, k) => {
    const made = m.map((row) => row.slice());
    free.forEach(([x, y], i) => { made[y][x] = Boolean((data[i] ?? 0) ^ (mask(x, y) === 0)); });
    format(made, k);
    return { made, sum: trouble(made) };
  }).reduce((a, b) => (b.sum < a.sum ? b : a)).made;
}
