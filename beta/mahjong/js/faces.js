/* The neighbors' portraits: ink lines and flat colors, drawn in code in a 200 x 200 square. A face is a set of numbers (how open the
   eyes are, how the brows tilt, the shape of the mouth); it eases from one set to the next, so an expression grows instead of snapping. */

const INK = '#2b2140'; const WHITE = '#fffdf6'; const TAU = Math.PI * 2;
const made = new Map(); // most shapes stay the same from one picture to the next
const P = (d) => { let p = made.get(d); if (!p) { if (made.size > 900) made.clear(); p = new Path2D(d); made.set(d, p); } return p; };

// ---- expressions ----
export const REST = { open: 1, happy: 0, tight: 0, pupil: 1, browY: 0, browTilt: 0, mw: 13, mo: 0, curve: .5, skew: 0, teeth: 0, blush: 0, sweat: 0, anger: 0, stars: 0, gloom: 0, tears: 0, sleep: 0, shock: 0, tilt: 0, lift: 0, gx: 0, gy: 0 };
// browTilt: + angry, - worried. curve: + smile, - frown. mo: how far the mouth is open.
export const FACES = {
  calm: {},
  think: { open: .8, browY: -.4, browTilt: .15, mw: 8, curve: -.15, skew: .5, gx: -.5, gy: .8, tilt: .05 },
  call: { open: 1.15, browY: .1, browTilt: .75, mw: 17, mo: .85, curve: .5, teeth: 1, lift: 5 },
  smug: { open: .5, browY: -.3, browTilt: .35, mw: 14, curve: .7, skew: 1, blush: .4, tilt: -.05 },
  cross: { open: .72, browY: .5, browTilt: 1, mw: 12, curve: -.8, anger: 1, tilt: .03 },
  nervous: { open: 1.1, pupil: .8, browY: -.4, browTilt: -.8, mw: 12, curve: -.35, sweat: 1 },
  shock: { open: 1.4, pupil: .5, browY: -1.2, browTilt: -.5, mw: 10, mo: 1.15, curve: -.2, shock: 1, lift: 4 },
  win: { happy: 1, browY: -.8, browTilt: -.1, mw: 21, mo: 1, curve: 1, teeth: 1, blush: 1, stars: 1, lift: 6, tilt: -.05 },
  lose: { open: .55, browY: -.1, browTilt: -1, mw: 12, curve: -.9, gloom: 1, gy: .8, lift: -5, tilt: .07 },
  cry: { tight: 1, browY: -.1, browTilt: -1, mw: 17, mo: .8, curve: -.6, tears: 1, lift: -2 },
  sleep: { open: 0, browY: -.2, browTilt: -.2, mw: 6, mo: .3, curve: 0, sleep: 1, lift: -5, tilt: .1 }
};

// ---- drawing ----
/* Fills a shape, leaves a crescent of shade at its lower right and, with `light`, a rim of light at its upper left, then draws the line. */
function cel(g, path, base, shade, { dx = 8, dy = 6, light = null, line = 5, lit = 4 } = {}) {
  g.save(); g.clip(path); g.fillStyle = shade; g.fill(path); g.translate(-dx, -dy); g.fillStyle = light ?? base; g.fill(path);
  if (light) { g.translate(lit + 1, lit); g.clip(path); g.fillStyle = base; g.fill(path); } g.restore();
  if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(path); }
}
const flat = (g, path, fill) => { g.fillStyle = fill; g.fill(path); };
const line = (g, path, width = 3, color = INK) => { g.lineWidth = width; g.strokeStyle = color; g.stroke(path); };
const dot = (g, x, y, r, fill, ry = r) => { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fillStyle = fill; g.fill(); };
const ball = (x, y, r, ry = r) => { const p = new Path2D(); p.ellipse(x, y, r, ry, 0, 0, TAU); return p; };
const mirror = (g, draw) => { draw(1); g.save(); g.translate(200, 0); g.scale(-1, 1); draw(-1); g.restore(); };

const SKIN = { fair: ['#ffd9b8', '#f0ac86', '#ffe9d2'], warm: ['#f7c59b', '#dd9468', '#ffdcb9'], tan: ['#e9ac7c', '#c97f55', '#f7c79c'] };
const HAIR = { black: ['#3b3350', '#282038', '#6a628c'], brown: ['#6f4433', '#4a2b28', '#a56d4c'], gray: ['#8d8a9c', '#666279', '#b9b7c6'], white: ['#eeebe4', '#bdb8c4', '#ffffff'] };

function head(w, top, chin, jaw) {
  const at = (k) => top + (chin - top) * k; const side = (s) => `C${100 + s * w * 1.0} ${top} ${100 + s * w * 1.1} ${at(.3)} ${100 + s * w} ${at(.56)}C${100 + s * w * .95} ${at(.84)} ${100 + s * w * (.3 + .45 * jaw)} ${chin} 100 ${chin}`;
  return P(`M100 ${top}${side(1)}M100 ${top}${side(-1)}`);
}
const BODY = P('M14 214C15 176 40 163 76 155Q100 164 124 155C160 163 185 176 186 214Z');

/* Who they are. skin, hair: colors. w, chin, jaw: the shape of the face. eye: size. brow: [thickness, color]. nose. lips.
   back, clothes, front, over: what lies behind the head, on the shoulders, on the head, and in front of everything. x: how far the head is turned. */
const PEOPLE = {
  sinaai: { skin: 'fair', hair: 'brown', w: 47, chin: 147, jaw: .62, eye: 1, lash: 1, brow: [4.5], nose: 'button', lips: '#d8424a', bg: '#f3b7a6',
    back(g, c) { cel(g, P('M46 104C34 60 58 24 100 24S166 60 154 104C152 118 48 118 46 104Z'), ...c); },
    clothes(g) { cel(g, BODY, '#4fb3a5', '#2f8480', { light: '#7fd0bf' }); g.save(); g.clip(BODY); for (const [x, y, s] of [[42, 186, 1], [70, 176, .8], [134, 178, .9], [162, 192, 1], [98, 194, 1]]) { for (let i = 0; i < 5; i++) dot(g, x + Math.cos(i * TAU / 5 - 1.57) * 6 * s, y + Math.sin(i * TAU / 5 - 1.57) * 6 * s, 4.6 * s, '#fff1cf'); dot(g, x, y, 3.4 * s, '#f0a02c'); } g.restore(); line(g, BODY, 5); const collar = P('M74 156L100 184L88 192L64 168ZM126 156L100 184L112 192L136 168Z'); cel(g, collar, '#f7f0dc', '#d3c4b4', { line: 4, dx: 4, dy: 3 }); },
    front(g, c) { cel(g, P('M52 88C48 50 70 33 100 33S152 50 148 88C140 76 126 70 116 60C104 74 72 76 52 88Z'), ...c);
      for (const [x, y, a, r] of [[100, 26, 0, 1.12], [66, 38, -.55, 1], [134, 38, .55, 1], [45, 70, -1.15, .9], [155, 70, 1.15, .9]]) { g.save(); g.translate(x, y); g.rotate(a); g.scale(r, r); const roll = P('M-18 -8Q-21 0 -18 9L18 9Q21 0 18 -8Q0 -14 -18 -8Z'); cel(g, roll, '#ff8fa3', '#cf4f74', { light: '#ffc3cb', dx: 3, dy: 5, line: 4.5 }); line(g, P('M-8 -10V8M1 -11V8M10 -10V8'), 2.4, '#b23a63'); g.restore(); } } },
  taai: { skin: 'fair', hair: 'black', w: 43, chin: 150, jaw: .4, eye: 1.05, lash: 1, brow: [3.4], nose: 'fine', lips: '#c2263c', bg: '#c8b3e0', mole: [122, 131],
    back(g, c) { cel(g, P('M100 12C122 6 142 18 150 30C168 34 176 54 170 70C182 84 180 104 170 114C174 130 160 144 146 142C130 150 70 150 54 142C40 144 26 130 30 114C20 104 18 84 30 70C24 54 32 34 50 30C58 18 78 6 100 12Z'), ...c); line(g, P('M34 74Q46 70 48 82M166 74Q154 70 152 82M36 116Q48 112 50 122M164 116Q152 112 150 122'), 3.4, c[1]); },
    clothes(g) { cel(g, BODY, '#8d2f63', '#5f1c50', { light: '#b84f82' }); cel(g, P('M74 150Q100 166 126 150L130 164Q100 182 70 164Z'), '#8d2f63', '#5f1c50', { line: 4 }); line(g, P('M104 170Q128 178 142 200'), 3.4, '#f3c75a'); dot(g, 104, 171, 4.4, '#f3c75a'); },
    front(g, c) { cel(g, P('M52 96C44 60 66 34 104 34C140 34 156 62 148 96C146 78 134 66 118 56C104 72 66 66 52 96Z'), ...c); line(g, P('M112 46Q88 62 66 66M126 48Q140 58 144 74'), 3.2, c[2].light); },
    over(g, x) { for (const s of [-1, 1]) { const e = ball(100 + s * 46 - x * 5, 121, 6.4); cel(g, e, '#fff7ea', '#cdbfd0', { dx: 2, dy: 2, line: 3.4 }); } for (let i = -4; i <= 4; i++) cel(g, ball(100 + i * 8.4, 172 - Math.abs(i) ** 1.7 * 1.25 + 4, 4.8), '#fff7ea', '#cdbfd0', { dx: 1.6, dy: 1.6, line: 2.8 }); } },
  saang: { skin: 'warm', hair: 'black', w: 43, chin: 152, jaw: .7, eye: .9, brow: [5], nose: 'long', bg: '#a9cbe0', glasses: 'square',
    clothes(g) { cel(g, BODY, '#fdf8ea', '#c9c4d4', {}); const tie = P('M92 164H108L112 176L106 214H94L88 176Z'); cel(g, tie, '#b5532f', '#7f3226', { line: 4, dx: 5, dy: 0 }); g.save(); g.clip(tie); line(g, P('M80 190L120 178M80 206L120 194'), 4, '#f0b85a'); g.restore(); line(g, tie, 4); cel(g, P('M74 153L100 168L86 188L62 164ZM126 153L100 168L114 188L138 164Z'), '#fffdf4', '#cfcada', { line: 4, dx: 4, dy: 3 }); const pocket = P('M134 190H158V206H134Z'); line(g, pocket, 3); line(g, P('M150 184V196'), 4.4, '#3462a8'); },
    front(g, c) { cel(g, P('M54 98C46 60 58 30 92 26C130 18 156 44 147 98C143 88 142 78 138 70C118 74 92 70 74 56C72 72 58 80 54 98Z'), ...c); line(g, P('M82 40Q106 56 136 56M92 32Q116 42 138 44'), 3.6, c[2].light); } },
  baak: { skin: 'tan', hair: 'white', w: 46, chin: 150, jaw: .75, top: 30, eye: .78, brow: [9, '#f1eee6'], nose: 'big', old: 1, bg: '#b9d3a0',
    back(g, c) { mirror(g, () => cel(g, P('M60 76C44 70 36 84 42 94C32 100 36 116 48 116C56 120 62 112 62 104Z'), ...c)); },
    clothes(g, s) { cel(g, BODY, s[0], s[1], { light: s[2] }); const vest = P('M56 158C60 188 74 196 100 196S140 188 144 158L160 164C164 180 168 196 168 214H32C32 196 36 180 40 164Z'); cel(g, vest, '#fdfaf0', '#c8c5d6', { line: 4.6 }); line(g, P('M62 200V212M84 206V212M116 206V212M138 200V212'), 2.6, '#c8c5d6'); },
    front(g) { g.lineCap = 'round'; line(g, P('M78 38Q90 32 102 34'), 6, '#fbd9b4'); line(g, P('M82 54Q100 49 118 54M86 63Q100 59 114 63'), 3, '#b56f49'); },
    over(g, x) { g.save(); g.translate(x * 6, 0); cel(g, P('M100 126C92 120 78 122 70 132C82 138 92 136 100 131C108 136 118 138 130 132C122 122 108 120 100 126Z'), '#f4f1ea', '#c4bfcb', { line: 3.8, dx: 2, dy: 3 }); g.restore(); }, mouthY: 6 },
  ze: { skin: 'fair', hair: 'brown', w: 42, chin: 149, jaw: .3, eye: 1.18, lash: 1.2, brow: [4], nose: 'fine', lips: '#ef5a78', bg: '#ffd27a',
    back(g, c) { cel(g, P('M100 10C142 6 170 30 168 62C184 78 184 102 174 116C184 134 172 160 152 158C140 170 60 170 48 158C28 160 16 134 26 116C16 102 16 78 32 62C30 30 58 6 100 10Z'), ...c); line(g, P('M34 66Q50 84 40 112Q36 130 48 144M166 66Q150 84 160 112Q164 130 152 144'), 4, c[1]); line(g, P('M46 60Q58 40 78 32'), 4.4, c[2].light); },
    clothes(g) { cel(g, P('M4 214C4 178 28 164 74 158Q100 178 126 158C172 164 196 178 196 214Z'), '#ff7d6b', '#cf4458', { light: '#ffb39c' }); line(g, P('M60 168Q56 190 58 212M140 168Q144 190 142 212'), 3.4, '#cf4458'); },
    front(g, c) { cel(g, P('M56 92C50 66 62 44 84 38C74 50 74 58 78 62C84 48 100 40 114 40C108 50 108 56 112 62C118 52 126 48 132 50C146 62 148 80 144 92C140 82 134 74 126 70C116 78 104 74 96 68C84 80 66 76 56 92Z'), ...c); const band = P('M50 62C60 28 140 28 150 62L142 68C130 42 70 42 58 68Z'); cel(g, band, '#ffe25e', '#e59a25', { line: 4.4, dx: 3, dy: 4 }); for (const [x, y] of [[74, 46], [100, 39], [126, 46]]) dot(g, x, y, 3.4, '#ef5a78'); },
    over(g, x) { for (const s of [-1, 1]) { const r = ball(100 + s * 46 - x * 5, 132, 8.6, 10); line(g, r, 8.4); line(g, r, 3.8, '#ff5f93'); } } },
  ji: { skin: 'warm', hair: 'black', w: 49, chin: 148, jaw: .7, eye: .92, brow: [5], nose: 'button', lips: '#d9553f', bg: '#9fd0c8', cheeks: 1,
    back(g, c) { cel(g, P('M100 16C118 8 136 16 142 26C160 28 168 44 164 58C176 70 172 92 162 98C160 112 146 116 138 112H62C54 116 40 112 38 98C28 92 24 70 36 58C32 44 40 28 58 26C64 16 82 8 100 16Z'), ...c); },
    clothes(g) { cel(g, BODY, '#fff0cf', '#d9b99a', {}); g.save(); g.clip(BODY); for (let y = 164; y < 214; y += 13) line(g, P(`M10 ${y + 8}Q100 ${y - 4} 190 ${y + 8}`), 4.4, '#e87b4c'); g.restore(); line(g, BODY, 5); const apron = P('M66 158L74 182C60 190 54 200 52 214H148C146 200 140 190 126 182L134 158L124 154L116 178H84L76 154Z'); cel(g, apron, '#3f6fb5', '#27478a', { light: '#6d9ad4', line: 4.6 }); line(g, P('M84 196H116'), 4, '#ffd66b'); },
    front(g, c) { cel(g, P('M50 92C42 74 48 56 58 52C62 38 78 32 88 36C96 28 112 30 118 36C132 34 142 44 144 54C154 60 156 78 150 92C142 78 134 74 126 78C118 70 108 72 102 78C94 70 84 72 78 78C68 74 58 78 50 92Z'), ...c); line(g, P('M68 66Q74 58 82 60M98 56Q106 52 112 58M126 64Q134 64 136 72'), 3.4, c[2].light); } },
  go: { skin: 'warm', hair: 'black', w: 43, chin: 153, jaw: .8, eye: 1, brow: [7.5], nose: 'long', bg: '#8fb7e8',
    clothes(g) { cel(g, P('M76 154L100 196L124 154Z'), '#fffdf4', '#cfcada', { line: 4 }); const jacket = P('M14 214C15 176 40 163 72 154L98 206V214ZM186 214C185 176 160 163 128 154L102 206V214Z'); cel(g, jacket, '#4b78b8', '#2f4f8c', { light: '#7ea6d9' }); cel(g, P('M72 152L94 188L74 194L52 164ZM128 152L106 188L126 194L148 164Z'), '#5b89c9', '#33568f', { line: 4, dx: 4, dy: 4 }); g.setLineDash([5, 4]); line(g, P('M44 176Q38 192 38 212M156 176Q162 192 162 212'), 2.6, '#f4c65c'); g.setLineDash([]); },
    front(g, c) { cel(g, P('M104 47C98 22 60 20 48 52C42 68 46 86 52 100C56 92 58 86 60 80C78 80 96 70 104 47ZM104 47C112 24 142 26 151 54C156 70 153 88 148 100C144 92 142 86 140 80C124 78 110 68 104 47Z'), ...c); line(g, P('M92 42Q74 42 60 64M98 55Q84 70 62 74M116 42Q132 44 141 62M110 56Q122 68 138 73'), 3.4, c[2].light); } },
  suk: { skin: 'tan', hair: 'gray', w: 48, chin: 152, jaw: .95, eye: .85, brow: [8, '#5a566c'], nose: 'big', bg: '#e8c489', old: .5,
    clothes(g) { cel(g, BODY, '#d9803f', '#a4502f', { light: '#f0a566' }); g.save(); g.clip(BODY); line(g, P('M8 196Q100 180 192 196'), 10, '#fff0cf'); g.restore(); line(g, BODY, 5); cel(g, P('M72 152L100 172L84 188L60 164ZM128 152L100 172L116 188L140 164Z'), '#fff0cf', '#d6b394', { line: 4, dx: 4, dy: 3 }); },
    front(g, c) { cel(g, P('M52 88C46 52 58 26 100 24S154 52 148 88C146 74 142 64 136 58Q100 48 64 58C58 64 54 74 52 88Z'), ...c); line(g, P('M76 34V44M88 31V41M100 30V40M112 31V41M124 34V44'), 3.2, c[1]); },
    over(g, x) { g.save(); g.translate(x * 6, 0); cel(g, P('M100 121C90 115 76 119 72 130C84 128 92 131 100 129C108 131 116 128 128 130C124 119 110 115 100 121Z'), '#5a566c', '#3f3a52', { line: 3.8, dx: 2, dy: 3 }); g.restore(); g.save(); g.translate(152 - x * 4, 84); g.rotate(-.42); const pen = P('M-6 -34H6V24L0 36L-6 24Z'); cel(g, pen, '#ffcf4a', '#dd9426', { line: 3.8, dx: 4, dy: 0 }); flat(g, P('M-4 26L0 34L4 26Z'), INK); cel(g, P('M-6 -34H6V-24H-6Z'), '#ff8fa3', '#cf4f74', { line: 3.8, dx: 4, dy: 0 }); g.restore(); }, mouthY: 6 },
  popo: { skin: 'warm', hair: 'white', w: 45, chin: 146, jaw: .6, eye: .8, brow: [4, '#a9a4b4'], nose: 'button', old: 1, bg: '#d8a7b8', glasses: 'round', cheeks: 1,
    back(g, c) { cel(g, ball(100, 20, 23, 19), ...c); line(g, P('M88 20Q100 10 113 20M92 28Q102 22 110 28'), 3, c[1]); line(g, P('M66 12L134 28'), 6.6); line(g, P('M68 12.500L132 27.500'), 2.6, '#58b38c'); cel(g, P('M48 100C38 60 60 30 100 30S162 60 152 100Z'), ...c); },
    clothes(g) { cel(g, BODY, '#4d5a8c', '#333b68', { light: '#7682b4' }); g.save(); g.clip(BODY); for (const [x, y] of [[36, 190], [62, 178], [70, 202], [138, 176], [162, 194], [126, 202]]) { dot(g, x, y, 5, '#c9cfec'); dot(g, x, y, 2, '#f3c75a'); } g.restore(); line(g, BODY, 5); cel(g, P('M76 150Q100 164 124 150L128 164Q100 180 72 164Z'), '#4d5a8c', '#333b68', { line: 4 }); line(g, P('M102 172Q124 180 134 204'), 3.6, '#f3c75a'); },
    front(g, c) { cel(g, P('M52 96C44 54 68 33 100 33S156 54 148 96C142 76 124 66 100 54C76 66 58 76 52 96Z'), ...c); line(g, P('M92 56Q74 64 62 78M108 56Q126 64 138 78'), 3, c[1]); },
    over(g, x) { for (const s of [-1, 1]) cel(g, ball(100 + s * 47 - x * 5, 124, 4.6, 6.4), '#58b38c', '#2f7f62', { dx: 2, dy: 2, line: 3 }); } },
  zai: { skin: 'warm', hair: 'black', w: 48, chin: 148, jaw: .55, eye: 1.2, brow: [5], nose: 'button', bg: '#ffb35c', cheeks: 1, gap: 1,
    clothes(g) { cel(g, BODY, '#fffaf0', '#cfcada', {}); g.save(); g.clip(BODY); for (let y = 170; y < 214; y += 17) line(g, P(`M8 ${y + 8}Q100 ${y - 4} 192 ${y + 8}`), 7.4, '#e34f45'); g.restore(); line(g, BODY, 5); cel(g, P('M74 152Q100 170 126 152L130 160Q100 182 70 160Z'), '#e34f45', '#a92f3d', { line: 4, dx: 3, dy: 3 }); },
    front(g, c) { cel(g, P('M46 90C38 48 60 22 100 22S162 48 154 90C148 86 144 82 142 76C128 82 72 82 58 76C56 82 52 86 46 90Z'), ...c); line(g, P('M64 50Q80 38 104 38'), 5, c[2].light); line(g, P('M98 23Q94 10 104 6M106 23Q112 12 120 14'), 5); } },
  neoi: { skin: 'fair', hair: 'brown', w: 47, chin: 148, jaw: .45, eye: 1.25, lash: .8, brow: [4], nose: 'button', bg: '#f7a7bd', cheeks: 1,
    back(g, c) { mirror(g, (s) => { cel(g, P('M52 74C30 52 6 66 10 94C10 112 24 122 30 132C40 120 52 104 52 92Z'), ...c); cel(g, ball(48, 78, 9.500), '#ff5f5f', '#bf2f4a', { light: '#ffa7a0', dx: 3, dy: 3, line: 4 }); }); },
    clothes(g) { cel(g, BODY, '#fffaf0', '#cfcada', {}); const dress = P('M60 158L66 186C52 192 44 202 42 214H158C156 202 148 192 134 186L140 158L126 154L120 182H80L74 154Z'); cel(g, dress, '#4f8fd0', '#2f5fa0', { light: '#86b9ea', line: 4.6 }); cel(g, P('M74 152Q86 166 100 162L90 178Q72 172 66 160ZM126 152Q114 166 100 162L110 178Q128 172 134 160Z'), '#fffdf4', '#cfcada', { line: 4, dx: 3, dy: 3 }); cel(g, ball(100, 168, 6), '#ff5f5f', '#bf2f4a', { dx: 2, dy: 2, line: 3.4 }); },
    front(g, c) { cel(g, P('M50 92C42 50 62 26 100 26S158 50 150 92C146 84 142 78 140 72C132 78 122 78 116 74C108 80 94 80 86 74C78 80 68 78 60 72C58 78 54 84 50 92Z'), ...c); line(g, P('M66 52Q80 40 102 40'), 4.6, c[2].light); } },
  maau: { cat: 1, skin: 'cat', hair: 'black', w: 54, chin: 142, jaw: .8, eye: 1.2, brow: [3.6, '#a8541f'], nose: 'cat', bg: '#a7cf9a',
    back(g, c, s) { mirror(g, () => { cel(g, P('M52 74C42 48 40 26 46 16C62 20 80 34 90 48Z'), s[0], s[1], { light: s[2] }); flat(g, P('M56 56C52 42 52 34 54 30C62 34 70 40 76 48Z'), '#ffb7a2'); }); },
    clothes(g, s) { cel(g, P('M34 214C34 178 60 158 100 158S166 178 166 214Z'), s[0], s[1], { light: s[2] }); cel(g, P('M66 214C66 188 80 176 100 176S134 188 134 214Z'), '#fff6e4', '#e0bfa4', { line: 0 }); cel(g, P('M56 150Q100 176 144 150L148 163Q100 190 52 163Z'), '#d8402f', '#96283a', { line: 4.4, dx: 3, dy: 4 }); cel(g, ball(100, 180, 10), '#ffd24d', '#d98f22', { light: '#fff0ae', line: 4, dx: 3, dy: 3 }); line(g, P('M92 181H108M100 183V189'), 3); },
    front(g) { g.lineCap = 'round'; line(g, P('M100 40V58M86 43L89 57M114 43L111 57'), 6.4, '#c8672a'); line(g, P('M46 92L60 95M46 108L60 107M154 92L140 95M154 108L140 107'), 5.4, '#c8672a'); },
    under(g, x) { g.save(); g.translate(x * 6, 0); cel(g, P('M100 112C86 106 68 114 70 128C72 142 90 142 100 134C110 142 128 142 130 128C132 114 114 106 100 112Z'), '#fff6e4', '#e0bfa4', { line: 0 }); g.restore(); },
    over(g, x) { g.save(); g.translate(x * 6, 0); line(g, P('M66 120L40 115M66 127L41 130M134 120L160 115M134 127L159 130'), 2.8); g.restore(); }, mouthY: 2 }
};
SKIN.cat = ['#f6a350', '#d37431', '#ffc98a'];
export const WHO = Object.keys(PEOPLE);
const tones = ([base, shade, light]) => [base, shade, { light }];

function eyes(g, who, f) {
  const size = who.eye; const y = 97; const gap = who.cat ? 23 : 20;
  for (const s of [-1, 1]) {
    const x = 100 + s * gap; g.lineCap = g.lineJoin = 'round';
    if (f.happy > .5) { line(g, P(`M${x - 11 * size} ${y + 3}Q${x} ${y - 13 * size} ${x + 11 * size} ${y + 3}`), 5.4); continue; }
    if (f.tight > .5) { line(g, P(`M${x + s * 10} ${y - 8}L${x - s * 8} ${y}L${x + s * 10} ${y + 7}`), 5); continue; }
    if (f.open < .14) { line(g, P(`M${x - 11 * size} ${y + 1}Q${x} ${y + 9 * size} ${x + 11 * size} ${y + 1}`), 4.8); continue; }
    const rx = 11 * size; const ry = 13.5 * size * Math.min(1.15, f.open); const lid = Math.max(0, 1 - f.open); const shape = P(`M${x - rx} ${y + lid * 4}C${x - rx} ${y - ry * 1.25} ${x + rx} ${y - ry * 1.25} ${x + rx} ${y + lid * 4}C${x + rx} ${y + ry * (1.2 - lid * .1) + lid * 5} ${x - rx} ${y + ry * (1.2 - lid * .1) + lid * 5} ${x - rx} ${y + lid * 4}Z`);
    flat(g, shape, who.cat ? '#fff3b8' : WHITE); g.save(); g.clip(shape);
    const px = x + f.gx * 4.6 * size; const py = y + 1.5 + f.gy * 4 * size; const pr = 6.6 * size * (.35 + .65 * f.pupil);
    if (who.cat) dot(g, px, py, pr * .72, INK, pr * 1.5); else { dot(g, px, py, pr, INK, pr * 1.28); }
    dot(g, px - pr * .32, py - pr * .55, Math.max(1.5, pr * .38), WHITE); g.restore();
    line(g, P(`M${x - rx} ${y + lid * 4}C${x - rx} ${y + ry * 1.2 + lid * 5} ${x + rx} ${y + ry * 1.2 + lid * 5} ${x + rx} ${y + lid * 4}`), 2, '#7a4b52');
    line(g, P(`M${x - rx - 1} ${y + lid * 4 + 1}C${x - rx} ${y - ry * 1.25} ${x + rx} ${y - ry * 1.25} ${x + rx + 1} ${y + lid * 4 + 1}`), 4.6);
    if (who.lash) line(g, P(`M${x + s * rx} ${y + lid * 4 - 2}L${x + s * (rx + 5.5 * who.lash)} ${y + lid * 4 - 7 * who.lash}`), 3.6);
  }
}
function brows(g, who, f) {
  const [thick, color = null] = who.brow; const y = 97 - 25 * Math.max(.92, who.eye) + f.browY * 5; const gap = who.cat ? 23 : 20; g.lineCap = 'round';
  for (const s of [-1, 1]) { const x = 100 + s * gap; const inner = y + f.browTilt * 6.5; const outer = y - f.browTilt * 4 + 1.5; const p = P(`M${x - s * 10} ${inner}Q${x + s * 2} ${Math.min(inner, outer) - 4} ${x + s * 12} ${outer}`);
    if (color && thick > 6) { line(g, p, thick + 4); line(g, p, thick, color); } else line(g, p, thick, color ?? INK); }
}
function nose(g, who) {
  const c = SKIN[who.skin][1]; g.lineCap = 'round';
  if (who.nose === 'cat') { cel(g, P('M92 110Q100 106 108 110Q106 118 100 119Q94 118 92 110Z'), '#e8705a', '#b8473f', { line: 3, dx: 2, dy: 2 }); return; }
  if (who.nose === 'big') { const p = P('M92 104C86 112 88 121 100 121S114 112 108 104'); flat(g, p, SKIN[who.skin][2]); flat(g, P('M100 121C110 121 113 112 108 104C109 112 106 117 96 120Z'), c); line(g, P('M91 111C88 118 92 121 100 121S112 118 109 111'), 3.4); return; }
  if (who.nose === 'long') { line(g, P('M102 98Q109 110 105 114Q101 117 96 114'), 3.4); return; }
  if (who.nose === 'fine') { line(g, P('M101 108Q106 113 100 115'), 3); return; }
  line(g, P('M94 111Q100 117 106 111'), 3.6);
}
function mouth(g, who, f) {
  const y = 127 + (who.mouthY ?? 0) + (who.nose === 'big' ? 2 : 0); const w = f.mw; const c = f.curve; const o = Math.max(0, f.mo); const L = 100 - w; const R = 100 + w; const lk = -c * 5; const rk = -c * 5 - f.skew * 5; g.lineCap = g.lineJoin = 'round';
  if (who.cat && o < .12) { line(g, P(`M${100 - w * .9} ${y - 5 - c * 3}Q${100 - w * .45} ${y + 3 + c * 3} 100 ${y - 5}Q${100 + w * .45} ${y + 3 + c * 3} ${100 + w * .9} ${y - 5 - c * 3}M100 ${y - 5}V${y - 9}`), 3.8); return; }
  if (o < .12) { const p = P(`M${L} ${y + lk}Q100 ${y + c * 7.5} ${R} ${y + rk}`); if (who.lips) { line(g, p, 7.4); line(g, P(`M${L + 3} ${y + lk * .8}Q100 ${y + c * 7.5} ${R - 3} ${y + rk * .8}`), 3.6, who.lips); } else line(g, p, 4.4); return; }
  const up = y + lk * .7 - o * 3; const top = y + c * 3 - o * 6; const low = y + o * 23 + c * 4; const p = P(`M${L} ${up}Q100 ${top} ${R} ${y + rk * .7 - o * 3}C${R + 1} ${low - 2} ${100 + w * .5} ${low} 100 ${low}S${L - 1} ${low - 2} ${L} ${up}Z`);
  flat(g, p, '#7a1f33'); g.save(); g.clip(p); dot(g, 100, low + 1, w * .72, '#f0707a', o * 9.5); if (f.teeth > .5) { flat(g, P(`M${L - 2} ${up - 8}H${R + 2}V${y + c * 1.5 - o * 1 + 3}Q100 ${y + c * 6 - o + 3} ${L - 2} ${y + c * 1.5 - o + 3}Z`), WHITE); if (who.gap) flat(g, P(`M101 ${y - 12}h7v22h-7z`), '#7a1f33'); } g.restore();
  line(g, p, who.lips ? 6.6 : 4.4); if (who.lips) line(g, p, 2.8, who.lips);
}
function glasses(g, kind) {
  const lens = (s) => (kind === 'round' ? ball(100 + s * 21, 98, 18.5) : P(`M${100 + s * 21 - 19} 86Q${100 + s * 21} 81 ${100 + s * 21 + 19} 86L${100 + s * 21 + 16} 109Q${100 + s * 21} 115 ${100 + s * 21 - 16} 109Z`));
  for (const s of [-1, 1]) { const l = lens(s); g.save(); g.clip(l); g.globalAlpha = .28; flat(g, P(`M${100 + s * 21 - 16} 116L${100 + s * 21} 78H${100 + s * 21 + 9}L${100 + s * 21 - 7} 116Z`), WHITE); g.restore(); if (kind === 'round') { line(g, l, 5.4); line(g, l, 2.2, '#f0c050'); } else line(g, l, 5.6); }
  line(g, P('M96 95Q100 91 104 95'), 4.4);
}
function effects(g, f, t) {
  g.lineCap = g.lineJoin = 'round';
  if (f.sweat > .05) { const k = (t * .7) % 1; g.globalAlpha = f.sweat * (k > .8 ? (1 - k) * 5 : 1); cel(g, P(`M150 ${50 + k * 20}c8 11 10 15 10 20a10 10 0 0 1 -20 0c0 -5 2 -9 10 -20z`), '#8fdcff', '#4a9fdd', { light: '#e3f8ff', dx: 3, dy: 3, line: 3.8 }); g.globalAlpha = 1; }
  if (f.anger > .05) { const s = f.anger * (1 + .1 * Math.sin(t * 9)); g.save(); g.translate(152, 44); g.scale(s, s); const v = P('M-5 -15Q-4 -5 -15 -5M5 -15Q4 -5 15 -5M-5 15Q-4 5 -15 5M5 15Q4 5 15 5'); line(g, v, 9.5); line(g, v, 4.8, '#f0463c'); g.restore(); }
  if (f.stars > .05) for (const [x, y, r, p] of [[24, 60, 15, 0], [176, 48, 18, 2], [168, 110, 10, 4]]) { const s = r * f.stars * (.78 + .22 * Math.sin(t * 6 + p)); const q = s * .26; cel(g, P(`M${x} ${y - s}Q${x + q * .6} ${y - q * .6} ${x + s} ${y}Q${x + q * .6} ${y + q * .6} ${x} ${y + s}Q${x - q * .6} ${y + q * .6} ${x - s} ${y}Q${x - q * .6} ${y - q * .6} ${x} ${y - s}Z`), '#ffe04f', '#f5a623', { line: 3.8, dx: 3, dy: 3 }); }
  if (f.shock > .05) { g.globalAlpha = f.shock; for (const a of [-2.5, -2.1, -1.05, -.65]) { const p = P(`M${100 + Math.cos(a) * 80} ${92 + Math.sin(a) * 80}L${100 + Math.cos(a) * 97} ${92 + Math.sin(a) * 97}`); line(g, p, 9.5); line(g, p, 4.6, WHITE); } g.globalAlpha = 1; }
  if (f.sleep > .05) for (let i = 0; i < 2; i++) { const k = (t * .4 + i * .5) % 1; g.save(); g.globalAlpha = f.sleep * Math.min(1, (1 - k) * 3); g.translate(146 + k * 22, 54 - k * 32); g.scale(.6 + k * .6, .6 + k * .6); const z = P('M-9 -9H9L-9 9H9'); line(g, z, 11); line(g, z, 5.4, '#bfe6ff'); g.restore(); }
}

/* Draws one portrait into a 200 x 200 square at the origin of g. f: the numbers of the face; t: seconds. */
export function drawFace(g, name, f, t = 0, { disc = true } = {}) {
  const who = PEOPLE[name]; const skin = SKIN[who.skin]; const hair = tones(HAIR[who.hair]); const x = f.gx * .8;
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  if (disc) { const back = ball(100, 106, 90); cel(g, back, who.bg, who.bg, { line: 0 }); g.save(); g.clip(back); g.globalAlpha = .35; g.fillStyle = WHITE; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(100, 100); g.arc(100, 100, 130, i * TAU / 12, (i + .5) * TAU / 12); g.fill(); } g.restore(); line(g, back, 6);
    g.save(); const mask = P('M-20 -40H220V106H190A90 90 0 0 1 10 106H-20Z'); g.clip(mask); }
  g.save(); g.translate(0, -Math.max(0, f.lift) * .3); who.clothes(g, skin); g.restore();
  g.save(); g.translate(100, 150 - f.lift); g.rotate(f.tilt); g.translate(-100, -150);
  g.save(); g.translate(-x * 2.5, 0); who.back?.(g, hair, skin); g.restore();
  if (!who.cat) { const neck = P('M84 136V158Q100 172 116 158V136Z'); flat(g, neck, skin[1]); line(g, P('M84 140V158Q100 172 116 158V140'), 4.4); mirror(g, (s) => cel(g, ball(100 - who.w - 1 - x * 3 * s, 104, 9, 12), skin[0], skin[1], { light: skin[2], line: 4.6, dx: 3, dy: 3 })); }
  const shape = head(who.w, who.top ?? 36, who.chin, who.jaw); cel(g, shape, skin[0], skin[1], { light: skin[2] });
  if (f.gloom > .05) { g.save(); g.clip(shape); g.globalAlpha = f.gloom * .5; flat(g, P('M30 20H170V84Q100 96 30 84Z'), '#6a6fb0'); g.globalAlpha = 1; g.restore(); }
  who.under?.(g, x);
  g.save(); g.translate(x * 6, f.gy * 1.5);
  const rosy = Math.max(f.blush, who.cheeks ? .45 : 0); if (rosy > .03) { g.globalAlpha = rosy * .75; const cy = 116; for (const s of [-1, 1]) dot(g, 100 + s * (who.w - 13), cy, 10, '#f2705f', 6); g.globalAlpha = 1; }
  if (who.old) { line(g, P('M70 118Q74 124 72 130M130 118Q126 124 128 130'), 2.6 * who.old + .6, skin[1]); line(g, P('M67 108L61 112M133 108L139 112'), 2.4, skin[1]); }
  nose(g, who); mouth(g, who, f); if (who.mole) dot(g, ...who.mole, 2.4, INK); eyes(g, who, f);
  g.restore();
  if (f.tears > .05) { g.save(); g.clip(shape); g.globalAlpha = f.tears; for (const s of [-1, 1]) { const w = 6 + Math.sin(t * 12 + s); flat(g, P(`M${100 + s * 20 - w + x * 6} 104H${100 + s * 20 + w + x * 6}V160H${100 + s * 20 - w + x * 6}Z`), '#9fe0ff'); line(g, P(`M${100 + s * 20 - w + x * 6} 104V160M${100 + s * 20 + w + x * 6} 104V160`), 2.4, '#4a9fdd'); } g.globalAlpha = 1; g.restore(); }
  g.save(); g.translate(x * 3, 0); who.front?.(g, hair, skin); if (f.gloom > .05) { g.globalAlpha = f.gloom; line(g, P('M118 58V78M127 60V84M136 64V80'), 3, '#4a4f92'); g.globalAlpha = 1; } g.restore();
  g.save(); g.translate(x * 6, f.gy * 1.5); if (who.glasses) glasses(g, who.glasses); brows(g, who, f); g.restore();
  who.over?.(g, x); g.restore();
  if (disc) { g.restore(); g.lineWidth = 6; g.strokeStyle = INK; g.beginPath(); g.arc(100, 106, 90, 0, Math.PI); g.stroke(); }
  effects(g, f, t); g.restore();
}

// ---- life ----
const RATE = { open: 24, gx: 9, gy: 9, tilt: 7, lift: 10, happy: 30, tight: 30 }; const ease = (a, b, k) => a + (b - a) * k;
/* One person: set(name) for a lasting expression, react(name, seconds) for a moment, look(x, y) for where the eyes go; step(dt) and draw(g). */
export function createFace(name, seed = Math.random() * 100) {
  let f = { ...REST }; let mood = 'calm'; let now = null; let t = seed; let blink = t + 1 + Math.random() * 3; let glance = [0, 0]; let next = t + 1; let eye = null;
  return {
    set name(v) { name = v; }, get name() { return name; }, set(v) { mood = v; }, react(v, s = 1.6) { now = { v, until: t + s }; }, look(x, y = 0) { eye = x === null ? null : [x, y]; },
    step(dt) {
      t += dt; if (now && t > now.until) now = null; const kind = now?.v ?? mood; const T = { ...REST, ...FACES[kind] };
      if (t > next) { glance = Math.random() < .5 ? [0, 0] : [(Math.random() - .5) * 1.4, (Math.random() - .5) * .6]; next = t + 1 + Math.random() * 2.6; }
      const [ex, ey] = eye ?? glance; if (!FACES[kind].gx) T.gx = ex; if (!FACES[kind].gy) T.gy = ey;
      if (t > blink) { if (t > blink + .13) blink = t + 1.8 + Math.random() * 3.6; else if (T.open > .3) T.open = 0; }
      T.lift += Math.sin(t * 1.9) * 1.1; if (kind === 'win') { T.lift += Math.abs(Math.sin(t * 7)) * 7; T.tilt = Math.sin(t * 3.5) * .07; } if (kind === 'call') T.tilt = Math.sin(t * 24) * .02; if (kind === 'cry') T.lift += Math.sin(t * 15) * 1.2; if (kind === 'shock') T.tilt = Math.sin(t * 40) * .018 * f.shock;
      for (const k in T) f[k] = ease(f[k], T[k], 1 - Math.exp(-dt * (RATE[k] ?? 13)));
    },
    // Straight to the lasting expression, with nothing on the way: for the first picture, and for people who want no motion.
    settle() { f = { ...REST, ...FACES[mood] }; if (eye && !FACES[mood].gx) [f.gx] = eye; if (eye && !FACES[mood].gy) [, f.gy] = eye; },
    draw(g, options) { drawFace(g, name, f, t, options); }
  };
}
