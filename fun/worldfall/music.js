/* An original, generated ambient score: a slow pad, glassy twinkles through stereo echoes and a sparse
   high melody. It runs on its own clock and never reacts to the game, so it cannot signal when the
   ball will drop; the twinkles are random but have nothing to do with the drop. */
const CHORD_S = 10;
const LEVEL = 0.32;
const LOOKAHEAD_S = 1.4;

// MIDI notes, D Lydian: a bass root, the pad voicing and the notes the twinkles pick from.
const CHORDS = [
  { bass: 38, pad: [54, 57, 61, 64], stars: [74, 76, 78, 81, 85, 88] },
  { bass: 35, pad: [54, 57, 62, 64], stars: [73, 76, 78, 83, 86, 88] },
  { bass: 31, pad: [55, 59, 62, 66], stars: [74, 78, 79, 81, 86, 90] },
  { bass: 33, pad: [52, 57, 59, 64], stars: [71, 76, 81, 83, 88, 90] },
  { bass: 38, pad: [54, 57, 61, 68], stars: [73, 76, 80, 81, 85, 92] },
  { bass: 40, pad: [55, 59, 62, 66], stars: [74, 76, 79, 83, 86, 88] },
  { bass: 31, pad: [55, 59, 61, 66], stars: [73, 78, 79, 83, 85, 90] },
  { bass: 33, pad: [52, 57, 61, 64], stars: [73, 76, 81, 85, 88, 93] },
];
// One long high note per chord from the second pass on: [MIDI note, start second, seconds].
const MELODY = [
  [85, 1.5, 6], [83, 1, 7], [86, 2, 6], [88, .5, 8],
  [85, 2, 6], [86, 1, 7], [90, 1.5, 6], [88, 1, 8.5],
];

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

function impulse(ctx, seconds) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2.4;
  }
  return buffer;
}

export function createMusic() {
  let ctx = null;
  let master = null;
  let padBus = null;
  let sparkleBus = null;
  let soft = null;
  let glass = null;
  let timer = null;
  let nextTime = 0;
  let step = 0;

  function setup(audioContext) {
    ctx = audioContext;
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    const reverb = ctx.createConvolver();
    reverb.buffer = impulse(ctx, 6.5);
    const wet = ctx.createGain();
    wet.gain.value = .7;
    reverb.connect(wet).connect(master);

    // The pad: warm and dark, mostly reverb.
    padBus = ctx.createBiquadFilter();
    padBus.type = 'lowpass';
    padBus.frequency.value = 1100;
    padBus.Q.value = .4;
    const padDry = ctx.createGain();
    padDry.gain.value = .5;
    padBus.connect(padDry).connect(master);
    padBus.connect(reverb);

    // The twinkles: bright, through a ping-pong echo into the reverb.
    sparkleBus = ctx.createGain();
    const sparkleDry = ctx.createGain();
    sparkleDry.gain.value = .55;
    sparkleBus.connect(sparkleDry).connect(master);
    sparkleBus.connect(reverb);
    const left = ctx.createDelay(2);
    const right = ctx.createDelay(2);
    left.delayTime.value = .42;
    right.delayTime.value = .63;
    const feedLeft = ctx.createGain();
    const feedRight = ctx.createGain();
    feedLeft.gain.value = .38;
    feedRight.gain.value = .38;
    const merge = ctx.createChannelMerger(2);
    sparkleBus.connect(left);
    left.connect(feedLeft).connect(right);
    right.connect(feedRight).connect(left);
    left.connect(merge, 0, 0);
    right.connect(merge, 0, 1);
    const echo = ctx.createGain();
    echo.gain.value = .5;
    merge.connect(echo);
    echo.connect(master);
    echo.connect(reverb);

    const wave = (partials) => {
      const real = new Float32Array(partials.length + 1);
      const imag = Float32Array.from([0, ...partials]);
      return ctx.createPeriodicWave(real, imag);
    };
    soft = wave([1, .45, .28, .16, .1, .06]);
    glass = wave([1, .08]);
  }

  function voice(freq, start, duration, gain, { shape = null, type = 'sine', attack = .01, release = 1, detune = 0, pan = 0, bus }) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    if (shape) osc.setPeriodicWave(shape);
    else osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = detune;
    const end = start + duration;
    amp.gain.setValueAtTime(.0001, start);
    amp.gain.linearRampToValueAtTime(gain, start + attack);
    amp.gain.setValueAtTime(gain, Math.max(start + attack, end - release));
    amp.gain.linearRampToValueAtTime(.0001, end);
    let out = osc.connect(amp);
    if (pan) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      out = out.connect(panner);
    }
    out.connect(bus);
    osc.start(start);
    osc.stop(end + .02);
  }

  // A small glass bell: a pure tone with a faint inharmonic overtone and a long fade.
  function twinkle(midi, time, gain) {
    const pan = Math.random() * 1.6 - .8;
    const freq = hz(midi);
    [[1, gain], [2.76, gain * .22]].forEach(([ratio, level]) => {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      const panner = ctx.createStereoPanner();
      osc.type = 'sine';
      osc.frequency.value = freq * ratio;
      panner.pan.value = pan;
      const ring = ratio === 1 ? 2.6 : .9;
      amp.gain.setValueAtTime(.0001, time);
      amp.gain.linearRampToValueAtTime(level, time + .006);
      amp.gain.exponentialRampToValueAtTime(.0001, time + ring);
      osc.connect(amp).connect(panner).connect(sparkleBus);
      osc.start(time);
      osc.stop(time + ring + .05);
    });
  }

  function playChord(index, time) {
    const chord = CHORDS[index % CHORDS.length];
    const cycle = Math.floor(index / CHORDS.length);
    const arc = .5 + .5 * Math.sin((index / 24) * Math.PI * 2 - Math.PI / 2);
    padBus.frequency.setTargetAtTime(800 + arc * 900, time, 3);

    voice(hz(chord.bass), time, CHORD_S + 3, .2, { attack: 3, release: 3.5, bus: padBus });
    chord.pad.forEach((midi, i) => {
      const pan = (i / (chord.pad.length - 1)) * 1.2 - .6;
      [-7, 7].forEach((detune) => {
        voice(hz(midi), time, CHORD_S + 3, .035 + arc * .015, { shape: soft, attack: 3.5, release: 4, detune, pan, bus: padBus });
      });
    });

    // Twinkles at random moments: sometimes one, sometimes a quick rising run of two or three.
    const density = .55 + arc * .45;
    for (let t = .4 + Math.random() * .8; t < CHORD_S; t += (.5 + Math.random() * 1.3) / density) {
      const gain = .022 + Math.random() * .03;
      if (Math.random() < .22) {
        const first = Math.floor(Math.random() * (chord.stars.length - 2));
        const run = 2 + Math.floor(Math.random() * 2);
        for (let k = 0; k < run && first + k < chord.stars.length; k += 1) {
          twinkle(chord.stars[first + k], time + t + k * .13, gain * (1 - k * .15));
        }
      } else {
        twinkle(chord.stars[Math.floor(Math.random() * chord.stars.length)], time + t, gain);
      }
    }

    if (cycle >= 1) {
      const [midi, start, seconds] = MELODY[index % MELODY.length];
      voice(hz(midi), time + start, seconds, .03 + arc * .015, { shape: glass, attack: 1.2, release: 2.2, bus: sparkleBus });
    }
  }

  function schedule() {
    if (ctx.state !== 'running') return;
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + .08;
    while (nextTime < ctx.currentTime + LOOKAHEAD_S) {
      playChord(step, nextTime);
      step += 1;
      nextTime += CHORD_S;
    }
  }

  return {
    start(audioContext) {
      if (!ctx) setup(audioContext);
      if (timer) return;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(LEVEL, now + 3);
      schedule();
      timer = setInterval(schedule, 400);
    },
    stop() {
      if (!ctx || !timer) return;
      clearInterval(timer);
      timer = null;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0, now + .5);
    },
  };
}
