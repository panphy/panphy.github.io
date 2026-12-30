// Sounds made on the spot: tiles knocking on wood, a shuffle, and a few plucked notes for a win.
let context = null; let out = null; let on = true;
export const setSound = (value) => { on = value; };

// Browsers let sound start only from a tap.
export function wakeSound() {
  if (!context) {
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) return;
    context = new Context(); out = context.createGain(); out.gain.value = .5; out.connect(context.destination);
  }
  if (context.state !== 'running') context.resume().catch(() => {});
}
const ready = () => on && context?.state === 'running' && document.visibilityState === 'visible';

function knock(at, loud, pitch) {
  for (const [f, q, gain, long] of [[2350 * pitch, 9, 1, .045], [3900 * pitch, 12, .5, .03], [620 * pitch, 4, .8, .06]]) {
    const n = Math.ceil(context.sampleRate * long * 2);
    const buffer = context.createBuffer(1, n, context.sampleRate); const data = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (context.sampleRate * long * .28));
    const source = context.createBufferSource(); source.buffer = buffer;
    const filter = context.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = f; filter.Q.value = q;
    const level = context.createGain(); level.gain.value = loud * gain * 2.4;
    source.connect(filter).connect(level).connect(out); source.start(at);
  }
}
const around = (x, spread) => x * (1 + (Math.random() - .5) * spread);
export function clack(loud = 1) { if (ready()) knock(context.currentTime, loud, around(1, .16)); }
export function click() { if (ready()) knock(context.currentTime, .28, around(1.35, .1)); }
export function shuffle(seconds = 1) {
  if (!ready()) return;
  for (let at = 0; at < seconds; at += .018 + Math.random() * .035) knock(context.currentTime + at, .1 + Math.random() * .35, around(1.05, .5));
}
function pluck(note, at, loud) {
  const wave = context.createOscillator(); const level = context.createGain();
  wave.type = 'triangle'; wave.frequency.value = 440 * 2 ** (note / 12);
  level.gain.setValueAtTime(loud, at); level.gain.exponentialRampToValueAtTime(.001, at + .7);
  wave.connect(level).connect(out); wave.start(at); wave.stop(at + .75);
}
const tune = (notes, step, loud = .28) => { if (ready()) notes.forEach((n, i) => pluck(n, context.currentTime + i * step, loud)); };
export const callSound = () => { clack(1.3); tune([3, 10], .07, .14); };
export const winSound = () => tune([-2, 3, 5, 7, 10, 15], .1);
export const loseSound = () => tune([5, 3, 0], .16, .18);
