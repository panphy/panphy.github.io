/* What people at a table with friends say to each other: a phrase from a short list, in a speech bubble, with a face to match.
   A bubble and its tail are one closed line. Places and sizes are in the table's own units (--u). */
import { t } from './text.js';
import { h } from './ui.js';

// What can be said, in the order it is offered, and the face that goes with it. The words are in text.js, as say_<name>.
export const SAYINGS = { hurry: 'cross', nice: 'win', what: 'shock', thanks: 'smug', sorry: 'nervous', wait: 'think' };
const SHOWN = 3400;
const PAUSE = 5000; // before the same player can say something more; the table server allows a little less
const GAP = 12; // from a portrait to its bubble, which the tail crosses

const f = (n) => n.toFixed(1);
// From the edge at a, out to the tip, and back in at b, a little bent.
function tail(a, tip, b) {
  const bend = (p) => `Q${f((p[0] + tip[0]) / 2 + (tip[1] - p[1]) * .12)} ${f((p[1] + tip[1]) / 2)} `;
  return `${bend(a)}${f(tip[0])} ${f(tip[1])}${bend(b)}${f(b[0])} ${f(b[1])}`;
}
export function oval(w, tall, tip) {
  const rx = w / 2; const ry = tall / 2; const on = (a) => [rx + rx * Math.cos(a), ry + ry * Math.sin(a)];
  const at = (tip[1] < 0 ? -1 : 1) * Math.acos(Math.max(-.66, Math.min(.66, (tip[0] - rx) / rx))); // never where the oval turns upright
  const open = 7.5 / Math.hypot(rx * Math.sin(at), ry * Math.cos(at)); const a = on(at - open); const b = on(at + open);
  return `M${f(b[0])} ${f(b[1])}A${f(rx)} ${f(ry)} 0 1 1 ${f(a[0])} ${f(a[1])}${tail(a, tip, b)}Z`;
}
// A box with round corners, and the tail from its bottom edge.
export function box(w, tall, tip, r = 22) {
  const x = Math.max(r + 9, Math.min(w - r - 9, tip[0] + 12)); const turn = (dx, dy) => `a${r} ${r} 0 0 1 ${dx} ${dy}`;
  return `M${r} 0H${f(w - r)}${turn(r, r)}V${f(tall - r)}${turn(-r, r)}H${f(x + 9)}${tail([x + 9, tall], tip, [x - 9, tall])}H${r}${turn(-r, -r)}V${r}${turn(r, -r)}Z`;
}
const drawn = (w, tall, line) => `<svg viewBox="0 0 ${f(w)} ${f(tall)}" aria-hidden="true"><path class="shade" d="${line}"/><path d="${line}"/></svg>`;
const put = (el, place) => { for (const [side, n] of Object.entries(place)) el.style[side] = `calc(${f(n)} * var(--u))`; };

/* layer: where the bubbles go. button: lies over the player's own portrait. unit(): pixels to a unit. send(word): true if it went.
   on(): whether the player is at a table with friends and wants this. */
export function createTalk({ app, layer, button, cast, faceAt, unit, send, on, still }) {
  const said = new Map(); // by seat
  let picker = null; let free = 0; // when the player can speak again

  // The middle and size of a portrait, in units from the corner of `within`.
  function spot(seat, within = layer) {
    const el = cast.seat(seat); const a = el.parentElement.getBoundingClientRect(); const o = within.getBoundingClientRect(); const u = unit();
    const w = el.offsetWidth / u; const left = (a.left - o.left + el.offsetLeft) / u; const top = (a.top - o.top + el.offsetTop) / u; // as it is when it stands still
    return { x: left + w / 2, y: top + w * .566, r: w * .425, w, left, top };
  }
  // Under the portraits at the top, over the player's own, and always towards the middle of the table.
  function lay(seat) {
    const { el, face, w, tall } = said.get(seat); const p = spot(seat); const down = seat !== 0; const r = p.r * 1.18; // it grows from its corner: see .talking
    const x = p.x + (seat === 1 ? -1 : seat === 0 ? -1 : 1) * p.r * .18; const y = p.y + (down ? 1 : -1) * p.r * .2;
    const left = seat === 1 ? x + r * .6 - w : x - r * .6; const top = down ? y + r + GAP : y - r - GAP - tall;
    put(el, { left, top }); put(face, { left: p.left, top: p.top, width: p.w });
    return [x - left, down ? 1.5 - GAP : tall + GAP - 1.5];
  }
  function hush(seat) { const it = said.get(seat); if (!it) return; said.delete(seat); clearTimeout(it.timer); it.el.remove(); it.face.remove(); if (seat === 0) app.classList.remove('saying'); cast.seat(seat).classList.remove('talking'); }

  function show(seat, word) {
    hush(seat);
    const words = h('span', t(`say_${word}`)); const el = h('div.bubble', words); const face = cast.portrait(faceAt(seat), SAYINGS[word]); face.classList.add('talking', `from${seat}`);
    layer.append(face, el);
    const u = unit(); const w = words.offsetWidth / u * 1.2 + 14; const tall = words.offsetHeight / u * 1.56;
    said.set(seat, { el, face, w, tall, timer: setTimeout(() => hush(seat), SHOWN) });
    const tip = lay(seat); put(el, { width: w, height: tall }); el.insertAdjacentHTML('afterbegin', drawn(w, tall, oval(w, tall, tip)));
    cast.react(seat, SAYINGS[word], SHOWN / 1000); cast.seat(seat).classList.add('talking'); if (seat === 0) app.classList.add('saying'); // the portrait on a sheet makes way for the one that talks
    if (!still.matches) { for (const it of [cast.seat(seat), face]) it.animate({ scale: [1, 1.18] }, { duration: 160, easing: 'ease-out' }); el.animate([{ scale: .2, opacity: 0 }, { scale: 1.07, opacity: 1, offset: .7 }, { scale: 1, opacity: 1 }], { duration: 210, easing: 'ease-out' }); }
    el.style.transformOrigin = `${f(tip[0] / w * 100)}% ${f(tip[1] / tall * 100)}%`;
  }

  function shut(focus = false) {
    if (!picker) return; const { el, from, timer } = picker; picker = null; clearTimeout(timer);
    removeEventListener('pointerdown', away, true); removeEventListener('keydown', escape, true);
    el.remove(); from.setAttribute('aria-expanded', 'false'); if (focus && from.isConnected) from.focus({ preventScroll: true });
  }
  const away = (e) => { if (!picker.el.contains(e.target) && !picker.from.contains(e.target)) shut(); };
  const escape = (e) => { if (e.key === 'Escape') { e.stopPropagation(); shut(true); } };
  // The phrases, in one bubble over the player's portrait.
  function offer(from) {
    if (picker) { shut(); return; }
    const choices = Object.entries(SAYINGS).map(([word, mood]) => h('button', { onclick: () => { if (!send(word)) return; free = performance.now() + PAUSE; shut(true); show(0, word); } }, cast.portrait(faceAt(0), mood), h('span', t(`say_${word}`))));
    const el = h('div.phrases', { role: 'group', 'aria-label': t('sayings') }, choices); app.append(el);
    const rest = free - performance.now(); const ready = (yes) => { for (const b of choices) b.disabled = !yes; }; ready(rest <= 0);
    picker = { el, from, timer: rest > 0 ? setTimeout(() => ready(true), rest) : 0 }; from.setAttribute('aria-expanded', 'true');
    const u = unit(); const p = spot(0, app); const w = el.offsetWidth / u; const tall = el.offsetHeight / u; const left = Math.max(8, p.x - p.r * 1.2); const top = p.y - p.r - 14 - tall;
    put(el, { left, top }); el.insertAdjacentHTML('afterbegin', drawn(w, tall, box(w, tall, [p.x - left, tall + 12])));
    addEventListener('pointerdown', away, true); addEventListener('keydown', escape, true); choices[0].focus({ preventScroll: true });
  }
  const there = (seat) => Boolean(cast.seat(seat)?.isConnected); // not while the tiles are mixed: the table has no portraits then
  const sign = () => { const el = h('i.can', { 'aria-hidden': 'true' }); el.innerHTML = drawn(30, 22, oval(30, 22, [5, 27])); return el; }; // a little bubble on the portrait: it can speak
  const over = (el, within) => { const p = spot(0, within); put(el, { left: p.left, top: p.top, width: p.w, height: p.w }); };
  const open = (e) => { e.stopPropagation(); offer(e.currentTarget); };
  button.addEventListener('click', open); button.addEventListener('pointerdown', (e) => e.stopPropagation()); // or it would hurry the deal
  button.append(sign()); button.setAttribute('aria-haspopup', 'true'); button.setAttribute('aria-expanded', 'false');

  return {
    show(seat, word) { if (on() && there(seat) && Object.hasOwn(SAYINGS, word)) { show(seat, word); return true; } return false; },
    // The portraits may have moved, or this may have been turned on or off.
    follow() { button.hidden = !on() || !there(0); if (button.hidden) { this.clear(); return; } button.setAttribute('aria-label', t('sayings')); button.title = t('sayings'); over(button, layer); for (const seat of said.keys()) lay(seat); },
    // The player's portrait on a sheet that hides the table.
    onSheet(panel) {
      if (!on()) return;
      const el = h('button.speaker', { 'aria-label': t('sayings'), title: t('sayings'), 'aria-haspopup': 'true', 'aria-expanded': 'false', onclick: open }, cast.portrait(faceAt(0)), sign()); panel.box.parentElement.append(el); over(el, panel.box.parentElement);
    },
    shut, clear() { shut(); button.hidden = true; for (const seat of [...said.keys()]) hush(seat); }
  };
}
