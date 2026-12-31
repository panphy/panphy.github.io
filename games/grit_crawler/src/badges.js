// The trophies: stickers on one sheet, drawn from models of the real obstacles, and the code that carries them between devices.
import { TROPHIES, WINS, trophyName } from './trail.js?v=20261231n'; import { foil } from './foil.js?v=20261231n';
/** a trophy won this many times turns to foil */
export const FOIL = 7, MOST = 1023;
/** n is how often it has been won: 0 is not earned yet */
export const badge = (t, n) => { const i = TROPHIES.indexOf(t), at = `${i % 5 * 25}% ${(i / 5 | 0) * 100 / 7}%`; return n >= FOIL ? foil(at) : n ? `<i class="badge" style="background-image:url(./grit_crawler/img/t1.webp);background-position:${at}"></i>` : '<svg class="badge no" viewBox="-3 -3 70 70" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="currentColor" fill-opacity=".08" stroke="currentColor" stroke-opacity=".38" stroke-width="2" stroke-dasharray="5 5.800"/><path d="M25.500 26a6.500 6.500 0 1 1 9.800 5.600c-2.300 1.400-3.300 2.400-3.300 5M32 43v.1" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/></svg>'; };

/* ---------- a save code: how often each trophy was won, then a check so a slip of the finger is caught. One letter each up to 30; a Z and two more for a larger number.
   It starts with a Z, which the older codes, two bits for each trophy, never did */
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', sum = L => L.reduce((h, v) => (h * 33 + v + 7) % 1021, 5);
export function toCode(tro) { const d = [31]; for (const t of TROPHIES) { const n = Math.min(MOST, tro[t] || 0); n < 31 ? d.push(n) : d.push(31, n >> 5, n & 31); } const s = sum(d); d.push(s >> 5, s & 31); return d.map(v => ABC[v]).join('').replace(/.{4}(?=.)/g, '$&-'); }
/** the trophies in a code, or null when it is not one */
export function fromCode(s) { const d = [...s.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')].map(c => ABC.indexOf(c)); if (d.length < 12 || d.includes(-1)) return null; const e = d.splice(-2); if (sum(d) !== e[0] * 32 + e[1]) return null; const o = {};
  if (d[0] === 31) { for (let i = 1, j = 0; i < d.length; j++) { let n = d[i++]; if (n === 31) { n = d[i] * 32 + d[i + 1]; i += 2; } if (TROPHIES[j] && n) o[TROPHIES[j]] = n; } return o; } if (d.length % 2) return null;
  for (let i = 0; i < d.length; i += 2) { let n = d[i] * 32 + d[i + 1]; for (let j = 4; j >= 0; j--) { const t = TROPHIES[i / 2 * 5 + j], v = n & 3; if (t && v) o[t] = 1; n >>= 2; } } return o; }
export { WINS, trophyName };
