// The ending film: about 30 s of pixel-art shots in perspective, with subtitles, shown the first
// time a ranked run reaches 120 s and again from the Deep Space trophy. It draws on the game's
// canvas in field pixels (360 x 240); main.js runs it, owns the Skip button, plays the score
// (audio.js) and puts the run back where it was afterwards.
//
// Perspective is a plain pinhole camera: a point (x, y, z) in front of the camera lands at
// CX + x * F / z, CY + y * F / z, and sprites are drawn F / z times their size, snapped to
// whole pixels so the picture stays pixel art.
import { W, H, PAL, drawText, makeRng } from './art.js?v=20261129-fair';
import { createPilot } from './pilot.js?v=20261129-fair';
import { createShip3D } from './ship3d.js?v=20261129-fair';

export const FILM_LENGTH = 34; // s

const TOP = 20; // letterbox: the picture fills TOP to BOTTOM, the subtitles sit below it
const BOTTOM = 204;
const CX = W / 2;
const CY = Math.round((TOP + BOTTOM) / 2);
const F = 170; // focal length, field px
const FADE = 0.45; // s of fade from and to black at each cut
const LAST_FADE = 1.4; // s of the slower fade to black that ends the film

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
  [13.0, 17.4, 'AHEAD, NOTHING BUT OPEN SPACE.'],
  [18.3, 22.4, 'COURSE SET: THE EDGE OF THE CHARTS.'],
  [24.2, 28.2, 'DEEP SPACE. UNEXPLORED.'],
  [29.2, FILM_LENGTH - 0.6, "...BUT THE STORM ISN'T FINISHED WITH YOU YET."],
];

// Sound effects that follow the picture: [s into the film, effect].
const CUES = [[6.25, 'flyby'], [17.9, 'jump'], [28.65, 'rumble'], [31.4, 'rumble']];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Which way a ship posed with this yaw and pitch is flying, in the stars' coordinates (y down).
// Stars and rocks stream back along it, so their vanishing point is where the nose points.
const headingOf = (yaw, pitch) => [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
// The chase camera rides above the line the ship flies along, so the ship sits below the
// vanishing point with its nose toward it and its top in view.
const CHASE_PITCH = 0.06;
const CHASE_AT = [0, -0.95, 3.6];
// The deep-space shot: the ship flies straight along this line, nose first.
const DEEP_FROM = [-2.4, -1.0, 4.2];
const DEEP_PATH = [15, 1.9, 26];
const DEEP_YAW = Math.atan2(DEEP_PATH[0], DEEP_PATH[2]);
const DEEP_PITCH = Math.atan2(DEEP_PATH[1], Math.hypot(DEEP_PATH[0], DEEP_PATH[2]));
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
// `fine` rounds to the finest step the canvas can show (main.js): slow background motion uses
// it so it glides instead of jumping a whole field pixel at a time.
export function createFilm({ rockSet, audio, fine = Math.round }) {
  const rng = makeRng(120);
  const model = createShip3D(); // the ship in 3D (ship3d.js)
  const glow = buildGlow(46, ['#16123a', '#2a2160', '#4b3a8f', '#8f6bff', '#c9b6ff']);
  const giant = buildGiant(64);
  const galaxy = buildGalaxy();
  const pilotCanvas = makeCanvas(64, 64);
  const pilot = createPilot(pilotCanvas);

  let t = 0;
  let calm = false; // reduced motion: no rushing rocks, streaks or flash
  let god = false; // god mode: the pilot is in gold
  let cue = 0;
  let stars = [];
  let rocks = [];
  let drifters = [];
  let spawnBudget = 0;
  let lastPass = -1;
  let smiled = 0;
  let ctx = null;
  let flow = [0, 0, 1]; // the camera's direction of travel, which the stars stream back along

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
    god = Boolean(options.god);
    t = 0;
    cue = 0;
    stars = Array.from({ length: 220 }, () => newStar());
    rocks = Array.from({ length: 70 }, () => newRock(60 + rng() * 940));
    // The last few rocks of the flyby: left behind as the ship pulls away, they drift back
    // past the camera and out of the picture.
    drifters = Array.from({ length: 8 }, (_, k) => {
      const a = (k / 8) * Math.PI * 2 + 0.5;
      return { ...newRock(60 + ((k * 37) % 8) * 14), x: Math.cos(a) * 70, y: Math.sin(a) * 45 };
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
      s.x -= flow[0] * speed * dt;
      s.y -= flow[1] * speed * dt;
      s.z -= flow[2] * speed * dt;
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
    // The chase shots travel with the ship; the others drift slowly straight ahead.
    flow = shot.name === 'breakout' || shot.name === 'jump' ? headingOf(0, CHASE_PITCH) : [0, 0, 1];
    if (shot.name === 'breakout') {
      const speed = calm ? 110 : 420;
      flyStars(dt, speed * 0.5);
      // Fewer and fewer rocks: the storm thins out behind the ship.
      spawnBudget += dt * Math.max(0, 16 - lt * 3.6) * (calm ? 0.4 : 1);
      while (spawnBudget >= 1) { spawnBudget -= 1; rocks.push(newRock(1000)); }
      for (const r of rocks) {
        r.x -= flow[0] * speed * dt;
        r.y -= flow[1] * speed * dt;
        r.z -= flow[2] * speed * dt;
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
        r.z -= (calm ? 6 : 16) * dt;
        r.frame += r.spin * 0.3 * dt;
      }
      drifters = drifters.filter((r) => r.z > 8);
    } else if (shot.name === 'pilot') {
      // Tense at first, then the relief arrives as a smile.
      if (lt > 1.6 && smiled === 0) { pilot.react('capsule'); smiled = 1; }
      if (lt > 3.6 && smiled === 1) { pilot.react('capsule'); smiled = 2; }
      pilot.frame(dt, { danger: lt < 1.4 ? 0.55 : 0, threat: 0, god });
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
  // A dot (or small block) placed at the canvas's finest step, for smooth background motion.
  function dot(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(fine(x), fine(y), w, h);
  }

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
        const [px, py] = project(s.x + flow[0] * stretch, s.y + flow[1] * stretch, s.z + flow[2] * stretch, cx, cy);
        const n = Math.min(70, Math.ceil(Math.hypot(x - px, y - py)));
        ctx.fillStyle = color;
        for (let k = 0; k <= n; k += 1) {
          const f = n ? k / n : 0;
          ctx.fillRect(fine(px + (x - px) * f), fine(py + (y - py) * f), 1, 1);
        }
      } else {
        const on = Math.sin(t * 3 + s.tw) > -0.6;
        dot(x, y, 1, 1, on ? color : '#2b2f52');
        if (s.z < 110) dot(x + 1, y, 1, 1, color);
      }
    }
  }

  function drawSprite(img, cx, cy, scale, { flip = false, glide = false } = {}) {
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const snap = glide ? fine : Math.round;
    const x = snap(cx - w / 2);
    const y = snap(cy - h / 2);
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

  // The ship in 3D, posed in camera space (y up), its exhaust streaming back from the nozzles;
  // `boost` stretches the plumes.
  function drawShip3D(pose, { cx = CX, cy = CY, boost = 0 } = {}) {
    // The exhaust flickers a little and stretches out under boost.
    const flick = Math.floor(t * 18) % 3;
    model.draw(ctx, { f: F, cx, cy, clip: [TOP, BOTTOM], burn: (1 + boost * 0.7) * (0.85 + flick * 0.1), ...pose });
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
      drawSprite(img, x, y, scale, { glide: true });
    }
    ctx.globalAlpha = 1;
    // Chase camera, just above and behind: the ship weaves and banks through the last rocks.
    const shake = calm ? 0 : Math.max(0, 1 - lt / 3);
    const weave = Math.sin(t * 1.3);
    // Weaving: the nose turns the way the ship is sliding, and it banks into each turn.
    drawShip3D({
      at: [CHASE_AT[0] + weave * 0.3, CHASE_AT[1] + Math.sin(t * 2.1) * 0.03, CHASE_AT[2]],
      roll: -Math.cos(t * 1.3) * 0.3, yaw: Math.cos(t * 1.3) * 0.08, pitch: CHASE_PITCH,
    }, { cx: CX + (shake ? Math.round((rng() - 0.5) * 2 * shake) : 0) });
  }

  function drawFlyby(lt) {
    drawSprite(glow, CX, CY - 22, 1);
    drawStars();
    for (const r of [...drifters].sort((a, b) => b.z - a.z)) {
      const [x, y] = project(r.x, r.y, r.z, CX, CY - 22);
      const frames = r.sprite.frames;
      drawSprite(frames[((Math.floor(r.frame) % frames.length) + frames.length) % frames.length], x, y, (F / r.z) * 0.8, { glide: true });
    }
    // The ship roars over the camera, underside and engine toward us, rolling as it goes, and
    // flies on towards the glow.
    const fly = Math.max(0, lt - 0.2);
    // It flies straight ahead, level, so its nose points at the glow it shrinks toward; only
    // the roll changes.
    drawShip3D({
      at: [0.1, 0.62, 1.7 + 3.1 * fly ** 1.5],
      roll: 0.45 - Math.min(fly, 3) * 0.2, pitch: 0, yaw: 0,
    }, { cy: CY - 22 });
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
    // The ship pulls ahead along its own line of flight as the drive kicks in.
    const ahead = p * 1.2;
    drawShip3D({
      at: [CHASE_AT[0], CHASE_AT[1] + Math.sin(CHASE_PITCH) * ahead, CHASE_AT[2] + Math.cos(CHASE_PITCH) * ahead],
      roll: Math.sin(t * 0.7) * 0.12, pitch: CHASE_PITCH,
    }, { cx: CX + (shake ? Math.round((rng() - 0.5) * 2 * shake) : 0), boost: calm ? 0 : p * 3 });
    // The jump: a flash of white that the next shot fades out of.
    if (!calm && lt > 3.9) {
      ctx.fillStyle = `rgba(242, 240, 230, ${clamp((lt - 3.9) / 0.6, 0, 1)})`;
      ctx.fillRect(0, TOP, W, BOTTOM - TOP);
    }
  }

  function drawDeep(lt) {
    drawStars();
    ctx.drawImage(galaxy, fine(24 + lt * 0.6), TOP + 22);
    drawSprite(giant, 262 - lt * 1.2, CY - 6, 1, { glide: true });
    // The ship, in three-quarter view, banks away toward the giant.
    const p = ease(clamp(lt / 5.2, 0, 1)) * 0.6 + clamp(lt / 5.2, 0, 1) * 0.4;
    drawShip3D({
      at: DEEP_FROM.map((v, k) => v + DEEP_PATH[k] * p),
      yaw: DEEP_YAW, pitch: DEEP_PITCH, roll: -0.25,
    });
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
      const reach = 230 - lt * (calm ? 12 : 26) - (k % 3) * 18;
      const img = set[5 + (k % 5)][k % 2].frames[Math.floor(lt * 6 + k * 3) % 24];
      ctx.globalAlpha = 0.55;
      drawSprite(img, CX + Math.cos(a) * reach, CY + Math.sin(a) * reach * 0.7, 1, { glide: true });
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
    const fadeOut = shot.name === 'jump' && !calm ? 1 : clamp((length - lt) / (shot.name === 'storm' ? LAST_FADE : FADE), 0, 1);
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
