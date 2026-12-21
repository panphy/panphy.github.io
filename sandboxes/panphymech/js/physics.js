// PanPhyMech: the live simulation. Builds a Planck.js (Box2D) world from the scene,
// adds Hooke's-law springs and one effective drag model per object, and
// reports positions, velocities, forces and energies in SI units.
(function (root) {
  const PPM = root.PPM = root.PPM || {};
  const S = PPM.scene;

  const BASE_STEP = 1 / 240; // the Standard accuracy step, before stiff springs shorten it
  const MIN_STEP = 1 / 5000;
  const VELOCITY_ITERATIONS = 12;
  // Gear wheels share one collision group that never collides with itself: meshing rings
  // overlap on screen, as if each pair of gears turned in its own layer.
  const GEAR_GROUP = -100000;
  const POSITION_ITERATIONS = 5;
  const MAX_TRANSLATION = 20; // m per step: 4800 m/s at Standard accuracy
  const MAX_ROTATION = 40; // rad per step: about 9600 rad/s at Standard accuracy
  // Contacts slipping slower than this (m/s) hold with static friction. Below it, a sliding
  // object stops within a step; a resting one never creeps.
  const SLIP_SPEED = 0.01;
  // A spring is applied as the force it has at the start of each step while ω·h stays below this:
  // that neither gains nor loses energy. Beyond it (a stiff spring on a very light object, at the
  // shortest step) it is solved implicitly, which stays stable but damps the oscillation.
  const EXPLICIT_LIMIT = 0.4;

  function createSim(scene) {
    const pl = root.planck;
    // Collisions slower than this are treated as perfectly inelastic. The restitution
    // correction below keeps resting contacts quiet, so this only stops creeping contacts chattering.
    pl.Settings.velocityThreshold = 0.01;
    // Box2D caps each step's movement (2 m) and turn (π/2), which silently held speeds to
    // 480 m/s and 377 rad/s at Standard accuracy: below the start-speed limit, and below what a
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
    // outline, out of it for a hole. Null if that would fold or collapse any side.
    function insetRing(pts, d, materialInside = true) {
      const n = pts.length;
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
      const out = [];
      for (let i = 0; i < n; i++) {
        const L1 = lines[(i + n - 1) % n], L2 = lines[i];
        const den = L1.dx * L2.dy - L1.dy * L2.dx;
        // A straight run through a vertex: the vertex just moves with both sides.
        if (Math.abs(den) < 1e-12 * Math.hypot(L1.dx, L1.dy) * Math.hypot(L2.dx, L2.dy)) { out.push({ ...L2.p }); continue; }
        const t = ((L2.p.x - L1.p.x) * L2.dy - (L2.p.y - L1.p.y) * L2.dx) / den;
        out.push({ x: L1.p.x + L1.dx * t, y: L1.p.y + L1.dy * t });
      }
      // Each side must keep its direction and a length Box2D can tell apart.
      for (let i = 0; i < n; i++) {
        const a = out[i], c = out[(i + 1) % n];
        const ex = c.x - a.x, ey = c.y - a.y;
        if (ex * lines[i].dx + ey * lines[i].dy <= 0 || Math.hypot(ex, ey) < pl.Settings.linearSlop) return null;
      }
      return out;
    }

    const world = new pl.World({ gravity: pl.Vec2(0, -scene.world.gravity), allowSleep: false });
    // Box2D adds this step's gravity to the velocities before it applies restitution, so a
    // bounce reflects an approach speed that is too large by g·h and every bounce gains height.
    // Scale each contact's restitution so it reflects the approach speed before that gravity.
    // Resting contacts, which approach only through gravity, then get no bounce at all.
    // Where gravity slows the approach instead (a ball rising into a ceiling), the scale
    // exceeds 1. It is capped at 2, which still covers approaches faster than 2·g·h (8 cm/s at
    // Standard accuracy); slower ones bounce slightly less and cannot gain energy.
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
      const wm = contact.getWorldManifold(null);
      const count = contact.getManifold().pointCount;
      if (!wm || !count) return;
      const n = wm.normal;
      let vn = 0, slip = 0;
      for (let i = 0; i < count; i++) {
        const p = wm.points[i];
        const va = A.getLinearVelocityFromWorldPoint(p);
        const vb = B.getLinearVelocityFromWorldPoint(p);
        vn += ((vb.x - va.x) * n.x + (vb.y - va.y) * n.y) / count;
        slip = Math.max(slip, Math.abs((vb.x - va.x) * n.y - (vb.y - va.y) * n.x));
      }
      const dA = fA.getFriction(), dB = fB.getFriction();
      contact.setFriction(slip < SLIP_SPEED ? Math.sqrt(staticFriction(fA) * staticFriction(fB)) : Math.sqrt(dA * dB));
      if (!(e > 0)) return;
      if (vn >= 0) { contact.setRestitution(0); return; }
      const g = world.getGravity();
      const ga = A.isDynamic() ? A.getGravityScale() : 0;
      const gb = B.isDynamic() ? B.getGravityScale() : 0;
      const vnAfter = vn + sim.h * ((gb - ga) * (g.x * n.x + g.y * n.y));
      if (vnAfter >= 0) return;
      contact.setRestitution(Math.min(2, e * vn / vnAfter));
    });
    const num = (v, d) => (Number.isFinite(v) ? v : d);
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
      floorFixture = world.createBody().createFixture(new pl.Box(2000, 10, pl.Vec2(0, -10 - INSET), 0), { friction: scene.world.floorFriction, restitution: floorRestitution(), userData: { mus: scene.world.floorStaticFriction } });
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
    function collisionPieces(b) {
      for (const d of [INSET, INSET * 0.75, INSET / 2, INSET / 4]) {
        if (b.kind !== 'custom') {
          const ring = insetRing(S.vertices(b), d);
          if (ring) return [ring];
          continue;
        }
        const rings = b.paths.map((poly) => poly.map((ring, k) => insetRing(ring.map(([x, y]) => ({ x, y })), d, k === 0)));
        if (rings.some((poly) => poly.some((ring) => !ring))) continue;
        try {
          const pieces = PPM.shapes.decompose(rings.map((poly) => poly.map((ring) => ring.map((p) => [p.x, p.y])))).pieces;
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

    function fixtureFor(pb, b) {
      const density = b.mass / Math.max(S.area(b), 1e-9);
      const opts = { density, friction: b.friction, restitution: b.restitution, userData: { mus: staticOf(b) } };
      if (S.isGearWheel(scene, b)) opts.filterGroupIndex = GEAR_GROUP;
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
      const pieces = polygonPieces(b).map(planckPolygon).filter(Boolean);
      const density = b.mass / Math.max(S.area(b), 1e-9);
      let mass = 0, cx = 0, cy = 0, I = 0;
      pieces.forEach((shape) => {
        const md = { mass: 0, center: pl.Vec2(0, 0), I: 0 };
        shape.computeMass(md, density);
        mass += md.mass; cx += md.mass * md.center.x; cy += md.mass * md.center.y; I += md.I;
      });
      if (!(mass > 0)) return;
      pb.setMassData({ mass, center: pl.Vec2(cx / mass, cy / mass), I });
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

    const bodyFor = (id) => (id ? bodies.get(id) : ground);
    const isStatic = (pb) => !pb || pb === ground || pb.isStatic();

    // Solid rods and ropes: real bodies with mass that other objects collide with.
    const solids = new Map(); // link id → { segs, seg, endJoint }
    const swingJoints = []; // hinges and glue whose swings keep their energy (keepSwingSpeeds)
    let solidGroup = 0;
    function pathPoints(pa, pb, L, n) {
      // n + 1 points along the connector: straight when taut, else a sagging parabola.
      const d = Math.hypot(pb.x - pa.x, pb.y - pa.y);
      const sag = d >= L * 0.999 ? 0 : Math.min(L / 2, Math.sqrt((3 * Math.max(d, 1e-6) * (L - d)) / 8) * (d < 0.2 * L ? 2 : 1));
      const dir = d >= L * 0.999 && d > 1e-9 ? { x: (pb.x - pa.x) / d, y: (pb.y - pa.y) / d } : null;
      if (dir) return Array.from({ length: n + 1 }, (_, i) => ({ x: pa.x + dir.x * (L * i) / n, y: pa.y + dir.y * (L * i) / n }));
      const curve = (t) => ({ x: pa.x + (pb.x - pa.x) * t, y: pa.y + (pb.y - pa.y) * t - 4 * sag * t * (1 - t) });
      const M = 400;
      const pts = [curve(0)];
      const acc = [0];
      for (let i = 1; i <= M; i++) { const q = curve(i / M); acc.push(acc[i - 1] + Math.hypot(q.x - pts[i - 1].x, q.y - pts[i - 1].y)); pts.push(q); }
      const total = acc[M];
      return Array.from({ length: n + 1 }, (_, i) => {
        const target = (total * i) / n;
        let k = 1;
        while (k < M && acc[k] < target) k++;
        const f = (target - acc[k - 1]) / (acc[k] - acc[k - 1] || 1);
        return { x: pts[k - 1].x + (pts[k].x - pts[k - 1].x) * f, y: pts[k - 1].y + (pts[k].y - pts[k - 1].y) * f };
      });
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
      for (let i = 0; i < n; i++) {
        const p = pts[i];
        const q = pts[i + 1];
        const body = world.createBody({ type: 'dynamic', position: pl.Vec2((p.x + q.x) / 2, (p.y + q.y) / 2), angle: Math.atan2(q.y - p.y, q.x - p.x) });
        body.createFixture(new pl.Box(seg / 2, th / 2), { density: mass / n / (seg * th), friction: 0.4, restitution: 1, filterGroupIndex: solidGroup });
        // Share one connector's total drag across its segments, so changing the
        // rope discretization does not change the total resistance.
        setViscousDamping(body, Math.sqrt(l.length * th / Math.PI), null, n);
        segs.push(body);
      }
      const hinge = (X, Y, local) => world.createJoint(new pl.RevoluteJoint({ localAnchorA: pl.Vec2(local.ax, local.ay), localAnchorB: pl.Vec2(local.bx, local.by) }, X, Y));
      const endJoint = hinge(A, segs[0], { ax: l.la.x, ay: l.la.y, bx: -seg / 2, by: 0 });
      if (!rope) swingJoints.push({ j: endJoint });
      const endJoints = [endJoint]; // every joint pulling on end a, to read the tension there
      for (let i = 0; i < n - 1; i++) hinge(segs[i], segs[i + 1], { ax: seg / 2, ay: 0, bx: -seg / 2, by: 0 });
      // Every joint pulling on end b, with the sign that gives the force on b.
      const endJointsB = [{ j: hinge(segs[n - 1], B, { ax: seg / 2, ay: 0, bx: l.lb.x, by: l.lb.y }), sign: 1 }];
      if (!rope) swingJoints.push({ j: endJointsB[0].j });
      // A chain of light links stretches under a heavy load. Each joint is therefore also kept
      // no farther from either end than the rope's length between them (and the ends within
      // the whole length), which holds the rope to its length without making it stiff.
      if (rope) {
        const limit = (X, ax, ay, Y, bx, by, max, collide = false) => world.createJoint(new pl.RopeJoint({ localAnchorA: pl.Vec2(ax, ay), localAnchorB: pl.Vec2(bx, by), maxLength: max, collideConnected: collide }, X, Y));
        // The end objects still collide with each other, as they would on a real rope.
        const ends = limit(A, l.la.x, l.la.y, B, l.lb.x, l.lb.y, l.length, true);
        endJoints.push(ends);
        endJointsB.push({ j: ends, sign: 1 });
        for (let i = 1; i < n; i++) {
          endJoints.push(limit(A, l.la.x, l.la.y, segs[i], -seg / 2, 0, i * seg));
          endJointsB.push({ j: limit(B, l.lb.x, l.lb.y, segs[i - 1], seg / 2, 0, (n - i) * seg), sign: -1 });
        }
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
      const st = { joint, wind, turn: S.pulleyGeometry(c, l.r, pa0, pb0, wind).turn, L: l.length, lambda: 0, ua: { x: 0, y: 0 }, ub: { x: 0, y: 0 }, C: 0 };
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
      joint.getReactionForce = (inv) => pl.Vec2(-st.lambda * inv * st.ub.x, -st.lambda * inv * st.ub.y);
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
    }

    // The torques a gear puts on its wheels (counterclockwise positive) and the force between
    // its teeth on wheel a, applied where the rings touch; wheel b feels the opposite force.
    function gearForces(id) {
      const g = gears.get(id);
      const l = S.linkById(scene, id);
      if (!g || !l || !(sim.t > 0)) return null;
      // Planck reports the torque on the gear's body A: wheel a, or its base when sa is −1.
      const T = g.joint.getReactionTorque(1 / sim.lastH);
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

    // The World accuracy sets the longest step; it is then short enough to keep the stiffest
    // spring accurate: ω·h ≤ 0.05.
    function chooseStep() {
      const base = S.ACCURACY[S.worldAccuracy(scene)].step;
      // Solid connectors are chains of joints, which hold together better with finer steps.
      let h = solids.size ? base / 2 : base;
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
      sim.h = Math.max(MIN_STEP, h);
    }
    function invMass(id) {
      if (!id) return 0;
      const pb = bodies.get(id);
      return pb && !pb.isStatic() && pb.getMass() > 0 ? 1 / pb.getMass() : 0;
    }
    sim.chooseStep = chooseStep;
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
    livePose.pulley = (id) => { const st = pairs.get(id); return st && st.pair.other.id === id ? { wind: st.wind, turn: st.turn } : null; };
    function pairNow(st) {
      return S.pairGeometry(scene, st.pair, livePose, st.wind, st.turn);
    }
    // The pair's pull now, with damping: c × (rate of stretch) while taut. A rope or pulley
    // pair only pulls; two springs have no damping (a massless join cannot share it exactly).
    function pairTension(st, g) {
      const s = st.pair.spring, kind = st.pair.other.kind;
      if (kind === 'spring') return g.tension;
      if (!g.taut) return 0;
      const vs = pointVelocity(st.sEnd.id, g.ps), vo = pointVelocity(st.oEnd.id, g.po);
      const rate = -(g.pullS.x * vs.x + g.pullS.y * vs.y + g.pullO.x * vo.x + g.pullO.y * vo.y);
      const T = s.k * g.X + s.damping * rate;
      return kind === 'rod' ? T : Math.max(0, T);
    }
    // One member's reading: its own length, stretch and share of the energy.
    function pairReading(id) {
      const st = pairs.get(id);
      const g = pairNow(st);
      const l = S.linkById(scene, id);
      const T = pairTension(st, g);
      const isSpring = l === st.pair.spring;
      const node = g.node;
      const outer = isSpring ? g.ps : g.po;
      const length = Math.hypot(node.x - outer.x, node.y - outer.y);
      const ends = (isSpring ? st.pair.se : st.pair.oe) === 'a' ? { pa: node, pb: outer } : { pa: outer, pb: node };
      if (l.kind === 'spring') {
        const ext = isSpring ? g.extS : g.extO;
        return { length, extension: ext, tension: T, EPE: 0.5 * l.k * ext * ext, ...ends };
      }
      if (l.kind === 'pulley') {
        const path = sim.pulleyPath(id);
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
      const ext = L - l.rest;
      return { pa, pb, L, ux, uy, rate, ext, tension: l.k * ext + l.damping * rate };
    }

    // If the minimum step cannot resolve a spring, solve its spring and damping
    // together as a backward-Euler impulse. Sequential impulses also keep multiple
    // heavily damped springs on one object from adding an unstable velocity kick.
    function applySpring(ends, k, ext, damping, tension, pullOnly = false) {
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
      const implicit = h * damping * inv > 0.5 || h * Math.sqrt(k * inv) > EXPLICIT_LIMIT;
      if (implicit) {
        tension = (k * ext + (damping + h * k) * rate) / (1 + h * (damping + h * k) * inv);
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
      new Set(pairs.values()).forEach((st) => {
        const g = pairNow(st);
        if (st.pair.other.kind === 'pulley') { st.wind = g.wind; st.turn = g.turn; }
        const T = pairTension(st, g);
        st.tension = T;
        const kind = st.pair.other.kind;
        const damping = kind === 'spring' ? 0 : st.pair.spring.damping;
        if (kind === 'rod' || kind === 'spring' || g.taut) {
          applySpring([[st.sEnd.id, g.ps, g.pullS], [st.oEnd.id, g.po, g.pullO]], g.k, g.X, damping, T, kind === 'rope' || kind === 'pulley');
        }
      });
      scene.links.forEach((l) => {
        if (l.kind !== 'spring' || pairs.has(l.id)) return;
        const s = springState(l);
        applySpring([[l.a, s.pa, { x: s.ux, y: s.uy }], [l.b, s.pb, { x: -s.ux, y: -s.uy }]], l.k, s.ext, l.damping, s.tension);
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
      const f = Math.min(k * speed * speed, 0.9 * pb.getMass() * speed / sim.h);
      pb.applyForceToCenter(pl.Vec2(-f * v.x / speed, -f * v.y / speed), true);
      quadDrag.set(pb, { x: -f * v.x / speed, y: -f * v.y / speed });
    }

    // ---------- Forces on each object, for force arrows ----------

    // Contact forces of the latest step: normal reaction and friction on body B of each contact
    // (body A feels the opposite), at the middle of its contact points.
    const contactForces = new Map();
    const quadDrag = new Map(); // planck body → quadratic drag force of the latest step
    // A collision between rigid objects often lasts one step, far shorter than a frame, so its
    // arrows would rarely reach the screen. Each contact keeps its strongest force from when it
    // began, and force arrows go on showing a contact that has ended until IMPACT_HOLD after that.
    const IMPACT_HOLD = 0.15; // s of simulated time
    const recentContacts = new Map(); // planck contact → { f, start, peak, ended }
    function noteContacts() {
      contactForces.forEach((f, contact) => {
        const n = Math.hypot(f.nx, f.ny);
        const r = recentContacts.get(contact);
        // Box2D keeps a contact while the objects are close, so a new touch starts afresh.
        if (!r || r.ended) recentContacts.set(contact, { f, start: sim.t, peak: n, ended: false });
        else if (n > r.peak) { r.f = f; r.peak = n; }
      });
      recentContacts.forEach((r, contact) => {
        if (contactForces.has(contact)) return;
        r.ended = true;
        if (sim.t - r.start >= IMPACT_HOLD) recentContacts.delete(contact);
      });
    }
    world.on('post-solve', (contact, impulse) => {
      const count = contact.getManifold().pointCount;
      const wm = contact.getWorldManifold(null);
      if (!count || !wm || !(sim.lastStep > 0)) return;
      let px = 0, py = 0, jn = 0, jt = 0;
      for (let i = 0; i < count; i++) {
        px += wm.points[i].x / count; py += wm.points[i].y / count;
        jn += impulse.normalImpulses[i]; jt += impulse.tangentImpulses[i];
      }
      const n = wm.normal; const inv = 1 / sim.lastStep;
      // A fast collision also reports the impulses of Box2D's time-of-impact sub-steps: add
      // them to the step's, so the force is the whole impulse of the step over its length.
      const prev = contactForces.get(contact);
      contactForces.set(contact, {
        A: contact.getFixtureA().getBody(), B: contact.getFixtureB().getBody(), x: px, y: py,
        nx: n.x * jn * inv + (prev ? prev.nx : 0), ny: n.y * jn * inv + (prev ? prev.ny : 0),
        tx: n.y * jt * inv + (prev ? prev.tx : 0), ty: -n.x * jt * inv + (prev ? prev.ty : 0)
      });
    });

    // Ideal rods and ropes. Each step moves their ends along straight lines, so a swinging end
    // drifts outward and the joint pulls it back. Its velocity, still square to the old rod,
    // then points slightly outward from the new one, and the next step would delete that part:
    // a pendulum would lose about a fifth of its energy in 20 s at Standard accuracy. Turning
    // that outward part back into speed along the swing removes this numerical loss.
    const lineJoints = [];
    scene.links.forEach((l) => {
      const j = joints.get(l.id);
      if (j && (l.kind === 'rod' || l.kind === 'rope')) lineJoints.push({ j, rope: l.kind === 'rope' });
    });
    function invMassOf(pb) { return pb.isDynamic() && pb.getMass() > 0 ? 1 / pb.getMass() : 0; }
    function invInertiaOf(pb) {
      if (!pb.isDynamic() || pb.isFixedRotation()) return 0;
      const m = pb.getMass(); const lc = pb.getLocalCenter();
      const I = pb.getInertia() - m * (lc.x * lc.x + lc.y * lc.y);
      return I > 0 ? 1 / I : 0;
    }
    function keepLineSpeeds() {
      lineJoints.forEach(({ j, rope }) => {
        const A = j.getBodyA(); const B = j.getBodyB();
        const pa = j.getAnchorA(); const pb = j.getAnchorB();
        const dx = pb.x - pa.x; const dy = pb.y - pa.y;
        const L = Math.hypot(dx, dy);
        if (L < 1e-6) return;
        if (rope && L < j.getMaxLength() - 2 * pl.Settings.linearSlop) return; // slack
        const ux = dx / L; const uy = dy / L; const tx = -uy; const ty = ux;
        const va = A.getLinearVelocityFromWorldPoint(pa); const vb = B.getLinearVelocityFromWorldPoint(pb);
        const rvx = vb.x - va.x; const rvy = vb.y - va.y;
        const vr = rvx * ux + rvy * uy; const vt = rvx * tx + rvy * ty;
        if (rope && vr <= 0) return; // moving inward, so the rope goes slack and takes nothing
        if (Math.abs(vt) < 1e-9 || Math.abs(vr) > 0.5 * Math.abs(vt)) return; // not a swing
        const ca = A.getWorldCenter(); const cb = B.getWorldCenter();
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
    // 20 s at Standard accuracy). So bring the velocities back into agreement here, then give the
    // speed that costs back to the motion the joints allow. What the parts do as one free body is
    // no business of the joints between them: it keeps its momentum, and the spin it lost when
    // Planck pushed the parts back onto their pins without changing their speeds.
    const swingGroups = (() => {
      const group = new Map(); // dynamic body → its group
      swingJoints.forEach((s) => {
        const ends = [s.j.getBodyA(), s.j.getBodyB()];
        const moving = ends.filter((pb) => pb.isDynamic());
        const g = { joints: [s], bodies: new Set(moving), pinned: moving.length < 2 };
        moving.forEach((pb) => {
          const old = group.get(pb);
          if (!old || old === g) return;
          old.joints.forEach((x) => g.joints.push(x)); old.bodies.forEach((x) => g.bodies.add(x)); g.pinned = g.pinned || old.pinned;
        });
        g.bodies.forEach((pb) => group.set(pb, g));
      });
      return [...new Set(group.values())].map((g) => ({ ...g, bodies: [...g.bodies] }));
    })();
    // Gears and running motors also tie spins together, which this would undo.
    const tiedSpins = new Set();
    scene.links.forEach((l) => { if (l.kind === 'gear') [l.a, l.b].forEach((id) => tiedSpins.add(bodies.get(id))); });
    const centersBefore = new Map(); // bodies of unpinned groups → center of mass before the step
    function noteCenters() {
      swingGroups.forEach((g) => { if (!g.pinned) g.bodies.forEach((pb) => { const c = pb.getWorldCenter(); centersBefore.set(pb, { x: c.x, y: c.y }); }); });
    }
    function keepSwingSpeeds() {
      const touching = new Set();
      if (swingGroups.length) contactForces.forEach((f) => { touching.add(f.A); touching.add(f.B); });
      swingGroups.forEach((g) => {
        if (g.bodies.some((pb) => tiedSpins.has(pb)) || g.joints.some(({ j }) => j.isMotorEnabled && j.isMotorEnabled())) return;
        const at = new Map(g.bodies.map((pb) => { const v = pb.getLinearVelocity(), c = pb.getWorldCenter(); return [pb, { x: v.x, y: v.y, w: pb.getAngularVelocity(), cx: c.x, cy: c.y, im: invMassOf(pb), ii: invInertiaOf(pb) }]; }));
        const REST = { x: 0, y: 0, w: 0, cx: 0, cy: 0, im: 0, ii: 0 };
        const energy = (list) => list.reduce((sum, s) => sum + (s.im > 0 ? 0.5 * (s.x * s.x + s.y * s.y) / s.im : 0) + (s.ii > 0 ? 0.5 * s.w * s.w / s.ii : 0), 0);
        const parts = [...at.values()];
        const before = energy(parts);
        // How far each part was pushed back onto its pins, beyond its speed × the step.
        if (!g.pinned) at.forEach((s, pb) => { const c = centersBefore.get(pb); s.px = s.cx - c.x - sim.h * s.x; s.py = s.cy - c.y - sim.h * s.y; });
        if (!(before > 1e-12)) return;
        const pins = g.joints.map(({ j, weld }) => {
          const a = at.get(j.getBodyA()) || REST, b = at.get(j.getBodyB()) || REST;
          const pa = j.getAnchorA(), pb = j.getAnchorB();
          const ax = pa.x - a.cx, ay = pa.y - a.cy, bx = pb.x - b.cx, by = pb.y - b.cy;
          const k11 = a.im + b.im + a.ii * ay * ay + b.ii * by * by, k22 = a.im + b.im + a.ii * ax * ax + b.ii * bx * bx;
          const k12 = -a.ii * ax * ay - b.ii * bx * by;
          return { a, b, weld, ax, ay, bx, by, k11, k12, k22, det: k11 * k22 - k12 * k12 };
        }).filter((p) => p.det > 0);
        const tiny = 1e-18 * before;
        for (let pass = 0; pass < 20; pass++) {
          let worst = 0;
          pins.forEach((p) => {
            const { a, b } = p;
            if (p.weld && a.ii + b.ii > 0) { const L = (a.w - b.w) / (a.ii + b.ii); a.w -= a.ii * L; b.w += b.ii * L; }
            const dx = b.x - b.w * p.by - a.x + a.w * p.ay, dy = b.y + b.w * p.bx - a.y - a.w * p.ax;
            const Px = (p.k12 * dy - p.k22 * dx) / p.det, Py = (p.k12 * dx - p.k11 * dy) / p.det;
            a.x -= a.im * Px; a.y -= a.im * Py; a.w -= a.ii * (p.ax * Py - p.ay * Px);
            b.x += b.im * Px; b.y += b.im * Py; b.w += b.ii * (p.bx * Py - p.by * Px);
            worst = Math.max(worst, dx * dx + dy * dy);
          });
          if (worst < tiny) break;
        }
        const lost = before - energy(parts);
        // While something touches the parts a larger loss is a jolt, not a swing.
        const most = g.bodies.some((pb) => touching.has(pb)) ? 0.01 : 0.1;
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
      });
    }

    // The same for the two sides of a taut pulley rope, whose straight parts turn as the ends swing:
    // the speed at which the rope would lengthen goes back to the motion it allows.
    function keepPulleySpeeds() {
      pulleys.forEach((st, id) => {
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
        const f = Math.sqrt(before / after);
        sides.forEach((e) => { if (e.im > 0) { e.pb.setLinearVelocity(pl.Vec2(e.x * f, e.y * f)); if (e.ii > 0) e.pb.setAngularVelocity(e.w * f); } });
      });
    }

    sim.step = function step() {
      const h = sim.h;
      quadDrag.clear();
      contactForces.clear();
      sim.lastStep = h;
      applyForces();
      noteCenters();
      // Two objects that move a good part of their own size in a step could pass through each
      // other between steps, so those are checked along their whole path, as balls always are.
      fastBodies.forEach(({ pb, size }) => { const v = pb.getLinearVelocity(); pb.setBullet(Math.hypot(v.x, v.y) * h > 0.2 * size); });
      // Chains of rope links need more solver passes to stay together under load.
      world.step(h, solids.size ? 24 : VELOCITY_ITERATIONS, solids.size ? 8 : POSITION_ITERATIONS);
      keepLineSpeeds();
      keepSwingSpeeds();
      keepPulleySpeeds();
      sim.lastH = h;
      sim.t += h;
      noteContacts();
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
      return { x: p.x, y: p.y, angle: pb.getAngle() };
    };

    // Box2D updates each velocity before the position (semi-implicit Euler), so in free fall an
    // object ends each step ½gh² lower than the exact path, and kinetic plus gravitational
    // energy would fall by ½mg²h per second. Gravitational energy is therefore read at the
    // height half a step earlier, measured from the object's starting velocity, y − ½h(vy − vy0):
    // exact for free fall at every step, and the same as y at the start.
    const startVy = new Map(); // planck body → vertical velocity at the start
    bodies.forEach((pb) => startVy.set(pb, pb.getLinearVelocity().y));
    function energyLag(pb, vy) {
      return sim.t > 0 ? 0.5 * sim.lastH * (vy - (startVy.get(pb) || 0)) : 0;
    }

    sim.readBody = function readBody(id) {
      const pb = bodies.get(id);
      const b = S.bodyById(scene, id);
      if (!pb || !b) return null;
      const c = pb.getWorldCenter();
      const g = scene.world.gravity;
      const h = c.y - (scene.world.gpeZero || 0); // height above the zero of gravitational energy
      if (pb.isStatic()) {
        return { x: c.x, y: c.y, angle: pb.getAngle(), vx: 0, vy: 0, speed: 0, omega: 0, KE: 0, KEt: 0, KEr: 0, GPE: b.mass * g * h, px: 0, py: 0, fixed: true };
      }
      const v = pb.getLinearVelocity();
      const w = pb.getAngularVelocity();
      const m = pb.getMass();
      const lc = pb.getLocalCenter();
      const I = pb.getInertia() - m * (lc.x * lc.x + lc.y * lc.y);
      const KEt = 0.5 * m * (v.x * v.x + v.y * v.y);
      const KEr = 0.5 * I * w * w;
      return {
        x: c.x, y: c.y, angle: pb.getAngle(), vx: v.x, vy: v.y, speed: Math.hypot(v.x, v.y), omega: w,
        KE: KEt + KEr, KEt, KEr, GPE: m * g * (h - energyLag(pb, v.y)), px: m * v.x, py: m * v.y, fixed: false
      };
    };

    // The forces on one moving object in the latest step, each where it acts (world point, N):
    // weight W at the center of mass, normal reaction N and friction f at each contact,
    // spring force F_s, tension T and joint reaction R at attachments, and drag D. With
    // { hold: true } (for arrows on screen), a contact that ended within IMPACT_HOLD of
    // beginning still shows its strongest force.
    sim.forcesOn = function forcesOn(id, opts = {}) {
      const pb = bodies.get(id);
      if (!pb || pb.isStatic()) return [];
      // Before time starts no contact or joint has been solved yet, so read the forces from a
      // copy of the world advanced by one step: the forces acting at the start.
      if (!(sim.t > 0)) {
        if (!sim.probe) { sim.probe = createSim(scene); sim.probe.step(); }
        return sim.probe.forcesOn(id, opts);
      }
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
      contactForces.forEach(addContact);
      if (opts.hold) {
        recentContacts.forEach((r, contact) => {
          if (r.ended && sim.t - r.start < IMPACT_HOLD) addContact(r.f);
        });
      }
      const inv = 1 / sim.lastH;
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
          const T = pairTension(st, g);
          add(l.kind === 'spring' ? 'F_s' : 'T', surfacePoint(p, { x: p.x + u.x * reachLen, y: p.y + u.y * reachLen }), T * u.x, T * u.y);
          return;
        }
        if (l.kind === 'pulley') {
          // Tension along each straight part, toward its tangent point on the wheel.
          const ps = pulleys.get(l.id);
          if (!ps) return;
          const T = ps.lambda * inv;
          const g = S.pulleyGeometry({ x: l.px, y: l.py }, l.r, pa, pbw, ps.wind, ps.turn);
          if (atA) add('T', surfacePoint(pa, g.ta), -T * g.ua.x, -T * g.ua.y);
          if (atB) add('T', surfacePoint(pbw, g.tb), -T * g.ub.x, -T * g.ub.y);
          return;
        }
        if (l.kind === 'spring') {
          const st = springState(l);
          if (atA) add('F_s', surfacePoint(pa, towardB), st.tension * st.ux, st.tension * st.uy);
          if (atB) add('F_s', surfacePoint(pbw, towardA), -st.tension * st.ux, -st.tension * st.uy);
          return;
        }
        const label = l.kind === 'rod' || l.kind === 'rope' ? 'T' : 'R';
        const solid = solids.get(l.id);
        const sum = (list) => list.reduce((acc, { j, sign }) => { const f = j.getReactionForce(inv); acc.x += sign * f.x; acc.y += sign * f.y; return acc; }, { x: 0, y: 0 });
        let fa, fb;
        if (solid) {
          fa = sum(solid.endJoints.map((j) => ({ j, sign: -1 })));
          fb = sum(solid.endJointsB);
        } else {
          const j = joints.get(l.id);
          if (!j) return;
          // Planck reports the force on the joint's body B. Hinges and glue join b (body A) to a (body B).
          const f = j.getReactionForce(inv);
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
        const s = springState(l);
        return { length: s.L, extension: s.ext, tension: s.tension, EPE: 0.5 * l.k * s.ext * s.ext, pa: s.pa, pb: s.pb };
      }
      if (l.kind === 'pulley') {
        // One tension all along an ideal rope over a frictionless wheel.
        const ps = pulleys.get(id);
        const path = sim.pulleyPath(id);
        const force = ps && sim.t > 0 ? ps.lambda / sim.lastH : 0;
        return { length: path.total, slack: Math.max(0, l.length - path.total), sideA: path.segA, sideB: path.segB, force, pa: path.pa, pb: path.pb };
      }
      if (l.kind === 'gear') {
        // Speeds relative to each axle's base, and the torques the gear puts on each wheel.
        const g = gears.get(id);
        const rel = (w, j) => w.getAngularVelocity() - (j.getBodyA() === w ? j.getBodyB() : j.getBodyA()).getAngularVelocity();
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
          (solid ? solid.endJoints : [j]).forEach((jj) => { const f = jj.getReactionForce(1 / sim.lastH); fx += f.x; fy += f.y; });
          out.force = Math.hypot(fx, fy);
          if (l.kind === 'hinge') {
            out.torque = l.motor ? j.getMotorTorque(1 / sim.lastH) : 0;
            out.rate = j.getJointSpeed();
          }
        } catch (e) {
          out.force = 0;
        }
      } else if (l.kind === 'hinge') {
        out.torque = 0;
        out.rate = l.free && j ? j.getJointSpeed() : 0; // a free motor's object starts spinning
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
      scene.bodies.forEach((b) => {
        if (b.fixed) return;
        const r = sim.readBody(b.id);
        if (r) { KE += r.KE; GPE += r.GPE; }
      });
      scene.links.forEach((l) => {
        if (l.kind !== 'spring') return;
        const r = sim.readLink(l.id);
        if (r) EPE += r.EPE;
      });
      return { KE, GPE, EPE, E: KE + GPE + EPE };
    };

    // Elastic energy stored in the springs attached to one object.
    sim.attachedEPE = function attachedEPE(id) {
      let EPE = 0;
      scene.links.forEach((l) => {
        if (l.kind === 'spring' && (l.a === id || l.b === id)) EPE += sim.readLink(l.id).EPE;
      });
      return EPE;
    };

    // The current state of every object, to become the new starting setup.
    sim.capture = function capture() {
      const out = {};
      bodies.forEach((pb, id) => {
        const p = pb.getPosition();
        const v = pb.getLinearVelocity();
        out[id] = { x: p.x, y: p.y, angle: pb.getAngle(), vx: v.x, vy: v.y, omega: pb.getAngularVelocity() };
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
        f.setRestitution(b.restitution);
        if (!b.fixed) f.setDensity(b.mass / Math.max(S.area(b), 1e-9));
      }
      if (!b.fixed) { pb.resetMassData(); setTrueMass(pb, b); }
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
