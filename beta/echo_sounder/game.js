/* Echo Sounder: Graph Chase, the game mode. A level shows a displacement-time or velocity-time
   graph; the player stands at its start distance, then moves so their own trace follows it. */
(function () {
  'use strict';

  const app = window.EchoApp;
  const PROGRESS_KEY = 'panphy-echo-sounder-progress';
  const WORLD_GATE = 8;                 // stars from the first world that open the second
  const STAR_SCORES = { s: [50, 70, 85], v: [45, 65, 80] };
  const START_ZONE = 0.1;               // m either side of the start distance
  const RUNWAY_MAX = 2.6;               // m
  const VELOCITY_LAG = 0.2;             // s
  const COLORS = { target: '#35E0D0', you: '#FFC53D', ink: '#E9F4FF', dim: '#8CA3BC', line: 'rgba(120, 200, 255, .13)', bad: '#FF5D73' };
  const STAR_PATH = 'M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6L2.5 9.5l6.6-.8z';
  const $ = (id) => document.getElementById(id);
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // A graph through the points; two points at one time make a step.
  function through(points) {
    return (t) => {
      let i = 0;
      while (i < points.length - 1 && points[i + 1][0] <= t) i++;
      if (i === points.length - 1) return points[i][1];
      const [t0, y0] = points[i], [t1, y1] = points[i + 1];
      return y0 + (y1 - y0) * clamp((t - t0) / (t1 - t0), 0, 1);
    };
  }
  const steps = (parts) => {
    // [[seconds, velocity], ...] played one after another.
    const points = [];
    let t = 0;
    for (const [seconds, value] of parts) { points.push([t, value], [t + seconds, value]); t += seconds; }
    return { fn: through(points), duration: t };
  };
  const path = (points) => ({ fn: through(points), duration: points[points.length - 1][0] });

  function mysteryGraph() {
    const points = [[0, [0.6, 1, 1.4][Math.floor(Math.random() * 3)]]];
    points.push([1, points[0][1]]);
    for (let i = 0; i < 5; i++) {
      const [t, s] = points[points.length - 1];
      if (Math.random() < 0.3 && i > 0) { points.push([t + 1.5, s]); continue; }
      let next = s;
      while (Math.abs(next - s) < 0.4) next = 0.5 + Math.random() * 1.7;
      const speed = 0.2 + Math.random() * 0.25;
      points.push([t + Math.abs(next - s) / speed, Math.round(next * 10) / 10]);
    }
    const [t, s] = points[points.length - 1];
    points.push([t + 1, s]);
    return path(points);
  }

  const WORLDS = [
    {
      kind: 's', title: 'Displacement–time',
      levels: [
        { id: 's1', name: 'Statue', ...path([[0, 1], [6, 1]]) },
        { id: 's2', name: 'Walk away', ...path([[0, 0.6], [1.5, 0.6], [8.5, 2], [10, 2]]) },
        { id: 's3', name: 'Come back', ...path([[0, 2], [1.5, 2], [8.5, 0.6], [10, 0.6]]) },
        { id: 's4', name: 'There and back', ...path([[0, 0.6], [1, 0.6], [5, 1.8], [6.5, 1.8], [10.5, 0.6], [11.5, 0.6]]) },
        { id: 's5', name: 'Stop and go', ...path([[0, 0.6], [1, 0.6], [3, 1.1], [5, 1.1], [7, 1.6], [9, 1.6], [11, 2.1], [12, 2.1]]) },
        { id: 's6', name: 'Slow, then fast', ...path([[0, 0.6], [1, 0.6], [7, 1.2], [9.5, 2.2], [11, 2.2]]) },
        { id: 's7', name: 'Zigzag', ...path([[0, 0.8], [1, 0.8], [3.5, 1.6], [6, 0.8], [8.5, 1.6], [11, 0.8], [12, 0.8]]) },
        { id: 's8', name: 'Speeding up', duration: 8.5, fn: (t) => 0.6 + 1.5 * clamp((t - 1) / 6, 0, 1) ** 2 },
        { id: 's9', name: 'The wave', duration: 13, fn: (t) => 1.3 + 0.5 * Math.sin(2 * Math.PI * Math.max(0, t - 1) / 6) },
        { id: 's10', name: 'Mixed signals', ...path([[0, 1], [1, 1], [3.5, 1.9], [5, 1.9], [8, 0.6], [9, 0.6], [10.5, 1.2], [12, 1.2], [14, 2], [15, 2]]) },
        { id: 'sx', name: 'Mystery graph', mystery: true, needs: 's5' }
      ]
    },
    {
      kind: 'v', title: 'Velocity–time',
      levels: [
        { id: 'v1', name: 'Steady away', start: 0.6, ...steps([[1.5, 0], [6, 0.2], [1.5, 0]]) },
        { id: 'v2', name: 'Steady return', start: 2, ...steps([[1.5, 0], [6, -0.2], [1.5, 0]]) },
        { id: 'v3', name: 'Go, stop, go', start: 0.6, ...steps([[1, 0], [2.5, 0.25], [2, 0], [2.5, 0.25], [1, 0]]) },
        { id: 'v4', name: 'Out and back', start: 0.6, ...steps([[1, 0], [4, 0.3], [4, -0.3], [1, 0]]) },
        { id: 'v5', name: 'Two speeds', start: 0.6, ...steps([[1, 0], [4, 0.15], [2.5, 0.4], [1, 0]]) },
        { id: 'v6', name: 'Speeding up', start: 0.6, ...path([[0, 0], [1, 0], [6, 0.5], [6, 0], [7, 0]]) },
        { id: 'v7', name: 'Triangle', start: 0.6, ...path([[0, 0], [1, 0], [3, 0.5], [5, 0], [7, -0.5], [9, 0], [10, 0]]) },
        { id: 'v8', name: 'Pendulum', start: 0.7, duration: 13.5, fn: (t) => (t < 1 || t > 13 ? 0 : 0.4 * Math.sin(2 * Math.PI * (t - 1) / 6)) }
      ]
    }
  ];
  WORLDS.forEach((world) => world.levels.forEach((level, index) => {
    level.kind = world.kind;
    level.world = world;
    level.index = index;
    if (!level.needs && index > 0) level.needs = world.levels[index - 1].id;
  }));
  const ALL_LEVELS = WORLDS.flatMap((world) => world.levels);

  const game = {
    screen: 'intro',
    phase: 'idle',        // position | countdown | run | result
    level: null,
    progress: { best: {}, all: false },
    current: { s: NaN, v: 0, valid: false, state: 'idle' },
    smoothV: 0,
    hold: 0,
    countdown: 0,
    time: 0,
    trace: [],            // { t, value, accuracy }
    total: 0,
    streak: 0,
    particles: [],
    frame: 0,
    waitingForRoom: false
  };

  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}');
    if (saved.best && typeof saved.best === 'object') game.progress.best = saved.best;
    game.progress.all = !!saved.all;
  } catch (error) { /* start fresh */ }
  const saveProgress = () => {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(game.progress)); } catch (error) { /* optional */ }
  };

  // ---------- Scoring and progress ----------
  function accuracy(kind, target, value) {
    if (!Number.isFinite(value)) return 0;
    const error = Math.abs(value - target);
    const full = kind === 's' ? 0.03 : 0.04;                               // still full marks
    const none = kind === 's' ? 0.3 : 0.14 + 0.6 * Math.abs(target);       // no marks from here
    return clamp(1 - (error - full) / (none - full), 0, 1);
  }
  const starsFor = (kind, score) => STAR_SCORES[kind].filter((needed) => score >= needed).length;
  const bestOf = (level) => game.progress.best[level.id];
  const levelStars = (level) => (level.mystery || bestOf(level) === undefined ? 0 : starsFor(level.kind, bestOf(level)));
  const worldStars = (world) => world.levels.reduce((sum, level) => sum + levelStars(level), 0);

  function isUnlocked(level) {
    if (game.progress.all) return true;
    if (level.kind === 'v' && worldStars(WORLDS[0]) < WORLD_GATE) return false;
    if (!level.needs) return true;
    const needed = ALL_LEVELS.find((other) => other.id === level.needs);
    return bestOf(needed) !== undefined && bestOf(needed) >= STAR_SCORES[needed.kind][0];
  }

  function rankFor(score) {
    if (score >= 95) return 'Human motion sensor';
    if (score >= 85) return 'Dolphin-grade sonar';
    if (score >= 70) return 'Sharp echo';
    if (score >= 50) return 'Getting warmer';
    return 'Lost in the fog';
  }

  // ---------- Sound ----------
  function beep(frequency, seconds, delay) {
    const context = app.engine.context;
    if (!context || context.state !== 'running') return;
    const at = context.currentTime + (delay || 0);
    const oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.12, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + seconds + 0.02);
  }

  // ---------- Screens ----------
  function show(screen) {
    game.screen = screen;
    document.querySelectorAll('#game .g-screen').forEach((node) => { node.hidden = node.dataset.screen !== screen; });
    if (screen === 'levels') renderLevels();
    if (screen !== 'play') game.phase = 'idle';
  }

  function starSvg(on) {
    return `<svg viewBox="0 0 24 24"${on ? ' class="is-on"' : ''}><path d="${STAR_PATH}"/></svg>`;
  }

  function drawThumbnail(canvas, level) {
    const c = canvas.getContext('2d');
    const width = canvas.width, height = canvas.height;
    c.clearRect(0, 0, width, height);
    c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round';
    if (level.mystery) {
      c.fillStyle = COLORS.you; c.font = '700 84px "Unbounded", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('?', width / 2, height / 2 + 6);
      return;
    }
    const [low, high] = valueRange(level);
    if (level.kind === 'v') {
      c.strokeStyle = COLORS.line; c.lineWidth = 2;
      const zero = height - (0 - low) / (high - low) * height;
      c.beginPath(); c.moveTo(0, zero); c.lineTo(width, zero); c.stroke();
      c.lineWidth = 5;
    }
    c.strokeStyle = COLORS.target;
    c.beginPath();
    for (let i = 0; i <= 120; i++) {
      const value = level.fn(level.duration * i / 120);
      const x = 12 + (width - 24) * i / 120, y = height - 14 - (value - low) / (high - low) * (height - 28);
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.stroke();
  }

  function renderLevels() {
    const list = $('worldList');
    list.textContent = '';
    for (const world of WORLDS) {
      const section = document.createElement('section');
      section.className = 'g-world';
      const gated = world.kind === 'v' && !game.progress.all && worldStars(WORLDS[0]) < WORLD_GATE;
      const heading = document.createElement('h3');
      heading.textContent = world.title;
      if (gated) {
        const note = document.createElement('small');
        note.textContent = `Opens at ${WORLD_GATE} stars`;
        heading.append(note);
      }
      const grid = document.createElement('div');
      grid.className = 'g-grid';
      for (const level of world.levels) {
        const unlocked = isUnlocked(level);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'g-level';
        button.disabled = !unlocked;
        const best = bestOf(level);
        const stars = level.mystery ? '' : `<span class="g-mini-stars" aria-hidden="true">${[1, 2, 3].map((n) => starSvg(levelStars(level) >= n)).join('')}</span>`;
        button.innerHTML = `<canvas width="280" height="128" aria-hidden="true"></canvas>
          <span class="g-level-name"></span>
          <span class="g-level-meta">${stars}<span>${best === undefined ? '' : `${best}%`}</span></span>
          ${unlocked ? '' : '<svg class="g-lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'}`;
        button.querySelector('.g-level-name').textContent = level.name;
        button.setAttribute('aria-label', `${level.name}${unlocked ? (best === undefined ? '' : `, best ${best}%, ${levelStars(level)} of 3 stars`) : ', locked'}`);
        drawThumbnail(button.querySelector('canvas'), level);
        button.addEventListener('click', () => beginLevel(level));
        grid.append(button);
      }
      section.append(heading, grid);
      list.append(section);
    }
    $('starTotal').textContent = String(WORLDS.reduce((sum, world) => sum + worldStars(world), 0));
    $('unlockAllBtn').hidden = game.progress.all;
  }

  // ---------- A level ----------
  function valueRange(level) {
    let low = Infinity, high = -Infinity;
    for (let i = 0; i <= 200; i++) {
      const value = level.fn(level.duration * i / 200);
      low = Math.min(low, value); high = Math.max(high, value);
    }
    if (level.kind === 's') return [0, Math.max(2.4, Math.ceil((high + 0.3) * 2) / 2)];
    const limit = Math.max(0.6, Math.ceil((Math.max(high, -low) + 0.15) * 10) / 10);
    return [-limit, limit];
  }

  function beginLevel(level) {
    if (level.mystery) Object.assign(level, mysteryGraph());
    game.level = level;
    game.range = valueRange(level);
    game.startDistance = level.kind === 's' ? level.fn(0) : level.start;
    $('hudWorld').textContent = level.world.title;
    $('hudLevel').textContent = level.name;
    show('play');
    resetRun();
  }

  function resetRun() {
    game.phase = 'position';
    game.hold = 0; game.countdown = 0; game.time = 0;
    game.trace = []; game.total = 0; game.streak = 0; game.particles = [];
    game.smoothV = 0;
    $('gameResult').hidden = true;
    $('hudScore').textContent = '0';
    $('hudStreak').hidden = true;
    $('hudProgress').style.width = '0';
    setCountdown('');
    startLoop();
  }

  function setPrompt(text, warning) {
    const node = $('gamePrompt');
    if (node.textContent !== text) node.textContent = text;
    node.classList.toggle('is-warning', !!warning);
  }

  function setCountdown(text) {
    const node = $('gameCountdown');
    node.classList.remove('is-tick');
    node.textContent = text;
    if (text) { void node.offsetWidth; node.classList.add('is-tick'); }
  }

  function onSample(sample) {
    game.current = sample;
    if (sample.state === 'tracking' && game.waitingForRoom) {
      game.waitingForRoom = false;
      $('gameIntroStatus').textContent = '';
      $('gameStartBtn').disabled = false;
      if (app.state.mode === 'game') show('levels');
    } else if (game.waitingForRoom) {
      $('gameIntroStatus').textContent = app.statusFor(sample);
    }
    if (game.screen !== 'play' || sample.state !== 'tracking') return;
    const dt = sample.dt;
    game.smoothV += (sample.valid ? sample.v - game.smoothV : -game.smoothV) * Math.min(1, dt / 0.2);
    const level = game.level;

    if (game.phase === 'position') {
      const gap = sample.s - game.startDistance;
      if (sample.valid && Math.abs(gap) <= START_ZONE) {
        game.hold += dt;
        if (game.hold >= 1) { game.phase = 'countdown'; game.countdown = 0; game.count = 0; }
      } else {
        game.hold = 0;
      }
    } else if (game.phase === 'countdown') {
      const tick = Math.floor(game.countdown / 0.8);
      if (tick + 1 > game.count && tick < 3) {
        game.count = tick + 1;
        setCountdown(String(3 - tick));
        beep(520, 0.12);
      }
      game.countdown += dt;
      if (game.countdown >= 2.4) {
        game.phase = 'run';
        game.time = 0;
        setCountdown('Go');
        beep(1040, 0.3);
      }
    } else if (game.phase === 'run') {
      const value = level.kind === 's' ? (sample.valid ? sample.s : NaN) : (sample.valid ? game.smoothV : NaN);
      // A velocity is known only after the distance has changed, so it is judged slightly late.
      const at = level.kind === 's' ? game.time : Math.max(0, game.time - VELOCITY_LAG);
      const score = accuracy(level.kind, level.fn(at), value);
      game.trace.push({ t: at, value, accuracy: score });
      game.total += score;
      game.streak = score >= 0.8 ? game.streak + dt : 0;
      game.time += dt;
      if (game.time >= level.duration) finishRun();
    }
  }

  function finishRun() {
    const level = game.level;
    game.phase = 'result';
    const score = Math.round(100 * game.total / Math.max(1, game.trace.length));
    const stars = starsFor(level.kind, score);
    const previous = bestOf(level);
    const isBest = previous === undefined || score > previous;
    if (isBest) { game.progress.best[level.id] = score; saveProgress(); }

    setCountdown('');
    setPrompt('');
    $('hudStreak').hidden = true;
    $('hudProgress').style.width = '100%';
    $('hudScore').textContent = String(score);
    $('resultStars').innerHTML = [1, 2, 3].map(() => starSvg(false)).join('');
    $('resultRank').textContent = rankFor(score);
    const best = $('resultBest');
    best.textContent = isBest ? (previous === undefined ? '' : 'New best') : `Best ${previous}%`;
    best.classList.toggle('is-new', isBest);
    const next = nextLevel(level);
    $('resultNextBtn').hidden = !next;
    $('gameResult').hidden = false;
    (next ? $('resultNextBtn') : $('resultRetryBtn')).focus();

    // Count the score up, then land the stars one by one.
    const started = performance.now();
    const output = $('resultScore');
    const count = (now) => {
      const fraction = reducedMotion.matches ? 1 : clamp((now - started) / 800, 0, 1);
      output.textContent = String(Math.round(score * (1 - (1 - fraction) ** 3)));
      if (fraction < 1 && game.phase === 'result') requestAnimationFrame(count);
    };
    requestAnimationFrame(count);
    const nodes = $('resultStars').children;
    for (let i = 0; i < stars; i++) {
      setTimeout(() => {
        if (game.phase !== 'result' || game.level !== level) return;
        nodes[i].classList.add('is-on');
        beep(660 * 1.26 ** i, 0.25);
      }, 850 + i * 320);
    }
    if (stars === 3 || (isBest && stars > 0)) setTimeout(() => { if (game.phase === 'result') confetti(); }, 850 + stars * 320);
  }

  function nextLevel(level) {
    if (level.mystery) return level;
    const levels = level.world.levels;
    let next = levels[level.index + 1];
    if (!next || next.mystery) next = level.kind === 's' ? WORLDS[1].levels[0] : null;
    return next && isUnlocked(next) ? next : null;
  }

  // ---------- Stage rendering ----------
  const stage = { graph: { canvas: $('gameCanvas') }, runway: { canvas: $('runwayCanvas') } };
  for (const view of Object.values(stage)) view.context = view.canvas.getContext('2d');
  const MARGIN = { left: 46, right: 18, top: 18, bottom: 32 };

  function fit(view) {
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
    return width > 20 && height > 60;
  }

  const hue = (score) => `hsl(${Math.round(score * 140)}, 90%, 60%)`;

  function drawGraph(now) {
    const view = stage.graph;
    if (!fit(view)) return;
    const c = view.context, level = game.level;
    const [low, high] = game.range;
    const plotW = view.width - MARGIN.left - MARGIN.right, plotH = view.height - MARGIN.top - MARGIN.bottom;
    const toX = (t) => MARGIN.left + t / level.duration * plotW;
    const toY = (value) => MARGIN.top + (high - value) / (high - low) * plotH;

    c.font = '11px "IBM Plex Mono", ui-monospace, monospace';
    c.lineWidth = 1;
    c.textAlign = 'right'; c.textBaseline = 'middle';
    const yStep = level.kind === 's' ? 0.5 : 0.2;
    for (let value = Math.ceil(low / yStep) * yStep; value <= high + 1e-9; value += yStep) {
      const y = Math.round(toY(value)) + 0.5;
      c.strokeStyle = Math.abs(value) < 1e-9 ? 'rgba(160, 215, 255, .4)' : COLORS.line;
      c.beginPath(); c.moveTo(MARGIN.left, y); c.lineTo(view.width - MARGIN.right, y); c.stroke();
      c.fillStyle = COLORS.dim;
      c.fillText(Number(value.toFixed(2)).toString(), MARGIN.left - 8, y);
    }
    c.textAlign = 'center'; c.textBaseline = 'top';
    const tStep = level.duration > 10 ? 2 : 1;
    for (let t = 0; t <= level.duration + 1e-9; t += tStep) {
      const x = Math.round(toX(t)) + 0.5;
      c.strokeStyle = COLORS.line;
      c.beginPath(); c.moveTo(x, MARGIN.top); c.lineTo(x, view.height - MARGIN.bottom); c.stroke();
      c.fillStyle = COLORS.dim;
      c.fillText(String(t), x, view.height - MARGIN.bottom + 8);
    }
    c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = COLORS.dim;
    c.fillText(level.kind === 's' ? 's / m' : 'v / m s⁻¹', MARGIN.left + 8, MARGIN.top + 4);
    c.textAlign = 'right'; c.textBaseline = 'bottom';
    c.fillText('t / s', view.width - MARGIN.right - 4, view.height - MARGIN.bottom - 6);

    // The target, in a band of full marks.
    const band = level.kind === 's' ? 0.08 : 0.06;
    const samples = 240;
    c.beginPath();
    for (let i = 0; i <= samples; i++) { const t = level.duration * i / samples; c.lineTo(toX(t), toY(level.fn(t) + band)); }
    for (let i = samples; i >= 0; i--) { const t = level.duration * i / samples; c.lineTo(toX(t), toY(level.fn(t) - band)); }
    c.closePath();
    c.fillStyle = 'rgba(53, 224, 208, .1)';
    c.fill();
    c.save();
    c.strokeStyle = COLORS.target; c.lineWidth = 4; c.lineJoin = 'round'; c.lineCap = 'round';
    c.shadowColor = COLORS.target; c.shadowBlur = 14;
    c.beginPath();
    for (let i = 0; i <= samples; i++) { const t = level.duration * i / samples; c.lineTo(toX(t), toY(level.fn(t))); }
    c.stroke();
    c.restore();

    const pulse = 0.5 + 0.5 * Math.sin(now / 180);
    const value = level.kind === 's' ? game.current.s : game.smoothV;
    const live = game.current.valid && game.current.state === 'tracking';

    if (game.phase === 'position' || game.phase === 'countdown') {
      // Where to begin, and where the player is now.
      const x = toX(0), y = toY(level.fn(0));
      c.strokeStyle = COLORS.you; c.lineWidth = 3;
      c.beginPath(); c.arc(x, y, 12 + 5 * pulse, 0, 2 * Math.PI); c.stroke();
      if (game.phase === 'position' && game.hold > 0) {
        c.lineWidth = 5;
        c.beginPath(); c.arc(x, y, 22, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.min(1, game.hold)); c.stroke();
      }
      if (live) {
        c.fillStyle = COLORS.you; c.shadowColor = COLORS.you; c.shadowBlur = 16;
        c.beginPath(); c.arc(x, clamp(toY(value), MARGIN.top, MARGIN.top + plotH), 7, 0, 2 * Math.PI); c.fill();
        c.shadowBlur = 0;
      }
    }

    // The player's trace, colored by how close it is.
    c.lineWidth = 3.5; c.lineCap = 'round';
    for (let i = 1; i < game.trace.length; i++) {
      const a = game.trace[i - 1], b = game.trace[i];
      if (!Number.isFinite(a.value) || !Number.isFinite(b.value)) continue;
      c.strokeStyle = hue(b.accuracy);
      c.beginPath(); c.moveTo(toX(a.t), toY(a.value)); c.lineTo(toX(b.t), toY(b.value)); c.stroke();
    }

    if (game.phase === 'run') {
      const x = toX(game.time);
      c.strokeStyle = 'rgba(233, 244, 255, .35)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x, MARGIN.top); c.lineTo(x, MARGIN.top + plotH); c.stroke();
      c.strokeStyle = COLORS.target; c.lineWidth = 2.5;
      c.beginPath(); c.arc(x, toY(level.fn(game.time)), 10 + 3 * pulse, 0, 2 * Math.PI); c.stroke();
      const last = game.trace[game.trace.length - 1];
      if (live && last) {
        const y = clamp(toY(value), MARGIN.top, MARGIN.top + plotH);
        c.fillStyle = hue(last.accuracy); c.shadowColor = hue(last.accuracy); c.shadowBlur = 18;
        c.beginPath(); c.arc(x, y, 7, 0, 2 * Math.PI); c.fill();
        c.shadowBlur = 0;
        if (last.accuracy >= 0.8 && !reducedMotion.matches) {
          game.particles.push({ x, y, vx: -40 - 60 * Math.random(), vy: 80 * (Math.random() - 0.5), life: 0.6, color: hue(last.accuracy), size: 3 });
        }
      }
    }

    // Sparks and confetti.
    const dt = Math.min(0.05, (now - (game.lastDraw || now)) / 1000);
    game.lastDraw = now;
    game.particles = game.particles.filter((particle) => particle.life > 0 && particle.y < view.height + 20);
    for (const particle of game.particles) {
      particle.x += particle.vx * dt; particle.y += particle.vy * dt;
      particle.vy += (particle.gravity || 0) * dt;
      particle.life -= dt;
      c.globalAlpha = clamp(particle.life * 2, 0, 1);
      c.fillStyle = particle.color;
      c.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
    }
    c.globalAlpha = 1;
  }

  function confetti() {
    if (reducedMotion.matches) return;
    const width = stage.graph.width || 600;
    const palette = [COLORS.target, COLORS.you, '#FF7AB6', '#8E9BFF', '#5BE38A'];
    for (let i = 0; i < 140; i++) {
      game.particles.push({
        x: width * Math.random(), y: -10 - 120 * Math.random(),
        vx: 120 * (Math.random() - 0.5), vy: 60 + 160 * Math.random(), gravity: 260,
        life: 2.6 + Math.random(), color: palette[i % palette.length], size: 5 + 4 * Math.random()
      });
    }
  }

  function drawRunway(now) {
    const view = stage.runway;
    if (!fit(view)) return;
    const c = view.context, level = game.level;
    const top = 16, bottom = view.height - 46, x = view.width / 2;
    const toY = (distance) => bottom - clamp(distance / RUNWAY_MAX, 0, 1.03) * (bottom - top);

    c.strokeStyle = COLORS.line; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, top); c.lineTo(x, bottom); c.stroke();
    c.font = '10px "IBM Plex Mono", ui-monospace, monospace';
    c.textAlign = 'left'; c.textBaseline = 'middle';
    for (let distance = 0.5; distance <= RUNWAY_MAX; distance += 0.5) {
      const y = toY(distance);
      c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x + 6, y); c.stroke();
      if (view.width > 70) { c.fillStyle = COLORS.dim; c.fillText(distance.toFixed(1), x + 12, y); }
    }

    // The device, sending rings up the runway.
    c.fillStyle = COLORS.ink;
    c.beginPath(); c.roundRect(x - 16, bottom + 14, 32, 20, 4); c.fill();
    c.strokeStyle = COLORS.target; c.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const phase = ((now / 1400) + i / 3) % 1;
      c.globalAlpha = 0.7 * (1 - phase);
      c.beginPath(); c.arc(x, bottom + 14, 8 + 26 * phase, Math.PI * 1.2, Math.PI * 1.8); c.stroke();
    }
    c.globalAlpha = 1;

    if (game.phase === 'position' || game.phase === 'countdown') {
      const y0 = toY(game.startDistance + START_ZONE), y1 = toY(game.startDistance - START_ZONE);
      c.fillStyle = 'rgba(255, 197, 61, .22)'; c.strokeStyle = COLORS.you; c.lineWidth = 1.5;
      c.beginPath(); c.roundRect(6, y0, view.width - 12, y1 - y0, 6); c.fill(); c.stroke();
    } else if (game.phase === 'run' && level.kind === 's') {
      c.strokeStyle = COLORS.target; c.lineWidth = 2.5;
      c.beginPath(); c.arc(x, toY(level.fn(game.time)), 11, 0, 2 * Math.PI); c.stroke();
    }

    if (game.current.valid && game.current.state === 'tracking') {
      c.fillStyle = COLORS.you; c.shadowColor = COLORS.you; c.shadowBlur = 14;
      c.beginPath(); c.arc(x, toY(game.current.s), 8, 0, 2 * Math.PI); c.fill();
      c.shadowBlur = 0;
    }
  }

  function updateHud() {
    const sample = game.current;
    if (game.phase === 'position') {
      const target = `${game.startDistance.toFixed(1)} m`;
      if (!app.engine.running) setPrompt('The sonar is off', true);
      else if (sample.state !== 'tracking') setPrompt('Learning the room: step aside', false);
      else if (!sample.valid) setPrompt('No echo: hold a flat board facing the device', true);
      else if (sample.s > game.startDistance + START_ZONE) setPrompt(`Move closer: start at ${target}`, false);
      else if (sample.s < game.startDistance - START_ZONE) setPrompt(`Move back: start at ${target}`, false);
      else setPrompt('Hold still…', false);
    } else if (game.phase === 'run') {
      setPrompt(sample.valid ? '' : 'No echo', true);
      $('hudScore').textContent = String(Math.round(100 * game.total / Math.max(1, game.trace.length)));
      $('hudProgress').style.width = `${(100 * game.time / game.level.duration).toFixed(1)}%`;
      const hot = game.streak >= 1.5;
      $('hudStreak').hidden = !hot;
      if (hot) $('hudStreakValue').textContent = `${game.streak.toFixed(1)} s on track`;
    } else {
      setPrompt('');
    }
  }

  let looping = false;
  function startLoop() {
    if (looping) return;
    looping = true;
    const tick = (now) => {
      if (game.screen !== 'play' || app.state.mode !== 'game') { looping = false; return; }
      updateHud();
      drawGraph(now);
      drawRunway(now);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ---------- Wiring ----------
  async function startSonar() {
    const button = $('gameStartBtn');
    button.disabled = true;
    $('gameIntroStatus').textContent = '';
    game.waitingForRoom = true;
    if (!(await app.start())) {
      game.waitingForRoom = false;
      button.disabled = false;
      $('gameIntroStatus').textContent = app.state.error || '';
    }
  }

  function enter() {
    const ready = app.engine.running && game.current.state === 'tracking';
    if (!app.engine.running) { game.waitingForRoom = false; $('gameStartBtn').disabled = false; show('intro'); }
    else if (game.screen === 'intro') { if (ready) show('levels'); else game.waitingForRoom = true; }
    else if (game.screen === 'play') startLoop();
  }

  app.subscribe((event) => {
    if (event.type === 'sample') onSample(event.sample);
    else if (event.type === 'mode' && event.mode === 'game') enter();
    else if (event.type === 'transport' && !app.engine.running && !app.state.starting && app.state.mode === 'game') enter();
  });

  $('gameStartBtn').addEventListener('click', startSonar);
  $('gameBackBtn').addEventListener('click', () => show('levels'));
  $('resultLevelsBtn').addEventListener('click', () => show('levels'));
  $('resultRetryBtn').addEventListener('click', resetRun);
  $('resultNextBtn').addEventListener('click', () => { const next = nextLevel(game.level); if (next) beginLevel(next); });
  $('unlockAllBtn').addEventListener('click', () => { game.progress.all = true; saveProgress(); renderLevels(); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && app.state.mode === 'game' && game.screen === 'play') show('levels');
  });

  window.EchoGame = { game, WORLDS, accuracy };
})();
