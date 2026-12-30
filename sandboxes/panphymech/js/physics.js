// PanPhyMech: the live simulation. Builds a Planck.js (Box2D) world from the scene,
// adds Hooke's-law springs and one effective drag model per object, and
// reports positions, velocities, forces and energies in SI units.
(function (root) {
  const PPM = root.PPM = root.PPM || {};
  const S = PPM.scene;

  const BASE_STEP = 1 / 480; // the longest step; stiff springs shorten it
  const MIN_STEP = 1 / 5000;
  const CRUSH_STEP = 1 / 1000; // the longest step with a crushable object: dents come out within about 1%
  const VELOCITY_ITERATIONS = 12;
  // Gear wheels share one collision group that never collides with itself: meshing rings
  // overlap on screen, as if each pair of gears turned in its own layer.
  const GEAR_GROUP = -100000;
  const POSITION_ITERATIONS = 5;
  const MAX_TRANSLATION = 20; // m per step: 9600 m/s at the longest step
  const MAX_ROTATION = 40; // rad per step: about 19,000 rad/s at the longest step
  // Contacts slipping slower than this (m/s) hold with static friction, unless they are already
  // sliding one way against all the friction there is. Below it, a sliding object stops within a
  // step; a resting one never creeps.
  const SLIP_SPEED = 0.01;
  const SLIDE_STEPS = 12; // see slipping
  // A spring is applied as the force it has at the start of each step while ω·h stays below this:
  // that neither gains nor loses energy. Beyond it (a stiff spring on a very light object, at the
  // shortest step) it is solved implicitly, which stays stable but damps the oscillation.
  const EXPLICIT_LIMIT = 0.4;
  const SETTLE_STEP = 1e-5, SETTLE_STEPS = 200; // see settle

  function createSim(scene) {
    const pl = root.planck;
    // Collisions slower than this are treated as perfectly inelastic. The restitution
    // correction below keeps resting contacts quiet, so this only stops creeping contacts chattering.
    pl.Settings.velocityThreshold = 0.01;
    // Box2D caps each step's movement (2 m) and turn (π/2), which silently held speeds to
    // 480 m/s and 377 rad/s with steps of 1/240 s: below the start-speed limit, and below what a
    // gear train can reach. These caps sit far above anything the inputs or gears can produce.
    pl.Settings.maxTranslation = MAX_TRANSLATION;
    pl.Settings.maxRotation = MAX_ROTATION;
    // Box2D collides polygons with a skin of polygonRadius round them. Contacts rest
    // anywhere from where the skins meet to linearSlop into each other, and are only pushed
    // apart beyond that. Insetting each side by the skin less a quarter of the slop centers
    // that band on the drawn outlines: objects rest flush as drawn, and an object placed
    // touching another stays put instead of jumping.
    const INSET = pl.Settings.polygonRadius - pl.Settings.linearSlop / 4;
    // Move every side of a ring of points by d into the material: into the ring for an
    // outline, out of it for a hole. Null if that would fold or collapse any side, unless
    // dropFolded: then such a side goes and its neighbors meet instead (a dent leaves short ones).
    function insetRing(pts, d, materialInside = true, dropFolded = false) {
      let n = pts.length;
      if (n < 3) return null;
      let area2 = 0;
      for (let i = 0; i < n; i++) { const a = pts[i], c = pts[(i + 1) % n]; area2 += a.x * c.y - c.x * a.y; }
      if (Math.abs(area2) < 1e-12) return null;
      // Counterclockwise rings have their inside to the left of each side.
      const sign = (area2 > 0 ? 1 : -1) * (materialInside ? 1 : -1);
      const lines = pts.map((a, i) => {
        const c = pts[(i + 1) % n];
        const len = Math.hypot(c.x - a.x, c.y - a.y);
        if (len < 1e-12) return null;
        const nx = (-(c.y - a.y) / len) * sign, ny = ((c.x - a.x) / len) * sign;
        return { p: { x: a.x + nx * d, y: a.y + ny * d }, dx: c.x - a.x, dy: c.y - a.y };
      });
      if (lines.some((l) => !l)) return null;
      for (;;) {
        const out = [];
        let folded = -1;
        for (let i = 0; i < n; i++) {
          const L1 = lines[(i + n - 1) % n], L2 = lines[i];
          const den = L1.dx * L2.dy - L1.dy * L2.dx;
          // A straight run through a vertex: the vertex just moves with both sides.
          if (Math.abs(den) < 1e-12 * Math.hypot(L1.dx, L1.dy) * Math.hypot(L2.dx, L2.dy)) { out.push({ ...L2.p }); continue; }
          const t = ((L2.p.x - L1.p.x) * L2.dy - (L2.p.y - L1.p.y) * L2.dx) / den;
          out.push({ x: L1.p.x + L1.dx * t, y: L1.p.y + L1.dy * t });
        }
        // Each side must keep its direction and a length Box2D can tell apart.
        for (let i = 0; i < n && folded < 0; i++) {
          const a = out[i], c = out[(i + 1) % n];
          const ex = c.x - a.x, ey = c.y - a.y;
          if (ex * lines[i].dx + ey * lines[i].dy <= 0 || Math.hypot(ex, ey) < pl.Settings.linearSlop) folded = i;
        }
        if (folded < 0) return out;
        if (!dropFolded || n <= 3) return null;
        lines.splice(folded, 1);
        n--;
      }
    }

    const world = new pl.World({ gravity: pl.Vec2(0, -scene.world.gravity), allowSleep: false });
    // How many steps in a row each contact has slipped faster the same way with friction at its
    // limit. After SLIDE_STEPS of them it slides, however slowly: a block on a ramp just too steep
    // for static friction would otherwise creep, held by it, until it reached SLIP_SPEED. Fewer
    // steps would let go of a held stack while it settles. A slide should have had dynamic
    // friction from its start, so it then gets back what static friction took beyond that.
    const slipping = new WeakMap(); // planck contact → { slip, steps, limit, extra }
    // Box2D adds this step's gravity to the velocities before it applies restitution, so a
    // bounce reflects an approach speed that is too large by g·h and every bounce gains height.
    // Scale each contact's restitution so it reflects the approach speed before that gravity.
    // Resting contacts, which approach only through gravity, then get no bounce at all.
    // Where gravity slows the approach instead (a ball rising into a ceiling), the scale
    // exceeds 1. It is capped at 2, which still covers approaches faster than 2·g·h (4 cm/s at
    // the longest step); slower ones bounce slightly less and cannot gain energy.
    // Springs and drag are forces too, added to the velocities in the same way, so they count
    // with gravity: a spring pressing an elastic ball to a wall would otherwise feed it energy.
    //
    // Each pair of surfaces also gets its own friction and restitution here. Friction uses the
    // geometric mean of the two surfaces' static coefficients μs while the contact does not
    // slip (rolling included), and of their dynamic coefficients μd while it slides. Restitution
    // is the product of the two, so a surface with e = 0 never bounces and the floor (e = 1 by
    // default) leaves the bounce to the object.
    world.on('pre-solve', (contact) => {
      const fA = contact.getFixtureA(), fB = contact.getFixtureB();
      const A = fA.getBody();
      const B = fB.getBody();
      const e = fA.getRestitution() * fB.getRestitution();
      contact.setRestitution(e);
      contact.setTangentSpeed(0);
      const wm = contact.getWorldManifold(null);
      const count = contact.getManifold().pointCount;
      if (!wm || !count) return;
      const n = wm.normal;
      const onBall = ballPoint(contact, n, A.getPosition(), B.getPosition());
      if (onBall) wm.points[0] = onBall;
      if (crushables.has(A) || crushables.has(B)) meetCrushable(contact, wm, count);
      let vn = 0, slip = 0;
      for (let i = 0; i < count; i++) {
        const p = wm.points[i];
        const va = A.getLinearVelocityFromWorldPoint(p);
        const vb = B.getLinearVelocityFromWorldPoint(p);
        vn += ((vb.x - va.x) * n.x + (vb.y - va.y) * n.y) / count;
        const s = (vb.x - va.x) * n.y - (vb.y - va.y) * n.x;
        if (Math.abs(s) > Math.abs(slip)) slip = s;
      }
      const was = slipping.get(contact);
      const slides = was && was.limit && was.slip * slip >= 0 && Math.abs(slip) > Math.abs(was.slip);
      const steps = slides ? was.steps + 1 : 0;
      const mud = Math.sqrt(fA.getFriction() * fB.getFriction()), mus = Math.sqrt(staticFriction(fA) * staticFriction(fB));
      const held = Math.abs(slip) < SLIP_SPEED && steps < SLIDE_STEPS;
      slipping.set(contact, { slip, steps, limit: false, extra: slides ? was.extra : 0, share: held && mus > mud ? 1 - mud / mus : 0 });
      const mu = held ? mus : mud;
      contact.setFriction(mu);
      if (steps === SLIDE_STEPS && was.extra) {
        const p = wm.points[count - 1], x = was.extra * n.y, y = -was.extra * n.x;
        if (A.isDynamic()) A.applyLinearImpulse(pl.Vec2(x, y), p, true);
        if (B.isDynamic()) B.applyLinearImpulse(pl.Vec2(-x, -y), p, true);
      }
      if (!(e > 0)) return;
      if (vn >= 0) { contact.setRestitution(0); return; }
      const g = world.getGravity();
      const ga = A.isDynamic() ? A.getGravityScale() : 0;
      const gb = B.isDynamic() ? B.getGravityScale() : 0;
      const push = (pb) => (pb.isDynamic() ? (pb.m_force.x * n.x + pb.m_force.y * n.y) * pb.m_invMass : 0);
      const vnAfter = vn + sim.h * ((gb - ga) * (g.x * n.x + g.y * n.y) + push(B) - push(A));
      if (vnAfter >= 0) return;
      let bounce = e;
      if (count === 1 && mu > 0 && vn < -pl.Settings.velocityThreshold) {
        const real = cornerBounce(A, B, wm.points[0], n, vn, slip, e, mu);
        bounce = real.e;
        contact.setFriction(real.mu);
        contact.setTangentSpeed(real.slide);
      } else if (count === 2 && mu > 0 && vn < -pl.Settings.velocityThreshold) bounce = flatBounce(A, B, wm.points, n, e, mu);
      contact.setRestitution(Math.min(2, bounce * vn / vnAfter));
    });
    // The restitution, at most e, with which an impact at two points gives back no more energy than
    // there was. When a spinning box lands flat, the rebound turns its spin round, and friction
    // against the new slide could otherwise speed it up. The solver's result for a restitution is
    // worked out here first, and so is the work done: each impulse times the mean speed of its point.
    function flatBounce(A, B, points, n, e, mu) {
      const rows = [0, 1].flatMap((i) => {
        const p = points[i], sides = armsAt(A, B, p, n), va = A.getLinearVelocityFromWorldPoint(p), vb = B.getLinearVelocityFromWorldPoint(p);
        const x = vb.x - va.x, y = vb.y - va.y;
        return [{ i, along: true, r: sides.map((q) => q.rn), u: x * n.x + y * n.y }, { i, along: false, r: sides.map((q) => q.rt), u: x * n.y - y * n.x }];
      });
      const m = [A, B].map((pb) => ({ im: invMassOf(pb), ii: invInertiaOf(pb) }));
      const K = rows.map((a) => rows.map((b) => m.reduce((s, q, k) => s + (a.along === b.along ? q.im : 0) + q.ii * a.r[k] * b.r[k], 0)));
      const gain = (rest) => {
        const J = [0, 0, 0, 0], after = (k) => rows[k].u + J.reduce((s, j, l) => s + j * K[k][l], 0);
        for (let pass = 0; pass < 60; pass++) rows.forEach((row, k) => {
          const aim = row.along && row.u < -pl.Settings.velocityThreshold ? -rest * row.u : 0;
          const most = row.along ? Infinity : mu * J[2 * row.i];
          J[k] = Math.min(most, Math.max(row.along ? 0 : -most, J[k] + (aim - after(k)) / K[k][k]));
        });
        return J.reduce((s, j, k) => s + j * (rows[k].u + after(k)) / 2, 0);
      };
      if (gain(e) <= 0) return e;
      let low = 0, high = e;
      for (let i = 0; i < 20; i++) { const mid = (low + high) / 2; if (gain(mid) > 0) high = mid; else low = mid; }
      return low;
    }
    // Where a ball touches something flat: on its own surface. Planck takes the middle of the
    // overlap, up to 7 mm inside a fast ball, and friction with that shorter lever arm would turn the
    // ball too fast. Null for other contacts. a, b: the positions of the bodies of fixtures A and B.
    function ballPoint(contact, n, a, b) {
      const fA = contact.getFixtureA(), fB = contact.getFixtureB(), round = fB.getType() === 'circle';
      if ((fA.getType() === 'circle') === round) return null;
      const c = round ? b : a, reach = (round ? -1 : 1) * (round ? fB : fA).getShape().getRadius();
      return { x: c.x + reach * n.x, y: c.y + reach * n.y };
    }
    // The two bodies of a contact, for impulses at a point p of it along the normal and the surface.
    const armsAt = (A, B, p, n) => [A, B].map((pb) => {
      const c = pb.getWorldCenter(), x = p.x - c.x, y = p.y - c.y;
      return { im: invMassOf(pb), ii: invInertiaOf(pb), rn: x * n.y - y * n.x, rt: -x * n.x - y * n.y };
    });
    // How an impact at one point off the line between the centers really ends. There, friction also
    // changes the speed along the normal, and a rebound of e times the approach can take more energy
    // than there was: a bouncy box landing on a corner would jump higher than it fell. So the impact
    // is followed as it goes on (Routh's method), sliding, sticking or sliding back, and the rebound
    // also ends once the normal force has given back e² of the work it took to stop the approach
    // (Stronge's restitution). Returns the restitution, friction and slide that give the solver that end.
    function cornerBounce(A, B, p, n, vn, slip, e, mu) {
      const sides = armsAt(A, B, p, n);
      const sum = (fn) => sides.reduce((s, q) => s + fn(q), 0);
      const kn = sum((q) => q.im + q.ii * q.rn * q.rn), kt = sum((q) => q.im + q.ii * q.rt * q.rt), kc = sum((q) => q.ii * q.rn * q.rt);
      if (!(kn > 0) || Math.abs(kc) < 1e-9 * kn) return { e, mu, slide: 0 };
      let un = vn, ut = slip, Jn = 0, Jt = 0, work = 0, left = Infinity, stuck = Math.abs(slip) < 1e-9, back = false;
      for (let part = 0; part < 6; part++) {
        const grip = -kc / kt; // friction per unit of normal impulse that holds the point still
        const f = !stuck ? -Math.sign(ut) * mu : Math.abs(grip) <= mu ? grip : Math.sign(grip) * mu;
        if (stuck && Math.abs(grip) > mu) back = true;
        const a = kn + kc * f, b = kc + kt * f; // how fast un and ut change with the normal impulse
        const ends = [];
        if (!stuck && b * ut < 0) ends.push([-ut / b, 'stuck']);
        if (left === Infinity) { if (a > 0) ends.push([-un / a, 'stopped']); } else if (a > 0) {
          ends.push([(-e * vn - un) / a, 'done'], [(Math.sqrt(un * un + 2 * a * left) - un) / a, 'done']);
        }
        if (!ends.length) break;
        const [d, why] = ends.reduce((x, y) => (y[0] < x[0] ? y : x));
        const w = un * d + a * d * d / 2;
        if (left === Infinity) work += w; else left -= w;
        un += a * d; ut += b * d; Jn += d; Jt += f * d;
        if (why === 'done') break;
        if (why === 'stuck') { stuck = true; ut = 0; }
        if (why === 'stopped') { un = 0; left = -e * e * work; }
        if (back) stuck = false;
      }
      if (!(Jn > 0)) return { e, mu, slide: 0 };
      // Sliding back, the friction of both ways partly cancels, which the solver cannot know: it is
      // told the speed the surfaces slide apart with, and the friction that takes.
      return { e: Math.max(0, Math.min(e, -un / vn)), mu: back ? Math.abs(Jt) / Jn : mu, slide: back ? ut : 0 };
    }
    const num = (v, d) => (Number.isFinite(v) ? v : d);
    const { isCrushable } = S;
    const bounceOf = (b) => (isCrushable(b) ? 0 : b.restitution); // crushing gives nothing back
    const staticOf = (b) => num(b.staticFriction, b.friction);
    const floorRestitution = () => num(scene.world.floorRestitution, 1);
    // A surface's static coefficient, never below its dynamic one.
    function staticFriction(f) {
      const d = f.getUserData();
      return Math.max(f.getFriction(), d && d.mus >= 0 ? d.mus : 0);
    }
    const ground = world.createBody();
    let floorFixture = null;
    if (scene.world.floor) {
      // A thick floor rather than an edge, so fast objects cannot slip through it.
      // The floor has a body of its own. Connectors fixed to the background join objects to
      // the ground body, and Box2D stops joined bodies colliding, so a floor on the ground
      // body would let anything hung from the background (or grabbed) fall through it.
      // Its top sits inset below y = 0 like every object, so objects rest on the drawn floor.
      // It reaches far beyond the longest throw: the floor is drawn without an end.
      floorFixture = world.createBody().createFixture(new pl.Box(1e6, 10, pl.Vec2(0, -10 - INSET), 0), { friction: scene.world.floorFriction, restitution: floorRestitution(), userData: { mus: scene.world.floorStaticFriction } });
    }

    const bodies = new Map(); // scene id → planck body
    const joints = new Map(); // link id → planck joint

    // An object's convex pieces as drawn, in body coordinates.
    function polygonPieces(b) {
      if (b.kind === 'custom') return PPM.shapes.decompose(b.paths).pieces.map((piece) => piece.map(([x, y]) => ({ x, y })));
      return [S.vertices(b)];
    }

    // The convex pieces it collides with: its outline inset by INSET (less for very thin
    // shapes), then split. Insetting the whole outline before splitting a merged or cut
    // shape keeps its surface smooth across the seams between pieces.
    function collisionPieces(b, dropFolded = false) {
      for (const d of [INSET, INSET * 0.75, INSET / 2, INSET / 4]) {
        if (b.kind !== 'custom') {
          const ring = insetRing(S.vertices(b), d);
          if (ring) return [ring];
          continue;
        }
        const rings = b.paths.map((poly) => poly.map((ring, k) => insetRing(ring.map(([x, y]) => ({ x, y })), d, k === 0, dropFolded)));
        if (rings.some((poly) => poly.some((ring) => !ring))) continue;
        const inner = rings.map((poly) => poly.map((ring) => ring.map((p) => [p.x, p.y])));
        // Dropping sides can lose a whole thin part: every corner must still have some of it near.
        if (dropFolded && b.paths.some((poly) => poly[0].some(([x, y]) => PPM.shapes.distanceToEdges(inner, x, y) > 4 * d))) continue;
        try {
          const pieces = PPM.shapes.decompose(inner).pieces;
          if (pieces.length && pieces.every((piece) => piece.length >= 3)) return pieces.map((piece) => piece.map(([x, y]) => ({ x, y })));
        } catch (err) { /* try a smaller inset */ }
      }
      return polygonPieces(b);
    }

    // A Planck polygon for one convex piece, or null for a sliver Planck cannot build:
    // it welds corners closer than linearSlop / 2 and swaps a piece left with fewer
    // than three for a 2 m box. Cut outlines can leave such slivers along an edge.
    function planckPolygon(piece) {
      let area = 0;
      piece.forEach((p, i) => { const q = piece[(i + 1) % piece.length]; area += (p.x * q.y - q.x * p.y) / 2; });
      const shape = new pl.Polygon(piece.map((p) => pl.Vec2(p.x, p.y)));
      const md = { mass: 0, center: pl.Vec2(0, 0), I: 0 };
      shape.computeMass(md, 1);
      return Math.abs(md.mass - Math.abs(area)) <= 0.01 * Math.abs(area) + 1e-9 ? shape : null;
    }

    // The pieces a crushed outline collides with, or null if Planck cannot build any: it fails on
    // some with nearly straight corners.
    function dentedPieces(paths) {
      try {
        const pieces = collisionPieces({ kind: 'custom', paths }, true).map(planckPolygon).filter(Boolean);
        return pieces.length ? pieces : null;
      } catch (err) { return null; }
    }

    function fixtureFor(pb, b) {
      const density = b.mass / Math.max(S.area(b), 1e-9);
      const opts = { density, friction: b.friction, restitution: bounceOf(b), userData: { mus: staticOf(b) } };
      if (S.isGearWheel(scene, b)) opts.filterGroupIndex = GEAR_GROUP;
      const dented = b.dents ? dentedPieces(b.dents.paths) : null;
      if (dented) {
        dented.forEach((shape) => pb.createFixture(shape, opts));
        setTrueMass(pb, b);
        return pb.getFixtureList();
      }
      if (b.kind === 'ball') { const f = pb.createFixture(new pl.Circle(b.r), opts); setTrueMass(pb, b); return f; }
      // A custom shape is one rigid body made of its convex pieces. They collide slightly
      // inset, so that with Box2D's skin the object rests exactly on its drawn outline.
      collisionPieces(b).map(planckPolygon).filter(Boolean).forEach((shape) => pb.createFixture(shape, opts));
      setTrueMass(pb, b);
      return pb.getFixtureList();
    }

    // Mass, center and rotational inertia of the shape as drawn, not of the inset pieces. A
    // ball's inertia is that of the disk, solid sphere or hollow sphere it stands for.
    function setTrueMass(pb, b) {
      if (b.fixed) return;
      if (b.kind === 'ball') {
        const k = S.BALL_INERTIA[b.inertia] || S.BALL_INERTIA.disk;
        pb.setMassData({ mass: b.mass, center: pl.Vec2(0, 0), I: k * b.mass * b.r * b.r });
        return;
      }
      // Added up over triangles from the origin; Planck's own sum loses the corners it welds.
      let area = 0, cx = 0, cy = 0, J = 0;
      polygonPieces(b).forEach((piece) => piece.forEach((p, i) => {
        const q = piece[(i + 1) % piece.length], c = p.x * q.y - q.x * p.y;
        area += c / 2; cx += c * (p.x + q.x) / 6; cy += c * (p.y + q.y) / 6;
        J += c * (p.x * p.x + p.x * q.x + q.x * q.x + p.y * p.y + p.y * q.y + q.y * q.y) / 12;
      }));
      if (!(area !== 0)) return;
      pb.setMassData({ mass: b.mass, center: pl.Vec2(cx / area, cy / area), I: J * b.mass / area });
    }

    // Planck integrates linear damping implicitly: v /= 1 + h*c/m. This
    // implements linear drag without reversing velocity at high damping/low mass.
    // In a viscous fluid (Stokes drag) a spinning object also feels the torque 8πηr³ω, which
    // is (4/3)r² times its Stokes coefficient 6πηr; Planck applies it implicitly too.
    function setViscousDamping(pb, radius, b = null, share = 1) {
      const d = S.dragCoefficients(scene, b, radius);
      const c = d.linear / share;
      pb.setLinearDamping(pb.isStatic() ? 0 : c / pb.getMass());
      const invI = pb.isStatic() || !b ? 0 : invInertiaOf(pb);
      pb.setAngularDamping(d.stokes && invI > 0 ? (4 / 3) * radius * radius * d.linear * invI : 0);
    }
    const dragRadius = (b) => b.kind === 'ball' ? b.r : Math.sqrt(S.area(b) / Math.PI);

    scene.bodies.forEach((b) => {
      const pb = world.createBody({
        type: b.fixed ? 'static' : 'dynamic',
        position: pl.Vec2(b.x, b.y),
        angle: b.angle,
        fixedRotation: !!b.lockRotation,
        bullet: !b.fixed && b.kind === 'ball',
        linearVelocity: b.fixed ? pl.Vec2(0, 0) : pl.Vec2(b.vx, b.vy),
        angularVelocity: b.fixed || b.lockRotation ? 0 : b.omega
      });
      fixtureFor(pb, b);
      setViscousDamping(pb, dragRadius(b), b);
      pb.setUserData(b.id);
      bodies.set(b.id, pb);
    });
    // Crushable objects (see Crushing): planck body → { b, force, whole, paths, depth, energy }.
    const crushables = new Map();
    scene.bodies.filter(isCrushable).forEach((b) => {
      const whole = PPM.shapes.localOutline({ ...b, dents: null });
      crushables.set(bodies.get(b.id), { b, force: b.crushForce, whole, ...(b.dents || { paths: whole, depth: 0, energy: 0 }), Jx: 0, Jy: 0 });
    });

    const bodyFor = (id) => (id ? bodies.get(id) : ground);
    const isStatic = (pb) => !pb || pb === ground || pb.isStatic();

    // Solid rods and ropes: real bodies with mass that other objects collide with.
    const solids = new Map(); // link id → { segs, seg, endJoint }
    const swingJoints = []; // hinges and glue whose swings keep their energy (keepSwingSpeeds)
    const solidRopes = []; // each solid rope's pins, solved together (see Solid ropes)
    let solidRods = 0;
    let solidGroup = 0;
    // n + 1 points along a rope of length L, L/n apart: straight when it cannot sag, else hanging.
    function pathPoints(pa, pb, L, n) {
      const dx = pb.x - pa.x, dy = pb.y - pa.y, d = Math.hypot(dx, dy);
      if (d >= L) return Array.from({ length: n + 1 }, (_, i) => ({ x: pa.x + (dx / d) * (L * i) / n, y: pa.y + (dy / d) * (L * i) / n }));
      if (d > 0.99 * L) return arcPoints(pa, pb, L, n);
      // A parabola as long as the rope. Between ends nearly above each other its two sides would
      // lie on one line, where no link could turn to fit, so there it opens into a narrow loop.
      const open = Math.max(0, 1 - Math.abs(dx) / (3 * L / n)) * (dx < 0 ? 1 : -1), M = 400;
      const along = (sag) => {
        const w = open * Math.min(sag / 2, L / n), pts = [{ x: pa.x, y: pa.y }], acc = [0];
        for (let i = 1; i <= M; i++) {
          const t = i / M, q = { x: pa.x + dx * t + w * Math.sin(2 * Math.PI * t), y: pa.y + dy * t - 4 * sag * t * (1 - t) };
          acc.push(acc[i - 1] + Math.hypot(q.x - pts[i - 1].x, q.y - pts[i - 1].y)); pts.push(q);
        }
        return { pts, acc };
      };
      let lo = 0, hi = L;
      for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (along(mid).acc[M] < L) lo = mid; else hi = mid; }
      const { pts, acc } = along(hi);
      return Array.from({ length: n + 1 }, (_, i) => {
        const target = (acc[M] * i) / n;
        let k = 1;
        while (k < M && acc[k] < target) k++;
        const f = (target - acc[k - 1]) / (acc[k] - acc[k - 1] || 1);
        return { x: pts[k - 1].x + (pts[k].x - pts[k - 1].x) * f, y: pts[k - 1].y + (pts[k].y - pts[k - 1].y) * f };
      });
    }
    // The same along a circular arc bowed downward, whose links fit exactly: each turns by the
    // same angle from the last, and n of them reach sin(n·turn/2) / sin(turn/2) links far.
    function arcPoints(pa, pb, L, n) {
      const dx = pb.x - pa.x, dy = pb.y - pa.y, reach = Math.hypot(dx, dy) * n / L;
      let lo = 0, hi = 2 * Math.PI / n;
      for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (Math.sin(n * mid / 2) / Math.sin(mid / 2) > reach) lo = mid; else hi = mid; }
      const turn = dx < 0 ? -lo : lo, pts = [{ x: pa.x, y: pa.y }];
      for (let i = 0; i < n; i++) {
        const angle = Math.atan2(dy, dx) + turn * (i - (n - 1) / 2), p = pts[i];
        pts.push({ x: p.x + (L / n) * Math.cos(angle), y: p.y + (L / n) * Math.sin(angle) });
      }
      return pts;
    }
    // A solid rope's stored start (l.start, see ropeStates), if its length, its ends and their
    // motion are still as they were then. Moving the whole rope with its ends keeps it.
    function ropeStart(l, n, pa, pb, va, vb) {
      const s = l.start, now = [l.length, pb.x - pa.x, pb.y - pa.y, va.x, va.y, vb.x, vb.y];
      return s && s.segs.length === n && now.every((v, i) => Math.abs(v - s.ends[i]) < 1e-6) ? s.segs : null;
    }
    function ropeStates() {
      const out = {};
      scene.links.forEach((l) => {
        const solid = l.kind === 'rope' && solids.get(l.id);
        if (!solid) return;
        const pa = anchorWorld(l.a, l.la), pb = anchorWorld(l.b, l.lb), va = pointVelocity(l.a, pa), vb = pointVelocity(l.b, pb);
        out[l.id] = {
          ends: [l.length, pb.x - pa.x, pb.y - pa.y, va.x, va.y, vb.x, vb.y],
          segs: solid.segs.map((pb) => { const c = pb.getPosition(), v = pb.getLinearVelocity(); return [c.x - pa.x, c.y - pa.y, pb.getAngle(), v.x, v.y, pb.getAngularVelocity()]; })
        };
      });
      return out;
    }
    function buildSolid(l, A, B) {
      const pa = anchorWorld(l.a, l.la);
      const pb = anchorWorld(l.b, l.lb);
      const rope = l.kind === 'rope';
      const n = rope ? Math.max(3, Math.min(80, Math.round(l.length / 0.12))) : 1;
      const seg = l.length / n;
      const th = rope ? 0.03 : 0.06;
      const mass = l.mass > 0 ? l.mass : S.defaultSolidMass(l);
      const pts = rope ? pathPoints(pa, pb, l.length, n) : (() => {
        const d = Math.hypot(pb.x - pa.x, pb.y - pa.y) || 1;
        return [pa, { x: pa.x + ((pb.x - pa.x) / d) * l.length, y: pa.y + ((pb.y - pa.y) / d) * l.length }];
      })();
      solidGroup -= 1;
      const segs = [];
      // It starts moving with the objects at its ends, as one rod turning with them would. A rope
      // that a run was edited in goes on from the shape and motion it had (see capture).
      const va = pointVelocity(l.a, pa), vb = pointVelocity(l.b, pb);
      const known = rope && ropeStart(l, n, pa, pb, va, vb);
      for (let i = 0; i < n; i++) {
        const p = pts[i];
        const q = pts[i + 1];
        const k = (i + 0.5) / n, dx = q.x - p.x, dy = q.y - p.y;
        const at = known ? known[i] : [(p.x + q.x) / 2 - pa.x, (p.y + q.y) / 2 - pa.y, Math.atan2(dy, dx), va.x + k * (vb.x - va.x), va.y + k * (vb.y - va.y), (dx * (vb.y - va.y) - dy * (vb.x - va.x)) / (n * (dx * dx + dy * dy))];
        const body = world.createBody({ type: 'dynamic', position: pl.Vec2(pa.x + at[0], pa.y + at[1]), angle: at[2], linearVelocity: pl.Vec2(at[3], at[4]), angularVelocity: at[5] });
        body.createFixture(new pl.Box(seg / 2, th / 2), { density: mass / n / (seg * th), friction: 0.4, restitution: 1, filterGroupIndex: solidGroup });
        // Share one connector's total drag across its segments, so changing the
        // rope discretization does not change the total resistance.
        setViscousDamping(body, Math.sqrt(l.length * th / Math.PI), null, n);
        segs.push(body);
      }
      const hinge = (X, Y, local) => world.createJoint(new pl.RevoluteJoint({ localAnchorA: pl.Vec2(local.ax, local.ay), localAnchorB: pl.Vec2(local.bx, local.by) }, X, Y));
      const pins = [hinge(A, segs[0], { ax: l.la.x, ay: l.la.y, bx: -seg / 2, by: 0 })];
      for (let i = 0; i < n - 1; i++) pins.push(hinge(segs[i], segs[i + 1], { ax: seg / 2, ay: 0, bx: -seg / 2, by: 0 }));
      pins.push(hinge(segs[n - 1], B, { ax: seg / 2, ay: 0, bx: l.lb.x, by: l.lb.y }));
      const endJoint = pins[0];
      const endJoints = [endJoint]; // every joint pulling on end a, to read the tension there
      // Every joint pulling on end b, with the sign that gives the force on b.
      const endJointsB = [{ j: pins[n], sign: 1 }];
      if (!rope) { swingJoints.push({ j: pins[0] }, { j: pins[n] }); solidRods++; }
      // Each joint of a rope can also be kept no farther from either end than the rope's length
      // between them (and the ends within the whole length). The pins alone do that while they
      // hold; these limits are made only while something presses on the rope (see noteRopes),
      // which would otherwise squeeze its links out of line and let a load sink through it.
      if (rope) {
        const specs = [];
        // The end objects still collide with each other, as they would on a real rope.
        if (!(isStatic(A) && isStatic(B))) specs.push({ X: A, a: l.la, Y: B, b: l.lb, max: l.length, side: 'ends' });
        for (let i = 1; i < n; i++) {
          specs.push({ X: A, a: l.la, Y: segs[i], b: { x: -seg / 2, y: 0 }, max: i * seg, side: 'a' });
          specs.push({ X: B, a: l.lb, Y: segs[i - 1], b: { x: seg / 2, y: 0 }, max: (n - i) * seg, side: 'b' });
        }
        solidRopes.push({ slack: !known && Math.hypot(pb.x - pa.x, pb.y - pa.y) < l.length ? () => arcPoints(pa, pb, l.length, n) : null, pins, specs, limits: [], pressedAt: -Infinity, A, B, length: l.length, segs, endJoints, endJointsB });
        // The segments pass through the objects at the rope's ends, which would otherwise catch
        // on the links next to the one they are tied to.
        const own = new Set(segs);
        segs.forEach((pb) => { pb.shouldCollide = function shouldCollide(that) { return that !== A && that !== B && pl.Body.prototype.shouldCollide.call(this, that); }; });
        [A, B].forEach((end) => {
          const before = end.shouldCollide;
          end.shouldCollide = function shouldCollide(that) { return !own.has(that) && before.call(this, that); };
        });
      }
      solids.set(l.id, { segs, seg, endJoint, endJoints, endJointsB });
    }

    // ---------- Pulleys ----------
    // An ideal fixed pulley: a massless, inextensible rope over a frictionless wheel (see
    // S.pulleyGeometry). Planck's pulley joint holds lengthA + lengthB constant both ways, like a
    // rod, so its solver steps are replaced here with a rope's: the rope can only pull, it goes
    // slack when the ends come closer, and a slack rope is caught in the step it would overshoot
    // its length (as Box2D's rope joint does), so going taut needs no manual velocity changes.
    // Straight parts end at the wheel's tangent points, which slide round the wheel as the ends
    // move; the wrap round the wheel counts in the length. The wheel itself is a fixed solid
    // circle, so an object hauled up stops against it.
    const pulleys = new Map(); // link id → { joint, wind, turn, L, lambda, ua, ub }
    function buildPulley(l, A, B) {
      const c = { x: l.px, y: l.py };
      world.createBody({ position: pl.Vec2(c.x, c.y) }).createFixture(new pl.Circle(l.r), { friction: 0.4, restitution: 1 });
      if (isStatic(A) && isStatic(B)) return;
      const pa0 = anchorWorld(l.a, l.la), pb0 = anchorWorld(l.b, l.lb);
      const wind = S.pulleyWinding(c, pa0, pb0);
      const joint = new pl.PulleyJoint({
        collideConnected: true, ratio: 1, lengthA: 1, lengthB: 1,
        groundAnchorA: pl.Vec2(c.x, c.y), groundAnchorB: pl.Vec2(c.x, c.y),
        localAnchorA: pl.Vec2(l.la.x, l.la.y), localAnchorB: pl.Vec2(l.lb.x, l.lb.y)
      }, A, B);
      // lambda: the rope's tension impulse in the latest step (never negative).
      // turn: the wrap angle, followed continuously from step to step (see S.pulleyGeometry).
      const st = { joint, wind, turn: S.pulleyGeometry(c, l.r, pa0, pb0, wind).turn, L: l.length, lambda: 0, after: 0, ua: { x: 0, y: 0 }, ub: { x: 0, y: 0 }, C: 0 };
      const ends = [
        { body: joint.m_bodyA, local: joint.m_localAnchorA },
        { body: joint.m_bodyB, local: joint.m_localAnchorB }
      ];
      // An end's lever arm from its body's center of mass, and its world point, at a solver pose.
      const arm = (e, pos) => {
        const lc = e.body.m_sweep.localCenter;
        const cs = Math.cos(pos.a), sn = Math.sin(pos.a);
        const lx = e.local.x - lc.x, ly = e.local.y - lc.y;
        const rx = cs * lx - sn * ly, ry = sn * lx + cs * ly;
        return { rx, ry, p: { x: pos.c.x + rx, y: pos.c.y + ry } };
      };
      const cross = (r, u) => r.rx * u.y - r.ry * u.x;
      // Pull each end toward its tangent point with impulse P (applied as −P·u at the end).
      const pull = (P, rA, rB) => {
        [[ends[0], rA, st.ua], [ends[1], rB, st.ub]].forEach(([e, r, u]) => {
          const b = e.body;
          if (!(b.m_invMass > 0) && !(b.m_invI > 0)) return;
          const v = b.c_velocity;
          v.v.x -= b.m_invMass * P * u.x; v.v.y -= b.m_invMass * P * u.y;
          v.w -= b.m_invI * P * cross(r, u);
        });
      };
      const effMass = (rA, rB, ua, ub) => {
        const a = ends[0].body, b = ends[1].body;
        const k = a.m_invMass + a.m_invI * cross(rA, ua) ** 2 + b.m_invMass + b.m_invI * cross(rB, ub) ** 2;
        return k > 0 ? 1 / k : 0;
      };
      let rA = null, rB = null, mass = 0;
      joint.initVelocityConstraints = function initVelocityConstraints(step) {
        rA = arm(ends[0], ends[0].body.c_position);
        rB = arm(ends[1], ends[1].body.c_position);
        const g = S.pulleyGeometry(c, l.r, rA.p, rB.p, wind, st.turn);
        st.turn = g.turn;
        st.ua = g.ua; st.ub = g.ub; st.C = g.total - st.L;
        mass = effMass(rA, rB, g.ua, g.ub);
        if (step.warmStarting) { st.lambda *= step.dtRatio; pull(st.lambda, rA, rB); } else st.lambda = 0;
      };
      joint.solveVelocityConstraints = function solveVelocityConstraints(step) {
        const a = ends[0].body.c_velocity, b = ends[1].body.c_velocity;
        // Rate at which the rope's path lengthens.
        let Cdot = (a.v.x - a.w * rA.ry) * st.ua.x + (a.v.y + a.w * rA.rx) * st.ua.y
          + (b.v.x - b.w * rB.ry) * st.ub.x + (b.v.y + b.w * rB.rx) * st.ub.y;
        if (st.C < 0) Cdot += step.inv_dt * st.C; // slack: free to close the gap this step
        const old = st.lambda;
        st.lambda = Math.max(0, old + mass * Cdot);
        pull(st.lambda - old, rA, rB);
      };
      joint.solvePositionConstraints = function solvePositionConstraints() {
        const pa = ends[0].body.c_position, pb = ends[1].body.c_position;
        const qa = arm(ends[0], pa), qb = arm(ends[1], pb);
        const g = S.pulleyGeometry(c, l.r, qa.p, qb.p, wind, st.turn);
        const C = g.total - st.L;
        // Only an overlong rope is corrected; a slack one is left alone.
        const P = effMass(qa, qb, g.ua, g.ub) * Math.min(Math.max(C, 0), pl.Settings.maxLinearCorrection);
        if (P > 0) {
          [[ends[0], qa, g.ua, pa], [ends[1], qb, g.ub, pb]].forEach(([e, r, u, pos]) => {
            const b = e.body;
            pos.c.x -= b.m_invMass * P * u.x; pos.c.y -= b.m_invMass * P * u.y;
            pos.a -= b.m_invI * P * cross(r, u);
          });
        }
        return C < pl.Settings.linearSlop;
      };
      // Planck reports the force on body B.
      joint.getReactionForce = (inv) => pl.Vec2(-(st.lambda + st.after) * inv * st.ub.x, -(st.lambda + st.after) * inv * st.ub.y);
      joint.getReactionTorque = () => 0;
      joints.set(l.id, world.createJoint(joint));
      pulleys.set(l.id, st);
    }

    // ---------- Free motors ----------
    // A motor on one object alone, pinned to nothing: as if its casing were a heavy mass inside
    // the object, it holds the object's spin at the motor speed with up to its maximum torque,
    // and the object moves freely. The object's starting spin is the motor speed (the editor
    // stores it, S.setFreeMotorSpin), like a motorized wheel released already turning, so no
    // spin appears from nothing in mid-air, and a new start keeps the spin it had. A one-body angular
    // constraint (on a motor joint whose own solver is replaced), so it acts within the same
    // solver passes as contacts and friction.
    function buildFreeMotor(l) {
      const A = bodies.get(l.a);
      if (!A || !A.isDynamic()) return;
      const st = { speed: l.speed || 0, torque: l.torque || 0, impulse: 0 };
      A.setSleepingAllowed(false);
      const joint = new pl.MotorJoint({ maxForce: 0, maxTorque: 0, collideConnected: true }, ground, A);
      joint.initVelocityConstraints = function initVelocityConstraints(step) {
        if (step.warmStarting) { st.impulse *= step.dtRatio; A.c_velocity.w += A.m_invI * st.impulse; } else st.impulse = 0;
      };
      joint.solveVelocityConstraints = function solveVelocityConstraints(step) {
        const invI = A.m_invI;
        if (!(invI > 0)) return; // Lock rotation: nothing to turn
        const max = st.torque * step.dt;
        const old = st.impulse;
        st.impulse = Math.min(max, Math.max(-max, old - (A.c_velocity.w - st.speed) / invI));
        A.c_velocity.w += invI * (st.impulse - old);
      };
      joint.solvePositionConstraints = () => true;
      joint.getReactionForce = () => pl.Vec2(0, 0);
      joint.getReactionTorque = (inv) => st.impulse * inv;
      joint.getMotorTorque = (inv) => st.impulse * inv;
      joint.getJointSpeed = () => A.getAngularVelocity();
      joint.enableMotor = () => {};
      joint.setMotorSpeed = (v) => { st.speed = v; };
      joint.setMaxMotorTorque = (t) => { st.torque = t; };
      joints.set(l.id, world.createJoint(joint));
    }

    // ---------- Joined pairs ----------
    // A spring joined to another connector at a massless point acts with it as one connector
    // between the two outer ends (S.pairGeometry). Both parts carry one pull, applied as a
    // force before each step like a spring's, read from the scene each step so live changes
    // apply. A pulley pair keeps its winding and follows its wrap angle from step to step.
    const pairs = new Map(); // link id of either part → pair state
    // What overstretching has done to each spring so far (see wornOf in scene.js).
    const worn = new Map();
    scene.links.forEach((l) => { if (l.kind === 'spring' && l.worn) worn.set(l.id, { ...l.worn }); });
    const snapped = (l) => !!(worn.get(l.id) || {}).snapped;
    scene.links.forEach((l) => {
      if (pairs.has(l.id)) return;
      const pair = S.joinPair(scene, l);
      if (!pair) return;
      const sf = pair.se === 'a' ? 'b' : 'a', of = pair.oe === 'a' ? 'b' : 'a';
      const st = { pair, sEnd: { id: pair.spring[sf], local: pair.spring['l' + sf] }, oEnd: { id: pair.other[of], local: pair.other['l' + of] }, tension: 0, wind: undefined, turn: undefined };
      if (pair.other.kind === 'pulley') {
        const g = S.pairGeometry(scene, pair, null);
        st.wind = g.wind; st.turn = g.turn;
        world.createBody({ position: pl.Vec2(pair.other.px, pair.other.py) }).createFixture(new pl.Circle(pair.other.r), { friction: 0.4, restitution: 1 });
      }
      pairs.set(pair.spring.id, st);
      pairs.set(pair.other.id, st);
    });

    scene.links.forEach((l) => {
      if (pairs.has(l.id)) return;
      if (l.free) { buildFreeMotor(l); return; }
      const A = bodyFor(l.a);
      const B = bodyFor(l.b);
      if (!A || !B) return;
      if (l.kind === 'pulley') { buildPulley(l, A, B); return; }
      // A solid rod or rope matters even between two fixed things: objects land on it.
      if ((l.kind === 'rod' || l.kind === 'rope') && l.solid) { buildSolid(l, A, B); return; }
      if (isStatic(A) && isStatic(B)) return;
      let joint = null;
      // A link end on the world stores a world point, which is also the ground's local point.
      // Objects joined by a rod or rope still collide; only hinges and glue let parts overlap.
      if (l.kind === 'rod') {
        joint = new pl.DistanceJoint({ localAnchorA: pl.Vec2(l.la.x, l.la.y), localAnchorB: pl.Vec2(l.lb.x, l.lb.y), length: l.length, frequencyHz: 0, dampingRatio: 0, collideConnected: true }, A, B);
      } else if (l.kind === 'rope') {
        joint = new pl.RopeJoint({ localAnchorA: pl.Vec2(l.la.x, l.la.y), localAnchorB: pl.Vec2(l.lb.x, l.lb.y), maxLength: l.length, collideConnected: true }, A, B);
      } else if (l.kind === 'hinge' || l.kind === 'weld') {
        // The joint point is where link end a sits; bodyA is the base (b), bodyB the part on top (a),
        // so a positive motor speed turns part a counterclockwise relative to its base.
        const p = S.endPoint(scene, l.a, l.la);
        if (l.kind === 'hinge') {
          joint = new pl.RevoluteJoint({ enableMotor: !!l.motor, motorSpeed: l.speed || 0, maxMotorTorque: l.torque || 0 }, B, A, pl.Vec2(p.x, p.y));
        } else {
          joint = new pl.WeldJoint({ frequencyHz: 0, dampingRatio: 0 }, B, A, pl.Vec2(p.x, p.y));
        }
      }
      if (joint) joints.set(l.id, world.createJoint(joint));
      if (joint && (l.kind === 'hinge' || l.kind === 'weld')) swingJoints.push({ j: joint, weld: l.kind === 'weld' });
    });

    // Gears, once every axle exists. Planck's gear joint keeps θ_a + ratio·θ_b constant, with
    // each angle measured from its axle joint's body A to its body B. A wheel can be either
    // body of its axle, so each side's sign s turns that back into the wheel's own angle.
    const gears = new Map(); // link id → { joint, sa, sb, ratio, A, B }
    scene.links.forEach((l) => {
      if (l.kind !== 'gear' || S.gearProblem(scene, l)) return;
      const A = S.bodyById(scene, l.a), B = S.bodyById(scene, l.b);
      const ja = joints.get(S.gearAxles(scene, A)[0].link.id), jb = joints.get(S.gearAxles(scene, B)[0].link.id);
      const wa = bodies.get(l.a), wb = bodies.get(l.b);
      if (!ja || !jb || !wa || !wb) return;
      const sa = ja.getBodyB() === wa ? 1 : -1, sb = jb.getBodyB() === wb ? 1 : -1;
      const na = S.ringTeeth(A, l.ra), nb = S.ringTeeth(B, l.rb);
      const ratio = (nb / na) * sa * sb;
      const joint = world.createJoint(new pl.GearJoint({ collideConnected: false }, wa, wb, ja, jb, ratio));
      solveGearByBody(joint);
      gears.set(l.id, { joint, sa, sb, ratio, na, nb, ja, jb, wa, wb });
      joints.set(l.id, joint);
    });
    // Planck's gear joint treats its four bodies (each wheel and each axle's base) as four. When
    // both axles sit on one moving body, as on a chassis, that body appears twice: Planck then
    // writes its angular velocity twice, losing one update, and miscounts its inertia, so the
    // chassis gains angular momentum from nowhere. These replacements solve the same constraint,
    // θA − θC + ratio(θB − θD) = constant, with each distinct body counted once.
    function solveGearByBody(joint) {
      const r = joint.m_ratio;
      // Each distinct body with its total weight in the constraint.
      const terms = () => {
        const out = [];
        [[joint.m_bodyA, 1], [joint.m_bodyC, -1], [joint.m_bodyB, r], [joint.m_bodyD, -r]].forEach(([body, w]) => {
          const t = out.find((x) => x.body === body);
          if (t) t.w += w; else out.push({ body, w });
        });
        return out.filter((t) => Math.abs(t.w) > 1e-12);
      };
      const massOf = (list) => { const k = list.reduce((sum, t) => sum + t.body.m_invI * t.w * t.w, 0); return k > 0 ? 1 / k : 0; };
      joint.initVelocityConstraints = function initVelocityConstraints(step) {
        joint.m_JwA = 1; // getReactionTorque reports m_impulse × m_JwA: the torque on body A
        joint.gearTerms = terms();
        joint.m_mass = massOf(joint.gearTerms);
        if (step.warmStarting) joint.gearTerms.forEach((t) => { t.body.c_velocity.w += t.body.m_invI * t.w * joint.m_impulse; });
        else joint.m_impulse = 0;
      };
      joint.solveVelocityConstraints = function solveVelocityConstraints() {
        const list = joint.gearTerms;
        const cdot = list.reduce((sum, t) => sum + t.w * t.body.c_velocity.w, 0);
        const impulse = -joint.m_mass * cdot;
        joint.m_impulse += impulse;
        list.forEach((t) => { t.body.c_velocity.w += t.body.m_invI * t.w * impulse; });
      };
      joint.solvePositionConstraints = function solvePositionConstraints() {
        const list = joint.gearTerms;
        const a = (body) => body.c_position.a;
        const C = (a(joint.m_bodyA) - a(joint.m_bodyC) - joint.m_referenceAngleA) + r * (a(joint.m_bodyB) - a(joint.m_bodyD) - joint.m_referenceAngleB) - joint.m_constant;
        const impulse = -massOf(list) * C;
        list.forEach((t) => { t.body.c_position.a += t.body.m_invI * t.w * impulse; });
        return true;
      };
      // It only turns its bodies. Planck works the force out from what its own solver leaves.
      joint.getReactionForce = () => pl.Vec2(0, 0);
    }

    // The torques a gear puts on its wheels (counterclockwise positive) and the force between
    // its teeth on wheel a, applied where the rings touch; wheel b feels the opposite force.
    function gearForces(id) {
      const g = gears.get(id);
      const l = S.linkById(scene, id);
      if (!g || !l || !(sim.t > 0)) return null;
      // Planck reports the torque on the gear's body A: wheel a, or its base when sa is −1.
      const T = jointTorque(g.joint);
      const ta = g.sa * T;
      const tb = (g.nb / g.na) * ta;
      const pa = g.wa.getPosition(), pb = g.wb.getPosition();
      const dx = pb.x - pa.x, dy = pb.y - pa.y;
      const d = Math.hypot(dx, dy) || 1;
      const u = { x: dx / d, y: dy / d };
      const ra = S.gearRadius(g.na);
      const F = ta / ra; // along u rotated a quarter turn counterclockwise
      return { ta, tb, force: Math.abs(F), fa: { x: -u.y * F, y: u.x * F }, point: { x: pa.x + u.x * ra, y: pa.y + u.y * ra } };
    }

    const sim = {
      world, ground, bodies, joints, scene,
      t: 0,
      acc: 0,
      h: BASE_STEP,
      lastH: BASE_STEP,
      grabJoint: null,
      floorFixture
    };

    // The step is short enough to keep the stiffest spring accurate: ω·h ≤ 0.05.
    function chooseStep() {
      let h = BASE_STEP;
      new Set(pairs.values()).forEach((st) => {
        const g = pairNow(st);
        const inv = invMass(st.sEnd.id) + invMass(st.oEnd.id);
        if (inv <= 0) return;
        h = Math.min(h, 0.05 / Math.sqrt(g.k * inv));
        const c = st.pair.other.kind === 'spring' ? 0 : st.pair.spring.damping;
        if (c > 0) h = Math.min(h, 0.5 / (c * inv));
      });
      scene.links.forEach((l) => {
        if (l.kind !== 'spring' || pairs.has(l.id)) return;
        const inv = invMass(l.a) + invMass(l.b);
        if (inv <= 0) return;
        const omega = Math.sqrt(l.k * inv);
        h = Math.min(h, 0.05 / omega);
        if (l.damping > 0) h = Math.min(h, 0.5 / (l.damping * inv));
      });
      if (crushables.size) h = Math.min(h, CRUSH_STEP);
      sim.h = Math.max(MIN_STEP, h);
    }
    function invMass(id) {
      if (!id) return 0;
      const pb = bodies.get(id);
      return pb && !pb.isStatic() && pb.getMass() > 0 ? 1 / pb.getMass() : 0;
    }
    sim.chooseStep = chooseStep;
    sim.wornOf = (id) => worn.get(id);
    chooseStep();

    function anchorWorld(id, local) {
      const pb = bodyFor(id);
      if (!pb && id && pairs.has(id)) { const n = pairNow(pairs.get(id)).node; return pl.Vec2(n.x, n.y); }
      if (!pb || pb === ground) return pl.Vec2(local.x, local.y);
      return pb.getWorldPoint(pl.Vec2(local.x, local.y));
    }
    function pointVelocity(id, p) {
      const pb = bodyFor(id);
      if (!pb || pb === ground) return pl.Vec2(0, 0);
      return pb.getLinearVelocityFromWorldPoint(p);
    }
    // Current object poses, with each pulley pair's winding and turn, for S.pairGeometry.
    function livePose(b) {
      const pb = bodies.get(b.id);
      if (!pb) return b;
      const p = pb.getPosition();
      return { x: p.x, y: p.y, angle: pb.getAngle() };
    }
    livePose.spring = (l) => worn.get(l.id);
    livePose.pulley = (id) => { const st = pairs.get(id); return st && st.pair.other.id === id ? { wind: st.wind, turn: st.turn } : null; };
    function pairNow(st) {
      return S.pairGeometry(scene, st.pair, livePose, st.wind, st.turn);
    }
    // The pair's pull now, with damping: c × (rate of stretch) while taut. A rope or pulley
    // pair only pulls; two springs have no damping (a massless join cannot share it exactly).
    function pairRate(st, g) {
      const vs = pointVelocity(st.sEnd.id, g.ps), vo = pointVelocity(st.oEnd.id, g.po);
      return -(g.pullS.x * vs.x + g.pullS.y * vs.y + g.pullO.x * vo.x + g.pullO.y * vo.y);
    }
    function pairTension(st, g) {
      const s = st.pair.spring, kind = st.pair.other.kind;
      if (kind === 'spring') return g.tension;
      if (!g.taut) return 0;
      const T = s.k * g.X + s.damping * pairRate(st, g);
      return kind === 'rod' ? T : Math.max(0, T);
    }

    // ---------- Overstretched springs ----------
    // Springs that carry one pull (a spring, or both of a joined pair) and are together of
    // stiffness k would now pull with T, damping aside. Those pulled beyond their limits give way
    // until the pull and every limit agree: the pull that leaves, and each one's added permanent
    // stretch. The limit rises with the permanent stretch, so a spring let go and pulled again
    // holds up to the force it last reached, and it never rises past the first breaking force.
    const limitOf = (l) => l.elasticLimit + S.hardening(l) * (worn.get(l.id) || { set: 0 }).set;
    const strengthOf = (springs) => Math.min(...springs.filter(S.canOverstretch).map((l) => l.breakForce));
    function giveWay(springs, k, T) {
      const most = strengthOf(springs), gave = new Map();
      if (!(T > Math.min(most, ...springs.filter(S.canOverstretch).map(limitOf)))) return { T, gave, snaps: false };
      let sum = T, share = 1, pull = T;
      springs.filter(S.canOverstretch).map((l) => ({ l, H: S.hardening(l), Y: limitOf(l) })).sort((p, q) => p.Y - q.Y).forEach((q) => {
        if (pull <= q.Y) return;
        gave.set(q.l, q);
        sum += (k * q.Y) / q.H; share += k / q.H; pull = sum / share;
      });
      const snaps = pull >= most;
      pull = Math.min(pull, most);
      gave.forEach((q, l) => { const set = Math.max(0, pull - q.Y) / q.H; gave.set(l, { set, energy: (set * (q.Y + Math.max(q.Y, pull))) / 2 }); });
      return { T: pull, gave, snaps };
    }
    // The same for the pull of a spring too stiff for its step (see applySpring): the limit it
    // meets first, and the stiffness beyond it.
    function limitFor(springs, k) {
      const first = springs.filter(S.canOverstretch).sort((p, q) => limitOf(p) - limitOf(q))[0];
      return first ? { Y: limitOf(first), k: 1 / (1 / k + 1 / S.hardening(first)) } : null;
    }
    const pairSprings = (st) => (st.pair.other.kind === 'spring' ? [st.pair.spring, st.pair.other] : [st.pair.spring]);
    function overstretch() {
      const wear = (l) => { if (!worn.has(l.id)) worn.set(l.id, { set: 0, energy: 0, snapped: false, a: 0, b: 0 }); return worn.get(l.id); };
      // ends: the direction of the pull on each spring's end a and end b, with the object it is on.
      const apply = (springs, k, T, endsOf) => {
        const { T: pull, gave, snaps } = giveWay(springs, k, T);
        gave.forEach(({ set, energy }, l) => { if (set > 0) { const w = wear(l); w.set += set; w.energy += energy; } });
        if (!snaps) return;
        const l = springs.filter(S.canOverstretch).sort((p, q) => p.breakForce - q.breakForce)[0], w = wear(l);
        // It lets go of all the elastic energy, which no object gets.
        w.snapped = true;
        w.energy += (pull * pull) / (2 * k);
        w.pull = pull; w.since = 0; // its pieces spring back (see recoil in scene.js)
        endsOf(l).forEach(([end, id, u]) => { const pb = bodyFor(id); w[end] = Math.atan2(u.y, u.x) - (pb ? pb.getAngle() : 0); });
      };
      new Set(pairs.values()).forEach((st) => {
        const springs = pairSprings(st);
        if (!springs.some(S.canOverstretch)) return;
        const g = pairNow(st);
        if (g.broken || !g.taut) return;
        apply(springs, g.k, g.k * g.X, (l) => {
          const first = l === st.pair.spring, joined = first ? st.pair.se : st.pair.oe;
          const own = [first ? st.sEnd.id : st.oEnd.id, first ? g.pullS : g.pullO], other = [first ? st.oEnd.id : st.sEnd.id, first ? g.pullO : g.pullS];
          return ['a', 'b'].map((end) => [end, ...(end === joined ? other : own)]);
        });
      });
      scene.links.forEach((l) => {
        if (pairs.has(l.id) || !S.canOverstretch(l) || snapped(l)) return;
        const s = springState(l);
        apply([l], l.k, l.k * s.stretch, () => [['a', l.a, { x: s.ux, y: s.uy }], ['b', l.b, { x: -s.ux, y: -s.uy }]]);
      });
    }

    // One member's reading: its own length, stretch and share of the energy.
    // How far back a joined pair's stretch is read (see stretchLag), and its tension there.
    function pairNowRead(st, g) {
      const two = st.pair.other.kind === 'spring', lag = stretchLag([[st.sEnd.id, g.ps, g.pullS], [st.oEnd.id, g.po, g.pullO]], g.k, two ? 0 : st.pair.spring.damping, pairRate(st, g));
      const T = g.taut ? pairTension(st, g) - (two ? g.k : st.pair.spring.k) * lag : 0;
      if (!g.taut) return { lag, tension: 0, gave: new Map() };
      // A pair still giving way has the permanent stretch of the moment it is read at.
      const elastic = g.k * (g.X - lag), now = giveWay(pairSprings(st), g.k, elastic);
      return { lag, tension: T + now.T - elastic, pull: now.T, gave: now.gave };
    }
    function pairReading(id) {
      const st = pairs.get(id);
      const g = pairNow(st);
      const l = S.linkById(scene, id);
      const isSpring = l === st.pair.spring;
      const { lag, tension: T, pull, gave } = pairNowRead(st, g);
      const node = g.node;
      const outer = isSpring ? g.ps : g.po;
      const length = Math.hypot(node.x - outer.x, node.y - outer.y);
      const ends = (isSpring ? st.pair.se : st.pair.oe) === 'a' ? { pa: node, pb: outer } : { pa: outer, pb: node };
      if (l.kind === 'spring') {
        // Two springs share the stretch, each in inverse proportion to its k.
        const own = isSpring ? g.extS : g.extO, part = st.pair.other.kind === 'spring' ? g.k / l.k : 1;
        const ext = !g.taut ? own : st.pair.other.kind === 'rope' || st.pair.other.kind === 'pulley' ? Math.max(0, own - lag) : own - part * lag;
        const w = worn.get(id) || { set: 0, energy: 0 };
        if (g.broken) return { length: l.rest + w.set, extension: w.set, tension: 0, EPE: 0, set: w.set, absorbed: w.energy, snapped: snapped(l), ...ends };
        const more = gave.get(l) || { set: 0, energy: 0 }, stretched = gave.size ? pull / l.k : ext;
        return { length: length + ext - own, extension: ext + w.set, tension: T, EPE: 0.5 * l.k * stretched * stretched, set: w.set + more.set, absorbed: w.energy + more.energy, snapped: false, ...ends };
      }
      if (l.kind === 'pulley') {
        const path = sim.pulleyPath(id);
        if (g.broken) return { length: path.total, slack: l.length, sideA: 0, sideB: 0, force: 0, pa: path.pa, pb: path.pb };
        return { length: path.total, slack: Math.max(0, -g.X), sideA: path.segA, sideB: path.segB, force: T, pa: path.pa, pb: path.pb };
      }
      return { length, force: T, ...ends };
    }

    function springState(l) {
      const pa = anchorWorld(l.a, l.la);
      const pb = anchorWorld(l.b, l.lb);
      const dx = pb.x - pa.x;
      const dy = pb.y - pa.y;
      const L = Math.hypot(dx, dy);
      const ux = L > 1e-9 ? dx / L : 0;
      const uy = L > 1e-9 ? dy / L : 1;
      const va = pointVelocity(l.a, pa);
      const vb = pointVelocity(l.b, pb);
      const rate = (vb.x - va.x) * ux + (vb.y - va.y) * uy;
      const ext = L - l.rest, stretch = ext - (worn.get(l.id) || { set: 0 }).set; // stretch: the elastic part
      return { pa, pb, L, ux, uy, rate, ext, stretch, tension: l.k * stretch + l.damping * rate };
    }

    // A spring as it is read: its state, with its length, extension and tension half a step back.
    function springNow(l) {
      const s = springState(l), w = worn.get(l.id) || { set: 0, energy: 0 };
      // Snapped, its two pieces lie at their natural length.
      if (w.snapped) return { ...s, L: l.rest + w.set, ext: w.set, tension: 0, EPE: 0, set: w.set, absorbed: w.energy, snapped: true };
      const u = { x: s.ux, y: s.uy }, lag = stretchLag([[l.a, s.pa, u], [l.b, s.pb, u]], l.k, l.damping, s.rate);
      // One still giving way has the permanent stretch of the moment it is read at.
      const elastic = l.k * (s.stretch - lag), { T, gave } = giveWay([l], l.k, elastic), more = gave.get(l) || { set: 0, energy: 0 };
      return { ...s, L: s.L - lag, ext: s.ext - lag, tension: s.tension - l.k * lag + T - elastic, EPE: (T * T) / (2 * l.k), set: w.set + more.set, absorbed: w.energy + more.energy, snapped: false };
    }

    const isImplicit = (k, damping, inv) => sim.h * damping * inv > 0.5 || sim.h * Math.sqrt(k * inv) > EXPLICIT_LIMIT;
    // As for gravitational energy (see energyLag), a spring's stretch is read half a step back from
    // the objects' last positions, or its energy would be out of step with their speeds and the total
    // would wobble by 2.5%. rate: how fast it stretches. ends: as for applySpring.
    function stretchLag(ends, k, damping, rate) {
      if (!(sim.t > 0)) return 0;
      let inv = 0;
      ends.forEach(([id, p, u]) => {
        const pb = bodyFor(id), c = pb.getWorldCenter();
        inv += invMassOf(pb) + ((p.x - c.x) * u.y - (p.y - c.y) * u.x) ** 2 * invInertiaOf(pb);
      });
      return isImplicit(k, damping, inv) ? 0 : 0.5 * sim.lastH * rate;
    }

    // If the minimum step cannot resolve a spring, solve its spring and damping
    // together as a backward-Euler impulse. Sequential impulses also keep multiple
    // heavily damped springs on one object from adding an unstable velocity kick.
    // limit: where it can overstretch, the elastic pull at which it gives way and its stiffness then.
    function applySpring(ends, k, ext, damping, tension, limit, pullOnly = false) {
      let inv = 0, rate = 0;
      ends.forEach(([id, p, u]) => {
        const pb = bodyFor(id);
        if (isStatic(pb)) return;
        const c = pb.getWorldCenter();
        const arm = (p.x - c.x) * u.y - (p.y - c.y) * u.x;
        inv += invMassOf(pb) + arm * arm * invInertiaOf(pb);
        const v = pb.getLinearVelocityFromWorldPoint(p);
        rate -= u.x * v.x + u.y * v.y;
      });
      const h = sim.h;
      const implicit = isImplicit(k, damping, inv);
      if (implicit) {
        tension = (k * ext + (damping + h * k) * rate) / (1 + h * (damping + h * k) * inv);
        if (limit && k * (ext + h * (rate - h * tension * inv)) > limit.Y) {
          const soft = limit.k;
          tension = (limit.Y + soft * (ext - limit.Y / k) + (damping + h * soft) * rate) / (1 + h * (damping + h * soft) * inv);
        }
        if (pullOnly) tension = Math.max(0, tension);
      }
      ends.forEach(([id, p, u]) => {
        const pb = bodyFor(id);
        if (isStatic(pb)) return;
        const force = pl.Vec2(tension * u.x, tension * u.y);
        if (implicit) pb.applyLinearImpulse(pl.Vec2(h * force.x, h * force.y), pl.Vec2(p.x, p.y), true);
        else pb.applyForce(force, pl.Vec2(p.x, p.y), true);
      });
    }

    function applyForces() {
      overstretch();
      new Set(pairs.values()).forEach((st) => {
        const g = pairNow(st);
        if (g.broken) { st.tension = 0; return; }
        if (st.pair.other.kind === 'pulley') { st.wind = g.wind; st.turn = g.turn; }
        const T = pairTension(st, g);
        st.tension = T;
        const kind = st.pair.other.kind;
        const damping = kind === 'spring' ? 0 : st.pair.spring.damping;
        if (kind === 'rod' || kind === 'spring' || g.taut) {
          applySpring([[st.sEnd.id, g.ps, g.pullS], [st.oEnd.id, g.po, g.pullO]], g.k, g.X, damping, T, limitFor(pairSprings(st), g.k), kind === 'rope' || kind === 'pulley');
        }
      });
      scene.links.forEach((l) => {
        if (l.kind !== 'spring' || pairs.has(l.id) || snapped(l)) return;
        const s = springState(l);
        applySpring([[l.a, s.pa, { x: s.ux, y: s.uy }], [l.b, s.pb, { x: -s.ux, y: -s.uy }]], l.k, s.stretch, l.damping, s.tension, limitFor([l], l.k));
      });
      scene.bodies.forEach((b) => {
        if (b.fixed) return;
        applyQuadraticDrag(bodies.get(b.id), S.dragCoefficients(scene, b).quadratic);
      });
      scene.links.forEach((l) => {
        const solid = solids.get(l.id);
        if (!solid) return;
        const k = S.dragCoefficients(scene, null).quadratic / solid.segs.length;
        solid.segs.forEach((pb) => applyQuadraticDrag(pb, k));
      });
    }

    function applyQuadraticDrag(pb, k) {
      if (!pb || !(k > 0)) return;
      const v = pb.getLinearVelocity();
      const speed = Math.hypot(v.x, v.y);
      if (speed < 1e-9) return;
      // The drag at the speed halfway through the step, gravity and the drag itself counted: the speed at its
      // start gave 0.2% too much at 30 m/s. It never turns an object back, however strong it is.
      const h = sim.h;
      const w = { x: v.x, y: v.y + 0.5 * h * world.getGravity().y * pb.getGravityScale() };
      const W = Math.hypot(w.x, w.y);
      if (W < 1e-9) return;
      const mid = 2 * W / (1 + Math.sqrt(1 + 2 * k * W * h / pb.getMass()));
      const force = { x: -k * mid * mid * w.x / W, y: -k * mid * mid * w.y / W };
      pb.applyForceToCenter(pl.Vec2(force.x, force.y), true);
      quadDrag.set(pb, force);
    }

    // ---------- Forces on each object, for force arrows ----------

    // Contact forces of the latest step: normal reaction and friction on body B of each contact
    // (body A feels the opposite), where it acts: at the center of pressure.
    const contactForces = new Map();
    const quadDrag = new Map(); // planck body → quadratic drag force of the latest step
    // A collision between rigid objects often lasts one step, far shorter than a frame, so its
    // arrows would rarely reach the screen. Each contact keeps its strongest force from when it
    // began, and force arrows go on showing a contact that has ended until IMPACT_HOLD after that.
    const IMPACT_HOLD = 0.15; // s of simulated time
    const recentContacts = new Map(); // planck contact (or impact or crushing pair, see Ball impacts and Crushing) → { f, start, peak, ended, last, touches, run, recent }
    // An object rolling or sliding along a surface built of many pieces makes a new contact with
    // each piece. Those are one contact to the eye, a run: its arrow moves with the object
    // instead of being left behind on every piece, and shows the mean force over RUN_MEAN,
    // because each corner between pieces gives a kick of one step.
    const RUN_MEAN = 1 / 30; // s of simulated time
    const RUN_REACH = 1.15; // × the distance from the object's center to its contact point
    const runs = new Set(); // { body, dx, dy, list: [{ t, h, nx, ny, tx, ty }] }, forces on body
    // Whether an object between two touches of a run still has a surface just beneath it: it may
    // hop a little at a corner between pieces, but past the end of the surface nothing presses on it.
    function overSurface({ body, dx, dy }) {
      const c = body.getWorldCenter();
      let found = false;
      world.rayCast(pl.Vec2(c.x, c.y), pl.Vec2(c.x + RUN_REACH * dx, c.y + RUN_REACH * dy), (fixture) => {
        if (fixture.getBody() === body || fixture.isSensor()) return -1; // look past it
        found = true;
        return 0;
      });
      return found;
    }
    const inMean = (q) => sim.t - q.t < RUN_MEAN - 1e-9;
    // How a contact meets one of its objects: the point from the object's center, the unit
    // normal toward the object, and the velocity of the other object there.
    function touchOf(f, pb) {
      if (f.impact || !pb.isDynamic()) return null;
      const c = pb.getWorldCenter(), sign = f.B === pb ? 1 : -1, other = f.B === pb ? f.A : f.B;
      const v = other.getLinearVelocityFromWorldPoint(pl.Vec2(f.x, f.y));
      return { pb, other, dx: f.x - c.x, dy: f.y - c.y, nx: sign * f.ux, ny: sign * f.uy, vx: v.x, vy: v.y };
    }
    const touchesOf = (f) => [touchOf(f, f.A), touchOf(f, f.B)].filter(Boolean);
    // The same part of an object meeting the next piece: a neighbor that faces within 15° of the
    // last one and does not move against it.
    const follows = (a, b) => a.pb === b.pb && a.other !== b.other && a.nx * b.nx + a.ny * b.ny > 0.966 &&
      Math.hypot(a.dx - b.dx, a.dy - b.dy) < 0.3 * Math.hypot(a.dx, a.dy) && Math.hypot(a.vx - b.vx, a.vy - b.vy) < 0.1;
    function sampleOf(f, pb, h, t) {
      const sign = f.B === pb ? 1 : -1;
      return { t, h, nx: sign * f.nx, ny: sign * f.ny, tx: sign * f.tx, ty: sign * f.ty };
    }
    // Continue the run of the contacts that this new one follows, or begin one with them. One
    // that began in the same step can only bring it into a run already going.
    function joinRun(r) {
      recentContacts.forEach((o, contact) => {
        if (o === r || o.start === r.start && !o.run) return;
        const pair = o.touches.flatMap((a) => r.touches.filter((b) => follows(a, b)))[0];
        if (!pair) return;
        // After a longer gap it is another bounce, with an arrow of its own.
        if (r.start - o.last < RUN_MEAN) {
          const run = o.run || r.run || { body: pair.pb, dx: 0, dy: 0, list: o.recent.map((q) => sampleOf(q.f, pair.pb, q.h, q.t)) };
          runs.add(run);
          if (r.run && r.run !== run) {
            const old = r.run;
            run.list.push(...old.list); runs.delete(old);
            recentContacts.forEach((x) => { if (x.run === old) x.run = run; });
          }
          r.run = o.run = run;
        }
        if (o.ended) recentContacts.delete(contact); else if (o.start < r.start) o.passed = true;
      });
    }
    function noteContacts() {
      const fresh = [];
      contactForces.forEach((f, contact) => {
        const n = Math.hypot(f.nx, f.ny);
        const r = recentContacts.get(contact);
        // Box2D keeps a contact while the objects are close, so a new touch starts afresh,
        // though a run goes on through a short gap.
        if (!r || r.ended) {
          const now = { f, start: sim.t, peak: n, ended: false, last: sim.t, touches: touchesOf(f), run: r && sim.t - r.last < RUN_MEAN ? r.run : null, recent: [] };
          if (now.run) runs.add(now.run);
          recentContacts.set(contact, now); fresh.push(now);
        } else {
          r.last = sim.t;
          if (n > r.peak) { r.f = f; r.peak = n; }
        }
        // The forces over the last RUN_MEAN, for a run that may begin with this contact.
        const { recent } = recentContacts.get(contact);
        recent.push({ f, h: sim.lastStep, t: sim.t });
        while (!inMean(recent[0])) recent.shift();
      });
      fresh.forEach(joinRun);
      contactForces.forEach((f, contact) => {
        const { run } = recentContacts.get(contact);
        if (!run) return;
        run.list.push(sampleOf(f, run.body, sim.lastStep, sim.t));
        // Pieces touched at once share the arrow, at the center of their forces.
        const c = run.body.getWorldCenter(), n = Math.hypot(f.nx, f.ny);
        if (run.at !== sim.t) { run.at = sim.t; run.n = 0; }
        run.n += n;
        const share = run.n > 0 ? n / run.n : 1;
        run.dx += share * (f.x - c.x - run.dx); run.dy += share * (f.y - c.y - run.dy);
      });
      runs.forEach((run) => {
        run.list = run.list.filter(inMean);
        if (!run.list.length) runs.delete(run);
      });
      recentContacts.forEach((r, contact) => {
        if (contactForces.has(contact)) return;
        r.ended = true;
        // One in a run is kept only while the next piece may still follow it.
        if (r.passed || sim.t - r.start >= IMPACT_HOLD && !(r.run && sim.t - r.last < RUN_MEAN)) recentContacts.delete(contact);
      });
    }
    world.on('post-solve', (contact, impulse) => {
      const count = contact.getManifold().pointCount;
      const wm = contact.getWorldManifold(null);
      if (!count || !wm || !(sim.lastStep > 0)) return;
      const n = wm.normal; const inv = 1 / sim.lastStep;
      const onBall = ballPoint(contact, n, contact.getFixtureA().getBody().getPosition(), contact.getFixtureB().getBody().getPosition());
      if (onBall) wm.points[0] = onBall;
      // The force acts at the center of pressure: where the two points' forces balance.
      let px = 0, py = 0, jn = 0, jt = 0;
      for (let i = 0; i < count; i++) { jn += impulse.normalImpulses[i]; jt += impulse.tangentImpulses[i]; }
      // Between two objects that cannot turn, how the points share it is anyone's guess: the middle.
      const turns = [contact.getFixtureA(), contact.getFixtureB()].some((f) => invInertiaOf(f.getBody()) > 0);
      for (let i = 0; i < count; i++) {
        const share = turns && jn > 0 ? impulse.normalImpulses[i] / jn : 1 / count;
        px += share * wm.points[i].x; py += share * wm.points[i].y;
      }
      const state = slipping.get(contact), limit = contact.getFriction() * jn;
      if (state) {
        state.limit = limit > 0 && Math.abs(jt) > 0.99999 * limit;
        state.extra += state.share * jt;
      }
      // A fast collision also reports the impulses of Box2D's time-of-impact sub-steps: add
      // them to the step's, so the force is the whole impulse of the step over its length.
      // The contacts of a crushing pair come and go as its outline changes, so they count as one,
      // at the center of their forces.
      if (contact.crush) { addPairForce(contact, n, px, py, jn * inv, jt * inv); return; }
      const prev = contactForces.get(contact);
      if (prev) {
        const was = Math.hypot(prev.nx, prev.ny), share = was + jn > 0 ? was / (was + jn * inv) : 0;
        px += share * (prev.x - px); py += share * (prev.y - py);
      }
      contactForces.set(contact, {
        A: contact.getFixtureA().getBody(), B: contact.getFixtureB().getBody(), x: px, y: py, ux: n.x, uy: n.y,
        nx: n.x * jn * inv + (prev ? prev.nx : 0), ny: n.y * jn * inv + (prev ? prev.ny : 0),
        tx: n.y * jt * inv + (prev ? prev.tx : 0), ty: -n.x * jt * inv + (prev ? prev.ty : 0)
      });
    });

    // Ideal rods and ropes. Each step moves their ends along straight lines, so a swinging end
    // drifts outward and the joint pulls it back. Its velocity, still square to the old rod,
    // then points slightly outward from the new one, and the next step would delete that part:
    // a pendulum would lose about a fifth of its energy in 20 s with steps of 1/240 s. Turning
    // that outward part back into speed along the swing removes this numerical loss.
    const lineJoints = [];
    scene.links.forEach((l) => {
      const j = joints.get(l.id);
      if (j && (l.kind === 'rod' || l.kind === 'rope')) lineJoints.push({ j, line: true, rope: l.kind === 'rope' });
    });
    function invMassOf(pb) { return pb.isDynamic() && pb.getMass() > 0 ? 1 / pb.getMass() : 0; }
    function invInertiaOf(pb) {
      if (!pb.isDynamic() || pb.isFixedRotation()) return 0;
      const m = pb.getMass(); const lc = pb.getLocalCenter();
      const I = pb.getInertia() - m * (lc.x * lc.x + lc.y * lc.y);
      return I > 0 ? 1 / I : 0;
    }
    function keepLineSpeeds(list) {
      list.forEach(({ j, rope }) => {
        const A = j.getBodyA(); const B = j.getBodyB();
        const pa = j.getAnchorA(); const pb = j.getAnchorB();
        const dx = pb.x - pa.x; const dy = pb.y - pa.y;
        const L = Math.hypot(dx, dy);
        if (L < 1e-6) return;
        // An end inside the rope's length is free, however little slack is left: only a rope that
        // pulled in this step (impulse below zero) can have cost it any speed.
        if (rope && !(j.m_impulse < 0)) return;
        const ux = dx / L; const uy = dy / L; const tx = -uy; const ty = ux;
        const va = A.getLinearVelocityFromWorldPoint(pa); const vb = B.getLinearVelocityFromWorldPoint(pb);
        const rvx = vb.x - va.x; const rvy = vb.y - va.y;
        const vr = rvx * ux + rvy * uy; const vt = rvx * tx + rvy * ty;
        if (rope && vr <= 0) return; // moving inward, so the rope goes slack and takes nothing
        // In the step that takes up the last slack, the outward speed is what closed the gap, not
        // drift: the jerk that follows really does take it.
        if (rope && vr <= 10 * (j.getMaxLength() - j.m_length) / sim.h) return;
        if (Math.abs(vt) < 1e-9 || Math.abs(vr) > 0.5 * Math.abs(vt)) return; // not a swing
        const ca = A.getWorldCenter(); const cb = B.getWorldCenter();
        // The next step's solver takes the outward speed, and its impulse is the centripetal force.
        // The first step has no turn before it, so its own counts there.
        if (!(sim.t > 0) && vr > 0) {
          const na = (pa.x - ca.x) * uy - (pa.y - ca.y) * ux, nb = (pb.x - cb.x) * uy - (pb.y - cb.y) * ux;
          const kr = invMassOf(A) + invMassOf(B) + invInertiaOf(A) * na * na + invInertiaOf(B) * nb * nb, e = earlierOf(j);
          if (kr > 0) { e.x -= vr / kr * ux; e.y -= vr / kr * uy; }
        }
        const ra = (pa.x - ca.x) * ty - (pa.y - ca.y) * tx; const rb = (pb.x - cb.x) * ty - (pb.y - cb.y) * tx;
        const k = invMassOf(A) + invMassOf(B) + invInertiaOf(A) * ra * ra + invInertiaOf(B) * rb * rb;
        if (!(k > 0)) return;
        const P = (Math.sign(vt) * Math.hypot(vt, vr) - vt) / k;
        if (B.isDynamic()) B.applyLinearImpulse(pl.Vec2(P * tx, P * ty), pb, true);
        if (A.isDynamic()) A.applyLinearImpulse(pl.Vec2(-P * tx, -P * ty), pa, true);
      });
    }

    const fastBodies = scene.bodies.filter((b) => !b.fixed && b.kind !== 'ball').map((b) => { const e = S.extent(b); return { pb: bodies.get(b.id), size: Math.min(e.x, e.y) }; });

    // Hinges and glue lose energy the same way: after each step the parts, still moving along
    // straight lines, no longer quite agree on the velocity of the pin they share, and the next
    // step would delete the difference (a plank swinging on a pin lost a third of its energy in
    // 20 s with steps of 1/240 s). So bring the velocities back into agreement here, then give the
    // speed that costs back to the motion the joints allow. What the parts do as one free body is
    // no business of the joints between them: it keeps its momentum, and the spin it lost when
    // Planck pushed the parts back onto their pins without changing their speeds.
    //
    // Ideal rods and ropes that share an object with another joint belong here too. Put right one
    // at a time, each would undo its neighbor's correction (a double pendulum lost a quarter of
    // its energy in 20 s). One on its own keeps the simpler correction above if it pulls through the
    // centers of mass; tied elsewhere it also turns the object, and a box hung by a corner would
    // lose more than half its energy in 20 s.
    function groupJoints(list) {
      const group = new Map(); // dynamic body → its group
      const fixed = []; // joints with no moving end
      list.forEach((s) => {
        const moving = [s.j.getBodyA(), s.j.getBodyB()].filter((pb) => pb.isDynamic());
        const g = { joints: [s], bodies: new Set(moving), pinned: moving.length < 2 };
        if (!moving.length) fixed.push(g);
        moving.forEach((pb) => {
          const old = group.get(pb);
          if (!old || old === g) return;
          old.joints.forEach((x) => g.joints.push(x)); old.bodies.forEach((x) => g.bodies.add(x)); g.pinned = g.pinned || old.pinned;
        });
        g.bodies.forEach((pb) => group.set(pb, g));
      });
      return [...new Set(group.values()), ...fixed].map((g) => ({ ...g, bodies: [...g.bodies] }));
    }
    const atCenter = (pb, anchor) => { const c = pb.getWorldCenter(); return !(invInertiaOf(pb) > 0) || Math.hypot(anchor.x - c.x, anchor.y - c.y) < 1e-6; };
    const isLoneLine = (g) => {
      const { j, line } = g.joints[0];
      return g.joints.length === 1 && line && atCenter(j.getBodyA(), j.getAnchorA()) && atCenter(j.getBodyB(), j.getAnchorB());
    };
    // Solid ropes solve the hinges and glue they share objects with (see Solid ropes), so a rod or
    // rope tied to one of those objects stays on its own.
    const withSolidRope = new Set(solidRopes.flatMap((x) => [x.A, x.B]).filter((pb) => pb.isDynamic()));
    groupJoints(swingJoints).forEach((g) => { if (g.bodies.some((pb) => withSolidRope.has(pb))) g.bodies.forEach((pb) => withSolidRope.add(pb)); });
    const bySolidRope = ({ j }) => withSolidRope.has(j.getBodyA()) || withSolidRope.has(j.getBodyB());
    const allGroups = groupJoints([...swingJoints, ...lineJoints.filter((x) => !bySolidRope(x))]);
    const loneLines = [...lineJoints.filter(bySolidRope), ...allGroups.filter(isLoneLine).map((g) => g.joints[0])];
    const swingGroups = allGroups.filter((g) => !isLoneLine(g));
    // A slack rope ties nothing together, so a group with ropes is worked out again each step
    // from those that pulled in it (as in keepLineSpeeds).
    function ropePulled({ j, rope }) {
      if (!rope) return true;
      if (!(j.m_impulse < 0)) return false;
      const slack = j.getMaxLength() - j.m_length;
      if (slack <= 0) return true;
      const pa = j.getAnchorA(), pb = j.getAnchorB();
      const va = j.getBodyA().getLinearVelocityFromWorldPoint(pa), vb = j.getBodyB().getLinearVelocityFromWorldPoint(pb);
      const dx = pb.x - pa.x, dy = pb.y - pa.y;
      return (vb.x - va.x) * dx + (vb.y - va.y) * dy > (10 * slack / sim.h) * Math.hypot(dx, dy);
    }
    const hasRope = new Set(swingGroups.filter((g) => g.joints.some((s) => s.rope)));
    const swingLinks = swingGroups.flatMap((g) => g.joints);
    const groupsNow = () => swingGroups.flatMap((g) => (hasRope.has(g) ? groupJoints(g.joints.filter(ropePulled)) : [g]));
    // A joint's force and torque in a step are those of the solver and of the impulses that bring
    // the velocities back into agreement after it (j.after: force on body B, and torque).
    swingLinks.forEach(({ j }) => {
      const force = j.getReactionForce, torque = j.getReactionTorque;
      j.after = { x: 0, y: 0, z: 0 };
      j.getReactionForce = function getReactionForce(inv) { const f = force.call(j, inv); return pl.Vec2(f.x + inv * j.after.x, f.y + inv * j.after.y); };
      j.getReactionTorque = function getReactionTorque(inv) { return torque.call(j, inv) + inv * j.after.z; };
    });
    // Gears and running motors also tie spins together, which this would undo.
    const tiedSpins = new Set();
    scene.links.forEach((l) => { if (l.kind === 'gear') [l.a, l.b].forEach((id) => tiedSpins.add(bodies.get(id))); });
    const centersBefore = new Map(); // bodies of unpinned groups → center of mass before the step
    function noteCenters() {
      swingGroups.forEach((g) => { if (!g.pinned || hasRope.has(g)) g.bodies.forEach((pb) => { const c = pb.getWorldCenter(); centersBefore.set(pb, { x: c.x, y: c.y }); }); });
    }
    function keepSwingSpeeds() {
      swingLinks.forEach(({ j }) => { j.after.x = 0; j.after.y = 0; j.after.z = 0; });
      const touching = new Set();
      if (swingGroups.length) contactForces.forEach((f) => { touching.add(f.A); touching.add(f.B); });
      groupsNow().forEach((g) => {
        // Where the group cannot be put right as a whole, its rods and ropes are, one at a time.
        const lines = g.joints.filter((s) => s.line);
        if (isLoneLine(g) || g.bodies.some((pb) => tiedSpins.has(pb)) || g.joints.some(({ j }) => j.isMotorEnabled && j.isMotorEnabled())) { keepLineSpeeds(lines); return; }
        const at = new Map(g.bodies.map((pb) => { const v = pb.getLinearVelocity(), c = pb.getWorldCenter(); return [pb, { x: v.x, y: v.y, w: pb.getAngularVelocity(), cx: c.x, cy: c.y, im: invMassOf(pb), ii: invInertiaOf(pb) }]; }));
        const REST = { x: 0, y: 0, w: 0, cx: 0, cy: 0, im: 0, ii: 0 };
        const energy = (list) => list.reduce((sum, s) => sum + (s.im > 0 ? 0.5 * (s.x * s.x + s.y * s.y) / s.im : 0) + (s.ii > 0 ? 0.5 * s.w * s.w / s.ii : 0), 0);
        const parts = [...at.values()];
        const before = energy(parts);
        // How far each part was pushed back onto its pins, beyond its speed × the step.
        if (!g.pinned) at.forEach((s, pb) => { const c = centersBefore.get(pb); s.px = s.cx - c.x - sim.h * s.x; s.py = s.cy - c.y - sim.h * s.y; });
        if (!(before > 1e-12)) return;
        const pins = g.joints.map(({ j, weld, line, rope }) => {
          const a = at.get(j.getBodyA()) || REST, b = at.get(j.getBodyB()) || REST;
          const pa = j.getAnchorA(), pb = j.getAnchorB();
          const ax = pa.x - a.cx, ay = pa.y - a.cy, bx = pb.x - b.cx, by = pb.y - b.cy;
          const k11 = a.im + b.im + a.ii * ay * ay + b.ii * by * by, k22 = a.im + b.im + a.ii * ax * ax + b.ii * bx * bx;
          const k12 = -a.ii * ax * ay - b.ii * bx * by;
          const pin = { j, a, b, weld, line, rope, ax, ay, bx, by, k11, k12, k22, det: k11 * k22 - k12 * k12, Px: 0, Py: 0, L: 0 };
          if (!line) return pin;
          // A rod or rope holds its ends only along itself (the unit vector u), not across.
          const dx = pb.x - pa.x, dy = pb.y - pa.y, d = Math.hypot(dx, dy);
          const ux = d > 1e-6 ? dx / d : 0, uy = d > 1e-6 ? dy / d : 0;
          return { ...pin, ux, uy, det: k11 * ux * ux + 2 * k12 * ux * uy + k22 * uy * uy, P: 0 };
        }).filter((p) => p.det > 0);
        const tiny = 1e-18 * before;
        for (let pass = 0; pass < 20; pass++) {
          let worst = 0;
          pins.forEach((p) => {
            const { a, b } = p;
            if (p.weld && a.ii + b.ii > 0) { const L = (a.w - b.w) / (a.ii + b.ii); a.w -= a.ii * L; b.w += b.ii * L; p.L += L; }
            const dx = b.x - b.w * p.by - a.x + a.w * p.ay, dy = b.y + b.w * p.bx - a.y - a.w * p.ax;
            let Px = (p.k12 * dy - p.k22 * dx) / p.det, Py = (p.k12 * dx - p.k11 * dy) / p.det;
            let off = dx * dx + dy * dy;
            if (p.line) {
              const old = p.P;
              p.P -= (dx * p.ux + dy * p.uy) / p.det;
              if (p.rope) p.P = Math.min(0, p.P); // a rope only pulls
              Px = (p.P - old) * p.ux; Py = (p.P - old) * p.uy;
              off = ((p.P - old) * p.det) ** 2;
            }
            a.x -= a.im * Px; a.y -= a.im * Py; a.w -= a.ii * (p.ax * Py - p.ay * Px);
            b.x += b.im * Px; b.y += b.im * Py; b.w += b.ii * (p.bx * Py - p.by * Px);
            p.Px += Px; p.Py += Py;
            worst = Math.max(worst, off);
          });
          if (worst < tiny) break;
        }
        const lost = before - energy(parts);
        // While something touches the parts, or a rope jerks taut, a larger loss is a jolt, not a
        // swing. Rods, hinges and glue alone cannot jolt, however fast a light part whips round.
        const most = g.bodies.some((pb) => touching.has(pb)) ? 0.01 : lines.some((s) => s.rope) ? 0.1 : 0.5;
        if (lost > most * before) keepLineSpeeds(lines);
        if (!(lost > 0) || lost > most * before) return;
        // The motion of the whole group as one free body: its center of mass and its spin.
        const whole = { x: 0, y: 0, w: 0, cx: 0, cy: 0 };
        let spin = 0, wholeEnergy = 0; // its spin with the lost part restored, and its energy then
        if (!g.pinned) {
          let M = 0, I = 0, L = 0;
          parts.forEach((s) => { const m = 1 / s.im; M += m; whole.x += m * s.x; whole.y += m * s.y; whole.cx += m * s.cx; whole.cy += m * s.cy; });
          whole.x /= M; whole.y /= M; whole.cx /= M; whole.cy /= M;
          parts.forEach((s) => { const m = 1 / s.im, rx = s.cx - whole.cx, ry = s.cy - whole.cy; const i = s.ii > 0 ? 1 / s.ii : 0; I += i + m * (rx * rx + ry * ry); L += i * s.w + m * (rx * (s.y - whole.y) - ry * (s.x - whole.x)); });
          if (I > 0 && parts.every((s) => s.ii > 0)) {
            whole.w = L / I;
            spin = (L - parts.reduce((sum, s) => sum + (s.px * (s.y - whole.y) - s.py * (s.x - whole.x)) / s.im, 0)) / I;
          }
          wholeEnergy = 0.5 * M * (whole.x * whole.x + whole.y * whole.y) + 0.5 * I * spin * spin;
        }
        const own = parts.map((s) => { const x = whole.x - whole.w * (s.cy - whole.cy), y = whole.y + whole.w * (s.cx - whole.cx); return { s, x, y, dx: s.x - x, dy: s.y - y, dw: s.w - whole.w }; });
        const inner = own.reduce((sum, o) => sum + 0.5 * (o.dx * o.dx + o.dy * o.dy) / o.s.im + (o.s.ii > 0 ? 0.5 * o.dw * o.dw / o.s.ii : 0), 0);
        const k2 = (before - wholeEnergy) / inner;
        const k = Math.abs(k2 - 1) <= most ? Math.sqrt(k2) : 1;
        const extra = Math.abs(spin - whole.w) <= most * Math.abs(whole.w) ? spin - whole.w : 0;
        own.forEach(({ s, x, y, dx, dy, dw }) => {
          s.x = x + k * dx - extra * (s.cy - whole.cy); s.y = y + k * dy + extra * (s.cx - whole.cx);
          if (s.ii > 0) s.w = whole.w + extra + k * dw;
        });
        at.forEach((s, pb) => { pb.setLinearVelocity(pl.Vec2(s.x, s.y)); pb.setAngularVelocity(s.w); });
        pins.forEach((p) => { p.j.after.x = p.Px; p.j.after.y = p.Py; p.j.after.z = p.L; });
      });
    }

    // The same for the two sides of a taut pulley rope, whose straight parts turn as the ends swing:
    // the speed at which the rope would lengthen goes back to the motion it allows.
    function keepPulleySpeeds() {
      pulleys.forEach((st, id) => {
        st.after = 0;
        if (!(st.lambda > 0)) return;
        const l = S.linkById(scene, id);
        const ends = [st.joint.getBodyA(), st.joint.getBodyB()];
        if (!l || ends[0] === ends[1]) return;
        const at = [st.joint.getAnchorA(), st.joint.getAnchorB()];
        const g = S.pulleyGeometry({ x: l.px, y: l.py }, l.r, at[0], at[1], st.wind, st.turn);
        if (g.inside) return;
        const sides = ends.map((pb, i) => {
          const u = i ? g.ub : g.ua, c = pb.getWorldCenter(), v = pb.getLinearVelocity();
          const cr = (at[i].x - c.x) * u.y - (at[i].y - c.y) * u.x;
          return { pb, u, cr, im: invMassOf(pb), ii: invInertiaOf(pb), x: v.x, y: v.y, w: pb.getAngularVelocity() };
        });
        const energy = () => sides.reduce((sum, e) => sum + (e.im > 0 ? 0.5 * (e.x * e.x + e.y * e.y) / e.im : 0) + (e.ii > 0 ? 0.5 * e.w * e.w / e.ii : 0), 0);
        const rate = sides.reduce((sum, e) => sum + e.x * e.u.x + e.y * e.u.y + e.w * e.cr, 0);
        const k = sides.reduce((sum, e) => sum + e.im + e.ii * e.cr * e.cr, 0);
        const before = energy();
        if (!(rate > 0) || !(k > 0) || !(before > 1e-12)) return; // shortening: the rope goes slack
        const P = rate / k;
        sides.forEach((e) => { e.x -= e.im * P * e.u.x; e.y -= e.im * P * e.u.y; e.w -= e.ii * P * e.cr; });
        const after = energy();
        if (!(after > 0.99 * before)) return; // a jolt, such as the rope going taut
        st.after = P; // the rope's pull in this, as in the step (readings)
        const f = Math.sqrt(before / after);
        sides.forEach((e) => { if (e.im > 0) { e.pb.setLinearVelocity(pl.Vec2(e.x * f, e.y * f)); if (e.ii > 0) e.pb.setAngularVelocity(e.w * f); } });
      });
    }

    // ---------- Solid ropes ----------
    // A solid rope is a chain of segments pinned end to end. Box2D solves one joint at a time,
    // which passes a pull along a chain only a few segments per pass, so a loaded rope stretched;
    // and as with hinges, each step deleted part of a swing (a mass on a rope lost a quarter of its
    // energy in 20 s with steps of 1/240 s). So the pins of ropes that share objects are solved
    // here together, exactly, and after each step the swing gets back what the step cost it.
    //
    // jointRows holds the constraints of a set of pins and glue joints as the rows of J, with
    // J·v = 0 while they hold: two rows a pin (its two points move together), and a third for glue
    // (the angle). Rows meet only through a body they share, so numbered along a chain the matrix
    // J M⁻¹ Jᵀ is a narrow band, factored (Cholesky, within its envelope) in time ∝ its length.
    const ROPE_STRETCH = 1e-7; // how far a pin opens per meter of segment and per newton of pull
    function jointRows(list) {
      const moving = (pb) => pb.isDynamic();
      const ends = (x) => [x.j.getBodyA(), x.j.getBodyB()].filter(moving);
      // Number the joints outward from one end (breadth first), keeping neighbors close.
      const near = list.map((x) => list.filter((y) => y !== x && ends(x).some((pb) => ends(y).includes(pb))));
      const order = [], seen = new Set();
      while (order.length < list.length) {
        let start = -1;
        list.forEach((x, i) => { if (!seen.has(x) && (start < 0 || near[i].length < near[start].length)) start = i; });
        seen.add(list[start]); order.push(list[start]);
        for (let q = order.length - 1; q < order.length; q++) near[list.indexOf(order[q])].forEach((y) => { if (!seen.has(y)) { seen.add(y); order.push(y); } });
      }
      const bodies = [], index = new Map();
      const slot = (pb) => { if (!moving(pb)) return -1; if (!index.has(pb)) { index.set(pb, bodies.length); bodies.push(pb); } return index.get(pb); };
      const cons = order.map(({ j, weld }) => ({ j, weld: !!weld, A: j.getBodyA(), B: j.getBodyB(), a: slot(j.getBodyA()), b: slot(j.getBodyB()) }));
      const ra = [], rb = [];
      cons.forEach((c) => { c.row = ra.length; for (let i = 0; i < (c.weld ? 3 : 2); i++) { ra.push(c.a); rb.push(c.b); } });
      const N = ra.length, nb = bodies.length;
      const ja = new Float64Array(3 * N), jb = new Float64Array(3 * N), gap = new Float64Array(N);
      const im = new Float64Array(nb), ii = new Float64Array(nb);
      // Row r fills columns first[r] to r of the factor, stored from L[at[r] + first[r]].
      const first = new Int32Array(N), at = new Int32Array(N);
      const meets = (r, k) => (ra[r] >= 0 && (ra[r] === ra[k] || ra[r] === rb[k])) || (rb[r] >= 0 && (rb[r] === ra[k] || rb[r] === rb[k]));
      let size = 0;
      for (let r = 0; r < N; r++) {
        let k = 0;
        while (k < r && !meets(r, k)) k++;
        first[r] = k; at[r] = size - k; size += r - k + 1;
      }
      const L = new Float64Array(size);
      const dot = (J, r, K, k, s) => im[s] * (J[3 * r] * K[3 * k] + J[3 * r + 1] * K[3 * k + 1]) + ii[s] * J[3 * r + 2] * K[3 * k + 2];
      return {
        cons, bodies, index, N, ja, jb, gap, im, ii, ra, rb,
        // The bodies' masses as the solver has them now.
        weigh() {
          let changed = false;
          bodies.forEach((pb, s) => { if (im[s] !== pb.m_invMass || ii[s] !== pb.m_invI) { changed = true; im[s] = pb.m_invMass; ii[s] = pb.m_invI; } });
          return changed;
        },
        // The rows (unless only the gaps are wanted) and the gaps at a pose: pose(body) → { c, a }.
        fill(pose, gapsOnly = false) {
          cons.forEach((c) => {
            const pa = pose(c.A), pb = pose(c.B);
            const la = c.j.m_localAnchorA, lb = c.j.m_localAnchorB, ca = c.A.m_sweep.localCenter, cb = c.B.m_sweep.localCenter;
            const cA = Math.cos(pa.a), sA = Math.sin(pa.a), cB = Math.cos(pb.a), sB = Math.sin(pb.a);
            const ax = cA * (la.x - ca.x) - sA * (la.y - ca.y), ay = sA * (la.x - ca.x) + cA * (la.y - ca.y);
            const bx = cB * (lb.x - cb.x) - sB * (lb.y - cb.y), by = sB * (lb.x - cb.x) + cB * (lb.y - cb.y);
            const r = c.row, i = 3 * r;
            gap[r] = pb.c.x + bx - pa.c.x - ax; gap[r + 1] = pb.c.y + by - pa.c.y - ay;
            if (c.weld) gap[r + 2] = pb.a - pa.a - c.j.m_referenceAngle;
            if (gapsOnly) return;
            ja[i] = -1; ja[i + 1] = 0; ja[i + 2] = ay; ja[i + 3] = 0; ja[i + 4] = -1; ja[i + 5] = -ax;
            jb[i] = 1; jb[i + 1] = 0; jb[i + 2] = -by; jb[i + 3] = 0; jb[i + 4] = 1; jb[i + 5] = bx;
            if (c.weld) { ja[i + 6] = 0; ja[i + 7] = 0; ja[i + 8] = -1; jb[i + 6] = 0; jb[i + 7] = 0; jb[i + 8] = 1; }
          });
        },
        factor(give = 0) {
          for (let r = 0; r < N; r++) {
            for (let k = first[r]; k <= r; k++) {
              let s = 0;
              if (ra[r] >= 0) { if (ra[r] === ra[k]) s += dot(ja, r, ja, k, ra[r]); if (ra[r] === rb[k]) s += dot(ja, r, jb, k, ra[r]); }
              if (rb[r] >= 0) { if (rb[r] === ra[k]) s += dot(jb, r, ja, k, rb[r]); if (rb[r] === rb[k]) s += dot(jb, r, jb, k, rb[r]); }
              // A rope pulled straight between fixed points has a row more than it can use; the
              // smallest give on the diagonal keeps the factor finite there.
              const own = k !== r ? s : s > 0 ? s * (1 + 1e-9) + give : 1; // a row nothing can move stays out of the way
              let t = own;
              for (let m = Math.max(first[r], first[k]); m < k; m++) t -= L[at[r] + m] * L[at[k] + m];
              L[at[r] + k] = k === r ? 1 / Math.sqrt(Math.max(t, 1e-12 * own)) : t * L[at[k] + k];
            }
          }
        },
        // x ← (J M⁻¹ Jᵀ)⁻¹ x
        solve(x) {
          for (let r = 0; r < N; r++) { let s = x[r]; for (let m = first[r]; m < r; m++) s -= L[at[r] + m] * x[m]; x[r] = s * L[at[r] + r]; }
          for (let r = N - 1; r >= 0; r--) { x[r] *= L[at[r] + r]; const v = x[r]; for (let m = first[r]; m < r; m++) x[m] -= L[at[r] + m] * v; }
          return x;
        },
        // out ← −J·V for velocities V (x, y, ω of each body); returns the largest |J·V|.
        rate(V, out) {
          let worst = 0;
          for (let r = 0; r < N; r++) {
            const i = 3 * r, a = 3 * ra[r], b = 3 * rb[r];
            let s = 0;
            if (a >= 0) s += ja[i] * V[a] + ja[i + 1] * V[a + 1] + ja[i + 2] * V[a + 2];
            if (b >= 0) s += jb[i] * V[b] + jb[i + 1] * V[b + 1] + jb[i + 2] * V[b + 2];
            out[r] = -s;
            worst = Math.max(worst, Math.abs(s));
          }
          return worst;
        },
        // V ← V + M⁻¹ Jᵀ λ
        push(lambda, V) {
          for (let r = 0; r < N; r++) {
            const i = 3 * r, a = ra[r], b = rb[r], p = lambda[r];
            if (a >= 0) { V[3 * a] += im[a] * ja[i] * p; V[3 * a + 1] += im[a] * ja[i + 1] * p; V[3 * a + 2] += ii[a] * ja[i + 2] * p; }
            if (b >= 0) { V[3 * b] += im[b] * jb[i] * p; V[3 * b + 1] += im[b] * jb[i + 1] * p; V[3 * b + 2] += ii[b] * jb[i + 2] * p; }
          }
        }
      };
    }
    const loadVelocities = (list, V) => list.forEach((pb, s) => { const v = pb.c_velocity; V[3 * s] = v.v.x; V[3 * s + 1] = v.v.y; V[3 * s + 2] = v.w; });
    const storeVelocities = (list, V) => list.forEach((pb, s) => { const v = pb.c_velocity; v.v.x = V[3 * s]; v.v.y = V[3 * s + 1]; v.w = V[3 * s + 2]; });
    const inStep = (pb) => pb.c_position;
    const afterStep = (pb) => pb.m_sweep;

    // Each group: ropes that share an object, with the hinged and glued groups on their objects.
    const ropeGroups = [];
    (() => {
      const items = solidRopes.map((rope) => ({ ropes: [rope], swings: [], bodies: [...rope.segs, rope.A, rope.B].filter((pb) => pb.isDynamic()) }))
        .concat(swingGroups.map((g) => ({ ropes: [], swings: [g], bodies: [...g.bodies] })));
      const owner = new Map();
      items.forEach((it) => {
        new Set(it.bodies.map((pb) => owner.get(pb)).filter(Boolean)).forEach((o) => { it.ropes.push(...o.ropes); it.swings.push(...o.swings); it.bodies.push(...o.bodies); });
        it.bodies.forEach((pb) => owner.set(pb, it));
      });
      new Set(owner.values()).forEach((it) => {
        if (!it.ropes.length) return;
        it.swings.forEach((g) => swingGroups.splice(swingGroups.indexOf(g), 1));
        ropeGroups.push({ ropes: it.ropes, swings: [].concat(...it.swings.map((g) => g.joints)) });
      });
    })();
    ropeGroups.forEach((g) => {
      const pins = [].concat(...g.ropes.map((r) => r.pins)).map((j) => ({ j }));
      const R = g.rows = jointRows(pins.concat(g.swings));
      g.pinRows = jointRows(pins); // for closing gaps by moving the segments only (closeGaps)
      const N = R.N;
      const lam = g.lam = new Float64Array(N); // each row's impulse in the latest step's solver
      g.post = new Float64Array(N); // and after it
      g.ja0 = new Float64Array(3 * N); g.jb0 = new Float64Array(3 * N); // the rows the solver used
      g.segs = new Set([].concat(...g.ropes.map((r) => r.segs)));
      g.segLength = Math.min(...g.ropes.map((r) => r.length / r.segs.length));
      g.members = new Set(R.bodies);
      g.trueII = new Float64Array(R.bodies.length);
      g.need = new Float64Array(R.bodies.length);
      g.ready = false; // whether the rows were factored after the last step, at the poses in g.pose
      g.pose = new Float64Array(3 * R.bodies.length);
      g.was = new Float64Array(5 * R.bodies.length); // each body's x, y, vx, vy, ω before the step
      g.V = new Float64Array(3 * R.bodies.length); g.P = g.V.slice(); g.V1 = g.V.slice(); g.Vp = g.V.slice(); // work arrays
      g.touching = new Set();
      g.motors = g.swings.map((s) => s.j).filter((j) => j.isMotorEnabled);
      // Held at one fixed point, the group swings about it; held at two or more, it has no swing of its own.
      const fixedAt = [];
      R.cons.forEach((c) => [[c.A, c.j.getAnchorA()], [c.B, c.j.getAnchorB()]].forEach(([pb, p]) => {
        if (!pb.isDynamic() && !fixedAt.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 1e-9)) fixedAt.push({ x: p.x, y: p.y });
      }));
      g.pivot = fixedAt.length === 1 ? fixedAt[0] : null;
      g.free = !fixedAt.length;
      const x = new Float64Array(N), V = new Float64Array(3 * R.bodies.length), start = new Float64Array(3 * R.bodies.length);
      let passes = 0, alone = false, checked = false;
      // Whether anything but the rope's own pins acts on its bodies in this step: a contact or another joint.
      const mine = g.mine = new Set(R.cons.map((c) => c.j));
      const motorOn = () => g.motors.some((j) => j.m_enableMotor);
      const coupled = () => R.bodies.some((pb) => {
        for (let ce = pb.m_contactList; ce; ce = ce.next) if (ce.contact.isTouching() && ce.contact.isEnabled()) return true;
        for (let je = pb.m_jointList; je; je = je.next) if (!mine.has(je.joint)) return true;
        return false;
      });
      R.cons.forEach((c) => {
        const r = c.row, j = c.j;
        j.initVelocityConstraints = j.solveVelocityConstraints = () => {};
        j.solvePositionConstraints = () => true;
        // The force on body B in the latest step: the solver's impulse and the one after it.
        j.getReactionForce = (inv) => pl.Vec2(inv * (lam[r] + g.post[r]), inv * (lam[r + 1] + g.post[r + 1]));
        j.getReactionTorque = (inv) => (c.weld ? inv * (lam[r + 2] + g.post[r + 2]) : 0);
      });
      // A motor on one of the hinges still turns it, as Box2D's own solver would, but only the
      // motor: the pin itself is held with the rest.
      g.motors.forEach((j) => {
        const init = pl.RevoluteJoint.prototype.initVelocityConstraints;
        j.initVelocityConstraints = function initVelocityConstraints(step) {
          if (!j.m_enableMotor) { j.m_motorImpulse = 0; return; }
          j.m_impulse.setZero(); // so that only the motor's impulse is carried over
          init.call(j, step);
        };
        j.solveVelocityConstraints = function solveVelocityConstraints(step) {
          if (!j.m_enableMotor) return;
          const a = j.m_bodyA.c_velocity, b = j.m_bodyB.c_velocity;
          const max = step.dt * j.m_maxMotorTorque, old = j.m_motorImpulse;
          j.m_motorImpulse = Math.min(max, Math.max(-max, old - j.m_motorMass * (b.w - a.w - j.m_motorSpeed)));
          a.w -= j.m_invIA * (j.m_motorImpulse - old);
          b.w += j.m_invIB * (j.m_motorImpulse - old);
        };
      });
      const master = R.cons[0].j;
      master.initVelocityConstraints = (step) => {
        passes = 0; checked = false;
        alone = !coupled() && !motorOn();
        // The factor made after the last step still holds unless something has moved or changed since.
        const changed = R.weigh();
        if (!g.ready || changed || R.bodies.some((pb, s) => { const p = pb.c_position; return p.c.x !== g.pose[3 * s] || p.c.y !== g.pose[3 * s + 1] || p.a !== g.pose[3 * s + 2]; })) {
          R.fill(inStep); R.factor();
        }
        g.ready = false;
        g.ja0.set(R.ja); g.jb0.set(R.jb);
        loadVelocities(R.bodies, start);
        if (step.warmStarting) { V.set(start); R.push(lam, V); storeVelocities(R.bodies, V); } else lam.fill(0);
      };
      master.solveVelocityConstraints = () => {
        // Solved exactly, the pins need no second pass unless something else acts on their bodies.
        if (alone && passes++) return;
        loadVelocities(R.bodies, V);
        const res = R.rate(V, x);
        if (!(res > 1e-6)) return; // m/s: far below anything that shows, and the step's end mends it
        R.solve(x);
        // A sudden strong pull (a rope going taut, a hard start) needs steadier segments at once.
        if (!checked) {
          checked = true;
          for (let r = 0; r < N; r++) x[r] += lam[r];
          // Then the step starts again without the last step's impulses, all of it with the new inertia.
          if (steadyRope(g, x)) { R.weigh(); R.factor(); lam.fill(0); V.set(start); R.rate(V, x); R.solve(x); } else for (let r = 0; r < N; r++) x[r] -= lam[r];
        }
        R.push(x, V);
        storeVelocities(R.bodies, V);
        for (let r = 0; r < N; r++) lam[r] += x[r];
      };
      // Newton's method on the gaps: while they close fast, the rows at the start of the step
      // serve; once they stop doing so (a fast turn), the rows are made afresh at each pass.
      let before = Infinity, fresh = false;
      // While something presses on it, a solid rope stretches a little, as a real one does, by
      // its pull × ROPE_STRETCH at each pin (as XPBD does): so a rope pulled straight between
      // fixed points sags a little under a load instead of pulling without limit.
      const pulled = new Float64Array(N);
      let give = 0;
      master.solvePositionConstraints = (step) => {
        if (alone) { alone = false; passes = 0; }
        // The first passes use the solver's factor: the stretch is far too small to matter there.
        if (!passes++) {
          before = Infinity; fresh = false;
          for (let r = 0; r < N; r++) pulled[r] = step.dt * (lam[r] + g.post[r]);
          give = g.ropes.some((rope) => rope.limits.length) ? ROPE_STRETCH * g.segLength * step.inv_dt * step.inv_dt : 0;
          // While something presses on a rope, its gaps are closed by moving its own segments
          // only: a contact that can never let go (a knot inside another object) would otherwise
          // shift the objects on the rope at every step, and keep feeding them energy.
          if (g.ropes.some((rope) => rope.limits.length)) {
            R.bodies.forEach((pb, s) => { if (!g.segs.has(pb)) { R.im[s] = 0; R.ii[s] = 0; } });
            R.factor(give);
          }
        }
        R.fill(inStep, !fresh);
        let worst = 0;
        for (let r = 0; r < N; r++) { x[r] = -(R.gap[r] + give * pulled[r]); worst = Math.max(worst, Math.abs(x[r])); }
        if (worst < 1e-10) return true;
        if (!fresh && worst > 0.25 * before) { fresh = true; R.fill(inStep); }
        before = worst;
        if (fresh) R.factor(give);
        R.solve(x);
        V.fill(0); R.push(x, V);
        // A rope pulled straight between fixed points cannot close a gap that would need it
        // longer; Newton's step would then fly off. No body moves more than a few gaps' worth.
        let most = 0;
        R.bodies.forEach((pb, s) => { most = Math.max(most, Math.hypot(V[3 * s], V[3 * s + 1])); });
        const k = Math.min(1, Math.min(4 * worst, pl.Settings.maxLinearCorrection) / most);
        for (let r = 0; r < N; r++) pulled[r] += k * x[r];
        R.bodies.forEach((pb, s) => { const p = pb.c_position; p.c.x += k * V[3 * s]; p.c.y += k * V[3 * s + 1]; p.a += k * V[3 * s + 2]; });
        return worst < 0.1 * pl.Settings.linearSlop;
      };
    });

    // Close the gaps at a rope's pins by moving its own segments only (Newton's method on the
    // poses after a step). Says whether they closed.
    function closeGaps(g, R, passes) {
      const x = new Float64Array(R.N), V = new Float64Array(3 * R.bodies.length);
      for (let pass = 0; pass < passes; pass++) {
        R.weigh();
        R.bodies.forEach((pb, s) => { if (!g.segs.has(pb)) { R.im[s] = 0; R.ii[s] = 0; } });
        R.fill(afterStep);
        let worst = 0;
        for (let r = 0; r < R.N; r++) { worst = Math.max(worst, Math.abs(R.gap[r])); x[r] = -R.gap[r]; }
        if (worst < 1e-10) return true;
        R.factor(); R.solve(x);
        V.fill(0); R.push(x, V);
        let most = 0;
        R.bodies.forEach((pb, s) => { most = Math.max(most, Math.hypot(V[3 * s], V[3 * s + 1])); });
        const k = Math.min(1, 4 * worst / most);
        R.bodies.forEach((pb, s) => { if (g.segs.has(pb)) { const c = pb.getPosition(); pb.setTransform(pl.Vec2(c.x + k * V[3 * s], c.y + k * V[3 * s + 1]), pb.getAngle() + k * V[3 * s + 2]); } });
      }
      return false;
    }
    // A slack rope's links cut the corners of the curve it starts along, which leaves small gaps at
    // its pins. Close them before time starts, or the first step would snap the rope together and
    // change its energy. Where they will not close, a slack rope starts along an arc, which has
    // none. A rope too short to reach is left as it was.
    ropeGroups.forEach((g) => {
      const segs = [...g.segs], was = segs.map((pb) => [pb.getPosition().clone(), pb.getAngle()]);
      if (closeGaps(g, g.pinRows, 20)) return;
      segs.forEach((pb, i) => pb.setTransform(was[i][0], was[i][1]));
      g.ropes.forEach((rope) => {
        const pts = rope.slack && rope.slack();
        if (pts) rope.segs.forEach((pb, i) => { const p = pts[i], q = pts[i + 1]; pb.setTransform(pl.Vec2((p.x + q.x) / 2, (p.y + q.y) / 2), Math.atan2(q.y - p.y, q.x - p.x)); });
      });
    });

    // A chain of light segments under a strong pull can flick from side to side faster than the
    // step can follow, and would shake itself apart. So each body on a rope gets at least the
    // moment of inertia 4h² × (pull × lever arm), which keeps such a flick below half a radian a
    // step. The swing barely notices: that adds about 4(h × its angular speed)² to its inertia.
    // With extra impulses (in the step), it only adds inertia where a body has less than half
    // what they need, and says whether it did.
    function steadyRope(g, extra = null) {
      const R = g.rows, need = g.need.fill(0), post = g.post, lam = g.lam, ja0 = g.ja0, jb0 = g.jb0;
      for (const c of R.cons) {
        const r = c.row, i = 3 * r;
        const p = extra ? Math.sqrt(extra[r] ** 2 + extra[r + 1] ** 2) + Math.sqrt(post[r] ** 2 + post[r + 1] ** 2) : Math.sqrt((lam[r] + post[r]) ** 2 + (lam[r + 1] + post[r + 1]) ** 2);
        if (c.a >= 0) need[c.a] += p * Math.sqrt(ja0[i + 2] ** 2 + ja0[i + 5] ** 2);
        if (c.b >= 0) need[c.b] += p * Math.sqrt(jb0[i + 2] ** 2 + jb0[i + 5] ** 2);
      }
      let changed = false;
      R.bodies.forEach((pb, s) => {
        if (!(pb.m_I > 0)) return;
        const ii = Math.min(1 / pb.m_I, 0.25 / (sim.h * need[s]));
        if (!extra) pb.m_invI = ii;
        else if (ii < 0.5 * pb.m_invI) { pb.m_invI = ii; changed = true; }
      });
      return changed;
    }
    // A rope's length limits, made while something outside its group touches its segments and
    // for a moment after.
    function ropeLimits(g, rope, on) {
      if (on === rope.limits.length > 0) return;
      if (on) {
        rope.specs.forEach((p) => {
          const j = world.createJoint(new pl.RopeJoint({ localAnchorA: pl.Vec2(p.a.x, p.a.y), localAnchorB: pl.Vec2(p.b.x, p.b.y), maxLength: p.max, collideConnected: p.side === 'ends' }, p.X, p.Y));
          rope.limits.push(j);
          g.mine.add(j);
          if (p.side !== 'b') rope.endJoints.push(j);
          if (p.side !== 'a') rope.endJointsB.push({ j, sign: p.side === 'ends' ? 1 : -1 });
        });
      } else {
        rope.limits.forEach((j) => { g.mine.delete(j); world.destroyJoint(j); });
        rope.limits = [];
        rope.endJoints.length = 1;
        rope.endJointsB.length = 1;
      }
    }
    // Each rope's state before a step.
    function noteRopes() {
      ropeGroups.forEach((g) => g.ropes.forEach((rope) => {
        const pressed = rope.segs.some((pb) => {
          for (let ce = pb.m_contactList; ce; ce = ce.next) if (ce.contact.isTouching() && !g.members.has(ce.other)) return true;
          return false;
        });
        if (pressed) rope.pressedAt = sim.t;
        ropeLimits(g, rope, sim.t - rope.pressedAt < 0.1);
      }));
      ropeGroups.forEach((g) => g.rows.bodies.forEach((pb, s) => {
        const c = pb.m_sweep.c, v = pb.m_linearVelocity, o = 5 * s;
        g.was[o] = c.x; g.was[o + 1] = c.y; g.was[o + 2] = v.x; g.was[o + 3] = v.y; g.was[o + 4] = pb.m_angularVelocity;
        g.trueII[s] = pb.m_I > 0 ? 1 / pb.m_I : 0;
      }));
    }

    // After the step the joints are made to agree again at the new pose, and the kinetic energy
    // that costs, beyond the work every other force and contact did in the step, goes back to the
    // swing: a group held at one fixed point turns a little faster about it, and a free one keeps
    // its momentum and spin and gets the energy back in its motion within itself. Never more than
    // was lost, and never across a jolt: while a rope hangs slack, lies on something or goes taut
    // with a snap, what it loses stays lost. An energy gain is always taken away.
    const ROPE_MOST = 0.05; // the largest share of the energy one step may lose and still get back
    const ROPE_TOUCH = 0.01; // the same while the rope's objects touch something
    const ROPE_GIVE = 0.05; // the most one step gives back, as a share of the swing's energy
    const ROPE_TAUT = 0.9; // a rope whose ends are closer than this share of its length is slack
    function keepRopeSpeeds() {
      if (!ropeGroups.length) return;
      const h = sim.h;
      ropeGroups.forEach((g) => {
        // Bodies the group's bodies touch outside the group (contacts within it do no harm).
        const touching = g.touching;
        touching.clear();
        contactForces.forEach((f) => { const a = g.members.has(f.A), b = g.members.has(f.B); if (a !== b) touching.add(a ? f.A : f.B); });
        const W = g.rows, was = g.was, V = g.V, P = g.P, V1 = g.V1, Vp = g.Vp;
        // Something pressing on a rope can hold its pins open through the step (a knot, a rope
        // tied inside another object); the rope then lets it through rather than come apart.
        const pressed = g.ropes.some((rope) => rope.limits.length);
        if (pressed) {
          g.pinRows.fill(afterStep, true);
          if (g.pinRows.gap.some((C) => Math.abs(C) > pl.Settings.linearSlop)) closeGaps(g, g.pinRows, 4);
        }
        W.weigh();
        let finite = true;
        W.bodies.forEach((pb, s) => { const v = pb.m_linearVelocity; V[3 * s] = v.x; V[3 * s + 1] = v.y; V[3 * s + 2] = pb.m_angularVelocity; finite = finite && Number.isFinite(v.x + v.y + pb.m_angularVelocity); });
        if (!finite) return;
        // The impulse each body took in the step from everything but the rope's pins.
        W.bodies.forEach((pb, s) => {
          const o = 5 * s;
          P[3 * s] = W.im[s] > 0 ? (V[3 * s] - was[o + 2]) / W.im[s] : 0;
          P[3 * s + 1] = W.im[s] > 0 ? (V[3 * s + 1] - was[o + 3]) / W.im[s] : 0;
          P[3 * s + 2] = W.ii[s] > 0 ? (V[3 * s + 2] - was[o + 4]) / W.ii[s] : 0;
        });
        // Less what the joints did in the solver. Their own work there is none, unless the step
        // began with the rope's parts moving apart (a rope snatched taut, a fast start), and then
        // that loss is a jolt.
        V1.set(V);
        let jolt = 0;
        const ja0 = g.ja0, jb0 = g.jb0, lam = g.lam;
        for (let r = 0; r < W.N; r++) {
          const i = 3 * r, a = W.ra[r], b = W.rb[r], p = lam[r];
          let u = 0;
          if (a >= 0) { const s = 3 * a, o = 5 * a; P[s] -= ja0[i] * p; P[s + 1] -= ja0[i + 1] * p; P[s + 2] -= ja0[i + 2] * p; u += ja0[i] * (was[o + 2] + V[s]) + ja0[i + 1] * (was[o + 3] + V[s + 1]) + ja0[i + 2] * (was[o + 4] + V[s + 2]); }
          if (b >= 0) { const s = 3 * b, o = 5 * b; P[s] -= jb0[i] * p; P[s + 1] -= jb0[i + 1] * p; P[s + 2] -= jb0[i + 2] * p; u += jb0[i] * (was[o + 2] + V[s]) + jb0[i + 1] * (was[o + 3] + V[s + 1]) + jb0[i + 2] * (was[o + 4] + V[s + 2]); }
          jolt += 0.5 * p * u;
        }
        // The joints agree again.
        steadyRope(g);
        W.weigh(); W.fill(afterStep); W.factor();
        g.ready = true;
        W.bodies.forEach((pb, s) => { const q = pb.m_sweep; g.pose[3 * s] = q.c.x; g.pose[3 * s + 1] = q.c.y; g.pose[3 * s + 2] = q.a; });
        g.ja0.set(W.ja); g.jb0.set(W.jb);
        W.rate(V, g.post); W.solve(g.post); W.push(g.post, V);
        // The kinetic energy the group should have now: what it had, and the work the other
        // impulses did (over the step, and over the distance the solver moved each body).
        let target = 0, K = 0;
        W.bodies.forEach((pb, s) => {
          const o = 5 * s, i = 3 * s, m = W.im[s] > 0 ? 1 / W.im[s] : 0, I = g.trueII[s] > 0 ? 1 / g.trueII[s] : 0;
          const c = pb.m_sweep.c;
          target += 0.5 * m * (was[o + 2] ** 2 + was[o + 3] ** 2) + 0.5 * I * was[o + 4] ** 2
            + 0.5 * (P[i] * (was[o + 2] + V1[i]) + P[i + 1] * (was[o + 3] + V1[i + 1]) + P[i + 2] * (was[o + 4] + V1[i + 2]))
            + (P[i] * (c.x - was[o] - h * V1[i]) + P[i + 1] * (c.y - was[o + 1] - h * V1[i + 1])) / h
            - 0.5 * (P[i] * (V[i] - V1[i]) + P[i + 1] * (V[i + 1] - V1[i + 1]));
          K += 0.5 * m * (V[i] ** 2 + V[i + 1] ** 2) + 0.5 * I * V[i + 2] ** 2;
        });
        target += jolt;
        const scale = (k) => { for (let i = 0; i < V.length; i++) V[i] *= k; };
        Vp.set(V);
        const locked = g.trueII.some((ii) => !(ii > 0));
        // The group's motion as one rigid body (its center's velocity and its spin about it), and
        // the kinetic energy of its motion within itself.
        const whole = () => {
          let M = 0, px = 0, py = 0, cx = 0, cy = 0, Lz = 0, I = 0, inner = 0;
          W.bodies.forEach((pb, s) => { const m = 1 / W.im[s], c = pb.m_sweep.c; M += m; px += m * V[3 * s]; py += m * V[3 * s + 1]; cx += m * c.x; cy += m * c.y; });
          px /= M; py /= M; cx /= M; cy /= M;
          W.bodies.forEach((pb, s) => {
            const m = 1 / W.im[s], c = pb.m_sweep.c, rx = c.x - cx, ry = c.y - cy, Is = g.trueII[s] > 0 ? 1 / g.trueII[s] : 0;
            Lz += m * (rx * (V[3 * s + 1] - py) - ry * (V[3 * s] - px)) + Is * V[3 * s + 2]; I += m * (rx * rx + ry * ry) + Is;
          });
          const w = locked ? 0 : Lz / I;
          const own = W.bodies.map((pb, s) => {
            const c = pb.m_sweep.c, ux = px - w * (c.y - cy), uy = py + w * (c.x - cx), i = 3 * s;
            const d = [V[i] - ux, V[i + 1] - uy, V[i + 2] - w];
            inner += 0.5 * (d[0] * d[0] + d[1] * d[1]) / W.im[s] + (g.trueII[s] > 0 ? 0.5 * d[2] * d[2] / g.trueII[s] : 0);
            return [ux, uy, d];
          });
          return { cx, cy, I, w, own, inner };
        };
        // Change the energy of the motion within the group by dK, keeping its momentum and spin.
        const scaleWithin = (dK) => {
          const b = whole();
          if (!(b.inner > 1e-12)) return;
          const k = Math.sqrt(Math.max(0, 1 + dK / b.inner));
          b.own.forEach(([ux, uy, d], s) => { V[3 * s] = ux + k * d[0]; V[3 * s + 1] = uy + k * d[1]; V[3 * s + 2] = b.w + k * d[2]; });
        };
        const energy = () => W.bodies.reduce((sum, pb, s) => sum + 0.5 * (V[3 * s] ** 2 + V[3 * s + 1] ** 2) / W.im[s] + (g.trueII[s] > 0 ? 0.5 * V[3 * s + 2] ** 2 / g.trueII[s] : 0), 0);
        if (g.free && !touching.size && !locked) {
          // Nothing holds a free group, so it keeps the angular momentum the other impulses
          // leave it: what the solver's corrections and the steadier segments changed goes back
          // to its spin as one body.
          let Lt = 0, Ln = 0;
          W.bodies.forEach((pb, s) => {
            const o = 5 * s, i = 3 * s, m = 1 / W.im[s], I = 1 / g.trueII[s], c = pb.m_sweep.c;
            Lt += m * (was[o] * was[o + 3] - was[o + 1] * was[o + 2]) + I * was[o + 4] + was[o] * P[i + 1] - was[o + 1] * P[i] + P[i + 2];
            Ln += m * (c.x * V[i + 1] - c.y * V[i]) + I * V[i + 2];
          });
          const b = whole(), dw = (Lt - Ln) / b.I;
          if (Number.isFinite(dw)) W.bodies.forEach((pb, s) => { const c = pb.m_sweep.c, i = 3 * s; V[i] -= dw * (c.y - b.cy); V[i + 1] += dw * (c.x - b.cx); V[i + 2] += dw; });
          K = energy();
        }
        let lost = target - K;
        if (!Number.isFinite(lost) || !(K > 1e-12)) lost = 0;
        else if (lost < 0) {
          // A gain is taken away, unless something outside touches the group: its contacts push
          // what they overlap apart without regard to energy, as everywhere else in the world.
          if (!touching.size) { if (g.free) scaleWithin(lost); else scale(Math.sqrt(Math.max(0, target) / K)); }
        } else {
          const taut = g.ropes.every((rope) => {
            const p = rope.pins[0].getAnchorA(), q = rope.pins[rope.pins.length - 1].getAnchorB();
            return Math.hypot(p.x - q.x, p.y - q.y) >= ROPE_TAUT * rope.length;
          });
          const most = W.bodies.some((pb) => !g.segs.has(pb) && touching.has(pb)) ? ROPE_TOUCH : ROPE_MOST;
          const tied = W.bodies.some((pb) => tiedSpins.has(pb)) || g.motors.some((j) => j.isMotorEnabled());
          if (!taut || tied || lost > most * K || W.bodies.some((pb) => g.segs.has(pb) && touching.has(pb))) lost = 0;
          else if (g.pivot && !locked) {
            // Turn the whole group a little faster about its pivot.
            let Lz = 0, I = 0;
            W.bodies.forEach((pb, s) => {
              const c = pb.m_sweep.c, rx = c.x - g.pivot.x, ry = c.y - g.pivot.y, m = 1 / W.im[s], i = 3 * s;
              Lz += m * (rx * V[i + 1] - ry * V[i]) + V[i + 2] / g.trueII[s];
              I += m * (rx * rx + ry * ry) + 1 / g.trueII[s];
            });
            const give = Math.min(lost, ROPE_GIVE * 0.5 * Lz * Lz / I);
            const dw = Lz ? (Math.sign(Lz) * Math.sqrt(Lz * Lz + 2 * I * give) - Lz) / I : 0;
            W.bodies.forEach((pb, s) => { const c = pb.m_sweep.c, i = 3 * s; V[i] -= dw * (c.y - g.pivot.y); V[i + 1] += dw * (c.x - g.pivot.x); V[i + 2] += dw; });
          } else if (g.pivot) scale(Math.sqrt(1 + Math.min(lost, ROPE_GIVE * K) / K));
          else if (g.free) scaleWithin(Math.min(lost, ROPE_GIVE * whole().inner));
        }
        // The target counted the work of the other forces over the velocities before this change; count it over these.
        if (V.some((v, i) => v !== Vp[i])) {
          let t2 = target, K2 = 0;
          W.bodies.forEach((pb, s) => { const i = 3 * s, m = 1 / W.im[s], I = g.trueII[s] > 0 ? 1 / g.trueII[s] : 0; t2 -= 0.5 * (P[i] * (V[i] - Vp[i]) + P[i + 1] * (V[i + 1] - Vp[i + 1])); K2 += 0.5 * m * (V[i] ** 2 + V[i + 1] ** 2) + 0.5 * I * V[i + 2] ** 2; });
          if (t2 > 0 && K2 > 1e-12 && Math.abs(t2 - K2) <= 0.5 * Math.abs(K2 - K)) { if (g.free) scaleWithin(t2 - K2); else scale(Math.sqrt(t2 / K2)); }
        }
        W.bodies.forEach((pb, s) => { pb.setLinearVelocity(pl.Vec2(V[3 * s], V[3 * s + 1])); pb.setAngularVelocity(V[3 * s + 2]); });
      });
    }

    // ---------- Crushing ----------
    // A crushable object is rigid until the force on a contact reaches its crush force F. The
    // force then stays at F while the material gives way, and the dent is permanent. So Planck's
    // contacts of these objects are solved here instead, as rigid ones whose normal impulse is
    // capped at F·h; friction follows the capped force. Of two crushable objects the weaker gives
    // way, and equal ones share the dent. Its mass, center of mass and inertia stay those of the
    // whole shape, so a dent stops short of the center of mass (CORE): beyond it the object is
    // rigid, as it is once squashed to CRUSH_LEFT of its thickness there.
    //
    // While a contact gives way the two outlines overlap. The dent is cut from the outline, and the
    // collision shape rebuilt, each time the overlap has grown by a small step and when it ends.
    const CRUSH_LEFT = 0.2; // share of the thickness that cannot be crushed
    const CORE = 0.05; // × the smaller side: the least depth left in front of the center of mass
    const CUT_EVERY = 0.02; // × the smaller side of the object
    const CUT_MIN = 1e-4; // m: shallower dents are not cut until they grow
    const EASE = 0.2; // share of an unwanted overlap taken out per position pass, as in Box2D
    const crushPairs = new Map(); // planck body A → planck body B → pair
    const eachPair = (fn) => crushPairs.forEach((m) => m.forEach(fn));
    let crushStep = 0;

    // Planck reuses contact objects, so what is ours on one is taken off when it is recycled.
    if (!pl.Contact.prototype.crushReady) patchContacts(pl.Contact.prototype);

    function crushPair(A, B) {
      const known = (crushPairs.get(A) && crushPairs.get(A).get(B)) || (crushPairs.get(B) && crushPairs.get(B).get(A));
      if (known) return known;
      // n: unit normal from A to B. dentA, dentB: dents not cut yet. giving: it gave way last step.
      const st = { A, B, n: { x: 0, y: 1 }, step: 0, weight: 0, x: 0, y: 0, overlap: 0, cap: 0, shareA: 0, shareB: 0, dentA: 0, dentB: 0, giving: false };
      if (crushStep === 1) st.giving = [A, B].some((pb) => (crushables.get(pb) || {}).giving); // begun before an edit
      if (!crushPairs.has(A)) crushPairs.set(A, new Map());
      crushPairs.get(A).set(B, st);
      return st;
    }

    // Before the step is solved: how deep each point of a contact is, and its share of the force,
    // which is spread evenly along the surfaces that touch.
    function meetCrushable(contact, wm, count) {
      const A = contact.getFixtureA().getBody(), B = contact.getFixtureB().getBody();
      const pair = crushPair(A, B);
      if (!contact.crush) {
        // The patched solver is shared by every simulation; begin leads back to this one.
        const c = contact.crush = { pair, points: new Map(), begin(h) {
          if (pair.solving !== crushStep) { pair.solving = crushStep; pair.points = []; }
          c.dt = h; c.solved = crushStep; c.pairCap = capOf(pair); pair.points.push(...c.list);
        } };
        // Planck's check for fast objects would stop them at the surface; the overlap is wanted.
        Object.defineProperty(contact, 'm_toiCount', { get: () => Infinity, set() {}, configurable: true });
      }
      if (pair.step !== crushStep) Object.assign(pair, { step: crushStep, weight: 0, x: 0, y: 0, overlap: 0, cap: 0 });
      const n = wm.normal, sign = pair.A === A ? 1 : -1;
      pair.n = { x: sign * n.x, y: sign * n.y };
      const c = contact.crush, was = c.points, slop = pl.Settings.linearSlop;
      // The overlap Planck reports when the drawn outlines just touch (see INSET).
      const touch = [contact.getFixtureA(), contact.getFixtureB()].filter((f) => f.getType() !== 'circle').length * slop / 4;
      const length = count > 1 ? Math.hypot(wm.points[1].x - wm.points[0].x, wm.points[1].y - wm.points[0].y) : 0;
      c.points = new Map();
      c.list = [];
      for (let i = 0; i < count; i++) {
        const p = wm.points[i], x = -wm.separations[i], key = contact.getManifold().points[i].id.key;
        // rest: the overlap at which this point carries force again.
        let q = was.get(key);
        if (!q) q = { rest: pair.giving ? x : Math.max(touch, Math.min(touch + slop, x)), gave: false };
        else if (q.gave) q.rest = Math.max(q.rest, x);
        const va = A.getLinearVelocityFromWorldPoint(p), vb = B.getLinearVelocityFromWorldPoint(p);
        const vn = (vb.x - va.x) * n.x + (vb.y - va.y) * n.y;
        q.gave = false;
        q.gap = x - q.rest;
        q.weight = (length / count + 1e-3) * (q.gap - sim.h * vn > -1e-5 ? 1 : 0.02);
        c.points.set(key, q);
        c.list.push(q);
        pair.weight += q.weight;
        pair.x += q.weight * p.x; pair.y += q.weight * p.y; pair.overlap += q.weight * x;
      }
    }

    // The most a point can carry now: its own share of the crush force, and what the other points
    // leave of theirs. So a flat contact gives way evenly, but one resting on a corner needs all the
    // crush force there.
    function mostAt(q) {
      if (q.cap === Infinity) return Infinity;
      let spare = 0;
      q.pair.points.forEach((o) => { if (o !== q && o.v) spare += Math.max(0, o.cap - o.v.normalImpulse); });
      return q.cap + q.part * spare;
    }

    // The force a pair can carry this step, and which of the two gives way at it.
    function capOf(pair) {
      if (pair.cap) return pair.cap;
      const at = { x: pair.x / pair.weight, y: pair.y / pair.weight }, overlap = pair.overlap / pair.weight;
      const force = (pb, dent, dir) => {
        const c = crushables.get(pb);
        return c && !squashed(pb, c, at, dir, dent - overlap / 2) ? c.force : Infinity;
      };
      const fa = force(pair.A, pair.dentA, -1), fb = force(pair.B, pair.dentB, 1);
      pair.cap = Math.min(fa, fb);
      pair.shareA = pair.cap === Infinity ? 0 : fa < fb ? 1 : fa > fb ? 0 : 0.5;
      pair.shareB = pair.cap === Infinity ? 0 : 1 - pair.shareA;
      return pair.cap;

      // Whether no more than CRUSH_LEFT of the thickness is left behind the surface, which is
      // `front` into the object from the contact point.
      function squashed(pb, c, p, dir, front) {
        const o = pb.getLocalPoint(pl.Vec2(p.x, p.y)), d = pb.getLocalVector(pl.Vec2(dir * pair.n.x, dir * pair.n.y));
        // A little toward the middle, so that the line does not run along a side.
        const m = c.middle || (c.middle = middleOf(c.whole));
        const off = 0.02 * ((m.x - o.x) * -d.y + (m.y - o.y) * d.x);
        const from = { x: o.x - off * d.y, y: o.y + off * d.x };
        const now = chord(c.paths, from, d, front), whole = now && chord(c.whole, from, d, now[1] - 1e-6);
        if (!now || !whole || now[1] - Math.max(now[0], front) <= CRUSH_LEFT * (whole[1] - whole[0])) return true;
        const center = pb.getLocalCenter();
        if (!chordAt(c.whole, center, d)) return false; // a hollow shape has it outside the material
        const core = chordAt(c.paths, center, d);
        return !core || -core[0] <= CORE * m.size;
      }
    }
    function middleOf(paths) {
      const xs = paths.flatMap((poly) => poly[0].map((p) => p[0])), ys = paths.flatMap((poly) => poly[0].map((p) => p[1]));
      const span = (v) => [Math.min(...v), Math.max(...v)];
      const [x0, x1] = span(xs), [y0, y1] = span(ys);
      return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, size: Math.min(x1 - x0, y1 - y0) };
    }
    // Where the line from o along d first runs through the material beyond `after`: [in, out].
    const chord = (paths, o, d, after) => crossings(paths, o, d).find((c) => c[1] > after + 1e-9) || null;
    const chordAt = (paths, o, d) => crossings(paths, o, d).find((c) => c[0] <= 0 && c[1] >= 0) || null;
    function crossings(paths, o, d) {
      const cuts = [];
      paths.forEach((poly) => poly.forEach((ring) => ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length];
        const sa = (a[0] - o.x) * -d.y + (a[1] - o.y) * d.x, sb = (b[0] - o.x) * -d.y + (b[1] - o.y) * d.x;
        if (sa > 0 === sb > 0) return;
        const t = sa / (sa - sb);
        cuts.push((a[0] + t * (b[0] - a[0]) - o.x) * d.x + (a[1] + t * (b[1] - a[1]) - o.y) * d.y);
      })));
      cuts.sort((a, b) => a - b);
      const out = [];
      for (let i = 0; i + 1 < cuts.length; i += 2) out.push([cuts[i], cuts[i + 1]]);
      return out;
    }

    // After the step is solved: which points gave way, by how much, and the energy that took.
    // An impulse J that changes the speed of approach from u to v takes J(u + v)/2.
    function noteCrushing() {
      if (!crushables.size) return;
      const sums = new Map();
      for (let contact = world.getContactList(); contact; contact = contact.getNext()) {
        const c = contact.crush;
        if (!c || c.solved !== crushStep) continue;
        if (!sums.has(c.pair)) sums.set(c.pair, { gave: false, J: 0, sunk: 0, work: 0 });
        const sum = sums.get(c.pair), A = contact.getFixtureA().getBody(), B = contact.getFixtureB().getBody(), n = contact.v_normal;
        const va = A.getLinearVelocity(), vb = B.getLinearVelocity(), wa = A.getAngularVelocity(), wb = B.getAngularVelocity();
        c.list.forEach((q, i) => {
          const v = contact.v_points[i], J = v.normalImpulse;
          if (!(J > 0)) return;
          const after = -((vb.x - wb * v.rB.y - va.x + wa * v.rA.y) * n.x + (vb.y + wb * v.rB.x - va.y - wa * v.rA.x) * n.y);
          q.gave = J > 0.999 * mostAt(q);
          sum.gave = sum.gave || q.gave;
          sum.J += J;
          sum.sunk += J * (after * c.dt + Math.min(0, q.gap));
          sum.work += J * (q.before + after) / 2;
        });
      }
      let cut = false;
      eachPair((pair) => {
        const sum = sums.get(pair), gave = !!sum && sum.gave;
        if (sum && sum.J > 0 && (gave || pair.giving)) {
          [[pair.A, 'dentA', pair.shareA], [pair.B, 'dentB', pair.shareB]].forEach(([pb, dent, share]) => {
            const c = crushables.get(pb);
            if (!c || !share) return;
            const sunk = gave ? share * Math.max(0, sum.sunk / sum.J) : 0;
            pair[dent] += sunk;
            c.depth += sunk;
            c.energy += share * Math.max(0, sum.work);
          });
        }
        pair.giving = gave;
        const dent = Math.max(pair.dentA, pair.dentB);
        if (dent > CUT_MIN && (!gave || dent > CUT_EVERY * Math.min(sizeOf(pair.A), sizeOf(pair.B)))) cut = true;
      });
      if (cut) cutDents();
    }
    function sizeOf(pb) {
      const c = crushables.get(pb);
      return c ? (c.middle || (c.middle = middleOf(c.whole))).size : Infinity;
    }

    // An object's outline now, in world coordinates; the floor's as far as anything near it needs.
    function outlineNow(pb, near) {
      const c = crushables.get(pb), b = S.bodyById(scene, pb.getUserData());
      if (floorFixture && pb === floorFixture.getBody()) {
        const x = near.getPosition().x;
        return [[[[[x - 100, -20], [x + 100, -20], [x + 100, 0], [x - 100, 0]]]]];
      }
      const place = (ring) => ring.map(([x, y]) => { const p = pb.getWorldPoint(pl.Vec2(x, y)); return [p.x, p.y]; });
      if (c || b) return [(c ? c.paths : PPM.shapes.localOutline(b)).map((poly) => poly.map(place))];
      const out = []; // a solid rod or rope, or a pulley's wheel
      for (let f = pb.getFixtureList(); f; f = f.getNext()) {
        const shape = f.getShape();
        const ring = f.getType() === 'circle' ? PPM.shapes.circlePoints(shape.getRadius()).map(([x, y]) => [x + shape.getCenter().x, y + shape.getCenter().y]) : shape.m_vertices.map((p) => [p.x, p.y]);
        out.push([[place(ring)]]);
      }
      return out;
    }

    // Cut every dent made so far from its object, by the shape of what pressed it in.
    function cutDents() {
      const cutters = new Map(); // planck body → multipolygons in its coordinates
      eachPair((pair) => {
        [[pair.A, pair.B, pair.dentA, pair.dentB, 1], [pair.B, pair.A, pair.dentB, pair.dentA, -1]].forEach(([pb, other, dent, others, dir]) => {
          if (!(dent > 0)) return;
          // The other's surface lies behind its own part of the dent.
          const dx = dir * others * pair.n.x, dy = dir * others * pair.n.y;
          const local = (ring) => ring.map(([x, y]) => { const p = pb.getLocalPoint(pl.Vec2(x + dx, y + dy)); return [p.x, p.y]; });
          if (!cutters.has(pb)) cutters.set(pb, []);
          outlineNow(other, pb).forEach((multi) => cutters.get(pb).push(multi.map((poly) => poly.map(local))));
        });
      });
      const done = new Set();
      cutters.forEach((list, pb) => { if (reshape(pb, crushables.get(pb), list)) done.add(pb); });
      eachPair((pair) => {
        if (done.has(pair.A)) pair.dentA = 0;
        if (done.has(pair.B)) pair.dentB = 0;
      });
    }
    function reshape(pb, c, cutters) {
      const paths = PPM.shapes.cutAway(c.paths, cutters), pieces = paths && dentedPieces(paths);
      if (!pieces) return false; // the dent waits, as an overlap, for the next cut
      const v = pb.getLinearVelocity(), was = { x: v.x, y: v.y, w: pb.getAngularVelocity() };
      const old = [];
      for (let f = pb.getFixtureList(); f; f = f.getNext()) old.push(f);
      const f = old[0], opts = { density: f.getDensity(), friction: f.getFriction(), restitution: f.getRestitution(), userData: f.getUserData(), filterGroupIndex: f.getFilterGroupIndex() };
      old.forEach((x) => pb.destroyFixture(x));
      pieces.forEach((shape) => pb.createFixture(shape, opts));
      setTrueMass(pb, c.b);
      if (pb.isDynamic()) { pb.setLinearVelocity(pl.Vec2(was.x, was.y)); pb.setAngularVelocity(was.w); }
      c.paths = paths;
      return true;
    }

    // The force between a pair, added up over its contacts (body B's share, as for other contacts).
    function addPairForce(contact, n, x, y, fn, ft) {
      const { pair } = contact.crush, sign = pair.B === contact.getFixtureB().getBody() ? 1 : -1;
      const f = contactForces.get(pair) || { A: pair.A, B: pair.B, x, y, ux: 0, uy: 0, nx: 0, ny: 0, tx: 0, ty: 0, sum: 0 };
      const sum = f.sum + fn, share = sum > 0 ? fn / sum : 0;
      contactForces.set(pair, {
        ...f, sum, ux: sign * n.x, uy: sign * n.y, x: f.x + share * (x - f.x), y: f.y + share * (y - f.y),
        nx: f.nx + sign * n.x * fn, ny: f.ny + sign * n.y * fn, tx: f.tx + sign * n.y * ft, ty: f.ty - sign * n.x * ft
      });
    }

    // A crushable object so far: its outline (null while it is whole), how far it has been
    // crushed and the energy that took.
    sim.crushOf = function crushOf(id) {
      const c = crushables.get(bodies.get(id));
      return c ? { paths: c.paths === c.whole ? null : c.paths, depth: c.depth, energy: c.energy } : null;
    };
    // The impulse of every contact on a crushable object since the start (N s).
    sim.contactImpulse = function contactImpulse(id) {
      const c = crushables.get(bodies.get(id));
      return c ? { x: c.Jx, y: c.Jy } : null;
    };
    // An object's dents now, as a scene stores them (see drawn in scene.js), or undefined.
    function dentsOf(id) {
      const c = sim.crushOf(id), b = S.bodyById(scene, id);
      return !c ? b && b.dents : c.paths ? c : undefined;
    }

    // Planck's own solver steps for a contact, replaced where a crushable object touches.
    function patchContacts(proto) {
      const { initVelocityConstraint, solveVelocityConstraint, solvePositionConstraint, solvePositionConstraintTOI, recycle } = proto;
      proto.crushReady = true;
      proto.recycle = function () {
        if (this.crush) {
          this.crush = null;
          Object.defineProperty(this, 'm_toiCount', { value: 0, writable: true, enumerable: true, configurable: true });
        }
        recycle.call(this);
      };
      // Relative velocity of B at a point, along a direction, from the solver's velocities.
      const along = (A, B, v, d) => (B.v.x - B.w * v.rB.y - A.v.x + A.w * v.rA.y) * d.x + (B.v.y + B.w * v.rB.x - A.v.y - A.w * v.rA.x) * d.y;
      proto.initVelocityConstraint = function (step) {
        initVelocityConstraint.call(this, step);
        const bA = this.m_fixtureA.getBody(), bB = this.m_fixtureB.getBody(), p = ballPoint(this, this.v_normal, bA.c_position.c, bB.c_position.c);
        if (p) {
          const v = this.v_points[0], n = this.v_normal;
          v.rA.x = p.x - bA.c_position.c.x; v.rA.y = p.y - bA.c_position.c.y;
          v.rB.x = p.x - bB.c_position.c.x; v.rB.y = p.y - bB.c_position.c.y;
          const k = this.v_invMassA + this.v_invMassB + this.v_invIA * (v.rA.x * n.x + v.rA.y * n.y) ** 2 + this.v_invIB * (v.rB.x * n.x + v.rB.y * n.y) ** 2;
          v.tangentMass = k > 0 ? 1 / k : 0;
        }
        const c = this.crush;
        if (!c) return;
        const A = this.m_fixtureA.getBody().c_velocity, B = this.m_fixtureB.getBody().c_velocity, h = step.dt;
        c.begin(h);
        // Planck drops one of two points close together, for a solver that is not used here.
        this.v_pointCount = c.list.length;
        // Last step's impulses are a good start only while they point the same way.
        const n = this.v_normal, turned = !c.n || c.n.x * n.x + c.n.y * n.y < 0.95;
        c.n = { x: n.x, y: n.y };
        const pa = this.m_fixtureA.getBody().c_position, pb = this.m_fixtureB.getBody().c_position;
        c.from = { dx: pb.c.x - pa.c.x, dy: pb.c.y - pa.c.y, a: pa.a, b: pb.a };
        for (let i = 0; i < this.v_pointCount; i++) {
          const v = this.v_points[i], q = c.list[i];
          q.v = v; q.pair = c.pair; q.part = 1;
          q.cap = c.pairCap === Infinity ? Infinity : c.pairCap * h * q.weight / c.pair.weight;
          q.bias = Math.min(0, q.gap) / h; // may still approach by the gap
          q.before = -along(A, B, v, this.v_normal);
          // Too fast to stop within this step, it starts to give way: the force acts only for the
          // part f of the step after the surfaces meet. The positions are then those of a steady
          // force if the impulse is half of F·f²·h (a half step of force starts a leapfrog).
          if (!c.pair.giving && q.cap < Infinity && q.before > q.cap / v.normalMass) {
            const f = Math.max(0.05, 1 + Math.min(0, q.gap) / (h * q.before));
            q.part = f * f / 2;
            q.cap *= q.part;
          }
          v.normalImpulse = turned ? 0 : Math.min(v.normalImpulse, q.cap);
          if (turned) v.tangentImpulse = 0;
        }
      };
      proto.solveVelocityConstraint = function (step) {
        const c = this.crush;
        if (!c) { solveVelocityConstraint.call(this, step); return; }
        const A = this.m_fixtureA.getBody().c_velocity, B = this.m_fixtureB.getBody().c_velocity;
        const mA = this.v_invMassA, mB = this.v_invMassB, iA = this.v_invIA, iB = this.v_invIB;
        const n = this.v_normal, t = { x: n.y, y: -n.x };
        const push = (v, d, J) => {
          A.v.x -= mA * J * d.x; A.v.y -= mA * J * d.y; A.w -= iA * J * (v.rA.x * d.y - v.rA.y * d.x);
          B.v.x += mB * J * d.x; B.v.y += mB * J * d.y; B.w += iB * J * (v.rB.x * d.y - v.rB.y * d.x);
        };
        for (let i = 0; i < this.v_pointCount; i++) {
          const v = this.v_points[i], most = this.v_friction * v.normalImpulse;
          const J = Math.max(-most, Math.min(most, v.tangentImpulse - v.tangentMass * along(A, B, v, t)));
          push(v, t, J - v.tangentImpulse);
          v.tangentImpulse = J;
        }
        for (let i = 0; i < this.v_pointCount; i++) {
          const v = this.v_points[i], q = c.list[i];
          const J = Math.max(0, Math.min(mostAt(q), v.normalImpulse - v.normalMass * (along(A, B, v, n) - q.bias)));
          push(v, n, J - v.normalImpulse);
          v.normalImpulse = J;
        }
      };
      // Dents are overlaps, so only overlap beyond a point's rest position is eased out. That moves
      // the objects without giving them speed: a wedged one could not part from both its neighbors.
      proto.solvePositionConstraint = function (step) {
        const c = this.crush;
        if (!c) return solvePositionConstraint.call(this, step);
        const A = this.m_fixtureA.getBody().c_position, B = this.m_fixtureB.getBody().c_position, n = this.v_normal, was = c.from;
        for (let i = 0; i < this.v_pointCount; i++) {
          const v = this.v_points[i], ta = A.a - was.a, tb = B.a - was.b;
          const apart = (B.c.x - A.c.x - was.dx - tb * v.rB.y + ta * v.rA.y) * n.x + (B.c.y - A.c.y - was.dy + tb * v.rB.x - ta * v.rA.x) * n.y;
          const P = v.normalMass * Math.max(0, Math.min(EASE * (c.list[i].gap - apart), pl.Settings.maxLinearCorrection));
          if (!(P > 0) || v.normalImpulse >= 0.999 * mostAt(c.list[i])) continue;
          A.c.x -= this.v_invMassA * P * n.x; A.c.y -= this.v_invMassA * P * n.y; A.a -= this.v_invIA * P * (v.rA.x * n.y - v.rA.y * n.x);
          B.c.x += this.v_invMassB * P * n.x; B.c.y += this.v_invMassB * P * n.y; B.a += this.v_invIB * P * (v.rB.x * n.y - v.rB.y * n.x);
        }
        return 0;
      };
      proto.solvePositionConstraintTOI = function (step, a, b) { return this.crush ? 0 : solvePositionConstraintTOI.call(this, step, a, b); };
    }

    // ---------- Ball impacts ----------
    // Planck solves every contact of a step together, so in a row of touching balls the momentum
    // spreads along the row. Rigid balls hit one pair at a time: in a Newton's cradle the ball at
    // the far end leaves and the rest stay still. So a step that brings two balls together is split
    // at the moment they touch, and the impact is passed on from pair to pair until no touching
    // balls approach. Planck then finds them already parting. It still solves impacts slower than
    // its own threshold, those without any bounce, and those of balls held by a hinge, glue, a
    // gear, a pulley or a solid connector, whose joints must be solved together with the impact.
    const TOUCHING = 2e-5; // m: balls this close are in contact
    const MAX_SPLITS = 32; // per step
    const heldBalls = new Set(); // bodies whose impacts are left to Planck
    const lines = new Map(); // planck body → its ideal rods and ropes
    scene.links.forEach((l) => {
      if (l.free || l.kind === 'spring' || pairs.has(l.id)) return;
      const ends = [bodyFor(l.a), bodyFor(l.b)], j = joints.get(l.id);
      if ((l.kind === 'rod' || l.kind === 'rope') && !l.solid) {
        if (j) ends.forEach((pb) => lines.set(pb, [...(lines.get(pb) || []), { j, rope: l.kind === 'rope' }]));
      } else ends.forEach((pb) => heldBalls.add(pb));
    });

    // How two balls near each other approach: gap, normal from A to B and speed along it.
    function approach(contact) {
      const fA = contact.getFixtureA(), fB = contact.getFixtureB();
      if (fA.getType() !== 'circle' || fB.getType() !== 'circle') return null;
      const A = fA.getBody(), B = fB.getBody();
      if (heldBalls.has(A) || heldBalls.has(B) || !(A.isDynamic() || B.isDynamic())) return null;
      const e = fA.getRestitution() * fB.getRestitution();
      if (!(e > 0)) return null;
      const a = A.getPosition(), b = B.getPosition(), va = A.getLinearVelocity(), vb = B.getLinearVelocity();
      const dx = b.x - a.x, dy = b.y - a.y;
      // Most neighbors in a pile do not approach each other: pass over those quickly.
      if ((vb.x - va.x) * dx + (vb.y - va.y) * dy >= 0) return null;
      const d = Math.hypot(dx, dy);
      if (!(d > 1e-9)) return null;
      const ra = fA.getShape().getRadius(), rb = fB.getShape().getRadius();
      const n = { x: dx / d, y: dy / d }, ux = vb.x - va.x, uy = vb.y - va.y;
      return { contact, fA, fB, A, B, e, a, ra, rb, n, dx, dy, ux, uy, gap: d - ra - rb, vn: ux * n.x + uy * n.y };
    }
    const fast = (s) => s && s.vn < -pl.Settings.velocityThreshold;

    // The first impact within dt at the present velocities, and when.
    function nextImpact(dt, skip) {
      let first = null;
      for (let c = world.getContactList(); c; c = c.getNext()) {
        const s = approach(c);
        if (!fast(s) || skip.has(c)) continue;
        s.t = 0;
        if (s.gap > 0) {
          const v2 = s.ux * s.ux + s.uy * s.uy, dv = s.dx * s.ux + s.dy * s.uy, R = s.ra + s.rb;
          const D = dv * dv - v2 * (s.dx * s.dx + s.dy * s.dy - R * R);
          if (D < 0) continue; // they pass each other
          s.t = (-dv - Math.sqrt(D)) / v2;
        }
        if (s.t <= dt && (!first || s.t < first.t)) first = s;
      }
      return first;
    }

    // The velocity changes when a ball gets an impulse (x, y) and an angular one, with the
    // impulses its taut rods and ropes answer with. They scale with the impulse.
    function kick(pb, x, y, turn) {
      const moved = new Map();
      const push = (body, px, py, L) => {
        if (!moved.has(body)) moved.set(body, { x: 0, y: 0, w: 0 });
        const m = moved.get(body), im = invMassOf(body);
        m.x += im * px; m.y += im * py; m.w += invInertiaOf(body) * L;
      };
      push(pb, x, y, turn);
      const taut = pb.isDynamic() ? (lines.get(pb) || []).map(({ j, rope }) => {
        const A = j.getBodyA(), B = j.getBodyB(), pa = j.getAnchorA(), pb2 = j.getAnchorB();
        const dx = pb2.x - pa.x, dy = pb2.y - pa.y, L = Math.hypot(dx, dy);
        if (L < 1e-6 || (rope && L < j.getMaxLength() - 1e-4)) return null;
        const u = { x: dx / L, y: dy / L }, ca = A.getWorldCenter(), cb = B.getWorldCenter();
        const la = (pa.x - ca.x) * u.y - (pa.y - ca.y) * u.x, lb = (pb2.x - cb.x) * u.y - (pb2.y - cb.y) * u.x;
        const k = invMassOf(A) + invMassOf(B) + invInertiaOf(A) * la * la + invInertiaOf(B) * lb * lb;
        push(A, 0, 0, 0); push(B, 0, 0, 0);
        return { j, rope, A, B, u, la, lb, k, T: 0 };
      }).filter((q) => q && q.k > 0) : [];
      for (let pass = 0; pass < (taut.length > 1 ? 50 : 1); pass++) {
        taut.forEach((q) => {
          const a = moved.get(q.A), b = moved.get(q.B);
          const rate = (b.x - a.x) * q.u.x + (b.y - a.y) * q.u.y + b.w * q.lb - a.w * q.la; // lengthening
          const old = q.T;
          q.T = q.rope ? Math.max(0, old + rate / q.k) : old + rate / q.k; // a rope only pulls
          const dT = q.T - old;
          push(q.A, dT * q.u.x, dT * q.u.y, dT * q.la);
          push(q.B, -dT * q.u.x, -dT * q.u.y, -dT * q.lb);
        });
      }
      return { moved, taut, on: moved.get(pb) };
    }
    function applyKick({ moved, taut }, P) {
      moved.forEach((m, pb) => {
        if (!pb.isDynamic()) return;
        const v = pb.getLinearVelocity();
        pb.setLinearVelocity(pl.Vec2(v.x + P * m.x, v.y + P * m.y));
        pb.setAngularVelocity(pb.getAngularVelocity() + P * m.w);
      });
      taut.forEach((q) => { const e = earlierOf(q.j); e.x -= P * q.T * q.u.x; e.y -= P * q.T * q.u.y; });
    }

    // One impact: restitution along the normal, then friction up to μ times that impulse.
    // Returns the objects it moved, or null if the balls cannot move apart.
    function hit(s) {
      const { A, B, n, ra, rb } = s;
      const nA = kick(A, -n.x, -n.y, 0), nB = kick(B, n.x, n.y, 0);
      const kn = (nB.on.x - nA.on.x) * n.x + (nB.on.y - nA.on.y) * n.y;
      if (!(kn > 1e-9 * (invMassOf(A) + invMassOf(B)))) return null;
      const P = -(1 + s.e) * s.vn / kn;
      const t = { x: -n.y, y: n.x };
      const slide = (va, wa, vb, wb) => (vb.x - va.x) * t.x + (vb.y - va.y) * t.y - wa * ra - wb * rb;
      const slip = () => slide(A.getLinearVelocity(), A.getAngularVelocity(), B.getLinearVelocity(), B.getAngularVelocity());
      const mu = Math.sqrt(Math.abs(slip()) < SLIP_SPEED ? staticFriction(s.fA) * staticFriction(s.fB) : s.fA.getFriction() * s.fB.getFriction());
      applyKick(nA, P); applyKick(nB, P);
      let J = 0;
      const vt = slip();
      if (mu > 0 && Math.abs(vt) > 1e-12) {
        const d = -Math.sign(vt);
        const tA = kick(A, -d * t.x, -d * t.y, -d * ra), tB = kick(B, d * t.x, d * t.y, -d * rb);
        const kt = d * slide(tA.on, tA.on.w, tB.on, tB.on.w);
        if (kt > 0) {
          const size = Math.min(Math.abs(vt) / kt, mu * P);
          applyKick(tA, size); applyKick(tB, size);
          J = d * size;
        }
      }
      // Its force, like any contact's, is the impulse over the whole step.
      const inv = 1 / sim.lastStep;
      const key = impactKey(s.contact), prev = contactForces.get(key);
      contactForces.set(key, {
        impact: true, A, B, x: s.a.x + n.x * ra, y: s.a.y + n.y * ra,
        nx: P * n.x * inv + (prev ? prev.nx : 0), ny: P * n.y * inv + (prev ? prev.ny : 0),
        tx: J * t.x * inv + (prev ? prev.tx : 0), ty: J * t.y * inv + (prev ? prev.ty : 0)
      });
      return new Set([...nA.moved.keys(), ...nB.moved.keys()]);
    }
    // Impacts are kept apart from the lasting contact of the same two balls, which goes on after.
    const impactKeys = new WeakMap();
    function impactKey(contact) {
      if (!impactKeys.has(contact)) impactKeys.set(contact, {});
      return impactKeys.get(contact);
    }

    // Pass an impact on, the fastest approach first, until no touching balls approach. An impact
    // changes only the contacts of the balls it moved, so only those are looked at again.
    function passImpacts(first, skip) {
      const place = new Map(); // contact → its place in the world's list, which settles ties
      const closing = new Map(); // touching contacts whose balls approach
      const look = (c) => {
        const s = approach(c);
        if (fast(s) && s.gap < TOUCHING && !skip.has(c)) closing.set(c, s); else closing.delete(c);
      };
      const strike = (s) => {
        const moved = hit(s);
        if (!moved) { skip.add(s.contact); closing.delete(s.contact); return; }
        moved.forEach((pb) => { for (let e = pb.getContactList(); e; e = e.next) look(e.contact); });
      };
      for (let c = world.getContactList(); c; c = c.getNext()) { place.set(c, place.size); look(c); }
      strike(first);
      for (let i = 0; i < 1000 && closing.size; i++) {
        let next = null;
        closing.forEach((s, c) => { if (!next || s.vn < next.vn || (s.vn === next.vn && place.get(c) < place.get(next.contact))) next = s; });
        strike(next);
      }
    }

    // Joint impulses of the parts of a split step before its last, and those of its impacts, so
    // that a joint's force is its whole impulse in the step over the step's length.
    const earlier = new Map(); // joint, or pulley state → { x, y, torque, motor, pull }
    function earlierOf(key) {
      if (!earlier.has(key)) earlier.set(key, { x: 0, y: 0, torque: 0, motor: 0, pull: 0 });
      return earlier.get(key);
    }
    function noteEarlier() {
      for (let j = world.getJointList(); j; j = j.getNext()) {
        const e = earlierOf(j), f = j.getReactionForce(1);
        e.x += f.x; e.y += f.y; e.torque += j.getReactionTorque(1);
        if (j.getMotorTorque) e.motor += j.getMotorTorque(1);
      }
      pulleys.forEach((st) => { earlierOf(st).pull += st.lambda + st.after; });
    }
    const NONE = { x: 0, y: 0, torque: 0, motor: 0, pull: 0 };
    const before = (key) => earlier.get(key) || NONE;
    function jointForce(j) { const f = j.getReactionForce(1), e = before(j); return { x: (f.x + e.x) / sim.lastH, y: (f.y + e.y) / sim.lastH }; }
    function jointTorque(j) { return (j.getReactionTorque(1) + before(j).torque) / sim.lastH; }
    function motorTorque(j) { return (j.getMotorTorque(1) + before(j).motor) / sim.lastH; }
    function pulleyTension(st) { return (st.lambda + st.after + before(st).pull) / sim.lastH; }

    // One step of Planck's, dt long: a whole step, or the part of it up to or after an impact.
    function stepPart(dt) {
      const whole = sim.h;
      sim.h = dt;
      crushStep++;
      applyForces();
      noteCenters();
      noteRopes();
      // Two objects that move a good part of their own size in a step could pass through each
      // other between steps, so those are checked along their whole path, as balls always are.
      fastBodies.forEach(({ pb, size }) => { const v = pb.getLinearVelocity(); pb.setBullet(Math.hypot(v.x, v.y) * dt > 0.2 * size); });
      // Solid rods need more solver passes to stay on their pins; solid ropes are held exactly
      // (see Solid ropes) and need them only against contacts. A tall stack that friction only just
      // holds on a slope needs them too; in a large scene they would cost too much time. A light
      // crumple zone on a heavy car needs far more, or the car backs away from the wall it stops at.
      let crushing = false;
      eachPair((pair) => { if (pair.giving && (pair.A.getJointList() || pair.B.getJointList())) crushing = true; });
      world.step(dt, crushing ? 200 : solidRods || (!solids.size && scene.bodies.length <= 30) ? 24 : solids.size ? 12 : VELOCITY_ITERATIONS, solids.size ? 8 : POSITION_ITERATIONS);
      noteCrushing();
      keepLineSpeeds(loneLines);
      keepSwingSpeeds();
      keepPulleySpeeds();
      keepRopeSpeeds();
      sim.h = whole;
    }

    sim.step = function step() {
      const h = sim.h;
      quadDrag.clear();
      contactForces.clear();
      earlier.clear();
      sim.lastStep = h;
      noteVy();
      if (!(sim.t > 0)) {
        world.findNewContacts(); // balls placed touching count from the start
        if (solidRods && h > SETTLE_STEP) loadRods(h);
      }
      const skip = new Set();
      const tiny = 1e-3 * h; // parts shorter than this are not worth a step
      let left = h, parts = 0;
      const go = (dt) => { if (parts++) noteEarlier(); stepPart(dt); };
      for (let i = 0; i < MAX_SPLITS && left > 0; i++) {
        const s = nextImpact(left, skip);
        if (!s) break;
        const dt = s.t < tiny ? 0 : s.t > left - tiny ? left : s.t;
        if (dt) { go(dt); left -= dt; }
        const now = dt ? approach(s.contact) : s;
        if (fast(now)) passImpacts(now, skip);
      }
      if (left > 0) go(left);
      sim.lastH = h;
      sim.t += h;
      worn.forEach((w) => { if (w.pull > 0 && (w.since += h) >= S.RECOIL) { delete w.pull; delete w.since; } });
      fadeStartVy();
      noteContacts();
      if (crushables.size) contactForces.forEach((f) => [[f.A, -1], [f.B, 1]].forEach(([pb, sign]) => {
        const c = crushables.get(pb);
        if (c) { c.Jx += sign * h * (f.nx + f.tx); c.Jy += sign * h * (f.ny + f.ty); }
      }));
    };

    // The solver starts each step from the joint impulses of the last. Without any at the start, a
    // light solid rod carrying a heavy object would take many steps to reach its tension, so it
    // begins with those that settled.
    sim.swingJoints = swingJoints;
    function loadRods(h) {
      const settled = atStart().swingJoints;
      swingJoints.forEach(({ j }, i) => { const { x, y, z } = settled[i].j.m_impulse, k = h / SETTLE_STEP; j.m_impulse.set(k * x, k * y, k * z); });
      world.s_step.dt = h; world.s_step.inv_dt = 1 / h;
    }

    // Run for a moment, in steps so short that nothing moves, until the forces hold steady: a first
    // step alone gives a tall stack too little time to pass its weight down, and a rod or rope no
    // turn to follow, so no centripetal force. A contact that must slide needs SLIDE_STEPS to show it.
    sim.settle = function settle() {
      sim.h = SETTLE_STEP;
      let was = [];
      const steps = Math.max(40, Math.min(SETTLE_STEPS, 9000 / (world.getBodyCount() + 1))); // a large scene would keep an edit waiting
      for (let i = 0; i < steps; i++) {
        sim.step();
        const now = [];
        contactForces.forEach((f) => now.push(Math.hypot(f.nx, f.ny)));
        for (let j = world.getJointList(); j; j = j.getNext()) { const f = jointForce(j); now.push(Math.hypot(f.x, f.y)); }
        const most = Math.max(...now, 0);
        if (i > SLIDE_STEPS + 2 && now.length === was.length && now.every((f, k) => Math.abs(f - was[k]) <= 1e-4 * most)) break;
        was = now;
      }
    };

    // Advance by dt seconds of simulated time in whole steps; returns false if it ran out of budget.
    sim.advance = function advance(dt, onStep, maxSteps = 2000) {
      sim.acc += dt;
      let n = 0;
      while (sim.acc >= sim.h * 0.999 && n < maxSteps) {
        sim.step();
        sim.acc -= sim.lastH;
        n++;
        if (onStep) onStep(sim);
      }
      if (n >= maxSteps) { sim.acc = 0; return false; }
      return true;
    };

    // ---------- Readings ----------

    sim.pose = function pose(id) {
      const pb = bodies.get(id);
      if (!pb) return null;
      const p = pb.getPosition();
      const pose = { x: p.x, y: p.y, angle: pb.getAngle() }, dents = dentsOf(id);
      if (dents) pose.dents = dents;
      return pose;
    };

    // Box2D updates each velocity before the position (semi-implicit Euler), so in free fall an
    // object ends each step ½gh² lower than the exact path, and kinetic plus gravitational
    // energy would fall by ½mg²h per second. Gravitational energy, and the height read out with it,
    // is therefore taken half a step earlier, measured from the object's starting velocity,
    // y − ½h(vy − vy0): exact for free fall at every step, and the same as y at the start. An impact
    // takes the same share of vy0 as of the object's vertical speed, so that one thrown up and now
    // lying on the floor is read where it lies.
    const startVy = new Map(); // planck body → vertical velocity at the start, less what impacts took
    [...bodies.values(), ...[...solids.values()].flatMap((x) => x.segs)].forEach((pb) => { const vy = pb.getLinearVelocity().y; if (vy) startVy.set(pb, vy); });
    const vyBefore = new Map();
    function noteVy() { startVy.forEach((_, pb) => vyBefore.set(pb, pb.getLinearVelocity().y)); }
    function fadeStartVy() {
      if (!startVy.size) return;
      const fade = (pb) => {
        if (!startVy.has(pb)) return;
        const was = vyBefore.get(pb), now = pb.getLinearVelocity().y;
        if (Math.abs(now - was) < 0.1 || Math.abs(now) >= Math.abs(was)) return; // not an impact, or not slowed
        startVy.set(pb, startVy.get(pb) * Math.abs(now / was));
        vyBefore.set(pb, now); // once a step, however many contacts it has
      };
      contactForces.forEach((f) => { fade(f.A); fade(f.B); });
    }
    function energyLag(pb, vy) {
      return sim.t > 0 && scene.world.gravity ? 0.5 * sim.lastH * (vy - (startVy.get(pb) || 0)) : 0;
    }

    sim.readBody = function readBody(id) {
      const pb = bodies.get(id);
      const b = S.bodyById(scene, id);
      if (!pb || !b) return null;
      const c = pb.getWorldCenter();
      const g = scene.world.gravity;
      const zero = scene.world.gpeZero || 0; // height where gravitational energy is zero
      if (pb.isStatic()) {
        return { x: c.x, y: c.y, angle: pb.getAngle(), vx: 0, vy: 0, speed: 0, omega: 0, KE: 0, KEt: 0, KEr: 0, GPE: b.mass * g * (c.y - zero), px: 0, py: 0, fixed: true };
      }
      const v = pb.getLinearVelocity();
      const w = pb.getAngularVelocity();
      const m = pb.getMass();
      const lc = pb.getLocalCenter();
      const I = pb.getInertia() - m * (lc.x * lc.x + lc.y * lc.y);
      const KEt = 0.5 * m * (v.x * v.x + v.y * v.y);
      const KEr = 0.5 * I * w * w;
      const y = c.y - energyLag(pb, v.y);
      return {
        x: c.x, y, angle: pb.getAngle(), vx: v.x, vy: v.y, speed: Math.hypot(v.x, v.y), omega: w,
        KE: KEt + KEr, KEt, KEr, GPE: m * g * (y - zero), px: m * v.x, py: m * v.y, fixed: false
      };
    };

    // Before time starts no contact or joint has been solved yet, so forces are read from a copy of
    // the world a moment later: those acting at the start.
    function atStart() {
      if (!sim.probe) { sim.probe = createSim(scene); sim.probe.settle(); }
      return sim.probe;
    }

    // The forces on one moving object in the latest step, each where it acts (world point, N):
    // weight W at the center of mass, normal reaction N and friction f at each contact,
    // spring force F_s, tension T and joint reaction R at attachments, and drag D. With
    // { hold: true } (for arrows on screen), a contact that ended within IMPACT_HOLD of
    // beginning still shows its strongest force, and a run of contacts its mean force.
    sim.forcesOn = function forcesOn(id, opts = {}) {
      const pb = bodies.get(id);
      if (!pb || pb.isStatic()) return [];
      if (!(sim.t > 0)) return atStart().forcesOn(id, opts);
      const out = [];
      const add = (label, p, fx, fy) => out.push({ label, x: p.x, y: p.y, fx, fy });
      const c = pb.getWorldCenter();
      const g = world.getGravity();
      add('W', c, pb.getMass() * g.x, pb.getMass() * g.y);
      const addContact = (f) => {
        const sign = f.B === pb ? 1 : f.A === pb ? -1 : 0;
        if (!sign) return;
        add('N', f, sign * f.nx, sign * f.ny);
        add('f', f, sign * f.tx, sign * f.ty);
      };
      const inRun = (r) => !!r && !!r.run && r.run.body === pb;
      // Balls often stay touching after an impact: its arrow then stands in for that contact's.
      const held = opts.hold ? [...recentContacts.values()].filter((r) => r.ended && !inRun(r) && sim.t - r.start < IMPACT_HOLD).map((r) => r.f) : [];
      contactForces.forEach((f, contact) => {
        if (opts.hold && inRun(recentContacts.get(contact))) return;
        if (!held.some((o) => o.impact && o.A === f.A && o.B === f.B)) addContact(f);
      });
      held.forEach(addContact);
      if (opts.hold) runs.forEach((run) => {
        if (run.body !== pb || run.at !== sim.t && !overSurface(run)) return;
        const span = Math.ceil(RUN_MEAN / sim.lastStep - 1e-6) * sim.lastStep; // whole steps
        const mean = (k) => run.list.reduce((sum, q) => sum + q[k] * q.h, 0) / span;
        const p = { x: c.x + run.dx, y: c.y + run.dy };
        add('N', p, mean('nx'), mean('ny'));
        add('f', p, mean('tx'), mean('ty'));
      });
      // A rod, rope or spring often joins an object at its center, but its pull acts where it
      // meets the object's surface: the first point of the object on the way in from the
      // connector's other end (or, for a solid one, its next joint).
      const surfacePoint = (anchor, from) => {
        const input = { p1: pl.Vec2(from.x, from.y), p2: pl.Vec2(anchor.x, anchor.y), maxFraction: 1 };
        let best = 1;
        for (let f = pb.getFixtureList(); f; f = f.getNext()) {
          const output = {};
          for (let i = 0; i < f.getShape().getChildCount(); i++) {
            if (f.rayCast(output, input, i) && output.fraction < best) best = output.fraction;
          }
        }
        return { x: from.x + (anchor.x - from.x) * best, y: from.y + (anchor.y - from.y) * best };
      };
      // Box2D's gear joint turns the wheels with torques alone, so their axles carry the whole
      // sideways load. In a real gear the teeth push each other where the rings touch, and each
      // axle carries the rest: move that tooth force from the axle to the teeth.
      const tooth = new Map(); // wheel id → total tooth force on it
      const axleOf = new Map(); // axle hinge id → wheel id
      gears.forEach((g, gid) => {
        const f = gearForces(gid);
        const l = S.linkById(scene, gid);
        if (!f || !l) return;
        [[l.a, 1], [l.b, -1]].forEach(([wid, sign]) => {
          const t = tooth.get(wid) || { x: 0, y: 0 };
          tooth.set(wid, { x: t.x + sign * f.fa.x, y: t.y + sign * f.fa.y });
          const axle = S.gearAxles(scene, S.bodyById(scene, wid))[0];
          if (axle) axleOf.set(axle.link.id, wid);
        });
      });
      scene.links.forEach((l) => {
        if (l.free) return; // a free motor only twists its object: no force
        const atA = bodyFor(l.a) === pb; const atB = bodyFor(l.b) === pb;
        if (!atA && !atB) return;
        if (l.kind === 'gear') {
          const f = gearForces(l.id);
          if (!f) return;
          if (atA) add('R', f.point, f.fa.x, f.fa.y);
          if (atB) add('R', f.point, -f.fa.x, -f.fa.y);
          return;
        }
        const pa = anchorWorld(l.a, l.la); const pbw = anchorWorld(l.b, l.lb);
        // Along a solid rod or rope, aim from its first joint outside this object.
        const solidPts = solids.has(l.id) ? sim.solidPoints(l.id) : null;
        const reach = (() => { const e = S.extent(S.bodyById(scene, id)); return Math.hypot(e.x, e.y); })();
        const firstOutside = (pts, from) => pts.find((q) => Math.hypot(q.x - from.x, q.y - from.y) > reach) || pts[pts.length - 1];
        const towardA = solidPts ? firstOutside([...solidPts].reverse(), pbw) : pa;
        const towardB = solidPts ? firstOutside(solidPts, pa) : pbw;
        if (pairs.has(l.id)) {
          // A joined pair pulls its outer end toward the join (or, for a pulley, the wheel).
          const st = pairs.get(l.id);
          const g = pairNow(st);
          const isSpring = l === st.pair.spring;
          const p = isSpring ? g.ps : g.po, u = isSpring ? g.pullS : g.pullO;
          const reachLen = Math.max(1, Math.hypot(g.node.x - p.x, g.node.y - p.y));
          const T = pairNowRead(st, g).tension;
          add(l.kind === 'spring' ? 'F_s' : 'T', surfacePoint(p, { x: p.x + u.x * reachLen, y: p.y + u.y * reachLen }), T * u.x, T * u.y);
          return;
        }
        if (l.kind === 'pulley') {
          // Tension along each straight part, toward its tangent point on the wheel.
          const ps = pulleys.get(l.id);
          if (!ps) return;
          const T = pulleyTension(ps);
          const g = S.pulleyGeometry({ x: l.px, y: l.py }, l.r, pa, pbw, ps.wind, ps.turn);
          if (atA) add('T', surfacePoint(pa, g.ta), -T * g.ua.x, -T * g.ua.y);
          if (atB) add('T', surfacePoint(pbw, g.tb), -T * g.ub.x, -T * g.ub.y);
          return;
        }
        if (l.kind === 'spring') {
          const st = springNow(l);
          if (atA) add('F_s', surfacePoint(pa, towardB), st.tension * st.ux, st.tension * st.uy);
          if (atB) add('F_s', surfacePoint(pbw, towardA), -st.tension * st.ux, -st.tension * st.uy);
          return;
        }
        const label = l.kind === 'rod' || l.kind === 'rope' ? 'T' : 'R';
        const solid = solids.get(l.id);
        const sum = (list) => list.reduce((acc, { j, sign }) => { const f = jointForce(j); acc.x += sign * f.x; acc.y += sign * f.y; return acc; }, { x: 0, y: 0 });
        let fa, fb;
        if (solid) {
          fa = sum(solid.endJoints.map((j) => ({ j, sign: -1 })));
          fb = sum(solid.endJointsB);
        } else {
          const j = joints.get(l.id);
          if (!j) return;
          // Planck reports the force on the joint's body B. Hinges and glue join b (body A) to a (body B).
          const f = jointForce(j);
          const onLinkB = l.kind === 'rod' || l.kind === 'rope';
          fb = onLinkB ? { x: f.x, y: f.y } : { x: -f.x, y: -f.y };
          // Planck aims a rod or rope's force along the line at the start of the step, a
          // step behind the objects as drawn; aim it along the line as it is now.
          const dx = pa.x - pbw.x, dy = pa.y - pbw.y, d = Math.hypot(dx, dy);
          if (onLinkB && d > 1e-9) {
            const mag = Math.hypot(fb.x, fb.y) * (fb.x * dx + fb.y * dy < 0 ? -1 : 1);
            fb = { x: mag * dx / d, y: mag * dy / d };
          }
          fa = { x: -fb.x, y: -fb.y };
        }
        const geared = axleOf.get(l.id);
        if (geared) {
          const t = tooth.get(geared);
          const wheelEnd = l.a === geared ? fa : fb, baseEnd = l.a === geared ? fb : fa;
          wheelEnd.x -= t.x; wheelEnd.y -= t.y;
          baseEnd.x += t.x; baseEnd.y += t.y;
        }
        // A hinge or glue joint acts at one point, where end a sits.
        if (label === 'R') {
          if (atA) add(label, pa, fa.x, fa.y);
          if (atB) add(label, pa, fb.x, fb.y);
          return;
        }
        if (atA) add(label, surfacePoint(pa, towardB), fa.x, fa.y);
        if (atB) add(label, surfacePoint(pbw, towardA), fb.x, fb.y);
      });
      const v = pb.getLinearVelocity();
      const dq = quadDrag.get(pb);
      const lin = pb.getLinearDamping() * pb.getMass();
      const dx = (dq ? dq.x : 0) - lin * v.x; const dy = (dq ? dq.y : 0) - lin * v.y;
      if (dx || dy) add('D', c, dx, dy);
      return out;
    };

    sim.readLink = function readLink(id) {
      const l = S.linkById(scene, id);
      if (!l) return null;
      if (pairs.has(id)) return pairReading(id);
      if (l.kind === 'spring') {
        const s = springNow(l);
        return { length: s.L, extension: s.ext, tension: s.tension, EPE: s.EPE, set: s.set, absorbed: s.absorbed, snapped: s.snapped, pa: s.pa, pb: s.pb };
      }
      if (l.kind === 'pulley') {
        // One tension all along an ideal rope over a frictionless wheel.
        const ps = pulleys.get(id);
        const path = sim.pulleyPath(id);
        const force = !ps ? 0 : sim.t > 0 ? pulleyTension(ps) : atStart().readLink(id).force;
        return { length: path.total, slack: Math.max(0, l.length - path.total), sideA: path.segA, sideB: path.segB, force, pa: path.pa, pb: path.pb };
      }
      if (l.kind === 'gear') {
        // Speeds relative to each axle's base, and the torques the gear puts on each wheel.
        const g = gears.get(id);
        const rel = (w, j) => w.getAngularVelocity() - (j.getBodyA() === w ? j.getBodyB() : j.getBodyA()).getAngularVelocity();
        if (g && !(sim.t > 0)) { const { torqueA, torqueB, force } = atStart().readLink(id); return { active: true, ratio: g.nb / g.na, omegaA: rel(g.wa, g.ja), omegaB: rel(g.wb, g.jb), torqueA, torqueB, force }; }
        const f = gearForces(id);
        return {
          active: !!g, ratio: g ? g.nb / g.na : 0,
          omegaA: g ? rel(g.wa, g.ja) : 0, omegaB: g ? rel(g.wb, g.jb) : 0,
          torqueA: f ? f.ta : 0, torqueB: f ? f.tb : 0, force: f ? f.force : 0
        };
      }
      const solid = solids.get(id);
      const j = solid ? solid.endJoint : joints.get(id);
      const pa = anchorWorld(l.a, l.la);
      const pb = anchorWorld(l.b, l.lb);
      const out = { length: Math.hypot(pb.x - pa.x, pb.y - pa.y), pa, pb, force: 0 };
      // Joint forces exist only once the solver has run.
      if (j && sim.t > 0) {
        try {
          // A solid connector's tension is the pull of all its joints at end a.
          let fx = 0; let fy = 0;
          (solid ? solid.endJoints : [j]).forEach((jj) => { const f = jointForce(jj); fx += f.x; fy += f.y; });
          out.force = Math.hypot(fx, fy);
          if (l.kind === 'hinge') {
            out.torque = l.motor ? motorTorque(j) : 0;
            out.rate = j.getJointSpeed();
          }
        } catch (e) {
          out.force = 0;
        }
      } else if (j) {
        const start = atStart().readLink(id);
        out.force = start.force;
        if (l.kind === 'hinge') { out.torque = start.torque; out.rate = j.getJointSpeed(); }
      } else if (l.kind === 'hinge') {
        out.torque = 0;
        out.rate = 0;
      }
      return out;
    };

    // Energies of the moving parts. Fixed objects never move, so they add nothing that changes.
    // Kinetic and gravitational energy of solid rods and ropes (their own bodies).
    sim.connectorEnergy = function connectorEnergy() {
      let KE = 0; let GPE = 0;
      const g = scene.world.gravity;
      solids.forEach(({ segs }) => segs.forEach((pb) => {
        const v = pb.getLinearVelocity();
        const w = pb.getAngularVelocity();
        const m = pb.getMass();
        const lc = pb.getLocalCenter();
        KE += 0.5 * m * (v.x * v.x + v.y * v.y) + 0.5 * (pb.getInertia() - m * (lc.x * lc.x + lc.y * lc.y)) * w * w;
        GPE += m * g * (pb.getWorldCenter().y - (scene.world.gpeZero || 0) - energyLag(pb, v.y));
      }));
      return { KE, GPE };
    };

    // Points along a solid rod or rope as simulated: its joints, end to end.
    sim.solidPoints = function solidPoints(id) {
      const s = solids.get(id);
      if (!s) return null;
      const pts = s.segs.map((pb) => pb.getWorldPoint(pl.Vec2(-s.seg / 2, 0)));
      pts.push(s.segs[s.segs.length - 1].getWorldPoint(pl.Vec2(s.seg / 2, 0)));
      return pts.map((p) => ({ x: p.x, y: p.y }));
    };

    // A pulley's rope path now, wound the way the simulation holds it.
    sim.pulleyPath = function pulleyPath(id) {
      const l = S.linkById(scene, id);
      if (!l) return null;
      const ps = pulleys.get(id) || pairs.get(id);
      return S.pulleyPath(scene, l, livePose, ps ? ps.wind : undefined, ps ? ps.turn : undefined);
    };

    sim.totals = function totals() {
      const extra = sim.connectorEnergy();
      let KE = extra.KE; let GPE = extra.GPE; let EPE = 0;
      let absorbed = 0; // by crushing and by overstretched springs
      scene.bodies.forEach((b) => {
        if (b.fixed) return;
        const r = sim.readBody(b.id);
        if (r) { KE += r.KE; GPE += r.GPE; }
      });
      scene.links.forEach((l) => {
        if (l.kind !== 'spring') return;
        const r = sim.readLink(l.id);
        if (r) { EPE += r.EPE; absorbed += r.absorbed; }
      });
      crushables.forEach((c) => { absorbed += c.energy; });
      return { KE, GPE, EPE, E: KE + GPE + EPE, absorbed };
    };

    // Elastic energy stored in the springs attached to one object.
    sim.attachedEPE = function attachedEPE(id) {
      let EPE = 0;
      scene.links.forEach((l) => {
        if (l.kind === 'spring' && (l.a === id || l.b === id)) EPE += sim.readLink(l.id).EPE;
      });
      return EPE;
    };

    // The current state of every object, every solid rope and every overstretched spring (by its
    // connector's id), to become the new starting setup.
    sim.capture = function capture() {
      cutDents(); // with what an object still crushing has not had cut yet
      const out = ropeStates(), giving = new Set();
      worn.forEach((w, id) => { out[id] = { worn: { ...w } }; });
      eachPair((pair) => { if (pair.giving) giving.add(pair.A).add(pair.B); });
      bodies.forEach((pb, id) => {
        const p = pb.getPosition();
        const v = pb.getLinearVelocity();
        const dents = dentsOf(id);
        out[id] = { x: p.x, y: p.y, angle: pb.getAngle(), vx: v.x, vy: v.y, omega: pb.getAngularVelocity(), dents: dents && crushables.has(pb) ? { ...dents, giving: giving.has(pb) } : dents };
      });
      return out;
    };

    // ---------- Live edits that keep the run going ----------

    sim.setGravity = function setGravity(g) {
      sim.probe = null; // the starting forces change too
      world.setGravity(pl.Vec2(0, -g));
    };

    sim.setFloorFriction = function setFloorFriction(mu) {
      sim.probe = null; // the starting forces change too
      if (floorFixture) {
        floorFixture.setFriction(mu);
        floorFixture.setUserData({ mus: num(scene.world.floorStaticFriction, mu) });
        floorFixture.setRestitution(floorRestitution());
      }
      refreshContacts();
    };

    sim.updateBody = function updateBody(b) {
      sim.probe = null; // the starting forces change too
      const pb = bodies.get(b.id);
      if (!pb) return;
      for (let f = pb.getFixtureList(); f; f = f.getNext()) {
        f.setFriction(b.friction);
        f.setUserData({ mus: staticOf(b) });
        f.setRestitution(bounceOf(b));
        if (!b.fixed) f.setDensity(b.mass / Math.max(S.area(b), 1e-9));
      }
      if (!b.fixed) { pb.resetMassData(); setTrueMass(pb, b); }
      if (crushables.has(pb) && isCrushable(b)) Object.assign(crushables.get(pb), { b, force: b.crushForce });
      setViscousDamping(pb, dragRadius(b), b);
      refreshContacts();
      chooseStep();
    };

    // A pulley pair's winding and turn, so drawings follow the rope the simulation holds.
    sim.pulleyState = (id) => livePose.pulley(id);
    sim.updateLink = function updateLink(l) {
      sim.probe = null; // the starting forces change too
      const j = joints.get(l.id);
      if (l.free && !(sim.t > 0)) {
        // Before time runs, the object follows the starting spin the motor's speed set.
        const pb = bodies.get(l.a), b = S.bodyById(scene, l.a);
        if (pb && b && pb.isDynamic() && !b.lockRotation) pb.setAngularVelocity(b.omega || 0);
      }
      if (j && l.kind === 'hinge') {
        j.enableMotor(!!l.motor);
        j.setMotorSpeed(l.speed || 0);
        j.setMaxMotorTorque(l.torque || 0);
        j.getBodyA().setAwake(true);
        j.getBodyB().setAwake(true);
      }
      if (j && l.kind === 'rod') j.setLength(l.length);
      if (j && l.kind === 'rope') j.setMaxLength(l.length);
      if (l.kind === 'pulley' && pulleys.has(l.id)) pulleys.get(l.id).L = l.length;
      const solid = solids.get(l.id);
      if (solid) {
        const thickness = l.kind === 'rope' ? 0.03 : 0.06;
        const radius = Math.sqrt(l.length * thickness / Math.PI);
        solid.segs.forEach((pb) => setViscousDamping(pb, radius, null, solid.segs.length));
      }
      chooseStep();
    };

    // Apply every parameter that can change during a run (masses, surfaces, springs, motors, g).
    sim.syncParams = function syncParams() {
      sim.setGravity(scene.world.gravity);
      sim.setFloorFriction(scene.world.floorFriction);
      scene.bodies.forEach((b) => sim.updateBody(b));
      scene.links.forEach((l) => sim.updateLink(l));
      chooseStep();
    };

    // Contacts keep the friction and restitution they started with; reset them after an edit.
    function refreshContacts() {
      for (let c = world.getContactList(); c; c = c.getNext()) {
        c.resetFriction();
        c.resetRestitution();
      }
    }

    // ---------- Grabbing a moving object with the pointer ----------

    sim.grab = function grab(id, point) {
      sim.release();
      const pb = bodies.get(id);
      if (!pb || pb.isStatic()) return false;
      const m = Math.max(pb.getMass(), 0.01);
      const joint = new pl.MouseJoint({ maxForce: 60 * m * Math.max(scene.world.gravity, 9.81), frequencyHz: 4, dampingRatio: 0.8 }, ground, pb, pl.Vec2(point.x, point.y));
      sim.grabJoint = world.createJoint(joint);
      pb.setAwake(true);
      return true;
    };
    sim.moveGrab = function moveGrab(point) {
      if (sim.grabJoint) sim.grabJoint.setTarget(pl.Vec2(point.x, point.y));
    };
    sim.grabTarget = function grabTarget() {
      if (!sim.grabJoint) return null;
      return { target: sim.grabJoint.getTarget(), anchor: sim.grabJoint.getAnchorB() };
    };
    sim.release = function release() {
      if (sim.grabJoint) {
        world.destroyJoint(sim.grabJoint);
        sim.grabJoint = null;
      }
    };

    return sim;
  }

  PPM.physics = { createSim, BASE_STEP };
})(typeof window !== 'undefined' ? window : globalThis);
