// Asteroid Storm sound: an original chiptune track for each stage, the ending film's score, and effects, all
// synthesized with Web Audio. Nothing is loaded from files.

const LOOKAHEAD = 0.15;
const MUTE_KEY = 'dodgeMuted';
const MUSIC_LEVEL = 0.55;
const SWITCH_FADE = 0.45; // s the old track fades down before the new one starts on a downbeat
const SWITCH_RISE = 0.9; // s the new track takes to fade back up

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

// Bass lines: [step in the bar, semitones above the root, length in steps].
const eighths = (ints) => ints.map((iv, i) => [i * 2, iv, 2]);
const sixteenths = (ints) => ints.map((iv, i) => [i, iv, 1]);

// One track per stage. Each bar has a bass root and a triad for arpeggios; the lead is
// [step, midi note, length in steps] per bar. Drums list the steps they hit in each bar.
const SONGS = [
  { // Stage 1, Dust Belt: A minor, the original theme.
    bpm: 148, lead: 'pulse50', leadGain: 0.09, bassWave: 'triangle', bassGain: 0.32,
    bass: eighths([0, 0, 12, 0, 0, 12, 0, 7]),
    kick: [0, 8], snare: [4, 12], hat: 0, arp: 0,
    bars: [
      [45, [57, 60, 64]], [41, [57, 60, 65]], [48, [55, 60, 64]], [43, [55, 59, 62]],
      [45, [57, 60, 64]], [41, [57, 60, 65]], [43, [55, 59, 62]], [40, [56, 59, 64]],
    ],
    melody: [
      [[0, 69, 3], [3, 72, 2], [5, 76, 3], [8, 74, 2], [10, 72, 2], [12, 71, 2], [14, 69, 2]],
      [[0, 65, 2], [2, 69, 2], [4, 72, 4], [8, 69, 2], [10, 72, 2], [12, 77, 4]],
      [[0, 76, 3], [3, 74, 1], [4, 72, 2], [6, 67, 2], [8, 72, 2], [10, 76, 2], [12, 79, 4]],
      [[0, 77, 2], [2, 76, 2], [4, 74, 4], [8, 71, 2], [10, 74, 2], [12, 67, 4]],
      [[0, 69, 2], [2, 76, 2], [4, 81, 4], [8, 79, 2], [10, 76, 2], [12, 72, 4]],
      [[0, 77, 2], [2, 76, 2], [4, 72, 2], [6, 69, 2], [8, 72, 4], [12, 74, 4]],
      [[0, 74, 2], [2, 71, 2], [4, 67, 2], [6, 71, 2], [8, 74, 2], [10, 79, 2], [12, 77, 4]],
      [[0, 76, 4], [4, 68, 2], [6, 71, 2], [8, 76, 4], [12, 74, 2], [14, 71, 2]],
    ],
  },
  { // Stage 2, Iron Belt: D minor, driving and punchy.
    bpm: 156, lead: 'pulse25', leadGain: 0.085, bassWave: 'triangle', bassGain: 0.34,
    bass: eighths([0, 0, 12, 0, 0, 7, 12, 7]),
    kick: [0, 8, 10], snare: [4, 12], hat: 2, arp: 0,
    bars: [
      [38, [62, 65, 69]], [34, [58, 62, 65]], [36, [60, 64, 67]], [33, [57, 60, 64]],
      [38, [62, 65, 69]], [34, [58, 62, 65]], [31, [55, 58, 62]], [33, [57, 61, 64]],
    ],
    melody: [
      [[0, 74, 2], [2, 74, 1], [3, 77, 2], [6, 76, 2], [8, 74, 4], [12, 69, 2], [14, 72, 2]],
      [[0, 70, 3], [3, 74, 3], [6, 77, 2], [8, 76, 2], [10, 74, 2], [12, 72, 4]],
      [[0, 72, 2], [2, 76, 2], [4, 79, 4], [8, 77, 2], [10, 76, 2], [12, 74, 2], [14, 72, 2]],
      [[0, 69, 4], [4, 72, 2], [6, 76, 2], [8, 81, 6], [14, 79, 2]],
      [[0, 77, 2], [2, 76, 1], [3, 74, 3], [6, 72, 2], [8, 74, 4], [12, 77, 4]],
      [[0, 82, 2], [2, 81, 2], [4, 77, 4], [8, 74, 2], [10, 77, 2], [12, 74, 4]],
      [[0, 79, 2], [2, 77, 2], [4, 74, 2], [6, 70, 2], [8, 74, 4], [12, 79, 4]],
      [[0, 76, 4], [4, 73, 2], [6, 76, 2], [8, 81, 4], [12, 79, 2], [14, 76, 2]],
    ],
  },
  { // Stage 3, Ice Field: E minor, airy, an echoing lead over glittering arpeggios.
    bpm: 132, lead: 'triangle', leadGain: 0.16, echo: true, bassWave: 'triangle', bassGain: 0.3,
    bass: [[0, 0, 7], [8, 0, 4], [12, 7, 4]],
    kick: [0, 10], snare: [], hat: 4, arp: 1, arpUp: 12, arpGain: 0.035,
    bars: [
      [40, [64, 67, 71]], [36, [64, 67, 72]], [43, [62, 67, 71]], [38, [62, 66, 69]],
      [40, [64, 67, 71]], [36, [64, 67, 72]], [45, [64, 69, 72]], [47, [63, 66, 71]],
    ],
    melody: [
      [[0, 76, 6], [6, 79, 2], [8, 83, 6], [14, 81, 2]],
      [[0, 79, 4], [4, 76, 4], [8, 72, 8]],
      [[0, 74, 4], [4, 79, 4], [8, 83, 4], [12, 86, 4]],
      [[0, 81, 8], [8, 78, 4], [12, 74, 4]],
      [[0, 76, 4], [4, 83, 4], [8, 88, 4], [12, 86, 4]],
      [[0, 84, 6], [6, 83, 2], [8, 79, 8]],
      [[0, 81, 4], [4, 76, 4], [8, 72, 4], [12, 76, 4]],
      [[0, 78, 8], [8, 75, 4], [12, 71, 4]],
    ],
  },
  { // Stage 4, Magma Rift: C minor, heavy, a chugging bass, galloping kick and tom fills.
    bpm: 164, lead: 'pulse50', leadGain: 0.085, bassWave: 'square', bassGain: 0.11,
    bass: sixteenths([0, 0, 0, 12, 0, 0, 7, 0, 0, 0, 0, 12, 0, 10, 7, 0]),
    kick: [0, 3, 8, 11], snare: [4, 12], hat: 2, arp: 0, fill: true,
    bars: [
      [36, [60, 63, 67]], [32, [60, 63, 68]], [34, [58, 62, 65]], [31, [59, 62, 67]],
      [36, [60, 63, 67]], [32, [60, 63, 68]], [29, [60, 65, 68]], [31, [59, 62, 67]],
    ],
    melody: [
      [[0, 72, 3], [3, 75, 3], [6, 79, 2], [8, 78, 2], [10, 79, 6]],
      [[0, 80, 3], [3, 79, 3], [6, 75, 2], [8, 72, 4], [12, 75, 4]],
      [[0, 77, 3], [3, 74, 3], [6, 70, 2], [8, 74, 2], [10, 77, 2], [12, 82, 4]],
      [[0, 79, 8], [8, 83, 4], [12, 86, 4]],
      [[0, 84, 3], [3, 79, 3], [6, 75, 2], [8, 72, 2], [10, 75, 2], [12, 79, 4]],
      [[0, 80, 2], [2, 79, 2], [4, 77, 2], [6, 75, 2], [8, 72, 8]],
      [[0, 77, 3], [3, 80, 3], [6, 84, 2], [8, 83, 2], [10, 80, 2], [12, 77, 4]],
      [[0, 79, 4], [4, 74, 4], [8, 71, 4], [12, 67, 4]],
    ],
  },
  { // Stage 5, Deep Storm: F sharp minor, frantic, four on the floor and racing hats.
    bpm: 176, lead: 'pulse25', leadGain: 0.08, bassWave: 'triangle', bassGain: 0.3,
    bass: sixteenths([0, 12, 0, 12, 0, 12, 0, 12, 0, 12, 0, 12, 0, 12, 7, 12]),
    kick: [0, 4, 8, 10, 12], snare: [4, 12], hat: 1, arp: 1, arpUp: 0, arpGain: 0.04,
    bars: [
      [42, [66, 69, 73]], [38, [62, 66, 69]], [40, [64, 68, 71]], [37, [61, 65, 68]],
      [42, [66, 69, 73]], [38, [62, 66, 69]], [35, [62, 66, 71]], [37, [61, 65, 68]],
    ],
    melody: [
      [[0, 78, 2], [2, 81, 2], [4, 85, 4], [8, 83, 2], [10, 81, 2], [12, 78, 4]],
      [[0, 81, 2], [2, 78, 2], [4, 74, 4], [8, 78, 2], [10, 81, 2], [12, 86, 4]],
      [[0, 83, 2], [2, 80, 2], [4, 76, 4], [8, 80, 2], [10, 83, 2], [12, 88, 4]],
      [[0, 85, 6], [6, 84, 2], [8, 80, 4], [12, 77, 4]],
      [[0, 90, 2], [2, 88, 2], [4, 85, 4], [8, 81, 2], [10, 85, 2], [12, 78, 4]],
      [[0, 86, 4], [4, 81, 4], [8, 78, 4], [12, 74, 4]],
      [[0, 83, 2], [2, 86, 2], [4, 90, 4], [8, 88, 2], [10, 86, 2], [12, 83, 4]],
      [[0, 85, 4], [4, 89, 4], [8, 92, 4], [12, 85, 4]],
    ],
  },
];
// The encore after 120 s replays each stage's track remixed: two semitones higher, a little
// faster, with hats if it had none. Tracks 0-4 are the stages, 5-9 their remixes.
const TRACKS = [...SONGS, ...SONGS.map((song) => ({ ...song, bpm: Math.round(song.bpm * 1.08), shift: 2, hat: song.hat || 2 }))];
const stepOf = (song) => 60 / song.bpm / 4;

// The ending film's score: slow and warm, in D major around its relative B minor, 72 beats a
// minute, written to the film's cuts (ending.js): the storm thins (Bm, G), the ship breaks
// free (D, A), the pilot smiles (Bm, G), the jump builds (A, rising), deep space opens up on a
// big D chord at 23.3 s, and the storm's low rumble closes it. Times are in beats.
const FILM_BEAT = 60 / 72;
const FILM = {
  // [beat, bass note, pad notes, beats]
  chords: [
    [0, 47, [59, 62, 66], 4], [4, 43, [59, 62, 67], 4], [8, 50, [57, 62, 66], 4], [12, 45, [57, 61, 64], 4],
    [16, 47, [59, 62, 66], 4], [20, 43, [59, 62, 67], 4], [24, 45, [57, 62, 64], 2], [26, 45, [57, 61, 64], 2],
    [28, 38, [57, 62, 66, 69], 4], [32, 43, [59, 62, 67, 71], 2.4], [34.4, 35, [54, 59, 62], 6.5],
  ],
  // [beat, note, beats]
  melody: [
    [0.5, 78, 1.5], [2, 76, 1], [3, 74, 1],
    [4, 71, 2], [6, 74, 1], [7, 76, 1],
    [8, 78, 3], [11, 81, 1],
    [12, 76, 4],
    [16, 74, 1], [17, 76, 1], [18, 78, 2],
    [20, 79, 2], [22, 78, 1], [23, 76, 1],
    [24, 76, 1], [25, 78, 1], [26, 79, 1], [27, 81, 1],
    [28, 86, 2], [30, 85, 1], [31, 81, 1],
    [32, 83, 2.4],
  ],
  rise: [24, 28], // beats of the rising arpeggio into the jump
  sparkle: [28, 34], // beats of the high twinkles over deep space
};

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let noise = null;
  let pulse = null;
  let pulse25 = null;
  let thin = null;
  let echoIn = null;
  let muted = false;
  let playing = false;
  let song = 0; // the track playing, by stage
  let wanted = 0; // the track the current stage calls for
  let switchIn = -1; // steps until the scheduled switch to `wanted`, or -1
  let nextTime = 0;
  let step = 0;
  let timer = null;
  let whoosh = null; // the stage-change whoosh, while it is booked or playing
  let lastSwallow = -1; // ctx time of the last swallow sound, so a crowd of rocks doesn't stack up
  let filmBus = null; // the ending film's score, while it plays

  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch {}

  function ensure() {
    if (ctx) {
      // iOS can leave the context 'interrupted' after a call or an app switch, not just 'suspended'.
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch { return false; }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = MUSIC_LEVEL;
    musicBus.connect(master);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.9;
    sfxBus.connect(master);

    // Two seconds, so a sound starting up to half a second in still has 1.5 s of noise.
    const length = ctx.sampleRate * 2;
    noise = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;

    pulse = pulseWave(0.5);
    pulse25 = pulseWave(0.25);
    thin = pulseWave(0.125);

    // An echo for the Ice Field lead: a feedback delay into the music bus.
    echoIn = ctx.createGain();
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.34;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.38;
    const wet = ctx.createGain();
    wet.gain.value = 0.45;
    echoIn.connect(delay);
    delay.connect(feedback).connect(delay);
    delay.connect(wet).connect(musicBus);
    return true;
  }

  function pulseWave(duty) {
    const n = 32;
    const real = new Float32Array(n);
    const imag = new Float32Array(n);
    for (let k = 1; k < n; k += 1) imag[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    return ctx.createPeriodicWave(real, imag);
  }

  function tone({ freq, start, length, wave = 'square', gain = 0.2, bus = musicBus, slideTo = null, attack = 0.004, release = 0.06, send = null }) {
    const osc = ctx.createOscillator();
    if (wave instanceof PeriodicWave) osc.setPeriodicWave(wave);
    else osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + length);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(gain, start + attack);
    env.gain.setValueAtTime(gain, start + Math.max(attack, length - release));
    env.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(env).connect(bus);
    if (send) env.connect(send);
    osc.start(start);
    osc.stop(start + length + 0.02);
  }

  function hiss({ start, length, gain = 0.2, type = 'highpass', freq = 6000, sweepTo = null, bus = musicBus, attack = 0, q = null }) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = length > 1.4; // the noise buffer is 2 s, so longer sounds go round it
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, start);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, start + length);
    if (q) filter.Q.value = q;
    const env = ctx.createGain();
    if (attack) {
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(gain, start + attack);
    } else {
      env.gain.setValueAtTime(gain, start);
    }
    env.gain.exponentialRampToValueAtTime(0.0001, start + length);
    src.connect(filter).connect(env).connect(bus);
    src.start(start, Math.random() * 0.5);
    src.stop(start + length + 0.02);
  }

  function kick(t) {
    tone({ freq: 150, slideTo: 40, start: t, length: 0.16, wave: 'sine', gain: 0.6, release: 0.1 });
  }

  function scheduleStep(s, t) {
    const sg = TRACKS[song];
    const shift = sg.shift || 0;
    const STEP = stepOf(sg);
    const barIndex = Math.floor(s / 16) % sg.bars.length;
    const [plainRoot, plainChord] = sg.bars[barIndex];
    const root = plainRoot + shift;
    const chord = plainChord.map((n) => n + shift);
    const inBar = s % 16;

    for (const [at, iv, len] of sg.bass) {
      if (at === inBar) tone({ freq: mtof(root + iv), start: t, length: STEP * len * 0.9, wave: sg.bassWave, gain: sg.bassGain });
    }
    if (sg.kick.includes(inBar)) kick(t);
    if (sg.snare.includes(inBar)) {
      hiss({ start: t, length: 0.14, gain: 0.22, type: 'bandpass', freq: 1800 });
      tone({ freq: 220, slideTo: 120, start: t, length: 0.08, wave: 'triangle', gain: 0.18 });
    }
    if (sg.hat && inBar % sg.hat === (sg.hat > 1 ? 1 : 0)) hiss({ start: t, length: 0.04, gain: sg.hat === 1 ? 0.06 : 0.08 });
    if (sg.arp && inBar % sg.arp === 0) {
      const note = chord[inBar % 3] + sg.arpUp + 12 * (inBar % 6 < 3 ? 1 : 0);
      tone({ freq: mtof(note), start: t, length: STEP * 0.9, wave: thin, gain: sg.arpGain });
    }
    // Tom fill across the last beat of the loop.
    if (sg.fill && barIndex === sg.bars.length - 1 && inBar >= 12) {
      tone({ freq: [196, 165, 131, 110][inBar - 12], slideTo: 60, start: t, length: 0.12, wave: 'triangle', gain: 0.32 });
    }
    const wave = sg.lead === 'pulse25' ? pulse25 : sg.lead === 'triangle' ? 'triangle' : pulse;
    for (const [at, midi, len] of sg.melody[barIndex]) {
      if (at === inBar) {
        tone({ freq: mtof(midi + shift), start: t, length: STEP * len * 0.95, wave, gain: sg.leadGain, release: 0.05, send: sg.echo ? echoIn : null });
      }
    }
  }

  function tick() {
    while (nextTime < ctx.currentTime + LOOKAHEAD) {
      if (switchIn === 0) {
        // The new track starts on this downbeat, from its first bar.
        song = wanted;
        step = 0;
        switchIn = -1;
      }
      scheduleStep(step, nextTime);
      nextTime += stepOf(TRACKS[song]);
      step = (step + 1) % (TRACKS[song].bars.length * 16);
      if (switchIn > 0) switchIn -= 1;
    }
  }

  // Changes track for a new stage on the next downbeat at least SWITCH_FADE away: the old
  // track fades down while a soft whoosh rises, then the new one fades back up.
  function setStage(index) {
    wanted = Math.max(0, Math.min(TRACKS.length - 1, index));
    if (!playing || !ctx) { song = wanted; switchIn = -1; return; }
    if (wanted === song) { switchIn = -1; return; }
    const STEP = stepOf(TRACKS[song]);
    let steps = (16 - (step % 16)) % 16;
    if (nextTime + steps * STEP - ctx.currentTime < SWITCH_FADE + 0.05) steps += 16;
    switchIn = steps;
    const at = nextTime + steps * STEP;
    const g = musicBus.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(g.value, ctx.currentTime);
    g.setValueAtTime(MUSIC_LEVEL, at - SWITCH_FADE);
    g.linearRampToValueAtTime(MUSIC_LEVEL * 0.35, at);
    g.linearRampToValueAtTime(MUSIC_LEVEL, at + SWITCH_RISE);
    // The whoosh swells in as the old track fades, peaking on the downbeat.
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(400, at - SWITCH_FADE);
    filter.frequency.exponentialRampToValueAtTime(6000, at);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, at - SWITCH_FADE);
    env.gain.exponentialRampToValueAtTime(0.16, at);
    env.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    src.connect(filter).connect(env).connect(sfxBus);
    src.start(at - SWITCH_FADE);
    src.stop(at + 0.35);
    whoosh = src;
  }

  function startMusic() {
    if (!ensure() || playing) return;
    playing = true;
    song = wanted;
    switchIn = -1;
    step = 0;
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setValueAtTime(MUSIC_LEVEL, ctx.currentTime);
    nextTime = ctx.currentTime + 0.05;
    tick();
    timer = setInterval(tick, 25);
  }

  // Fades the music most of the way down over `seconds` (the approach to the ending film);
  // the next startMusic brings it back to full.
  function fadeMusic(seconds) {
    if (!ctx || !playing) return;
    const g = musicBus.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(g.value, ctx.currentTime);
    g.linearRampToValueAtTime(MUSIC_LEVEL * 0.12, ctx.currentTime + seconds);
  }

  function stopMusic() {
    playing = false;
    switchIn = -1;
    song = wanted;
    if (timer) clearInterval(timer);
    timer = null;
    // A stage change booked ahead must not whoosh over the pause or game-over screen.
    if (whoosh) { try { whoosh.stop(); } catch {} whoosh = null; }
    if (musicBus) {
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setValueAtTime(MUSIC_LEVEL, ctx.currentTime);
    }
  }

  // Plays the ending film's score from `offset` seconds in (after a pause, from where it was).
  function playFilm(offset = 0) {
    if (!ensure()) return;
    stopFilm();
    const bus = ctx.createGain();
    bus.gain.value = 0.85;
    bus.connect(master);
    filmBus = bus;
    // A long, soft echo for the lead.
    const echo = ctx.createGain();
    const delay = ctx.createDelay(1.5);
    delay.delayTime.value = FILM_BEAT * 0.75;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.42;
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    echo.connect(delay);
    delay.connect(feedback).connect(delay);
    delay.connect(wet).connect(bus);

    const zero = ctx.currentTime + 0.05 - offset;
    const at = (beat) => zero + beat * FILM_BEAT;
    const live = (time) => time >= ctx.currentTime + 0.02;
    for (const [beat, bass, pad, beats] of FILM.chords) {
      const start = at(beat);
      if (!live(start)) continue;
      const length = beats * FILM_BEAT + 0.6;
      tone({ freq: mtof(bass - 12), start, length, wave: 'sine', gain: 0.2, bus, attack: 0.3, release: 0.8 });
      for (const note of pad) {
        // Two slightly detuned voices per note make the pad shimmer.
        for (const detune of [0.997, 1.003]) {
          tone({ freq: mtof(note) * detune, start, length, wave: 'triangle', gain: 0.03, bus, attack: 0.9, release: 1 });
        }
      }
    }
    for (const [beat, note, beats] of FILM.melody) {
      const start = at(beat);
      if (!live(start)) continue;
      const length = beats * FILM_BEAT * 0.98;
      tone({ freq: mtof(note), start, length, wave: 'triangle', gain: 0.13, bus, attack: 0.04, release: 0.3, send: echo });
      tone({ freq: mtof(note + 12), start, length, wave: 'sine', gain: 0.025, bus, attack: 0.08, release: 0.3 });
    }
    // The jump: a rising arpeggio that grows louder, then a deep boom as deep space opens.
    const [riseFrom, riseTo] = FILM.rise;
    const riseNotes = [57, 61, 64, 69, 73, 76, 81, 85];
    for (let b = riseFrom; b < riseTo; b += 0.25) {
      const start = at(b);
      if (!live(start)) continue;
      const k = Math.floor((b - riseFrom) * 4);
      const note = riseNotes[k % riseNotes.length] + 12 * Math.floor(k / riseNotes.length / 2);
      tone({ freq: mtof(note), start, length: FILM_BEAT * 0.24, wave: thin, gain: 0.02 + 0.04 * ((b - riseFrom) / (riseTo - riseFrom)), bus });
    }
    const boom = at(FILM.sparkle[0]);
    if (live(boom - 1.2)) hiss({ start: boom - 1.2, length: 1.4, gain: 0.18, type: 'bandpass', freq: 300, sweepTo: 5000, attack: 1.1, bus });
    if (live(boom)) {
      tone({ freq: 80, slideTo: 32, start: boom, length: 1.8, wave: 'sine', gain: 0.45, bus, release: 1.4 });
      hiss({ start: boom, length: 2.4, gain: 0.12, type: 'lowpass', freq: 900, sweepTo: 120, bus });
    }
    // Deep space: slow twinkles high above.
    const sparkleNotes = [93, 90, 86, 88, 93, 97, 90, 86];
    for (let b = FILM.sparkle[0]; b < FILM.sparkle[1]; b += 0.5) {
      const start = at(b + 0.25);
      if (!live(start)) continue;
      const k = Math.round((b - FILM.sparkle[0]) * 2);
      tone({ freq: mtof(sparkleNotes[k % sparkleNotes.length]), start, length: 0.5, wave: 'sine', gain: 0.025, bus, attack: 0.01, release: 0.45, send: echo });
    }
    // Under the opening: the low hum of the engine pushing through the storm.
    if (live(at(0) + 0.01)) hiss({ start: at(0) + 0.01, length: 6, gain: 0.07, type: 'lowpass', freq: 260, attack: 1, bus });
  }

  function stopFilm() {
    if (!filmBus) return;
    const bus = filmBus;
    filmBus = null;
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setValueAtTime(bus.gain.value, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.25);
    setTimeout(() => { try { bus.disconnect(); } catch {} }, 400);
  }

  function sfx(name, level = 1) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime + 0.01;
    const bus = sfxBus;
    switch (name) {
      case 'stage':
        hiss({ start: t, length: 0.6, gain: 0.18, type: 'bandpass', freq: 600, sweepTo: 5000, bus });
        [72, 76, 79, 84].forEach((m, i) => tone({ freq: mtof(m), start: t + 0.1 + i * 0.07, length: 0.1, wave: pulse, gain: 0.1, bus }));
        break;
      case 'warp':
        hiss({ start: t, length: 1.6, gain: 0.3, type: 'bandpass', freq: 300, sweepTo: 6000, bus });
        tone({ freq: 55, slideTo: 440, start: t, length: 1.6, wave: thin, gain: 0.08, bus, release: 0.4 });
        break;
      case 'warn':
        [0, 0.16].forEach((d) => tone({ freq: 988, start: t + d, length: 0.08, wave: 'square', gain: 0.06, bus }));
        break;
      case 'comet':
        // A shooting star: an airy whoosh that swells in and falls, a soft falling whistle,
        // and a tail of faint twinkles.
        hiss({ start: t, length: 0.9, gain: 0.14, type: 'bandpass', freq: 7000, sweepTo: 1500, q: 2.5, attack: 0.18, bus });
        tone({ freq: 2600, slideTo: 1100, start: t, length: 0.7, wave: 'sine', gain: 0.03, bus, attack: 0.15, release: 0.4 });
        [100, 98, 95, 93, 91].forEach((m, i) => tone({
          freq: mtof(m) * (1 + (Math.random() - 0.5) * 0.02), start: t + 0.2 + i * 0.1 + Math.random() * 0.03,
          length: 0.16, wave: 'sine', gain: 0.035 * (1 - i * 0.12), bus, attack: 0.01, release: 0.14,
        }));
        break;
      case 'swallow': {
        // A rock sucked into a black hole: a rushing inhale that narrows and drops,
        // then a deep, muffled gulp; bigger rocks sound lower. `level` is the rock's radius.
        if (t - lastSwallow < 0.12) break;
        lastSwallow = t;
        const low = Math.max(0.6, Math.min(1.4, 8 / Math.max(level, 4)));
        hiss({ start: t, length: 0.45, gain: 0.16, type: 'bandpass', freq: 2400 * low, sweepTo: 180, q: 3, attack: 0.06, bus });
        tone({ freq: 340 * low, slideTo: 45, start: t, length: 0.4, wave: 'sine', gain: 0.18, bus, attack: 0.03, release: 0.25 });
        tone({ freq: 70 * low, slideTo: 32, start: t + 0.28, length: 0.3, wave: 'triangle', gain: 0.22, bus, attack: 0.01, release: 0.2 });
        break;
      }
      case 'split':
        hiss({ start: t, length: 0.35, gain: 0.35, type: 'lowpass', freq: 2500, sweepTo: 200, bus });
        tone({ freq: 90, slideTo: 45, start: t, length: 0.2, wave: 'triangle', gain: 0.3, bus });
        break;
      case 'power':
        [67, 71, 74, 79, 83].forEach((m, i) => tone({ freq: mtof(m + 5), start: t + i * 0.045, length: 0.07, wave: pulse, gain: 0.11, bus }));
        break;
      case 'flarewarn':
        tone({ freq: 330, slideTo: 1320, start: t, length: 0.9, wave: thin, gain: 0.07, bus, release: 0.1 });
        break;
      case 'flare':
        hiss({ start: t, length: 0.55, gain: 0.45, type: 'bandpass', freq: 2500, sweepTo: 600, bus });
        tone({ freq: 70, slideTo: 40, start: t, length: 0.5, wave: 'sawtooth', gain: 0.2, bus });
        break;
      case 'radar':
        // Two sonar pings, the second fainter.
        [0, 0.32].forEach((d, i) => tone({ freq: 1568, slideTo: 1480, start: t + d, length: 0.35, wave: 'sine', gain: i ? 0.08 : 0.16, bus, release: 0.3 }));
        break;
      case 'mini':
        hiss({ start: t, length: 0.6, gain: 0.3, type: 'bandpass', freq: 300, sweepTo: 3500, bus });
        tone({ freq: 220, slideTo: 880, start: t, length: 0.4, wave: pulse, gain: 0.11, bus });
        break;
      case 'auto':
        // A computer chirp: a quick run of beeps, then a held tone as the pilot locks on.
        [84, 79, 88, 84, 91].forEach((m, i) => tone({ freq: mtof(m), start: t + i * 0.06, length: 0.05, wave: 'square', gain: 0.07, bus }));
        tone({ freq: mtof(96), start: t + 0.32, length: 0.3, wave: 'triangle', gain: 0.09, bus, release: 0.2 });
        break;
      case 'autowarn':
        [0, 0.25, 0.5, 0.75].forEach((d) => tone({ freq: mtof(91), start: t + d, length: 0.06, wave: 'square', gain: 0.06, bus }));
        break;
      case 'autoend':
        [91, 84].forEach((m, i) => tone({ freq: mtof(m), start: t + i * 0.08, length: 0.1, wave: pulse, gain: 0.09, bus }));
        break;
      case 'wave':
        tone({ freq: 160, slideTo: 38, start: t, length: 0.45, wave: 'sine', gain: 0.6, bus, release: 0.3 });
        hiss({ start: t, length: 0.5, gain: 0.35, type: 'bandpass', freq: 400, sweepTo: 4000, bus });
        [72, 79, 84].forEach((m, i) => tone({ freq: mtof(m), start: t + 0.05 + i * 0.05, length: 0.1, wave: pulse, gain: 0.08, bus }));
        break;
      case 'shield':
        tone({ freq: 1400, slideTo: 200, start: t, length: 0.35, wave: 'square', gain: 0.1, bus });
        hiss({ start: t, length: 0.3, gain: 0.25, type: 'highpass', freq: 3000, bus });
        break;
      case 'near':
        hiss({ start: t, length: 0.12, gain: 0.12, type: 'bandpass', freq: 3000, sweepTo: 900, bus });
        // A blip that climbs with the streak.
        tone({ freq: mtof(76 + 2 * Math.min(level - 1, 8)), start: t, length: 0.07, wave: pulse, gain: 0.08, bus });
        break;
      case 'trophy':
        [72, 76, 79, 84, 88].forEach((m, i) => tone({ freq: mtof(m), start: t + i * 0.07, length: i === 4 ? 0.5 : 0.12, wave: pulse, gain: 0.11, bus }));
        [91, 96].forEach((m, i) => tone({ freq: mtof(m), start: t + 0.4 + i * 0.12, length: 0.3, wave: 'triangle', gain: 0.07, bus }));
        break;
      case 'crash':
        hiss({ start: t, length: 1.1, gain: 0.7, type: 'lowpass', freq: 4000, sweepTo: 120, bus });
        tone({ freq: 110, slideTo: 30, start: t, length: 0.5, wave: 'triangle', gain: 0.5, bus });
        break;
      case 'over':
        [76, 74, 72, 69, 64].forEach((m, i) => tone({ freq: mtof(m), start: t + 0.55 + i * 0.16, length: i === 4 ? 0.5 : 0.14, wave: pulse, gain: 0.12, bus }));
        break;
      case 'flyby':
        // The ship roars over the camera: a rush that swells and falls in pitch as it passes.
        hiss({ start: t, length: 2.6, gain: 0.32, type: 'bandpass', freq: 3200, sweepTo: 260, q: 1.4, attack: 0.35, bus });
        tone({ freq: 210, slideTo: 62, start: t, length: 2.4, wave: 'sawtooth', gain: 0.09, bus, attack: 0.3, release: 1.6 });
        tone({ freq: 105, slideTo: 38, start: t, length: 2.4, wave: 'triangle', gain: 0.22, bus, attack: 0.3, release: 1.6 });
        break;
      case 'pass':
        // A rock whipping past the camera.
        hiss({ start: t, length: 0.4, gain: 0.14, type: 'bandpass', freq: 2200, sweepTo: 380, q: 2, attack: 0.08, bus });
        break;
      case 'jump':
        // The jump drive charging for four seconds, then the jump itself.
        tone({ freq: 70, slideTo: 1400, start: t, length: 4, wave: thin, gain: 0.05, bus, attack: 0.5, release: 0.2 });
        hiss({ start: t, length: 4.1, gain: 0.26, type: 'bandpass', freq: 200, sweepTo: 7000, attack: 3.6, bus });
        tone({ freq: 120, slideTo: 30, start: t + 4, length: 1.2, wave: 'sine', gain: 0.5, bus, release: 0.9 });
        hiss({ start: t + 4, length: 1.2, gain: 0.3, type: 'lowpass', freq: 3000, sweepTo: 150, bus });
        break;
      case 'approach':
        // Breaking out of the storm: the engine's roar swells as the stars start to rush.
        hiss({ start: t, length: 3.1, gain: 0.22, type: 'bandpass', freq: 160, sweepTo: 1400, q: 0.8, attack: 2.6, bus });
        tone({ freq: 55, slideTo: 82, start: t, length: 3.1, wave: 'sawtooth', gain: 0.07, bus, attack: 2.4, release: 0.4 });
        break;
      case 'rumble':
        // The storm, far off but coming: a long low roll of thunder.
        hiss({ start: t, length: 2.4, gain: 0.34, type: 'lowpass', freq: 320, sweepTo: 70, attack: 0.6, bus });
        tone({ freq: 46, slideTo: 33, start: t, length: 2.2, wave: 'sine', gain: 0.3, bus, attack: 0.5, release: 1.2 });
        break;
      case 'alarm':
        // A set piece is coming: a two-tone klaxon, three times.
        [0, 0.3, 0.6].forEach((d) => {
          tone({ freq: 660, start: t + d, length: 0.14, wave: pulse25, gain: 0.08, bus });
          tone({ freq: 880, start: t + d + 0.15, length: 0.14, wave: pulse25, gain: 0.08, bus });
        });
        break;
      case 'blip':
        tone({ freq: mtof(79), start: t, length: 0.05, wave: pulse, gain: 0.1, bus });
        break;
      default:
        break;
    }
  }

  function setMuted(next) {
    muted = Boolean(next);
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch {}
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.02);
  }

  return {
    unlock: ensure,
    startMusic,
    stopMusic,
    fadeMusic,
    playFilm,
    stopFilm,
    sfx,
    setMuted,
    isMuted: () => muted,
    setStage,
  };
}
