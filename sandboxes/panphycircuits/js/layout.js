// PanPhyCircuits: per-view geometry.
// Positions, rotations and wire bends are stored separately for each view. Wire
// ends are always computed from the registry's terminal coordinates, transformed
// by the component's placement, so connections never depend on pixel proximity.
(function (root) {
  const PPC = root.PPC = root.PPC || {};
  const circuit = PPC.circuit || (typeof require === 'function' ? require('./circuit.js') : null);
  const artR = PPC.artRealistic || (typeof require === 'function' ? require('./art-realistic.js') : null);
  const artS = PPC.artSchematic || (typeof require === 'function' ? require('./art-schematic.js') : null);

  const GRID = 10;
  const VIEWS = ['realistic', 'schematic'];

  function artFor(view, type) {
    return (view === 'schematic' ? artS.art : artR.art)[type];
  }

  function snap(v, step = GRID) { return Math.round(v / step) * step; }

  // Rotation r counts clockwise quarter turns in half-quarter (45°) steps: 0, 0.5 … 3.5.
  // Exact [cos, sin] values keep the right angles exact and diagonal ties stable.
  const S = Math.SQRT1_2;
  const ROT = [[1, 0], [S, S], [0, 1], [-S, S], [-1, 0], [-S, -S], [0, -1], [S, -S]];
  function rotStep(r) { return ((Math.round((r || 0) * 2) % 8) + 8) % 8; }
  function cosSin(r) { return ROT[rotStep(r)]; }
  function normRot(r) { return rotStep(r) / 2; }
  // Nearest quarter turn (0–3), for placing labels and badges.
  function quarterTurn(r) { return Math.round(normRot(r)) & 3; }

  // Local -> world for a placement {x, y, r (quarter turns), f (mirror x)}.
  function xform(pl, x, y) {
    if (pl.f) x = -x;
    const [c, s] = cosSin(pl.r);
    return { x: pl.x + c * x - s * y, y: pl.y + s * x + c * y };
  }
  // World -> local, the inverse of xform.
  function toLocal(pl, x, y) {
    const [c, s] = cosSin(pl.r);
    const dx = x - pl.x, dy = y - pl.y;
    const X = c * dx + s * dy, Y = -s * dx + c * dy;
    return { x: pl.f ? -X : X, y: Y };
  }
  // Mirror a placement left to right on screen, about its own origin, at any rotation.
  function mirror(pl) {
    pl.r = normRot(-(pl.r || 0));
    pl.f = !pl.f;
    return pl;
  }
  // Where each terminal of a part ends up when its placement changes from `from` to `to`:
  // { old terminal: new terminal } for each terminal whose old position another (or the same)
  // terminal now occupies. Mirroring a part swaps its terminals' positions; moving each wire
  // to the terminal now where its old one was keeps the wires in place.
  function terminalSwap(view, comp, from, to) {
    const terms = terminalsLocal(view, comp);
    const ids = Object.keys(terms);
    const at = (pl, id) => xform(pl, terms[id][0], terms[id][1]);
    const out = {};
    for (const id of ids) {
      const p = at(from, id);
      const now = ids.find((j) => { const q = at(to, j); return Math.abs(q.x - p.x) < 1e-6 && Math.abs(q.y - p.y) < 1e-6; });
      if (now !== undefined) out[id] = now;
    }
    return out;
  }
  // A placement near `pl` that moves the terminals as `swap` says ({ old: new }), keeping every
  // other terminal where it is: mirrored, turned half a turn, or both. Null if none does.
  function placementForSwap(view, comp, pl, swap, canRotate = true) {
    const terms = terminalsLocal(view, comp);
    const ids = Object.keys(terms);
    const at = (p, id) => xform(p, terms[id][0], terms[id][1]);
    const same = (a, b) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6;
    const half = (p) => ({ ...p, r: normRot((p.r || 0) + 2) });
    const candidates = [mirror({ ...pl })].concat(canRotate ? [half(pl), half(mirror({ ...pl }))] : []);
    return candidates.find((c) => ids.every((id) => same(at(c, swap[id] ?? id), at(pl, id)))) || null;
  }

  // Position (0–1) along a slider control for a world point. An upright slider
  // runs left to right on screen from its center. A `keepDirection` slider is
  // drawn unmirrored, so it still rises to the right when its part is mirrored.
  function sliderFraction(pl, a, x, y) {
    let lx = a.upright ? x - xform(pl, a.cx, a.cy).x : toLocal(pl, x, y).x;
    if (!a.upright && a.keepDirection && pl.f) lx = a.x0 + a.x1 - lx;
    return Math.max(0, Math.min(1, (lx - a.x0) / (a.x1 - a.x0)));
  }
  function xdir(pl, dx, dy) {
    const p = xform({ x: 0, y: 0, r: pl.r, f: pl.f }, dx, dy);
    return { x: p.x, y: p.y };
  }

  function placement(doc, view, id) {
    return doc.layouts[view].comps[id] || null;
  }

  function terminalsLocal(view, comp) {
    return artFor(view, comp.type).terms(comp.props);
  }

  // World position and outward direction of a terminal.
  function termWorld(doc, view, end) {
    const comp = circuit.getComp(doc, end.c);
    const pl = comp && placement(doc, view, end.c);
    if (!pl) return null;
    const t = terminalsLocal(view, comp)[end.t];
    if (!t) return null;
    const p = xform(pl, t[0], t[1]);
    const d = xdir(pl, t[2], t[3]);
    return { x: p.x, y: p.y, dx: d.x, dy: d.y };
  }

  function localBounds(view, comp) {
    return artFor(view, comp.type).bounds(comp.props);
  }

  function compBounds(doc, view, id) {
    const comp = circuit.getComp(doc, id);
    const pl = comp && placement(doc, view, id);
    if (!pl) return null;
    const [x, y, w, h] = localBounds(view, comp);
    const pts = [xform(pl, x, y), xform(pl, x + w, y), xform(pl, x, y + h), xform(pl, x + w, y + h)];
    // Upright pills do not rotate with the artwork's rectangular bounds.
    const art = artFor(view, comp.type);
    const act = art.actuator && art.actuator(comp.props, pl);
    if (act && act.upright) {
      const center = xform(pl, act.cx, act.cy);
      const [ax, ay, aw, ah] = act.rect;
      pts.push({ x: center.x + ax, y: center.y + ay }, { x: center.x + ax + aw, y: center.y + ay + ah });
    }
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    return { x: Math.min(...xs), y: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
  }

  function svgTransform(pl) {
    return `translate(${pl.x} ${pl.y}) rotate(${normRot(pl.r) * 90}) scale(${pl.f ? -1 : 1} 1)`;
  }

  // ---------- Wire routes ----------

  function wirePoints(doc, view, wire) {
    const lay = doc.layouts[view].wires[wire.id];
    return lay && lay.pts ? lay.pts : [];
  }

  const isH = (d) => d && Math.abs(d.x) > Math.abs(d.y);
  const isZero = (d) => !d || (Math.abs(d.x) < 1e-9 && Math.abs(d.y) < 1e-9);

  // A terminal of a part turned 45° points along a diagonal. Its wire first runs
  // a short way along that diagonal, to a grid point, then continues square to
  // the grid along whichever axis heads toward the far end.
  const ZERO = { x: 0, y: 0 };
  const isDiag = (d) => !!d && Math.abs(d.x) > 1e-6 && Math.abs(d.y) > 1e-6;
  function diagStub(p, d) {
    const sx = Math.sign(d.x), sy = Math.sign(d.y);
    const MIN = 8;
    // Shortest run of at least MIN that lands x on the grid.
    let k = (Math.ceil((p.x + sx * MIN) * sx / GRID - 1e-6) * GRID) * sx - p.x;
    k = Math.abs(k);
    return { x: p.x + sx * k, y: p.y + sy * k };
  }
  function stubAxis(d, from, to) {
    const dx = to.x - from.x, dy = to.y - from.y;
    const okX = Math.sign(d.x) * dx > 1e-6, okY = Math.sign(d.y) * dy > 1e-6;
    if (okX && (!okY || Math.abs(dx) >= Math.abs(dy))) return { x: Math.sign(d.x), y: 0 };
    if (okY) return { x: 0, y: Math.sign(d.y) };
    return ZERO;
  }
  // Calls route(p0, d0, p1, d1) between the ends of any diagonal stubs.
  function withDiagStubs(p0, d0, p1, d1, route, towards0, towards1) {
    const a = isDiag(d0) ? diagStub(p0, d0) : p0;
    const b = isDiag(d1) ? diagStub(p1, d1) : p1;
    const da = isDiag(d0) ? stubAxis(d0, a, towards0 || b) : d0;
    const db = isDiag(d1) ? stubAxis(d1, b, towards1 || a) : d1;
    const mid = route(a, da, b, db);
    return simplify((isDiag(d0) ? [{ x: p0.x, y: p0.y }] : []).concat(mid, isDiag(d1) ? [{ x: p1.x, y: p1.y }] : []));
  }

  // Orthogonal route through the control points. d0/d1 are the outward
  // directions of the terminals at each end.
  function orthoRoute(p0, d0, pts, p1, d1) {
    if (isDiag(d0) || isDiag(d1)) {
      const first = pts.length ? { x: pts[0][0], y: pts[0][1] } : null;
      const last = pts.length ? { x: pts[pts.length - 1][0], y: pts[pts.length - 1][1] } : null;
      return withDiagStubs(p0, d0, p1, d1, (a, da, b, db) => orthoRoute(a, da, pts, b, db), first, last);
    }
    const all = [p0].concat(pts.map(([x, y]) => ({ x, y })), [p1]);
    const out = [{ x: p0.x, y: p0.y }];
    const STUB = 10;
    for (let i = 0; i < all.length - 1; i++) {
      const a = out[out.length - 1], b = all[i + 1];
      const first = i === 0, last = i === all.length - 2;
      if (Math.abs(a.x - b.x) < 1e-6 || Math.abs(a.y - b.y) < 1e-6) { out.push({ x: b.x, y: b.y }); continue; }
      let h0;
      if (first && !isZero(d0)) h0 = isH(d0);
      else if (!first) { const pa = out[out.length - 2]; h0 = !(Math.abs(pa.y - a.y) < 1e-6); }
      else h0 = last && !isZero(d1) ? isH(d1) : Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
      const h1 = last && !isZero(d1) ? isH(d1) : null;
      if (last && h1 !== null && h0 === h1) {
        if (h0) {
          // Leave horizontally, cross over, arrive horizontally.
          let mx = snap((a.x + b.x) / 2);
          if (first && d0.x * (mx - a.x) < 0) mx = a.x + Math.sign(d0.x) * STUB;
          if (d1.x * (mx - b.x) < 0) mx = b.x + Math.sign(d1.x) * STUB;
          out.push({ x: mx, y: a.y }, { x: mx, y: b.y }, { x: b.x, y: b.y });
        } else {
          let my = snap((a.y + b.y) / 2);
          if (first && d0.y * (my - a.y) < 0) my = a.y + Math.sign(d0.y) * STUB;
          if (d1.y * (my - b.y) < 0) my = b.y + Math.sign(d1.y) * STUB;
          out.push({ x: a.x, y: my }, { x: b.x, y: my }, { x: b.x, y: b.y });
        }
        continue;
      }
      if (last && h1 !== null) {
        // Arrive along the terminal's own direction.
        out.push(h1 ? { x: a.x, y: b.y } : { x: b.x, y: a.y }, { x: b.x, y: b.y });
        continue;
      }
      out.push(h0 ? { x: b.x, y: a.y } : { x: a.x, y: b.y }, { x: b.x, y: b.y });
    }
    return simplify(out);
  }

  function simplify(pts) {
    const out = [];
    for (const p of pts) {
      const q = out[out.length - 1];
      if (q && Math.abs(q.x - p.x) < 1e-6 && Math.abs(q.y - p.y) < 1e-6) continue;
      if (out.length >= 2) {
        const o = out[out.length - 2];
        const col = (Math.abs(o.x - q.x) < 1e-6 && Math.abs(q.x - p.x) < 1e-6) || (Math.abs(o.y - q.y) < 1e-6 && Math.abs(q.y - p.y) < 1e-6);
        // Keep reversals: collapsing them hides a wire doubling back over a lead.
        if (col && (q.x - o.x) * (p.x - q.x) + (q.y - o.y) * (p.y - q.y) >= 0) { out[out.length - 1] = { x: p.x, y: p.y }; continue; }
      }
      out.push({ x: p.x, y: p.y });
    }
    return out;
  }

  // Smooth route for the realistic view: cubic Bézier segments through the
  // control points, leaving and entering terminals along their directions.
  function smoothRoute(p0, d0, pts, p1, d1) {
    const all = [p0].concat(pts.map(([x, y]) => ({ x, y })), [p1]);
    const segs = [];
    const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
    const tangent = (i) => {
      if (i === 0) return isZero(d0) ? unit(all[1].x - all[0].x, all[1].y - all[0].y) : d0;
      if (i === all.length - 1) return isZero(d1) ? unit(all[i].x - all[i - 1].x, all[i].y - all[i - 1].y) : { x: -d1.x, y: -d1.y };
      return unit(all[i + 1].x - all[i - 1].x, all[i + 1].y - all[i - 1].y);
    };
    for (let i = 0; i < all.length - 1; i++) {
      const a = all[i], b = all[i + 1];
      const L = dist(a, b);
      const k = Math.min(110, Math.max(12, L * 0.4));
      const ta = tangent(i), tb = tangent(i + 1);
      segs.push([a, { x: a.x + ta.x * k, y: a.y + ta.y * k }, { x: b.x - tb.x * k, y: b.y - tb.y * k }, b]);
    }
    return segs;
  }
  function unit(x, y) { const L = Math.hypot(x, y) || 1; return { x: x / L, y: y / L }; }

  function bez(seg, t) {
    const [a, b, c, d] = seg, u = 1 - t;
    return {
      x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x,
      y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y
    };
  }

  // ---------- Automatic orthogonal routing (circuit diagram) ----------
  // Wires without user bends are routed by scoring candidate paths: crossing a
  // component body or running along another wire is heavily penalized (either
  // would make the diagram ambiguous), then bends and length are minimized.

  // Scope sockets sit below the screen box. Protect the entire box plus a
  // stroke-width margin, while leaving the sockets free for their own wires.
  function wireBodyRect(doc, view, c) {
    const art = artFor(view, c.type);
    if (art.bodyBounds) {
      const [x, y, w, h] = art.bodyBounds(c.props), pl = placement(doc, view, c.id);
      const corners = [xform(pl, x, y), xform(pl, x + w, y), xform(pl, x, y + h), xform(pl, x + w, y + h)];
      return { x: Math.min(...corners.map(p => p.x)) - 4, y: Math.min(...corners.map(p => p.y)) - 4,
        x2: Math.max(...corners.map(p => p.x)) + 4, y2: Math.max(...corners.map(p => p.y)) + 4 };
    }
    const b = compBounds(doc, view, c.id);
    return { x: b.x + 3, y: b.y + 3, x2: b.x2 - 3, y2: b.y2 - 3 };
  }

  function obstacleRects(doc, view) {
    const out = [];
    for (const c of doc.components) {
      const b = compBounds(doc, view, c.id);
      if (!b) continue;
      if (c.type !== 'junction') out.push({ id: c.id, ...wireBodyRect(doc, view, c) });
      // Reserve every terminal, including unconnected ones and junctions. An
      // earlier wire must not occupy a later wire's unavoidable endpoint.
      for (const t of Object.keys(terminalsLocal(view, c))) {
        const p = termWorld(doc, view, { c: c.id, t });
        out.push({ terminal: p, junction: c.type === 'junction' ? c.id : null, x: p.x - 4, y: p.y - 4, x2: p.x + 4, y2: p.y + 4 });
      }
    }
    return out;
  }

  function segHitsRect(a, b, r) {
    const x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x), y1 = Math.min(a.y, b.y), y2 = Math.max(a.y, b.y);
    return x1 < r.x2 && x2 > r.x && y1 < r.y2 && y2 > r.y;
  }

  function overlapLen(a, b, c, d) {
    const h1 = Math.abs(a.y - b.y) < 1e-6, h2 = Math.abs(c.y - d.y) < 1e-6;
    const v1 = Math.abs(a.x - b.x) < 1e-6, v2 = Math.abs(c.x - d.x) < 1e-6;
    if (h1 && h2 && Math.abs(a.y - c.y) < 1e-6) return Math.max(0, Math.min(Math.max(a.x, b.x), Math.max(c.x, d.x)) - Math.max(Math.min(a.x, b.x), Math.min(c.x, d.x)));
    if (v1 && v2 && Math.abs(a.x - c.x) < 1e-6) return Math.max(0, Math.min(Math.max(a.y, b.y), Math.max(c.y, d.y)) - Math.max(Math.min(a.y, b.y), Math.min(c.y, d.y)));
    return 0;
  }

  function samePoint(a, b) { return Math.hypot(a.x - b.x, a.y - b.y) < 1e-6; }

  function onSegment(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy;
    if (len2 < 1e-12) return samePoint(p, a);
    const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
    return t >= -1e-9 && t <= 1 + 1e-9 && Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) < 1e-6;
  }

  // Interior crossings can use a hop. A corner or end touching another line
  // looks like a junction, so only an explicitly shared terminal may do that.
  function touchesWire(a, b, s, along) {
    const allowed = (p) => (s.shared || []).some((q) => samePoint(p, q)) || (along && onPoly(p, along));
    return [a, b].some((p) => onSegment(p, s.a, s.b) && !allowed(p)) ||
      [s.a, s.b].some((p) => onSegment(p, a, b) && !allowed(p));
  }

  function onPoly(p, poly) {
    for (let i = 0; i < poly.length - 1; i++) if (onSegment(p, poly[i], poly[i + 1])) return true;
    return false;
  }

  // Two wires from one terminal cannot leave it apart: both start along its
  // lead. They may run together from that terminal and then split, which reads
  // as a T-junction of one net (and gets a dot). A trunk is an earlier wire's
  // route oriented from the shared terminal T; this is the stretch of `poly`
  // that follows it from T, or null.
  function sharedPrefix(poly, trunk) {
    const T = trunk.T, B = trunk.path;
    let A = null;
    if (samePoint(poly[0], T)) A = poly;
    else if (samePoint(poly[poly.length - 1], T)) A = poly.slice().reverse();
    if (!A || A.length < 2 || B.length < 2) return null;
    const out = [{ x: T.x, y: T.y }];
    let p = { x: T.x, y: T.y }, i = 1, j = 1;
    while (i < A.length && j < B.length) {
      const la = Math.hypot(A[i].x - p.x, A[i].y - p.y), lb = Math.hypot(B[j].x - p.x, B[j].y - p.y);
      if (la < 1e-6) { i++; continue; }
      if (lb < 1e-6) { j++; continue; }
      const ua = { x: (A[i].x - p.x) / la, y: (A[i].y - p.y) / la }, ub = { x: (B[j].x - p.x) / lb, y: (B[j].y - p.y) / lb };
      if (Math.abs(ua.x - ub.x) > 1e-6 || Math.abs(ua.y - ub.y) > 1e-6) break;
      const step = Math.min(la, lb);
      p = { x: p.x + ua.x * step, y: p.y + ua.y * step };
      out.push(p);
    }
    return out.length > 1 ? simplify(out) : null;
  }

  // Each trunk's shared stretch with `poly`, worked out when first asked for.
  function trunkPrefixes(poly) {
    const found = new Map();
    return { get(t) { if (!found.has(t)) found.set(t, sharedPrefix(poly, t)); return found.get(t); } };
  }

  // The box round a drawn segment, kept with it.
  function boxOf(s) { return s.box || (s.box = polyBox([s.a, s.b])); }
  // Segments whose boxes stay apart can neither overlap nor touch.
  function apart(a, b, s) {
    const r = boxOf(s);
    return Math.max(a.x, b.x) < r.x - 1e-3 || Math.min(a.x, b.x) > r.x2 + 1e-3 || Math.max(a.y, b.y) < r.y - 1e-3 || Math.min(a.y, b.y) > r.y2 + 1e-3;
  }

  // The shared stretch of `poly` along segment s, if a segment of `poly`
  // overlapping s or ending on it lies within it.
  function alongTrunk(s, prefixes) {
    if (!s.trunks || !prefixes) return null;
    for (const t of s.trunks) { const pre = prefixes.get(t); if (pre) return pre; }
    return null;
  }

  // Collinear overlap of segments ab and cd, as its two end points.
  function overlapPart(a, b, c, d) {
    if (overlapLen(a, b, c, d) <= 1) return null;
    if (Math.abs(a.y - b.y) < 1e-6) return [{ x: Math.max(Math.min(a.x, b.x), Math.min(c.x, d.x)), y: a.y }, { x: Math.min(Math.max(a.x, b.x), Math.max(c.x, d.x)), y: a.y }];
    return [{ x: a.x, y: Math.max(Math.min(a.y, b.y), Math.min(c.y, d.y)) }, { x: a.x, y: Math.min(Math.max(a.y, b.y), Math.max(c.y, d.y)) }];
  }

  // Overlap of ab with s that is part of a shared trunk (allowed), in length.
  function trunkOverlap(a, b, s, along) {
    const part = along && overlapPart(a, b, s.a, s.b);
    if (!part) return 0;
    for (let i = 0; i < along.length - 1; i++) {
      if (onSegment(part[0], along[i], along[i + 1]) && onSegment(part[1], along[i], along[i + 1])) return Math.hypot(part[1].x - part[0].x, part[1].y - part[0].y);
    }
    return 0;
  }

  function wireClash(a, b, s, prefixes) {
    const along = alongTrunk(s, prefixes);
    const o = overlapLen(a, b, s.a, s.b);
    if (o > 1 && !(along && trunkOverlap(a, b, s, along) > 1)) return true;
    return touchesWire(a, b, s, along);
  }

  // Invalid geometry must outweigh cosmetic gains in length or bend count.
  // Also check explicit bends: moving a part can turn a previously good route
  // into a return loop, a wire through a symbol, or an apparent short circuit.
  function routeConflicts(poly, dA, dB, obstacles, avoid, stopAt = Infinity, prefixes) {
    let conflicts = 0;
    if (!prefixes) prefixes = trunkPrefixes(poly);
    const outward = (a, b, d) => isZero(d) || (b.x - a.x) * d.x + (b.y - a.y) * d.y > 1e-6;
    if (poly.length < 2) return 1;
    if (!outward(poly[0], poly[1], dA)) conflicts++;
    if (!outward(poly[poly.length - 1], poly[poly.length - 2], dB)) conflicts++;
    if (conflicts >= stopAt) return conflicts;
    for (let i = 0; i < poly.length - 1; i++) {
      const a = poly[i], b = poly[i + 1];
      for (const r of obstacles) {
        if (!segHitsRect(a, b, r)) continue;
        // Rotated artwork has rectangular world bounds. Its outward diagonal
        // stub may start inside that box even though it is outside the symbol.
        const inside = (p) => p.x >= r.x && p.x <= r.x2 && p.y >= r.y && p.y <= r.y2;
        const diagonalStub = isDiag({ x: b.x - a.x, y: b.y - a.y }) &&
          ((i === 0 && isDiag(dA) && inside(a) && outward(a, b, dA)) ||
           (i === poly.length - 2 && isDiag(dB) && inside(b) && outward(b, a, dB)));
        if (!diagonalStub) conflicts++;
        if (conflicts >= stopAt) return conflicts;
      }
      for (const s of avoid) {
        if (!apart(a, b, s) && wireClash(a, b, s, prefixes)) conflicts++;
        if (conflicts >= stopAt) return conflicts;
      }
      for (let j = 0; j < i; j++) {
        const c = poly[j], d = poly[j + 1];
        // Adjacent segments share a corner. Any other self-contact or crossing
        // closes a spurious loop, even when no collinear segments overlap.
        if (overlapLen(a, b, c, d) > 1 ||
            (j < i - 1 && (touchesWire(a, b, { a: c, b: d }) || segsCross(a, b, c, d)))) conflicts++;
        if (conflicts >= stopAt) return conflicts;
      }
    }
    return conflicts;
  }

  function obstaclesForEnds(obstacles, A, B) {
    return obstacles.filter((r) => !r.terminal || (!samePoint(r.terminal, A) && !samePoint(r.terminal, B)));
  }

  // Length, bends and direction give a cheap lower bound on routeCost.
  function routeLowerBound(poly, A, dA, B, dB) {
    let cost = 25 * Math.max(0, poly.length - 2);
    for (let i = 0; i < poly.length - 1; i++) {
      const a = poly[i], b = poly[i + 1];
      cost += Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
      if (Math.abs(a.x - b.x) > 1e-6 && Math.abs(a.y - b.y) > 1e-6) cost += 5000;
    }
    const first = poly.length > 1 ? unit(poly[1].x - A.x, poly[1].y - A.y) : null;
    const last = poly.length > 1 ? unit(poly[poly.length - 2].x - B.x, poly[poly.length - 2].y - B.y) : null;
    if (first && !isZero(dA) && first.x * dA.x + first.y * dA.y < 0.5) cost += 220;
    if (last && !isZero(dB) && last.x * dB.x + last.y * dB.y < 0.5) cost += 220;
    return cost;
  }

  // Every penalty beyond the lower bound is nonnegative, so rejected
  // candidates cannot change the winner.
  function routeCost(poly, A, dA, B, dB, obstacles, avoid, cutoff = Infinity) {
    let cost = routeLowerBound(poly, A, dA, B, dB);
    if (cost >= cutoff - 1e-9) return Infinity;
    const prefixes = trunkPrefixes(poly);
    cost += 1000000 * routeConflicts(poly, dA, dB, obstacles, avoid, Math.ceil((cutoff - cost) / 1000000), prefixes);
    if (cost >= cutoff - 1e-9) return Infinity;
    for (let i = 0; i < poly.length - 1; i++) {
      const a = poly[i], b = poly[i + 1];
      for (const r of obstacles) if (segHitsRect(a, b, r)) cost += 1000;
      for (const s of avoid) {
        const o = apart(a, b, s) ? 0 : overlapLen(a, b, s.a, s.b);
        if (o <= 1) continue;
        // A shared trunk is fine, but splitting sooner reads more clearly.
        const t = trunkOverlap(a, b, s, alongTrunk(s, prefixes));
        cost += t > 1 ? 2 * o : 300 + o * 4;
      }
      if (cost >= cutoff - 1e-9) return Infinity;
    }
    return cost;
  }

  // A full grid-length lead can enter a nearby symbol or consume a narrow gap
  // between facing terminals. Shorten it to stay within the actual free space.
  function leadStub(p, d, obstacles, avoid) {
    let length = GRID;
    if (isZero(d)) return { x: p.x, y: p.y };
    for (const r of obstacles) {
      let gap = Infinity;
      if (d.x && p.y > r.y && p.y < r.y2) gap = d.x > 0 ? r.x - p.x : p.x - r.x2;
      if (d.y && p.x > r.x && p.x < r.x2) gap = d.y > 0 ? r.y - p.y : p.y - r.y2;
      if (gap > 1e-6) length = Math.min(length, gap / 2);
    }
    for (const s of avoid) {
      let gap = Infinity;
      if (d.x && p.y >= Math.min(s.a.y, s.b.y) - 1e-6 && p.y <= Math.max(s.a.y, s.b.y) + 1e-6) {
        gap = d.x > 0 ? Math.min(s.a.x, s.b.x) - p.x : p.x - Math.max(s.a.x, s.b.x);
      }
      if (d.y && p.x >= Math.min(s.a.x, s.b.x) - 1e-6 && p.x <= Math.max(s.a.x, s.b.x) + 1e-6) {
        gap = d.y > 0 ? Math.min(s.a.y, s.b.y) - p.y : p.y - Math.max(s.a.y, s.b.y);
      }
      if (gap > 1e-6) length = Math.min(length, gap / 2);
    }
    return { x: p.x + d.x * length, y: p.y + d.y * length };
  }

  // Routes found so far, by everything they depend on: a drag or a slider redraws the diagram
  // many times a second, and changes only the wires near what moved.
  const foundRoutes = new Map();
  function routeKey(A, dA, B, dB, obstacles, avoid) {
    const out = [A.x, A.y, dA.x, dA.y, B.x, B.y, dB.x, dB.y, '|'];
    for (const r of obstacles) out.push(r.x, r.y, r.x2, r.y2);
    for (const s of avoid) {
      out.push('/', s.a.x, s.a.y, s.b.x, s.b.y);
      for (const p of s.shared || []) out.push('s', p.x, p.y);
      for (const t of s.trunks || []) { out.push('t', t.T.x, t.T.y); for (const p of t.path) out.push(p.x, p.y); }
    }
    return out.join();
  }

  // `limit` (optional) caps how many of the shortest cross-over candidates
  // are tried, for quick estimates during the Tidy search.
  function autoOrtho(A, dA, B, dB, obstacles, avoid, limit = Infinity) {
    obstacles = obstaclesForEnds(obstacles, A, B);
    if (isDiag(dA) || isDiag(dB)) return withDiagStubs(A, dA, B, dB, (a, da, b, db) => autoOrtho(a, da, b, db, obstacles, avoid, limit));
    const a1 = leadStub(A, dA, obstacles, avoid);
    const b1 = leadStub(B, dB, obstacles, avoid);
    const xs = new Set([snap((a1.x + b1.x) / 2), (a1.x + b1.x) / 2, a1.x, b1.x]);
    const ys = new Set([snap((a1.y + b1.y) / 2), (a1.y + b1.y) / 2, a1.y, b1.y]);
    const box = { x: Math.min(A.x, B.x) - 120, y: Math.min(A.y, B.y) - 120, x2: Math.max(A.x, B.x) + 120, y2: Math.max(A.y, B.y) + 120 };
    for (const r of obstacles) {
      if (!overlaps(r, box, 0)) continue;
      xs.add(snap(r.x - 17)); xs.add(snap(r.x2 + 17)); ys.add(snap(r.y - 17)); ys.add(snap(r.y2 + 17));
    }
    for (const s of avoid) {
      const r = polyBox([s.a, s.b]);
      if (!overlaps(r, box, GRID)) continue;
      for (const p of [s.a, s.b]) {
        xs.add(snap(p.x - GRID)); xs.add(snap(p.x + GRID));
        ys.add(snap(p.y - GRID)); ys.add(snap(p.y + GRID));
      }
    }
    // Every candidate stays within these lines, so nothing beyond them can get in its way.
    const X = [...xs], Y = [...ys];
    const within = polyBox(X.map((x, i) => ({ x, y: Y[i % Y.length] })).concat(Y.map((y) => ({ x: X[0], y })), [A, B]));
    obstacles = obstacles.filter((r) => overlaps(r, within, 2 * GRID));
    avoid = avoid.filter((s) => overlaps(boxOf(s), within, 2 * GRID));
    const key = limit === Infinity ? routeKey(A, dA, B, dB, obstacles, avoid) : null;
    if (key && foundRoutes.has(key)) return foundRoutes.get(key);
    const P = (x, y) => ({ x, y });
    // Candidates, in the order a full scan would try them: three simple routes,
    // then one or two cross-overs. Their length is known without building
    // them, and no candidate can cost less than its length.
    const fixed = [
      orthoRoute(A, dA, [], B, dB),
      [A, a1, P(a1.x, b1.y), b1, B],
      [A, a1, P(b1.x, a1.y), b1, B]
    ];
    const ends = Math.abs(a1.x - A.x) + Math.abs(a1.y - A.y) + Math.abs(B.x - b1.x) + Math.abs(B.y - b1.y);
    const build = (k, mx, my) => k === 0 ? [A, a1, P(mx, a1.y), P(mx, b1.y), b1, B]
      : k === 1 ? [A, a1, P(a1.x, my), P(b1.x, my), b1, B]
      : k === 2 ? [A, a1, P(a1.x, my), P(mx, my), P(mx, b1.y), b1, B]
      : [A, a1, P(mx, a1.y), P(mx, my), P(b1.x, my), b1, B];
    const lenOf = (k, mx, my) => ends + (k === 0 ? Math.abs(mx - a1.x) + Math.abs(b1.y - a1.y) + Math.abs(b1.x - mx)
      : k === 1 ? Math.abs(my - a1.y) + Math.abs(b1.x - a1.x) + Math.abs(b1.y - my)
      : Math.abs(my - a1.y) + Math.abs(mx - a1.x) + Math.abs(b1.y - my) + Math.abs(b1.x - mx));
    let best = null, bestCost = Infinity, bestIndex = Infinity;
    const consider = (c, i) => {
      const poly = simplify(c);
      const cost = routeCost(poly, A, dA, B, dB, obstacles, avoid, bestCost + 1e-6);
      if (cost < bestCost - 1e-9 || (cost <= bestCost + 1e-9 && i < bestIndex)) { bestCost = cost; best = poly; bestIndex = i; }
    };
    fixed.forEach((c, i) => consider(c, i));
    const rest = [];
    let i = fixed.length;
    for (const mx of X) { const len = lenOf(0, mx, 0); if (len <= bestCost + 1e-9) rest.push({ i, len, k: 0, mx, my: 0 }); i++; }
    for (const my of Y) { const len = lenOf(1, 0, my); if (len <= bestCost + 1e-9) rest.push({ i, len, k: 1, mx: 0, my }); i++; }
    for (const mx of X) for (const my of Y) {
      const len = lenOf(2, mx, my);
      if (len <= bestCost + 1e-9) rest.push({ i, len, k: 2, mx, my }, { i: i + 1, len, k: 3, mx, my });
      i += 2;
    }
    rest.sort((p, q) => p.len - q.len || p.i - q.i);
    const legHits = (ends) => {
      const known = new Map();
      return (v) => {
        if (!known.has(v)) { const [p, q] = ends(v); known.set(v, obstacles.reduce((n, r) => n + (segHitsRect(p, q, r) ? 1 : 0), 0)); }
        return known.get(v);
      };
    };
    const legs = { h1: legHits((mx) => [a1, P(mx, a1.y)]), v1: legHits((my) => [a1, P(a1.x, my)]), h2: legHits((mx) => [P(mx, b1.y), b1]), v2: legHits((my) => [P(b1.x, my), b1]) };
    for (let n = 0; n < rest.length && n < limit; n++) {
      const c = rest[n];
      if (c.len > bestCost + 1e-9) break;
      // The parts its first and last legs run into are known without building it.
      const first = c.k === 0 || c.k === 3 ? legs.h1(c.mx) : legs.v1(c.my), last = c.k === 0 || c.k === 2 ? legs.h2(c.mx) : legs.v2(c.my);
      if (c.len + 1000000 * Math.max(first, last) > bestCost + 1e-9) continue;
      consider(build(c.k, c.mx, c.my), c.i);
    }
    if (key) { if (foundRoutes.size > 5000) foundRoutes.clear(); foundRoutes.set(key, best); }
    return best;
  }

  // Routes for every wire in a view, computed in order so later wires avoid
  // running along earlier ones. Used for drawing, hit-testing and splitting.
  function routeAll(doc, view, measure = false) {
    const out = new Map();
    const obstacles = view === 'schematic' ? obstacleRects(doc, view) : null;
    const avoid = [];
    const done = [];
    const nets = view === 'schematic' ? wireNets(doc) : null;
    // The junctions of each net: a wire's saved bends may pass through its own.
    const joins = new Map();
    if (nets) for (const w of doc.wires) for (const e of [w.a, w.b]) {
      if (e.t !== 'j') continue;
      if (!joins.has(nets.get(w.id))) joins.set(nets.get(w.id), new Set());
      joins.get(nets.get(w.id)).add(e.c);
    }
    for (const w of doc.wires) {
      // Earlier wires sharing a terminal with this one are trunks it may follow.
      const trunks = new Map();
      for (const u of done) {
        const list = [];
        const p = u.r.poly;
        if (sameEnd(u.w.a, w.a) || sameEnd(u.w.a, w.b)) list.push({ T: p[0], path: p });
        if (sameEnd(u.w.b, w.a) || sameEnd(u.w.b, w.b)) list.push({ T: p[p.length - 1], path: p.slice().reverse() });
        if (list.length) trunks.set(u.w.id, list);
      }
      const wireAvoid = avoid.map((s) => ({ ...s, sameNet: nets.get(s.wire) === nets.get(w.id), trunks: trunks.get(s.wire), shared: [
        sameEnd(s.start, w.a) || sameEnd(s.start, w.b) ? s.a : null,
        sameEnd(s.end, w.a) || sameEnd(s.end, w.b) ? s.b : null
      ].filter(Boolean) }));
      const r = wireRoute(doc, view, w, null, { obstacles, avoid: wireAvoid, measure, own: nets && joins.get(nets.get(w.id)) });
      if (!r) continue;
      out.set(w.id, r);
      if (view === 'schematic') {
        done.push({ w, r });
        for (let i = 0; i < r.poly.length - 1; i++) avoid.push({ wire: w.id, a: r.poly[i], b: r.poly[i + 1], start: i === 0 ? w.a : null, end: i === r.poly.length - 2 ? w.b : null });
      }
    }
    return out;
  }
  function sameEnd(a, b) { return !!a && !!b && a.c === b.c && a.t === b.t; }

  // The net of each wire: wires joined end to end, at terminals or junctions.
  function wireNets(doc) {
    const parent = new Map();
    const find = (k) => { while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); } return k; };
    const key = (e) => e.c + ':' + e.t;
    for (const w of doc.wires) for (const e of [w.a, w.b]) if (!parent.has(key(e))) parent.set(key(e), key(e));
    for (const w of doc.wires) parent.set(find(key(w.a)), find(key(w.b)));
    return new Map(doc.wires.map((w) => [w.id, find(key(w.a))]));
  }

  // Wires of one net that are drawn along each other are one conductor. Cuts
  // every route of such a net where another of its wires starts, ends or
  // turns, and lists the wires on each piece: `sign` is +1 where the wire
  // runs the way the piece's key is written (from its lesser end). Worked out
  // once per set of routes, which are made anew whenever the circuit changes.
  const piecesOf = new WeakMap();
  function sharedPieces(doc, routes) {
    if (piecesOf.has(routes)) return piecesOf.get(routes);
    const nets = wireNets(doc), groups = new Map();
    for (const w of doc.wires) {
      const r = routes.get(w.id);
      if (!r || r.poly.length < 2) continue;
      if (!groups.has(nets.get(w.id))) groups.set(nets.get(w.id), []);
      groups.get(nets.get(w.id)).push({ w, poly: r.poly });
    }
    const k = (p) => `${Math.round(p.x * 100)},${Math.round(p.y * 100)}`;
    const cover = new Map(), cut = new Map();
    for (const group of groups.values()) {
      if (group.length < 2) continue;
      const pts = group.flatMap((g) => g.poly);
      for (const { w, poly } of group) {
        const fine = [];
        for (let i = 0; i < poly.length - 1; i++) {
          const a = poly[i], b = poly[i + 1];
          const inner = pts.filter((p) => !samePoint(p, a) && !samePoint(p, b) && onSegment(p, a, b))
            .sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y));
          const chain = [a].concat(inner, [b]);
          for (let j = 0; j < chain.length - 1; j++) {
            const p = chain[j], q = chain[j + 1];
            if (samePoint(p, q)) continue;
            const forward = k(p) < k(q), key = forward ? k(p) + '|' + k(q) : k(q) + '|' + k(p);
            fine.push({ a: p, b: q, key, sign: forward ? 1 : -1 });
            if (!cover.has(key)) cover.set(key, []);
            if (!cover.get(key).some((c) => c.id === w.id)) cover.get(key).push({ id: w.id, sign: forward ? 1 : -1 });
          }
        }
        cut.set(w.id, fine);
      }
    }
    piecesOf.set(routes, { cover, cut });
    return piecesOf.get(routes);
  }

  // What the current animation draws in the circuit diagram: a whole wire, or,
  // where wires of one net run together, one piece carrying their combined
  // current. `terms` lists the wires and whether each runs along the path (+1)
  // or against it (-1); a wire's own current is positive from its end a to b.
  function flowPieces(doc, routes) {
    const { cover, cut } = sharedPieces(doc, routes);
    const index = new Map(doc.wires.map((w, i) => [w.id, i]));
    const out = [];
    for (const w of doc.wires) {
      const r = routes.get(w.id);
      if (!r) continue;
      const fine = cut.get(w.id);
      if (!fine || fine.every((f) => cover.get(f.key).length === 1)) { out.push({ key: w.id, d: r.d, terms: [{ id: w.id, sign: 1 }] }); continue; }
      const mark = (f) => cover.get(f.key).map((c) => c.id).sort().join(' ');
      for (let i = 0, n = 0; i < fine.length; n++) {
        let j = i;
        while (j + 1 < fine.length && mark(fine[j + 1]) === mark(fine[i])) j++;
        const on = cover.get(fine[i].key);
        // The first of the wires on a piece draws it for them all.
        if (on.every((c) => index.get(c.id) >= index.get(w.id))) {
          const run = simplify([fine[i].a].concat(fine.slice(i, j + 1).map((f) => f.b)));
          out.push({ key: w.id + ':' + n, d: 'M ' + run.map((p) => `${r2(p.x)} ${r2(p.y)}`).join(' L '), terms: on.map((c) => ({ id: c.id, sign: c.sign * fine[i].sign })) });
        }
        i = j + 1;
      }
    }
    return out;
  }

  // Dots describe actual connections, never incidental wire contact: a
  // terminal with three or more ways out of it (a part's own lead is one),
  // and a point where wires of one net that run together part.
  function branchPoints(doc, routes) {
    const ends = new Map();
    const add = (end, terminal, neighbor) => {
      const key = `${end.c}:${end.t}`;
      if (!ends.has(key)) ends.set(key, { p: terminal, dirs: new Set() });
      const entry = ends.get(key);
      const direction = (dx, dy) => `${Math.round(((Math.atan2(dy, dx) + 2 * Math.PI) % (2 * Math.PI)) * 1e6)}`;
      if (!samePoint(terminal, neighbor)) entry.dirs.add(direction(neighbor.x - terminal.x, neighbor.y - terminal.y));
      if (Math.hypot(terminal.dx, terminal.dy) > 0.5) entry.dirs.add(direction(-terminal.dx, -terminal.dy));
    };
    for (const w of doc.wires) {
      const r = routes.get(w.id);
      if (!r || r.poly.length < 2) continue;
      add(w.a, r.a, r.poly[1]);
      add(w.b, r.b, r.poly[r.poly.length - 2]);
    }
    const dots = [...ends.values()].filter((e) => e.dirs.size >= 3).map((e) => ({ x: e.p.x, y: e.p.y }));
    // Wires of one net drawn along each other (from a shared terminal, or
    // with saved bends: see wireRoute) branch wherever one leaves the rest.
    const ways = new Map();
    for (const fine of sharedPieces(doc, routes).cut.values()) for (const f of fine) for (const [p, q] of [[f.a, f.b], [f.b, f.a]]) {
      const key = `${Math.round(p.x * 100)},${Math.round(p.y * 100)}`;
      if (!ways.has(key)) ways.set(key, { p, dirs: new Set() });
      ways.get(key).dirs.add(Math.round(Math.atan2(q.y - p.y, q.x - p.x) * 1e4));
    }
    for (const { p, dirs } of ways.values()) if (dirs.size >= 3 && !dots.some((d) => Math.hypot(d.x - p.x, d.y - p.y) < 0.01)) dots.push({ x: p.x, y: p.y });
    return dots;
  }

  // Route of a wire in a view: { d (SVG path), poly (sampled points), segIndex (per poly point: control interval) }.
  function wireRoute(doc, view, wire, override, ctx) {
    const A = override && override.a ? override.a : termWorld(doc, view, wire.a);
    const B = override && override.b ? override.b : termWorld(doc, view, wire.b);
    if (!A || !B) return null;
    let pts = override && override.pts ? override.pts : wirePoints(doc, view, wire);
    const d0 = { x: A.dx, y: A.dy }, d1 = { x: B.dx, y: B.dy };
    if (view === 'schematic') {
      const obstacles = obstaclesForEnds((ctx && ctx.obstacles) || obstacleRects(doc, view), A, B);
      const avoid = (ctx && ctx.avoid) || [];
      let poly = orthoRoute(A, d0, pts, B, d1);
      // Saved bends (placed by hand or by Tidy) may run along, or end on, a
      // wire of the same net, and pass through a junction of that net: the
      // lines read as one conductor with a branch, which is what they are.
      // Automatic routes keep clear of every wire and junction.
      let clear = avoid.filter((s) => !s.sameNet);
      let solid = ctx && ctx.own ? obstacles.filter((r) => !r.junction || !ctx.own.has(r.junction)) : obstacles;
      if (!override && (!pts.length || routeConflicts(poly, d0, d1, solid, clear))) {
        poly = autoOrtho(A, d0, B, d1, obstacles, avoid);
        // Expose the effective route to hit-testing, splitting and bend handles.
        // Keep saved bends intact so moving back (or Undo) restores their shape.
        pts = [];
        clear = avoid; solid = obstacles;
      }
      const route = { poly, d: 'M ' + poly.map((p) => `${r2(p.x)} ${r2(p.y)}`).join(' L '), a: A, b: B, pts };
      // Wires that still merge with or touch others, for judging a drawing.
      if (ctx && ctx.measure) route.conflicts = routeConflicts(poly, d0, d1, solid, clear);
      return route;
    }
    const segs = smoothRoute(A, d0, pts, B, d1);
    const poly = [];
    const segIndex = [];
    segs.forEach((s, i) => {
      for (let k = i === 0 ? 0 : 1; k <= 16; k++) { poly.push(bez(s, k / 16)); segIndex.push(i); }
    });
    const d = 'M ' + r2(segs[0][0].x) + ' ' + r2(segs[0][0].y) + segs.map((s) => ` C ${r2(s[1].x)} ${r2(s[1].y)} ${r2(s[2].x)} ${r2(s[2].y)} ${r2(s[3].x)} ${r2(s[3].y)}`).join('');
    return { poly, d, segIndex, a: A, b: B, pts };
  }
  function r2(v) { return Math.round(v * 100) / 100; }

  // Nearest point on a polyline: { x, y, dist, index (segment), along (arc length), total }.
  function nearestOnPoly(poly, p) {
    let best = { dist: Infinity };
    let acc = 0, total = 0;
    for (let i = 0; i < poly.length - 1; i++) total += Math.hypot(poly[i + 1].x - poly[i].x, poly[i + 1].y - poly[i].y);
    for (let i = 0; i < poly.length - 1; i++) {
      const a = poly[i], b = poly[i + 1];
      const L2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
      let t = L2 ? ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L2 : 0;
      t = Math.max(0, Math.min(1, t));
      const q = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      const L = Math.sqrt(L2);
      if (d < best.dist) best = { x: q.x, y: q.y, dist: d, index: i, along: acc + t * L, total };
      acc += L;
    }
    return best;
  }

  function pointAtFraction(poly, frac) {
    let total = 0;
    for (let i = 0; i < poly.length - 1; i++) total += Math.hypot(poly[i + 1].x - poly[i].x, poly[i + 1].y - poly[i].y);
    let target = total * frac, acc = 0;
    for (let i = 0; i < poly.length - 1; i++) {
      const L = Math.hypot(poly[i + 1].x - poly[i].x, poly[i + 1].y - poly[i].y);
      if (acc + L >= target || i === poly.length - 2) {
        const t = L ? Math.min(1, (target - acc) / L) : 0;
        return { x: poly[i].x + t * (poly[i + 1].x - poly[i].x), y: poly[i].y + t * (poly[i + 1].y - poly[i].y), index: i };
      }
      acc += L;
    }
    return { x: poly[0].x, y: poly[0].y, index: 0 };
  }

  // Which control interval (between waypoints) a point on the route lies in.
  function controlInterval(doc, view, wire, route, at) {
    const pts = route.pts;
    if (!pts.length) return 0;
    if (view !== 'schematic') return route.segIndex[Math.min(at.index, route.segIndex.length - 1)];
    // Schematic: find the interval whose sub-route passes nearest the point.
    const ctrl = [route.a].concat(pts.map(([x, y]) => ({ x, y })), [route.b]);
    let best = 0, bestD = Infinity;
    for (let i = 0; i < ctrl.length - 1; i++) {
      const sub = orthoRoute(ctrl[i], i === 0 ? { x: route.a.dx, y: route.a.dy } : { x: 0, y: 0 }, [], ctrl[i + 1], i === ctrl.length - 2 ? { x: route.b.dx, y: route.b.dy } : { x: 0, y: 0 });
      const d = nearestOnPoly(sub, at).dist;
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  // Split a wire at a point (world, in `view`) with a new junction. Updates both
  // views and returns the junction id.
  function splitWire(doc, wireId, view, point) {
    const wire = circuit.getWire(doc, wireId);
    if (!wire) return null;
    const routes = {};
    for (const v of VIEWS) if (doc.layouts[v].ready === true || v === view) routes[v] = routeAll(doc, v).get(wire.id);
    const route = routes[view];
    const at = nearestOnPoly(route.poly, point);
    const frac = at.total ? at.along / at.total : 0.5;
    const j = circuit.addComponent(doc, 'junction');
    for (const v of VIEWS) {
      const r = routes[v];
      if (!r) continue;
      let pos, interval;
      if (v === view) {
        pos = { x: point.x, y: point.y };
        if (v === 'schematic') pos = { x: snap(at.x), y: snap(at.y) };
        interval = controlInterval(doc, v, wire, r, at);
      } else {
        const q = pointAtFraction(r.poly, frac);
        pos = v === 'schematic' ? { x: snap(q.x), y: snap(q.y) } : { x: q.x, y: q.y };
        interval = controlInterval(doc, v, wire, r, q);
      }
      doc.layouts[v].comps[j.id] = { x: pos.x, y: pos.y, r: 0, f: false };
      r.split = { before: r.pts.slice(0, interval), after: r.pts.slice(interval) };
    }
    // Add the new wires before removing the old one, so the junction is never empty.
    const w1 = circuit.addWire(doc, wire.a, { c: j.id, t: 'j' }, { color: wire.color }).wire;
    const w2 = circuit.addWire(doc, { c: j.id, t: 'j' }, wire.b, { color: wire.color }).wire;
    circuit.removeWires(doc, [wireId]);
    for (const v of VIEWS) {
      const r = routes[v];
      if (!r) continue;
      if (!doc.layouts[v].comps[j.id]) continue;
      doc.layouts[v].wires[w1.id] = { pts: r.split.before.map((p) => p.slice()) };
      doc.layouts[v].wires[w2.id] = { pts: r.split.after.map((p) => p.slice()) };
    }
    return { junction: j.id, wires: [w1.id, w2.id] };
  }

  // ---------- Layout generation and synchronization ----------

  function sizeOf(view, comp) {
    const [, , w, h] = localBounds(view, comp);
    return Math.hypot(w, h);
  }

  // How far one of two overlapping boxes must move to clear the other.
  function overlapDepth(a, b) {
    return Math.min(a.x2 - b.x, b.x2 - a.x, a.y2 - b.y, b.y2 - a.y);
  }
  function overlaps(a, b, margin) {
    return a.x < b.x2 + margin && b.x < a.x2 + margin && a.y < b.y2 + margin && b.y < a.y2 + margin;
  }

  // Move a newly placed part to the nearest spot, in 20-unit steps, where it is
  // clear of other parts and, in the realistic view (whose wires do not steer
  // around parts), clear of wires too. Returns true if it moved.
  function clearSpot(doc, view, id, maxSteps = 12) {
    const pl = doc.layouts[view].comps[id];
    const comp = circuit.getComp(doc, id);
    if (!pl || !comp || comp.type === 'junction') return false;
    const others = doc.components.filter((c) => c.id !== id).map((c) => compBounds(doc, view, c.id)).filter(Boolean);
    const polys = view === 'realistic' ? doc.wires.map((w) => wireRoute(doc, view, w)).filter(Boolean).map((r) => r.poly) : [];
    const M = 6;
    const free = () => {
      const b = compBounds(doc, view, id);
      if (others.some((o) => overlaps(b, o, M))) return false;
      const r = { x: b.x - M, y: b.y - M, x2: b.x2 + M, y2: b.y2 + M };
      return !polys.some((poly) => poly.some((p, i) => i > 0 && segHitsRect(poly[i - 1], p, r)));
    };
    if (free()) return false;
    const x0 = pl.x, y0 = pl.y, STEP = 2 * GRID;
    for (let s = 1; s <= maxSteps; s++) {
      const ring = [];
      for (let dx = -s; dx <= s; dx++) for (let dy = -s; dy <= s; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) === s) ring.push([dx, dy]);
      ring.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
      for (const [dx, dy] of ring) {
        pl.x = x0 + dx * STEP; pl.y = y0 + dy * STEP;
        if (free()) return true;
      }
    }
    pl.x = x0; pl.y = y0;
    return false;
  }

  // Generate a layout for `target` from `source`, scaling positions so the
  // spacing suits the target artwork, then pushing apart any overlaps.
  function generateLayout(doc, target, source) {
    const src = doc.layouts[source], dst = doc.layouts[target];
    const comps = doc.components;
    const placed = comps.filter((c) => src.comps[c.id]);
    let ratio = 1;
    const real = placed.filter((c) => c.type !== 'junction');
    if (real.length) {
      const st = real.reduce((s, c) => s + sizeOf(target, c), 0), ss = real.reduce((s, c) => s + sizeOf(source, c), 0);
      ratio = ss ? Math.min(2.5, Math.max(0.4, st / ss)) : 1;
    }
    dst.comps = {};
    for (const c of placed) {
      const e = src.comps[c.id];
      dst.comps[c.id] = { x: snap(e.x * ratio), y: snap(e.y * ratio), r: target === 'realistic' && hasFixedBenchOrientation(c) ? 0 : e.r, f: e.f };
    }
    // Anything without a source position goes in a row below.
    let maxY = 0, x = 0;
    for (const c of placed) { const b = compBounds(doc, target, c.id); if (b) maxY = Math.max(maxY, b.y2); }
    for (const c of comps) {
      if (dst.comps[c.id]) continue;
      dst.comps[c.id] = { x: snap(x), y: snap(maxY + 80), r: 0, f: false };
      x += 140;
    }
    resolveOverlaps(doc, target, comps.map((c) => c.id), []);
    dst.wires = {};
    for (const w of doc.wires) dst.wires[w.id] = { pts: [] };
    dst.ready = true;
  }

  // Keep diagram symbols apart during pointer and keyboard moves. Check the
  // whole selection at its proposed offset without mutating either layout.
  // Two that already overlap (a copy lands beside its original) may still move
  // together, or in any way that does not put them further onto each other.
  function canMove(doc, view, ids, dx, dy) {
    if (view !== 'schematic') return true;
    const moving = new Set(ids);
    const parts = doc.components.filter((c) => c.type !== 'junction').map((c) => {
      const b = compBounds(doc, view, c.id);
      if (!b) return null;
      const mx = moving.has(c.id) ? dx : 0, my = moving.has(c.id) ? dy : 0;
      return { id: c.id, was: b, b: { x: b.x + mx, x2: b.x2 + mx, y: b.y + my, y2: b.y2 + my } };
    }).filter(Boolean);
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
      const p = parts[i], q = parts[j];
      if (moving.has(p.id) === moving.has(q.id) || !overlaps(p.b, q.b, 4)) continue;
      if (!overlaps(p.was, q.was, 4) || overlapDepth(p.b, q.b) > overlapDepth(p.was, q.was) + 1e-6) return false;
    }
    return true;
  }

  // Nudge `movable` components apart (and away from `fixed` ones).
  function resolveOverlaps(doc, view, movable, fixed, gap = 12) {
    const lay = doc.layouts[view];
    const ids = movable.filter((id) => circuit.getComp(doc, id) && circuit.getComp(doc, id).type !== 'junction');
    for (let iter = 0; iter < 60; iter++) {
      let moved = false;
      const all = ids.concat(fixed);
      for (const id of ids) {
        const a = compBounds(doc, view, id);
        for (const other of all) {
          if (other === id) continue;
          const oc = circuit.getComp(doc, other);
          if (!oc || oc.type === 'junction') continue;
          const b = compBounds(doc, view, other);
          if (!b || !overlaps(a, b, gap)) continue;
          const dx1 = b.x2 + gap - a.x, dx2 = a.x2 + gap - b.x, dy1 = b.y2 + gap - a.y, dy2 = a.y2 + gap - b.y;
          const m = Math.min(dx1, dx2, dy1, dy2);
          const pl = lay.comps[id];
          if (m === dx1) pl.x += snap(dx1 + 5); else if (m === dx2) pl.x -= snap(dx2 + 5); else if (m === dy1) pl.y += snap(dy1 + 5); else pl.y -= snap(dy2 + 5);
          moved = true;
          break;
        }
      }
      if (!moved) break;
    }
  }

  // Place new components in every other ready view, mapping their source
  // positions through a fit of existing shared components (scale + offset).
  function placeInOtherViews(doc, ids, sourceView) {
    const idSet = new Set(ids);
    for (const view of VIEWS) {
      if (view === sourceView || doc.layouts[view].ready !== true) continue;
      const src = doc.layouts[sourceView].comps, dst = doc.layouts[view].comps;
      const common = doc.components.filter((c) => !idSet.has(c.id) && src[c.id] && dst[c.id] && c.type !== 'junction');
      let s, tx, ty;
      const realNew = ids.map((id) => circuit.getComp(doc, id)).filter((c) => c && c.type !== 'junction');
      const sizeRatio = realNew.length ? realNew.reduce((a, c) => a + sizeOf(view, c), 0) / realNew.reduce((a, c) => a + sizeOf(sourceView, c), 0) : 1;
      if (common.length >= 2) {
        const ma = mean(common.map((c) => src[c.id])), mb = mean(common.map((c) => dst[c.id]));
        let num = 0, den = 0;
        for (const c of common) {
          const ax = src[c.id].x - ma.x, ay = src[c.id].y - ma.y;
          num += ax * (dst[c.id].x - mb.x) + ay * (dst[c.id].y - mb.y);
          den += ax * ax + ay * ay;
        }
        s = den > 1e-6 ? num / den : sizeRatio;
        if (!(s > 0.25 && s < 4)) s = sizeRatio;
        tx = mb.x - s * ma.x; ty = mb.y - s * ma.y;
      } else if (common.length === 1) {
        const c = common[0];
        s = sizeRatio; tx = dst[c.id].x - s * src[c.id].x; ty = dst[c.id].y - s * src[c.id].y;
      } else {
        s = sizeRatio; tx = 0; ty = 0;
      }
      for (const id of ids) {
        const e = src[id];
        if (!e) continue;
        dst[id] = { x: snap(s * e.x + tx), y: snap(s * e.y + ty), r: view === 'realistic' && hasFixedBenchOrientation(circuit.getComp(doc, id)) ? 0 : e.r, f: e.f };
      }
      // Move the new group as a whole until it does not overlap existing parts.
      const existing = doc.components.filter((c) => !idSet.has(c.id) && dst[c.id] && c.type !== 'junction').map((c) => compBounds(doc, view, c.id));
      const group = () => ids.map((id) => compBounds(doc, view, id)).filter(Boolean);
      const clash = () => group().some((g) => existing.some((b) => overlaps(g, b, 10)));
      if (clash()) {
        const base = ids.map((id) => ({ id, x: dst[id].x, y: dst[id].y }));
        let found = false;
        for (let ring = 1; ring <= 30 && !found; ring++) {
          for (let k = 0; k < 8 * ring && !found; k++) {
            const ang = (k / (8 * ring)) * Math.PI * 2;
            const ox = snap(Math.cos(ang) * ring * 30), oy = snap(Math.sin(ang) * ring * 30);
            for (const b of base) { dst[b.id].x = b.x + ox; dst[b.id].y = b.y + oy; }
            if (!clash()) found = true;
          }
        }
        if (!found) for (const b of base) { dst[b.id].x = b.x; dst[b.id].y = b.y; }
      }
    }
  }

  // ---------- Tidy up ----------
  // Tidy one view in three stages, never changing a connection:
  // 1. Improve the arrangement by local search: try moving each part a few grid
  //    steps, rotating and mirroring it, and swapping two parts, keeping any
  //    change that lowers the layout cost (see tidyCost).
  // 2. Line up parts whose connected terminals nearly line up, so the wires
  //    between them run straight.
  // 3. Separate any remaining overlap and clear every bend so wires are routed
  //    afresh. Returns true if anything in the view changed.

  // Route of a wire without bends, as drawn: in the circuit diagram it steers
  // around parts; in the realistic view it is a smooth curve.
  // `cache` (optional) remembers diagram routes by their ends and the parts near
  // them, since one move during a search changes only a few routes.
  const QUICK_ROUTES = 120;
  function quickPoly(view, A, B, obstacles, cache) {
    const d0 = { x: A.dx, y: A.dy }, d1 = { x: B.dx, y: B.dy };
    if (view === 'schematic') {
      if (!cache) return autoOrtho(A, d0, B, d1, obstacles, []);
      const box = { x: Math.min(A.x, B.x) - 160, y: Math.min(A.y, B.y) - 160, x2: Math.max(A.x, B.x) + 160, y2: Math.max(A.y, B.y) + 160 };
      const near = obstacles.filter((r) => overlaps(r, box, 0));
      const key = [A.x, A.y, A.dx, A.dy, B.x, B.y, B.dx, B.dy].join(',') + '|' + near.map((r) => `${r.x},${r.y},${r.x2},${r.y2}`).join(';');
      let poly = cache.get(key);
      if (!poly) { poly = autoOrtho(A, d0, B, d1, near, [], QUICK_ROUTES); cache.set(key, poly); }
      return poly;
    }
    const seg = smoothRoute(A, d0, [], B, d1)[0];
    const out = [];
    for (let k = 0; k <= 10; k++) out.push(bez(seg, k / 10));
    return out;
  }

  // Route of a wire through its bends, as drawn.
  function routedPoly(view, A, B, pts) {
    const d0 = { x: A.dx, y: A.dy }, d1 = { x: B.dx, y: B.dy };
    if (view === 'schematic') return orthoRoute(A, d0, pts, B, d1);
    const out = [];
    smoothRoute(A, d0, pts, B, d1).forEach((seg, i) => { for (let k = i === 0 ? 0 : 1; k <= 8; k++) out.push(bez(seg, k / 8)); });
    return out;
  }

  function segsCross(a, b, c, d) {
    const o = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
    const d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d);
    return ((d1 > 1e-9 && d2 < -1e-9) || (d1 < -1e-9 && d2 > 1e-9)) && ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9));
  }

  function polyBox(poly) {
    const b = { x: Infinity, y: Infinity, x2: -Infinity, y2: -Infinity };
    for (const p of poly) { b.x = Math.min(b.x, p.x); b.y = Math.min(b.y, p.y); b.x2 = Math.max(b.x2, p.x); b.y2 = Math.max(b.y2, p.y); }
    return b;
  }

  // Layout cost: lower is tidier. Crossing wires, wires over parts and
  // overlapping parts cost most; then leads that leave a part backwards, bends
  // and wire length. `home` (optional) holds each part's starting placement, so
  // parts are not turned or moved without a reason. `report` (optional)
  // receives the counts behind the cost. With `cutoff`, it may stop early and
  // return Infinity once the cost is sure to reach the cutoff.
  function tidyCost(doc, view, home, cache, report, renderedRoutes, cutoff = Infinity) {
    const lay = doc.layouts[view];
    let cost = 0;
    const rep = report || {};
    rep.overlaps = 0; rep.crossings = 0; rep.sameNet = 0; rep.overParts = 0; rep.backwards = 0;
    rep.bends = 0; rep.maxBends = 0; rep.straight = 0; rep.wireLength = 0; rep.detour = 0;
    const solid = [];
    for (const c of doc.components) {
      if (c.type === 'junction' || !lay.comps[c.id]) continue;
      const b = compBounds(doc, view, c.id);
      const strict = !!artFor(view, c.type).bodyBounds;
      solid.push({ id: c.id, b, strict, body: strict ? wireBodyRect(doc, view, c) : { x: b.x + 10, y: b.y + 10, x2: b.x2 - 10, y2: b.y2 - 10 } });
    }
    for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
      if (overlaps(solid[i].b, solid[j].b, 0)) { cost += 4000; rep.overlaps++; }
      // Realistic parts need room for their wires; diagram symbols may sit in a row.
      else if (overlaps(solid[i].b, solid[j].b, view === 'schematic' ? 8 : 36)) cost += 250;
    }
    if (home) {
      for (const [id, h] of home) {
        const pl = lay.comps[id];
        if (!pl) continue;
        if (pl.r !== h.r || pl.f !== h.f) cost += 25;
        cost += 0.05 * (Math.abs(pl.x - h.x) + Math.abs(pl.y - h.y));
      }
    }
    // Routing is the slow part. No wire costs less than its straight-line
    // length (less the bench's straight-wire bonus) plus any backward leads.
    const ends = [];
    let floor = 0;
    for (const w of doc.wires) {
      const A = termWorld(doc, view, w.a), B = termWorld(doc, view, w.b);
      if (!A || !B) continue;
      const u = unit(B.x - A.x, B.y - A.y);
      const back = (!isZero({ x: A.dx, y: A.dy }) && A.dx * u.x + A.dy * u.y < -0.2 ? 1 : 0) + (!isZero({ x: B.dx, y: B.dy }) && -(B.dx * u.x + B.dy * u.y) < -0.2 ? 1 : 0);
      const least = Math.hypot(B.x - A.x, B.y - A.y) - (view === 'schematic' ? 0 : 20) + 120 * back;
      ends.push({ w, A, B, least });
      floor += least;
    }
    if (cost + floor >= cutoff) return Infinity;
    const routes = [];
    const obstacles = view === 'schematic' ? obstacleRects(doc, view) : null;
    for (const { w, A, B, least } of ends) {
      if (cost + floor >= cutoff) return Infinity;
      floor -= least;
      const pts = wirePoints(doc, view, w);
      const poly = renderedRoutes && renderedRoutes.get(w.id) ? renderedRoutes.get(w.id).poly : pts.length ? routedPoly(view, A, B, pts) : quickPoly(view, A, B, obstacles, cache);
      routes.push({ w, poly, box: polyBox(poly) });
      let length = 0;
      for (let i = 0; i < poly.length - 1; i++) length += Math.hypot(poly[i + 1].x - poly[i].x, poly[i + 1].y - poly[i].y);
      const bends = Math.max(0, poly.length - 2);
      rep.wireLength += length;
      rep.detour += Math.max(0, length - Math.abs(B.x - A.x) - Math.abs(B.y - A.y));
      rep.bends += bends; rep.maxBends = Math.max(rep.maxBends, bends);
      if (bends === 0) rep.straight++;
      cost += length;
      if (view === 'schematic') cost += 30 * Math.max(0, poly.length - 2);
      else if (Math.abs(A.x - B.x) < 0.5 || Math.abs(A.y - B.y) < 0.5) cost -= 20;
      const u = unit(B.x - A.x, B.y - A.y);
      if (!isZero({ x: A.dx, y: A.dy }) && A.dx * u.x + A.dy * u.y < -0.2) { cost += 120; rep.backwards++; }
      if (!isZero({ x: B.dx, y: B.dy }) && -(B.dx * u.x + B.dy * u.y) < -0.2) { cost += 120; rep.backwards++; }
      for (const s of solid) {
        if (!overlaps(s.body, routes[routes.length - 1].box, 0)) continue;
        // A wire may leave its own part's socket (meters take their leads on
        // the front), so near its own ends it is not "over" that part.
        const own = [];
        if (s.id === w.a.c) own.push(A);
        if (s.id === w.b.c) own.push(B);
        const nearOwn = (p) => own.some((e) => Math.hypot(p.x - e.x, p.y - e.y) < 30);
        for (let i = 0; i < poly.length - 1; i++) {
          if (!s.strict && own.length && (nearOwn(poly[i]) || nearOwn(poly[i + 1]))) continue;
          if (segHitsRect(poly[i], poly[i + 1], s.body)) { cost += 900; rep.overParts++; break; }
        }
      }
    }
    const same = (e, f) => e.c === f.c && e.t === f.t;
    // `sameNet` is how many of the crossings are between bench leads of one
    // net. In a textbook layout those leads share a rail and part where they
    // leave it, a bundle by design, so Tidy judges that layout without them.
    // They still cost as much as any crossing, so the search keeps leads apart.
    const nets = report && view !== 'schematic' ? wireNets(doc) : null;
    for (let i = 0; i < routes.length; i++) for (let j = i + 1; j < routes.length; j++) {
      const p = routes[i], q = routes[j];
      if (!overlaps(p.box, q.box, 0)) continue;
      if (same(p.w.a, q.w.a) || same(p.w.a, q.w.b) || same(p.w.b, q.w.a) || same(p.w.b, q.w.b)) continue;
      let n = 0;
      for (let a = 0; a < p.poly.length - 1; a++) for (let b = 0; b < q.poly.length - 1; b++) if (segsCross(p.poly[a], p.poly[a + 1], q.poly[b], q.poly[b + 1])) n++;
      cost += 350 * n;
      rep.crossings += n;
      if (n && nets && nets.get(p.w.id) === nets.get(q.w.id)) rep.sameNet += n;
    }
    return cost;
  }

  // Tidy keeps physical meters and supply boxes upright on the bench,
  // and the oscilloscope upright in either view.
  const UPRIGHT_ON_BENCH = ['ammeter', 'voltmeter', 'ohmmeter', 'scope'];
  const hasFixedBenchOrientation = c => !!c && !!PPC.registry.get(c.type).fixedBenchOrientation;
  function keepsUpright(doc, view, id) {
    const c = circuit.getComp(doc, id);
    if (!c) return false;
    return c.type === 'scope' || (view === 'realistic' && (UPRIGHT_ON_BENCH.includes(c.type) || hasFixedBenchOrientation(c))) ||
      (view === 'schematic' && (c.type.startsWith('gate_') || ['logic_in', 'logic_out', 'rail_0v', 'rail_5v'].includes(c.type)));
  }

  function improveLayout(doc, view, opts = {}) {
    const lay = doc.layouts[view];
    const ids = doc.components.filter((c) => lay.comps[c.id] && doc.wires.some((w) => w.a.c === c.id || w.b.c === c.id)).map((c) => c.id);
    if (ids.length < 2) return;
    const isJunction = (id) => circuit.getComp(doc, id).type === 'junction';
    const home = new Map(ids.map((id) => [id, Object.assign({}, lay.comps[id])]));
    const cache = new Map();
    const cost = (cutoff) => { if (cache.size > 20000) cache.clear(); return tidyCost(doc, view, home, cache, null, null, cutoff); };
    let best = cost();
    // The circuit diagram routes every wire around parts, which is slower to
    // score, so it searches fewer, nearer positions per pass.
    const STEP = 20, reach = view === 'schematic' ? 2 : 3, turnReach = view === 'schematic' ? 1 : 2;
    const shifts = [];
    for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) if (i || j) shifts.push([i * STEP, j * STEP]);
    const orients = [];
    for (let r = 0; r < 4; r++) for (const f of [false, true]) orients.push({ r, f });
    const tryState = (pl, state) => {
      const old = { x: pl.x, y: pl.y, r: pl.r, f: pl.f };
      Object.assign(pl, state);
      const c = cost(best - 0.5);
      if (c < best - 0.5) { best = c; return true; }
      Object.assign(pl, old);
      return false;
    };
    const maxPasses = opts.passes || 8;
    const late = () => opts.deadline && Date.now() > opts.deadline;
    for (let pass = 0; pass < maxPasses && !late(); pass++) {
      let improved = false;
      for (const id of ids) {
        if (late()) break;
        const pl = lay.comps[id];
        const turns = keepsUpright(doc, view, id) ? orients.filter((o) => o.r === 0) : orients;
        if (!isJunction(id)) for (const o of turns) if ((o.r !== pl.r || o.f !== pl.f) && tryState(pl, o)) improved = true;
        for (const [dx, dy] of shifts) if (tryState(pl, { x: pl.x + dx, y: pl.y + dy })) improved = true;
        if (!isJunction(id)) {
          // A move and a turn together, for parts that only fit once turned.
          const x0 = pl.x, y0 = pl.y;
          for (const o of turns) for (const [dx, dy] of shifts) {
            if (Math.abs(dx) > turnReach * STEP || Math.abs(dy) > turnReach * STEP || (o.r === pl.r && o.f === pl.f)) continue;
            if (tryState(pl, { x: x0 + dx, y: y0 + dy, r: o.r, f: o.f })) { improved = true; break; }
          }
        }
      }
      // Swap two parts of a similar kind, keeping each one's orientation.
      for (let i = 0; i < ids.length && !late(); i++) for (let j = i + 1; j < ids.length; j++) {
        if (isJunction(ids[i]) || isJunction(ids[j])) continue;
        const p = lay.comps[ids[i]], q = lay.comps[ids[j]];
        const px = p.x, py = p.y;
        p.x = q.x; p.y = q.y; q.x = px; q.y = py;
        const c = cost(best - 0.5);
        if (c < best - 0.5) { best = c; improved = true; }
        else { q.x = p.x; q.y = p.y; p.x = px; p.y = py; }
      }
      if (!improved) break;
    }
  }

  // Judge the paths visitors actually see, including wire-to-wire avoidance.
  // Candidate searches use the cheaper independent routes, but may only replace
  // a drawing after this complete routing pass confirms it is no less readable.
  function schematicQuality(doc, routes = routeAll(doc, 'schematic', true)) {
    const report = {};
    tidyCost(doc, 'schematic', null, null, report, routes);
    // Wires drawn along or touching unrelated wires look like false junctions.
    report.wireConflicts = 0;
    // A wire that steps sideways and carries on the way it was going (a Z)
    // joins two parts that are out of line.
    report.jogs = 0;
    for (const r of routes.values()) {
      report.wireConflicts += r.conflicts || 0;
      const p = r.poly, n = p.length;
      if (n < 4) continue;
      const d0 = unit(p[1].x - p[0].x, p[1].y - p[0].y), d1 = unit(p[n - 1].x - p[n - 2].x, p[n - 1].y - p[n - 2].y);
      if (d0.x * d1.x + d0.y * d1.y > 0.99) report.jogs++;
    }
    report.defects = report.overlaps + report.crossings + report.overParts + report.wireConflicts;
    report.score = report.defects * 10000 + report.backwards * 500 + report.bends * 120 + report.detour * 0.5 + report.wireLength * 0.02;
    return report;
  }

  function hasReadableSize(doc, view) {
    const parts = Object.values(doc.layouts[view].comps);
    const b = viewBounds(doc, view);
    if (!b || parts.length < 2) return true;
    const [minW, minH] = MIN_SIZE[view];
    const spread = (axis) => Math.max(...parts.map(p => p[axis])) - Math.min(...parts.map(p => p[axis]));
    return (spread('x') < 1 || b.x2 - b.x >= minW - 20) && (spread('y') < 1 || b.y2 - b.y >= minH - 20);
  }

  // `loose` lets backwards leads and stepped wires pass: a drawing that is
  // clean apart from those still shows how its parts are arranged.
  function isReadableSchematic(doc, q, loose = false) {
    // Preserve deliberate rows/branches and simple textbook loops, however
    // many wires turn a corner of the loop. A single crossing with a hop is
    // often intentional (for example a bridge rectifier). Parts out of line
    // show as wires that step sideways, unless most wires run straight, as
    // in a logic diagram whose wires step between columns.
    if (q.overlaps || q.overParts || q.wireConflicts || q.crossings > 1 || (q.backwards && !loose) || q.maxBends > 2 || !hasReadableSize(doc, 'schematic')) return false;
    if (q.jogs && !loose && q.straight < Math.ceil(doc.wires.length * 0.6)) return false;
    return doc.components.every(c => {
      const p = doc.layouts.schematic.comps[c.id];
      if (!p) return true;
      // Authored diagonal drawings also use half-grid centers for nearby parts.
      const grid = GRID / 2;
      return Math.abs(p.x / grid - Math.round(p.x / grid)) < 1e-6 && Math.abs(p.y / grid - Math.round(p.y / grid)) < 1e-6 && (!keepsUpright(doc, 'schematic', c.id) || p.r === 0);
    });
  }

  // Tidy a view. The candidates are: the current layout with any saved bends
  // that rendering already rejects removed (no part moves); the textbook
  // layout for series-parallel circuits; and a local search, repeated within
  // the time budget until it stops improving, so a second click finds nothing
  // more to do. The circuit diagram judges candidates by the actual rendered
  // routes. A result with more overlaps, crossings or wires over parts than
  // the original is never kept. Returns true if the view changed.
  function tidy(doc, view, opts = {}) {
    const schematic = view === 'schematic';
    const tol = opts.tolerance || 30;
    const deadline = Date.now() + (opts.budget || 2500);
    const before = JSON.stringify(doc.layouts[view]);
    const qualityBefore = schematic ? schematicQuality(doc) : null;
    if (qualityBefore && isReadableSchematic(doc, qualityBefore)) return false;
    const readableBefore = hasReadableSize(doc, view);
    // `bundles` leaves out bench leads of one net crossing each other (see tidyCost).
    const untidyNow = (bundles) => { const r = {}; tidyCost(doc, view, null, null, r); return r.overlaps + r.crossings + r.overParts - (bundles ? r.sameNet : 0); };
    const untidyBefore = untidyNow();
    const save = () => JSON.stringify(doc.layouts[view]);
    const load = (json) => { doc.layouts[view] = JSON.parse(json); return doc.layouts[view]; };
    // Lower is better: defects first, then the overall score.
    const judge = (bundles) => {
      if (schematic) { const q = schematicQuality(doc); return { q, bad: q.defects, score: q.score }; }
      return { bad: untidyNow(bundles), score: tidyCost(doc, view) };
    };
    const better = (a, b) => a.bad < b.bad || (a.bad === b.bad && a.score < b.score - 0.5);
    // Never worse than the original; a search result must also score no
    // worse than an original of readable size. The textbook layout is the
    // goal for its circuits, so it only has to avoid new defects.
    const acceptable = (r, textbook) => {
      if (!schematic) return r.bad <= untidyBefore;
      if (untidyNow() > untidyBefore) return false;
      if (r.q.overlaps > qualityBefore.overlaps || r.q.defects > qualityBefore.defects) return false;
      return textbook || !readableBefore || r.q.score <= qualityBefore.score + 0.5;
    };
    const lay = doc.layouts[view];
    let fallback = before;
    if (schematic) {
      // Stored bends that rendering already rejects can be removed without
      // moving a single component. Keep that safe result if nothing beats it.
      for (const [id, route] of routeAll(doc, view)) {
        if (lay.wires[id] && lay.wires[id].pts.length && !route.pts.length) lay.wires[id] = { pts: [] };
      }
      const cleaned = save();
      const r = judge();
      if (cleaned !== before && r.q.defects <= qualityBefore.defects && r.q.score <= qualityBefore.score + 0.5 && untidyNow() <= untidyBefore) fallback = cleaned;
    }
    // Turning and mirroring parts where they stand is the gentlest repair, and
    // is kept apart from the position search: that search estimates wires
    // separately and can bundle a good turn with moves that create conflicts
    // in the complete drawing, losing both on rejection.
    const turnFrom = (from) => {
      load(from);
      let current = judge();
      for (const c of doc.components) {
        if (Date.now() >= deadline) break;
        const pl = doc.layouts[view].comps[c.id];
        if (!pl || c.type === 'junction') continue;
        let chosen = { r: pl.r, f: pl.f };
        for (const r of keepsUpright(doc, view, c.id) ? [0] : [0, 1, 2, 3]) {
          for (const f of [false, true]) {
            if (Date.now() >= deadline) break;
            Object.assign(pl, { r, f });
            const candidate = judge();
            if (acceptable(candidate, false) && better(candidate, current)) {
              chosen = { r, f };
              current = candidate;
            }
          }
        }
        Object.assign(pl, chosen);
      }
      return save() !== from ? { json: save(), r: current } : null;
    };
    let turned;
    const turnInPlace = () => (turned !== undefined ? turned : (turned = turnFrom(fallback)));
    // A drawing with only a slip or two, which turning parts puts right, is
    // the user's own arrangement: keep it instead of redrawing the circuit.
    if (schematic && qualityBefore.defects <= 2 && readableBefore) {
      const repair = turnInPlace();
      if (repair && isReadableSchematic(doc, repair.r.q)) { load(repair.json); return true; }
      load(fallback);
    }
    for (const c of doc.components) {
      const pl = doc.layouts[view].comps[c.id];
      if (pl) { pl.x = snap(pl.x); pl.y = snap(pl.y); }
      if (pl && keepsUpright(doc, view, c.id)) pl.r = 0;
    }
    const start = save();
    let best = null;
    // The textbook layout wins unless the search leaves fewer defects.
    const offer = (json, r, textbook) => {
      if (!acceptable(r, textbook)) return;
      if (!best || (best.textbook && !textbook ? r.bad < best.r.bad : better(r, best.r))) best = { json, r, textbook };
    };
    // Circuits made of series and parallel parts get the textbook layout.
    const sp = seriesParallel(doc, view);
    if (sp && layoutBestSeriesParallel(doc, view, sp, Math.min(deadline, Date.now() + 1200))) {
      // On the bench the estimate must be clean, apart from leads that share
      // a rail; in the diagram, the drawing.
      const r = judge(true);
      if (schematic || r.bad === 0) offer(save(), r, true);
    }
    // Logic circuits are drawn with the signals running left to right. Some
    // cannot be drawn that way without wires crossing (a latch, a half adder),
    // and the crossings are worth it: the search could only avoid them by
    // giving up the direction, so it is not run.
    let settled = false;
    if (!sp) {
      load(start);
      if (layoutLogic(doc, view)) {
        const r = judge();
        if (schematic || r.bad === 0) offer(save(), r, true);
        settled = !!best && (!schematic || r.q.defects === r.q.crossings);
      }
    }
    if (!settled && (!best || best.r.bad > 0)) {
      load(start);
      let cur = judge(), curJson = start;
      // Moving parts and turning them where they stand each clear what the
      // other cannot, so the two alternate until neither helps: a second
      // click then finds nothing more to do.
      for (let round = 0; round < 8 && Date.now() < deadline; round++) {
        searchPass(doc, view, tol, deadline);
        let r = judge(), json = save();
        if (!better(r, cur)) { r = cur; json = curJson; }
        const turn = schematic ? turnFrom(json) : null;
        if (turn && better(turn.r, r)) { r = turn.r; json = turn.json; }
        load(json);
        if (json === curJson) break;
        cur = r; curJson = json;
      }
      if (curJson !== start) offer(curJson, cur, false);
    }
    if (schematic && !best) {
      const repair = turnInPlace();
      if (repair) { load(repair.json); offer(repair.json, repair.r, false); }
    }
    if (best) { load(best.json); return best.json !== before; }
    load(fallback);
    return fallback !== before;
  }

  // One round of the local search and its finishing steps: line up parts,
  // spread runs, keep small circuits readable and separate overlaps, keeping
  // each step only if it does not make the layout worse.
  function searchPass(doc, view, tol, deadline) {
    improveLayout(doc, view, { deadline });
    const lay = doc.layouts[view];
    for (const w of doc.wires) lay.wires[w.id] = { pts: [] };
    const untidy = () => { const r = {}; tidyCost(doc, view, null, null, r); return r.overlaps + r.crossings + r.overParts; };
    {
      const saved = JSON.stringify(lay.comps), was = untidy();
      for (let i = 0; i < 3; i++) ensureMinimumSize(doc, view);
      if (untidy() > was) lay.comps = JSON.parse(saved);
    }
    // Spreading parts along a run keeps total wire length, so it is judged
    // only on overlaps, crossings and wires over parts.
    const steps = [
      [() => alignParts(doc, view, tol), () => tidyCost(doc, view)],
      [() => distributeRuns(doc, view), untidy],
      [() => resolveOverlaps(doc, view, doc.components.map((c) => c.id), [], 4), () => tidyCost(doc, view)]
    ];
    for (const [step, measure] of steps) {
      const saved = JSON.stringify(lay.comps), was = measure();
      step();
      if (measure() > was + 0.5) lay.comps = JSON.parse(saved);
    }
    for (const w of doc.wires) lay.wires[w.id] = { pts: [] };
  }

  // ---------- Series-parallel layout ----------
  // Most school circuits are sources in loops with parts in series and in
  // parallel. Those are drawn the textbook way: each circuit is a rectangle with
  // its source centered along the top and the rest along the bottom (in a
  // series loop of three or more, single parts at the ends go on the sides),
  // parallel branches stacked between two rails, and every gap along a side
  // equal. Separate circuits sit side by side. Anything else (parts with three
  // or more terminals, bridges, loose ends) returns null and is left to the search.

  const SOURCE_TYPES = ['battery', 'cell', 'dcsupply', 'acsupply'];
  const SP_SIZES = {
    schematic: { gap: 40, rail: 30, branch: 30, labelUp: 24, minW: 280, minH: 200, apart: 100 },
    realistic: { gap: 60, rail: 40, branch: 36, labelUp: 20, minW: 400, minH: 280, apart: 140 }
  };

  function reverseTree(t) {
    if (t.kind === 'leaf') return Object.assign({}, t, { from: t.to, to: t.from });
    if (t.kind === 'series') return { kind: 'series', parts: t.parts.slice().reverse().map(reverseTree) };
    // A bridge keeps its link; each row's two arms change places.
    if (t.kind === 'bridge') return { kind: 'bridge', parts: [t.parts[1], t.parts[0], t.parts[3], t.parts[2]].map(reverseTree).concat([t.parts[4]]) };
    return { kind: 'parallel', parts: t.parts.map(reverseTree) };
  }

  // Parts with a third terminal, and the terminal the other two reach through
  // the part (the hub): a potentiometer's wiper, a transistor's base, a two-way
  // switch's common contact. For the layout each is two halves that meet at
  // the hub, so a potential divider, a transistor switch and a changeover
  // circuit are series-parallel too.
  const HUB_TERMINAL = { potentiometer: 'w', npn: 'b', pnp: 'b', switch2: 'c' };

  // Decides how each hub part of a loop is drawn, and marks the tree for it.
  // - A potentiometer or transistor lies along a line (a "tap"): its two halves
  //   are neighbors in a series, with nothing between them, and whatever else
  //   joins the hub hangs from the tap as the other lines of a parallel group.
  // - A two-way switch used to bypass something is a part in the row whose
  //   spare contact is wired round the bypassed group on a line of its own.
  // - A two-way switch choosing between two branches stands where their rail
  //   would be, one contact to each branch.
  // Returns false if a hub part fits none of these (the search is used).
  function planHubs(loop, around) {
    const halves = new Map();
    (function collect(t) {
      if (t.kind !== 'leaf') { t.parts.forEach(collect); return; }
      if (!t.hub) return;
      if (!halves.has(t.c.id)) halves.set(t.c.id, []);
      halves.get(t.c.id).push(t);
    })(loop.tree);
    const contains = (t, leaf) => t === leaf || (t.kind !== 'leaf' && t.parts.some((p) => contains(p, leaf)));
    const pathTo = (leaf) => {
      const walk = (t, path) => {
        if (t === leaf) return path;
        if (t.kind === 'leaf') return null;
        for (let i = 0; i < t.parts.length; i++) { const found = walk(t.parts[i], path.concat([[t, i]])); if (found) return found; }
        return null;
      };
      return walk(loop.tree, []);
    };
    // Is `leaf` at one end of the first line of `t`? Every parallel group on
    // the way is then built onto the hub part at that end.
    const atEnd = (t, side, leaf, todo) => {
      if (t === leaf) return true;
      if (t.kind === 'leaf') return false;
      if (t.kind === 'series') return atEnd(t.parts[side === 'L' ? 0 : t.parts.length - 1], side, leaf, todo);
      if (t.kind !== 'parallel') return false;
      const branch = t.parts.find((p) => contains(p, leaf));
      const other = t['hub' + (side === 'L' ? 'R' : 'L')];
      if (t.selL || t.selR || t.portL || t.portR || t['hub' + side] || (other && other !== branch) || !atEnd(branch, side, leaf, todo)) return false;
      todo.push(() => { t['hub' + side] = branch; t['hub' + side + 'Key'] = leaf.c.id + ':' + leaf.hub; });
      return true;
    };
    // Is `leaf` the spare contact at the start (or end) of a branch of group `g`?
    const asPort = (g, side, leaf, todo) => {
      if (g.kind !== 'parallel' || g.selL || g.selR || g['port' + side]) return false;
      const branch = g.parts.find((p) => contains(p, leaf));
      if (branch !== leaf && !(branch.kind === 'series' && branch.parts[side === 'L' ? 0 : branch.parts.length - 1] === leaf)) return false;
      if (branch === g.hubL || branch === g.hubR || g.parts.length < 2) return false;
      todo.push(() => { g['port' + side] = branch; g['port' + side + 'Key'] = leaf.c.id + ':' + (side === 'L' ? leaf.to : leaf.from); });
      return true;
    };
    for (const pair of halves.values()) {
      if (pair.length !== 2) return false;
      const p1 = pathTo(pair[0]), p2 = pathTo(pair[1]);
      let d = 0;
      while (p1[d][1] === p2[d][1]) d++;
      const lca = p1[d][0], i1 = p1[d][1], i2 = p2[d][1];
      const [first, second] = i1 < i2 ? pair : [pair[1], pair[0]];
      const info = { c: first.c, hub: first.hub, first, second };
      first.info = second.info = info;
      const fork = first.c.type === 'switch2';
      const todo = [];
      if (lca.kind === 'series') {
        const i = Math.min(i1, i2), E1 = lca.parts[i], E2 = lca.parts[i + 1];
        if (Math.abs(i1 - i2) !== 1 || first.to !== info.hub || second.from !== info.hub) return false;
        // A two-way switch that sends the whole loop past its source (a
        // capacitor charged through one contact and discharged through the
        // other) is drawn beside the source, its spare contact wired round
        // the outside of the source to the far end of the loop. The rest of
        // the loop becomes the row the switch stands in.
        const flat = (t) => (t.kind === 'series' && !t.tight ? t.parts : [t]);
        const bare = (g) => g.kind === 'parallel' && g.parts.length === 2 && !g.hubL && !g.hubR && !g.portL && !g.portR && !g.selL && !g.selR;
        if (fork && around && lca === loop.tree && lca.parts.length === 2 && !lca.joints) {
          const lead = E1 === first && bare(E2) && E2.parts.includes(second);
          const tail = E2 === second && bare(E1) && E1.parts.includes(first);
          if (lead || tail) {
            const group = lead ? E2 : E1, spare = lead ? second : first, chain = group.parts.find((p) => p !== spare);
            const rest = flat(chain), shift = lead ? 1 : 0;
            if (chain.joints) lca.joints = new Set([...chain.joints].map((k) => k + shift));
            lca.parts = lead ? [first].concat(rest) : rest.concat([second]);
            Object.assign(info, { kind: 'around', through: lead ? first : second, spare });
            continue;
          }
        }
        if (!fork) {
          info.kind = 'tap';
          if (!atEnd(E1, 'R', first, todo) || !atEnd(E2, 'L', second, todo)) return false;
        } else {
          info.kind = 'bypass';
          if (E2 !== second && atEnd(E1, 'R', first, todo) && asPort(E2, 'L', second, todo)) { info.through = first; info.portGroup = E2; }
          else {
            todo.length = 0;
            if (E1 === first || !atEnd(E2, 'L', second, todo) || !asPort(E1, 'R', first, todo)) return false;
            info.through = second; info.portGroup = E1;
          }
        }
        (lca.joints = lca.joints || new Set()).add(i);
      } else {
        if (!fork || lca.kind !== 'parallel') return false;
        const side = first.from === info.hub && second.from === info.hub ? 'L' : first.to === info.hub && second.to === info.hub ? 'R' : null;
        if (!side) return false;
        const b1 = lca.parts[Math.min(i1, i2)], b2 = lca.parts[Math.max(i1, i2)];
        const ends = (b, leaf) => b === leaf || (b.kind === 'series' && b.parts[side === 'L' ? 0 : b.parts.length - 1] === leaf);
        if (!ends(b1, first) || !ends(b2, second)) return false;
        // The switch takes the place of the rail of its two branches only.
        let group = lca;
        if (lca.parts.length > 2) {
          if (lca.hubL === b1 || lca.hubR === b1 || lca.hubL === b2 || lca.hubR === b2 || lca.portL === b1 || lca.portR === b1 || lca.portL === b2 || lca.portR === b2) return false;
          group = { kind: 'parallel', parts: [b1, b2] };
          lca.parts = lca.parts.filter((b) => b !== b1 && b !== b2).concat([group]);
        } else if (lca.hubL || lca.hubR || lca.portL || lca.portR) return false;
        if (group['sel' + side]) return false;
        info.kind = 'select'; info.side = side; info.group = group;
        group['sel' + side] = info;
      }
      todo.forEach((run) => run());
    }
    // A tap sits on a line with the other lines to one side of it, and a spare
    // contact's wire goes round the other side, so one group cannot have both.
    const sound = (t) => t.kind === 'leaf' || ((t.kind !== 'parallel' || !((t.hubL || t.hubR) && (t.portL || t.portR))) && t.parts.every(sound));
    if (!sound(loop.tree)) return false;
    // Parts of a series joined by a hub part touch: no wire between them.
    (function tighten(t) {
      if (t.kind === 'leaf') return;
      t.parts.forEach(tighten);
      if (t.kind !== 'series' || !t.joints) return;
      const out = [];
      for (let i = 0; i < t.parts.length; i++) {
        const run = [t.parts[i]];
        while (t.joints.has(i) && i < t.parts.length - 1) run.push(t.parts[++i]);
        out.push(run.length === 1 ? run[0] : { kind: 'series', parts: run, tight: true });
      }
      delete t.joints;
      if (out.length === 1) t.tight = true;
      else t.parts = out;
    })(loop.tree);
    return true;
  }

  // `around` draws a two-way switch that bypasses its whole loop round the
  // source (planHubs): always in the diagram, and on the bench only when the
  // bench follows the diagram's arrangement (alignBench).
  function seriesParallel(doc, view, around = view === 'schematic') {
    const comps = doc.components.filter((c) => c.type !== 'junction');
    if (comps.length < 2) return null;
    const { netOf } = circuit.buildNets(doc);
    const edges = [];
    for (const c of comps) {
      if (!doc.layouts[view].comps[c.id]) return null;
      // A part with three or more terminals counts only the wired ones: a scope
      // used as a single-channel probe is a two-terminal measurement branch
      // (its unused channel is still reserved by the wire router).
      const all = Object.keys(terminalsLocal(view, c));
      const ids = all.length > 2 ? all.filter((t) => doc.wires.some((w) => (w.a.c === c.id && w.a.t === t) || (w.b.c === c.id && w.b.t === t))) : all;
      const nodes = ids.map((t) => netOf.get(c.id + ':' + t));
      if (nodes.some((nd) => nd === undefined) || new Set(nodes).size !== nodes.length) return null;
      if (c.type === 'transformer' && ids.length === 4) {
        // Two coils, each a part of its own loop (see the loops below).
        edges.push({ c, ids: ['p1', 'p2'], nodes: [nodes[ids.indexOf('p1')], nodes[ids.indexOf('p2')]], coil: true },
          { c, ids: ['s1', 's2'], nodes: [nodes[ids.indexOf('s1')], nodes[ids.indexOf('s2')]], coil: true });
        continue;
      }
      const hub = HUB_TERMINAL[c.type];
      if (ids.length === 3 && hub) {
        // Two halves that meet at the hub; planHubs works out how they are drawn.
        const h = ids.indexOf(hub), [i, j] = [0, 1, 2].filter((k) => k !== h);
        edges.push({ c, ids: [ids[i], hub], nodes: [nodes[i], nodes[h]], hub }, { c, ids: [hub, ids[j]], nodes: [nodes[h], nodes[j]], hub });
        continue;
      }
      if (ids.length !== 2) return null;
      edges.push({ c, ids, nodes });
    }
    const degree = new Map();
    for (const e of edges) for (const nd of e.nodes) degree.set(nd, (degree.get(nd) || 0) + 1);
    for (const d of degree.values()) if (d < 2) return null;
    for (const c of doc.components) if (c.type === 'junction' && !degree.has(netOf.get(c.id + ':j'))) return null;
    // Separate circuits: edges joined through shared nets.
    const groups = [];
    const seen = new Set();
    for (const e of edges) {
      if (seen.has(e)) continue;
      const group = [], stack = [e];
      seen.add(e);
      while (stack.length) {
        const x = stack.pop();
        group.push(x);
        for (const y of edges) if (!seen.has(y) && y.nodes.some((nd) => x.nodes.includes(nd))) { seen.add(y); stack.push(y); }
      }
      groups.push(group);
    }
    // A transformer joins two loops: one coil is a part in the row of a loop
    // drawn earlier, and the other is the source of the next loop, which is
    // drawn on the far side of that row. So loops with a source of their own
    // come first, then each loop fed by a coil that is already drawn.
    const loops = [];
    const drawnCoil = new Map();
    const hasSource = (g) => g.some((e) => SOURCE_TYPES.includes(e.c.type));
    const fedBy = (g) => g.find((e) => e.coil && drawnCoil.has(e.c.id));
    for (const pending = groups.slice(); pending.length;) {
      let gi = pending.findIndex(hasSource);
      if (gi < 0) gi = pending.findIndex(fedBy);
      const group = pending.splice(Math.max(gi, 0), 1)[0];
      const src = group.find((e) => SOURCE_TYPES.includes(e.c.type)) || fedBy(group) || group.find((e) => !e.hub && !e.coil) || group.find((e) => !e.hub);
      if (!src || group.some((e) => e !== src && e.c === src.c)) return null;
      const link = !!src.coil && drawnCoil.has(src.c.id);
      // A coil used as a source starts at the end beside the start of the drawn coil.
      const pi = link ? src.ids.findIndex((t) => t[1] === drawnCoil.get(src.c.id).from[1]) : src.ids.indexOf('p') >= 0 ? src.ids.indexOf('p') : 0;
      const sNode = src.nodes[pi], tNode = src.nodes[1 - pi];
      const leafOf = (e) => Object.assign({ kind: 'leaf', c: e.c, from: e.ids[0], to: e.ids[1] }, e.hub ? { hub: e.hub } : null, e.coil ? { coil: true } : null);
      let items = group.filter((e) => e !== src).map((e) => ({ u: e.nodes[0], v: e.nodes[1], t: leafOf(e) }));
      if (!items.length) return null;
      const orient = (it, u) => (it.u === u ? it.t : reverseTree(it.t));
      const flat = (t, kind) => (t.kind === kind ? t.parts : [t]);
      for (let guard = 0; items.length > 1 && guard < 500; guard++) {
        let merged = false;
        for (let i = 0; i < items.length && !merged; i++) {
          for (let j = i + 1; j < items.length; j++) {
            const a = items[i], b = items[j];
            if ((a.u === b.u && a.v === b.v) || (a.u === b.v && a.v === b.u)) {
              const t = { kind: 'parallel', parts: flat(a.t, 'parallel').concat(flat(orient(b, a.u), 'parallel')) };
              items = items.filter((x) => x !== a && x !== b).concat([{ u: a.u, v: a.v, t }]);
              merged = true;
              break;
            }
          }
        }
        if (merged) continue;
        const count = new Map();
        for (const it of items) for (const nd of [it.u, it.v]) count.set(nd, (count.get(nd) || 0) + 1);
        for (const [nd, k] of count) {
          if (k !== 2 || nd === sNode || nd === tNode) continue;
          const [a, b] = items.filter((it) => it.u === nd || it.v === nd);
          const x = a.u === nd ? a.v : a.u, y = b.u === nd ? b.v : b.u;
          if (x === y) continue;
          const t = { kind: 'series', parts: flat(orient(a, x), 'series').concat(flat(orient(b, nd), 'series')) };
          items = items.filter((it) => it !== a && it !== b).concat([{ u: x, v: y, t }]);
          merged = true;
          break;
        }
        if (merged) continue;
        // A bridge: two rows of two arms between the same ends, and a link
        // from the middle of one row to the middle of the other.
        for (const link of items) {
          const a = link.u, b = link.v;
          if (count.get(a) !== 3 || count.get(b) !== 3 || [a, b].some((nd) => nd === sNode || nd === tNode)) continue;
          const arms = (nd) => items.filter((it) => it !== link && (it.u === nd || it.v === nd));
          const far = (it, nd) => (it.u === nd ? it.v : it.u);
          const [a1, a2] = arms(a), [b1, b2] = arms(b);
          const u = far(a1, a), v = far(a2, a);
          if (u === v || [u, v].some((nd) => nd === a || nd === b)) continue;
          const bu = [b1, b2].find((it) => far(it, b) === u), bv = [b1, b2].find((it) => far(it, b) === v);
          if (!bu || !bv || bu === bv) continue;
          const t = { kind: 'bridge', parts: [orient(a1, u), orient(a2, a), orient(bu, u), orient(bv, b), orient(link, a)] };
          items = items.filter((it) => ![link, a1, a2, bu, bv].includes(it)).concat([{ u, v, t }]);
          merged = true;
          break;
        }
        if (!merged) break;
      }
      if (items.length !== 1) return null;
      const it = items[0];
      if (!((it.u === sNode && it.v === tNode) || (it.u === tNode && it.v === sNode))) return null;
      const loop = { src: { kind: 'leaf', c: src.c, from: src.ids[pi], to: src.ids[1 - pi], link }, tree: orient(it, sNode) };
      // Branches are stacked in the order their parts were added to the
      // circuit, unless the wiring asks for another (layoutBestSeriesParallel).
      const added = new Map(doc.components.map((c, i) => [c.id, i]));
      const first = (t) => (t.kind === 'leaf' ? added.get(t.c.id) : Math.min(...t.parts.map(first)));
      (function sort(t) {
        if (t.kind === 'leaf') return;
        t.parts.forEach(sort);
        if (t.kind === 'parallel') t.parts.sort((a, b) => first(a) - first(b));
      })(loop.tree);
      if (!planHubs(loop, around)) return null;
      // Only one coil of a transformer can be a part in a row.
      const coils = [];
      (function find(t) { if (t.kind !== 'leaf') t.parts.forEach(find); else if (t.coil) coils.push(t); })(loop.tree);
      if (coils.some((leaf) => drawnCoil.has(leaf.c.id))) return null;
      coils.forEach((leaf) => drawnCoil.set(leaf.c.id, leaf));
      loops.push(loop);
    }
    // Every drawn coil must feed a loop (two loops with a source each cannot share a transformer).
    for (const id of drawnCoil.keys()) if (!loops.some((l) => l.src.link && l.src.c.id === id)) return null;
    // Transistors stand upright with the base on the left, and a transformer
    // has its coils to the left and right, so a circuit with either is drawn
    // in columns: the same drawing with x and y exchanged.
    const columns = drawnCoil.size > 0 || (view === 'schematic' && edges.some((e) => e.hub && (e.c.type === 'npn' || e.c.type === 'pnp')));
    return { netOf, loops, columns };
  }

  // Places every part of a series-parallel circuit and gives each wire bends at
  // the corners of the drawing (on the bench they become smooth curves, so
  // wires run round the loop instead of across parts). Returns false if a part
  // cannot be lined up.
  // `sp.turned` (set by layoutBestSeriesParallel) asks for columns in a circuit
  // that does not need them.
  function layoutSeriesParallel(doc, view, sp) {
    if ((sp.columns || sp.turned) && layoutLoops(doc, view, sp, true)) return true;
    return !sp.turned && layoutLoops(doc, view, sp, false);
  }

  // With `columns` the drawing is made as usual and then x and y are exchanged:
  // the source stands on the left and each row becomes a column.
  function layoutLoops(doc, view, sp, columns) {
    const cfg = SP_SIZES[view] || SP_SIZES.schematic;
    const lay = doc.layouts[view];
    const net = (c, t) => sp.netOf.get(c.id + ':' + t);
    // Where parts, terminals, wires and spare-contact hooks are written. A side
    // of a loop is laid out on its own, as a row, and then turned into place
    // (see `capture`), so these are swapped while it is.
    let termAt = new Map();
    let segs = new Map();
    let hooks = [];
    let sinkComps = lay.comps;
    const setComp = (id, pl) => { sinkComps[id] = pl; };
    // The quarter turn of the side being laid out: 0 for the bottom row, 1
    // for the left side (running down) and 3 for the right side (running up).
    let frameRot = 0;
    const addSeg = (nt, p, q) => {
      if (Math.abs(p.x - q.x) < 1e-6 && Math.abs(p.y - q.y) < 1e-6) return;
      if (!segs.has(nt)) segs.set(nt, []);
      segs.get(nt).push([p, q]);
    };
    const addPath = (nt, pts) => { for (let i = 0; i < pts.length - 1; i++) addSeg(nt, pts[i], pts[i + 1]); };
    // Room for the step in a wire that joins a terminal off its line, and the
    // length of the wires a part hangs from (in the diagram, where wires meet
    // terminals head on; bench wires curve into a terminal on the line).
    const JOG = 30, STEM = view === 'schematic' ? 20 : 0;
    // A tap points to the side its group's other lines are on: out of the
    // loop (a potentiometer's wiper, to what it feeds), or, for a transistor
    // standing in columns, towards the source, so its base faces left.
    const tapDirOf = (id) => (circuit.getComp(doc, id).type === 'potentiometer' || !columns ? 1 : -1);
    // Where a row's "down" (out of the loop) points in the finished drawing.
    const frameDown = () => {
      const d = [{ x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }, { x: 1, y: 0 }][frameRot];
      return columns ? { x: d.y, y: d.x } : d;
    };
    // Room for a part's label beside a row. The diagram writes a label above
    // a part lying across the page and to the right of one standing upright
    // (meters keep theirs above their reading), so it can fall either side.
    const labelRoom = (c) => {
      if (view !== 'schematic') return { up: cfg.labelUp, down: 0 };
      const def = PPC.registry.get(c.type);
      const text = [doc.settings && doc.settings.showLabels ? c.label : '', def.valueText ? def.valueText(c) : ''].filter(Boolean).join('  ');
      const F = frameDown(), flat = Math.abs(F.y) > 0.5 || ['voltmeter', 'ammeter', 'ohmmeter', 'scope'].includes(c.type);
      const size = !text ? 0 : flat ? cfg.labelUp : Math.ceil((text.length * 6.6 + 16) / 10) * 10;
      return F.y > 0.5 || F.x < -0.5 || (flat && Math.abs(F.y) < 0.5) ? { up: size, down: 0 } : { up: 0, down: size };
    };
    // Every way a part may be turned: its terminals and box about its origin.
    function turns(c) {
      const local = terminalsLocal(view, c);
      const [bx, by, bw, bh] = localBounds(view, c);
      const out = [];
      for (const r of keepsUpright(doc, view, c.id) ? [((columns ? 3 : 0) - frameRot + 4) % 4] : [0, 1, 2, 3]) {
        for (const f of [false, true]) {
          const pl = { x: 0, y: 0, r, f };
          const at = {};
          for (const id of Object.keys(local)) {
            const p = xform(pl, local[id][0], local[id][1]), d = xdir(pl, local[id][2], local[id][3]);
            at[id] = { x: p.x, y: p.y, dx: d.x, dy: d.y };
          }
          const corners = [xform(pl, bx, by), xform(pl, bx + bw, by), xform(pl, bx, by + bh), xform(pl, bx + bw, by + bh)];
          out.push({
            r, f, at, plain: (f !== columns ? 0.5 : 0) + (r === 0 ? 0 : r === 2 ? 1 : 2),
            minX: Math.min(...corners.map((p) => p.x)), maxX: Math.max(...corners.map((p) => p.x)),
            minY: Math.min(...corners.map((p) => p.y)), maxY: Math.max(...corners.map((p) => p.y))
          });
        }
      }
      return out;
    }
    // Orientation that puts terminal `from` left of (or above) terminal `to`.
    // `outward` (−1 left, +1 right) turns a side part so its underside, where
    // a meter shows its reading, faces out of the rectangle. In a row, a part
    // whose ends are not in line is given a step in the wire at its far end.
    function orientLeaf(leaf, vertical, outward = 0) {
      const along = vertical ? 'y' : 'x', cross = vertical ? 'x' : 'y', dAlong = vertical ? 'dy' : 'dx';
      let best = null;
      for (const o of turns(leaf.c)) {
        const A = o.at[leaf.from], B = o.at[leaf.to];
        if (B[along] - A[along] < 1) continue;
        const jog = Math.abs(B[cross] - A[cross]) > 0.5 ? B[cross] - A[cross] : 0;
        if (jog && (vertical || A[dAlong] > -0.5 || B[dAlong] < 0.5)) continue;
        // A part with both ends on one face hangs from the row by two short
        // wires. A transformer's coil faces into its loop, so that its other
        // coil faces out of the row.
        // One with both ends on its underside (a scope) stands on the row the same way.
        const facesIn = !vertical && !jog && A.dy < -0.5 && B.dy < -0.5;
        const hang = facesIn ? STEM : !vertical && !jog && A.dy > 0.5 && B.dy > 0.5 ? -STEM : 0;
        if (leaf.coil && !facesIn) continue;
        // Standing upright, such a part keeps the same two short wires, from the side its ends face.
        const step = vertical && !jog && A.dx * B.dx > 0.5 ? -Math.sign(A.dx) * STEM : 0;
        let score = (hang > 0 ? 2 : hang < 0 ? 4 : (A[dAlong] < -0.5 ? 0 : 4) + (B[dAlong] > 0.5 ? 0 : 4)) + (o.f !== columns ? 0.5 : 0) + (jog ? 20 : 0);
        score += vertical ? (o.r % 2 === 1 ? 0 : 2) : (o.r === 0 ? 0 : o.r === 2 ? 1 : 2);
        if (outward && xdir(o, 0, 1).x * outward < 0) score += 3;
        if (!best || score < best.score) best = Object.assign({}, o, { A, B, jog, hang, step, facesIn, score });
      }
      return best;
    }
    // How a hub part is turned for its place in the drawing (see planHubs).
    const geoms = new Map();
    function geom(info) {
      const key = info.c.id + ':' + frameRot;
      if (geoms.has(key)) return geoms.get(key);
      let best = null;
      const e1 = info.first.from === info.hub ? info.first.to : info.first.from;
      const e2 = info.second.from === info.hub ? info.second.to : info.second.from;
      for (const o of turns(info.c)) {
        const H = o.at[info.hub], A = o.at[e1], B = o.at[e2];
        let score = o.plain;
        if (info.kind === 'tap') {
          // Ends in line, left to right; the tap between them, pointing to its side.
          if (Math.abs(A.y - B.y) > 0.5 || H.x - A.x < 1 || B.x - H.x < 1) continue;
          const dir = tapDirOf(info.c.id);
          if ((H.y - A.y) * dir < -0.5 || H.dy * dir < 0.5) continue;
          score += (A.dx < -0.5 ? 0 : 4) + (B.dx > 0.5 ? 0 : 4);
        } else if (info.kind === 'around') {
          // Hub on the line, facing on along the row; both contacts face back
          // to the corner, the one in the loop just inside the line and the
          // spare one just outside it.
          const lead = info.through === info.first, T = lead ? A : B, P = lead ? B : A, s = lead ? 1 : -1;
          if ((H.x - T.x) * s < 1 || (H.x - P.x) * s < 1 || T.y - H.y > -0.5 || P.y - H.y < 0.5 || T.dx * s > -0.5 || P.dx * s > -0.5 || H.dx * s < 0.5) continue;
        } else if (info.kind === 'bypass') {
          // Hub on the line, facing on; the spare contact above, the other below.
          const first = info.through === info.first, T = first ? A : B, P = first ? B : A;
          if ((first ? H.x - T.x : T.x - H.x) < 1 || P.y - H.y > -0.5 || T.y - H.y < -0.5) continue;
        } else {
          // Hub at the rail; the first branch's contact above, the second's below.
          const U = info.group.parts.indexOf(info.group.parts.find((b) => b === info.first || (b.kind !== 'leaf' && b.parts.includes(info.first)))) === 0 ? A : B, L = U === A ? B : A;
          if ((info.side === 'L' ? U.x - H.x : H.x - U.x) < 1 || U.y - H.y > -0.5 || L.y - H.y < 0.5) continue;
        }
        if (!best || score < best.score) best = Object.assign({}, o, { score, H, A, B });
      }
      geoms.set(key, best);
      return best;
    }
    function measureHalf(t) {
      const info = t.info, g = geom(info);
      if (!g) return false;
      const E = t === info.first ? g.A : g.B;
      t.ext = 0;
      if (info.kind === 'tap') {
        t.w = Math.abs(E.x - g.H.x);
        // A label beside an upright part goes on the side its tap does not.
        let room = labelRoom(info.c);
        const dir = tapDirOf(info.c.id);
        if ((dir > 0 && room.down) || (dir < 0 && room.up)) room = dir > 0 ? { up: room.down, down: 0 } : { up: 0, down: room.up };
        t.up = g.A.y - g.minY + room.up; t.down = g.maxY - g.A.y + room.down;
        t.ext = t === info.first ? Math.max(0, g.A.x - g.minX) : Math.max(0, g.maxX - g.B.x);
      } else if (info.kind === 'around') {
        // Only the switch's way through is in the row; `inset` is how far its
        // end contact sits off the line (into the loop).
        const T = t === info.first ? g.A : g.B, room = labelRoom(info.c);
        t.w = Math.abs(T.x - g.H.x);
        t.up = g.H.y - g.minY + room.up; t.down = g.maxY - g.H.y + room.down;
        t.inset = T.y - g.H.y;
      } else if (info.kind === 'bypass') {
        // The spare contact takes no room: its wire is drawn by the group.
        if (t !== info.through) { t.w = 0; t.up = 0; t.down = 0; return true; }
        t.w = Math.abs(E.x - g.H.x) + JOG;
        const room = labelRoom(info.c);
        t.up = g.H.y - g.minY + room.up; t.down = g.maxY - g.H.y + room.down;
      } else {
        const upper = E.y < g.H.y, line = E.y + (upper ? -1 : 1) * (info.jog || 0);
        t.w = Math.abs(E.x - g.H.x) + (info.jog ? 20 : 0);
        t.up = upper ? Math.max(0, line - g.minY) + labelRoom(info.c).up : 0;
        t.down = upper ? 0 : Math.max(0, g.maxY - line);
      }
      return true;
    }
    function putHalf(t, X, Y) {
      const info = t.info, g = geom(info), first = t === info.first;
      const E = first ? g.A : g.B, endNet = net(t.c, first ? t.from : t.to);
      let ox, oy;
      if (info.kind === 'tap') {
        ox = X - (first ? g.A.x : g.H.x); oy = Y - g.A.y;
      } else if (info.kind === 'around') {
        oy = Y - g.H.y;
        ox = first ? X - E.x : X - g.H.x;
      } else if (info.kind === 'bypass') {
        if (t !== info.through) return;
        oy = Y - g.H.y;
        const ey = oy + E.y;
        // At an end of the bottom row the corner of the rectangle meets the
        // contact (info.corner); elsewhere the wire steps across to it.
        if (first) {
          ox = X + JOG - E.x;
          if (info.corner) addSeg(endNet, { x: info.corner.x, y: ey }, { x: X + JOG, y: ey });
          else addPath(endNet, [{ x: X, y: Y }, { x: X + JOG - 20, y: Y }, { x: X + JOG - 20, y: ey }, { x: X + JOG, y: ey }]);
        } else {
          ox = X - g.H.x;
          const ex = ox + E.x;
          if (info.corner) addSeg(endNet, { x: ex, y: ey }, { x: info.corner.x, y: ey });
          else addPath(endNet, [{ x: ex, y: ey }, { x: ex + 20, y: ey }, { x: ex + 20, y: Y }, { x: ex + JOG, y: Y }]);
        }
      } else {
        // On its own line of the group, the hub on the group's center line.
        const e = info.jog || 0, upper = E.y < g.H.y;
        oy = Y + (upper ? e : -e) - E.y;
        const ey = oy + E.y;
        if (info.side === 'L') {
          ox = X - g.H.x;
          const ex = ox + E.x;
          if (e) addPath(endNet, [{ x: ex, y: ey }, { x: ex + 10, y: ey }, { x: ex + 10, y: Y }, { x: ex + 20, y: Y }]);
        } else {
          ox = X + t.w - g.H.x;
          const ex = ox + E.x;
          if (e) addPath(endNet, [{ x: X, y: Y }, { x: X + 10, y: Y }, { x: X + 10, y: ey }, { x: ex, y: ey }]);
        }
      }
      setComp(t.c.id, { x: ox, y: oy, r: g.r, f: g.f });
      for (const id of [info.hub, info.first.from === info.hub ? info.first.to : info.first.from, info.second.from === info.hub ? info.second.to : info.second.from]) {
        termAt.set(t.c.id + ':' + id, { x: ox + g.at[id].x, y: oy + g.at[id].y });
      }
    }
    const leftNet = (t) => (t.kind === 'leaf' ? net(t.c, t.from) : leftNet(t.parts[0]));
    const rightNet = (t) => (t.kind === 'leaf' ? net(t.c, t.to) : t.kind === 'series' ? rightNet(t.parts[t.parts.length - 1]) : t.kind === 'bridge' ? rightNet(t.parts[1]) : rightNet(t.parts[0]));
    // A part can stand upright if turning it reads well: any symbol, but on
    // the bench only parts with a lead at each end (not meters or supplies).
    const canStand = (t) => {
      if (t.kind !== 'leaf' || t.hub || !orientLeaf(t, true)) return false;
      if (view === 'schematic') return true;
      const local = terminalsLocal(view, t.c);
      return local[t.from][2] * local[t.to][2] < 0;
    };
    // A bridge is two rows of two arms between its rails. A link that can
    // stand joins the middles of the rows; any other lies between the rows,
    // joined to the upper row at its left end and the lower at its right.
    function measureBridge(t) {
      const [p1, p2, p3, p4, link] = t.parts;
      const arms = [p1, p2, p3, p4];
      if (!arms.every(measure)) return false;
      const room = (p) => p.w + 2 * p.ext + 2 * cfg.rail;
      const below = Math.max(p1.down, p2.down), above = Math.max(p3.up, p4.up);
      t.stand = canStand(link) ? orientLeaf(link, true) : null;
      if (t.stand) {
        const len = t.stand.B.y - t.stand.A.y;
        t.xa = t.xb = Math.max(room(p1), room(p3));
        t.w = t.xa + Math.max(room(p2), room(p4));
        t.mid = 0;
        t.drop = Math.max(len + 2 * cfg.gap, below + len + above + 20);
        if (t.stand.step) {
          // Its body and label reach past its ends, toward the arms beside it.
          const o = t.stand, label = labelRoom(link.c);
          t.drop = Math.max(t.drop, len + 2 * Math.max(below + o.A.y - o.minY + label.up, above + o.maxY - o.B.y + label.down) + 20);
        }
      } else {
        if (!measure(link)) return false;
        const span = link.w + 2 * cfg.rail;
        t.xa = Math.max(room(p1), room(p3) - span);
        t.xb = t.xa + span;
        t.w = t.xb + Math.max(room(p4), room(p2) - span);
        t.mid = below + cfg.branch + link.up;
        t.drop = t.mid + link.down + cfg.branch + above;
      }
      t.up = Math.max(p1.up, p2.up); t.down = t.drop + Math.max(p3.down, p4.down);
      t.ext = 0;
      return true;
    }
    function putBridge(t, X, Y) {
      const [p1, p2, p3, p4, link] = t.parts;
      const xr = X + t.w, xa = X + t.xa, xb = X + t.xb, yb = Y + t.drop;
      const nu = leftNet(p1), nv = rightNet(p2), na = rightNet(p1), nb = rightNet(p3);
      const arm = (p, x0, x1, y, n0, n1) => {
        const x = x0 + (x1 - x0 - p.w) / 2;
        put(p, x, y);
        addSeg(n0, { x: x0, y }, { x, y }); addSeg(n1, { x: x + p.w, y }, { x: x1, y });
      };
      addSeg(nu, { x: X, y: Y }, { x: X, y: yb }); addSeg(nv, { x: xr, y: Y }, { x: xr, y: yb });
      arm(p1, X, xa, Y, nu, na); arm(p2, xa, xr, Y, na, nv);
      arm(p3, X, xb, yb, nu, nb); arm(p4, xb, xr, yb, nb, nv);
      if (t.stand) {
        const o = t.stand, len = o.B.y - o.A.y, y0 = Y + (t.drop - len) / 2;
        putUpright(link, o, xa, y0);
        addSeg(na, { x: xa, y: Y }, { x: xa, y: y0 }); addSeg(nb, { x: xa, y: y0 + len }, { x: xa, y: yb });
      } else {
        const ym = Y + t.mid;
        put(link, xa + cfg.rail, ym);
        addPath(na, [{ x: xa, y: Y }, { x: xa, y: ym }, { x: xa + cfg.rail, y: ym }]);
        addPath(nb, [{ x: xb - cfg.rail, y: ym }, { x: xb, y: ym }, { x: xb, y: yb }]);
      }
    }
    // The width a line needs for its parts to have equal lengths of wire
    // between them and to both ends, each long enough to clear the bodies
    // either side of it.
    const lineOf = (p) => (p.kind === 'series' && !p.tight ? p.parts : [p]);
    function lineWidth(items) {
      let gap = Math.max(cfg.gap, items[0].ext + 20, items[items.length - 1].ext + 20);
      for (let i = 0; i < items.length - 1; i++) gap = Math.max(gap, items[i].ext + items[i + 1].ext + 20);
      return items.reduce((a, p) => a + p.w, 0) + gap * (items.length + 1);
    }
    // Size of a tree laid along a horizontal line: width between its end
    // terminals, and room above and below the line (labels included).
    function measure(t) {
      if (t.kind === 'leaf') {
        if (t.hub) return measureHalf(t);
        const o = orientLeaf(t, false);
        if (!o) return false;
        t.o = o; t.w = o.B.x - o.A.x + (o.jog ? JOG : 0);
        // A bench wire curves round into a terminal that faces the row: leave room for the curve.
        const room = labelRoom(t.c);
        t.up = Math.max(0, o.A.y - o.hang - o.minY) + room.up + (o.facesIn && !o.hang ? 40 : 0); t.down = Math.max(0, o.maxY - o.A.y + o.hang) + room.down;
        t.ext = Math.max(0, o.A.x - o.minX, o.jog ? 0 : o.maxX - o.B.x);
        return true;
      }
      if (t.kind === 'parallel' && (t.selL || t.selR)) {
        // Two branches from a two-way switch: one line each side of its hub,
        // moved apart (with a step in each wire) if the branches need room.
        const forks = [t.selL, t.selR].filter(Boolean);
        forks.forEach((info) => { info.jog = 0; });
        if (!t.parts.every(measure)) return false;
        const room = t.parts[0].down + cfg.branch + t.parts[1].up;
        const e = room > 40 ? Math.ceil((room - 40) / 20) * 10 : 0;
        if (e) {
          forks.forEach((info) => { info.jog = e; });
          if (!t.parts.every(measure)) return false;
        }
        t.lines = [-20 - e, 20 + e];
        t.w = Math.max(...t.parts.map((p) => p.w)) + (t.selL ? 0 : cfg.rail) + (t.selR ? 0 : cfg.rail);
        t.up = 20 + e + t.parts[0].up; t.down = 20 + e + t.parts[1].down;
        t.ext = 0;
        // Both ends fixed: a shorter branch is stretched, so it needs a gap to stretch.
        return !(t.selL && t.selR) || t.parts.every((p) => t.w - p.w < 0.5 || (p.kind === 'series' && !p.tight));
      }
      if (t.kind === 'bridge') return measureBridge(t);
      if (!t.parts.every(measure)) return false;
      if (t.kind === 'series') {
        // Two groups hung from one tap, one each side of it: their lines are
        // put level, so that what joins the tap from both sides is one row.
        for (let i = 0; t.tight && i < t.parts.length - 1; i++) {
          const p = t.parts[i], q = t.parts[i + 1];
          if (p.kind !== 'parallel' || q.kind !== 'parallel' || !p.hubR || !q.hubL || p.hubRKey !== q.hubLKey) continue;
          for (let k = 1; k < Math.min(p.lines.length, q.lines.length); k++) {
            const far = tapDirOf(p.hubRKey.split(':')[0]) > 0 ? Math.max(p.lines[k], q.lines[k]) : Math.min(p.lines[k], q.lines[k]);
            for (const g of [p, q]) {
              const move = far - g.lines[k];
              for (let j = k; j < g.lines.length; j++) g.lines[j] += move;
              g.up = Math.max(...g.parts.map((b, j) => b.up - g.lines[j])); g.down = Math.max(...g.parts.map((b, j) => b.down + g.lines[j]));
            }
          }
        }
        t.w = t.parts.reduce((a, p) => a + p.w, 0) + (t.tight ? 0 : cfg.gap * (t.parts.length - 1));
        t.up = Math.max(...t.parts.map((p) => p.up)); t.down = Math.max(...t.parts.map((p) => p.down));
      } else {
        // A branch built onto a hub part is the first line; the wire of a
        // spare contact goes round the far side. Meters connected across
        // something hang below it, as in textbooks.
        const hub = t.hubL || t.hubR, ports = [t.portL, t.portR].filter(Boolean);
        const rest = t.parts.filter((p) => p !== hub && !ports.includes(p));
        if (!t.ordered) rest.sort((p, q) => isMeterLeaf(p) - isMeterLeaf(q));
        // A transformer coil is the last line, so its other coil faces out of the group.
        const main = (hub ? [hub] : []).concat(rest.filter((p) => !p.coil), rest.filter((p) => p.coil));
        if (!main.length) return false;
        const dir = hub ? tapDirOf((t.hubLKey || t.hubRKey).split(':')[0]) : 1;
        const at = new Map([[main[0], 0]]);
        const stack = (list, sign) => {
          let y = 0;
          for (let i = 1; i < list.length; i++) {
            y += sign > 0 ? list[i - 1].down + cfg.branch + list[i].up : -(list[i - 1].up + cfg.branch + list[i].down);
            at.set(list[i], y);
          }
        };
        stack(main, dir);
        stack([main[0]].concat(ports), -dir);
        // A plain group is a ladder: its lines are equally spaced, and it
        // can be stretched across its loop with its rails as the loop's sides.
        if (isPlainGroup(t) && main.length > 2) {
          let pitch = 0;
          for (let i = 1; i < main.length; i++) pitch = Math.max(pitch, at.get(main[i]) - at.get(main[i - 1]));
          main.forEach((p, i) => at.set(p, i * pitch));
        }
        t.fillW = isLadderGroup(t) ? Math.max(...main.map((p) => lineWidth(lineOf(p)))) : 0;
        t.parts = main.concat(ports);
        t.lines = t.parts.map((p) => at.get(p));
        t.w = Math.max(...t.parts.map((p) => p.w + (p === hub ? (t.hubL && t.hubR ? 0 : cfg.rail) : 2 * p.ext + 2 * cfg.rail)));
        if (t.hubL && t.hubR && t.w - hub.w > 0.5 && !(hub.kind === 'series' && !hub.tight)) return false;
        t.up = Math.max(...t.parts.map((p, i) => p.up - t.lines[i])); t.down = Math.max(...t.parts.map((p, i) => p.down + t.lines[i]));
      }
      t.ext = 0;
      return true;
    }
    function putLeaf(t, o, X, Y) {
      const hang = o.hang || 0;
      setComp(t.c.id, { x: X - o.A.x, y: Y + hang - o.A.y, r: o.r, f: o.f });
      const A = { x: X, y: Y + hang }, B = { x: X + o.B.x - o.A.x, y: Y + hang + o.B.y - o.A.y };
      termAt.set(t.c.id + ':' + t.from, A);
      termAt.set(t.c.id + ':' + t.to, B);
      if (hang) { addSeg(net(t.c, t.from), { x: X, y: Y }, A); addSeg(net(t.c, t.to), B, { x: B.x, y: Y }); }
      if (o.jog) addPath(net(t.c, t.to), [B, { x: B.x + JOG - 10, y: B.y }, { x: B.x + JOG - 10, y: Y }, { x: B.x + JOG, y: Y }]);
    }
    // A part standing on a line at X, its first end level with Y.
    function putUpright(t, o, X, Y) {
      const x = X + o.step, len = o.B.y - o.A.y;
      setComp(t.c.id, { x: x - o.A.x, y: Y - o.A.y, r: o.r, f: o.f });
      termAt.set(t.c.id + ':' + t.from, { x, y: Y });
      termAt.set(t.c.id + ':' + t.to, { x, y: Y + len });
      if (o.step) { addSeg(net(t.c, t.from), { x: X, y: Y }, { x, y: Y }); addSeg(net(t.c, t.to), { x, y: Y + len }, { x: X, y: Y + len }); }
    }
    // Lay a tree out from its left terminal at (X, Y); `width` stretches a series to fit.
    function put(t, X, Y, width) {
      if (t.kind === 'leaf') {
        if (t.hub) putHalf(t, X, Y); else putLeaf(t, t.o, X, Y);
        return;
      }
      if (t.kind === 'bridge') { putBridge(t, X, Y); return; }
      if (t.kind === 'series') {
        const n = t.parts.length;
        const gap = t.tight ? 0 : cfg.gap + (width ? (width - t.w) / (n - 1) : 0);
        let x = X;
        t.parts.forEach((p, i) => {
          put(p, x, Y);
          if (i < n - 1) addSeg(rightNet(p), { x: x + p.w, y: Y }, { x: x + p.w + gap, y: Y });
          x += p.w + gap;
        });
        return;
      }
      const xl = X, xr = X + (width || t.w), nl = leftNet(t), nr = rightNet(t);
      t.parts.forEach((p, i) => {
        const y = Y + t.lines[i];
        if (width) {
          // Stretched across the loop: every line runs from rail to rail.
          const items = lineOf(p), gap = (width - items.reduce((a, q) => a + q.w, 0)) / (items.length + 1);
          addSeg(nl, { x: xl, y: Y }, { x: xl, y }); addSeg(nr, { x: xr, y: Y }, { x: xr, y });
          let x = xl;
          items.forEach((q, k) => {
            addSeg(k ? leftNet(q) : nl, { x, y }, { x: x + gap, y });
            put(q, x + gap, y);
            x += gap + q.w;
          });
          addSeg(nr, { x, y }, { x: xr, y });
          return;
        }
        const flushL = !!t.selL || p === t.hubL, flushR = !!t.selR || p === t.hubR;
        const both = flushL && flushR && t.w - p.w > 0.5;
        const off = flushL ? 0 : flushR ? t.w - p.w : (t.w - p.w) / 2;
        put(p, X + off, y, both ? t.w : 0);
        const end = both ? xr : X + off + p.w;
        // The rails start at the hub part's own terminal, if there is one.
        const fromL = t.hubL ? termAt.get(t.hubLKey) : { x: xl, y: Y }, fromR = t.hubR ? termAt.get(t.hubRKey) : { x: xr, y: Y };
        if (p === t.portL) hooks.push({ key: t.portLKey, left: true, to: { x: X + off, y } });
        else if (!flushL) { addSeg(nl, fromL, { x: xl, y }); addSeg(nl, { x: xl, y }, { x: X + off, y }); }
        if (p === t.portR) hooks.push({ key: t.portRKey, left: false, to: { x: end, y } });
        else if (!flushR) { addSeg(nr, fromR, { x: xr, y }); addSeg(nr, { x: end, y }, { x: xr, y }); }
      });
    }

    // Spare-contact wires: out of the switch, then round to the contact's own line.
    function resolveHooks() {
      for (const h of hooks) {
        const T = termAt.get(h.key);
        if (!T) return false;
        const x = T.x + (h.left ? -10 : 10);
        addPath(sp.netOf.get(h.key), [T, { x, y: T.y }, { x, y: h.to.y }, h.to]);
      }
      hooks = [];
      return true;
    }
    // Lays a side out by `fn` as a row from (0, 0) along +x, with the loop's
    // inside up, then turns it a quarter turn `rot` and moves (0, 0) to `at`.
    function capture(rot, at, fn) {
      const saved = [sinkComps, termAt, segs, hooks, frameRot];
      sinkComps = {}; termAt = new Map(); segs = new Map(); hooks = []; frameRot = rot;
      const ok = fn() !== false && resolveHooks();
      const out = { comps: sinkComps, termAt, segs };
      [sinkComps, termAt, segs, hooks, frameRot] = saved;
      if (!ok) return false;
      const [c, sn] = [[1, 0], [0, 1], [-1, 0], [0, -1]][rot];
      const move = (p) => ({ x: at.x + c * p.x - sn * p.y, y: at.y + sn * p.x + c * p.y });
      for (const [id, pl] of Object.entries(out.comps)) setComp(id, Object.assign(move(pl), { r: normRot(pl.r + rot), f: pl.f }));
      for (const [k, p] of out.termAt) termAt.set(k, move(p));
      for (const [nt, list] of out.segs) for (const [p, q] of list) addSeg(nt, move(p), move(q));
      return true;
    }
    // Parts in a row of length `len`, with equal lengths of wire from the
    // start, between them and to the end; `n0` is the net at the start. A
    // row's first (or last) part may have its end contact off the line
    // (`inset`): the wire to the corner runs at that contact's level.
    function layRow(list, len, n0, insetStart = 0, insetEnd = 0) {
      if (!list.length) { addSeg(n0, { x: 0, y: 0 }, { x: len, y: 0 }); return; }
      const gap = (len - list.reduce((a, p) => a + p.w, 0)) / (list.length + 1);
      let x = 0;
      list.forEach((p, k) => {
        const y = k === 0 ? insetStart : 0, at = x + gap;
        addSeg(k === 0 ? n0 : leftNet(p), { x, y }, { x: at, y });
        put(p, at, 0);
        x = at + p.w;
      });
      addSeg(rightNet(list[list.length - 1]), { x, y: insetEnd }, { x: len, y: insetEnd });
    }
    // A loop with its row shared between three sides (`loop.split` = [i, j]):
    // its first i parts down the left side, the next along the bottom and the
    // rest up the right side, as in most textbook drawings. Each side is laid
    // out as a row and turned into place, so whatever hangs from a part (a
    // meter connected across it, a potentiometer's output) hangs outside the
    // loop. A two-way switch drawn round its source stands at the corner
    // beside the source's end it is wired to.
    function layoutSplitLoop(loop, so) {
      const parts = loop.tree.kind === 'series' && !loop.tree.tight ? loop.tree.parts : [loop.tree];
      const [i, j] = loop.split;
      const sides = [parts.slice(0, i), parts.slice(i, j), parts.slice(j)];
      const ROTS = [1, 0, 3];
      const around = [];
      (function find(t) { if (t.kind !== 'leaf') t.parts.forEach(find); else if (t.info && t.info.kind === 'around' && t.info.through === t) around.push(t); })(loop.tree);
      for (const t of around) {
        if (t === t.info.first ? sides[0][0] !== t : sides[2][sides[2].length - 1] !== t) return false;
      }
      // A bridge's diamond reads only across the page.
      if (sides[0].concat(sides[2]).some((t) => t.kind === 'bridge')) return false;
      for (let k = 0; k < 3; k++) {
        frameRot = ROTS[k];
        const ok = sides[k].every(measure);
        frameRot = 0;
        if (!ok) return false;
      }
      // How far each side's parts reach into the loop and out of it.
      const inner = (list) => Math.max(0, ...list.map((p) => p.up)), outer = (list) => Math.max(0, ...list.map((p) => p.down));
      const lens = sides.map((list) => (list.length ? lineWidth(list) : 0));
      const insetL = sides[0].length && sides[0][0].info && sides[0][0].info.kind === 'around' ? sides[0][0].inset : 0;
      const lastR = sides[2][sides[2].length - 1];
      const insetR = lastR && lastR.info && lastR.info.kind === 'around' ? lastR.inset : 0;
      const room = labelRoom(loop.src.c);
      const sw = so.B.x - so.A.x, over = Math.max(0, so.A.x - so.minX, so.maxX - so.B.x);
      // A bench supply's sockets face down from inside its box: their wires
      // drop clear of the box before they turn along the top.
      const lead = view !== 'schematic' && so.A.dy > 0.5 && so.B.dy > 0.5 ? so.maxY - so.A.y + 16 : 0;
      const srcIn = Math.max(0, so.maxY - so.A.y - lead) + room.down, srcOut = so.A.y - so.minY + room.up + lead;
      const reach = Math.max(inner(sides[0]) - insetL, inner(sides[2]) - insetR, 0);
      const W = Math.ceil(Math.max(cfg.minW, sw + 2 * Math.max(cfg.gap, over + (reach ? reach + 20 : 0)), lens[1], inner(sides[0]) + inner(sides[2]) + 2 * cfg.gap) / 10) * 10;
      const H = Math.ceil(Math.max(cfg.minH, lens[0], lens[2], srcIn + inner(sides[1]) + cfg.gap) / 10) * 10;
      const XL = snap(originX + outer(sides[0])), XR = XL + W, Y0 = 0, YB = H;
      const xs = XL + (W - sw) / 2, xe = xs + sw;
      const sN = net(loop.src.c, loop.src.from), tN = net(loop.src.c, loop.src.to);
      const edge = (k) => (k === 0 ? sN : rightNet(parts[k - 1]));
      putLeaf(loop.src, so, xs, Y0 - lead);
      if (lead) { addSeg(sN, { x: xs, y: Y0 - lead }, { x: xs, y: Y0 }); addSeg(tN, { x: xe, y: Y0 - lead }, { x: xe, y: Y0 }); }
      addSeg(sN, { x: XL - insetL, y: Y0 }, { x: xs, y: Y0 });
      addSeg(tN, { x: xe, y: Y0 }, { x: XR + insetR, y: Y0 });
      // A two-way switch at an end of the bottom row has its contact off the
      // line: that corner of the rectangle moves to the contact.
      const endLeaf = (t, last) => (t.kind === 'leaf' ? t : t.kind === 'series' ? endLeaf(t.parts[last ? t.parts.length - 1 : 0], last) : null);
      const cornerDrop = (leaf, last, x) => {
        const info = leaf && leaf.info;
        if (!info || info.kind !== 'bypass' || info.through !== leaf || (info.first === leaf) === last) return 0;
        const g = geom(info);
        info.corner = { x };
        return (last ? g.B.y : g.A.y) - g.H.y;
      };
      (function clear(t) { if (t.kind !== 'leaf') t.parts.forEach(clear); else if (t.info) t.info.corner = null; })(loop.tree);
      const M = sides[1];
      frameRot = 0;
      const dropL = M.length ? cornerDrop(endLeaf(M[0], false), false, 0) : 0;
      const dropR = M.length ? cornerDrop(endLeaf(M[M.length - 1], true), true, W) : 0;
      if (!capture(1, { x: XL, y: Y0 }, () => layRow(sides[0], H, sN, insetL, 0))) return false;
      if (!capture(3, { x: XR, y: YB }, () => layRow(sides[2], H, edge(j), 0, insetR))) return false;
      if (dropL) addSeg(edge(i), { x: XL, y: YB }, { x: XL, y: YB + dropL });
      if (dropR) addSeg(edge(j), { x: XR, y: YB }, { x: XR, y: YB + dropR });
      const ok = capture(0, { x: XL, y: YB }, () => {
        if (!M.length) { addSeg(edge(i), { x: 0, y: 0 }, { x: W, y: 0 }); return true; }
        // Equal lengths of wire between the corners and the parts.
        const gap = (W - M.reduce((a, p) => a + p.w, 0)) / (M.length + 1);
        let x = 0;
        M.forEach((p, k) => {
          const at = x + gap;
          if (k || !dropL) addSeg(k === 0 ? edge(i) : leftNet(p), { x, y: 0 }, { x: at, y: 0 });
          put(p, at, 0);
          x = at + p.w;
        });
        if (!dropR) addSeg(edge(j), { x, y: 0 }, { x: W, y: 0 });
        return true;
      });
      if (!ok) return false;
      // The spare contact's wire runs up past the source, over it, and down
      // to the far corner (in columns: out past the source and back below it).
      for (const t of around) {
        const info = t.info, lead = t === info.first;
        const P = termAt.get(info.c.id + ':' + (lead ? info.spare.to : info.spare.from));
        if (!P) return false;
        const yTop = Math.floor((Y0 - srcOut - 20) / 10) * 10, xEnd = lead ? XR : XL;
        addPath(lead ? tN : sN, [P, { x: P.x, y: yTop }, { x: xEnd, y: yTop }, { x: xEnd, y: Y0 }]);
      }
      loop.stats = { counts: sides.map((list) => list.length), W, H };
      originX = Math.max(originX, XR + cfg.apart + outer(sides[2]));
      return true;
    }

    let originX = 0;
    // What hangs below the row of a loop with a transformer coil in it, so
    // the loop fed by the other coil is only drawn there if it is clear.
    const below = new Map();
    for (const loop of sp.loops) {
      // A source that is a coil is already placed: the loop is built onto it.
      let so = null, onto = null;
      if (loop.src.link) {
        const pl = lay.comps[loop.src.c.id];
        if (!below.has(loop.src.c.id)) return false;
        const o = turns(loop.src.c).find((t) => t.r === pl.r && t.f === pl.f);
        if (!o) return false;
        const A = o.at[loop.src.from], B = o.at[loop.src.to];
        if (Math.abs(A.y - B.y) > 0.5 || B.x - A.x < 1 || A.dy < 0.5) return false;
        so = Object.assign({}, o, { A, B, jog: 0, hang: 0 });
        onto = { x: pl.x + A.x, y: pl.y + A.y + STEM };
      } else so = orientLeaf(loop.src, false);
      if (!so || so.jog) return false;
      if (loop.split && !onto) {
        if (!layoutSplitLoop(loop, so)) return false;
        continue;
      }
      // A switch drawn round its source needs the sides (layoutSplitLoop).
      let roundSource = false;
      (function find(t) { if (t.kind !== 'leaf') t.parts.forEach(find); else if (t.info && t.info.kind === 'around') roundSource = true; })(loop.tree);
      if (roundSource) return false;
      let bottom = loop.tree, sideL = null, sideR = null;
      // A part beside the source, left and right: its leaf (reversed, since
      // the loop runs from right to left along the top) and how it is turned.
      const tops = [null, null];
      if (bottom.kind === 'series' && !bottom.tight) {
        const parts = bottom.parts, n = parts.length;
        const at = n === 3 && isLadderGroup(parts[1]) ? 1 : n === 2 ? parts.findIndex(isLadderGroup) : -1;
        let mid = null;
        if (n >= 3 && canStand(parts[0]) && canStand(parts[n - 1])) { sideL = parts[0]; sideR = parts[n - 1]; mid = parts.slice(1, -1); }
        else if (at >= 0) {
          // A ladder has the bottom to itself: a part in series with it
          // stands on the side next to it, or, if it cannot be turned (a
          // bench meter), sits beside the source with its sockets to the loop.
          const first = parts[at - 1], last = parts[at + 1];
          // Both ends must face down from the row, as a bench meter's do.
          const beside = (t) => {
            if (onto || view === 'schematic' || t.kind !== 'leaf' || t.hub || t.coil) return null;
            const leaf = reverseTree(t), o = orientLeaf(leaf, false);
            return o && !o.jog && o.A.dy > 0.5 && o.B.dy > 0.5 ? { leaf, o } : null;
          };
          const top = [first, last].map((t) => (t && !canStand(t) ? beside(t) : null));
          if ([first, last].every((t, i) => !t || canStand(t) || top[i])) {
            if (first && !top[0]) sideL = first;
            if (last && !top[1]) sideR = last;
            tops[0] = top[0]; tops[1] = top[1];
            mid = [parts[at]];
          }
        }
        if (mid) bottom = mid.length === 1 ? mid[0] : { kind: 'series', parts: mid };
      }
      const row = bottom.kind === 'series' && !bottom.tight ? bottom.parts : [bottom];
      if (!row.every(measure)) return false;
      // A ladder alone on the bottom is stretched from side to side.
      const fill = row.length === 1 && row[0].fillW ? row[0] : null;
      // A coil is drawn in the row itself, or as the last line of a group in
      // the row, so the next loop has room beyond it.
      const coils = [];
      (function find(t) { if (t.kind !== 'leaf') t.parts.forEach(find); else if (t.coil) coils.push(t); })(loop.tree);
      const holds = (p, leaf) => p === leaf || (p.kind === 'parallel' && !p.selL && !p.selR && p.parts.includes(leaf));
      if (coils.some((leaf) => !row.some((p) => holds(p, leaf)))) return false;
      const oL = sideL && orientLeaf(sideL, true, -1);
      const oR = sideR && orientLeaf(reverseTree(sideR), true, 1);
      if ((sideL && !oL) || (sideR && !oR)) return false;
      const sideW = Math.max(...[oL, oR].map((o) => (o ? o.maxX - o.minX + Math.abs(o.step) : 0)));
      // A part beside the source sits midway between the source's body (a
      // supply box reaches well past its sockets) and the corner.
      const over = Math.max(0, so.A.x - so.minX, so.maxX - so.B.x);
      const topW = Math.max(0, ...tops.map((t) => (t ? t.o.B.x - t.o.A.x + 2 * (Math.max(t.o.A.x - t.o.minX, t.o.maxX - t.o.B.x) + 40) : 0)));
      let W = Math.max(cfg.minW, (so.B.x - so.A.x) + 2 * Math.max(cfg.gap, topW && over + topW) + sideW, fill ? fill.fillW : lineWidth(row) + sideW);
      const lenL = oL ? oL.B.y - oL.A.y : 0, lenR = oR ? oR.B.y - oR.A.y : 0;
      // The source's ends reach the top of the loop by two short wires if
      // they face into it: a coil's, and a bench supply's sockets, which face
      // down from inside its box (their wires drop clear of the box first).
      const lead = onto ? STEM : view !== 'schematic' && so.A.dy > 0.5 && so.B.dy > 0.5 ? so.maxY - so.A.y + 16 : 0;
      const room = Math.max(0, so.maxY - so.A.y - lead, ...tops.map((t) => (t ? t.o.maxY - t.o.A.y : 0))) + Math.max(...row.map((p) => p.up)) + cfg.gap;
      let H = Math.max(cfg.minH, room, Math.max(lenL, lenR) + 2 * cfg.gap + cfg.labelUp);
      if (fill && !oL && !oR && !onto) {
        // Nothing on the sides: the source and the lines are equally spaced rows.
        const n = fill.lines.length;
        H = Math.max(room, fill.lines[1] - fill.lines[0], Math.ceil(cfg.minH / n / 10) * 10);
        fill.lines = fill.lines.map((_, i) => i * H);
      }
      // A tall ladder is widened, so the drawing is not a narrow column.
      if (fill) W = Math.max(W, Math.ceil(0.8 * (H + fill.lines[fill.lines.length - 1]) / 20) * 20);
      // Source, centered along the top.
      const XL = onto ? onto.x - (W - (so.B.x - so.A.x)) / 2 : originX, XR = XL + W;
      const Y0 = onto ? onto.y : 0, YB = Y0 + H;
      const xs = XL + (W - (so.B.x - so.A.x)) / 2;
      const srcA = { x: xs, y: Y0 - lead }, srcB = { x: xs + so.B.x - so.A.x, y: Y0 - lead };
      if (onto) {
        for (const part of below.get(loop.src.c.id)) if (part.y > Y0 - 20 && part.x2 > XL - 20 && part.x < XR + 20) return false;
        termAt.set(loop.src.c.id + ':' + loop.src.from, srcA); termAt.set(loop.src.c.id + ':' + loop.src.to, srcB);
      } else putLeaf(loop.src, so, xs, Y0 - lead);
      addSeg(net(loop.src.c, loop.src.from), srcA, { x: srcA.x, y: Y0 }); addSeg(net(loop.src.c, loop.src.to), srcB, { x: srcB.x, y: Y0 });
      // A two-way switch at an end of the row has its contact off the line:
      // that corner of the rectangle moves to the contact.
      const endLeaf = (t, last) => (t.kind === 'leaf' ? t : t.kind === 'series' ? endLeaf(t.parts[last ? t.parts.length - 1 : 0], last) : null);
      const cornerDrop = (leaf, last, x) => {
        const info = leaf && leaf.info;
        if (!info || info.kind !== 'bypass' || info.through !== leaf || (info.first === leaf) === last) return 0;
        const g = geom(info);
        info.corner = { x };
        return (last ? g.B.y : g.A.y) - g.H.y;
      };
      (function clear(t) { if (t.kind !== 'leaf') t.parts.forEach(clear); else if (t.info) t.info.corner = null; })(loop.tree);
      const dropL = cornerDrop(endLeaf(row[0], false), false, XL), dropR = cornerDrop(endLeaf(row[row.length - 1], true), true, XR);
      const sN = net(loop.src.c, loop.src.from), tN = net(loop.src.c, loop.src.to);
      // Sides: a single part centered, or a plain wire.
      const lNet = leftNet(bottom), rNet = rightNet(bottom);
      const xe = xs + so.B.x - so.A.x;
      if (tops[0]) {
        const { leaf, o } = tops[0], w = o.B.x - o.A.x, x = XL + (xs - over - XL - w) / 2;
        putLeaf(leaf, o, x, Y0);
        addSeg(lNet, { x: XL, y: Y0 }, { x, y: Y0 }); addSeg(sN, { x: x + w, y: Y0 }, { x: xs, y: Y0 });
      } else addSeg(sN, { x: XL, y: Y0 }, { x: xs, y: Y0 });
      if (tops[1]) {
        const { leaf, o } = tops[1], w = o.B.x - o.A.x, x = xe + over + (XR - xe - over - w) / 2;
        putLeaf(leaf, o, x, Y0);
        addSeg(tN, { x: xe, y: Y0 }, { x, y: Y0 }); addSeg(rNet, { x: x + w, y: Y0 }, { x: XR, y: Y0 });
      } else addSeg(tN, { x: xe, y: Y0 }, { x: XR, y: Y0 });
      if (oL) {
        const y0 = Y0 + (H - lenL) / 2;
        putUpright(sideL, oL, XL, y0);
        addSeg(sN, { x: XL, y: Y0 }, { x: XL, y: y0 }); addSeg(lNet, { x: XL, y: y0 + lenL }, { x: XL, y: YB + dropL });
      } else addSeg(tops[0] ? lNet : sN, { x: XL, y: Y0 }, { x: XL, y: YB + dropL });
      if (oR) {
        const y0 = Y0 + (H - lenR) / 2;
        putUpright(reverseTree(sideR), oR, XR, y0);
        addSeg(tN, { x: XR, y: Y0 }, { x: XR, y: y0 }); addSeg(rNet, { x: XR, y: y0 + lenR }, { x: XR, y: YB + dropR });
      } else addSeg(tops[1] ? rNet : tN, { x: XR, y: Y0 }, { x: XR, y: YB + dropR });
      // The rest along the bottom, with equal gaps from corner to corner.
      // Equal lengths of wire between corners and parts (W leaves room for
      // bodies that reach past their terminals).
      const gap = fill ? 0 : (W - row.reduce((a, p) => a + p.w, 0)) / (row.length + 1);
      let x = XL;
      const spans = [];
      row.forEach((p, i) => {
        if (i || !dropL) addSeg(i === 0 ? lNet : leftNet(p), { x, y: YB }, { x: x + gap, y: YB });
        put(p, x + gap, YB, fill ? W : 0);
        spans.push({ p, x: x + gap - p.ext, x2: x + gap + p.w + p.ext, y: YB + p.down });
        x += gap + (fill ? W : p.w);
      });
      if (!dropR) addSeg(rNet, { x, y: YB }, { x: XR, y: YB });
      for (const leaf of coils) below.set(leaf.c.id, spans.filter((sp) => !holds(sp.p, leaf)));
      originX = Math.max(originX, XR + cfg.apart + sideW);
    }
    if (!resolveHooks()) return false;
    for (const pl of Object.values(lay.comps)) { pl.x = r2(pl.x); pl.y = r2(pl.y); }

    // Wires follow the drawing: each runs along its net's lines from one
    // terminal to the other. Junction parts sit at the busiest point of their net.
    const keyOf = (p) => `${Math.round(p.x * 10)},${Math.round(p.y * 10)}`;
    const graphs = new Map();
    for (const [nt, list] of segs) {
      const g = new Map();
      const node = (p) => { const k = keyOf(p); if (!g.has(k)) g.set(k, { p, nb: new Set() }); return k; };
      // Split segments where another segment's end lies on them.
      const pts = [];
      for (const [p, q] of list) pts.push(p, q);
      for (const [p, q] of list) {
        const on = pts.filter((r) => (Math.abs(r.x - p.x) < 1e-6 && Math.abs(r.x - q.x) < 1e-6 && (r.y - p.y) * (r.y - q.y) < 0) || (Math.abs(r.y - p.y) < 1e-6 && Math.abs(r.y - q.y) < 1e-6 && (r.x - p.x) * (r.x - q.x) < 0));
        const chain = [p].concat(on.sort((a, b) => (Math.abs(a.x - p.x) + Math.abs(a.y - p.y)) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y))), [q]);
        for (let i = 0; i < chain.length - 1; i++) {
          const a = node(chain[i]), b = node(chain[i + 1]);
          if (a !== b) { g.get(a).nb.add(b); g.get(b).nb.add(a); }
        }
      }
      graphs.set(nt, g);
    }
    // Each wire runs along its net's lines from one end to the other, so the
    // drawing is the same however the net was wired, and wires that share a
    // stretch are drawn as one line there. The junctions of each net go where
    // its wires are shortest, at a branch or a corner if they can be: a
    // rail's junctions end up at its branches, in the order the wires join
    // them. `plan.conflicts` counts the pairs of wires that share a point
    // without sharing an end (none, if the branches are stacked in the order
    // they are wired), so that the caller can try other orders.
    const juncs = doc.components.filter((c) => c.type === 'junction');
    const terminalKeys = new Set([...termAt.values()].map(keyOf));
    const plan = { conflicts: 0, length: 0 };
    const paths = new Map(), merged = new Set();
    const juncNets = new Map();
    for (const c of juncs) {
      const nt = sp.netOf.get(c.id + ':j');
      if (!graphs.has(nt) || !graphs.get(nt).size) return false;
      if (!juncNets.has(nt)) juncNets.set(nt, []);
      juncNets.get(nt).push(c);
    }
    // A long stretch can also take a junction at its middle.
    for (const nt of juncNets.keys()) {
      const g = graphs.get(nt);
      for (const [k, n] of [...g]) for (const k2 of [...n.nb]) {
        if (k >= k2) continue;
        const q = g.get(k2).p, len = Math.abs(q.x - n.p.x) + Math.abs(q.y - n.p.y);
        if (len < 40) continue;
        const d = snap(len / 2), m = { x: n.p.x + Math.sign(q.x - n.p.x) * d, y: n.p.y + Math.sign(q.y - n.p.y) * d }, km = keyOf(m);
        if (g.has(km)) continue;
        g.set(km, { p: m, nb: new Set([k, k2]), mid: true });
        n.nb.delete(k2); n.nb.add(km); g.get(k2).nb.delete(k); g.get(k2).nb.add(km);
      }
    }
    for (const nt of new Set(doc.wires.map((w) => sp.netOf.get(w.a.c + ':' + w.a.t)))) {
      const g = graphs.get(nt);
      if (!g) continue;
      const keys = [...g.keys()], index = new Map(keys.map((k, i) => [k, i])), N = keys.length;
      const nodes = keys.map((k) => g.get(k));
      // Paths along the lines, from every point the wires can start from.
      const from = new Map();
      const walk = (i) => {
        if (from.has(i)) return from.get(i);
        const prev = new Int16Array(N).fill(-2), queue = [i];
        prev[i] = -1;
        for (let h = 0; h < queue.length; h++) for (const nb of nodes[queue[h]].nb) { const j = index.get(nb); if (prev[j] === -2) { prev[j] = queue[h]; queue.push(j); } }
        from.set(i, prev);
        return prev;
      };
      const cache = new Map();
      const pathOf = (i, j) => {
        const key = i * N + j;
        if (cache.has(key)) return cache.get(key);
        const prev = walk(i), list = [], on = new Uint8Array(N);
        let length = 0;
        if (prev[j] !== -2) for (let k = j; k !== -1; k = prev[k]) {
          if (list.length) length += Math.abs(nodes[k].p.x - nodes[list[list.length - 1]].p.x) + Math.abs(nodes[k].p.y - nodes[list[list.length - 1]].p.y);
          list.push(k); on[k] = 1;
        }
        const path = { list: list.reverse(), on, length };
        cache.set(key, path);
        return path;
      };
      const mine = juncNets.get(nt) || [];
      const slot = new Map(mine.map((c, i) => [c.id + ':j', i]));
      // Wires of this net whose ends are both on its lines.
      const wires = [];
      for (const w of doc.wires) {
        if (sp.netOf.get(w.a.c + ':' + w.a.t) !== nt) continue;
        const ends = [w.a, w.b].map((e) => {
          const key = e.c + ':' + e.t;
          if (slot.has(key)) return { key, j: slot.get(key) };
          const at = termAt.get(key);
          return at && index.has(keyOf(at)) ? { key, at: index.get(keyOf(at)) } : null;
        });
        if (ends[0] && ends[1]) wires.push({ w, ends });
      }
      const spots = keys.map((k, i) => i).filter((i) => !terminalKeys.has(keys[i]));
      // A junction reads best at a branch, then at a corner, then mid-wire.
      const odd = nodes.map((n) => {
        if (n.nb.size >= 3) return 0;
        const [a, b] = [...n.nb].map((k) => g.get(k).p);
        return n.mid || !b || Math.abs(a.x - b.x) < 1e-6 || Math.abs(a.y - b.y) < 1e-6 ? 12 : 4;
      });
      const place = new Array(mine.length).fill(-1);
      const nodeOf = (end) => (end.at !== undefined ? end.at : place[end.j]);
      const ready = (wire) => nodeOf(wire.ends[0]) >= 0 && nodeOf(wire.ends[1]) >= 0;
      const shareEnd = (u, v) => u.ends.some((e) => v.ends.some((f) => e.key === f.key));
      const pathFor = (wire) => pathOf(nodeOf(wire.ends[0]), nodeOf(wire.ends[1]));
      // Cost of the wires whose ends are all placed: their length, then how
      // many pairs with no end in common share a point of the drawing.
      const cost = () => {
        let conflicts = 0, length = 0;
        const set = wires.filter(ready).map((wire) => ({ wire, path: pathFor(wire) }));
        for (let i = 0; i < set.length; i++) {
          const a = set[i];
          if (a.path.list.length < 2) { conflicts++; continue; }
          length += a.path.length;
          for (let j = 0; j < i; j++) {
            const b = set[j];
            if (!shareEnd(a.wire, b.wire) && a.path.list.some((k) => b.path.on[k])) conflicts++;
          }
        }
        for (const i of place) if (i >= 0) length += odd[i];
        return { conflicts, length };
      };
      const less = (a, b) => a.length < b.length - 1e-6 || (a.length < b.length + 1e-6 && a.conflicts < b.conflicts);
      if (mine.length) {
        if (spots.length < mine.length) return false;
        let best = null, bestPlace = null;
        if (Math.pow(spots.length, mine.length) <= 4000) {
          // Every arrangement, dropping a partial one as soon as it is no better.
          (function arrange(j) {
            if (j === mine.length) { const c = cost(); if (!best || less(c, best)) { best = c; bestPlace = place.slice(); } return; }
            for (const i of spots) {
              if (place.includes(i)) continue;
              place[j] = i;
              if (!best || less(cost(), best)) arrange(j + 1);
              place[j] = -1;
            }
          })(0);
        } else {
          // Too many to try them all: move one junction at a time while it helps.
          mine.forEach((c, j) => { place[j] = spots.filter((i) => !place.includes(i)).sort((a, b) => nodes[b].nb.size - nodes[a].nb.size)[0]; });
          best = cost();
          for (let round = 0, moved = true; moved && round < 6; round++) {
            moved = false;
            for (let j = 0; j < mine.length; j++) {
              const keep = place[j];
              let at = keep;
              for (const i of spots) {
                if (place.includes(i)) continue;
                place[j] = i;
                const c = cost();
                if (less(c, best)) { best = c; at = i; moved = true; }
              }
              place[j] = at;
            }
          }
          bestPlace = place.slice();
        }
        bestPlace.forEach((i, j) => { place[j] = i; termAt.set(mine[j].id + ':j', nodes[i].p); });
      }
      const total = cost();
      plan.conflicts += total.conflicts; plan.length += total.length;
      const drawn = wires.map((wire) => ({ wire, path: pathFor(wire) }));
      for (const a of drawn) {
        paths.set(a.wire.w.id, a.path.list.map((i) => nodes[i].p));
        // One point in common is only a shared end; two or more are a shared stretch.
        if (drawn.some((b) => b !== a && a.path.list.filter((i) => b.path.on[i]).length > (shareEnd(a.wire, b.wire) ? 1 : 0))) merged.add(a.wire.w.id);
      }
    }
    for (const c of juncs) {
      const p = termAt.get(c.id + ':j');
      lay.comps[c.id] = { x: r2(p.x), y: r2(p.y), r: 0, f: false };
    }
    for (const w of doc.wires) {
      const path = paths.get(w.id) || [];
      // Keep only the corners between the two ends, rounded as the parts are: a corner a
      // hair's breadth out of line with its terminal would be rejected and drawn another way.
      const corners = [];
      for (let i = 1; i < path.length - 1; i++) {
        const a = path[i - 1], b = path[i], c = path[i + 1];
        const straight = (Math.abs(a.x - b.x) < 1e-6 && Math.abs(b.x - c.x) < 1e-6) || (Math.abs(a.y - b.y) < 1e-6 && Math.abs(b.y - c.y) < 1e-6);
        if (!straight) corners.push([r2(b.x), r2(b.y)]);
      }
      // A straight wire that runs along another needs a saved point to keep its line.
      if (!corners.length && merged.has(w.id)) {
        const a = path[0], b = path[path.length - 1];
        corners.push([r2((a.x + b.x) / 2), r2((a.y + b.y) / 2)]);
      }
      lay.wires[w.id] = { pts: corners };
    }
    sp.plan = plan;
    if (columns) {
      for (const c of doc.components) {
        const pl = lay.comps[c.id];
        if (pl) lay.comps[c.id] = c.type === 'junction' ? { x: pl.y, y: pl.x, r: 0, f: false } : { x: pl.y, y: pl.x, r: normRot(3 - pl.r), f: !pl.f };
      }
      for (const w of doc.wires) lay.wires[w.id] = { pts: lay.wires[w.id].pts.map(([x, y]) => [y, x]) };
    }
    lay.ready = true;
    return true;
  }

  // Wires of the circuit diagram that are not drawn as laid out: saved bends
  // that the renderer rejected, and wires between two ends in line that it
  // could not draw straight. Either way it drew a way round.
  function strayWires(doc, routes = routeAll(doc, 'schematic')) {
    let n = 0;
    const lay = doc.layouts.schematic;
    for (const [id, route] of routes) {
      const saved = (lay.wires[id] && lay.wires[id].pts) || [];
      if (saved.length ? !route.pts.length : route.poly.length > 2 && (Math.abs(route.a.x - route.b.x) < 1e-6 || Math.abs(route.a.y - route.b.y) < 1e-6)) n++;
    }
    return n;
  }

  // Parallel branches can be stacked in any order, but the wires only follow
  // the drawing when that order matches how they are joined: a rail's
  // junctions, and wires joined straight onto a terminal, must meet the
  // branches in turn. Try orders, first by the plan (which wires get a run of
  // their own), then, in the circuit diagram, by the actual drawing.
  const isMeterLeaf = (p) => p.kind === 'leaf' && (p.c.type === 'voltmeter' || p.c.type === 'ohmmeter' || p.c.type === 'scope');
  // In the circuit diagram each loop's row can be shared between the sides of
  // its rectangle in many ways, and the drawing can be turned so that the
  // source stands on the left (columns). Every way is laid out and judged by
  // a quick estimate (all of them, whatever the time, so a second click
  // finds the same); the few best are then finished (branch orders) and
  // judged by the drawing itself. Besides defects and the wires' bends and
  // length, the judge prefers drawings wider than they are tall, as many
  // parts on the left side as on the right when both have some, something
  // opposite the source, a compact loop, and the source along the top.
  // A parallel group with plain rails: no part built into them, no coil.
  const isPlainGroup = (t) => t.kind === 'parallel' && !t.hubL && !t.hubR && !t.portL && !t.portR && !t.selL && !t.selR && !t.parts.some((p) => p.coil);
  // One that can be stretched across its loop (a ladder): at least two of its
  // lines are not meters connected across the rest.
  const isLadderGroup = (t) => isPlainGroup(t) && t.parts.filter((p) => !isMeterLeaf(p)).length >= 2;
  const rowOf = (loop) => (loop.tree.kind === 'series' && !loop.tree.tight ? loop.tree.parts : [loop.tree]);
  // Loops whose row can be shared between the sides. A ladder is stretched
  // across its loop instead (layoutLoops).
  function sharedLoops(sp) {
    const coil = (t) => (t.kind === 'leaf' ? !!t.coil : t.parts.some(coil));
    return sp.loops.filter((loop) => !loop.src.link && !coil(loop.tree) && !rowOf(loop).some(isLadderGroup));
  }
  // Lower is better: the drawing's shape (see layoutBestSeriesParallel).
  function shapeCost(doc, view, sp, shared) {
    const b = viewBounds(doc, view), ratio = (b.x2 - b.x) / Math.max(1, b.y2 - b.y);
    let a = 600 * Math.max(0, 1 - ratio) + 200 * Math.max(0, ratio - 2.4) + (sp.turned ? 50 : 0);
    for (const loop of shared) {
      if (!loop.stats) continue;
      const [nL, nM, nR] = loop.stats.counts;
      // Balance only matters between two sides that both hold parts.
      a += (nL && nR ? 150 * Math.abs(nL - nR) : 0) + (nM === 0 && nL + nR > 0 ? 250 : 0) + 0.5 * (loop.stats.W + loop.stats.H);
    }
    return a;
  }
  // Every way of sharing each loop's row, with the drawing turned or not:
  // calls `judge(turned)` after laying each out.
  function eachArrangement(doc, view, sp, shared, turnings, judge) {
    for (const turned of turnings) {
      sp.turned = turned;
      for (const loop of shared) { const n = rowOf(loop).length; loop.split = n >= 3 ? [1, n - 1] : [0, n]; }
      for (const loop of shared.length ? shared : [null]) {
        // Each loop in turn, the others as chosen so far.
        const n = loop ? rowOf(loop).length : 0;
        let best = null, bestSplit = loop && loop.split;
        // Something always faces the source across the loop.
        for (let i = 0; i <= n; i++) for (let j = loop ? i + 1 : 0; j <= n; j++) {
          if (loop) loop.split = [i, j];
          for (const l of shared) delete l.stats;
          if (!layoutSeriesParallel(doc, view, sp)) continue;
          const r = judge(turned);
          if (r && (!best || r.bad < best.bad || (r.bad === best.bad && r.score < best.score - 0.5))) { best = r; bestSplit = loop && loop.split; }
        }
        if (loop) loop.split = bestSplit;
      }
    }
  }
  function layoutBestSeriesParallel(doc, view, sp, deadline = Date.now() + 1200) {
    sp.turned = false;
    for (const loop of sp.loops) delete loop.split;
    if (view !== 'schematic') return alignBench(doc, deadline) || arrangeSeriesParallel(doc, view, sp, deadline);
    const lay = doc.layouts[view];
    const snapshot = () => JSON.stringify({ comps: lay.comps, wires: lay.wires });
    const shared = sharedLoops(sp);
    const aesthetic = () => shapeCost(doc, view, sp, shared);
    const better = (a, b) => !b || a.bad < b.bad || (a.bad === b.bad && a.score < b.score - 0.5);
    const configs = new Map();
    const note = (turned, r) => {
      const splits = shared.map((l) => l.split.slice()), key = turned + ':' + JSON.stringify(splits);
      if (!configs.has(key) || better(r, configs.get(key).r)) configs.set(key, { turned, splits, r });
    };
    // A ladder keeps its lines across the page (layoutLoops), so a circuit
    // with one is not turned.
    eachArrangement(doc, view, sp, shared, sp.columns || shared.length < sp.loops.length ? [false] : [false, true], (turned) => {
      const rep = {}, cost = tidyCost(doc, view, null, null, rep);
      const r = { bad: rep.overlaps + rep.crossings + rep.overParts + sp.plan.conflicts, score: cost + aesthetic() };
      note(turned, r);
      return r;
    });
    let pick = null;
    const ranked = [...configs.values()].sort((a, b) => a.r.bad - b.r.bad || a.r.score - b.r.score).slice(0, 3);
    // Each finished in full, whatever the time, so a second click finds the same.
    for (const c of ranked) {
      sp.turned = c.turned;
      shared.forEach((l, k) => { l.split = c.splits[k]; });
      if (!arrangeSeriesParallel(doc, view, sp, Math.max(deadline, Date.now() + 400))) continue;
      const routes = routeAll(doc, 'schematic', true), q = schematicQuality(doc, routes);
      const r = { bad: q.defects + strayWires(doc, routes), score: q.score + aesthetic(), json: snapshot(), turned: c.turned, splits: c.splits };
      if (better(r, pick)) pick = r;
    }
    sp.turned = false;
    if (!pick) return false;
    sp.choice = { turned: pick.turned, flipX: false, flipY: false, splits: pick.splits, rows: shared.map((l) => rowOf(l).length) };
    const kept = JSON.parse(pick.json);
    lay.comps = kept.comps; lay.wires = kept.wires; lay.ready = true;
    return true;
  }

  // How the circuit diagram shares each loop's row between the sides, and
  // whether its source stands on the left: read from the diagram when it is
  // drawn as textbook loops (each part down the side next to the source's
  // first terminal, along the side facing the source, or up the other
  // side) neatly, otherwise the arrangement Tidy
  // would give it. Null if neither.
  function diagramChoice(doc) {
    const lay = doc.layouts.schematic;
    if (!lay || doc.components.some((c) => !lay.comps[c.id])) return null;
    const sp = seriesParallel(doc, 'schematic');
    if (!sp) return null;
    // Only a neat diagram counts as drawn: one Tidy would leave as it is, or
    // nearly (a lead or two the wrong way, a stepped wire).
    const drawn = isReadableSchematic(doc, schematicQuality(doc), true) && readArrangement(doc, sp, sharedLoops(sp));
    if (drawn) return drawn;
    const copy = Object.assign({}, doc, { layouts: Object.assign({}, doc.layouts, { schematic: JSON.parse(JSON.stringify(lay)) }) });
    const spC = seriesParallel(copy, 'schematic');
    if (!spC || !layoutBestSeriesParallel(copy, 'schematic', spC, Date.now() + 800)) return null;
    return spC.choice || null;
  }
  function readArrangement(doc, sp, shared) {
    if (!shared.length) return null;
    const T = (c, t) => termWorld(doc, 'schematic', { c: c.id, t });
    const leaves = (t, out = []) => { if (t.kind === 'leaf') out.push(t); else t.parts.forEach((p) => leaves(p, out)); return out; };
    let turned = null, flipX = null, flipY = null;
    const splits = [];
    for (const loop of shared) {
      const a = T(loop.src.c, loop.src.from), b = T(loop.src.c, loop.src.to);
      const vertical = Math.abs(b.y - a.y) > Math.abs(b.x - a.x);
      // Along the source from its first terminal (u), and into the loop (v).
      const d = unit(b.x - a.x, b.y - a.y), items = rowOf(loop);
      const pts = items.flatMap((it) => leaves(it).flatMap((l) => [T(l.c, l.from), T(l.c, l.to)]));
      const cx = pts.reduce((t, p) => t + p.x, 0) / pts.length, cy = pts.reduce((t, p) => t + p.y, 0) / pts.length;
      const n = (cx - a.x) * -d.y + (cy - a.y) * d.x >= 0 ? { x: -d.y, y: d.x } : { x: d.y, y: -d.x };
      // Tidy draws the source along the top with its first terminal on the
      // left (or, turned, down the left with it at the top). A diagram the
      // other way round is that drawing flipped across or up and down.
      const fx = vertical ? n.x < 0 : d.x < 0, fy = vertical ? d.y < 0 : n.y < 0;
      if ((turned !== null && turned !== vertical) || (flipX !== null && (flipX !== fx || flipY !== fy))) return null;
      turned = vertical; flipX = fx; flipY = fy;
      const F = (p) => ({ u: (p.x - a.x) * d.x + (p.y - a.y) * d.y, v: (p.x - a.x) * n.x + (p.y - a.y) * n.y });
      const us = pts.map((p) => F(p).u), mid = (Math.min(...us) + Math.max(...us)) / 2;
      // A part's side is the way its leads run: across the page (the side
      // facing the source) or up it (a side), meters aside.
      const sides = items.map((it) => {
        let spine = leaves(it).filter((l) => !isMeterLeaf(l));
        if (!spine.length) spine = leaves(it);
        let du = 0, dv = 0, cu = 0;
        for (const l of spine) {
          const p = F(T(l.c, l.from)), q = F(T(l.c, l.to));
          du += Math.abs(q.u - p.u); dv += Math.abs(q.v - p.v); cu += (p.u + q.u) / 2;
        }
        return dv > du ? (cu / spine.length < mid ? 0 : 2) : 1;
      });
      if (sides.some((k, i) => i && k < sides[i - 1]) || !sides.includes(1)) return null;
      const i = sides.filter((k) => k === 0).length;
      splits.push([i, i + sides.filter((k) => k === 1).length]);
    }
    return { turned, flipX, flipY, splits, rows: shared.map((l) => rowOf(l).length) };
  }

  // On the bench, Tidy follows the circuit diagram's arrangement: the same
  // parts on the same sides, the source on the same side. Bench meters and
  // supply boxes never turn, so where a part cannot stand where it does in
  // the diagram, the nearest arrangement that draws cleanly is used. False
  // if none does (the usual bench layout is drawn instead).
  function alignBench(doc, deadline) {
    const target = diagramChoice(doc);
    if (!target) return false;
    const view = 'realistic';
    const sp = seriesParallel(doc, view, true);
    if (!sp) return false;
    const shared = sharedLoops(sp);
    if (!shared.length || shared.length !== target.rows.length || shared.some((l, k) => rowOf(l).length !== target.rows[k])) return false;
    const canTurn = !sp.columns && shared.length === sp.loops.length;
    const want = { turned: canTurn && target.turned, splits: target.splits };
    const away = (turned) => (turned !== want.turned ? 4 : 0) + shared.reduce((n, l, k) => n + Math.abs(l.split[0] - want.splits[k][0]) + Math.abs(l.split[1] - want.splits[k][1]), 0);
    const untidy = () => { const rep = {}; const cost = tidyCost(doc, view, null, null, rep); return { bad: rep.overlaps + rep.crossings - rep.sameNet + rep.overParts, cost }; };
    let best = null;
    eachArrangement(doc, view, sp, shared, canTurn ? [false, true] : [false], (turned) => {
      const { bad, cost } = untidy();
      const r = { bad, score: 1000 * away(turned) + cost + shapeCost(doc, view, sp, shared) };
      if (!bad && (!best || r.score < best.score - 0.5)) best = Object.assign({}, r, { turned, splits: shared.map((l) => l.split.slice()) });
      return r;
    });
    sp.turned = false;
    if (!best) return false;
    const lay = doc.layouts[view], saved = JSON.stringify({ comps: lay.comps, wires: lay.wires });
    sp.turned = best.turned;
    shared.forEach((l, k) => { l.split = best.splits[k]; });
    let ok = arrangeSeriesParallel(doc, view, sp, Math.max(deadline, Date.now() + 400));
    // Flipped as the diagram is: across always, but up and down only if no
    // part would stand on its head (a bench meter or supply). If the bench
    // could not be turned as the diagram is, across and up-and-down trade places.
    const swap = best.turned !== target.turned;
    const flipX = swap ? target.flipY : target.flipX;
    const flipY = (swap ? target.flipX : target.flipY) && !doc.components.some((c) => keepsUpright(doc, view, c.id));
    if (ok && (flipX || flipY)) {
      for (const pl of Object.values(lay.comps)) {
        if (flipX) Object.assign(pl, mirror(pl), { x: -pl.x });
        if (flipY) Object.assign(pl, { y: -pl.y, r: normRot(2 - (pl.r || 0)), f: !pl.f });
      }
      for (const w of Object.values(lay.wires)) w.pts = (w.pts || []).map(([x, y]) => [flipX ? -x : x, flipY ? -y : y]);
    }
    ok = ok && untidy().bad === 0;
    sp.turned = false;
    if (!ok) { const k = JSON.parse(saved); lay.comps = k.comps; lay.wires = k.wires; }
    return ok;
  }

  function arrangeSeriesParallel(doc, view, sp, deadline) {
    if (!layoutSeriesParallel(doc, view, sp)) return false;
    const lay = doc.layouts[view];
    const groups = [];
    const walk = (t) => { if (t.kind === 'leaf') return; if (t.kind === 'parallel') groups.push(t); t.parts.forEach(walk); };
    for (const loop of sp.loops) walk(loop.tree);
    if (!groups.length) return true;
    // Meters below the other branches read best, all else being equal.
    const meterPenalty = () => groups.reduce((n, g) => n + g.parts.reduce((m, p, i) => m + (isMeterLeaf(p) ? g.parts.slice(i + 1).filter((q) => !isMeterLeaf(q)).length : 0), 0), 0);
    const sig = (t) => t.kind === 'leaf' ? t.c.id : t.kind + '(' + t.parts.map(sig).join(',') + ')';
    const permutations = (list) => list.length <= 1 ? [list] : list.flatMap((x, i) => permutations(list.filter((_, k) => k !== i)).map((rest) => [x].concat(rest)));
    // The order in which the wires on each rail reach the branches, walking
    // from where the rail is fed: each branch then joins next to its neighbor.
    const wiresAt = new Map();
    for (const w of doc.wires) for (const [p, q] of [[w.a, w.b], [w.b, w.a]]) {
      const k = p.c + ':' + p.t;
      if (!wiresAt.has(k)) wiresAt.set(k, []);
      wiresAt.get(k).push(q.c + ':' + q.t);
    }
    const leafKeys = (t, out = []) => { if (t.kind === 'leaf') out.push(t.c.id + ':' + t.from, t.c.id + ':' + t.to); else t.parts.forEach((p) => leafKeys(p, out)); return out; };
    const isJunctionKey = (k) => { const c = circuit.getComp(doc, k.split(':')[0]); return !!c && c.type === 'junction'; };
    function wiringOrders(g) {
      const out = [];
      const owner = new Map();
      g.parts.forEach((p, i) => { for (const k of leafKeys(p)) owner.set(k, i); });
      const nets = new Set();
      for (const k of owner.keys()) nets.add(sp.netOf.get(k));
      for (const nt of nets) {
        const inNet = [...wiresAt.keys()].filter((k) => sp.netOf.get(k) === nt);
        const feeds = inNet.filter((k) => !owner.has(k) && !isJunctionKey(k));
        const branchesHere = new Set(inNet.filter((k) => owner.has(k)).map((k) => owner.get(k)));
        if (!feeds.length || branchesHere.size < 2) continue;
        const order = [], seen = new Set();
        const visit = (k) => {
          if (seen.has(k)) return;
          seen.add(k);
          if (owner.has(k) && !order.includes(owner.get(k))) order.push(owner.get(k));
          for (const n of wiresAt.get(k) || []) if (sp.netOf.get(n) === nt) visit(n);
        };
        feeds.forEach(visit);
        g.parts.forEach((_, i) => { if (!order.includes(i)) order.push(i); });
        out.push(order.map((i) => g.parts[i]));
      }
      return out;
    }
    const snapshot = () => JSON.stringify({ comps: lay.comps, wires: lay.wires });
    // Tries the orders of each group in turn, keeping an order only if `judge`
    // (after a layout that worked) says it is better. Returns the best judged.
    const search = (judge, better, best) => {
      let bestLay = snapshot();
      for (let pass = 0; pass < 2 && best.bad; pass++) {
        for (const g of groups) {
          const keep = g.parts.slice(), seen = new Set();
          const orders = wiringOrders(g).concat(g.parts.length <= 4 ? permutations(keep) : [keep, keep.slice().reverse()].concat(keep.map((_, i) => keep.slice(i).concat(keep.slice(0, i)))));
          let bestOrder = keep;
          const wasOrdered = g.ordered;
          g.ordered = true;
          for (const order of orders) {
            if (Date.now() > deadline || !best.bad) break;
            g.parts = order.slice();
            if (!layoutSeriesParallel(doc, view, sp)) continue;
            // Meters are re-sorted below their branch, so orders can repeat.
            const key = g.parts.map(sig).join('|');
            if (seen.has(key)) continue;
            seen.add(key);
            const q = judge();
            if (better(q, best)) { best = q; bestOrder = g.parts.slice(); bestLay = snapshot(); }
          }
          g.parts = bestOrder;
          if (bestOrder === keep) g.ordered = wasOrdered;
        }
      }
      const kept = JSON.parse(bestLay);
      lay.comps = kept.comps; lay.wires = kept.wires; lay.ready = true;
      return best;
    };
    // By the plan: wires with no run of their own, then meters out of place.
    const planned = () => ({ bad: sp.plan.conflicts, score: 1000 * meterPenalty() + sp.plan.length / 100 });
    const fewer = (a, b) => a.bad < b.bad || (a.bad === b.bad && a.score < b.score - 0.5);
    search(planned, fewer, planned());
    if (view !== 'schematic') return true;
    // By the drawing: defects, and wires the renderer had to draw off the plan.
    const drawn = () => {
      const routes = routeAll(doc, 'schematic', true), q = schematicQuality(doc, routes);
      return { bad: q.defects + strayWires(doc, routes), score: q.score + 300 * meterPenalty() };
    };
    search(drawn, fewer, drawn());
    return true;
  }

  // ---------- Logic layout ----------
  // A circuit of logic parts is drawn as a logic diagram: inputs in a column
  // on the left, each gate one column right of the last part feeding it
  // (gates that feed each other, as in a latch, share a column), outputs in a
  // column on the right. Two-terminal parts on the way from an output (an
  // indicator LED and its resistor, say) follow in columns of their own, and
  // a supply rail stands beside what it is wired to. Within a column parts
  // keep the order of what they connect to, each as nearly level with it as
  // spacing allows, so wires run straight or with one step. Returns false for
  // any other circuit.
  const LOGIC_SIZES = { schematic: { col: 160, gap: 30, rail: 40 }, realistic: { col: 200, gap: 30, rail: 60 } };
  function layoutLogic(doc, view) {
    const lay = doc.layouts[view];
    const cfg = LOGIC_SIZES[view] || LOGIC_SIZES.schematic;
    const parts = doc.components.filter((c) => c.type !== 'junction');
    const isGate = (c) => c.type.startsWith('gate_');
    const isRail = (c) => c.type === 'rail_0v' || c.type === 'rail_5v';
    const isLogic = (c) => isGate(c) || isRail(c) || c.type === 'logic_in' || c.type === 'logic_out';
    if (!parts.some(isGate) || !parts.every((c) => lay.comps[c.id])) return false;
    // Terminals joined by wires. (Supply rails of one kind are one electrical
    // net wherever they stand; here each rail belongs with what it is wired to.)
    const netOf = new Map();
    for (const w of doc.wires) {
      const a = w.a.c + ':' + w.a.t, b = w.b.c + ':' + w.b.t;
      const na = netOf.get(a), nb = netOf.get(b);
      if (na === undefined && nb === undefined) { netOf.set(a, a); netOf.set(b, a); }
      else if (na === undefined) netOf.set(a, nb);
      else if (nb === undefined) netOf.set(b, na);
      else if (na !== nb) for (const [k, v] of netOf) if (v === nb) netOf.set(k, na);
    }
    // Which terminal of each part sends the signal on. For a gate or an
    // input it is fixed. Any other part must have two terminals: the signal
    // goes in at the end wired (through such parts) to an output, and a rail
    // reached that way is where it ends. Any other rail is a source, 5 V
    // rails first, so a pull-up's switch leads on to its 0 V rail.
    const outOf = new Map(), driven = new Set();
    const drive = (c, t) => { outOf.set(c.id, t); const nt = netOf.get(c.id + ':' + t); if (nt !== undefined) driven.add(nt); };
    for (const c of parts) if (isGate(c) || c.type === 'logic_in') drive(c, 'q');
    const others = parts.filter((c) => !isLogic(c));
    if (others.some((c) => SOURCE_TYPES.includes(c.type) || Object.keys(terminalsLocal(view, c)).length !== 2)) return false;
    const spread = () => {
      for (let again = true; again;) {
        again = false;
        for (const c of others) {
          if (outOf.has(c.id)) continue;
          const [t1, t2] = Object.keys(terminalsLocal(view, c));
          const into = [t1, t2].find((t) => driven.has(netOf.get(c.id + ':' + t)));
          if (into) { drive(c, into === t1 ? t2 : t1); again = true; }
        }
      }
    };
    spread();
    for (const type of ['rail_5v', 'rail_0v']) {
      for (const c of parts) if (c.type === type && !driven.has(netOf.get(c.id + ':t'))) drive(c, 't');
      spread();
    }
    if (others.some((c) => !outOf.has(c.id))) return false;
    const isOutput = (c, t) => outOf.get(c.id) === t;
    // Each part as it will stand: upright, except that a two-terminal part
    // is turned to take the signal in on the left. A rail is wired from a
    // little above or below, the way its terminal points.
    const turn = new Map(), terms = new Map();
    for (const c of parts) {
      const local = terminalsLocal(view, c);
      let best = null;
      for (const r of isLogic(c) || keepsUpright(doc, view, c.id) ? [0] : [0, 2]) for (const f of isLogic(c) ? [false] : [false, true]) {
        const pl = { x: 0, y: 0, r, f }, at = {};
        for (const t of Object.keys(local)) at[t] = [xform(pl, local[t][0], local[t][1]).x, xform(pl, local[t][0], local[t][1]).y + (isRail(c) ? xdir(pl, local[t][2], local[t][3]).y * cfg.rail : 0)];
        const [i, o] = [Object.keys(local).find((t) => t !== outOf.get(c.id)), outOf.get(c.id)];
        if (!isLogic(c) && (at[o][0] - at[i][0] < 1 || Math.abs(at[o][1] - at[i][1]) > 0.5)) continue;
        if (!best) best = { r, f, at };
      }
      if (!best) return false;
      turn.set(c.id, best); terms.set(c.id, best.at);
    }
    const drivers = new Map();
    for (const c of parts) for (const t of Object.keys(terms.get(c.id))) {
      const nt = netOf.get(c.id + ':' + t);
      if (!isOutput(c, t) || nt === undefined) continue;
      if (!drivers.has(nt)) drivers.set(nt, []);
      drivers.get(nt).push({ c, t });
    }
    // feeds: what drives each part; loads: what each part drives.
    const feeds = new Map(parts.map((c) => [c.id, []])), loads = new Map(parts.map((c) => [c.id, []]));
    for (const c of parts) for (const t of Object.keys(terms.get(c.id))) {
      if (isOutput(c, t)) continue;
      for (const d of drivers.get(netOf.get(c.id + ':' + t)) || []) {
        if (d.c === c) continue;
        feeds.get(c.id).push({ c: d.c, out: d.t, t });
        loads.get(d.c.id).push({ c, out: d.t, t });
      }
    }
    // Parts that feed each other (through any number of gates) form a group.
    const index = new Map(), low = new Map(), stack = [], groups = [];
    let counter = 0;
    const visit = (c) => {
      index.set(c.id, counter); low.set(c.id, counter); counter++;
      stack.push(c);
      for (const l of loads.get(c.id)) {
        if (!index.has(l.c.id)) { visit(l.c); low.set(c.id, Math.min(low.get(c.id), low.get(l.c.id))); }
        else if (stack.includes(l.c)) low.set(c.id, Math.min(low.get(c.id), index.get(l.c.id)));
      }
      if (low.get(c.id) !== index.get(c.id)) return;
      const group = [];
      for (let x = null; x !== c;) { x = stack.pop(); group.push(x); }
      groups.push(group);
    };
    for (const c of parts) if (!index.has(c.id)) visit(c);
    // Groups come out last-fed first; number the columns from the inputs.
    const column = new Map();
    for (const group of groups.reverse()) {
      let k = group.some(isGate) ? 1 : 0;
      for (const c of group) for (const f of feeds.get(c.id)) if (!group.includes(f.c)) k = Math.max(k, column.get(f.c.id) + 1);
      for (const c of group) column.set(c.id, k);
    }
    const last = Math.max(...parts.filter(isGate).map((c) => column.get(c.id))) + 1;
    for (const c of parts) {
      if (c.type === 'logic_out') column.set(c.id, last);
      // A supply rail stands just before what it feeds.
      if (isRail(c) && loads.get(c.id).length) column.set(c.id, Math.max(0, Math.min(...loads.get(c.id).map((l) => column.get(l.c.id))) - 1));
    }
    const cols = [];
    for (const c of parts) (cols[column.get(c.id)] = cols[column.get(c.id)] || []).push(c);
    // Least distance between the origins of two parts, one above the other.
    const reach = new Map(parts.map((c) => {
      const [, by, , bh] = localBounds(view, c);
      return [c.id, turn.get(c.id).r === 2 ? { up: by + bh, down: -by } : { up: -by, down: by + bh }];
    }));
    const apart = (above, under) => reach.get(above.id).down + cfg.gap + reach.get(under.id).up;
    const y = new Map();
    for (const col of cols) {
      if (!col) continue;
      col.sort((p, q) => lay.comps[p.id].y - lay.comps[q.id].y || lay.comps[p.id].x - lay.comps[q.id].x);
      let at = 0;
      col.forEach((c, i) => { if (i) at += apart(col[i - 1], c); y.set(c.id, at); });
      col.forEach((c) => y.set(c.id, y.get(c.id) - at / 2));
    }
    // Level each part with what it connects to, a column at a time, forward
    // from the inputs and then back, keeping parts in a column apart.
    const level = (col, links, sign) => {
      if (!col) return;
      const want = new Map();
      for (const c of col) {
        // sign +1: l.c drives c. sign −1: c drives l.c. Gates in one column
        // that feed each other count too: it puts each inside the other's
        // spare input, so the wires between them need not go round.
        const ys = links.get(c.id).map((l) => (sign > 0 ? y.get(l.c.id) + terms.get(l.c.id)[l.out][1] - terms.get(c.id)[l.t][1] : y.get(l.c.id) + terms.get(l.c.id)[l.t][1] - terms.get(c.id)[l.out][1]));
        want.set(c.id, ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : y.get(c.id));
      }
      const before = col.slice();
      col.sort((p, q) => want.get(p.id) - want.get(q.id) || before.indexOf(p) - before.indexOf(q));
      let shift = 0;
      col.forEach((c, i) => {
        const least = i ? y.get(col[i - 1].id) + apart(col[i - 1], c) : -Infinity;
        y.set(c.id, Math.max(want.get(c.id), least));
        shift += y.get(c.id) - want.get(c.id);
      });
      col.forEach((c) => y.set(c.id, y.get(c.id) - shift / col.length));
    };
    for (let pass = 0; pass < 4; pass++) {
      for (let k = 1; k < cols.length; k++) level(cols[k], feeds, 1);
      for (let k = cols.length - 2; k >= 0; k--) level(cols[k], loads, -1);
    }
    // Measured from the topmost part, so the same drawing comes out wherever it started.
    const top = Math.min(...parts.map((c) => y.get(c.id)));
    for (const c of parts) lay.comps[c.id] = { x: column.get(c.id) * cfg.col, y: snap(y.get(c.id) - top), r: turn.get(c.id).r, f: turn.get(c.id).f };
    // A junction goes on the wire leaving the output it is joined to.
    const used = new Map();
    for (const c of doc.components) {
      if (c.type !== 'junction' || !lay.comps[c.id]) continue;
      const nt = netOf.get(c.id + ':j'), d = (drivers.get(nt) || [])[0];
      if (!d) continue;
      const T = termWorld(doc, view, { c: d.c.id, t: d.t });
      const n = used.get(nt) || 0;
      used.set(nt, n + 1);
      lay.comps[c.id] = { x: snap(T.x + 30 + 20 * n), y: T.y, r: 0, f: false };
    }
    for (const w of doc.wires) lay.wires[w.id] = { pts: [] };
    lay.ready = true;
    return true;
  }

  // Spread the parts along each straight run evenly: equal gaps between
  // neighbors and to the corner at each end, so a lone part sits in the middle
  // of its side. A run is a chain of two-terminal parts joined end to end, each
  // with both terminals on one line; its ends are the terminals it connects to.
  function distributeRuns(doc, view) {
    const lay = doc.layouts[view];
    const key = (e) => e.c + ':' + e.t;
    const links = new Map();
    for (const w of doc.wires) {
      for (const [p, q] of [[w.a, w.b], [w.b, w.a]]) {
        if (!links.has(key(p))) links.set(key(p), []);
        links.get(key(p)).push(q);
      }
    }
    const only = (end) => { const l = links.get(key(end)) || []; return l.length === 1 ? l[0] : null; };
    for (const axis of ['x', 'y']) {
      const cross = axis === 'x' ? 'y' : 'x';
      const info = new Map();
      for (const c of doc.components) {
        if (c.type === 'junction' || !lay.comps[c.id]) continue;
        const ids = Object.keys(terminalsLocal(view, c));
        if (ids.length !== 2) continue;
        const A = termWorld(doc, view, { c: c.id, t: ids[0] }), B = termWorld(doc, view, { c: c.id, t: ids[1] });
        if (!A || !B || Math.abs(A[cross] - B[cross]) > 0.5 || Math.abs(A[axis] - B[axis]) < 1) continue;
        info.set(c.id, A[axis] < B[axis] ? { lo: ids[0], hi: ids[1], line: A[cross] } : { lo: ids[1], hi: ids[0], line: A[cross] });
      }
      // The next part along the run from one end of a part, if any.
      const next = (id, end) => {
        const me = info.get(id);
        const nb = only({ c: id, t: me[end] });
        const ni = nb && info.get(nb.c);
        if (!ni || nb.t !== ni[end === 'lo' ? 'hi' : 'lo'] || Math.abs(ni.line - me.line) > 0.5) return null;
        return nb.c;
      };
      const done = new Set();
      for (const id of info.keys()) {
        if (done.has(id)) continue;
        let start = id;
        const seen = new Set([id]);
        for (let p = next(start, 'lo'); p && !seen.has(p); p = next(start, 'lo')) { seen.add(p); start = p; }
        const chain = [start];
        done.add(start);
        for (let p = next(start, 'hi'); p && !done.has(p); p = next(chain[chain.length - 1], 'hi')) { chain.push(p); done.add(p); }
        const last = chain[chain.length - 1];
        const loEnd = only({ c: chain[0], t: info.get(chain[0]).lo }), hiEnd = only({ c: last, t: info.get(last).hi });
        if (!loEnd || !hiEnd || chain.includes(loEnd.c) || chain.includes(hiEnd.c)) continue;
        const P = termWorld(doc, view, loEnd), Q = termWorld(doc, view, hiEnd);
        if (!P || !Q) continue;
        const spans = chain.map((cid) => {
          const lo = termWorld(doc, view, { c: cid, t: info.get(cid).lo }), hi = termWorld(doc, view, { c: cid, t: info.get(cid).hi });
          return { cid, len: hi[axis] - lo[axis], off: lo[axis] - lay.comps[cid][axis], lo: lo[axis], hi: hi[axis] };
        });
        if (!(P[axis] < spans[0].lo && Q[axis] > spans[spans.length - 1].hi)) continue;
        const gap = (Q[axis] - P[axis] - spans.reduce((t, sp) => t + sp.len, 0)) / (chain.length + 1);
        if (gap < 20) continue;
        let pos = P[axis] + gap;
        for (const sp of spans) {
          lay.comps[sp.cid][axis] = snap(pos - sp.off);
          pos += sp.len + gap;
        }
      }
    }
  }

  // The search favors short wires, which can squeeze a small circuit into a
  // tiny knot. Spread it evenly about its center until it is at least the size
  // of a hand-drawn example; spreading keeps its shape, so nothing new crosses.
  const MIN_SIZE = { schematic: [280, 200], realistic: [360, 240] };
  function ensureMinimumSize(doc, view) {
    const lay = doc.layouts[view];
    const ids = doc.components.filter((c) => lay.comps[c.id]).map((c) => c.id);
    if (ids.length < 2) return;
    const b = viewBounds(doc, view);
    if (!b) return;
    const [minW, minH] = MIN_SIZE[view] || MIN_SIZE.schematic;
    const cx = (b.x + b.x2) / 2, cy = (b.y + b.y2) / 2;
    // Scale the spread of the parts' centers, not their sizes.
    const xs = ids.map((id) => lay.comps[id].x), ys = ids.map((id) => lay.comps[id].y);
    const spreadX = Math.max(...xs) - Math.min(...xs), spreadY = Math.max(...ys) - Math.min(...ys);
    const w = b.x2 - b.x, h = b.y2 - b.y;
    const sx = w < minW && spreadX > 1 ? (spreadX + (minW - w)) / spreadX : 1;
    const sy = h < minH && spreadY > 1 ? (spreadY + (minH - h)) / spreadY : 1;
    if (sx === 1 && sy === 1) return;
    for (const id of ids) {
      const pl = lay.comps[id];
      pl.x = snap(cx + (pl.x - cx) * sx);
      pl.y = snap(cy + (pl.y - cy) * sy);
    }
  }

  function alignParts(doc, view, tol) {
    const lay = doc.layouts[view];
    const isJunction = (id) => { const c = circuit.getComp(doc, id); return !!c && c.type === 'junction'; };
    const degree = new Map();
    for (const w of doc.wires) for (const e of [w.a, w.b]) degree.set(e.c, (degree.get(e.c) || 0) + 1);
    const solid = doc.components.filter((c) => c.type !== 'junction' && lay.comps[c.id]).map((c) => c.id);
    const clashes = (id) => {
      if (isJunction(id)) return false;
      const a = compBounds(doc, view, id);
      return solid.some((o) => o !== id && overlaps(a, compBounds(doc, view, o), 4));
    };
    const ends = (w) => {
      const A = termWorld(doc, view, w.a), B = termWorld(doc, view, w.b);
      return A && B ? { A, B } : null;
    };
    // Lining up two ends helps when their leads face each other along the run
    // (a straight wire), or point the same way across it (a neat U-shaped link).
    const faces = (T, U, axis) => {
      const d = { x: T.dx, y: T.dy };
      if (isZero(d)) return true;
      if (axis === 'y' ? !isH(d) : isH(d)) return false;
      return d.x * (U.x - T.x) + d.y * (U.y - T.y) >= 0;
    };
    const suits = (A, B, axis) => {
      if (faces(A, B, axis) && faces(B, A, axis)) return true;
      const across = (T) => !isZero({ x: T.dx, y: T.dy }) && (axis === 'y' ? !isH({ x: T.dx, y: T.dy }) : isH({ x: T.dx, y: T.dy }));
      return across(A) && across(B) && A.dx * B.dx + A.dy * B.dy > 0.5;
    };
    for (const axis of ['y', 'x']) {
      const along = axis === 'y' ? 'x' : 'y';
      const items = [];
      // Wires that are already straight keep their parts in place.
      const locked = new Set();
      for (const w of doc.wires) {
        if (w.a.c === w.b.c) continue;
        const e = ends(w);
        if (!e) continue;
        const off = Math.abs(e.B[axis] - e.A[axis]);
        if (off > tol || Math.abs(e.B[along] - e.A[along]) < 1e-6) continue;
        if (off < 1e-6) { locked.add(w.a.c); locked.add(w.b.c); continue; }
        if (!suits(e.A, e.B, axis)) continue;
        items.push({ w, off });
      }
      items.sort((p, q) => p.off - q.off);
      for (const { w } of items) {
        const e = ends(w);
        const off = e.B[axis] - e.A[axis];
        if (Math.abs(off) < 1e-6) { locked.add(w.a.c); locked.add(w.b.c); continue; }
        if (Math.abs(off) > tol) continue;
        // Move a junction before a part, and a part with fewer connections first.
        const movable = [w.b.c, w.a.c].filter((id) => !locked.has(id) && lay.comps[id])
          .sort((p, q) => (isJunction(q) - isJunction(p)) || ((degree.get(p) || 0) - (degree.get(q) || 0)));
        for (const id of movable) {
          const pl = lay.comps[id];
          const shift = id === w.b.c ? -off : off;
          pl[axis] += shift;
          if (!clashes(id)) { locked.add(w.a.c); locked.add(w.b.c); break; }
          pl[axis] -= shift;
        }
      }
    }
  }

  function mean(list) {
    const m = { x: 0, y: 0 };
    for (const p of list) { m.x += p.x; m.y += p.y; }
    m.x /= list.length; m.y /= list.length;
    return m;
  }

  // Bounding box of everything in a view.
  function viewBounds(doc, view) {
    let b = null;
    const grow = (x, y) => {
      if (!b) b = { x, y, x2: x, y2: y };
      else { b.x = Math.min(b.x, x); b.y = Math.min(b.y, y); b.x2 = Math.max(b.x2, x); b.y2 = Math.max(b.y2, y); }
    };
    for (const c of doc.components) {
      const cb = compBounds(doc, view, c.id);
      if (cb) { grow(cb.x, cb.y); grow(cb.x2, cb.y2); }
    }
    for (const w of doc.wires) for (const [x, y] of wirePoints(doc, view, w)) grow(x, y);
    return b;
  }

  const api = {
    GRID, VIEWS, artFor, snap, xform, toLocal, mirror, terminalSwap, placementForSwap, sliderFraction, clearSpot, normRot, quarterTurn, termWorld, compBounds, svgTransform,
    wireRoute, routeAll, branchPoints, canMove, wirePoints, orthoRoute, nearestOnPoly, pointAtFraction, splitWire, generateLayout, placeInOtherViews,
    viewBounds, overlaps, tidy, tidyCost, schematicQuality, strayWires, flowPieces, seriesParallel, layoutSeriesParallel, layoutLogic
  };
  PPC.layout = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis === 'object' ? globalThis : this);
