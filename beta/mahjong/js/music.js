// The tune of the game: audio/music.mp3 is a short opening and a part that goes round for ever, audio/win.mp3 the flourish for a win.
// It goes straight to the speakers, past everything in sound.js, so the tiles sound the same with it or without it.
export const BODY = 3.6864; export const LOOP = { from: 5.504557823129252, to: 78.23183673469387 }; // in seconds: the end of the opening, and where the round part turns back
const LEVEL = { home: .42, table: .15, win: .42 };
let context = null; let level = null; let on = true; let place = 'home'; let started = false;
let song = null; let flourish = null; let again = 0; const files = {};

function load(name) {
  files[name] ??= fetch(new URL(`../audio/${name}.mp3`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); })
    .then((data) => new Promise((done, fail) => { new (window.OfflineAudioContext ?? window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(data, done, fail); })).catch(() => { delete files[name]; return null; }); // no music is no reason to stop the game
  return files[name];
}
const glide = (value, seconds) => { level.gain.cancelScheduledValues(context.currentTime); level.gain.setTargetAtTime(value, context.currentTime, seconds / 3); };
function stop(source, after = 0) { try { source.stop(context.currentTime + after); } catch { /* already stopped */ } }

async function begin() {
  if (!on || !context || context.state !== 'running' || song || flourish || started) return;
  started = true; const buffer = await load('music'); started = false;
  if (!buffer || !on || song || flourish) return;
  song = context.createBufferSource(); song.buffer = buffer; song.loop = true; song.loopStart = LOOP.from; song.loopEnd = LOOP.to; song.connect(level);
  level.gain.cancelScheduledValues(0); level.gain.value = 0; glide(LEVEL[place], place === 'home' ? .05 : 1.5);
  song.start(0, place === 'home' ? 0 : BODY); load('win');
}
function end(seconds = .3) { clearTimeout(again); if (flourish) { stop(flourish); flourish = null; } if (song) { glide(0, seconds); stop(song, seconds * 2); song = null; } }

export function useSpeakers(shared) {
  if (context !== shared) { context = shared; level = context.createGain(); level.gain.value = 0; level.connect(context.destination); context.addEventListener('statechange', begin); }
  begin();
}
export function setMusic(value) { on = value; if (on) { load('music'); begin(); } else if (context) end(); }
export function goTo(next) { place = next; if (context && song) glide(LEVEL[place], 1.2); }
// The song gives way to the flourish and comes back quietly afterward.
export async function win() {
  if (!on || context?.state !== 'running') return;
  const buffer = await load('win'); if (!buffer || !on || place !== 'table') return;
  end(.15); const source = flourish = context.createBufferSource(); source.buffer = buffer;
  const loud = context.createGain(); loud.gain.value = LEVEL.win; source.connect(loud).connect(context.destination); source.start(context.currentTime + .25);
  source.onended = () => { loud.disconnect(); if (flourish === source) { flourish = null; again = setTimeout(begin, 1200); } };
}
