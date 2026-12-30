// PanPhyMech: canvas rendering. Flat shapes with thin outlines on a metric grid,
// connectors, trails, velocity arrows, selection handles and placement previews.
(function (root) {
  const PPM = root.PPM = root.PPM || {};
  const S = PPM.scene;

  // An arc with an arrowhead at its end, in screen coordinates (y down). sweep < 0 turns
  // counterclockwise on screen. The arc stops at the arrowhead's base so the two meet.
  function arcArrow(cx, cy, R, start, sweep, head = 6) {
    const sgn = sweep < 0 ? -1 : 1;
    const end = start + sweep;
    const p = (a) => ({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) });
    const e = p(end);
    const d = { x: -Math.sin(end) * sgn, y: Math.cos(end) * sgn };
    const n = { x: Math.cos(end), y: Math.sin(end) };
    const base = { x: e.x - d.x * head * 0.45, y: e.y - d.y * head * 0.45 };
    return {
      start, end: end - sgn * ((head * 0.45) / R), anticlockwise: sgn < 0, from: p(start), to: p(end - sgn * ((head * 0.45) / R)),
      tip: { x: e.x + d.x * head * 0.55, y: e.y + d.y * head * 0.55 },
      left: { x: base.x + n.x * head * 0.5, y: base.y + n.y * head * 0.5 },
      right: { x: base.x - n.x * head * 0.5, y: base.y - n.y * head * 0.5 }
    };
  }

  const NICE = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500];
  const niceStep = (scale, px) => NICE.find((s) => s * scale >= px) || NICE[NICE.length - 1];

  function createRenderer(app, canvas, context) {
    const ctx = context || canvas.getContext('2d');
    const r = { canvas, ctx, w: 0, h: 0, dpr: 1, colors: {} };

    r.readColors = function readColors() {
      const cs = getComputedStyle(document.documentElement);
      const v = (name) => cs.getPropertyValue(name).trim();
      r.dark = document.documentElement.getAttribute('data-theme') === 'dark';
      r.colors = {
        bg: v('--stage'), grid: v('--stage-grid'), gridMajor: v('--stage-grid-major'), axis: v('--stage-axis'),
        floor: v('--floor'), floorLine: v('--floor-line'), ink: v('--ink'), ink2: v('--ink-2'), ink3: v('--ink-3'),
        accent: v('--accent'), surface: v('--surface'), pin: v('--pin'), link: v('--link'), rope: v('--rope'), vector: v('--vector'),
        forceW: v('--force-w'), forceN: v('--force-n'), forceF: v('--force-f'), forceT: v('--force-t'), forceS: v('--force-s'), forceR: v('--force-r'), forceD: v('--force-d'),
        motor: v('--good'), danger: v('--danger')
      };
    };

    r.resize = function resize() {
      const rect = canvas.getBoundingClientRect();
      r.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      r.w = Math.max(1, rect.width);
      r.h = Math.max(1, rect.height);
      canvas.width = Math.round(r.w * r.dpr);
      canvas.height = Math.round(r.h * r.dpr);
    };

    const cam = () => app.scene.camera;
    r.toScreen = (p) => ({ x: r.w / 2 + (p.x - cam().cx) * cam().scale, y: r.h / 2 - (p.y - cam().cy) * cam().scale });
    r.toWorld = (x, y) => ({ x: cam().cx + (x - r.w / 2) / cam().scale, y: cam().cy - (y - r.h / 2) / cam().scale });

    // Gear wheels this frame, and the angle of one tooth of each ring in its wheel's frame.
    let gearWheels = new Set();
    let gearPhase = new Map();
    function refreshGears() {
      crumpled = new Map();
      gearWheels = new Set(app.scene.bodies.filter((b) => S.isGearWheel(app.scene, b)).map((b) => b.id));
      gearPhase = gearWheels.size ? S.gearPhases(app.scene) : new Map();
    }
    // A ring of n teeth round pitch radius R (m) at world center c, turned to angle (rad):
    // trapezoid teeth half a tooth height either side of the pitch circle. Teeth stay visible
    // at every zoom: zoomed out, each is at least MIN_TOOTH px tall, and when the real teeth
    // would be packed closer than MIN_PITCH px, every k-th one is drawn so the rim still reads
    // as a gear and its turning shows.
    const MIN_TOOTH = 1.6, MIN_PITCH = 6;
    function gearRingPath(c, R, n, angle) {
      const s = cam().scale;
      const q = r.toScreen(c);
      const rs = R * s;
      if (rs < 3) { ctx.arc(q.x, q.y, Math.max(rs, 0.5), 0, Math.PI * 2); return; }
      const skip = Math.max(1, Math.ceil(MIN_PITCH / (S.GEAR_PITCH * s)));
      if (skip > 1) n = Math.max(6, Math.round(n / skip));
      const pitch = (2 * Math.PI * rs) / n; // screen px of rim per drawn tooth
      const h = Math.min(Math.max(pitch / Math.PI, MIN_TOOTH), rs * 0.2); // one module each side
      const step = (2 * Math.PI) / n;
      const tip = rs + h * 0.9, root = rs - h * 1.1;
      // Screen y points down, so world angles turn the other way on screen.
      const at = (rad, a) => ({ x: q.x + rad * Math.cos(a), y: q.y - rad * Math.sin(a) });
      for (let k = 0; k < n; k++) {
        const a = angle + k * step;
        [[root, a - 0.31 * step], [tip, a - 0.15 * step], [tip, a + 0.15 * step], [root, a + 0.31 * step]].forEach(([rad, ang], i) => {
          const p = at(rad, ang);
          if (k === 0 && i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        });
      }
      ctx.closePath();
    }
    const ringAngle = (b, pose, ring) => pose.angle + (gearPhase.get(`${b.id}:${ring}`) || 0);

    // A dented object is drawn squashed, not cut: the layers of material a dent pushed in are packed
    // behind it, closer together toward its face, and its sides wrinkle and bulge with them. This is
    // only a look: the bulge stays clear of the floor and of other objects.
    let crumpled = new Map(); // body id → { rings (on screen), look, pitch }, for this frame
    // How deep a layer lay before the dent, from how far behind the face it is now; and back.
    const layerDepth = (dent, d) => d + dent.depth * (1 - (1 - Math.min(1, d / dent.reach)) ** 2);
    const layerNow = (dent, m) => {
      const { depth: D, reach: L } = dent, B = L + 2 * D;
      return m >= L + D ? m - D : (L * (B - Math.sqrt(Math.max(0, B * B - 4 * D * m)))) / (2 * D);
    };
    function crumpleOf(b, pose, paths) {
      const known = crumpled.get(b.id);
      if (known && known.paths === paths) return known;
      const look = PPM.shapes.crumple(PPM.shapes.localOutline({ ...b, dents: null }), paths);
      // Layers as thick as the object's size suggests, but wide enough to see at this zoom.
      let pitch = look.size * 0.12;
      while (pitch * cam().scale < 7) pitch *= 2;
      const reach = Math.max(...S.vertices(S.drawn(b, pose)).map((p) => Math.hypot(p.x, p.y))) * 1.2;
      const others = app.scene.bodies.filter((o) => o.id !== b.id).map((o) => { const p = app.poseOf(o); return { o: S.drawn(o, p), p }; })
        .filter(({ o, p }) => Math.hypot(p.x - pose.x, p.y - pose.y) < reach + Math.hypot(S.extent(o).x, S.extent(o).y));
      const blocked = (q) => (app.scene.world.floor && q.y < 0) || others.some(({ o }) => S.containsPoint(o, q, 0));
      const rings = look.rings.map((ring) => ring.map((p) => {
        let out = 0;
        if (p.dent) {
          const { dent } = p, t = p.d / dent.reach, fade = (1 - t) ** 2 * (1 + 2 * t) * Math.min(1, t / 0.08);
          const most = Math.min(0.2 * dent.depth, 0.075 * look.size) * fade;
          out = most * (0.45 - 0.8 * Math.sin((2 * Math.PI * layerDepth(dent, p.d)) / pitch));
          const at = (k) => S.toWorld(pose, { x: p.x + k * p.nx, y: p.y + k * p.ny });
          for (let i = 0; i < 4 && out > 0 && blocked(at(out)); i++) out = i < 3 ? out / 2 : 0;
        }
        return r.toScreen(S.toWorld(pose, { x: p.x + out * p.nx, y: p.y + out * p.ny }));
      }));
      const made = { paths, rings, look, pitch };
      crumpled.set(b.id, made);
      return made;
    }

    const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
    // The packed layers of a dented object, each a band along the dent's face, darker where the
    // material is packed tighter. Bands are painted from the farthest layer to the nearest.
    function drawLayers(b, pose, col) {
      const dents = pose.dents || b.dents;
      if (!dents) return;
      const { look, pitch } = crumpleOf(b, pose, dents.paths), s = cam().scale, bands = [];
      look.dents.forEach((dent) => {
        for (let half = 1; ; half++) {
          const d = Math.min(dent.reach, layerNow(dent, (half * pitch) / 2)), t = d / dent.reach;
          bands.push({ dent, d, t, color: mix(col.fill, col.stroke, (1 - t) * 0.35 + (half % 2 ? 0.5 * Math.sqrt(1 - t) : 0)) });
          if (d >= dent.reach) break;
        }
      });
      if (!bands.length) return;
      ctx.save();
      bodyPath(b, pose);
      ctx.clip('evenodd');
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      bands.sort((p, q) => q.t - p.t).forEach(({ dent, d, color }) => {
        ctx.beginPath();
        dent.points.forEach(([x, y], i) => { const q = r.toScreen(S.toWorld(pose, { x, y })); if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); });
        ctx.strokeStyle = color;
        ctx.lineWidth = 2 * d * s;
        ctx.stroke();
      });
      ctx.restore();
    }

    function bodyPath(b, pose) {
      const s = cam().scale;
      const c = r.toScreen(pose);
      const dents = pose.dents || b.dents, paths = dents ? dents.paths : b.kind === 'custom' ? b.paths : null;
      ctx.beginPath();
      if (dents) {
        crumpleOf(b, pose, paths).rings.forEach((ring) => {
          ring.forEach((q, i) => { if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); });
          ctx.closePath();
        });
        return;
      }
      if (paths) {
        // Every ring of every polygon; filled with the even–odd rule, holes stay open.
        paths.forEach((poly) => poly.forEach((ring) => {
          ring.forEach(([x, y], i) => {
            const q = r.toScreen(S.toWorld(pose, { x, y }));
            if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
          });
          ctx.closePath();
        }));
        return;
      }
      if (b.kind === 'ball') {
        if (gearWheels.has(b.id)) gearRingPath(pose, b.r, S.rimTeeth(b), ringAngle(b, pose, 0));
        else ctx.arc(c.x, c.y, b.r * s, 0, Math.PI * 2);
        return;
      }
      S.vertices(b).forEach((p, i) => {
        const q = r.toScreen(S.toWorld(pose, p));
        if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
      });
      ctx.closePath();
    }

    function drawGrid() {
      const s = cam().scale;
      const minor = niceStep(s, 22);
      const major = niceStep(s, 110);
      const tl = r.toWorld(0, 0);
      const br = r.toWorld(r.w, r.h);
      const lines = (step, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = Math.ceil(tl.x / step) * step; x <= br.x; x += step) {
          const X = Math.round(r.toScreen({ x, y: 0 }).x) + 0.5;
          ctx.moveTo(X, 0); ctx.lineTo(X, r.h);
        }
        for (let y = Math.ceil(br.y / step) * step; y <= tl.y; y += step) {
          const Y = Math.round(r.toScreen({ x: 0, y }).y) + 0.5;
          ctx.moveTo(0, Y); ctx.lineTo(r.w, Y);
        }
        ctx.stroke();
      };
      if (app.display.grid) {
        lines(minor, r.colors.grid);
        lines(major, r.colors.gridMajor);
      }
      // Axes through the origin, with meter labels on the major lines.
      const o = r.toScreen({ x: 0, y: 0 });
      ctx.strokeStyle = r.colors.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.round(o.x) + 0.5, 0); ctx.lineTo(Math.round(o.x) + 0.5, r.h);
      if (!app.scene.world.floor) { ctx.moveTo(0, Math.round(o.y) + 0.5); ctx.lineTo(r.w, Math.round(o.y) + 0.5); }
      ctx.stroke();
      if (!app.display.grid) return;
      ctx.fillStyle = r.colors.ink3;
      ctx.font = '500 10.5px "IBM Plex Mono", ui-monospace, monospace';
      const fmt = (v) => (Math.abs(v) < 1e-9 ? '0' : String(Number(v.toPrecision(6))));
      const labelY = Math.min(Math.max(o.y + 14, 14), r.h - 6);
      ctx.textAlign = 'center';
      for (let x = Math.ceil(tl.x / major) * major; x <= br.x; x += major) {
        if (Math.abs(x) < 1e-9) continue;
        ctx.fillText(fmt(x), r.toScreen({ x, y: 0 }).x, labelY);
      }
      const labelX = Math.min(Math.max(o.x - 6, 30), r.w - 6);
      ctx.textAlign = 'right';
      for (let y = Math.ceil(br.y / major) * major; y <= tl.y; y += major) {
        if (Math.abs(y) < 1e-9) continue;
        ctx.fillText(fmt(y), labelX, r.toScreen({ x: 0, y }).y + 3.5);
      }
      ctx.textAlign = 'left';
      ctx.fillText('m', Math.min(Math.max(o.x + 5, 4), r.w - 14), Math.max(12, Math.min(r.toScreen({ x: 0, y: tl.y }).y + 12, r.h - 4)));
    }

    function drawFloor() {
      if (!app.scene.world.floor) return;
      const y = r.toScreen({ x: 0, y: 0 }).y;
      if (y > r.h) return;
      ctx.fillStyle = r.colors.floor;
      ctx.fillRect(0, y, r.w, r.h - y);
      // Hatching under the surface line, like a textbook ground.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, y, r.w, Math.min(14, r.h - y));
      ctx.clip();
      ctx.strokeStyle = r.colors.floorLine;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = -20; x < r.w + 20; x += 10) { ctx.moveTo(x, y + 14); ctx.lineTo(x + 12, y); }
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = r.colors.floorLine;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y); ctx.lineTo(r.w, y);
      ctx.stroke();
    }

    // The height where gravitational energy is zero, when it is not the floor.
    function drawEnergyZero() {
      const y0 = app.scene.world.gpeZero || 0;
      if (Math.abs(y0) < 1e-9) return;
      const y = Math.round(r.toScreen({ x: 0, y: y0 }).y) + 0.5;
      if (y < 0 || y > r.h) return;
      ctx.strokeStyle = r.colors.ink3;
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(0, y); ctx.lineTo(r.w, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = r.colors.ink3;
      ctx.font = 'italic 600 11px Figtree, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('Ep = 0', r.w - 8, y - 5);
    }

    function hatch(b, pose, color) {
      ctx.save();
      bodyPath(b, pose);
      ctx.clip('evenodd');
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.2;
      const c = r.toScreen(pose);
      const e = S.extent(b);
      const R = Math.hypot(e.x, e.y) * cam().scale + 4;
      ctx.beginPath();
      for (let d = -R * 2; d < R * 2; d += 7) { ctx.moveTo(c.x + d - R, c.y + R); ctx.lineTo(c.x + d + R, c.y - R); }
      ctx.stroke();
      ctx.restore();
    }

    function drawBody(b) {
      const pose = app.poseOf(b);
      const col = S.colorOf(b);
      const s = cam().scale;
      bodyPath(b, pose);
      ctx.fillStyle = col.fill;
      ctx.fill('evenodd');
      drawLayers(b, pose, col);
      if (b.fixed) hatch(b, pose, col.stroke);
      bodyPath(b, pose);
      ctx.lineJoin = 'round';
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = col.stroke;
      ctx.stroke();
      const c = r.toScreen(pose);
      if (b.kind === 'ball' || b.kind === 'polygon') {
        // A spoke shows the rotation.
        const R = b.r * s;
        if (R > 5) {
          ctx.save();
          if (pose.dents || b.dents) { bodyPath(b, pose); ctx.clip('evenodd'); } // not across a dent
          ctx.strokeStyle = col.stroke;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(c.x, c.y);
          ctx.lineTo(c.x + Math.cos(pose.angle) * R * 0.92, c.y - Math.sin(pose.angle) * R * 0.92);
          ctx.stroke();
          ctx.restore();
        }
      }
      // Center of mass.
      if (!b.fixed && Math.min(S.extent(b).x, S.extent(b).y) * s > 7) {
        ctx.fillStyle = col.stroke;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // A compound gear's smaller rings, drawn after every wheel: the wheel a ring meshes with
    // overlaps the rim behind it, and the ring must stay in sight where their teeth meet.
    function drawRings(b) {
      if (!gearWheels.has(b.id) || !(b.rings && b.rings.length)) return;
      const pose = app.poseOf(b);
      const col = S.colorOf(b);
      b.rings.forEach((n, i) => {
        ctx.beginPath();
        gearRingPath(pose, S.gearRadius(n), n, ringAngle(b, pose, i + 1));
        ctx.fillStyle = col.fill;
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = col.stroke;
        ctx.stroke();
      });
      const c = r.toScreen(pose);
      const R = S.gearRadius(b.rings[b.rings.length - 1]) * cam().scale;
      if (R > 5) {
        ctx.strokeStyle = col.stroke;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x + Math.cos(pose.angle) * R * 0.92, c.y - Math.sin(pose.angle) * R * 0.92);
        ctx.stroke();
      }
    }

    function outline(b, color, width) {
      const pose = app.poseOf(b);
      bodyPath(b, pose);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    function anchorMount(p, color) {
      // A small hatched block: this end is fixed to the background.
      const q = r.toScreen(p);
      ctx.fillStyle = r.colors.pin;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.rect(q.x - 6, q.y - 6, 12, 12);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(q.x - 6, q.y + 2); ctx.lineTo(q.x + 2, q.y - 6);
      ctx.moveTo(q.x - 2, q.y + 6); ctx.lineTo(q.x + 6, q.y - 2);
      ctx.stroke();
    }

    // The massless knot where two joined connectors meet.
    function drawKnot(p, color) {
      const q = r.toScreen(p);
      ctx.fillStyle = color;
      ctx.strokeStyle = r.colors.surface;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(q.x, q.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    function knotOf(l) {
      const end = S.joinedEnd(app.scene, l);
      return end ? S.endPoint(app.scene, l[end], l['l' + end], app.poseOf) : null;
    }

    function linkEnds(l) {
      const pa = S.endPoint(app.scene, l.a, l.la, app.poseOf);
      const pb = S.endPoint(app.scene, l.b, l.lb, app.poseOf);
      return [pa, pb];
    }

    function drawSpring(pa, pb, color, width = 1.6, dashed = false, coils = 9) {
      const A = r.toScreen(pa);
      const B = r.toScreen(pb);
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const L = Math.hypot(dx, dy);
      if (L < 1) return;
      const ux = dx / L; const uy = dy / L;
      const nx = -uy; const ny = ux;
      const amp = Math.max(5, Math.min(10, 0.09 * cam().scale));
      const lead = Math.min(10, L * 0.12);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.setLineDash(dashed ? [5, 4] : []);
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(A.x + ux * lead, A.y + uy * lead);
      const body = L - 2 * lead;
      for (let i = 0; i < coils * 2; i++) {
        const t = (i + 0.5) / (coils * 2);
        const side = i % 2 ? -1 : 1;
        ctx.lineTo(A.x + ux * (lead + body * t) + nx * amp * side, A.y + uy * (lead + body * t) + ny * amp * side);
      }
      ctx.lineTo(B.x - ux * lead, B.y - uy * lead);
      ctx.lineTo(B.x, B.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    function drawRod(pa, pb, color, dashed = false) {
      const A = r.toScreen(pa);
      const B = r.toScreen(pb);
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      ctx.lineWidth = 4.5;
      ctx.setLineDash(dashed ? [6, 5] : []);
      ctx.beginPath();
      ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineCap = 'butt';
      [A, B].forEach((p) => { ctx.fillStyle = r.colors.pin; ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2); ctx.fill(); });
    }

    // The control point of a slack rope: a parabola with the rope's length, sagging under gravity.
    function ropeSag(A, B, d, length) {
      if (!(length > d * 1.003)) return null;
      const s = cam().scale;
      // The parabola's length for a sag h, from its slope, which changes evenly along x.
      const across = Math.max(Math.abs(B.x - A.x) / s, 1e-6), down = (B.y - A.y) / s;
      const part = (v) => (v * Math.hypot(v, across) + across * across * Math.asinh(v / across)) / 2;
      const long = (h) => (part(down + 4 * h) - part(down - 4 * h)) / (8 * h);
      let lo = 0, hi = length;
      for (let i = 0; i < 40; i++) { const h = (lo + hi) / 2; if (long(h) < length) lo = h; else hi = h; }
      return { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 + (lo + hi) * s };
    }
    // Points along a slack rope as drawn, on screen; null for a taut one.
    r.ropePoints = function ropePoints(l) {
      const solid = l.solid && app.sim && !app.simStale ? app.sim.solidPoints(l.id) : null;
      if (solid) return solid.map((p) => r.toScreen(p));
      if (S.joinPair(app.scene, l)) return null;
      const pa = S.endPoint(app.scene, l.a, l.la, app.poseOf), pb = S.endPoint(app.scene, l.b, l.lb, app.poseOf);
      const A = r.toScreen(pa), B = r.toScreen(pb);
      const C = ropeSag(A, B, Math.hypot(pb.x - pa.x, pb.y - pa.y), l.length);
      if (!C) return null;
      return Array.from({ length: 25 }, (_, i) => { const t = i / 24, u = 1 - t; return { x: u * u * A.x + 2 * u * t * C.x + t * t * B.x, y: u * u * A.y + 2 * u * t * C.y + t * t * B.y }; });
    };

    function drawRope(pa, pb, length, color, dashed = false) {
      const A = r.toScreen(pa);
      const B = r.toScreen(pb);
      const d = Math.hypot(pb.x - pa.x, pb.y - pa.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash(dashed ? [5, 4] : []);
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      const C = ropeSag(A, B, d, length);
      if (C) ctx.quadraticCurveTo(C.x, C.y, B.x, B.y);
      else ctx.lineTo(B.x, B.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // A pulley: the wheel, and the rope from end a onto the wheel, round it and off to end b,
    // along the same path the simulation uses. A slack rope sags on both sides, sharing the
    // slack in proportion to their lengths; a vertical side bows outward, away from the wheel.
    function pulleyPath(l) {
      return app.sim && !app.simStale ? app.sim.pulleyPath(l.id) : S.pulleyPath(app.scene, l, app.poseOf);
    }
    function drawWheel(c, radius, color, dashed = false) {
      const q = r.toScreen(c);
      const R = Math.max(4, radius * cam().scale);
      ctx.setLineDash(dashed ? [4, 3] : []);
      ctx.fillStyle = r.colors.pin;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(q.x, q.y, R, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // The groove the rope runs in.
      if (R > 9) {
        ctx.lineWidth = 1;
        ctx.globalAlpha *= 0.45;
        ctx.beginPath();
        ctx.arc(q.x, q.y, R - 3.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha /= 0.45;
      }
      ctx.setLineDash([]);
      // A mount below the axle, as on a hinge pinned to the background: the wheel is fixed.
      if (R > 9) {
        ctx.fillStyle = r.colors.ink3;
        ctx.globalAlpha *= 0.5;
        ctx.beginPath();
        ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - 6, q.y + Math.min(11, R - 2)); ctx.lineTo(q.x + 6, q.y + Math.min(11, R - 2)); ctx.closePath();
        ctx.fill();
        ctx.globalAlpha /= 0.5;
      }
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(q.x, q.y, Math.min(3, R * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }
    // A straight part of the rope from p to q (world), sagging when it has extra length.
    // wheelAt ('start' or 'end') is the end on the wheel's rim: a slack side leaves the rim along
    // the tangent, as a rope hanging off a wheel does, so it never cuts into the wheel.
    function ropePart(p, q, extra, c, radius, wheelAt) {
      const A = r.toScreen(p);
      const B = r.toScreen(q);
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (!(extra > 0.002 * d) || d < 1e-6) { ctx.lineTo(B.x, B.y); return; }
      const s = cam().scale;
      const sag = Math.min(d / 2, Math.sqrt((3 * d * extra) / 8)); // the sag of a parabola that long (m)
      const ux = (B.x - A.x) / (d * s), uy = (B.y - A.y) / (d * s);
      let nx = -uy, ny = ux;
      if (Math.abs(ny) > 0.2) { if (ny < 0) { nx = -nx; ny = -ny; } } else {
        const W = r.toScreen(c);
        if (nx * ((A.x + B.x) / 2 - W.x) < 0) { nx = -nx; ny = -ny; }
      }
      if (!wheelAt) {
        ctx.quadraticCurveTo((A.x + B.x) / 2 + nx * 2 * sag * s, (A.y + B.y) / 2 + ny * 2 * sag * s, B.x, B.y);
        return;
      }
      // A cubic whose control point beside the wheel lies on the tangent line, and the other one
      // offset sideways. Its greatest offset is 4/9 of that, so 9/4 × sag gives the same sag. Near
      // the wheel it bends away as 3h·x²/d², which stays outside the rim (x²/2r) while h < d²/6r.
      const h = Math.min((9 / 4) * sag, (0.9 * d * d) / (6 * radius)) * s;
      const third = (d * s) / 3;
      const c1 = { x: A.x + ux * third, y: A.y + uy * third };
      const c2 = { x: B.x - ux * third, y: B.y - uy * third };
      const off = wheelAt === 'end' ? c1 : c2;
      off.x += nx * h; off.y += ny * h;
      ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, B.x, B.y);
    }
    function drawPulleyRope(path, length, color, dashed = false) {
      const slack = Math.max(0, length - path.total);
      const straight = path.segA + path.segB;
      const share = (seg) => (straight > 1e-9 ? (slack * seg) / straight : 0);
      const A = r.toScreen(path.pa);
      const q = r.toScreen(path.c);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.setLineDash(dashed ? [5, 4] : []);
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      const radius = Math.hypot(path.ta.x - path.c.x, path.ta.y - path.c.y);
      ropePart(path.pa, path.ta, share(path.segA), path.c, radius, path.offWheel ? null : 'end');
      // Screen angles run the other way from world angles (y is down).
      // A rope that has come off the wheel runs straight from end to end.
      if (!path.offWheel) {
        const R = Math.max(4, (Math.hypot(path.ta.x - path.c.x, path.ta.y - path.c.y)) * cam().scale);
        // An arc of more than a whole turn would end where it starts, so whole turns are drawn first.
        const turn = 2 * Math.PI;
        if (path.wrap >= turn) ctx.arc(q.x, q.y, R, -path.angleA, -path.angleA + path.wind * turn, path.wind < 0);
        ctx.arc(q.x, q.y, R, -path.angleA, -path.angleA + path.wind * (path.wrap % turn), path.wind < 0);
      }
      ropePart(path.tb, path.pb, share(path.segB), path.c, radius, path.offWheel ? null : 'start');
      ctx.stroke();
      ctx.setLineDash([]);
    }
    function drawPulley(l, sel, hov) {
      const path = pulleyPath(l);
      if (!path) return;
      const color = sel ? r.colors.accent : hov ? r.colors.ink : r.colors.ink2;
      // The wheel first, so the rope lies on its rim.
      drawWheel(path.c, l.r, color);
      const loose = S.looseLine(app.scene, l, app.poseOf); // off the wheel, once the spring joined to it has snapped
      if (loose) drawRope(...loose, 0, sel ? r.colors.accent : r.colors.rope);
      else drawPulleyRope(path, l.length, sel ? r.colors.accent : r.colors.rope);
      if (!l.a) anchorMount(loose ? loose[0] : path.pa, color);
      if (!l.b) anchorMount(loose ? loose[0] : path.pb, color);
      const knot = knotOf(l);
      if (knot) drawKnot(knot, color);
    }

    function drawHinge(l, p, selected) {
      const q = r.toScreen(p);
      const ink = selected ? r.colors.accent : r.colors.ink2;
      if (l.kind === 'weld') {
        // Glue: a solid diamond, so it never looks like a delete cross.
        ctx.fillStyle = ink;
        ctx.strokeStyle = r.colors.surface;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(q.x, q.y - 7); ctx.lineTo(q.x + 7, q.y); ctx.lineTo(q.x, q.y + 7); ctx.lineTo(q.x - 7, q.y); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = r.colors.pin;
        ctx.beginPath();
        ctx.arc(q.x, q.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
        if (!l.b) {
          ctx.strokeStyle = ink;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(q.x - 8, q.y + 11); ctx.lineTo(q.x + 8, q.y + 11);
          ctx.moveTo(q.x - 6, q.y + 11); ctx.lineTo(q.x - 9, q.y + 14);
          ctx.moveTo(q.x, q.y + 11); ctx.lineTo(q.x - 3, q.y + 14);
          ctx.moveTo(q.x + 6, q.y + 11); ctx.lineTo(q.x + 3, q.y + 14);
          ctx.stroke();
        }
        return;
      }
      if (!l.b && !l.free) {
        // Pinned to the background: a small mount behind the pin.
        ctx.fillStyle = r.colors.ink3;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - 7, q.y + 11); ctx.lineTo(q.x + 7, q.y + 11); ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (l.motor) {
        // An arrow around the axle shows which way the motor turns.
        // Positive speed is counterclockwise, which is a negative sweep on screen.
        const dir = l.dir === 1 || l.dir === -1 ? l.dir : (l.speed || 0) >= 0 ? 1 : -1;
        const a = arcArrow(q.x, q.y, 11, dir > 0 ? Math.PI * 0.2 : Math.PI * 0.8, -dir * Math.PI * 1.4, 7);
        ctx.strokeStyle = r.colors.motor;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(q.x, q.y, 11, a.start, a.end, a.anticlockwise);
        ctx.stroke();
        ctx.lineCap = 'butt';
        ctx.fillStyle = r.colors.motor;
        ctx.beginPath();
        ctx.moveTo(a.tip.x, a.tip.y); ctx.lineTo(a.left.x, a.left.y); ctx.lineTo(a.right.x, a.right.y); ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = r.colors.pin;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(q.x, q.y, 5.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(q.x, q.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // A gear is drawn by its wheels' teeth. Selected or hovered, its two meshing rings are
    // outlined; while it cannot turn them, a dashed line joins their centers.
    function drawGear(l, sel, hov) {
      const A = S.bodyById(app.scene, l.a), B = S.bodyById(app.scene, l.b);
      if (!A || !B) return;
      const pa = app.poseOf(A), pb = app.poseOf(B);
      if (S.gearProblem(app.scene, l)) {
        const P = r.toScreen(pa), Q = r.toScreen(pb);
        ctx.strokeStyle = sel ? r.colors.accent : r.colors.danger;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.lineTo(Q.x, Q.y); ctx.stroke();
        ctx.setLineDash([]);
      }
      if (!sel && !hov) return;
      [[A, pa, l.ra], [B, pb, l.rb]].forEach(([w, pose, ring]) => {
        const n = S.ringTeeth(w, ring);
        ctx.beginPath();
        gearRingPath(pose, S.gearRadius(n), n, ringAngle(w, pose, ring));
        ctx.strokeStyle = r.colors.accent;
        ctx.lineWidth = sel ? 2.6 : 1.4;
        ctx.lineJoin = 'round';
        ctx.stroke();
      });
    }

    // A solid rod or rope as simulated: a thick line through its segments' joints.
    function drawSolid(l, color) {
      const pts = app.sim && !app.simStale ? app.sim.solidPoints(l.id) : null;
      if (!pts) return false;
      const th = (l.kind === 'rope' ? 0.03 : 0.06) * cam().scale;
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(l.kind === 'rope' ? 3 : 5, th);
      ctx.beginPath();
      pts.forEach((p, i) => { const q = r.toScreen(p); if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); });
      ctx.stroke();
      // Dots at the joints show it is made of links.
      if (l.kind === 'rope' && cam().scale * (l.length / (pts.length - 1)) > 8) {
        ctx.fillStyle = r.colors.pin;
        pts.forEach((p) => { const q = r.toScreen(p); ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1, ctx.lineWidth * 0.22), 0, Math.PI * 2); ctx.fill(); });
      }
      ctx.lineCap = 'butt';
      return true;
    }

    function drawLink(l) {
      const sel = !r.exporting && app.isSelected('link', l.id);
      const hov = !r.exporting && app.hover && app.hover.type === 'link' && app.hover.id === l.id;
      const [pa, pb] = linkEnds(l);
      const color = sel ? r.colors.accent : hov ? r.colors.ink : r.colors.link;
      if (l.kind === 'hinge' || l.kind === 'weld') { drawHinge(l, pa, sel || hov); return; }
      if (l.kind === 'gear') { drawGear(l, sel, hov); return; }
      if (l.kind === 'pulley') { drawPulley(l, sel, hov); return; }
      const pieces = S.snappedPieces(app.scene, l, app.poseOf);
      if (pieces) [pieces.a, pieces.b].forEach(([p, q]) => drawSpring(p, q, color, sel ? 2.2 : 1.7, false, 4));
      else if (l.kind === 'spring') drawSpring(pa, pb, color, sel ? 2.2 : 1.7);
      else if (l.solid && drawSolid(l, sel ? r.colors.accent : l.kind === 'rope' ? r.colors.rope : color)) { /* drawn from its bodies */ }
      else if (l.kind === 'rod') drawRod(pa, pb, color);
      else if (l.kind === 'rope') drawRope(pa, pb, S.looseLine(app.scene, l, app.poseOf) ? 0 : l.length, sel ? r.colors.accent : r.colors.rope);
      if (!l.a) anchorMount(pa, color);
      if (!l.b) anchorMount(pb, color);
      const knot = knotOf(l);
      if (knot) drawKnot(knot, color);
    }

    function drawTrails() {
      const rec = app.recorder;
      if (!rec || rec.t.length < 2) return;
      const n = rec.t.length;
      const stride = Math.max(1, Math.ceil(n / 1500));
      app.scene.bodies.forEach((b) => {
        if (b.fixed || !S.shows(b, 'trails', app.display)) return;
        const xs = rec.cols.get(b.id + ':x');
        const ys = rec.cols.get(b.id + ':y');
        if (!xs) return;
        const col = S.colorOf(b);
        ctx.strokeStyle = col.stroke;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < n; i += stride) {
          const q = r.toScreen({ x: xs[i], y: ys[i] });
          if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
        }
        const last = r.toScreen({ x: xs[n - 1], y: ys[n - 1] });
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
        // Strobe dots every 0.1 s, like a multiflash photograph. One to a pixel, and none off the
        // screen: a long run passes the same places over and over, and painting every dot slows it.
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = col.stroke;
        const every = Math.max(1, Math.round(0.1 / rec.interval));
        const drawn = new Set();
        ctx.beginPath();
        for (let i = 0; i < n; i += every) {
          const q = r.toScreen({ x: xs[i], y: ys[i] });
          if (q.x < -2 || q.y < -2 || q.x > r.w + 2 || q.y > r.h + 2) continue;
          const pixel = Math.round(q.x) * 1e5 + Math.round(q.y);
          if (drawn.has(pixel)) continue;
          drawn.add(pixel);
          ctx.moveTo(q.x + 2, q.y);
          ctx.arc(q.x, q.y, 2, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.globalAlpha = 1;
      });
    }

    // An outline in the stage color keeps an arrow readable where it crosses an object.
    // A broken arrow (too long to draw to scale) gets a break mark across the middle of its shaft.
    function arrow(from, to, color, label, outline, broken) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const L = Math.hypot(dx, dy);
      if (L < 4) return;
      const ux = dx / L; const uy = dy / L;
      const shape = (width, ink, headOutline = 0) => {
        ctx.strokeStyle = ink;
        ctx.fillStyle = ink;
        ctx.lineWidth = width;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x - ux * 7, to.y - uy * 7);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(to.x, to.y);
        ctx.lineTo(to.x - ux * 10 - uy * 5, to.y - uy * 10 + ux * 5);
        ctx.lineTo(to.x - ux * 10 + uy * 5, to.y - uy * 10 - ux * 5);
        ctx.closePath();
        ctx.fill();
        if (headOutline) { ctx.lineWidth = headOutline; ctx.stroke(); }
      };
      // Match the head's border to the exposed shaft border: (3.5 - 2.2) / 2.
      if (outline) shape(3.5, r.colors.bg, 1.3);
      shape(2.2, color);
      if (broken && L > 40) {
        // Two parallel slashes with a gap between them, the usual sign for "not to scale".
        const mx = from.x + dx * 0.45; const my = from.y + dy * 0.45;
        const gap = 3; const half = 6;
        const sx = 0.5 * ux - 0.866 * uy; const sy = 0.5 * uy + 0.866 * ux; // 60° to the shaft
        ctx.lineCap = 'butt';
        ctx.strokeStyle = r.colors.bg;
        ctx.lineWidth = 2 * gap;
        ctx.beginPath();
        ctx.moveTo(mx - ux * gap, my - uy * gap);
        ctx.lineTo(mx + ux * gap, my + uy * gap);
        ctx.stroke();
        ctx.lineCap = 'round';
        [-gap, gap].forEach((d) => {
          const cx = mx + ux * d; const cy = my + uy * d;
          const slash = (width, ink) => {
            ctx.strokeStyle = ink;
            ctx.lineWidth = width;
            ctx.beginPath();
            ctx.moveTo(cx - sx * half, cy - sy * half);
            ctx.lineTo(cx + sx * half, cy + sy * half);
            ctx.stroke();
          };
          if (outline) slash(3.5, r.colors.bg);
          slash(1.8, color);
        });
        ctx.lineCap = 'butt';
      }
      ctx.lineJoin = 'miter';
      if (label) {
        // "F_s" draws F with a small upright s below it.
        const [main, sub] = label.split('_');
        ctx.font = 'italic 600 12px Figtree, system-ui, sans-serif';
        ctx.textAlign = 'left';
        const text = (t, x, y) => {
          if (outline) { ctx.lineWidth = 1.5; ctx.strokeStyle = r.colors.bg; ctx.strokeText(t, x, y); }
          ctx.fillText(t, x, y);
        };
        text(main, to.x + 5, to.y - 5);
        if (sub) {
          const w = ctx.measureText ? ctx.measureText(main).width : main.length * 7.5;
          ctx.font = '600 9px Figtree, system-ui, sans-serif';
          text(sub, to.x + 6 + w, to.y - 2);
        }
      }
    }

    // Set by the sliders on the scene: a multiple of the usual length of velocity or force arrows.
    r.arrowLength = (key) => (app.arrowLength && app.arrowLength[key]) || 1;

    function drawVectors(vectors, labels) {
      vectors.forEach(({ b, v }) => {
        const speed = Math.hypot(v.vx, v.vy);
        const pose = app.poseOf(b);
        // 0.25 s of motion at ×1 length, capped (and marked broken) so fast objects keep their
        // arrow on screen. Longer arrows raise the cap; shorter ones keep it, so they reach higher speeds.
        const k = r.arrowLength('vectors');
        const full = 0.25 * k * speed * cam().scale;
        const len = Math.min(full, 160 * Math.max(1, k));
        const from = r.toScreen(pose);
        arrow(from, { x: from.x + (v.vx / speed) * len, y: from.y - (v.vy / speed) * len }, r.colors.vector, labels.velocity(b), false, full > len);
      });
    }

    // Force arrows on every moving object that shows them or, when some of those are selected, a
    // free-body diagram of just those, each force drawn from where it acts. The heaviest object shown has its weight drawn
    // a little longer than it looks (60–160 px). Returns arrows in world coordinates at a
    // given camera scale, so Fit can make room for them too. A force over three times that weight
    // is drawn three times as long and marked broken, since it is not to scale (shorter arrows, by the
    // sliders, reach larger forces before that).
    r.forceArrows = function forceArrows(scale, k = r.arrowLength('forces')) {
      const { list, ref, unit } = drawnScale = forceScale(scale, k);
      const most = 3 / Math.min(1, k);
      return list.map((f) => {
        const F = Math.hypot(f.fx, f.fy);
        if (F < 0.01 * ref) return null;
        const broken = F > most * ref;
        const len = unit * (broken ? most : F / ref);
        return { from: { x: f.x, y: f.y }, to: { x: f.x + (f.fx / F) * len, y: f.y + (f.fy / F) * len }, label: f.label, body: f.body, broken };
      }).filter(Boolean);
    };

    // The scale the forces were last drawn at, for the readout.
    let drawnScale = { ref: 0, unit: 0 };

    // The forces shown, and their scale: a force of ref newtons is drawn unit meters long.
    function forceScale(scale, k) {
      const none = { list: [], ref: 0, unit: 0 };
      if (!app.sim || app.simStale || !app.sim.forcesOn) return none;
      const moving = app.scene.bodies.filter((b) => !b.fixed && S.shows(b, 'forces', app.display));
      if (!moving.length) return none;
      const picked = app.selectedBodies().map((id) => S.bodyById(app.scene, id)).filter((b) => b && moving.includes(b));
      const shown = picked.length ? picked : moving;
      const list = shown.flatMap((b) => app.sim.forcesOn(b.id, { hold: true }).map((f) => ({ ...f, body: b.id })));
      const heaviest = shown.reduce((m, b) => (!m || b.mass > m.mass ? b : m), null);
      let ref = heaviest ? Math.abs(app.scene.world.gravity) * heaviest.mass : 0;
      if (!(ref > 0)) ref = Math.max(0, ...list.map((f) => Math.hypot(f.fx, f.fy)));
      if (!(ref > 0)) return none;
      const e = heaviest ? S.extent(heaviest) : { x: 0.25, y: 0.25 };
      return { list, ref, unit: (k * Math.min(160, Math.max(60, 2.4 * Math.max(e.x, e.y) * scale))) / scale };
    }

    // The scale of one kind of arrow as an example, { value, length } in SI units: a round force
    // near the reference, or 1 m/s. Null while no forces are shown.
    r.arrowScale = function arrowScale(key) {
      const k = r.arrowLength(key);
      if (key === 'vectors') return { value: 1, length: 0.25 * k };
      const { ref, unit } = drawnScale;
      if (!(ref > 0)) return null;
      const p = 10 ** Math.floor(Math.log10(ref));
      const value = [5, 2, 1].find((n) => n * p <= ref * (1 + 1e-9)) * p;
      return { value, length: (unit * value) / ref };
    };

    // Moving objects with a velocity arrow, and their velocities.
    function movingWithSpeed() {
      if (!app.sim) return [];
      return app.scene.bodies.flatMap((b) => {
        if (b.fixed || !S.shows(b, 'vectors', app.display)) return [];
        const v = app.velocityOf(b);
        return v && Math.hypot(v.vx, v.vy) >= 0.02 ? [{ b, v }] : [];
      });
    }

    // Subscripts that tell arrows apart. When two or three objects show arrows, each object's
    // arrows carry its tag: its name when that is short (up to 3 characters with no space or underscore, like "A" or "m1"),
    // otherwise the next free letter A, B, C. When at most three objects show arrows, several
    // forces of one kind on one object are also numbered (N1, N2). Busier scenes keep plain labels.
    const SHORT_NAME = /^[^\s_]{1,3}$/;
    r.arrowLabels = function arrowLabels(forces, vectors) {
      const ids = new Set([...forces.map((a) => a.body), ...vectors.map((m) => m.b.id)]);
      const tags = new Map();
      if (ids.size > 3) return { tags, force: (a) => a.label, velocity: () => 'v' };
      if (ids.size > 1) {
        const objs = app.scene.bodies.filter((b) => ids.has(b.id));
        objs.forEach((b) => {
          const name = String(b.name || '').trim();
          if (SHORT_NAME.test(name) && ![...tags.values()].includes(name)) tags.set(b.id, name);
        });
        const used = new Set(tags.values());
        let code = 65;
        objs.forEach((b) => {
          if (tags.has(b.id)) return;
          while (used.has(String.fromCharCode(code))) code++;
          tags.set(b.id, String.fromCharCode(code));
          used.add(String.fromCharCode(code));
        });
      }
      const count = new Map();
      forces.forEach((a) => { const k = a.body + ' ' + a.label; count.set(k, (count.get(k) || 0) + 1); });
      const seen = new Map();
      const numbers = forces.map((a) => {
        const k = a.body + ' ' + a.label;
        if (count.get(k) < 2) return '';
        seen.set(k, (seen.get(k) || 0) + 1);
        return String(seen.get(k));
      });
      const compose = (label, tag, num) => {
        const [main, base] = label.split('_');
        const own = tag && num ? (tag.length === 1 ? tag + num : tag + ',' + num) : tag || num;
        const sub = [base, own].filter(Boolean).join(',');
        return sub ? main + '_' + sub : main;
      };
      return {
        tags,
        force: (a, i) => compose(a.label, tags.get(a.body), numbers[i]),
        velocity: (b) => compose('v', tags.get(b.id), '')
      };
    };

    // Each kind of force has its own color, so the forces on one object are easy to tell apart.
    const FORCE_COLORS = { W: 'forceW', N: 'forceN', f: 'forceF', T: 'forceT', F_s: 'forceS', R: 'forceR', D: 'forceD' };
    function drawForces(forces, labels) {
      forces.forEach((a, i) => arrow(r.toScreen(a.from), r.toScreen(a.to), r.colors[FORCE_COLORS[a.label]] || r.colors.ink, labels.force(a, i), true, a.broken));
    }

    // Object names (where they are shown) and the tags that arrow subscripts refer to, above each object.
    function drawLabels(tags) {
      ctx.font = '600 11.5px Figtree, system-ui, sans-serif';
      ctx.textAlign = 'center';
      app.scene.bodies.forEach((b) => {
        const tag = tags.get(b.id);
        const named = S.shows(b, 'labels', app.display);
        if (!named && !tag) return;
        const text = !named ? tag : tag && tag !== String(b.name).trim() ? `${b.name} (${tag})` : b.name;
        const pose = app.poseOf(b);
        // Just above the object's highest point as it is turned now.
        const live = S.drawn(b, pose);
        const top = live.kind === 'ball' ? pose.y + b.r : Math.max(...S.vertices(live).map((p) => S.toWorld(pose, p).y));
        const q = r.toScreen({ x: pose.x, y: top });
        ctx.lineWidth = 3;
        ctx.strokeStyle = r.colors.bg;
        ctx.strokeText(text, q.x, q.y - 6);
        ctx.fillStyle = r.colors.ink2;
        ctx.fillText(text, q.x, q.y - 6);
      });
    }

    function drawHandles(b) {
      const hs = app.editor.handles(b);
      if (!hs) return;
      ctx.strokeStyle = r.colors.accent;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hs.center.x, hs.center.y); ctx.lineTo(hs.rotate.x, hs.rotate.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = r.colors.surface;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hs.rotate.x, hs.rotate.y, 7, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(hs.rotate.x, hs.rotate.y, 3.2, -Math.PI * 0.9, Math.PI * 0.4);
      ctx.stroke();
      ctx.fillStyle = r.colors.accent;
      ctx.beginPath();
      ctx.rect(hs.resize.x - 6, hs.resize.y - 6, 12, 12);
      ctx.fill();
      ctx.strokeStyle = r.colors.surface;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    function drawPreview() {
      const ed = app.editor;
      const pv = ed.preview();
      if (!pv) return;
      ctx.globalAlpha = pv.drop ? 0.85 : 0.55;
      if (pv.body) {
        drawBody(pv.body);
        ctx.globalAlpha = 1;
        return;
      }
      // A connector dragged in from Parts, drawn as it will look once dropped (dashed and gray
      // where it cannot go).
      if (pv.drop && pv.link) {
        const { kind, from, to, fixedA, fixedB } = pv.link;
        const no = pv.ok ? null : r.colors.ink3;
        if (kind === 'spring') drawSpring(from, to, no || r.colors.link, 1.7, !pv.ok);
        else if (kind === 'rod') drawRod(from, to, no || r.colors.link, !pv.ok);
        else drawRope(from, to, Math.hypot(to.x - from.x, to.y - from.y), no || r.colors.rope, !pv.ok);
        if (fixedA) anchorMount(from, no || r.colors.link);
        if (fixedB) anchorMount(to, no || r.colors.link);
        ctx.globalAlpha = 1;
        return;
      }
      if (pv.joint) {
        drawHinge(pv.joint, pv.point, false);
        ctx.globalAlpha = 1;
        return;
      }
      if (pv.gearBall) {
        // The teeth the ball will mesh with.
        const b = pv.gearBall, pose = app.poseOf(b), n = S.ringTeeth(b, pv.ring);
        ctx.globalAlpha = 1;
        ctx.beginPath();
        gearRingPath(pose, S.gearRadius(n), n, ringAngle(b, pose, pv.ring));
        ctx.strokeStyle = r.colors.accent;
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.stroke();
        return;
      }
      if (pv.pulley) {
        // Placing a pulley: the wheel, then the rope to the first end, then over to the cursor.
        const { c, radius, from, to } = pv.pulley;
        drawWheel(c, radius, pv.drop ? r.colors.ink2 : r.colors.accent, !pv.drop);
        if (to) {
          const pa = from || to;
          const g = S.pulleyGeometry(c, radius, pa, to, from ? S.pulleyWinding(c, pa, to) : 1);
          if (from) drawPulleyRope({ ...g, pa, pb: to, c }, 0, r.colors.accent, true);
          else {
            // Only the first end so far: a straight line from it to the wheel's rim.
            const A = r.toScreen(to);
            const d = Math.hypot(to.x - c.x, to.y - c.y) || 1;
            const T = r.toScreen({ x: c.x + (radius * (to.x - c.x)) / d, y: c.y + (radius * (to.y - c.y)) / d });
            ctx.strokeStyle = r.colors.accent; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
            ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(T.x, T.y); ctx.stroke(); ctx.setLineDash([]);
          }
        }
        if (from) {
          ctx.globalAlpha = 1;
          const q = r.toScreen(from);
          ctx.fillStyle = r.colors.accent;
          ctx.beginPath();
          ctx.arc(q.x, q.y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (pv.gear) {
        // Choosing the second wheel: a dashed line from the first wheel's center.
        ctx.globalAlpha = 1;
        const P = r.toScreen(pv.gear.from), Q = r.toScreen(pv.gear.to);
        ctx.strokeStyle = r.colors.accent; ctx.lineWidth = 1.8; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.lineTo(Q.x, Q.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = r.colors.accent;
        ctx.beginPath(); ctx.arc(P.x, P.y, 4, 0, Math.PI * 2); ctx.fill();
      }
      if (pv.link) {
        const { kind, from, to } = pv.link;
        if (kind === 'spring') drawSpring(from, to, r.colors.accent, 1.8, true);
        else if (kind === 'rod') drawRod(from, to, r.colors.accent, true);
        else drawRope(from, to, 0, r.colors.accent, true);
        ctx.globalAlpha = 1;
        const q = r.toScreen(from);
        ctx.fillStyle = r.colors.accent;
        ctx.beginPath();
        ctx.arc(q.x, q.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (pv.point) {
        ctx.globalAlpha = 1;
        const q = r.toScreen(pv.point);
        ctx.strokeStyle = pv.ok ? r.colors.accent : r.colors.ink3;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(q.x, q.y, 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.globalAlpha = 1;
    }

    // End handles of a selected spring, rod or rope: drag one onto another object.
    function drawLinkHandles(l) {
      const ends = app.editor.linkHandles(l);
      if (!ends) return;
      ['a', 'b'].forEach((k) => {
        const p = ends[k];
        ctx.fillStyle = r.colors.accent;
        ctx.strokeStyle = r.colors.surface;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6.5, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      });
    }

    // Connector ends and pulley wheels a selection box caught: a ring round each, as they
    // move with the selected objects.
    function drawBoxedAnchors() {
      const a = app.anchors;
      if (!a || (!a.ends.length && !a.wheels.length)) return;
      ctx.strokeStyle = r.colors.accent;
      ctx.lineWidth = 2;
      a.ends.forEach(({ id, end }) => {
        const l = S.linkById(app.scene, id);
        if (!l || l[end]) return;
        const q = r.toScreen(l['l' + end]);
        ctx.beginPath(); ctx.arc(q.x, q.y, 10, 0, Math.PI * 2); ctx.stroke();
      });
      a.wheels.forEach((id) => {
        const l = S.linkById(app.scene, id);
        if (!l) return;
        const q = r.toScreen({ x: l.px, y: l.py });
        ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(4, l.r * cam().scale) + 5, 0, Math.PI * 2); ctx.stroke();
      });
    }
    // The selection box being dragged.
    function drawSelectionDrag() {
      const box = app.editor.selectionDrag && app.editor.selectionDrag();
      if (!box) return;
      ctx.save();
      ctx.fillStyle = r.colors.accent;
      ctx.globalAlpha = 0.08;
      ctx.fillRect(box.minX, box.minY, box.maxX - box.minX, box.maxY - box.minY);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = r.colors.accent;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.rect(box.minX + 0.5, box.minY + 0.5, box.maxX - box.minX, box.maxY - box.minY);
      ctx.stroke();
      ctx.restore();
    }

    // The selection's delete button: a small circle with a cross.
    function drawDeleteButton() {
      const p = app.editor.deleteButton();
      if (!p) return;
      ctx.fillStyle = r.colors.surface;
      ctx.strokeStyle = r.colors.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = r.colors.ink;
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x - 3.5, p.y - 3.5); ctx.lineTo(p.x + 3.5, p.y + 3.5);
      ctx.moveTo(p.x + 3.5, p.y - 3.5); ctx.lineTo(p.x - 3.5, p.y + 3.5);
      ctx.stroke();
      ctx.lineCap = 'butt';
    }

    function drawGrab() {
      const g = app.sim && app.sim.grabTarget();
      if (!g) return;
      const A = r.toScreen(g.anchor);
      const B = r.toScreen(g.target);
      ctx.strokeStyle = r.colors.accent;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = r.colors.accent;
      ctx.beginPath();
      ctx.arc(A.x, A.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    r.draw = function draw(clean = false) {
      if (!r.colors.bg) r.readColors();
      ctx.setTransform(r.dpr, 0, 0, r.dpr, 0, 0);
      ctx.fillStyle = r.colors.bg;
      ctx.fillRect(0, 0, r.w, r.h);
      refreshGears();
      drawGrid();
      drawFloor();
      drawEnergyZero();
      drawTrails();
      if (!clean && !r.exporting) app.scene.bodies.forEach((b) => {
        if (!S.dragOverrideNote(app.scene, b)) return;
        ctx.save(); bodyPath(b, app.poseOf(b));
        ctx.shadowColor = '#F08C00'; ctx.shadowBlur = 14;
        ctx.strokeStyle = '#F08C00'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.restore();
      });
      app.scene.bodies.forEach(drawBody);
      app.scene.bodies.forEach(drawRings);
      // Hover and selection outlines sit on top of every object.
      if (!clean) app.scene.bodies.forEach((b) => {
        if (app.isSelected('body', b.id)) outline(b, r.colors.accent, 2.6);
        else if (app.hover && app.hover.type === 'body' && app.hover.id === b.id) outline(b, r.colors.accent, 1.3);
      });
      app.scene.links.filter((l) => l.kind !== 'hinge' && l.kind !== 'weld').forEach(drawLink);
      app.scene.links.filter((l) => l.kind === 'hinge' || l.kind === 'weld').forEach(drawLink);
      const forces = r.forceArrows(cam().scale);
      const vectors = movingWithSpeed();
      const labels = r.arrowLabels(forces, vectors);
      drawForces(forces, labels);
      drawVectors(vectors, labels);
      drawLabels(labels.tags);
      const sel = clean ? null : app.selection;
      if (sel && sel.type === 'body' && app.canEditGeometry() && !app.extra.length) {
        const b = S.bodyById(app.scene, sel.id);
        if (b) drawHandles(b);
      }
      if (sel && sel.type === 'link' && app.canEditGeometry()) {
        const l = S.linkById(app.scene, sel.id);
        if (l) drawLinkHandles(l);
      }
      if (!clean) {
        drawBoxedAnchors();
        drawDeleteButton();
        drawGrab();
        drawPreview();
        drawSelectionDrag();
      }
    };

    r.exportCanvas = function exportCanvas() {
      const output = document.createElement('canvas');
      output.width = canvas.width;
      output.height = canvas.height;
      const copy = createRenderer(app, output);
      Object.assign(copy, { w: r.w, h: r.h, dpr: r.dpr, colors: r.colors, exporting: true });
      copy.draw(true);
      return output;
    };

    r.exportSvg = function exportSvg() {
      const svg = PPM.svg.createContext(r.w, r.h);
      const copy = createRenderer(app, canvas, svg);
      Object.assign(copy, { w: r.w, h: r.h, dpr: 1, colors: r.colors, exporting: true });
      copy.draw(true);
      return svg.serialize();
    };

    r.niceStep = niceStep;
    return r;
  }

  PPM.render = { createRenderer, arcArrow };
})(typeof window !== 'undefined' ? window : globalThis);
