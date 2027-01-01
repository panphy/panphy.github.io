// Sheets of paper that bend: each is a fine mesh carrying a printed page, seen from the front straight on and a little from below, like the painted pad.
const VS = `attribute vec2 a; uniform vec2 size, at, stage, move, lean; uniform float bend, rest, t, wind, turn, shade; varying vec2 uv; varying float lit; varying float back;
vec3 sheet(vec2 q){ float H = size.y; float s = q.y; float k = bend * .5; float y = abs(k) < .001 ? s : sin(k * s * 2.) / (k * 2.); float z = abs(k) < .001 ? 0. : (1. - cos(k * s * 2.)) / (k * 2.);
  float c1 = max(0., 1. - ((1. - q.x) + (1. - s) * 1.24) / .22), c2 = max(0., 1. - (q.x + (1. - s) * 1.24) / .17), c3 = max(0., 1. - (1. - s) / .16);
  float w = rest * (17. * c1 * c1 + 7.5 * c2 * c2 + 3. * c3 * c3);
  float p = pow(s, 1.7); w += wind * p * (7. * sin(t * 8.3 - s * 5.2 + q.x * 1.7) + 4.5 * sin(t * 13.1 - s * 7.5 - q.x * 3.6) + 3.4 * sin(t * 5.1 + q.x * 5.5) * q.x);
  return vec3(q.x * size.x, y * H, z * H + w); }
void main(){ float e = .012; vec3 p = sheet(a), dx = sheet(a + vec2(e, 0.)) - sheet(a - vec2(e, 0.)), dy = sheet(a + vec2(0., e)) - sheet(a - vec2(0., e)); vec3 n = normalize(cross(dx, dy)); back = n.z;
  vec3 L = normalize(vec3(-.42, -.60, .95)); lit = dot(n, L) / L.z;
  vec2 q = p.xy + vec2((p.x - size.x * .5) * .0010, -.62) * p.z + shade * vec2(p.z * .36 + 1.2, p.z * 1.05 + 2.5); vec2 m = size * vec2(.5, .35); float c = cos(turn), s = sin(turn); q = mat2(c, s, -s, c) * (q - m) + m + at + move + lean; uv = a; gl_Position = vec4(q.x / stage.x * 2. - 1., 1. - q.y / stage.y * 2., 0., 1.); }`;
const FS = `precision highp float; uniform sampler2D tex; uniform float shade, torn, dark; varying vec2 uv; varying float lit; varying float back;
float h(float x){ return fract(sin(x * 91.7) * 4375.5); } float n(float x){ float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.), f * f * (3. - 2. * f)); }
void main(){ float edge = .012 + .014 * n(uv.x * 9.) + .010 * n(uv.x * 37.) + .005 * n(uv.x * 140.); float a = torn > .5 ? smoothstep(edge - .001, edge + .002, uv.y) : 1.;
  if (shade > 0.) { gl_FragColor = vec4(.04, .09, .08, 1.) * a * dark; return; }
  vec3 c = texture2D(tex, uv).rgb; if (back < 0.) c = mix(vec3(.90, .885, .84), texture2D(tex, uv).rgb, .16); float l = clamp(1. + (lit - 1.) * .80, .52, 1.10); if (back < 0.) l = .80;
  if (torn > .5) c = mix(vec3(.985, .98, .95), c, smoothstep(edge + .002, edge + .012, uv.y)); else l *= 1. - .30 * exp(-max(0., uv.y - .052 - .008 * n(uv.x * 14.)) * 42.);
  gl_FragColor = vec4(c * l * mix(vec3(.95, .94, .93), vec3(1.), smoothstep(.75, 1., l)) , 1.) * a; }`;
export function paper(canvas) { // null when the browser has no WebGL 2
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return null; const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); const P = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(P, o); } gl.linkProgram(P); gl.useProgram(P);
  const NX = 36; const NY = 60; const v = []; const ix = []; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) v.push(i / NX, j / NY); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const o = j * (NX + 1) + i; ix.push(o, o + 1, o + NX + 1, o + 1, o + NX + 2, o + NX + 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); const A = gl.getAttribLocation(P, 'a'); gl.enableVertexAttribArray(A); gl.vertexAttribPointer(A, 2, gl.FLOAT, false, 0, 0);
  const U = new Proxy({}, { get: (o, k) => (o[k] ??= gl.getUniformLocation(P, k)) }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    load(image, tex = gl.createTexture()) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.generateMipmap(gl.TEXTURE_2D); return tex; },
    drop(tex) { gl.deleteTexture(tex); },
    stage(w, h) { gl.uniform2f(U.stage, w, h); }, // the size of the canvas in the units that draw() takes
    clear() { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); },
    draw(tex, { x, y, w, h, bend = 0, rest = 1, t = 0, wind = 0, turn = 0, move = [0, 0], torn = false, shadow = 1 }) {
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform2f(U.size, w, h); gl.uniform2f(U.at, x, y); gl.uniform2f(U.move, ...move); gl.uniform1f(U.bend, bend); gl.uniform1f(U.rest, rest); gl.uniform1f(U.t, t); gl.uniform1f(U.wind, wind); gl.uniform1f(U.turn, turn); gl.uniform1f(U.torn, torn ? 1 : 0);
      if (shadow) for (let i = 0; i < 7; i++) { gl.uniform1f(U.shade, .55 + i * .15); gl.uniform1f(U.dark, .062 * shadow); gl.uniform2f(U.lean, Math.cos(i * 2.4) * 1.6, Math.sin(i * 2.4) * 1.6); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0); }
      gl.uniform1f(U.shade, 0); gl.uniform2f(U.lean, 0, 0); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0);
    }
  };
}
