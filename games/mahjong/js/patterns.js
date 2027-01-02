// What the tables and the tiles are made of, drawn by the shaders of table3d.js: flat shapes with hard edges, like everything else.
// cloth: 1 a checked plastic tablecloth, 2 terrazzo, 3 green felt in a wooden frame, 4 old planks. make: a place in MAKES.
export const SHAPES = /* glsl */`
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 71.7)); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
  float cloud(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 19.) * .15; }
  float cut(float d) { float e = fwidth(d) * .75 + 1e-7; return 1. - smoothstep(-e, e, d); } // 1 inside, where d is below 0
  float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
  vec2 turned(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x + s * p.y, c * p.y - s * p.x); }`;
export const CLOTHS = /* glsl */`
  float edge1(float d, float e) { return 1. - smoothstep(-e, e, d); } // as cut, where a pattern jumps from cell to cell and fwidth cannot follow
  vec3 checked(vec2 p) {
    float e = length(fwidth(p)) * .55;
    vec3 c = vec3(.952, .955, .942); const float S = .058; vec2 g = p / S + .5, i = floor(g), f = fract(g) - .5;
    float x = edge1((abs(f.x) - .25) * S, e), y = edge1((abs(f.y) - .25) * S, e);
    c = mix(c, vec3(.690, .845, .795), max(x, y) * .42); c = mix(c, vec3(.500, .735, .690), x * y * .34);
    float thin = max(edge1((abs(abs(f.x) - .33) - .012) * S, e), edge1((abs(abs(f.y) - .33) - .012) * S, e)); c = mix(c, vec3(.93, .73, .62), thin * .28);
    // A small flower in every other white square, each turned its own way.
    vec2 h = p / S, j = floor(h), q = (fract(h) - .5) * S;
    if (mod(j.x + 2. * j.y, 4.) < .5) {
      q = turned(q, hash(j) * 6.28); float a = atan(q.y, q.x), r = length(q); bool yellow = hash(j + 9.) > .5;
      vec2 l = vec2(abs(q.x) - .0068, q.y + .0062); c = mix(c, vec3(.40, .62, .47), edge1((length(turned(l, .7) / vec2(1., .42)) - .0040) * .5, e));
      c = mix(c, yellow ? vec3(.95, .74, .36) : vec3(.90, .50, .47), edge1(r - .0062 * (.78 + .22 * cos(a * 5.)), e)); c = mix(c, yellow ? vec3(.80, .45, .25) : vec3(.98, .90, .62), edge1(r - .0019, e));
    }
    return c;
  }
  vec3 terrazzo(vec2 p) {
    float e = length(fwidth(p)) * .55;
    vec3 c = vec3(.850, .862, .848);
    for (int layer = 0; layer < 2; layer++) {
      float S = layer == 0 ? .0085 : .021; vec2 g = p / S + float(layer) * 17.3, i = floor(g);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 k = i + vec2(x, y); float pick = hash(k + 3.); if (pick > (layer == 0 ? .26 : .40)) continue;
        vec2 q = turned(g - k - .25 - .5 * hash2(k), pick * 40.); float w = .16 + .15 * hash(k + 5.), n = 1.25 + 1.1 * hash(k + 11.);
        float d = max(max(abs(q.x) * n * .8 + q.y * .35, abs(q.y) + q.x * .30), abs(q.x * .7 - q.y * .7) * 1.12) - w; float hue = hash(k + 23.);
        vec3 chip = hue < .28 ? vec3(.965, .968, .955) : hue < .50 ? vec3(.690, .710, .705) : hue < .72 ? vec3(.525, .665, .575) : hue < .88 ? vec3(.800, .545, .430) : vec3(.420, .470, .455);
        c = mix(c, chip, edge1(d * S, e) * (layer == 0 ? .50 : .62));
      }
    }
    vec2 b = abs(p - vec2(0., .04)); // brass strips let into the floor of the table
    float strip = min(abs(b.x - .345), abs(b.y - .150)); c = mix(c, vec3(.72, .62, .42), cut(strip - .0016)); return c;
  }
  vec3 timber(vec2 p, vec3 base, float seed) { // the grain runs along x
    float g = cloud(vec2(p.x * 7. + seed * 13., p.y * 95. + seed * 31.)) + .30 * noise(vec2(p.x * 3. + seed, p.y * 22.));
    float rings = abs(fract(g * 5.) - .5); vec3 c = base * (.965 + .07 * hash(vec2(seed, 4.)));
    c = mix(c, base * .86, cut(rings - .085) * .75); c = mix(c, base * 1.07, cut(.36 - rings) * .5); return c;
  }
  vec3 felt(vec2 p) {
    p.y -= deep * .5; float far = .178 + deep * .5, d = box(p - vec2(0., .025), vec2(.352, far), .020); // deeper on a taller screen
    vec3 green = vec3(.180, .520, .400) * (1. + .05 * (step(.62, cloud(p * 60.)) - step(cloud(p * 60. + 40.), .36)));
    green = mix(green, vec3(.140, .425, .335), cut(abs(d + .014) - .0011)); // the seam
    vec2 q = p - vec2(0., .025); bool upright = abs(q.x) - .352 > abs(q.y) - far;
    vec3 wood = timber(upright ? q.yx : q, vec3(.500, .300, .215), upright ? 2. + step(0., q.x) : step(0., q.y));
    wood = mix(wood, vec3(.40, .19, .10), cut(abs((abs(q.x) - .352) - (abs(q.y) - far)) * .7 - .0008)); // mitered corners
    wood = mix(wood, vec3(.690, .465, .345), cut(abs(d - .006) - .0014)); wood = mix(wood, vec3(.33, .15, .08), cut(d - .0028));
    return mix(wood, green, cut(d));
  }
  vec3 planks(vec2 p) {
    const float W = .083; float g = (p.y + .012) / W, i = floor(g), f = (fract(g) - .5) * W; float seed = hash(vec2(i, 8.)) * 10.;
    vec3 c = timber(vec2(p.x, f), mix(vec3(.690, .610, .560), vec3(.625, .555, .520), hash(vec2(i, 2.))), seed);
    vec2 k = vec2(p.x - (hash(vec2(i, 6.)) - .5) * .6, f - .012); float r = length(k * vec2(.55, 1.)); // a knot in each
    c = mix(c, vec3(.54, .44, .39), cut(r - .0085)); c = mix(c, vec3(.42, .29, .23), cut(r - .0045)); c = mix(c, vec3(.54, .44, .39), cut(abs(r - .0125) - .0008));
    float worn = cloud(p * vec2(9., 26.) + 50.); c = mix(c, vec3(.62, .72, .68), step(.66, worn) * .55); // what is left of the old paint
    c = mix(c, vec3(.30, .20, .18), edge1(W * .5 - .0017 - abs(f), length(fwidth(p)) * .55));
    vec2 nail = vec2(abs(p.x) - .372, abs(f) - .024); return mix(c, vec3(.36, .33, .34), edge1(length(nail) - .0030, length(fwidth(p)) * .55));
  }
  // The store's counter: little square glass tiles, pale blue with white, and here and there a pink or a deeper blue one.
  vec3 mosaic(vec2 p) {
    float e = length(fwidth(p)) * .55; const float S = .0165; vec2 g = p / S, i = floor(g), q = (fract(g) - .5) * S; float pick = hash(i + 3.), tone = hash(i + 31.);
    vec3 c = pick < .50 ? vec3(.660, .815, .890) : pick < .80 ? vec3(.800, .895, .930) : pick < .935 ? vec3(.925, .950, .945) : pick < .972 ? vec3(.905, .640, .665) : vec3(.420, .640, .780);
    c *= .975 + .05 * tone; vec2 b = abs(q) - S * .5 + .0011; float d = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .0006;
    c = mix(c, c * 1.06 + .02, edge1(max(d + .0032, -(q.x + q.y) - .0005), e) * step(.72, tone));
    return mix(vec3(.560, .680, .735), c, edge1(d, e));
  }
  // The food stall's folding table: painted sheet iron, chipped, in the light of two neon signs.
  vec3 iron(vec2 p) {
    float e = length(fwidth(p)) * .55; p.y -= deep * .5; float far = .190 + deep * .5; vec2 q = p - vec2(0., .025);
    vec3 c = vec3(.235, .300, .470) * (1. + .05 * (step(.60, cloud(p * vec2(9., 5.))) - step(cloud(p * vec2(9., 5.) + 30.), .36)));
    vec2 k = turned(q, .46); float wob = .006 * sin(k.x * 38.) + .004 * sin(k.x * 91. + 1.);
    c = mix(c, vec3(.640, .330, .560), cut(abs(k.y - .135 + wob) - .030) * .50); c = mix(c, vec3(.860, .450, .640), cut(abs(k.y - .135 + wob) - .0125) * .45);
    c = mix(c, vec3(.200, .520, .640), cut(abs(k.y + .120 - wob) - .034) * .50); c = mix(c, vec3(.330, .740, .800), cut(abs(k.y + .120 - wob) - .0135) * .42);
    float d = box(q, vec2(.372, far), .030); float worn = cloud(p * 46. + 9.);
    c = mix(c, vec3(.150, .190, .330), cut(abs(d + .012) - .0016)); c = mix(c, vec3(.330, .410, .590), cut(abs(d + .0155) - .0011));
    c = mix(c, vec3(.690, .720, .760), step(.735 + smoothstep(0., .10, -d) * .07, worn)); c = mix(c, vec3(.450, .300, .300), step(.765 + smoothstep(0., .10, -d) * .07, worn));
    return mix(vec3(.140, .130, .235), c, cut(d));
  }
  vec3 tabletop(int cloth, vec2 p) {
    if (cloth == 5) return mosaic(p); if (cloth == 6) return iron(p);
    if (cloth == 1) return checked(p); if (cloth == 2) return terrazzo(p); if (cloth == 3) return felt(p); return planks(p);
  }`;
export const BODY = /* glsl */`
  // One tile: p in meters from its middle, z toward the face, n its own normal, ink the painted face over white.
  vec3 body(int make, vec3 p, vec3 n, vec3 ink) {
    vec3 a = abs(n); bool top = p.z > .0105, under = p.z < -.0105, end = a.y > a.x && !under; vec2 q = top || under ? p.xy : a.x > a.y ? p.yz : p.xz;
    float x = a.x > a.y && !under ? p.z + .02 : p.x; float split = make == 1 ? -.0030 : make == 3 ? -.0020 : -.0028;
    float back = 1. - smoothstep(-fwidth(p.z), fwidth(p.z), p.z - split); vec3 front = vec3(.985, .985, .975), rear;
    if (make == 1) { // bone on bamboo: fine straight grain, and dots where it is cut across
      front = mix(front, vec3(.925, .895, .820), step(noise(q * vec2(1000., 170.)), .12) * .55); rear = vec3(.880, .690, .400);
      if (end) { vec2 g = p.xz * 760., i = floor(g); rear = mix(rear, vec3(.660, .440, .200), step(length(fract(g) - .5 - .5 * (hash2(i) - .5)), .25)); }
      else { float s = noise(vec2(x * 1500., p.y * 9.)), w = noise(vec2(x * 520. + 9., p.y * 5.)); rear = mix(rear, vec3(.790, .575, .290), step(.56, w)); rear = mix(rear, vec3(.660, .440, .200), step(.80, s) * .75); rear = mix(rear, vec3(.968, .759, .440), step(s, .16)); }
    } else if (make == 2) rear = vec3(.440, .725, .860);
    else if (make == 3) {
      float g = cloud(vec2(x * 210., p.y * 20.)) + .18 * noise(vec2(x * 90., p.y * 60.)), rings = abs(fract(g * 4.) - .5);
      rear = vec3(.520, .190, .125); rear = mix(rear, vec3(.330, .095, .075), cut(rings - .11)); rear = mix(rear, vec3(.650, .285, .180), cut(.38 - rings));
    } else if (make == 4) {
      float w = fract(cloud(q * vec2(60., 38.) + 5.) * 2.2 + p.y * 9.);
      rear = vec3(.880, .915, .905); rear = mix(rear, vec3(.930, .885, .900), step(.66, w)); rear = mix(rear, vec3(.800, .890, .905), step(w, .24)); rear = mix(rear, vec3(.965, .970, .940), step(abs(w - .45), .06));
    } else if (make == 5) rear = vec3(.945, .560, .165);
    else { front = vec3(.965, .933, .855); rear = vec3(.122, .490, .337); }
    if (top) front = clamp(ink * front / vec3(.965, .933, .855), 0., 1.);
    return mix(front, rear, back);
  }`;
export const MAKES = ['classic', 'bamboo', 'sky', 'rosewood', 'pearl', 'orange'];
// What is painted on the faces: each but the first has its own pictures, ../img/tiles-<front>.webp and, in English, tiles-<front>-en.webp.
export const FRONTS = ['print', 'brush', 'city', 'food'];
