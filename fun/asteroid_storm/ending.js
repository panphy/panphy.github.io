// The ending film: about 30 s of pixel-art shots in perspective, with subtitles, shown the first
// time a ranked run reaches 120 s and again from the Deep Space trophy. It draws on the game's
// canvas in field pixels (360 x 240); main.js runs it, owns the Skip button, plays the score
// (audio.js) and puts the run back where it was afterwards.
//
// Perspective is a plain pinhole camera: a point (x, y, z) in front of the camera lands at
// CX + x * F / z, CY + y * F / z, and sprites are drawn F / z times their size, snapped to
// whole pixels so the picture stays pixel art.
import { W, H, PAL, drawText, makeRng } from './art.js?v=20261129-film';
import { createPilot } from './pilot.js?v=20261129-film';

export const FILM_LENGTH = 31; // s

const TOP = 20; // letterbox: the picture fills TOP to BOTTOM, the subtitles sit below it
const BOTTOM = 204;
const CX = W / 2;
const CY = Math.round((TOP + BOTTOM) / 2);
const F = 170; // focal length, field px
const FADE = 0.45; // s of fade from and to black at each cut

const SHOTS = [
  { name: 'breakout', from: 0, to: 6.2 }, // the last rocks rush past as the ship breaks out
  { name: 'flyby', from: 6.2, to: 12.4 }, // the ship sweeps over the camera and away
  { name: 'pilot', from: 12.4, to: 17.8 }, // the pilot, relieved, then smiling
  { name: 'jump', from: 17.8, to: 23.33 }, // the stars stretch into the jump
  { name: 'deep', from: 23.33, to: 28.6 }, // out into deep space: a ringed giant and a far galaxy
  { name: 'storm', from: 28.6, to: FILM_LENGTH }, // ...and the storm closing in again
];

const SUBTITLES = [
  [0.8, 5.7, '120 SECONDS. THE STORM FINALLY THINS.'],
  [6.8, 11.9, 'THE LAST ROCKS FALL AWAY BEHIND THE PILOT.'],
  [13.0, 17.4, 'AHEAD, NOTHING BUT OPEN SKY.'],
  [18.3, 22.4, 'COURSE SET: THE EDGE OF THE CHARTS.'],
  [24.2, 28.2, 'DEEP SPACE. UNEXPLORED.'],
  [28.9, FILM_LENGTH - 0.2, "...BUT THE STORM ISN'T FINISHED WITH YOU YET."],
];

// Sound effects that follow the picture: [s into the film, effect].
const CUES = [[6.25, 'flyby'], [17.9, 'jump'], [28.65, 'rumble']];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ease = (p) => p * p * (3 - 2 * p);
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x, y) => BAYER4[(y & 3) * 4 + (x & 3)];

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/* -----------------------------------------------------------
 * Art made once for the film.
 * ----------------------------------------------------------- */
// The ship seen from behind: canopy on top, wings out to the gold tips, the engine glowing in
// the middle. Each row is the left half up to and including the centre column.
const REAR_HALF = [
  '.............kkk',
  '............kCCC',
  '...........kcCcc',
  '...........kcccc',
  '..........kwpppp',
  '.........kwppppp',
  'kk......kwpppppp',
  'kgk....khhpppppp',
  'kggkkkkhhhppppss',
  'kgghhhhhhHppssss',
  '.kkHHHHHHHkssddk',
  '.........kkdkaak',
  '..........kkaggg',
  '...........kkaww',
  '............kkkk',
];
const REAR_COLORS = {
  k: PAL.ink, w: PAL.white, p: PAL.pale, s: PAL.steel, d: PAL.slate, h: PAL.hull, H: PAL.hullDark,
  g: PAL.gold, a: PAL.amber, c: PAL.glass, C: PAL.glassHi,
};
const REAR_W = REAR_HALF[0].length * 2 - 1;
const REAR_H = REAR_HALF.length;

function buildRearShip() {
  const canvas = makeCanvas(REAR_W, REAR_H);
  const g = canvas.getContext('2d');
  REAR_HALF.forEach((half, y) => {
    const row = half + half.slice(0, -1).split('').reverse().join('');
    [...row].forEach((ch, x) => {
      if (!REAR_COLORS[ch]) return;
      g.fillStyle = REAR_COLORS[ch];
      g.fillRect(x, y, 1, 1);
    });
  });
  return canvas;
}

// A dithered disc of light, brightest in the middle, for the glow ahead of the ship.
function buildGlow(radius, colors) {
  const size = radius * 2;
  const canvas = makeCanvas(size, size);
  const g = canvas.getContext('2d');
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const d = Math.hypot(x + 0.5 - radius, y + 0.5 - radius) / radius;
      if (d >= 1) continue;
      const v = (1 - d) ** 1.6 * colors.length;
      const step = Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0);
      if (step <= 0) continue;
      g.fillStyle = colors[Math.min(colors.length - 1, step - 1)];
      g.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}

// The ringed giant of the last shot, lit from the upper left, banded and dithered.
function buildGiant(radius) {
  const ramp = ['#0d1030', '#1b2457', '#2b4a86', '#3f7fb0', '#7fc6d6', '#d4f4ee'];
  const ringRamp = ['#3a2f5e', '#6a568f', '#a98fc4', '#e6d3f0'];
  const pad = Math.ceil(radius * 0.95);
  const size = radius * 2 + pad * 2;
  const canvas = makeCanvas(size, size);
  const g = canvas.getContext('2d');
  const c = size / 2;
  const tilt = -0.32;
  const light = [-0.6, -0.55, 0.58];
  const ln = Math.hypot(...light);
  const ringAt = (x, y) => {
    const dx = x + 0.5 - c;
    const dy = y + 0.5 - c;
    const rx = dx * Math.cos(tilt) + dy * Math.sin(tilt);
    const ry = (-dx * Math.sin(tilt) + dy * Math.cos(tilt)) * 4;
    const d = Math.hypot(rx, ry) / radius;
    return { hit: d > 1.3 && d < 1.85 && Math.abs(d - 1.55) > 0.04, front: ry > 0, d };
  };
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (x + 0.5 - c) / radius;
      const dy = (y + 0.5 - c) / radius;
      const q = dx * dx + dy * dy;
      const ring = ringAt(x, y);
      if (q < 1 && !(ring.hit && ring.front)) {
        const nz = Math.sqrt(1 - q);
        const lit = (dx * light[0] + dy * light[1] + nz * light[2]) / ln;
        const band = Math.sin((dy + dx * 0.32) * 13) * 0.08 + Math.sin((dy + dx * 0.32) * 31) * 0.04;
        const v = clamp(lit * 0.95 + 0.1 + band, 0, 0.999) * ramp.length;
        const step = Math.min(ramp.length - 1, Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0));
        g.fillStyle = ramp[step];
        g.fillRect(x, y, 1, 1);
      } else if (ring.hit) {
        // The ring is lit on the left and falls into the planet's shadow behind it.
        const shade = clamp(1 - (x / size) * 0.9 - (ring.front ? 0 : 0.25) - Math.abs(ring.d - 1.55) * 1.2, 0, 0.999);
        const v = shade * ringRamp.length;
        const step = Math.min(ringRamp.length - 1, Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0));
        g.fillStyle = ringRamp[step];
        g.fillRect(x, y, 1, 1);
      }
    }
  }
  return canvas;
}

// A small spiral galaxy, tilted, for the far left of the last shot.
function buildGalaxy() {
  const w = 56;
  const h = 26;
  const canvas = makeCanvas(w, h);
  const g = canvas.getContext('2d');
  const rng = makeRng(91);
  const colors = ['#3b3f6b', '#6f6aa8', '#a78fd6', '#ffe9a8', PAL.white];
  for (let k = 0; k < 520; k += 1) {
    const arm = k % 2;
    const r = rng() ** 0.7;
    const a = r * 5.2 + arm * Math.PI + (rng() - 0.5) * 0.7;
    const x = Math.round(w / 2 + Math.cos(a) * r * (w / 2 - 2));
    const y = Math.round(h / 2 + Math.sin(a) * r * (h / 2 - 2) * 0.9);
    const bright = clamp(Math.floor((1 - r) * colors.length + rng() * 1.2), 0, colors.length - 1);
    g.fillStyle = colors[bright];
    g.fillRect(x, y, 1, 1);
  }
  return canvas;
}

/* -----------------------------------------------------------
 * The film.
 * ----------------------------------------------------------- */
export function createFilm({ ship, rockSet, audio }) {
  const rng = makeRng(120);
  const rear = buildRearShip();
  const glow = buildGlow(46, ['#16123a', '#2a2160', '#4b3a8f', '#8f6bff', '#c9b6ff']);
  const burn = buildGlow(7, ['#6e2a1f', '#d9542b', PAL.amber, PAL.gold, '#fff1c2']);
  const giant = buildGiant(64);
  const galaxy = buildGalaxy();
  const pilotCanvas = makeCanvas(64, 64);
  const pilot = createPilot(pilotCanvas);

  let t = 0;
  let calm = false; // reduced motion: no rushing rocks, streaks or flash
  let cue = 0;
  let stars = [];
  let rocks = [];
  let drifters = [];
  let spawnBudget = 0;
  let lastPass = -1;
  let smiled = 0;
  let ctx = null;

  const pick = (list) => list[Math.floor(rng() * list.length)];

  function newStar(z = 60 + rng() * 940) {
    return { x: (rng() * 2 - 1) * 420, y: (rng() * 2 - 1) * 300, z, pz: z, tw: rng() * 6 };
  }

  // A rock somewhere ahead, kept off the line the ship flies along.
  function newRock(z) {
    let x;
    let y;
    do {
      x = (rng() * 2 - 1) * 150;
      y = (rng() * 2 - 1) * 100;
    } while (Math.abs(x) < 26 && Math.abs(y - 14) < 22);
    const palette = pick([0, 0, 1, 2]);
    const size = 3 + Math.floor(rng() * 7);
    return { x, y, z, sprite: pick(rockSet(palette)[size]), frame: rng() * 24, spin: (rng() - 0.5) * 16, passed: false };
  }

  function start(options = {}) {
    calm = Boolean(options.calm);
    t = 0;
    cue = 0;
    stars = Array.from({ length: 220 }, () => newStar());
    rocks = Array.from({ length: 70 }, () => newRock(60 + rng() * 940));
    // The last few rocks of the flyby, close by and drifting away behind the ship.
    drifters = Array.from({ length: 6 }, (_, k) => {
      const a = (k / 6) * Math.PI * 2 + 0.5;
      return { ...newRock(30 + k * 12), x: Math.cos(a) * 60, y: Math.sin(a) * 40 };
    });
    spawnBudget = 0;
    lastPass = -1;
    smiled = 0;
    pilot.reset();
  }

  const shotAt = (time) => SHOTS.find((s) => time < s.to) || SHOTS[SHOTS.length - 1];

  // Moves the stars toward the camera at `speed` (units per second).
  function flyStars(dt, speed) {
    for (const s of stars) {
      s.pz = s.z;
      s.z -= speed * dt;
      if (s.z < 6) {
        Object.assign(s, newStar(900 + rng() * 100));
        s.pz = s.z;
      }
    }
  }

  function update(dt) {
    t += dt;
    while (cue < CUES.length && t >= CUES[cue][0]) {
      audio.sfx(CUES[cue][1]);
      cue += 1;
    }
    const shot = shotAt(t);
    const lt = t - shot.from;
    if (shot.name === 'breakout') {
      const speed = calm ? 110 : 420;
      flyStars(dt, speed * 0.5);
      // Fewer and fewer rocks: the storm thins out behind the ship.
      spawnBudget += dt * Math.max(0, 16 - lt * 3.6) * (calm ? 0.4 : 1);
      while (spawnBudget >= 1) { spawnBudget -= 1; rocks.push(newRock(1000)); }
      for (const r of rocks) {
        r.z -= speed * dt;
        r.frame += r.spin * dt;
        if (!r.passed && r.z < 70) {
          r.passed = true;
          const near = Math.abs(r.x) < 90 && Math.abs(r.y) < 70;
          if (near && t - lastPass > 0.35 && !calm) { audio.sfx('pass'); lastPass = t; }
        }
      }
      rocks = rocks.filter((r) => r.z > 8);
    } else if (shot.name === 'flyby') {
      flyStars(dt, 14);
      for (const r of drifters) {
        r.z += (calm ? 12 : 30) * dt;
        r.frame += r.spin * 0.3 * dt;
      }
    } else if (shot.name === 'pilot') {
      // Tense at first, then the relief arrives as a smile.
      if (lt > 1.6 && smiled === 0) { pilot.react('capsule'); smiled = 1; }
      if (lt > 3.6 && smiled === 1) { pilot.react('capsule'); smiled = 2; }
      pilot.frame(dt, { danger: lt < 1.4 ? 0.55 : 0, threat: 0 });
    } else if (shot.name === 'jump') {
      const p = clamp(lt / 4.2, 0, 1);
      flyStars(dt, calm ? 40 + 120 * p : 30 + 2400 * p ** 3);
    } else if (shot.name === 'deep') {
      flyStars(dt, 6);
    } else {
      flyStars(dt, 4);
    }
    return t >= FILM_LENGTH;
  }

  /* ---- drawing ---- */
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }

  function project(x, y, z, cx = CX, cy = CY) {
    return [cx + (x * F) / z, cy + (y * F) / z];
  }

  // Stars as dots, or as streaks from where they were `stretch` frames ago in the jump.
  function drawStars({ stretch = 0, cx = CX, cy = CY } = {}) {
    for (const s of stars) {
      const [x, y] = project(s.x, s.y, s.z, cx, cy);
      if (x < -2 || x > W + 2 || y < TOP - 2 || y > BOTTOM + 2) continue;
      const color = s.z > 650 ? '#3b3f6b' : s.z > 350 ? '#7f86b8' : s.z > 160 ? PAL.pale : PAL.white;
      if (stretch > 0) {
        const [px, py] = project(s.x, s.y, s.z + stretch, cx, cy);
        const n = Math.min(70, Math.ceil(Math.hypot(x - px, y - py)));
        ctx.fillStyle = color;
        for (let k = 0; k <= n; k += 1) {
          const f = n ? k / n : 0;
          ctx.fillRect(Math.round(px + (x - px) * f), Math.round(py + (y - py) * f), 1, 1);
        }
      } else {
        const on = Math.sin(t * 3 + s.tw) > -0.6;
        rect(x, y, 1, 1, on ? color : '#2b2f52');
        if (s.z < 110) rect(x + 1, y, 1, 1, color);
      }
    }
  }

  function drawSprite(img, cx, cy, scale, { flip = false } = {}) {
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const x = Math.round(cx - w / 2);
    const y = Math.round(cy - h / 2);
    if (flip) {
      ctx.save();
      ctx.translate(x, y + h);
      ctx.scale(1, -1);
      ctx.drawImage(img, 0, 0, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(img, x, y, w, h);
    }
    return { x, y, w, h };
  }

  // The rear view of the ship with its engine burning, centred at (cx, cy).
  function drawRear(cx, cy, scale, boost = 0) {
    const box = drawSprite(rear, cx, cy, scale);
    const flick = Math.floor(t * 18) % 3;
    const nx = Math.round(cx) - scale;
    const ny = box.y + 12 * scale;
    // The burn: a round, dithered glow that flickers and swells with the boost.
    drawSprite(burn, Math.round(cx), ny + scale, (scale * (1 + boost * 0.5)) / 2 + flick * 0.25);
    rect(nx, ny, scale * 3, scale * 2, flick ? PAL.gold : PAL.white);
  }

  function drawBreakout(lt) {
    drawStars();
    const sorted = [...rocks].sort((a, b) => b.z - a.z);
    for (const r of sorted) {
      const [x, y] = project(r.x, r.y, r.z);
      const scale = (F / r.z) * 0.8;
      const frames = r.sprite.frames;
      const img = frames[((Math.floor(r.frame) % frames.length) + frames.length) % frames.length];
      const size = img.width * scale;
      if (x + size < 0 || x - size > W || y + size < TOP || y - size > BOTTOM) continue;
      ctx.globalAlpha = clamp((1000 - r.z) / 300, 0, 1);
      drawSprite(img, x, y, scale);
    }
    ctx.globalAlpha = 1;
    const shake = calm ? 0 : Math.max(0, 1 - lt / 3);
    const sx = CX + Math.sin(t * 1.3) * 10 + (shake ? Math.round((rng() - 0.5) * 2 * shake) : 0);
    const sy = CY + 40 + Math.sin(t * 2.1) * 3;
    drawRear(sx, sy, 3);
  }

  function drawFlyby(lt) {
    drawSprite(glow, CX, CY - 22, 1);
    drawStars();
    for (const r of [...drifters].sort((a, b) => b.z - a.z)) {
      const [x, y] = project(r.x, r.y, r.z, CX, CY - 22);
      const frames = r.sprite.frames;
      drawSprite(frames[((Math.floor(r.frame) % frames.length) + frames.length) % frames.length], x, y, (F / r.z) * 0.8);
    }
    // The ship passes over the camera, after the cut, and flies on towards the glow, nose first.
    const fly = Math.max(0, lt - 0.35);
    const z = 6 + 38 * fly ** 1.5;
    const scale = 52 / z;
    const y = CY - 22 - 900 / z;
    const box = drawSprite(ship.canvas, CX, y, scale, { flip: true });
    // The engines face the camera now: a flickering flame at the top of the flipped ship.
    const flame = Math.max(1, Math.round((2 + (Math.floor(t * 20) % 3)) * scale));
    const fx = Math.round(CX - scale / 2);
    rect(fx - scale, box.y - flame, scale * 3, flame, PAL.amber);
    rect(fx, box.y - flame - scale, scale, flame + scale, PAL.gold);
    rect(fx, box.y - Math.max(1, scale), scale, Math.max(1, scale), PAL.white);
  }

  function drawPilot(lt) {
    // Inside the cockpit: the pilot's portrait twice size, framed by the canopy struts and a
    // panel of blinking lights.
    rect(0, TOP, W, BOTTOM - TOP, '#05040f');
    drawStars({ cx: CX, cy: CY - 10 });
    const px = CX - 64;
    const py = CY - 70;
    pilot.draw();
    rect(px - 4, py - 4, 136, 136, PAL.navy);
    rect(px - 2, py - 2, 132, 132, PAL.ink);
    ctx.drawImage(pilotCanvas, px, py, 128, 128);
    // Canopy struts sloping in from the corners.
    ctx.fillStyle = '#1b1838';
    for (let y = TOP; y < BOTTOM; y += 1) {
      const k = (y - TOP) / (BOTTOM - TOP);
      const w = Math.round(46 - k * 26);
      ctx.fillRect(0, y, w, 1);
      ctx.fillRect(W - w, y, w, 1);
    }
    // Panel lights: a row each side, one running light sweeping across.
    const lights = [PAL.mint, PAL.glass, PAL.gold, PAL.rose];
    for (let k = 0; k < 6; k += 1) {
      const on = Math.floor(lt * 4 + k) % 6 === 0 || Math.sin(lt * 3 + k * 1.7) > 0.4;
      rect(10 + (k % 3) * 8, BOTTOM - 26 + Math.floor(k / 3) * 7, 4, 3, on ? lights[k % 4] : PAL.navy);
      rect(W - 34 + (k % 3) * 8, BOTTOM - 26 + Math.floor(k / 3) * 7, 4, 3, on ? lights[(k + 2) % 4] : PAL.navy);
    }
    drawText(ctx, lt < 1.6 ? 'STORM: CLOSE' : 'STORM: CLEAR', 12, TOP + 8, { color: lt < 1.6 ? PAL.rose : PAL.mint });
  }

  function drawJump(lt) {
    const p = clamp(lt / 4.2, 0, 1);
    const stretch = calm ? 0 : 6 + 600 * p ** 3;
    drawStars({ stretch });
    const shake = calm ? 0 : p * 1.5;
    const sx = CX + (shake ? Math.round((rng() - 0.5) * 2 * shake) : 0);
    drawRear(sx, CY + 44 - p * 10, 2, calm ? 0 : p * 3);
    // The jump: a flash of white that the next shot fades out of.
    if (!calm && lt > 3.9) {
      ctx.fillStyle = `rgba(242, 240, 230, ${clamp((lt - 3.9) / 0.6, 0, 1)})`;
      ctx.fillRect(0, TOP, W, BOTTOM - TOP);
    }
  }

  function drawDeep(lt) {
    drawStars();
    ctx.drawImage(galaxy, 24 + Math.round(lt * 0.6), TOP + 22);
    drawSprite(giant, 262 - Math.round(lt * 1.2), CY - 6, 1);
    // The ship, small now, heading out toward the giant.
    const p = clamp(lt / 5.2, 0, 1);
    const scale = 1.6 - p * 1.25;
    const x = CX - 70 + p * 120;
    const y = BOTTOM - 16 - p * 96;
    const box = drawSprite(ship.canvas, x, y, scale);
    if (Math.floor(t * 20) % 2 === 0) rect(x - 0.5, box.y + box.h, 1, Math.max(1, 3 * scale), PAL.gold);
    // White from the jump clears over the first second.
    if (!calm && lt < 1) {
      ctx.fillStyle = `rgba(242, 240, 230, ${1 - lt})`;
      ctx.fillRect(0, TOP, W, BOTTOM - TOP);
    }
  }

  function drawStorm(lt) {
    drawStars();
    // Dark rocks close in from every side, and a red glow pulses behind them.
    const pulse = Math.max(0, Math.sin(lt * 2.4));
    ctx.fillStyle = `rgba(120, 24, 32, ${0.18 * pulse})`;
    ctx.fillRect(0, TOP, W, BOTTOM - TOP);
    const set = rockSet(0);
    for (let k = 0; k < 9; k += 1) {
      const a = (k / 9) * Math.PI * 2 + 0.4;
      const reach = 230 - lt * (calm ? 20 : 45) - (k % 3) * 18;
      const img = set[5 + (k % 5)][k % 2].frames[Math.floor(lt * 6 + k * 3) % 24];
      ctx.globalAlpha = 0.55;
      drawSprite(img, CX + Math.cos(a) * reach, CY + Math.sin(a) * reach * 0.7, 1);
    }
    ctx.globalAlpha = 1;
  }

  function draw(target) {
    ctx = target;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    rect(0, 0, W, H, '#000');
    ctx.beginPath();
    ctx.rect(0, TOP, W, BOTTOM - TOP);
    ctx.clip();
    rect(0, TOP, W, BOTTOM - TOP, PAL.space);
    const shot = shotAt(t);
    const lt = t - shot.from;
    if (shot.name === 'breakout') drawBreakout(lt);
    else if (shot.name === 'flyby') drawFlyby(lt);
    else if (shot.name === 'pilot') drawPilot(lt);
    else if (shot.name === 'jump') drawJump(lt);
    else if (shot.name === 'deep') drawDeep(lt);
    else drawStorm(lt);
    // Fade from and to black at the cuts (the jump flashes to white instead).
    const length = shot.to - shot.from;
    const fadeIn = shot.name === 'deep' && !calm ? 1 : clamp(lt / FADE, 0, 1);
    const fadeOut = shot.name === 'jump' && !calm ? 1 : clamp((length - lt) / FADE, 0, 1);
    const dark = 1 - Math.min(fadeIn, fadeOut);
    if (dark > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${dark})`;
      ctx.fillRect(0, TOP, W, BOTTOM - TOP);
    }
    ctx.restore();

    for (const [from, to, text] of SUBTITLES) {
      if (t < from || t > to) continue;
      ctx.globalAlpha = clamp(Math.min((t - from) / 0.35, (to - t) / 0.35), 0, 1);
      drawText(ctx, text, W / 2, BOTTOM + 13, { align: 'center', color: PAL.pale });
      ctx.globalAlpha = 1;
    }
  }

  return {
    start,
    update,
    draw,
    get time() { return t; },
  };
}
