// States of Matter physics engine.
//
// 256 Lennard-Jones particles in a container with a fixed square floor and a
// movable piston lid. A constant outside pressure pushes the lid down, so the
// sample is held at constant pressure: the lid rests on a solid or liquid, and
// rises when the liquid boils and the vapor needs room. Weak gravity keeps
// the condensed sample on the floor. Everything is in reduced LJ units
// (sigma = epsilon = mass = 1); the page converts temperature to kelvin with a
// single proportional factor.
//
// Energy enters in one of two ways. With sim.heaterPower null, a thermostat
// steers the temperature towards sim.targetT. With a number, that much energy
// per particle per time unit is added (or removed, if negative) and the
// temperature is left to respond, so a change of state shows as a level
// stretch that finds its own temperature. The heater's energy goes to the
// particles of the solid or liquid, as from a hot plate under a real sample:
// shared among every particle it would mostly superheat the vapor, and the
// liquid would never settle at a boiling temperature.
//
// The module has no DOM or three.js dependencies so it can be run in Node.

const N_CELLS = 4;
export const N = N_CELLS * N_CELLS * N_CELLS * 4;

const LJ_CUTOFF = 2.5;
const LJ_SHIFT = 4 * (Math.pow(LJ_CUTOFF, -12) - Math.pow(LJ_CUTOFF, -6));
const MIN_R2 = 0.36;
// The forces read a list of the pairs closer than the cutoff plus this margin,
// which stays complete until a particle has moved half the margin. Finding the
// pairs afresh every step was most of the cost of a step.
const PAIR_MARGIN = 0.4;
const LATTICE_CONST = Math.sqrt(2) * Math.pow(2, 1 / 6);

export const BOX_WIDTH = 18;
export const HALF_WIDTH = BOX_WIDTH / 2;
export const LID_MIN = 2;
export const LID_MAX = 42;
export const WALL_CONTACT = 0.5;
const WALL_K = 800;
const OUTSIDE_PRESSURE = 0.03;
const LID_AREA = BOX_WIDTH * BOX_WIDTH;
const LID_MASS = 2;
// Strong enough to settle the slow bounce of the gas column under the lid
// within about one swing, so the temperature does not surge and dip with it.
const LID_DAMPING = 4;
// The sample's whole weight is about an eighth of the push on the lid, so the
// gas is close to uniform from floor to lid.
const GRAVITY = 0.005;

export const T_MIN = 0.02;
const THERMOSTAT_TAU = 0.25;
// The heater finds the particles of the solid or liquid by counting neighbors
// this often. Once fewer than this share of the sample is left in lumps, the
// energy is shared among every particle.
const HEATER_REFRESH_TIME = 0.25;
const HEATER_MIN_SHARE = 0.1;
const SPEED_LIMIT = 10;

const BOND_CUTOFF = 1.35;
const CRYSTAL_COORDINATION = 11;
const ISOLATED_COORDINATION = 1;
// Mobility: how far each particle has moved over the last few time units.
// Particles in a solid only vibrate; in a liquid or gas they wander off.
const SNAPSHOT_INTERVAL = 0.5;
const SNAPSHOT_COUNT = 9; // window = 8 intervals = 4 time units
const MOBILE_DISPLACEMENT_SQ = 0.7 * 0.7;
// Volume of the solid or liquid: the space within VOLUME_REACH of a particle
// that has neighbors, counted on a grid. The reach is just large enough to
// fill the gaps inside a close-packed crystal.
const VOLUME_CELL = 0.3;
const VOLUME_REACH = 0.9;
const VOLUME_NX = Math.ceil(BOX_WIDTH / VOLUME_CELL);
const VOLUME_NY = Math.ceil(LID_MAX / VOLUME_CELL);

// Horizontal center-of-mass drift and spin about the vertical axis are removed.
const DOF = 3 * N - 3;

export function createSim() {
  const sim = {
    pos: new Float64Array(N * 3),
    vel: new Float64Array(N * 3),
    force: new Float64Array(N * 3),
    lid: 0,
    lidVel: 0,
    lidForce: 0,
    time: 0,
    targetT: T_MIN,
    heaterPower: null,
    heaterTimer: 0,
    kinetic: 0,
    potential: 0,
    coordination: new Uint8Array(N),
    snapshots: [],
    snapshotTimer: 0,
    // cell list scratch
    cellHead: new Int32Array(1),
    cellNext: new Int32Array(N),
    cellDims: [1, 1, 1],
    volumeStamp: new Int32Array(VOLUME_NX * VOLUME_NY * VOLUME_NX),
    volumeGeneration: 0,
    // pairs near enough to matter, and where the particles were when they were found
    pairs: new Int32Array(N * 128),
    pairCount: 0,
    pairOrigin: new Float64Array(N * 3).fill(Infinity)
  };
  for (let i = 0; i < SNAPSHOT_COUNT; i++) sim.snapshots.push(new Float64Array(N * 3));
  resetSim(sim);
  return sim;
}

export function resetSim(sim, temperature = T_MIN) {
  const a = LATTICE_CONST;
  const span = N_CELLS * a;
  const originX = -span / 2 + a / 4;
  const originZ = -span / 2 + a / 4;
  const originY = WALL_CONTACT + 0.12;
  const basis = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]];
  let index = 0;
  for (let x = 0; x < N_CELLS; x++) {
    for (let y = 0; y < N_CELLS; y++) {
      for (let z = 0; z < N_CELLS; z++) {
        for (const b of basis) {
          sim.pos[index * 3] = originX + (x + b[0]) * a;
          sim.pos[index * 3 + 1] = originY + (y + b[1]) * a;
          sim.pos[index * 3 + 2] = originZ + (z + b[2]) * a;
          sim.vel[index * 3] = gaussian();
          sim.vel[index * 3 + 1] = gaussian();
          sim.vel[index * 3 + 2] = gaussian();
          index++;
        }
      }
    }
  }
  let top = 0;
  for (let i = 0; i < N; i++) top = Math.max(top, sim.pos[i * 3 + 1]);
  sim.lid = top + WALL_CONTACT + 0.05;
  sim.lidVel = 0;
  sim.time = 0;
  sim.targetT = temperature;
  sim.heaterPower = null;
  sim.heaterTimer = 0;
  removeBulkMotion(sim);
  scaleToTemperature(sim, temperature);
  computeForces(sim);
  sim.kinetic = kineticEnergy(sim);
  sim.coordination.fill(12);
  for (const snapshot of sim.snapshots) snapshot.set(sim.pos);
  sim.snapshotTimer = 0;
}

function gaussian() {
  const u = 1 - Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}

export function kineticEnergy(sim) {
  let ke = 0;
  const v = sim.vel;
  for (let i = 0; i < N * 3; i++) ke += v[i] * v[i];
  return 0.5 * ke;
}

export function temperatureOf(sim) {
  return (2 * sim.kinetic) / DOF;
}

function scaleToTemperature(sim, temperature) {
  const ke = kineticEnergy(sim);
  if (ke <= 1e-12) return;
  const scale = Math.sqrt((DOF * temperature) / (2 * ke));
  for (let i = 0; i < N * 3; i++) sim.vel[i] *= scale;
}

// The thermostat rescales every velocity, which slowly pumps energy into any
// whole-sample sliding or spinning. Removing horizontal drift and spin about
// the vertical axis keeps the crystal from skating or turning on the floor.
function removeBulkMotion(sim) {
  const pos = sim.pos;
  const vel = sim.vel;
  let vx = 0;
  let vz = 0;
  let cx = 0;
  let cz = 0;
  for (let i = 0; i < N; i++) {
    vx += vel[i * 3];
    vz += vel[i * 3 + 2];
    cx += pos[i * 3];
    cz += pos[i * 3 + 2];
  }
  vx /= N;
  vz /= N;
  cx /= N;
  cz /= N;
  let angular = 0;
  let inertia = 0;
  for (let i = 0; i < N; i++) {
    const b = i * 3;
    vel[b] -= vx;
    vel[b + 2] -= vz;
    const rx = pos[b] - cx;
    const rz = pos[b + 2] - cz;
    angular += rz * vel[b] - rx * vel[b + 2];
    inertia += rx * rx + rz * rz;
  }
  if (inertia < 1e-9) return;
  const omega = angular / inertia;
  for (let i = 0; i < N; i++) {
    const b = i * 3;
    vel[b] -= omega * (pos[b + 2] - cz);
    vel[b + 2] += omega * (pos[b] - cx);
  }
}

function buildCellList(sim, cutoff) {
  const nx = Math.max(1, Math.floor(BOX_WIDTH / cutoff));
  const ny = Math.max(1, Math.floor(sim.lid / cutoff));
  const sx = BOX_WIDTH / nx;
  const sy = sim.lid / ny;
  const total = nx * ny * nx;
  if (sim.cellHead.length < total) sim.cellHead = new Int32Array(total);
  const head = sim.cellHead;
  const next = sim.cellNext;
  for (let c = 0; c < total; c++) head[c] = -1;
  const pos = sim.pos;
  for (let i = 0; i < N; i++) {
    const ix = Math.min(nx - 1, Math.max(0, Math.floor((pos[i * 3] + HALF_WIDTH) / sx)));
    const iy = Math.min(ny - 1, Math.max(0, Math.floor(pos[i * 3 + 1] / sy)));
    const iz = Math.min(nx - 1, Math.max(0, Math.floor((pos[i * 3 + 2] + HALF_WIDTH) / sx)));
    const c = ix + nx * (iy + ny * iz);
    next[i] = head[c];
    head[c] = i;
  }
  sim.cellDims[0] = nx;
  sim.cellDims[1] = ny;
  sim.cellDims[2] = nx;
}

// Calls visit(i, j, dx, dy, dz, r2) once for every pair closer than cutoff.
function forEachPair(sim, cutoff, visit) {
  buildCellList(sim, cutoff);
  const [nx, ny, nz] = sim.cellDims;
  const head = sim.cellHead;
  const next = sim.cellNext;
  const pos = sim.pos;
  const cutSq = cutoff * cutoff;
  for (let cz = 0; cz < nz; cz++) {
    for (let cy = 0; cy < ny; cy++) {
      for (let cx = 0; cx < nx; cx++) {
        const ci = cx + nx * (cy + ny * cz);
        for (let dz = -1; dz <= 1; dz++) {
          const z = cz + dz;
          if (z < 0 || z >= nz) continue;
          for (let dy = -1; dy <= 1; dy++) {
            const y = cy + dy;
            if (y < 0 || y >= ny) continue;
            for (let dx = -1; dx <= 1; dx++) {
              const x = cx + dx;
              if (x < 0 || x >= nx) continue;
              const cj = x + nx * (y + ny * z);
              if (cj < ci) continue;
              const same = ci === cj;
              for (let i = head[ci]; i !== -1; i = next[i]) {
                const px = pos[i * 3];
                const py = pos[i * 3 + 1];
                const pz = pos[i * 3 + 2];
                for (let j = same ? next[i] : head[cj]; j !== -1; j = next[j]) {
                  const ddx = pos[j * 3] - px;
                  const ddy = pos[j * 3 + 1] - py;
                  const ddz = pos[j * 3 + 2] - pz;
                  const r2 = ddx * ddx + ddy * ddy + ddz * ddz;
                  if (r2 < cutSq) visit(i, j, ddx, ddy, ddz, r2);
                }
              }
            }
          }
        }
      }
    }
  }
}

// Brings the pair list up to date if any particle has moved too far for it.
function updatePairs(sim) {
  const pos = sim.pos;
  const origin = sim.pairOrigin;
  const limit = (PAIR_MARGIN / 2) ** 2;
  let moved = false;
  for (let i = 0; i < N && !moved; i++) {
    const b = i * 3;
    const dx = pos[b] - origin[b];
    const dy = pos[b + 1] - origin[b + 1];
    const dz = pos[b + 2] - origin[b + 2];
    moved = !(dx * dx + dy * dy + dz * dz < limit);
  }
  if (!moved) return;
  origin.set(pos);
  let count = 0;
  forEachPair(sim, LJ_CUTOFF + PAIR_MARGIN, (i, j) => {
    if (count + 2 > sim.pairs.length) {
      const larger = new Int32Array(sim.pairs.length * 2);
      larger.set(sim.pairs);
      sim.pairs = larger;
    }
    sim.pairs[count++] = i;
    sim.pairs[count++] = j;
  });
  sim.pairCount = count / 2;
}

function computeForces(sim) {
  const force = sim.force;
  const pos = sim.pos;
  force.fill(0);
  let potential = 0;

  updatePairs(sim);
  const pairs = sim.pairs;
  const cutSq = LJ_CUTOFF * LJ_CUTOFF;
  for (let k = 0, end = sim.pairCount * 2; k < end; k += 2) {
    const i = pairs[k];
    const j = pairs[k + 1];
    const dx = pos[j * 3] - pos[i * 3];
    const dy = pos[j * 3 + 1] - pos[i * 3 + 1];
    const dz = pos[j * 3 + 2] - pos[i * 3 + 2];
    let r2 = dx * dx + dy * dy + dz * dz;
    if (r2 >= cutSq) continue;
    if (r2 < MIN_R2) r2 = MIN_R2;
    const inv2 = 1 / r2;
    const inv6 = inv2 * inv2 * inv2;
    const inv12 = inv6 * inv6;
    potential += 4 * (inv12 - inv6) - LJ_SHIFT;
    const fOverR = 24 * inv2 * (2 * inv12 - inv6);
    const fx = fOverR * dx;
    const fy = fOverR * dy;
    const fz = fOverR * dz;
    force[j * 3] += fx;
    force[j * 3 + 1] += fy;
    force[j * 3 + 2] += fz;
    force[i * 3] -= fx;
    force[i * 3 + 1] -= fy;
    force[i * 3 + 2] -= fz;
  }

  // Gravity, soft side walls and floor, and the piston lid.
  const wallLo = -HALF_WIDTH + WALL_CONTACT;
  const wallHi = HALF_WIDTH - WALL_CONTACT;
  const lidContact = sim.lid - WALL_CONTACT;
  let lidPush = 0;
  for (let i = 0; i < N; i++) {
    const b = i * 3;
    force[b + 1] -= GRAVITY;
    const x = pos[b];
    const y = pos[b + 1];
    const z = pos[b + 2];
    if (x < wallLo) force[b] += WALL_K * (wallLo - x);
    else if (x > wallHi) force[b] -= WALL_K * (x - wallHi);
    if (z < wallLo) force[b + 2] += WALL_K * (wallLo - z);
    else if (z > wallHi) force[b + 2] -= WALL_K * (z - wallHi);
    if (y < WALL_CONTACT) force[b + 1] += WALL_K * (WALL_CONTACT - y);
    if (y > lidContact) {
      const push = WALL_K * (y - lidContact);
      force[b + 1] -= push;
      lidPush += push;
    }
  }

  sim.potential = potential;
  sim.lidForce = lidPush - OUTSIDE_PRESSURE * LID_AREA - LID_DAMPING * sim.lidVel;
}

function clampLid(sim) {
  if (sim.lid > LID_MAX) {
    sim.lid = LID_MAX;
    if (sim.lidVel > 0) sim.lidVel = 0;
  } else if (sim.lid < LID_MIN) {
    sim.lid = LID_MIN;
    if (sim.lidVel < 0) sim.lidVel = 0;
  }
}

// Advance the simulation by one small time step (velocity Verlet).
export function stepSim(sim, dt) {
  const pos = sim.pos;
  const vel = sim.vel;
  const force = sim.force;
  const halfDt = 0.5 * dt;

  for (let i = 0; i < N * 3; i++) {
    vel[i] += force[i] * halfDt;
    pos[i] += vel[i] * dt;
  }
  sim.lidVel += (sim.lidForce / LID_MASS) * halfDt;
  sim.lid += sim.lidVel * dt;
  clampLid(sim);

  computeForces(sim);

  for (let i = 0; i < N * 3; i++) vel[i] += force[i] * halfDt;
  sim.lidVel += (sim.lidForce / LID_MASS) * halfDt;
  clampLid(sim);

  capSpeeds(sim);
  removeBulkMotion(sim);

  if (sim.heaterPower === null) {
    // Weak Berendsen thermostat towards the target temperature.
    const before = kineticEnergy(sim);
    const current = (2 * before) / DOF;
    const coupling = Math.min(1, dt / THERMOSTAT_TAU);
    const after = before * Math.max(0.05, 1 + coupling * (sim.targetT / Math.max(current, 1e-9) - 1));
    if (before > 1e-12 && after !== before) {
      const scale = Math.sqrt(after / before);
      for (let i = 0; i < N * 3; i++) vel[i] *= scale;
    }
    sim.kinetic = after;
  } else {
    applyHeater(sim, dt);
  }
  sim.time += dt;

  sim.snapshotTimer += dt;
  if (sim.snapshotTimer >= SNAPSHOT_INTERVAL) {
    sim.snapshotTimer -= SNAPSHOT_INTERVAL;
    const oldest = sim.snapshots.shift();
    oldest.set(pos);
    sim.snapshots.push(oldest);
  }
}

// Heater: a fixed amount of energy each step, to the particles that have
// neighbors. The energy the lid's damper takes out is handed back, so with the
// heater at zero the sample keeps its energy.
function applyHeater(sim, dt) {
  const vel = sim.vel;
  const coordination = sim.coordination;
  sim.heaterTimer -= dt;
  if (sim.heaterTimer <= 0) {
    sim.heaterTimer = HEATER_REFRESH_TIME;
    countNeighbors(sim);
  }
  let lumpKinetic = 0;
  let lumpCount = 0;
  let kinetic = 0;
  for (let i = 0; i < N; i++) {
    const b = i * 3;
    const ke = 0.5 * (vel[b] * vel[b] + vel[b + 1] * vel[b + 1] + vel[b + 2] * vel[b + 2]);
    kinetic += ke;
    if (coordination[i] > ISOLATED_COORDINATION) {
      lumpKinetic += ke;
      lumpCount++;
    }
  }
  const energy = sim.heaterPower * N * dt + LID_DAMPING * sim.lidVel * sim.lidVel * dt;
  const lumpOnly = lumpCount >= HEATER_MIN_SHARE * N && lumpKinetic > 1e-9;
  const share = lumpOnly ? lumpKinetic : kinetic;
  if (share > 1e-12) {
    const scale = Math.sqrt(Math.max(0.05, 1 + energy / share));
    for (let i = 0; i < N; i++) {
      if (lumpOnly && coordination[i] <= ISOLATED_COORDINATION) continue;
      const b = i * 3;
      vel[b] *= scale;
      vel[b + 1] *= scale;
      vel[b + 2] *= scale;
    }
    kinetic += share * (scale * scale - 1);
  }
  sim.kinetic = kinetic;
}

function countNeighbors(sim) {
  const coordination = sim.coordination;
  coordination.fill(0);
  forEachPair(sim, BOND_CUTOFF, (i, j) => {
    if (coordination[i] < 255) coordination[i]++;
    if (coordination[j] < 255) coordination[j]++;
  });
}

function capSpeeds(sim) {
  const vel = sim.vel;
  const limitSq = SPEED_LIMIT * SPEED_LIMIT;
  for (let i = 0; i < N; i++) {
    const b = i * 3;
    const s2 = vel[b] * vel[b] + vel[b + 1] * vel[b + 1] + vel[b + 2] * vel[b + 2];
    if (s2 > limitSq) {
      const s = SPEED_LIMIT / Math.sqrt(s2);
      vel[b] *= s;
      vel[b + 1] *= s;
      vel[b + 2] *= s;
    }
  }
}

// Volume taken up by the particles that have neighbors (the solid or liquid).
function condensedVolume(sim) {
  const pos = sim.pos;
  const coordination = sim.coordination;
  const stamp = sim.volumeStamp;
  const generation = ++sim.volumeGeneration;
  const reachSq = VOLUME_REACH * VOLUME_REACH;
  const ny = Math.min(VOLUME_NY, Math.ceil(sim.lid / VOLUME_CELL));
  let cells = 0;
  for (let i = 0; i < N; i++) {
    if (coordination[i] <= ISOLATED_COORDINATION) continue;
    const px = pos[i * 3] + HALF_WIDTH;
    const py = pos[i * 3 + 1];
    const pz = pos[i * 3 + 2] + HALF_WIDTH;
    const x0 = Math.max(0, Math.floor((px - VOLUME_REACH) / VOLUME_CELL));
    const x1 = Math.min(VOLUME_NX - 1, Math.floor((px + VOLUME_REACH) / VOLUME_CELL));
    const y0 = Math.max(0, Math.floor((py - VOLUME_REACH) / VOLUME_CELL));
    const y1 = Math.min(ny - 1, Math.floor((py + VOLUME_REACH) / VOLUME_CELL));
    const z0 = Math.max(0, Math.floor((pz - VOLUME_REACH) / VOLUME_CELL));
    const z1 = Math.min(VOLUME_NX - 1, Math.floor((pz + VOLUME_REACH) / VOLUME_CELL));
    for (let z = z0; z <= z1; z++) {
      const dz = (z + 0.5) * VOLUME_CELL - pz;
      for (let y = y0; y <= y1; y++) {
        const dy = (y + 0.5) * VOLUME_CELL - py;
        const dyz = dy * dy + dz * dz;
        if (dyz > reachSq) continue;
        const row = VOLUME_NX * (y + VOLUME_NY * z);
        for (let x = x0; x <= x1; x++) {
          const dx = (x + 0.5) * VOLUME_CELL - px;
          if (dx * dx + dyz > reachSq || stamp[row + x] === generation) continue;
          stamp[row + x] = generation;
          cells++;
        }
      }
    }
  }
  return cells * VOLUME_CELL * VOLUME_CELL * VOLUME_CELL;
}

// The volume the sample takes up. A solid or liquid is a lump much narrower
// than the container, so its volume is the lump's own. A gas fills the whole
// space under the lid. In between, the share of the space counted as gas grows
// smoothly as particles leave the liquid.
export function sampleVolume(sim, condensed, isolatedFraction) {
  const container = LID_AREA * sim.lid;
  const t = Math.min(1, Math.max(0, (isolatedFraction - 0.25) / 0.25));
  const gasShare = t * t * (3 - 2 * t);
  return condensed + gasShare * Math.max(0, container - condensed);
}

// Count close neighbors for every particle. Optionally
// writes bond line segments (pairs of endpoints) into bondBuffer and returns
// how many bonds were written.
export function analyzeStructure(sim, bondBuffer) {
  const coordination = sim.coordination;
  const pos = sim.pos;
  coordination.fill(0);
  const maxBonds = bondBuffer ? Math.floor(bondBuffer.length / 6) : 0;
  let bonds = 0;
  forEachPair(sim, BOND_CUTOFF, (i, j) => {
    if (coordination[i] < 255) coordination[i]++;
    if (coordination[j] < 255) coordination[j]++;
    if (bonds < maxBonds) {
      const o = bonds * 6;
      bondBuffer[o] = pos[i * 3];
      bondBuffer[o + 1] = pos[i * 3 + 1];
      bondBuffer[o + 2] = pos[i * 3 + 2];
      bondBuffer[o + 3] = pos[j * 3];
      bondBuffer[o + 4] = pos[j * 3 + 1];
      bondBuffer[o + 5] = pos[j * 3 + 2];
      bonds++;
    }
  });

  // A particle deep inside a crystal has 12 touching neighbors; in a liquid
  // the count drops to about 7-9 and a gas particle has at most one.
  let crystalLike = 0;
  let isolated = 0;
  let condensed = 0;
  let mobileCondensed = 0;
  const reference = sim.snapshots[0];
  for (let i = 0; i < N; i++) {
    if (coordination[i] >= CRYSTAL_COORDINATION) crystalLike++;
    else if (coordination[i] <= ISOLATED_COORDINATION) {
      isolated++;
      continue;
    }
    const b = i * 3;
    const dx = pos[b] - reference[b];
    const dy = pos[b + 1] - reference[b + 1];
    const dz = pos[b + 2] - reference[b + 2];
    condensed++;
    if (dx * dx + dy * dy + dz * dz > MOBILE_DISPLACEMENT_SQ) mobileCondensed++;
  }

  return {
    bonds,
    crystalFraction: crystalLike / N,
    isolatedFraction: isolated / N,
    condensedVolume: condensedVolume(sim),
    // Share of the non-gas particles that have wandered from their place.
    mobileFraction: condensed > 0 ? mobileCondensed / condensed : 1
  };
}

// True when the potential energy is as low as a well-ordered crystal at this
// temperature. A quickly frozen (amorphous) solid sits about 0.4 epsilon per
// particle higher, so this separates a regrown crystal from a glass.
export function isWellOrdered(sim, temperature, margin = 0.25) {
  return sim.potential / N <= -5.53 + 1.4 * temperature + margin;
}
