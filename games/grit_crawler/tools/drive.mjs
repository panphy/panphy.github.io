/*
 * The test driver: drives the game's own trails with the game's own physics, without graphics.
 *
 *   node drive.mjs                    every trail in pool.js: can each hard and easy side be driven?
 *   node drive.mjs --trail 16         one trail
 *   node drive.mjs --only ledge,dome  only these obstacles
 *   node drive.mjs --rate             how hard is each obstacle, on its best line and without knowing it?
 *   node drive.mjs --round            can the hard side be passed, and still win, off to one side?
 *   node drive.mjs --mix              does each trail have the right mix of high, mid and low? (instant)
 *   node drive.mjs --grit             the hard sides of the Grit Run trails, with the easy side boarded off
 *   --part 0/2                        every second trail (or obstacle), to share the work between two terminals
 *
 * Run it after any change to an obstacle, the truck or the pool. It needs Node 22 or later and nothing else.
 */
import fs from 'node:fs';
import { Trail, KINDS, LEN, deal } from '../src/trail.js';
import { Truck } from '../src/physics.js';
import POOL from '../src/pool.js';
import GRIT from '../src/grit.js';

const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf('--' + name); return i < 0 ? null : args[i + 1] ?? ''; };
const file = name => { const b = fs.readFileSync(new URL('../' + name, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const SHAPES = [file('shapes.bin'), file('shapes2.bin')];
const LANDS = ['wood', 'canyon', 'snow', 'lava'];
const MIDDLE = .68; // the middle of the hard lane; the easy lane is at -.66
const MARKS = [1.2, 2.1, 3.0]; // where the game looks at which side the truck is on
const FRAME = .02, STEPS = 24; // 24 physics steps in every 1/50 s

const only = opt('only')?.split(',');
const [part, of] = (opt('part') || '0/1').split('/').map(Number);
const clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v));

/** The best line over the hard side, as [across, along] points. */
const hardLine = p => p.K.path || p.K.line(p);
const easyLine = p => p.K.safe || [[-.66, .3], [-.66, 3.9]];
/** How far across the line is at a distance along the obstacle. */
function across(line, v) {
  if (v <= line[0][1]) return line[0][0];
  for (let i = 1; i < line.length; i++) if (v < line[i][1]) { const [a, b] = [line[i - 1], line[i]]; return a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]); }
  return line.at(-1)[0];
}

/**
 * One try at an obstacle. The driver follows the line, presses harder when the truck stops, and backs up when stuck.
 * Returns { ok, why, reverses, time, tilt, won }: won says whether the game would count it as the hard side.
 */
function attempt(world, p, line, { throttle = .6, offset = 0, reverses = 8, seconds = 40, locked = false } = {}) {
  world.tidy();
  const truck = new Truck(world, { grip: 1.25 }), start = p.z0 - .4, marks = MARKS.map(() => false);
  truck.locked = [locked, locked];
  const [x, z] = world.at(start, (across(line, 0) + offset) * p.m);
  truck.reset(x, world.height(x, z) + .14, z, world.dir(start));
  for (let i = 0; i < 400; i++) truck.step();
  let back = 0, still = 0, best = -9, time = 0, tries = 0, tilt = 0, fell = false;
  const done = (ok, why) => ({ ok, why, reverses: tries, time, tilt, won: ok && !fell && marks.every(Boolean) });
  while (time < seconds) {
    const c = truck.ch.p, R = truck.ch.R, at = world.loc(c[0], c[2]), v = at.s - p.z0, u = at.u * p.m;
    if (!isFinite(v)) return done(false, 'broken');
    MARKS.forEach((m, i) => { if (Math.abs(v - m) < .06) marks[i] = u > .1; });
    if (v < 1.1) fell = false; else if (!world.hard(p, v, u, c[1])) fell = true;
    tilt = Math.max(tilt, Math.acos(clamp(R[4])) * 180 / Math.PI);
    const shift = offset + [0, .06, -.06, .1, -.1, .03][tries % 6];
    const [tx, tz] = world.at(at.s + .28, (across(line, v + .28) + shift) * p.m);
    const turn = Math.atan2(tx - c[0], tz - c[2]) - Math.atan2(R[2], R[8]), error = Math.atan2(Math.sin(turn), Math.cos(turn));
    if (back > 0) { back -= FRAME; truck.in.throttle = -.6; truck.in.steer = clamp(-error * 2); }
    else { truck.in.throttle = Math.min(1, throttle + still * .25); truck.in.steer = clamp(error * 2.6); }
    for (let i = 0; i < STEPS; i++) truck.step();
    time += FRAME;
    if (v > best + .02) { best = v; still = 0; } else still += FRAME;
    if (still > 1.8 && back <= 0) { back = .7 + .2 * (tries % 3); still = 0; if (++tries > reverses) return done(false, 'stuck'); }
    if (R[4] < .15) return done(false, 'rolled');
    if (v > LEN - .2) return done(true);
  }
  return done(false, 'slow');
}

/** Tries different speeds and small shifts until one works: with the axles open first, then locked. */
function solve(world, p, line, hard) {
  let n = 0;
  for (const locked of [false, true]) for (const throttle of [.6, .8, .45, 1]) for (const offset of [0, .05, -.05, .1, -.1, .2, -.2]) {
    const r = attempt(world, p, line, { throttle, offset, locked });
    n++;
    if (hard ? r.won : r.ok) return { ...r, n, locked };
  }
  return { ok: false, n };
}

function trails(grit) {
  let sides = 0, failed = 0;
  const wanted = opt('trail');
  (grit ? GRIT.flat() : POOL).forEach(([seed, soft, swap, order], i) => {
    if (wanted !== null ? seed !== +wanted : i % of !== part) return;
    const world = new Trail(SHAPES, seed, { soft, swap, order, closed: !!order }), said = [];
    for (const p of world.L) {
      if (only && !only.includes(p.k9)) continue;
      for (const hard of grit ? [true] : [true, false]) {
        const r = solve(world, p, hard ? hardLine(p) : easyLine(p), hard);
        sides++;
        if (!r.ok) failed++;
        if (hard || !r.ok) said.push(`${p.k9}${hard ? '' : ' (easy side)'} ${r.ok ? (r.n === 1 ? 'first try' : 'try ' + r.n) + (r.locked ? ' (locked)' : '') : 'FAILED'}`);
      }
    }
    if (said.length) console.log(`trail ${seed}: ${said.join(', ')}`);
  });
  console.log(`${sides} sides driven, ${failed} failed`);
  if (failed) process.exitCode = 1;
}

/** One obstacle by itself on straight ground; k is how hard it is dealt, from 0 to 1. */
const alone = (kind, land, k, m, seed) => { const world = new Trail(SHAPES, seed, { order: [kind], zone: land, straight: 1, set: () => ({ b: land, k, m, out: 1 }) }); return [world, world.L[0]]; };
const kinds = () => Object.keys(KINDS).filter((k, i) => only ? only.includes(k) : i % of === part);

function rate() {
  console.log('Tries that win the hard side, out of 8, with the average number of reverses.\n"blind" drives straight up the lane, without knowing the line.\n');
  for (const kind of kinds()) for (const blind of [false, true]) {
    const cells = [];
    for (const land of [0, 2]) for (const k of [.15, .85]) {
      let won = 0, reverses = 0;
      for (const [m, seed] of [[1, 5], [-1, 9]]) {
        const [world, p] = alone(kind, land, k, m, seed), line = blind ? [[MIDDLE, 0], [MIDDLE, 4]] : hardLine(p);
        for (const throttle of [.5, .8]) for (const offset of blind ? [-.13, .13] : [-.05, .05]) {
          const r = attempt(world, p, line, { throttle, offset, reverses: 7, seconds: 35 });
          if (r.won) { won++; reverses += r.reverses; }
        }
      }
      cells.push(`${LANDS[land]} ${k < .5 ? 'easier' : 'harder'} ${won}/8 r${(reverses / (won || 1)).toFixed(1)}`.padEnd(26));
    }
    console.log(kind.padEnd(10), (blind ? 'blind' : 'line').padEnd(6), cells.join(''));
  }
}

function round() {
  const places = [.2, .35, MIDDLE, 1, 1.15, 1.3, 1.5];
  console.log('Steady drives at a distance across the lane: how many of 4 win. High numbers at the edges are a way round.\n');
  console.log(''.padEnd(10), places.map(u => String(u).padStart(6)).join(''));
  for (const kind of kinds()) {
    const wins = places.map(() => 0);
    for (const [k, m, seed] of [[.8, 1, 5], [.4, -1, 9], [.6, 1, 21], [.2, -1, 33]]) {
      const [world, p] = alone(kind, 0, k, m, seed);
      places.forEach((u, i) => { if (attempt(world, p, [[MIDDLE, -.4], [u, .3], [u, 4]], { throttle: .65, reverses: 4, seconds: 22 }).won) wins[i]++; });
    }
    console.log(kind.padEnd(10), wins.map(w => String(w).padStart(6)).join(''));
  }
}

/*
 * High: only one or a few routes work. Mid: needs reversing, steering for grip, or balance. Low: line up and drive.
 * A trail needs at least two high ones, at most four low ones, and an easier start.
 */
const HIGH = ['ledge', 'shelf', 'ditch', 'spine', 'ford'], LOW = ['seesaw', 'twosaw', 'tippy', 'broken', 'swing', 'raft', 'turn', 'drop', 'pipe', 'tires'];
const rating = p => HIGH.includes(p.k9) || (p.k9 === 'bog' && LANDS[p.b] === 'snow') ? 'high' : LOW.includes(p.k9) ? 'low' : 'mid';
function mix() {
  let bad = 0;
  for (const [seed] of POOL) {
    const all = deal(seed).map(rating), n = r => all.filter(a => a === r).length, ok = n('high') >= 2 && n('low') <= 4 && all[0] !== 'high';
    if (!ok) bad++;
    console.log(`trail ${String(seed).padEnd(4)} ${n('high')} high, ${n('mid')} mid, ${n('low')} low, starts ${all[0]}${ok ? '' : '  WRONG MIX'}`);
  }
  console.log(`${POOL.length} trails, ${bad} with the wrong mix`);
  if (bad) process.exitCode = 1;
}

if (args.includes('--grit')) trails(true); else if (args.includes('--mix')) mix(); else if (args.includes('--rate')) rate(); else if (args.includes('--round')) round(); else trails();
