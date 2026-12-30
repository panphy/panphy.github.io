// The special trophy: a holographic sticker. Bands of color and grains of glitter slide over it as it turns.
const IMG = './grit_crawler/img/', still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = v => Math.max(-1, Math.min(1, v));
export const foil = () => `<span class="badge foil"><span class="in"><img src="${IMG}grit_t.webp" alt=""><i class="f1"></i><i class="f2"></i><i class="f3"></i><canvas></canvas></span></span>`;
const live = new Map();
/** scatter the glitter: each grain faces its own way, and shines only when the sticker is turned to match */
function wake(el) {
  const w = el.clientWidth; if (!w) return; const d = Math.min(2, devicePixelRatio || 1), c = el.querySelector('canvas'), s = { el, c, g: c.getContext('2d'), x: 0, y: 0, tx: 0, ty: 0, held: false, ph: live.size * 1.7, P: [] }; c.width = w * d; c.height = w * d * 560 / 535;
  let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 30; k++) rnd(); for (let k = 0; k < (w > 110 ? 240 : 120); k++) s.P.push([rnd() * c.width, rnd() * c.height, rnd() * 6.28, rnd() * 6.28, (.5 + rnd()) * d * .85, rnd() * 360]);
  const at = e => { const b = el.getBoundingClientRect(); s.tx = clamp((e.clientX - b.left) / b.width * 2 - 1); s.ty = clamp((e.clientY - b.top) / b.height * 2 - 1); s.held = true; }; el.addEventListener('pointermove', at); el.addEventListener('pointerdown', at); for (const t of ['pointerleave', 'pointercancel']) el.addEventListener(t, () => { s.held = false; }); live.set(el, s);
}
let last = 0, look = 0;
/** called with every frame; does nothing while no such sticker is on the page */
export function foils(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t; if (t > look) { look = t + 250; for (const el of live.keys()) if (!el.isConnected) live.delete(el); for (const el of document.querySelectorAll('.foil')) if (!live.has(el)) wake(el); }
  for (const s of live.values()) {
    if (!s.held) { const T = still ? .4 : t / 1000; s.tx = Math.sin(T * .8 + s.ph) * .75; s.ty = Math.cos(T * .63 + s.ph) * .5; } const k = 1 - Math.exp(-dt * 7); s.x += (s.tx - s.x) * k; s.y += (s.ty - s.y) * k; s.el.style.setProperty('--x', s.x.toFixed(3)); s.el.style.setProperty('--y', s.y.toFixed(3));
    const g = s.g; g.clearRect(0, 0, s.c.width, s.c.height); for (const [x, y, a, b, r, h] of s.P) { const v = (Math.cos(a + s.x * 9) * Math.cos(b + s.y * 9) - .82) / .18; if (v <= 0) continue; g.fillStyle = `hsla(${h},95%,88%,${v})`; g.beginPath(); g.arc(x, y, r * (1 + v), 0, 6.28); g.fill(); if (v > .8) { g.fillRect(x - r * 5, y - r * .25, r * 10, r * .5); g.fillRect(x - r * .25, y - r * 5, r * .5, r * 10); } }
  }
}
