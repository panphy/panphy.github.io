// The sounds of the table: each is a handful of knocks from clack.js, placed left or right, in the echo of a small flat.
import { KINDS, room, seeded } from './clack.js';
import { useSpeakers } from './music.js';

const RATE = 44100; const COUNT = { tile: 14, board: 10, slam: 3, rattle: 1 };
const random = seeded(Date.now());
const takes = { tile: [], board: [], slam: [], rattle: [] }; // several of each, so that no two knocks sound the same
let context = null; let out = null; let echo = null; let on = true;
const playing = new Set();
export const setSound = (value) => { on = value; if (!on) hush(); };

function buffer(channels, sampleRate = RATE) {
  const made = new AudioBuffer({ length: channels[0].length, numberOfChannels: channels.length, sampleRate });
  channels.forEach((c, i) => made.copyToChannel(c, i));
  return made;
}
// Works the knocks out one at a time while the start screen is showing.
{
  const jobs = Object.entries(COUNT).flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => [i, kind])).sort((a, b) => a[0] - b[0]);
  const next = () => { const job = jobs.shift(); if (!job) return; takes[job[1]].push(buffer([KINDS[job[1]](RATE, random)])); setTimeout(next, 4); };
  if (window.AudioBuffer) setTimeout(next, 300);
}

// Browsers let sound start only from a tap.
export function wakeSound() {
  if (!context) {
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context || !window.AudioBuffer) return;
    context = new Context({ latencyHint: 'interactive' });
    const limit = context.createDynamicsCompressor(); // keeps a table full of knocks from distorting
    limit.threshold.value = -4; limit.knee.value = 6; limit.ratio.value = 8; limit.attack.value = .002; limit.release.value = .09;
    out = context.createGain(); out.gain.value = 1.3; out.connect(limit).connect(context.destination);
    echo = context.createConvolver(); echo.normalize = false; echo.buffer = buffer(room(context.sampleRate, random), context.sampleRate); // an echo must match the device's own rate
    const wet = context.createGain(); wet.gain.value = .3; echo.connect(wet).connect(out);
  }
  if (context.state !== 'running') context.resume().catch(() => {});
  useSpeakers(context);
}
// Nothing plays while the page is out of sight.
export function restSound() { hush(); context?.suspend().catch(() => {}); }
const ready = () => on && context?.state === 'running' && document.visibilityState === 'visible';

// Silences whatever is still to come, as when the player leaves the table.
export function hush() { for (const s of playing) s.stop(); playing.clear(); }

const between = (a, b) => a + random() * (b - a);
function play(kind, { at = 0, loud = 1, pan = 0, pitch = 1 } = {}) {
  const list = takes[kind]; if (!list.length) return;
  const source = context.createBufferSource(); source.buffer = list[Math.floor(random() * list.length)]; source.playbackRate.value = pitch * between(.95, 1.05);
  const level = context.createGain(); level.gain.value = loud; const side = context.createStereoPanner(); side.pan.value = pan;
  source.connect(level).connect(side); side.connect(out); side.connect(echo);
  playing.add(source); source.onended = () => { playing.delete(source); side.disconnect(); };
  source.start(context.currentTime + at);
}
// Where each place at the table is heard: the player, right, opposite, left.
const PAN = [0, .55, 0, -.55]; const NEAR = [1, .82, .7, .82];
const scene = (make) => (...args) => { if (ready()) make(...args); };

export const lift = scene(() => play('tile', { loud: .13 }));
export const discard = scene((seat, wait = 0) => {
  play('board', { at: wait, loud: .8 * NEAR[seat], pan: PAN[seat] * .5 });
  if (random() < .4) play('tile', { at: wait + between(.03, .07), loud: .2 * NEAR[seat], pan: PAN[seat] * .4 }); // it runs into another tile
});
export const draw = scene((seat) => play('tile', { at: .05, loud: .3 * NEAR[seat], pan: PAN[seat] }));
export const flower = scene((seat) => play('board', { loud: .45 * NEAR[seat], pan: PAN[seat] }));
// A call: a hand comes down, then the set is pushed together at the side.
export const call = scene((seat, tiles) => {
  play('board', { loud: .85 * NEAR[seat], pan: PAN[seat] * .7 });
  for (let i = 0; i < tiles; i++) play('tile', { at: .24 + i * between(.05, .075), loud: between(.3, .5) * NEAR[seat], pan: PAN[seat] });
});
export const slam = scene((seat) => play('slam', { loud: NEAR[seat], pan: PAN[seat] * .5 }));
// A row of tiles pushed over, one against the next.
export const reveal = scene((seat, loud = 1) => {
  let at = .06;
  for (let i = 0; i < 13; i++) { play(random() < .5 ? 'tile' : 'board', { at, loud: loud * between(.22, .5) * NEAR[seat], pan: PAN[seat] + (i - 6) * .03 }); at += between(.009, .026); }
});
// Washing goes on for as long as the hands move: a steady rub, and a knock for every hard bump.
export function washing() {
  if (!ready() || !takes.rattle.length) return { bumps() {}, loud() {}, stop() {} };
  const source = context.createBufferSource(); source.buffer = takes.rattle[0]; source.loop = true;
  const level = context.createGain(); level.gain.value = 0; source.connect(level); level.connect(out); level.connect(echo);
  playing.add(source); source.onended = () => { playing.delete(source); level.disconnect(); }; source.start(0, random() * 1.4);
  return {
    loud: (value) => level.gain.setTargetAtTime(.24 * value, context.currentTime, .04),
    bumps(list, wide) {
      if (!ready()) return;
      const hard = list.filter((b) => b.hard > .13).sort((a, b) => b.hard - a.hard);
      for (const b of hard.slice(0, 2)) if (random() < .55) play(random() < .93 ? 'tile' : 'board', { at: random() * .016, loud: Math.min(1, .05 + (b.hard * 1.7) ** 2 * .9 * random() ** 3 * 4), pan: Math.max(-.8, Math.min(.8, b.x / wide * .8)) });
    },
    stop() { level.gain.setTargetAtTime(0, context.currentTime, .06); try { source.stop(context.currentTime + .4); } catch { /* already stopped */ } }
  };
}
// Four rows pushed straight, then the upper rows set on top.
export const build = scene(() => {
  for (let i = 0; i < 26; i++) play('tile', { at: between(.2, .74), loud: between(.08, .3), pan: between(-.6, .6) });
  for (let side = 0; side < 4; side++) { const at = 1.28 + side * between(.03, .07); play('board', { at, loud: .5 * NEAR[side], pan: PAN[side] }); for (let i = 0; i < 5; i++) play('tile', { at: at + between(0, .03), loud: between(.12, .34), pan: PAN[side] }); }
});
// Small and hard, higher than a tile.
export const die = scene((hard, pan) => play('tile', { loud: .06 + .5 * hard * hard, pan, pitch: between(1.55, 1.9) }));
export const counted = scene((seat, loud = .16) => play('tile', { loud: loud * NEAR[seat], pan: PAN[seat] }));
// Tiles are taken four at a time.
export const deal = scene((groups) => {
  for (const { at, seat, count } of groups) { play('board', { at, loud: .34 * NEAR[seat], pan: PAN[seat] }); for (let i = 1; i < count; i++) play('tile', { at: at + between(0, .03), loud: between(.14, .3), pan: PAN[seat] }); }
});
