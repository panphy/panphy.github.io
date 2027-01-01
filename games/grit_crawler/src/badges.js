// The trophies: stickers on one sheet, drawn from models of the real obstacles.
import { TROPHIES, WINS, trophyName } from './trail.js?v=20270101f'; import { foil } from './foil.js?v=20270101f';
/** a trophy won this many times turns to foil */
export const FOIL = 7, MOST = 1023;
/** n is how often it has been won: 0 is not earned yet */
export const badge = (t, n) => { const i = TROPHIES.indexOf(t), at = `${i % 5 * 25}% ${(i / 5 | 0) * 100 / 7}%`; return n >= FOIL ? foil(at) : n ? `<i class="badge" style="background-image:url(./grit_crawler/img/t1.webp);background-position:${at}"></i>` : '<svg class="badge no" viewBox="-3 -3 70 70" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="currentColor" fill-opacity=".08" stroke="currentColor" stroke-opacity=".38" stroke-width="2" stroke-dasharray="5 5.800"/><path d="M25.500 26a6.500 6.500 0 1 1 9.800 5.600c-2.300 1.400-3.300 2.400-3.300 5M32 43v.1" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/></svg>'; };
export { WINS, trophyName };
