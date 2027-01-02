/* The portraits at the table: whose face is where, and what each one makes of the game. A face shows only what everyone at the
   table can see, so a computer player's never gives its hand away. The player's own also knows that the hand is ready. */
import { WHO, createFace } from './faces.js';
import { h } from './ui.js';

const WIDE = 212; const TALL = 216; // the part of a portrait's own units that is drawn, with room for stars and sweat
const AT = [[.2, 1], [1, 0], [.5, 0], [0, 0]]; // where the four portraits are on the screen, for who looks where
const DOZE = [0, 26000, 38000, 32000]; // how long each computer player waits for the player before dropping off
export const someFace = (taken = []) => { const free = WHO.filter((face) => !taken.includes(face)); return free[Math.floor(Math.random() * free.length)]; };
export const known = (face) => WHO.includes(face);
export const guess = (name) => WHO[[...`${name}`].reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 7) % WHO.length]; // for a friend whose page says nothing of a face

/* faceAt(seat): which face sits there. still: a media query, true for people who want no motion. */
export function createCast({ faceAt, still }) {
  const all = new Set(); let frame = 0; let before = 0;
  function add(name, label = null) {
    const el = h('canvas.face', label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }); const it = { el, face: createFace(name), was: 0, stale: true };
    all.add(it); wake(); return it;
  }
  function paint(it) {
    const dpr = Math.min(3, devicePixelRatio || 1); const w = Math.round(it.el.clientWidth * dpr); if (!w) return;
    const tall = Math.round(w * TALL / WIDE); if (it.el.width !== w || it.el.height !== tall) { it.el.width = w; it.el.height = tall; }
    const g = it.el.getContext('2d'); const k = w / WIDE; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, tall); g.setTransform(k, 0, 0, k, 6 * k, 14 * k); it.face.draw(g); it.stale = false;
  }
  function turn(now) {
    frame = 0; const dt = Math.min(.1, (now - before) / 1000);
    if (dt < .03 && !still.matches) { frame = requestAnimationFrame(turn); return; } // thirty pictures a second are plenty
    before = now; doze(now); let any = false;
    for (const it of all) {
      if (covered && seats.includes(it)) continue;
      if (!it.el.isConnected) { if (!seats.includes(it)) all.delete(it); continue; }
      any = true; if (still.matches) it.face.settle(); else it.face.step(dt); if (it.stale || it.face.moved || still.matches) paint(it);
    }
    if (any && !still.matches && !document.hidden) frame = requestAnimationFrame(turn);
  }
  function wake() { if (!frame) frame = requestAnimationFrame(turn); }
  const again = () => { for (const it of all) it.stale = true; wake(); };
  document.addEventListener('visibilitychange', wake); still.addEventListener('change', again); addEventListener('resize', again);

  let covered = false; // the score sheet lies over the table
  const seats = [0, 1, 2, 3].map(() => add(WHO[0])); const moods = ['calm', 'calm', 'calm', 'calm'];
  let ended = false; let ready = false; let last = [{}]; let asking = null; let alone = false;
  const set = (seat, mood) => { moods[seat] = mood; seats[seat].face.set(mood); };
  function doze(now) { if (alone && asking !== null) for (const s of [1, 2, 3]) if (now - asking > DOZE[s] && moods[s] !== 'sleep') { set(s, 'sleep'); seats[s].face.look(null); } }

  return {
    seat: (seat) => { const it = seats[seat]; it.face.name = faceAt(seat); wake(); return it.el; },
    // One more portrait, for a sheet: it keeps moving for as long as it is on the page.
    portrait(name, mood = 'calm', label = null) { const it = add(name, label); it.face.set(mood); it.face.settle(); it.el.react = (what, s) => { it.face.react(what, s); wake(); }; return it.el; },
    react(seat, mood, s) { seats[seat].face.react(mood, s); wake(); },
    cover(yes) { covered = yes; wake(); },
    start() { last = [{}]; ended = false; ready = false; asking = null; for (const s of [0, 1, 2, 3]) set(s, 'calm'); },
    ready(yes) { if (ready !== yes) { ready = yes; this.follow(...last); } },
    // The player is being waited for. The others nod off after a while, but only in a game against the computer.
    ask(solo) { asking = performance.now(); alone = solo; },
    // What the game looks like now. out: who the computer is playing for.
    follow(state, out = []) {
      last = [state, out]; if (ended || !state.players) return;
      const acting = state.phase === 'turn' || state.phase === 'flower' ? state.turn : null;
      const near = [0, 1, 2, 3].filter((s) => state.players[s].melds.length > 2); // three sets on the table: everyone can see what is coming
      for (const s of [0, 1, 2, 3]) {
        if (asking !== null && moods[s] === 'sleep' && alone && s) continue;
        set(s, out[s] ? 'sleep' : near.some((n) => n !== s) ? 'nervous' : s === 0 && ready ? 'smug' : acting === s && s ? 'think' : 'calm');
        const { face } = seats[s]; const to = acting ?? state.last?.seat ?? null;
        if (out[s] || to === null) face.look(null); else if (to === s) face.look(s ? 0 : .5, s ? .7 : .9); else { const x = AT[to][0] - AT[s][0]; const y = AT[to][1] - AT[s][1]; const d = Math.hypot(x, y); face.look(x / d, y / d); }
      }
      wake();
    },
    // Something happened: an event of game.js.
    event(e) {
      if (asking !== null) { asking = null; for (const s of [1, 2, 3]) if (moods[s] === 'sleep') { set(s, 'calm'); seats[s].face.react('shock', .8); } }
      if (e.type === 'flowers') seats[e.seat].face.react('smug', 1.4);
      if (!['chow', 'pong', 'kong', 'kongCall'].includes(e.type)) return;
      seats[e.seat].face.react('call', 1.3); if (e.from !== null && e.from !== undefined) seats[e.from].face.react(e.type === 'chow' ? 'think' : 'cross', 1.9);
    },
    // The hand is over. Whoever threw the winning tile takes it hardest.
    end({ winners, from, change }) {
      if (ended) return; ended = true; asking = null;
      for (const s of [0, 1, 2, 3]) {
        const won = winners.some((w) => w.seat === s); const { face } = seats[s]; set(s, moodOf(s, { winners, from, change }));
        if (won) face.look(null); else if (winners.length) { const x = AT[winners[0].seat][0] - AT[s][0]; face.look(x, 0); if (s === from) face.react('shock', 1.3); } else face.look(null);
      }
      wake();
    }
  };
}
function moodOf(seat, { winners, from, change }) {
  if (winners.some((w) => w.seat === seat)) return 'win';
  if (!winners.length) return 'think';
  return seat === from ? 'cry' : change[seat] < 0 ? 'lose' : 'smug';
}
