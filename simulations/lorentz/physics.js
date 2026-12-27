// Lorentz Transform: the special relativity behind the diagram, in units with c = 1.
// Positions x are in light-seconds and times t in seconds. Frame S′ moves at v along +x
// relative to S, and every velocity is a fraction of c. Events are stored in S.
(function (root) {
  const SPEED_LIMIT = 0.95;

  function gammaOf(w) {
    return 1 / Math.sqrt(1 - w * w);
  }

  // Coordinates of an event in a frame moving at w relative to the frame of pt
  function boost(pt, w) {
    const gamma = gammaOf(w);
    return {
      x: gamma * (pt.x - w * pt.t),
      t: gamma * (pt.t - w * pt.x)
    };
  }

  // Velocity u (measured in S) as measured in a frame moving at w relative to S
  function velocityInFrame(u, w) {
    return (u - w) / (1 - u * w);
  }

  // The event at (x_F, t_F) in a frame moving at frameV relative to S, in S coordinates
  function frameToS(pt, frameV) {
    return frameV === 0 ? { x: pt.x, t: pt.t } : boost(pt, -frameV);
  }

  // Everything both frames say about the pair a → b
  function pairMeasure(a, b, v) {
    const ap = boost(a, v);
    const bp = boost(b, v);
    const dx = b.x - a.x;
    const dt = b.t - a.t;
    const dxp = bp.x - ap.x;
    const dtp = bp.t - ap.t;
    const s2 = dt * dt - dx * dx;
    const EPS = 1e-6;
    const kind = Math.abs(s2) < 1e-4 ? 'lightlike' : s2 > 0 ? 'timelike' : 'spacelike';
    return {
      dx, dt, dxp, dtp, s2, kind,
      proper: kind === 'lightlike' ? 0 : Math.sqrt(Math.abs(s2)),
      orderReverses: Math.abs(dt) > EPS && Math.abs(dtp) > EPS && Math.sign(dt) !== Math.sign(dtp)
    };
  }

  // A rod at rest in S′ from x′ = 0 to x′ = L0, measured by each frame at one moment T of
  // its own: S between its ends at t = T, S′ at t′ = T. Endpoints are in S coordinates.
  function rodMeasures(L0, v, T) {
    const L = L0 / gammaOf(v);
    return {
      L,
      inS: { from: { x: v * T, t: T }, to: { x: v * T + L, t: T } },
      inSp: { from: frameToS({ x: 0, t: T }, v), to: frameToS({ x: L0, t: T }, v) }
    };
  }

  // The n-th tick of a clock that leaves the origin at u: n units of its own proper time
  function clockTick(u, n) {
    const gamma = gammaOf(u);
    return { x: u * gamma * n, t: gamma * n };
  }

  // A speed as text, as a fraction of c: two decimal places, or three where two would round it up to c.
  function speedText(w) {
    const text = w.toFixed(2);
    return Math.abs(Number(text)) >= 1 ? w.toFixed(3) : text;
  }

  const api = { SPEED_LIMIT, gammaOf, boost, velocityInFrame, speedText, frameToS, pairMeasure, rodMeasures, clockTick };

  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LorentzPhysics = api;
})(typeof window !== 'undefined' ? window : globalThis);
