/* Echo Sounder: ping synthesis, pulse compression, echo picking, motion tracking and the audio engine.

   The speaker repeats one short chirp in a loop that is exactly N samples long. The microphone
   stream is cut into N-sample frames, so each frame holds one whole ping period whatever the
   latency. Correlating a frame with the chirp gives a sharp peak for every path: the strongest is
   the direct speaker-to-microphone path, and it is the time reference. Echoes from the room are
   learned while the space is clear and subtracted, which leaves the echo of whatever moved in. */
(function (root) {
  'use strict';

  const PING_TYPES = {
    quiet: { f0: 15000, f1: 20000, ms: 6 },
    audible: { f0: 3000, f1: 9000, ms: 6 }
  };
  const MIN_RANGE = 0.15;        // m: nearer echoes merge with the direct sound
  const SETTLE_FRAMES = 8;
  const LEARN_FRAMES = 16;       // room echoes are averaged over these
  const ADAPT = 0.01;            // per ping: the learned room follows slow changes over about 4 s
  const FLOOR_FRAMES = 12;       // then their frame-to-frame scatter is measured over these

  function speedOfSound(tempC) {
    return 331.3 + 0.606 * tempC;
  }

  function frameLength(sampleRate) {
    // About 45 ms: 2048 samples at 44.1 and 48 kHz.
    return 2 ** Math.round(Math.log2(sampleRate * 0.045));
  }

  // In-place radix-2 FFT; inverse leaves the 1/N scaling to the caller.
  function fft(re, im, inverse) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let t = re[i]; re[i] = re[j]; re[j] = t;
        t = im[i]; im[i] = im[j]; im[j] = t;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const angle = (inverse ? 2 : -2) * Math.PI / len;
      const wRe = Math.cos(angle), wIm = Math.sin(angle);
      const half = len >> 1;
      for (let i = 0; i < n; i += len) {
        let cRe = 1, cIm = 0;
        for (let k = 0; k < half; k++) {
          const a = i + k, b = a + half;
          const xRe = re[b] * cRe - im[b] * cIm;
          const xIm = re[b] * cIm + im[b] * cRe;
          re[b] = re[a] - xRe; im[b] = im[a] - xIm;
          re[a] += xRe; im[a] += xIm;
          const next = cRe * wRe - cIm * wIm;
          cIm = cRe * wIm + cIm * wRe;
          cRe = next;
        }
      }
    }
  }

  function chirpBand(type, sampleRate) {
    const spec = PING_TYPES[type] || PING_TYPES.quiet;
    const f1 = Math.min(spec.f1, 0.45 * sampleRate);
    const f0 = Math.min(spec.f0, f1 - 3000);
    return { f0, f1, duration: spec.ms / 1000 };
  }

  // The chirp at time t (seconds) after its start: a linear sweep under a Tukey window.
  function chirpAt(band, t) {
    const T = band.duration;
    if (t <= 0 || t >= T) return 0;
    const edge = 0.25 * T;
    let w = 1;
    if (t < edge) w = 0.5 - 0.5 * Math.cos(Math.PI * t / edge);
    else if (t > T - edge) w = 0.5 - 0.5 * Math.cos(Math.PI * (T - t) / edge);
    return w * Math.sin(2 * Math.PI * (band.f0 * t + (band.f1 - band.f0) * t * t / (2 * T)));
  }

  function makePing(type, sampleRate, length) {
    const band = chirpBand(type, sampleRate);
    const out = new Float32Array(length);
    const count = Math.min(length, Math.ceil(band.duration * sampleRate));
    for (let i = 0; i < count; i++) out[i] = chirpAt(band, i / sampleRate);
    return out;
  }

  /* Turns microphone frames into a distance. `process(frame, hint)` returns the phase it is in
     and, once tracking, the nearest strong echo (or the one near `hint`, the tracker's prediction). */
  class EchoProcessor {
    constructor(options) {
      this.fs = options.sampleRate;
      this.N = options.length || frameLength(this.fs);
      this.speed = options.speed || speedOfSound(20);
      this.offset = options.offset || 0;
      this.maxRange = options.maxRange || 3;
      this.bins = Math.floor(this.N * 0.6);

      const N = this.N;
      this.tRe = new Float64Array(N); this.tIm = new Float64Array(N);
      this.re = new Float64Array(N); this.im = new Float64Array(N);
      this.env = new Float64Array(N);
      this.aRe = new Float64Array(this.bins); this.aIm = new Float64Array(this.bins);
      this.bgRe = new Float64Array(this.bins); this.bgIm = new Float64Array(this.bins);
      this.bgMag = new Float64Array(this.bins);
      this.cohFloor = new Float64Array(this.bins); this.magFloor = new Float64Array(this.bins);
      this.floor = new Float64Array(this.bins);
      this.pRe = new Float64Array(this.bins); this.pIm = new Float64Array(this.bins);
      this.motion = new Float64Array(this.bins);
      this.motionFloor = new Float64Array(this.bins); this.motionThreshold = new Float64Array(this.bins);
      this.residual = new Float32Array(this.bins);
      this.threshold = new Float32Array(this.bins);
      this.setPing(options.pingType || 'quiet');
    }

    setPing(type) {
      this.pingType = type;
      this.ping = makePing(type, this.fs, this.N);
      let energy = 0;
      for (let i = 0; i < this.N; i++) {
        this.tRe[i] = this.ping[i]; this.tIm[i] = 0;
        energy += this.ping[i] * this.ping[i];
      }
      fft(this.tRe, this.tIm, false);
      this.scale = 1 / (energy * this.N);
      this.recalibrate();
    }

    recalibrate() {
      this.frame = 0;
      this.ref = -1;
      this.strays = 0;
      this.coherent = false;
      this.stale = 0;
      this.directLevel = 0;
      this.clarity = 0;
      this.bgRe.fill(0); this.bgIm.fill(0); this.bgMag.fill(0);
      this.cohFloor.fill(0); this.magFloor.fill(0);
      this.motion.fill(0); this.motionFloor.fill(0);
      this.still = 0; this.rival = 0;
      this.cohSum = 0; this.magSum = 0;
    }

    binToDistance(bin) { return 0.5 * this.speed * bin / this.fs + this.offset; }
    distanceToBin(distance) { return 2 * (distance - this.offset) * this.fs / this.speed; }

    // Matched filter: the analytic cross-correlation of the frame with the ping.
    compress(frame) {
      const N = this.N, re = this.re, im = this.im, env = this.env;
      for (let i = 0; i < N; i++) { re[i] = frame[i]; im[i] = 0; }
      fft(re, im, false);
      const half = N >> 1;
      for (let k = 0; k < N; k++) {
        const gain = (k === 0 || k === half) ? 1 : (k < half ? 2 : 0);
        const xr = re[k], xi = im[k];
        re[k] = gain * (xr * this.tRe[k] + xi * this.tIm[k]);
        im[k] = gain * (xi * this.tRe[k] - xr * this.tIm[k]);
      }
      fft(re, im, true);
      let best = 0, bestAt = 0, total = 0;
      for (let i = 0; i < N; i++) {
        re[i] *= this.scale; im[i] *= this.scale;
        const m = Math.hypot(re[i], im[i]);
        env[i] = m;
        total += m;
        if (m > best) { best = m; bestAt = i; }
      }
      // How far the direct sound stands above everything else: low when the ping is not heard.
      this.clarity = total > 0 ? best * N / total : 0;
      return bestAt;
    }

    // The direct sound's index: it stays put, so follow it closely and move only if it truly jumps.
    locateDirect(globalAt) {
      const N = this.N, env = this.env;
      if (this.ref < 0 || this.frame < SETTLE_FRAMES) { this.ref = globalAt; return; }
      let best = -1, bestAt = this.ref;
      for (let d = -4; d <= 4; d++) {
        const i = (this.ref + d + N) % N;
        if (env[i] > best) { best = env[i]; bestAt = i; }
      }
      const gap = Math.abs(((globalAt - this.ref + N + N / 2) % N) - N / 2);
      if (gap > 4 && env[globalAt] > 1.5 * best) {
        if (++this.strays >= 6) { this.ref = globalAt; this.strays = 0; }
        else this.ref = bestAt;
      } else {
        this.strays = 0;
        this.ref = bestAt;
      }
    }

    process(frame, hint) {
      const globalAt = this.compress(frame);
      this.locateDirect(globalAt);
      const N = this.N, bins = this.bins, ref = this.ref;
      const dRe = this.re[ref], dIm = this.im[ref];
      const power = dRe * dRe + dIm * dIm;
      this.directLevel = Math.sqrt(power);
      const index = this.frame++;
      if (index < SETTLE_FRAMES || power === 0) {
        return { state: 'settling', progress: 0, distance: NaN };
      }

      // Align to the direct sound and divide by it, which removes gain and timing drift.
      const aRe = this.aRe, aIm = this.aIm;
      for (let k = 0; k < bins; k++) {
        const i = (ref + k) % N;
        aRe[k] = (this.re[i] * dRe + this.im[i] * dIm) / power;
        aIm[k] = (this.im[i] * dRe - this.re[i] * dIm) / power;
      }

      const learnEnd = SETTLE_FRAMES + LEARN_FRAMES;
      const floorEnd = learnEnd + FLOOR_FRAMES;
      if (index < learnEnd) {
        for (let k = 0; k < bins; k++) {
          this.bgRe[k] += aRe[k] / LEARN_FRAMES;
          this.bgIm[k] += aIm[k] / LEARN_FRAMES;
          this.bgMag[k] += Math.hypot(aRe[k], aIm[k]) / LEARN_FRAMES;
          this.pRe[k] = aRe[k]; this.pIm[k] = aIm[k];
        }
        return { state: 'calibrating', progress: (index - SETTLE_FRAMES + 1) / (LEARN_FRAMES + FLOOR_FRAMES), distance: NaN };
      }
      if (index < floorEnd) {
        for (let k = 0; k < bins; k++) {
          const coh = Math.hypot(aRe[k] - this.bgRe[k], aIm[k] - this.bgIm[k]);
          const mag = Math.abs(Math.hypot(aRe[k], aIm[k]) - this.bgMag[k]);
          const stir = Math.hypot(aRe[k] - this.pRe[k], aIm[k] - this.pIm[k]);
          if (stir > this.motionFloor[k]) this.motionFloor[k] = stir;
          this.pRe[k] = aRe[k]; this.pIm[k] = aIm[k];
          if (coh > this.cohFloor[k]) this.cohFloor[k] = coh;
          if (mag > this.magFloor[k]) this.magFloor[k] = mag;
          this.cohSum += coh; this.magSum += mag;
        }
        if (index === floorEnd - 1) {
          // Subtract the room with its phase when the clocks hold steady, else by size alone.
          this.coherent = this.cohSum < 3 * this.magSum;
          this.spreadFloor();
        }
        return { state: 'calibrating', progress: (index - SETTLE_FRAMES + 1) / (LEARN_FRAMES + FLOOR_FRAMES), distance: NaN };
      }

      const first = Math.max(4, Math.ceil(this.distanceToBin(MIN_RANGE)));
      const last = Math.min(bins - 2, Math.floor(this.distanceToBin(this.maxRange)));
      const residual = this.residual;
      let cohTotal = 0, magTotal = 0;
      for (let k = 0; k < bins; k++) {
        const coh = Math.hypot(aRe[k] - this.bgRe[k], aIm[k] - this.bgIm[k]);
        const mag = Math.hypot(aRe[k], aIm[k]) - this.bgMag[k];
        cohTotal += coh; magTotal += Math.abs(mag);
        // A drop in size is something that has left since the room was learned, not an echo.
        residual[k] = this.coherent ? (mag < -0.5 * coh ? 0 : coh) : Math.max(0, mag);
      }
      if (this.coherent) {
        // A learned room that has gone stale leaves a pedestal everywhere; fall back to sizes.
        this.stale += ((cohTotal > 8 * magTotal ? 1 : 0) - this.stale) * 0.05;
        if (this.stale > 0.7) { this.coherent = false; this.spreadFloor(); }
      }

      // How much each bin changes from ping to ping: a moving reflector stirs its bins, while a
      // fixed object (or the gap left by one that was in view while the room was learned) does not.
      const motion = this.motion;
      for (let k = 0; k < bins; k++) {
        motion[k] += 0.1 * (Math.hypot(aRe[k] - this.pRe[k], aIm[k] - this.pIm[k]) - motion[k]);
        this.pRe[k] = aRe[k]; this.pIm[k] = aIm[k];
      }
      const isPeak = (k) => residual[k] > this.threshold[k] && residual[k] >= residual[k - 1] && residual[k] >= residual[k + 1];
      const isMoving = (k) => motion[k] > this.motionThreshold[k] || motion[k - 2] > this.motionThreshold[k - 2] || motion[k + 2] > this.motionThreshold[k + 2];
      // The nearest strong echo outside [skipLo, skipHi], allowing for echoes weakening with distance.
      const nearest = (movingOnly, skipLo, skipHi) => {
        let best = 0;
        for (let pass = 0; pass < 2; pass++) {
          for (let k = first; k <= last; k++) {
            if ((k >= skipLo && k <= skipHi) || !isPeak(k) || (movingOnly && !isMoving(k))) continue;
            const score = residual[k] * k;
            if (pass === 0) { if (score > best) best = score; } else if (score >= 0.5 * best) return k;
          }
          if (best === 0) break;
        }
        return -1;
      };

      let pick = -1, jump = false;
      if (Number.isFinite(hint)) {
        const center = this.distanceToBin(hint);
        const gate = 0.3 * 2 * this.fs / this.speed;
        const lo = Math.max(first, Math.floor(center - gate)), hi = Math.min(last, Math.ceil(center + gate));
        let best = 0;
        for (let k = lo; k <= hi; k++) {
          if (!isPeak(k)) continue;
          // Prefer the echo nearest the prediction among those of similar strength.
          const weight = residual[k] / (1 + Math.abs(k - center) / gate);
          if (weight > best) { best = weight; pick = k; }
        }
        // Following something that sits dead still while something else moves: follow the mover.
        this.still = pick > 0 && isMoving(pick) ? 0 : this.still + 1;
        const rival = this.still > 18 ? nearest(true, lo, hi) : -1;
        this.rival = rival > 0 ? this.rival + 1 : 0;
        if (this.rival >= 5) { pick = rival; jump = true; this.still = 0; this.rival = 0; }
      } else {
        this.still = 0; this.rival = 0;
        pick = nearest(true, -1, -1);
        if (pick < 0) pick = nearest(false, -1, -1);
      }

      // Keep the learned room fresh (air warms, things get moved), except around the echo in use.
      const keep = Number.isFinite(hint) && !jump ? this.distanceToBin(hint) : pick;
      const guard = 0.35 * 2 * this.fs / this.speed;
      for (let k = 0; k < bins; k++) {
        if (keep > 0 && Math.abs(k - keep) < guard) continue;
        this.bgRe[k] += ADAPT * (aRe[k] - this.bgRe[k]);
        this.bgIm[k] += ADAPT * (aIm[k] - this.bgIm[k]);
        this.bgMag[k] += ADAPT * (Math.hypot(aRe[k], aIm[k]) - this.bgMag[k]);
      }

      let distance = NaN, bin = NaN;
      if (pick > 0) {
        const a = residual[pick - 1], b = residual[pick], c = residual[pick + 1];
        const curve = a - 2 * b + c;
        bin = pick + (curve < 0 ? 0.5 * (a - c) / curve : 0);
        distance = this.binToDistance(bin);
      }
      return { state: 'tracking', progress: 1, distance, jump };
    }

    spreadFloor() {
      const source = this.coherent ? this.cohFloor : this.magFloor;
      const bins = this.bins;
      for (let k = 0; k < bins; k++) {
        let peak = 0;
        for (let j = Math.max(0, k - 6); j <= Math.min(bins - 1, k + 6); j++) if (source[j] > peak) peak = source[j];
        this.floor[k] = peak;
        this.threshold[k] = Math.max(3.5 * peak, 0.003);
        let stir = 0;
        for (let j = Math.max(0, k - 6); j <= Math.min(bins - 1, k + 6); j++) if (this.motionFloor[j] > stir) stir = this.motionFloor[j];
        this.motionThreshold[k] = Math.max(2.5 * stir, 0.002);
      }
    }
  }

  /* A constant-velocity Kalman filter over the picked distances. It needs two agreeing echoes to
     start, coasts through short dropouts, and lets go after about half a second without one. */
  class MotionTracker {
    constructor() {
      this.accel = 3;        // m/s^2: how hard the reflector may be pushed around
      this.noise = 0.012;    // m: scatter of one echo pick
      this.reset();
    }

    reset() {
      this.active = false;
      this.pending = NaN;
      this.misses = 0;
      this.s = NaN; this.v = 0;
      this.p00 = 0; this.p01 = 0; this.p11 = 0;
    }

    get hint() { return this.active ? this.s : NaN; }

    step(measured, dt) {
      if (!this.active) {
        if (Number.isFinite(measured)) {
          if (Math.abs(measured - this.pending) < 0.12) {
            this.active = true;
            this.s = measured; this.v = 0;
            this.p00 = this.noise * this.noise; this.p01 = 0; this.p11 = 0.25;
            this.misses = 0;
          }
          this.pending = measured;
        } else {
          this.pending = NaN;
        }
        return { s: this.active ? this.s : NaN, v: 0, valid: this.active };
      }

      const q = this.accel * this.accel;
      this.s += this.v * dt;
      const p00 = this.p00 + dt * (2 * this.p01 + dt * this.p11) + q * dt ** 4 / 4;
      const p01 = this.p01 + dt * this.p11 + q * dt ** 3 / 2;
      const p11 = this.p11 + q * dt * dt;
      this.p00 = p00; this.p01 = p01; this.p11 = p11;

      const innovation = measured - this.s;
      if (Number.isFinite(measured) && Math.abs(innovation) < 0.3) {
        const total = this.p00 + this.noise * this.noise;
        const k0 = this.p00 / total, k1 = this.p01 / total;
        this.s += k0 * innovation;
        this.v += k1 * innovation;
        this.p11 -= k1 * this.p01;
        this.p01 -= k1 * this.p00;
        this.p00 -= k0 * this.p00;
        this.misses = 0;
      } else {
        this.misses++;
        this.v *= 0.8;
        if (this.misses > 12) { this.reset(); return { s: NaN, v: 0, valid: false }; }
      }
      const valid = this.misses <= 6;
      return { s: valid ? this.s : NaN, v: valid ? this.v : 0, valid };
    }
  }

  /* Stands in for the speaker, room and microphone (open the page with ?sim=1): frames hold the
     direct sound, fixed room echoes, noise and one echo from a reflector at `distance`. */
  class SimulatedRoom {
    constructor(sampleRate, length) {
      this.fs = sampleRate; this.N = length;
      this.distance = 1;
      this.shift = 613.37;
      this.clutter = [[0.31, 0.32], [0.86, 0.11], [1.94, 0.07], [2.73, 0.05], [3.4, 0.04]];
    }

    frame(band, speed, offset) {
      const out = new Float32Array(this.N);
      const add = (delay, gain) => {
        const start = Math.ceil(delay), count = Math.ceil(band.duration * this.fs) + 1;
        for (let i = 0; i < count; i++) {
          const n = start + i;
          out[n % this.N] += gain * chirpAt(band, (n - delay) / this.fs);
        }
      };
      add(this.shift, 0.5);
      for (const [path, gain] of this.clutter) add(this.shift + path * this.fs / speed, 0.5 * gain);
      const d = this.distance;
      if (Number.isFinite(d) && d > 0.05) add(this.shift + 2 * (d - offset) * this.fs / speed, 0.5 * Math.min(0.2, 0.035 / d));
      for (let i = 0; i < this.N; i++) {
        out[i] += 0.0015 * (Math.random() + Math.random() + Math.random() + Math.random() - 2);
      }
      return out;
    }
  }

  /* The audio engine: plays the ping loop, captures the microphone and reports one sample per ping
     through `onSample({ t, s, v, valid, raw, state, progress, ... })`. */
  class EchoEngine {
    constructor(options) {
      this.options = Object.assign({ pingType: 'quiet', level: 0.6, tempC: 20, offset: 0.08, maxRange: 3, sim: false }, options);
      this.onSample = null;
      this.running = false;
      this.tracker = new MotionTracker();
      this.processor = null;
      this.time = 0;
    }

    get sampleRate() { return this.context ? this.context.sampleRate : 48000; }
    get period() { return this.processor ? this.processor.N / this.processor.fs : 0.0427; }

    async start() {
      if (this.running) return;
      const AudioContextClass = root.AudioContext || root.webkitAudioContext;
      if (!AudioContextClass) throw new Error('This browser does not support Web Audio.');
      if (!this.context) this.context = new AudioContextClass({ latencyHint: 'interactive' });
      const context = this.context;
      // Unlock audio inside the gesture, before waiting for microphone permission.
      const resumed = context.resume();
      const fs = context.sampleRate;
      const length = frameLength(fs);

      if (!this.options.sim) {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('This browser does not support microphone access.');
        }
        const strict = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 };
        try {
          this.stream = await navigator.mediaDevices.getUserMedia({ audio: strict });
        } catch (error) {
          if (error && (error.name === 'NotAllowedError' || error.name === 'SecurityError')) throw error;
          this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }
      }
      await resumed;

      this.processor = new EchoProcessor({
        sampleRate: fs, length, pingType: this.options.pingType,
        speed: speedOfSound(this.options.tempC), offset: this.options.offset, maxRange: this.options.maxRange
      });
      this.tracker.reset();
      this.time = 0;
      this.running = true;

      this.output = context.createGain();
      this.output.gain.value = this.options.level;
      this.output.connect(context.destination);
      this.playPing();

      if (this.options.sim) {
        this.room = this.room || new SimulatedRoom(fs, length);
        const started = performance.now();
        let made = 0;
        this.simTimer = setInterval(() => {
          const due = Math.min(made + 6, Math.floor((performance.now() - started) / 1000 / this.period));
          for (; made < due; made++) {
            this.handleFrame(this.room.frame(chirpBand(this.options.pingType, fs), this.processor.speed, this.processor.offset));
          }
        }, 20);
        return;
      }

      this.micSource = context.createMediaStreamSource(this.stream);
      this.sink = context.createGain();
      this.sink.gain.value = 0;
      this.sink.connect(context.destination);
      if (context.audioWorklet && root.AudioWorkletNode) {
        await context.audioWorklet.addModule(new URL('capture-worklet.js', this.options.baseUrl || document.baseURI).href);
        if (!this.running) return;
        this.capture = new AudioWorkletNode(context, 'echo-capture', {
          numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit',
          processorOptions: { length }
        });
        this.capture.port.onmessage = (event) => this.handleFrame(event.data);
      } else {
        // Older browsers: gather the frames on the main thread.
        const pending = new Float32Array(length);
        let filled = 0;
        this.capture = context.createScriptProcessor(1024, 1, 1);
        this.capture.onaudioprocess = (event) => {
          const input = event.inputBuffer.getChannelData(0);
          for (let i = 0; i < input.length; i++) {
            pending[filled++] = input[i];
            if (filled === length) { this.handleFrame(pending.slice()); filled = 0; }
          }
        };
      }
      this.micSource.connect(this.capture);
      this.capture.connect(this.sink);
    }

    playPing() {
      const context = this.context, processor = this.processor;
      if (this.pingSource) { try { this.pingSource.stop(); } catch (error) { /* already stopped */ } this.pingSource.disconnect(); }
      const buffer = context.createBuffer(1, processor.N, processor.fs);
      buffer.getChannelData(0).set(processor.ping);
      this.pingSource = context.createBufferSource();
      this.pingSource.buffer = buffer;
      this.pingSource.loop = true;
      this.pingSource.connect(this.output);
      this.pingSource.start();
    }

    handleFrame(frame) {
      if (!this.running) return;
      const processor = this.processor;
      const result = processor.process(frame, this.tracker.hint);
      const dt = this.period;
      let motion = { s: NaN, v: 0, valid: false };
      if (result.state === 'tracking') {
        if (result.jump) this.tracker.reset();
        motion = this.tracker.step(result.distance, dt);
        this.time += dt;
      }
      if (this.onSample) {
        this.onSample({
          t: this.time, dt, state: result.state, progress: result.progress,
          s: motion.s, v: motion.v, valid: motion.valid, raw: result.distance,
          echoTime: motion.valid ? 2 * (motion.s - processor.offset) / processor.speed : NaN,
          processor
        });
      }
    }

    set(changes) {
      const changed = {};
      for (const key of Object.keys(changes)) if (this.options[key] !== changes[key]) changed[key] = true;
      Object.assign(this.options, changes);
      if (!this.running) return;
      changes = changed;
      const processor = this.processor;
      if ('level' in changes) this.output.gain.setTargetAtTime(this.options.level, this.context.currentTime, 0.02);
      if ('tempC' in changes) processor.speed = speedOfSound(this.options.tempC);
      if ('offset' in changes) processor.offset = this.options.offset;
      if ('maxRange' in changes) processor.maxRange = this.options.maxRange;
      if ('pingType' in changes) {
        processor.setPing(this.options.pingType);
        this.playPing();
        this.tracker.reset();
      }
    }

    recalibrate() {
      if (!this.running) return;
      this.processor.recalibrate();
      this.tracker.reset();
    }

    stop() {
      if (!this.running) return;
      this.running = false;
      clearInterval(this.simTimer);
      if (this.pingSource) { try { this.pingSource.stop(); } catch (error) { /* already stopped */ } this.pingSource.disconnect(); this.pingSource = null; }
      if (this.capture) {
        if (this.capture.port) this.capture.port.onmessage = null;
        else this.capture.onaudioprocess = null;
        this.capture.disconnect(); this.capture = null;
      }
      if (this.micSource) { this.micSource.disconnect(); this.micSource = null; }
      if (this.sink) { this.sink.disconnect(); this.sink = null; }
      if (this.output) { this.output.disconnect(); this.output = null; }
      if (this.stream) { this.stream.getTracks().forEach((track) => track.stop()); this.stream = null; }
      if (this.context && this.context.state === 'running') this.context.suspend();
    }
  }

  const api = { PING_TYPES, MIN_RANGE, speedOfSound, frameLength, chirpBand, makePing, EchoProcessor, MotionTracker, SimulatedRoom, EchoEngine };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.EchoSonar = api;
})(typeof self !== 'undefined' ? self : globalThis);
