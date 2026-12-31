// A QR code as the face of a mahjong tile. Every module of the code is there, dark at its middle, with the clear margin
// of four that readers need inside the outline. The three eyes are drawn like circles, single modules like dots, and short upright runs like bamboo.
const INK = '#1b1f4a'; const RED = '#b3261b'; const GREEN = '#14633f'; const LINE = '#231528';
const EDGE = 5; // four, and room for the outline

export function tileCode(rows) {
  const n = rows.length; const face = n + EDGE * 2; const f = (v) => +v.toFixed(2);
  const eye = (x, y) => (x < 7 && (y < 7 || y > n - 8)) || (x > n - 8 && y < 7);
  const dark = (x, y) => Boolean(rows[y]?.[x]) && !eye(x, y);
  const alone = (x, y) => !dark(x - 1, y) && !dark(x + 1, y);
  let ink = ''; let dots = ''; let bamboo = '';
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
    const X = x + EDGE; const Y = y + EDGE; const up = dark(x, y - 1); const down = dark(x, y + 1); const left = dark(x - 1, y); const right = dark(x + 1, y);
    if (!dark(x, y)) { // ink gathers a little where strokes meet
      for (const [a, b, dx, dy] of [[left, up, -1, -1], [right, up, 1, -1], [right, down, 1, 1], [left, down, -1, 1]]) {
        if (a && b && dark(x + dx, y + dy)) { const cx = X + (dx > 0); const cy = Y + (dy > 0); ink += `M${cx} ${cy}v${-dy * .28}q0 ${dy * .28} ${-dx * .28} ${dy * .28}z`; }
      }
      continue;
    }
    if (!up && !left && !right) { // the top of an upright run
      let long = 1; while (dark(x, y + long) && alone(x, y + long)) long++;
      if (!dark(x, y + long) && long < 5) {
        if (long === 1) dots += `<circle cx="${X + .5}" cy="${Y + .5}" r=".5"/>`;
        else for (let i = 0; i < long; i++) bamboo += `<rect x="${f(X + .06)}" y="${f(Y + i - .02)}" width=".88" height="1.04" rx=".3"/>`;
        y += long - 1; continue;
      }
    }
    const r = .42; const [a, b, c, d] = [[up, left], [up, right], [down, right], [down, left]].map(([p, q]) => (p || q ? 0 : r));
    ink += `M${X + a} ${Y}H${X + 1 - b}q${b} 0 ${b} ${b}V${Y + 1 - c}q0 ${c} ${-c} ${c}H${X + d}q${-d} 0 ${-d} ${-d}V${Y + a}q0 ${-a} ${a} ${-a}z`;
  }
  const petals = Array.from({ length: 8 }, (_, i) => `<circle cx="${f(1.02 * Math.cos(i * Math.PI / 4))}" cy="${f(1.02 * Math.sin(i * Math.PI / 4))}" r=".55"/>`).join('');
  const eyes = [[3, 3, INK, RED], [n - 4, 3, RED, GREEN], [3, n - 4, GREEN, INK]].map(([x, y, ring, heart]) => `<g transform="translate(${x + EDGE + .5} ${y + EDGE + .5})"><circle r="3" fill="none" stroke="${ring}"/><g fill="${heart}"><circle r="1.2"/>${petals}</g></g>`).join('');
  const box = (y, h, more) => `<rect x=".3" y="${y}" width="${face}" height="${h}" rx="2.6" ${more}/>`;
  // One solid tile: a green back and an ivory front, with a single outline round both.
  return `<svg viewBox="0 0 ${face + .6} ${face + 4.6}">${box(.3, face + 4, 'fill="#1f8a5b"')}${box(.3, face + 1.9, 'fill="#d3c8aa"')}${box(.3, face, 'fill="#fffdf2"')}${box(.3, face + 4, `fill="none" stroke="${LINE}" stroke-width=".6"`)}`
    + `<path d="M3 ${face + 3.2}H${face * .4}" stroke="#7fd0a4" stroke-width=".45" stroke-linecap="round"/><path d="${ink}" fill="${INK}"/><g fill="${RED}">${dots}</g><g fill="${GREEN}">${bamboo}</g>${eyes}</svg>`;
}
