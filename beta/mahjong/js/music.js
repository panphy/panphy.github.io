// The music of the game: four tunes in a random order, each with its own flourish for a win. audio/<tune>.mp3 and audio/win-<tune>.mp3.
// It goes straight to the speakers, past everything in sound.js, so the tiles sound the same with it or without it.
export const TUNES = ['whistle', 'city', 'twist', 'cafe'];
const LEVEL = { home: .42, table: .15, win: .42 }; const REST = 2500; // the quiet between two tunes, in milliseconds
let context = null; let level = null; let on = true; let place = 'home'; let started = false;
let song = null; let flourish = null; let again = 0; let now = null; const files = {};

// All four before any comes again, and never the same one twice in a row.
export function shuffled(random = Math.random) {
  let bag = []; let last = null;
  return () => {
    if (!bag.length) { bag = [...TUNES]; for (let i = bag.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [bag[i], bag[k]] = [bag[k], bag[i]]; } if (bag.at(-1) === last) bag.unshift(bag.pop()); }
    return (last = bag.pop());
  };
}
const draw = shuffled(); let next = draw();

function load(name) {
  files[name] ??= fetch(new URL(`../audio/${name}.mp3`, import.meta.url), { priority: 'low' }).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); })
    .then((data) => new Promise((done, fail) => { new (window.OfflineAudioContext ?? window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(data, done, fail); })).catch(() => { delete files[name]; return null; }); // no music is no reason to stop the game
  return files[name];
}
const glide = (value, seconds) => { level.gain.cancelScheduledValues(context.currentTime); level.gain.setTargetAtTime(value, context.currentTime, seconds / 3); };
function stop(source, after = 0) { try { source.stop(context.currentTime + after); } catch { /* already stopped */ } }
function later(ms) { clearTimeout(again); again = setTimeout(begin, ms); }

async function begin() {
  if (!on || !context || context.state !== 'running' || song || flourish || started) return;
  clearTimeout(again); started = true; const name = next; const buffer = await load(name); started = false;
  if (!on || song || flourish) return;
  next = draw(); if (!buffer) { later(8000); return; } // try another
  for (const old of Object.keys(files)) if (old !== name && old !== next) delete files[old]; // a tune fills some 28 MB once unpacked: keep this one and the next
  now = name; const source = song = context.createBufferSource(); source.buffer = buffer; source.connect(level);
  source.onended = () => { source.disconnect(); if (song === source) { song = null; later(REST); } };
  level.gain.cancelScheduledValues(0); level.gain.value = 0; glide(LEVEL[place], .05); source.start(); load(`win-${name}`); load(next);
}
function end(seconds = .3) { clearTimeout(again); if (flourish) { stop(flourish); flourish = null; } if (song) { const old = song; song = null; glide(0, seconds); stop(old, seconds * 2); } }

export function useSpeakers(shared) {
  if (context !== shared) { context = shared; level = context.createGain(); level.gain.value = 0; level.connect(context.destination); context.addEventListener('statechange', begin); }
  begin();
}
export function setMusic(value) { on = value; if (on) { load(next); begin(); } else if (context) end(); }
export function goTo(where) { place = where; if (context && song) glide(LEVEL[place], 1.2); }
// The song gives way to the flourish in its own sound, and another comes in quietly afterward.
export async function win() {
  if (!on || context?.state !== 'running') return;
  const buffer = await load(`win-${now ?? next}`); if (!buffer || !on || place !== 'table') return;
  end(.15); const source = flourish = context.createBufferSource(); source.buffer = buffer;
  const loud = context.createGain(); loud.gain.value = LEVEL.win; source.connect(loud).connect(context.destination); source.start(context.currentTime + .25);
  source.onended = () => { loud.disconnect(); if (flourish === source) { flourish = null; later(1200); } };
}
