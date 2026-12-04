// Diagrams for the A.2 deck's circular motion: the derivation of centripetal acceleration
// (slides 53 to 55), the cut string (58) and the car on a bend (59), added to the shared set in
// ../assets/figures.js; figures.css has their motion. Each click runs one step
// (data-controls="off"). They are drawn finished, as thumbnails and print show them.
window.DeckFigures.add(P => {
  const { svg, arrow, text, sub, dot, body, f } = P;
  const TURN = Math.PI / 180;
  // A point at distance r and angle deg (counterclockwise from the right) from (x, y).
  const at = (x, y, r, deg) => [x + r * Math.cos(deg * TURN), y - r * Math.sin(deg * TURN)];
  const arc = (x, y, r, from, to) => { const p = at(x, y, r, from), q = at(x, y, r, to); return `M${p.map(f)} A${r},${r} 0 0 0 ${q.map(f)}`; };
  const vector = (x, y, len, deg, color, width = 5) => arrow(x, y, ...at(x, y, len, deg), color, width);
  const circle = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" class="orbit" style="stroke-width:2.5;stroke-opacity:.6"/>`;
  const label = (x, y, a, b, anchor = 'middle') => text(f(x), f(y), b ? sub(a, b) : a, 'lbl display', anchor);
  const step = (k, content) => `<g class="step k${k}">${content}</g>`;
  const guide = d => `<path d="${d}" class="guide" style="fill:none"/>`;
  const angle = (x, y, r, from, to) => `<path d="${arc(x, y, r, from, to)}" class="guide accent" style="fill:none"/>`;

  // The circle of the first two slides: the velocity is taken at two points 60° apart.
  const C = [330, 290], R = 215, V = 150, I = -20, F = 40;
  const pi = at(...C, R, I), pf = at(...C, R, F), m = at(...C, R, (I + F) / 2);
  const tip = (p, deg, len = V) => at(...p, len, deg);

  return {
    'a2-circ-turn': () => {
      let s = circle(...C, R) + dot(...C);
      const ti = tip(pi, I + 90), tf = tip(pf, F + 90);
      s += step(2, vector(...pi, V, I + 90, 'brand-accent') + label(ti[0] + 18, ti[1] + 20, 'v', 'i', 'start'));
      s += `<g class="a2-runner">${body(...pf, 20)}</g>`;
      // The steps in click order, with the two moves of the ball as empty ones.
      const run = step(1, '');
      s = s.replace('<g class="step k2">', `${run}<g class="step k2">`) + step(3, '');
      s += step(4, vector(...pf, V, F + 90, 'brand-accent') + label(tf[0] + 26, tf[1] - 8, 'v', 'f', 'start'));
      return svg('0 0 660 580', s, 'A ball moves round a circle at constant speed. Its velocity along the tangent is drawn at one point, v i, and again 60 degrees further on, v f: the arrows have the same length but different directions');
    },

    'a2-circ-delta': () => {
      let s = circle(...C, R) + dot(...C);
      const ti = tip(pi, I + 90), tf = tip(pf, F + 90);
      const nf = tip(m, F + 90), ni = tip(m, I - 90), end = tip(m, (I + F) / 2 + 180);
      const where = (p, turn) => `style="transform-origin:${f(m[0])}px ${f(m[1])}px;--dx:${f(p[0] - m[0])}px;--dy:${f(p[1] - m[1])}px;--turn:${turn}deg"`;
      s += `<g class="a2-ghost" data-decor>${vector(...pi, V, I + 90, 'brand-accent', 3)}${vector(...pf, V, F + 90, 'brand-accent', 3)}</g>`;
      s += body(...pi, 15) + body(...pf, 15);
      s += step(1, '') + step(2, '');
      s += `<g class="a2-before-1">${label(tf[0] + 26, tf[1] - 8, 'v', 'f', 'start')}</g><g class="a2-before-2">${label(ti[0] + 18, ti[1] + 20, 'v', 'i', 'start')}</g>`;
      s += `<g class="a2-vf" ${where(pf, 0)}>${vector(...m, V, F + 90, 'brand-accent')}</g>`;
      s += `<g class="a2-vi" ${where(pi, 180)}>${vector(...m, V, I - 90, 'brand-accent')}</g>`;
      s += `<g class="a2-after-1">${label(nf[0] - 16, nf[1] + 18, 'v', 'f', 'end')}</g><g class="a2-after-2">${label(ni[0] - 18, ni[1] + 30, '−v', 'i', 'end')}</g>`;
      s += step(3, `<g style="stroke-dasharray:9 7">${guide(`M${nf.map(f)} L${end.map(f)} L${ni.map(f)}`)}</g>`);
      s += step(4, vector(...m, V, (I + F) / 2 + 180, 'brand-primary', 6) + label((m[0] + end[0]) / 2, (m[1] + end[1]) / 2 - 16, 'Δv'));
      return svg('0 0 660 580', s, 'The two velocity arrows are brought together at the point midway between them, with v i reversed to give minus v i. The diagonal of their parallelogram is the change in velocity, delta v, and it points to the center of the circle');
    },

    'a2-circ-size': () => {
      const c = [170, 180], r = 145, p = at(...c, r, I), q = at(...c, r, F);
      let s = circle(...c, r) + guide(`M${p.map(f)} L${c} L${q.map(f)}`) + angle(...c, 52, I, F) + dot(...c, 6);
      s += vector(...p, 105, I + 90, 'brand-accent') + vector(...q, 105, F + 90, 'brand-accent') + body(...p, 15) + body(...q, 15);
      const vi = at(...p, 105, I + 90), vf = at(...q, 105, F + 90);
      s += label(vi[0] + 16, vi[1] + 24, 'v', 'i', 'start') + label(vf[0] + 40, vf[1] + 2, 'v', 'f', 'start') + text(230, 178, 'Δθ', 'lbl greek', 'start');
      s += label(236, 246, 'r');
      const L = 250, a = [690, 320], ai = at(...a, L, I + 90), af = at(...a, L, F + 90);
      s += vector(...a, L, I + 90, 'brand-accent') + vector(...a, L, F + 90, 'brand-accent') + angle(...a, 60, I + 90, F + 90);
      s += label(792, 220, 'v', 'i', 'start') + label(582, 250, 'v', 'f', 'end') + text(677, 232, 'Δθ', 'lbl greek');
      s += step(1, arrow(...ai, ...af, 'brand-primary', 6) + label((ai[0] + af[0]) / 2, (ai[1] + af[1]) / 2 - 22, 'Δv'));
      const b = [1210, 320], bi = at(...b, L, I + 90), bf = at(...b, L, F + 90);
      s += step(2, `<path d="M${b} L${bi.map(f)} M${b} L${bf.map(f)}" style="stroke:var(--brand-accent);stroke-width:5;stroke-linecap:round"/>` + `<path d="${arc(...b, L, I + 90, F + 90)}" style="fill:none;stroke:var(--brand-primary);stroke-width:6;stroke-linecap:round"/>` + angle(...b, 60, I + 90, F + 90)
        + label(1312, 220, 'v', '', 'start') + label(1102, 250, 'v', '', 'end') + text(1197, 232, 'Δθ', 'lbl greek') + label(1166, 56, 'arc l'));
      return svg('0 0 1440 345', s, 'Left: the velocities v i and v f at two points of a circle, with the radii to them at angle delta theta. Middle: the two velocities drawn from one point, also at angle delta theta, with delta v joining their tips. Right: a sector of radius v and angle delta theta, with an arc of length l');
    },

    // Seen from above. The candidate paths A, B and C start at the ball; the click cuts the string
    // and the ball leaves along the tangent, B.
    'a2-cut': () => {
      const c = [190, 330], r = 165, p = at(...c, r, 0), top = [p[0], 52];
      // C: a wider circle, tangent to the first at the ball, so it curves less.
      const wide = 340, spiral = Array.from({ length: 21 }, (_, k) => at(p[0] - wide, p[1], wide, 52 * k / 20));
      const dashed = d => `<path d="${d}" style="fill:none;stroke:var(--text-secondary);stroke-width:3.5;stroke-dasharray:11 9;stroke-linecap:round"/>`;
      let s = circle(...c, r) + dot(...c);
      s += dashed(`M${p.map(f)} H600`) + dashed(`M${p.map(f)} V${top[1]}`) + dashed(P.through(spiral));
      s += label(586, 300, 'A') + label(p[0] + 30, 70, 'B', '', 'start') + label(spiral[20][0] - 18, spiral[20][1] + 8, 'C', '', 'end');
      // The click whirls the ball round three times (.a2-whirl turns about the center), then the
      // string goes and the ball carries on along B at the same speed, out of the picture.
      s += `<g class="step k1"><line class="a2-trace" x1="${f(p[0])}" y1="${f(p[1])}" x2="${f(top[0])}" y2="30" style="stroke:var(--brand-accent);stroke-width:6;stroke-linecap:round"/></g>`;
      // Clipped to the picture, so the ball leaves it rather than crossing the panel's edge.
      s += `<clipPath id="a2-cut-clip"><rect x="10" y="30" width="620" height="490"/></clipPath>`;
      s += `<g clip-path="url(#a2-cut-clip)"><g class="a2-whirl" style="transform-origin:${c[0]}px ${c[1]}px"><g class="a2-string"><line x1="${c[0]}" y1="${c[1]}" x2="${f(p[0])}" y2="${f(p[1])}" class="cable"/></g>`;
      s += `<g class="a2-flyer" style="--fy:${f(-10 - p[1])}px">${body(...p, 20)}</g></g></g>`;
      s += text(c[0], c[1] + 48, 'center', 'lbl', 'middle', 'style="font-size:40px"');
      return svg('10 30 620 490', s, 'Seen from above, a ball on a string moves round a circle. Three possible paths after the string is cut start from the ball: A straight outwards along the radius, B straight along the tangent, and C curving round in a wider circle. When the string is cut the ball moves along the tangent, B');
    },

    // Seen from above: the car on its circle, its velocity along the tangent and the friction on each
    // tire towards the center of the bend.
    'a2-bend': () => {
      const c = [90, 500], r = 400, deg = 36, p = at(...c, r, deg), K = 1.3;
      const road = `<path data-decor d="${arc(...c, r, 4, 86)}" style="fill:none;stroke:color-mix(in srgb, var(--text-secondary) 16%, var(--viewer-bg));stroke-width:130"/>`;
      let s = road + `<path d="${arc(...c, r - 65, 4, 86)}" class="tick" style="fill:none"/><path d="${arc(...c, r + 65, 4, 86)}" class="tick" style="fill:none"/>`;
      s += `<line x1="${c[0]}" y1="${c[1]}" x2="${f(p[0])}" y2="${f(p[1])}" class="guide"/>` + dot(...c);
      const mid = at(...c, 150, deg);
      s += text(f(mid[0] - 22), f(mid[1] - 12), 'r = 50 m', 'lbl mono', 'end') + text(c[0] + 18, c[1] - 16, 'center', 'lbl small', 'start');
      // The car, drawn pointing along +x and turned onto the tangent.
      const tire = (x, y) => `<rect x="${x - 17}" y="${y - 8}" width="34" height="16" rx="4" style="fill:var(--text-main)"/>`;
      const car = tire(-36, -40) + tire(36, -40) + tire(-36, 40) + tire(36, 40)
        + `<rect x="-68" y="-34" width="136" height="68" rx="16" style="fill:color-mix(in srgb, var(--brand-accent-strong) 22%, var(--viewer-bg));stroke:var(--brand-accent-strong);stroke-width:3"/>`
        + `<rect x="10" y="-26" width="26" height="52" rx="6" style="fill:none;stroke:var(--brand-accent-strong);stroke-width:2.5"/>`;
      s += `<g transform="translate(${f(p[0])} ${f(p[1])}) rotate(${-(deg + 90)}) scale(${K})">${car}</g>`;
      const rot = (x, y) => { const a = -(deg + 90) * TURN; x *= K; y *= K; return [p[0] + x * Math.cos(a) - y * Math.sin(a), p[1] + x * Math.sin(a) + y * Math.cos(a)]; };
      // Friction acts where each tire meets the road, towards the center.
      [[-36, -40], [36, -40], [-36, 40], [36, 40]].forEach(([x, y]) => { s += vector(...rot(x, y), 66, deg + 180, 'brand-primary', 4.5); });
      const front = rot(70, 0), v = at(...front, 110, deg + 90);
      s += vector(...front, 110, deg + 90, 'brand-accent') + label(v[0] - 20, v[1] + 14, 'v', '', 'end');
      const fl = at(...c, r - 190, deg - 13);
      s += text(f(fl[0]), f(fl[1]), 'friction', 'lbl strong', 'start');
      return svg('40 40 560 490', s, 'Seen from above, a car goes round a level bend of radius 50 meters. Its velocity v is along the tangent, and the friction on each tire points towards the center of the bend');
    }
  };
});
