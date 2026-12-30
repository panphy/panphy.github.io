// The sounds of the table: each is a handful of knocks from clack.js, placed left or right, in the echo of a small flat.
import { KINDS, room, seeded, washing } from './clack.js';

const RATE = 44100; const COUNT = { tile: 12, board: 8, slam: 3, slide: 4 };
const random = seeded(Date.now());
const takes = { tile: [], board: [], slam: [], slide: [] }; // several of each, so that no two knocks sound the same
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
    limit.threshold.value = -9; limit.knee.value = 6; limit.ratio.value = 8; limit.attack.value = .002; limit.release.value = .09;
    out = context.createGain(); out.gain.value = 1; out.connect(limit).connect(context.destination);
    echo = context.createConvolver(); echo.normalize = false; echo.buffer = buffer(room(context.sampleRate, random), context.sampleRate); // an echo must match the device's own rate
    const wet = context.createGain(); wet.gain.value = .34; echo.connect(wet).connect(out);
  }
  if (context.state !== 'running') context.resume().catch(() => {});
}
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

export const lift = scene(() => play('tile', { loud: .2, pitch: 1.05 }));
export const discard = scene((seat, wait = 0) => {
  play('board', { at: wait, loud: .85 * NEAR[seat], pan: PAN[seat] * .5 });
  if (random() < .45) play('tile', { at: wait + between(.03, .06), loud: .28 * NEAR[seat], pan: PAN[seat] * .4 }); // it runs into another tile
});
export const draw = scene((seat) => {
  play('slide', { loud: .22 * NEAR[seat], pan: PAN[seat] });
  play('tile', { at: .15, loud: .34 * NEAR[seat], pan: PAN[seat] });
});
export const flower = scene((seat) => play('board', { loud: .5 * NEAR[seat], pan: PAN[seat], pitch: 1.05 }));
// A call: a hand comes down, then the set is pushed together at the side.
export const call = scene((seat, tiles) => {
  play('slam', { loud: .7 * NEAR[seat], pan: PAN[seat] * .7 });
  play('slide', { at: .17, loud: .4 * NEAR[seat], pan: PAN[seat] });
  for (let i = 0; i < tiles; i++) play('tile', { at: .27 + i * .052 + between(0, .012), loud: (.62 - i * .08) * NEAR[seat], pan: PAN[seat] });
});
export const slam = scene((seat) => play('slam', { loud: 1.1 * NEAR[seat], pan: PAN[seat] * .5 }));
// A row of tiles pushed over, one against the next.
export const reveal = scene((seat, loud = 1) => {
  let at = .06;
  for (let i = 0; i < 13; i++) { play(i % 3 ? 'tile' : 'board', { at, loud: loud * between(.35, .6) * NEAR[seat], pan: PAN[seat] + (i - 6) * .03 }); at += between(.014, .03); }
  play('board', { at: at + .02, loud: loud * .7 * NEAR[seat], pan: PAN[seat] });
});
export const wash = scene((seconds) => {
  for (const { at, loud, pan, kind } of washing(seconds, random)) play(kind, { at, loud, pan, pitch: between(.9, 1.12) });
  for (let at = 0; at < seconds - .3; at += between(.1, .22)) play('slide', { at, loud: between(.12, .3), pan: between(-.6, .6), pitch: between(.55, .85) });
});
// Rows of tiles squared up and set on top of one another.
export const stack = scene(() => {
  for (const [at, pan] of [[0, -.4], [.13, .4]]) {
    for (let i = 0; i < 7; i++) play('tile', { at: at + between(0, .022), loud: between(.18, .36), pan: pan + between(-.2, .2) });
    play('board', { at: at + .012, loud: .5, pan });
  }
});
// Tiles are taken four at a time.
export const deal = scene((times) => {
  times.forEach((at, i) => {
    const pan = PAN[i % 4];
    for (let k = 0; k < 3; k++) play('tile', { at: at + between(0, .02), loud: between(.2, .36), pan });
    play('board', { at: at + .008, loud: .3, pan });
  });
});
