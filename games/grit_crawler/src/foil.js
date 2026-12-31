// A trophy won often enough turns to foil: a holographic sticker. Bands of color and grains of glitter slide over it as it turns.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = v => Math.max(-1, Math.min(1, v));
/** at: where the picture is on the sheet of stickers, as a background position */
export const foil = at => `<span class="badge foil" style="--at:${at}"><span class="in"><i class="f0"></i><i class="f1"></i><i class="f2"></i><i class="f3"></i><canvas></canvas></span></span>`;
const live = new Map(), seen = new IntersectionObserver(L => { for (const e of L) { const s = live.get(e.target); if (s) s.on = e.isIntersecting; } });
/** scatter the glitter: each grain faces its own way, and shines only when the sticker is turned to match */
function wake(el) {
  const w = el.clientWidth; if (!w) return; const d = Math.min(2, devicePixelRatio || 1), c = el.querySelector('canvas'), s = { el, c, g: c.getContext('2d'), x: 0, y: 0, tx: 0, ty: 0, held: false, on: true, ph: live.size * 1.7, P: [] }; c.width = c.height = w * d;
  let r = 7 + live.size * 31; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 30; k++) rnd(); for (let k = 0; k < (w > 130 ? 240 : 110); k++) s.P.push([rnd() * c.width, rnd() * c.height, rnd() * 6.28, rnd() * 6.28, (.5 + rnd()) * d * .85, rnd() * 360]);
  const at = e => { const b = el.getBoundingClientRect(); s.tx = clamp((e.clientX - b.left) / b.width * 2 - 1); s.ty = clamp((e.clientY - b.top) / b.height * 2 - 1); s.held = true; }; el.addEventListener('pointermove', at); el.addEventListener('pointerdown', at); for (const t of ['pointerleave', 'pointercancel', 'pointerup']) el.addEventListener(t, () => { s.held = false; }); live.set(el, s); seen.observe(el);
}
let last = 0, look = 0, many = 0, turn = 0;
/** called with every frame; does nothing while no foil is on the page. The small one on the plate stays still. */
export function foils(t) {
  if (t > look) { look = t + 250; for (const el of live.keys()) if (!el.isConnected) { seen.unobserve(el); live.delete(el); } for (const el of document.querySelectorAll('.foil')) if (!live.has(el) && !el.closest('#mini')) wake(el); many = 0; for (const s of live.values()) if (s.on) many++; }
  if (!many || many > 6 && ++turn % 3) return; const dt = Math.min(.1, (t - last) / 1000); last = t; // a whole case of them moves at a third of the speed of the screen
  for (const s of live.values()) {
    if (!s.on) continue; if (!s.held) { const T = still ? .4 : t / 1000; s.tx = Math.sin(T * .8 + s.ph) * .75; s.ty = Math.cos(T * .63 + s.ph) * .5; } const k = 1 - Math.exp(-dt * 7), x = s.x, y = s.y; s.x += (s.tx - s.x) * k; s.y += (s.ty - s.y) * k; if (Math.abs(s.x - x) + Math.abs(s.y - y) < 1e-4) continue; s.el.style.setProperty('--x', s.x.toFixed(3)); s.el.style.setProperty('--y', s.y.toFixed(3));
    const g = s.g; g.clearRect(0, 0, s.c.width, s.c.height); for (const [x, y, a, b, r, h] of s.P) { const v = (Math.cos(a + s.x * 9) * Math.cos(b + s.y * 9) - .82) / .18; if (v <= 0) continue; g.fillStyle = `hsla(${h},95%,88%,${v})`; g.beginPath(); g.arc(x, y, r * (1 + v), 0, 6.28); g.fill(); if (v > .8) { g.fillRect(x - r * 5, y - r * .25, r * 10, r * .5); g.fillRect(x - r * .25, y - r * 5, r * .5, r * 10); } }
  }
}
