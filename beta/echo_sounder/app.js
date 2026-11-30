/* Echo Sounder: the measuring screen (readouts, settings, graphs) and the shared engine. */
(function () {
  'use strict';

  const { EchoEngine, speedOfSound } = window.EchoSonar;
  const SETTINGS_KEY = 'panphy-echo-sounder-settings';
  const MAX_SAMPLES = 30000;      // about 20 minutes
  const $ = (id) => document.getElementById(id);

  const params = new URLSearchParams(location.search);
  const state = {
    sim: params.has('sim'),
    mode: 'measure',
    starting: false,
    pingType: 'quiet',
    level: 60,          // %
    tempC: 20,
    offsetCm: 8,
    maxRange: 3,        // m
    windowSeconds: 10,
    graphs: { displacement: true, velocity: true, echoes: false },
    times: [], positions: [], velocities: [],
    latest: null,
    lostSince: 0,
    hoverTime: null,
    echoScale: 0.02,
    dirty: true,
    colors: {}
  };

  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    for (const key of ['pingType', 'level', 'tempC', 'offsetCm', 'maxRange', 'windowSeconds']) {
      if (typeof saved[key] === typeof state[key]) state[key] = saved[key];
    }
    if (saved.graphs) Object.assign(state.graphs, saved.graphs);
  } catch (error) { /* start from the defaults */ }

  function saveSettings() {
    try {
      const { pingType, level, tempC, offsetCm, maxRange, windowSeconds, graphs } = state;
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ pingType, level, tempC, offsetCm, maxRange, windowSeconds, graphs }));
    } catch (error) { /* storage is optional */ }
  }

  const engineOptions = () => ({
    pingType: state.pingType, level: state.level / 100, tempC: state.tempC,
    offset: state.offsetCm / 100, maxRange: state.maxRange
  });
  const engine = new EchoEngine(Object.assign(engineOptions(), {
    sim: state.sim, baseUrl: new URL('.', document.currentScript.src).href
  }));
  const listeners = new Set();
  let wakeLock = null;

  // ---------- Engine ----------
  const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 4.5v15l13-7.5z"/></svg>';
  const ICON_STOP = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>';

  function setStatus(text, isError) {
    const node = $('statusMessage');
    if (node.textContent !== text) node.textContent = text;
    node.classList.toggle('is-error', !!isError);
  }

  function syncTransport() {
    const button = $('startBtn');
    const label = engine.running ? 'Stop' : 'Start';
    button.innerHTML = engine.running ? ICON_STOP : ICON_PLAY;
    button.classList.toggle('is-running', engine.running);
    button.setAttribute('aria-label', label);
    button.title = label;
    button.disabled = state.starting;
    $('recalibrateBtn').disabled = !engine.running;
    $('csvBtn').disabled = engine.running || state.times.length === 0;
    notify({ type: 'transport' });
  }

  function describeError(error) {
    if (error && (error.name === 'NotAllowedError' || error.name === 'SecurityError')) {
      return 'Microphone access is blocked. Allow it for this site, then start again.';
    }
    if (error && error.name === 'NotFoundError') return 'No microphone was found.';
    return (error && error.message) || 'The microphone could not be started.';
  }

  async function start() {
    if (engine.running || state.starting) return true;
    state.starting = true;
    state.times = []; state.positions = []; state.velocities = [];
    state.latest = null; state.lostSince = 0; state.hoverTime = null;
    setStatus('');
    syncTransport();
    let ok = true;
    try {
      engine.set(engineOptions());
      await engine.start();
      if (engine.room) engine.room.distance = Number($('simSlider').value);
      if (navigator.wakeLock) navigator.wakeLock.request('screen').then((lock) => { wakeLock = lock; }).catch(() => {});
    } catch (error) {
      engine.stop();
      ok = false;
      state.error = describeError(error);
      setStatus(state.error, true);
    }
    state.starting = false;
    syncTransport();
    requestDraw();
    return ok;
  }

  function stop() {
    engine.stop();
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
    $('calibrationBar').hidden = true;
    setStatus('');
    syncTransport();
    requestDraw();
  }

  function notify(event) {
    listeners.forEach((listener) => listener(event));
  }

  engine.onSample = (sample) => {
    state.latest = sample;
    if (sample.state === 'tracking') {
      state.times.push(sample.t);
      state.positions.push(sample.valid ? sample.s : NaN);
      state.velocities.push(sample.valid ? sample.v : NaN);
      if (state.times.length > MAX_SAMPLES) {
        state.times.splice(0, 2000); state.positions.splice(0, 2000); state.velocities.splice(0, 2000);
      }
      if (sample.valid) state.lostSince = sample.t;
    } else {
      state.lostSince = 0;
    }
    notify({ type: 'sample', sample });
    requestDraw();
  };

  function statusFor(sample) {
    if (!sample) return '';
    if (sample.processor.clarity < 6) return 'Cannot hear the ping: turn the volume up or try the Audible ping.';
    if (sample.state !== 'tracking') return 'Learning the room: keep the space in front clear.';
    if (!sample.valid && sample.t - state.lostSince > 1.2) return 'No echo: hold a flat board facing the device.';
    return '';
  }

  // ---------- Readouts ----------
  function updateReadouts() {
    const sample = engine.running ? state.latest : null;
    const valid = sample && sample.valid;
    $('distanceValue').textContent = valid ? sample.s.toFixed(2) : '–';
    $('echoTimeValue').textContent = valid ? (sample.echoTime * 1000).toFixed(2) : '–';
    $('velocityValue').textContent = valid ? (sample.v >= 0 ? '+' : '−') + Math.abs(sample.v).toFixed(2) : '–';
    const calibrating = !!sample && sample.state !== 'tracking';
    $('calibrationBar').hidden = !calibrating;
    if (calibrating) $('calibrationFill').style.width = `${Math.round(sample.progress * 100)}%`;
    if (engine.running) setStatus(statusFor(sample), false);
  }

  // ---------- Graphs ----------
  const views = {};
  for (const [name, id] of [['displacement', 'displacementCanvas'], ['velocity', 'velocityCanvas'], ['echoes', 'echoCanvas']]) {
    const canvas = $(id);
    views[name] = { canvas, context: canvas.getContext('2d'), width: 0, height: 0 };
  }
  const PAD = { left: 46, right: 12, top: 10, bottom: 26 };

  function readColors() {
    const style = getComputedStyle(document.documentElement);
    const pick = (name) => style.getPropertyValue(name).trim();
    state.colors = {
      ink: pick('--ink-2'), faint: pick('--ink-3'), line: pick('--line'), strong: pick('--line-strong'),
      displacement: pick('--s-line'), velocity: pick('--v-line'), echoes: pick('--echo-line'), accent: pick('--accent')
    };
  }

  function fitCanvas(view) {
    const rect = view.canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(rect.width), height = Math.round(rect.height);
    if (view.canvas.width !== Math.round(width * ratio) || view.canvas.height !== Math.round(height * ratio)) {
      view.canvas.width = Math.round(width * ratio);
      view.canvas.height = Math.round(height * ratio);
    }
    view.width = width; view.height = height;
    view.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    view.context.clearRect(0, 0, width, height);
    return width > 80 && height > 60;
  }

  function niceStep(span, target) {
    const rough = span / target;
    const power = 10 ** Math.floor(Math.log10(rough));
    const unit = rough / power;
    return (unit > 5 ? 10 : unit > 2 ? 5 : unit > 1 ? 2 : 1) * power;
  }

  // Axes, grid and tick labels for a plot of [x0, x1] by [y0, y1]; returns the two scale functions.
  function drawAxes(view, x0, x1, y0, y1, xLabel, yLabel) {
    const { context: c, width, height } = view;
    const plotW = width - PAD.left - PAD.right, plotH = height - PAD.top - PAD.bottom;
    const toX = (x) => PAD.left + (x - x0) / (x1 - x0) * plotW;
    const toY = (y) => PAD.top + (y1 - y) / (y1 - y0) * plotH;
    c.font = '11px "IBM Plex Mono", ui-monospace, monospace';
    c.lineWidth = 1;
    c.textBaseline = 'middle'; c.textAlign = 'right';
    const yStep = niceStep(y1 - y0, Math.max(2, plotH / 42));
    for (let y = Math.ceil(y0 / yStep - 1e-9) * yStep; y <= y1 + 1e-9; y += yStep) {
      const py = Math.round(toY(y)) + 0.5;
      c.strokeStyle = Math.abs(y) < 1e-9 ? state.colors.strong : state.colors.line;
      c.beginPath(); c.moveTo(PAD.left, py); c.lineTo(width - PAD.right, py); c.stroke();
      c.fillStyle = state.colors.ink;
      c.fillText(Number(y.toFixed(6)).toString(), PAD.left - 6, py);
    }
    c.textBaseline = 'top'; c.textAlign = 'center';
    const xStep = niceStep(x1 - x0, Math.max(2, plotW / 80));
    for (let x = Math.ceil(x0 / xStep - 1e-9) * xStep; x <= x1 + 1e-9; x += xStep) {
      const px = Math.round(toX(x)) + 0.5;
      c.strokeStyle = state.colors.line;
      c.beginPath(); c.moveTo(px, PAD.top); c.lineTo(px, height - PAD.bottom); c.stroke();
      c.fillStyle = state.colors.ink;
      c.fillText(Number(x.toFixed(6)).toString(), px, height - PAD.bottom + 6);
    }
    c.fillStyle = state.colors.faint;
    c.textAlign = 'right'; c.textBaseline = 'bottom';
    c.fillText(xLabel, width - PAD.right - 4, height - PAD.bottom - 4);
    c.textAlign = 'left'; c.textBaseline = 'top';
    c.fillText(yLabel, PAD.left + 6, PAD.top + 4);
    return { toX, toY, plotW, plotH };
  }

  function timeWindow() {
    const count = state.times.length;
    const end = Math.max(state.windowSeconds, count ? state.times[count - 1] : 0);
    return [end - state.windowSeconds, end];
  }

  function firstIndexFrom(time) {
    let lo = 0, hi = state.times.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (state.times[mid] < time) lo = mid + 1; else hi = mid; }
    return lo;
  }

  function drawTimeGraph(name, values, yLabel, y0, y1, digits) {
    const view = views[name];
    if (!state.graphs[name] || !fitCanvas(view)) return;
    const [t0, t1] = timeWindow();
    const scale = drawAxes(view, t0, t1, y0, y1, 't / s', yLabel);
    const c = view.context;
    c.save();
    c.beginPath(); c.rect(PAD.left, PAD.top, scale.plotW, scale.plotH); c.clip();
    c.strokeStyle = state.colors[name]; c.lineWidth = 2; c.lineJoin = 'round';
    c.beginPath();
    let pen = false;
    for (let i = Math.max(0, firstIndexFrom(t0) - 1); i < state.times.length; i++) {
      const value = values[i];
      if (!Number.isFinite(value)) { pen = false; continue; }
      const x = scale.toX(state.times[i]), y = scale.toY(value);
      if (pen) c.lineTo(x, y); else c.moveTo(x, y);
      pen = true;
    }
    c.stroke();
    c.restore();

    if (state.hoverTime !== null && state.times.length) {
      const i = Math.min(state.times.length - 1, firstIndexFrom(state.hoverTime));
      const time = state.times[i], value = values[i];
      if (time >= t0 && time <= t1) {
        const x = Math.round(scale.toX(time)) + 0.5;
        c.strokeStyle = state.colors.faint; c.lineWidth = 1;
        c.beginPath(); c.moveTo(x, PAD.top); c.lineTo(x, view.height - PAD.bottom); c.stroke();
        if (Number.isFinite(value)) {
          c.fillStyle = state.colors[name];
          c.beginPath(); c.arc(x, scale.toY(value), 4, 0, 2 * Math.PI); c.fill();
        }
        const text = `${time.toFixed(2)} s, ${Number.isFinite(value) ? value.toFixed(digits) : '–'}`;
        c.font = '600 12px "IBM Plex Mono", ui-monospace, monospace';
        c.textBaseline = 'top'; c.textAlign = x > view.width / 2 ? 'right' : 'left';
        c.fillStyle = state.colors.ink;
        c.fillText(text, x + (x > view.width / 2 ? -8 : 8), PAD.top + 18);
      }
    }
  }

  function velocityLimit() {
    const [t0] = timeWindow();
    let peak = 0;
    for (let i = firstIndexFrom(t0); i < state.velocities.length; i++) {
      const v = Math.abs(state.velocities[i]);
      if (v > peak) peak = v;
    }
    return peak > 1.9 ? 4 : peak > 0.95 ? 2 : peak > 0.45 ? 1 : 0.5;
  }

  function drawEchoes() {
    const view = views.echoes;
    if (!state.graphs.echoes || !fitCanvas(view)) return;
    const sample = state.latest;
    const processor = sample && sample.processor;
    let peak = 0;
    if (processor && sample.state === 'tracking') {
      const last = Math.min(processor.bins - 1, Math.floor(processor.distanceToBin(state.maxRange)));
      for (let k = 0; k <= last; k++) peak = Math.max(peak, processor.residual[k], processor.threshold[k]);
    }
    state.echoScale = Math.max(state.echoScale * 0.97, peak * 1.25, 0.004);
    const scale = drawAxes(view, 0, state.maxRange, 0, state.echoScale, 'distance / m', 'echo strength');
    if (!processor || sample.state !== 'tracking') return;
    const c = view.context;
    c.save();
    c.beginPath(); c.rect(PAD.left, PAD.top, scale.plotW, scale.plotH); c.clip();
    const trace = (values, color, width, dash) => {
      c.strokeStyle = color; c.lineWidth = width; c.setLineDash(dash);
      c.beginPath();
      for (let k = 0; k < processor.bins; k++) {
        const distance = processor.binToDistance(k);
        if (distance > state.maxRange) break;
        const x = scale.toX(distance), y = scale.toY(values[k]);
        if (k) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.stroke();
    };
    trace(processor.threshold, state.colors.faint, 1, [4, 4]);
    trace(processor.residual, state.colors.echoes, 1.6, []);
    c.setLineDash([]);
    if (sample.valid) {
      const x = Math.round(scale.toX(sample.s)) + 0.5;
      c.strokeStyle = state.colors.accent; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x, PAD.top); c.lineTo(x, view.height - PAD.bottom); c.stroke();
    }
    c.restore();
  }

  function draw() {
    state.dirty = false;
    updateReadouts();
    if (state.mode !== 'measure') return;
    drawTimeGraph('displacement', state.positions, 's / m', 0, state.maxRange, 3);
    drawTimeGraph('velocity', state.velocities, 'v / m s⁻¹', -velocityLimit(), velocityLimit(), 2);
    drawEchoes();
  }

  function requestDraw() {
    if (state.dirty) return;
    state.dirty = true;
    requestAnimationFrame(draw);
  }

  // ---------- Controls ----------
  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }

  function syncControls() {
    document.querySelectorAll('[data-ping]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.ping === state.pingType)));
    $('levelSlider').value = state.level; $('levelNumber').value = state.level;
    $('tempNumber').value = state.tempC;
    $('offsetNumber').value = state.offsetCm;
    $('rangeSelect').value = String(state.maxRange);
    $('windowSelect').value = String(state.windowSeconds);
    $('speedValue').textContent = speedOfSound(state.tempC).toFixed(1);
    document.querySelectorAll('.graph-toggles [data-graph]').forEach((button) => {
      const shown = state.graphs[button.dataset.graph];
      button.setAttribute('aria-pressed', String(shown));
      document.querySelector(`.graph-card[data-graph="${button.dataset.graph}"]`).hidden = !shown;
    });
  }

  function change(changes) {
    Object.assign(state, changes);
    engine.set(engineOptions());
    syncControls();
    saveSettings();
    requestDraw();
  }

  function numberField(id, key, min, max, downId, upId, step) {
    const field = $(id);
    const commit = (value) => {
      if (Number.isFinite(value)) change({ [key]: Math.round(clamp(value, min, max) * 10) / 10 });
      else syncControls();
    };
    field.addEventListener('change', () => commit(parseFloat(field.value)));
    if (downId) $(downId).addEventListener('click', () => commit(state[key] - step));
    if (upId) $(upId).addEventListener('click', () => commit(state[key] + step));
  }

  $('startBtn').addEventListener('click', () => (engine.running ? stop() : start()));
  $('recalibrateBtn').addEventListener('click', () => engine.recalibrate());
  document.querySelectorAll('[data-ping]').forEach((button) => button.addEventListener('click', () => change({ pingType: button.dataset.ping })));
  $('levelSlider').addEventListener('input', () => change({ level: Number($('levelSlider').value) }));
  numberField('levelNumber', 'level', 0, 100);
  numberField('tempNumber', 'tempC', -20, 50, 'tempDown', 'tempUp', 0.5);
  numberField('offsetNumber', 'offsetCm', -50, 50, 'offsetDown', 'offsetUp', 1);
  $('rangeSelect').addEventListener('change', () => change({ maxRange: Number($('rangeSelect').value) }));
  $('windowSelect').addEventListener('change', () => change({ windowSeconds: Number($('windowSelect').value) }));
  document.querySelectorAll('.graph-toggles [data-graph]').forEach((button) => button.addEventListener('click', () => {
    state.graphs[button.dataset.graph] = !state.graphs[button.dataset.graph];
    change({});
  }));

  $('csvBtn').addEventListener('click', () => {
    const rows = ['t / s,s / m,v / m s^-1'];
    for (let i = 0; i < state.times.length; i++) {
      const s = state.positions[i], v = state.velocities[i];
      rows.push(`${state.times[i].toFixed(3)},${Number.isFinite(s) ? s.toFixed(4) : ''},${Number.isFinite(v) ? v.toFixed(4) : ''}`);
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([rows.join('\n') + '\n'], { type: 'text/csv' }));
    link.download = 'echo-sounder.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });

  for (const name of ['displacement', 'velocity']) {
    const view = views[name];
    const hover = (event) => {
      const rect = view.canvas.getBoundingClientRect();
      const [t0, t1] = timeWindow();
      const fraction = (event.clientX - rect.left - PAD.left) / (rect.width - PAD.left - PAD.right);
      state.hoverTime = fraction >= 0 && fraction <= 1 ? t0 + fraction * (t1 - t0) : null;
      requestDraw();
    };
    view.canvas.addEventListener('pointermove', hover);
    view.canvas.addEventListener('pointerdown', hover);
    view.canvas.addEventListener('pointerleave', () => { state.hoverTime = null; requestDraw(); });
  }

  function setMode(mode) {
    state.mode = mode;
    document.body.dataset.mode = mode;
    $('game').hidden = mode !== 'game';
    $('measureModeBtn').setAttribute('aria-pressed', String(mode === 'measure'));
    $('gameModeBtn').setAttribute('aria-pressed', String(mode === 'game'));
    $('transportHint').textContent = state.sim ? 'Simulated room' : mode === 'measure' ? 'Space: start / stop' : '';
    notify({ type: 'mode', mode });
    requestDraw();
  }
  $('measureModeBtn').addEventListener('click', () => setMode('measure'));
  $('gameModeBtn').addEventListener('click', () => setMode('game'));

  document.addEventListener('keydown', (event) => {
    if (event.code !== 'Space' || state.mode !== 'measure' || event.repeat) return;
    if (event.target.closest('button, input, select, a, textarea')) return;
    event.preventDefault();
    $('startBtn').click();
  });

  if (state.sim) {
    $('simPanel').hidden = false;
    $('simSlider').addEventListener('input', () => {
      const distance = Number($('simSlider').value);
      $('simValue').textContent = `${distance.toFixed(2)} m`;
      if (engine.room) engine.room.distance = distance;
    });
  }

  new ResizeObserver(requestDraw).observe($('graphList'));
  document.addEventListener('panphy:theme-change', () => { readColors(); requestDraw(); });
  document.fonts && document.fonts.ready.then(requestDraw);

  readColors();
  syncControls();
  syncTransport();
  setMode('measure');
  state.dirty = false;
  requestDraw();

  window.EchoApp = {
    state, engine, start, stop, setMode, statusFor,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }
  };
})();
