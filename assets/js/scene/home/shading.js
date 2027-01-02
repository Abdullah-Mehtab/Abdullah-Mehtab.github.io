// ABOUTME: The sky's colour and the patterns of the surfaces (boards, bricks, tiles, weave), written once for everything drawn on the page.
export const SKY = /* glsl */`
uniform vec2 uWindow;
uniform vec3 uSkyHigh;
uniform vec3 uSkyLow;
uniform vec3 uSkyGlow;
uniform float uHorizon;
uniform float uTall;
// uHorizon and uTall: where the ground meets the sky and how many metres the window shows, so that the sky stays with the house.
vec3 skyAt(vec2 dot) {
  float up = (dot.y / uWindow.y - uHorizon) * uTall;
  float high = smoothstep(-1.0, 17.0, up);
  vec3 sky = mix(uSkyLow, uSkyHigh, high);
  float glow = exp(-max(up, 0.0) * 0.32) * smoothstep(-3.0, 0.5, up);
  return sky + uSkyGlow * glow;
}`;

// The patterns of the surfaces: a cell that repeats (a brick, a board, a tile), the joint round it, and up to two kinds of cloud over all of it. Written as numbers, so that one sum draws them all: each as a piece of code of its own would cost a third of
// what the whole house costs, and half a second when the page opens (measured 2026-12-28). In metres, and in parts of the surface's own colour.
// cell: how large. joint: how wide, in cells, how strong it is, and its colour: so much of the surface's own, and so much light. shift: every other row begins so much further on. fall: every column begins somewhere else, up to so far.
// tone: how bright a cell is, from the first up to both together. even: at a distance all cells look alike. seed: which cell gets which tone.
// cloud, fine: how often it changes to a metre, across and up, and how much. fades: how often to a metre it counts as changing where the screen cannot show it any more, and rest what is left of it there.
// warp: the clouds push the fine ones about. along: every cell has its own.
const PLAIN = { cell: [1, 1], joint: [0, 0, 0, 0, 0], shift: 0, fall: 0, tone: [1, 0], even: false, seed: 0, cloud: [0, 0, 0], fine: [0, 0, 0], fades: [0, 0], rest: 0, warp: 0, along: 0 };
const SURFACES = {
  none: {}, terrazzo: {}, rug: {}, quilt: {}, weave: {},          // the last four are drawn by a few lines of their own
  plaster: { tone: [0.965, 0], cloud: [1.7, 1.7, 0.0725], fine: [23, 23, 0.0207], fades: [23, 23] },
  brick: { cell: [0.245, 0.083], joint: [0.05, 0.13, 0.55, 1.28, 0.03], shift: 0.5, tone: [0.84, 0.3], even: true, seed: 3 },
  concrete: { tone: [0.93, 0], cloud: [1.1, 1.1, 0.129], fine: [9, 9, 0.0538] },
  planks: { cell: [0.135, 1.35], joint: [0.035, 0.004, 0.55, 0, 0], fall: 3, tone: [0.86, 0.26], fine: [90, 3, 0.0808], fades: [90, 0], along: 40 },
  tiles: { cell: [0.42, 0.42], joint: [0.022, 0.022, 0.3, 0, 0], tone: [0.95, 0.09], cloud: [7, 7, 0.0302] },
  rooftiles: { cell: [0.3, 0.15], joint: [0.04, 0.08, 0.32, 0, 0], shift: 0.5, tone: [0.86, 0.28] },
  walltiles: { cell: [0.115, 0.115], joint: [0.06, 0.06, 0.5, 0, 0.85], tone: [0.92, 0.16] },
  grain: { tone: [0.88, 0], cloud: [3, 46, 0.15], fine: [7, 120, 0.1], fades: [120, 120] },
  // The thin flat bricks that Lahore was built of, laid in light mortar.
  smallbrick: { cell: [0.17, 0.052], joint: [0.05, 0.17, 0.5, 1.3, 0.02], shift: 0.5, tone: [0.6536, 0.4128], even: true, seed: 5, cloud: [0.7, 0.7, 0.1628], fine: [2.6, 2.6, 0.1628] },
  bark: { tone: [0.62, 0], cloud: [3, 3, 0], fine: [26, 3.4, 1.2258], fades: [14, 14], rest: 0.5, warp: 3 }
};
export const PATTERNS = Object.keys(SURFACES), ROWS = 6;
// The numbers in the order in which surface() below reads them, four to a row. The shader has them as uPattern.
export const patternRows = () => PATTERNS.flatMap((name) => { const s = { ...PLAIN, ...SURFACES[name] }, [wide, high, strong, own, light] = s.joint; return [[...s.cell, wide, high], [s.shift, s.fall, strong, s.seed], [own, light, s.even ? 0 : 1, s.rest], [...s.tone, s.cloud[2], s.fine[2]], [s.cloud[0], s.cloud[1], s.fine[0], s.fine[1]], [s.warp, s.along, ...s.fades]]; });
const kindOf = (name) => PATTERNS.indexOf(name);

export const SURFACE = /* glsl */`
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// A joint of the given width between cells of size one, gone to its average before it gets finer than the screen's dots. w: how far it is from one of those to the next, in cells.
float joint(vec2 p, vec2 wide, vec2 w) {
  vec2 d = abs(fract(p - 0.5) - 0.5);
  vec2 line = 1.0 - smoothstep(wide * 0.5 - w * 0.5, wide * 0.5 + w * 0.5, d);
  vec2 far = smoothstep(0.25, 0.7, w);
  line = mix(line, wide, far);
  return max(line.x, line.y);
}
// 1 for a pattern that the screen can show, 0 for one that is finer than its dots.
float calm(vec2 w) { return 1.0 - smoothstep(0.2, 0.75, max(w.x, w.y)); }
vec3 surface(vec3 colour, int kind, vec3 at, vec3 normal) {
  vec3 n = abs(normal), far = fwidth(at); if (kind == 0) return colour;
  vec2 p = n.y > 0.6 ? at.xz : n.x > n.z ? at.zy : at.xy, w = n.y > 0.6 ? far.xz : n.x > n.z ? far.zy : far.xy;
  int i = kind * ${ROWS}; vec4 cell = uPattern[i], lay = uPattern[i + 1], cut = uPattern[i + 2], much = uPattern[i + 3], often = uPattern[i + 4], more = uPattern[i + 5];
  // Each surface works out only what it has.
  float tone = 0.5, one = 0.0, cloud = 0.0, fine = 0.0, seam = 0.0;
  if (lay.z > 0.0) { vec2 q = p / cell.xy, v = w / cell.xy; q.x += mod(floor(q.y), 2.0) * lay.x; q.y += hash(vec2(floor(q.x), 7.0)) * lay.y; one = hash(floor(q) + lay.w); tone = mix(0.5, one, max(calm(v), cut.z)); seam = joint(q, cell.zw, v) * lay.z; }
  if (often.x > 0.0) cloud = noise(p * often.xy);
  if (much.w > 0.0) fine = mix(cut.w, noise(p * often.zw + vec2(more.x * cloud, more.y * one)), calm(w * more.zw));
  vec3 made = mix(colour * (much.x + much.y * tone) * (1.0 + much.z * cloud + much.w * fine), colour * cut.x + cut.y, seam);
  if (kind == ${kindOf("terrazzo")}) {
    vec2 q = p * 34.0; vec2 c = floor(q); float s = hash(c); float r = length(fract(q) - 0.3 - 0.4 * vec2(hash(c + 9.0), hash(c + 17.0)));
    float chip = (1.0 - smoothstep(0.18, 0.3, r)) * step(0.45, s) * calm(w * 34.0);
    made = mix(colour * (0.98 + 0.05 * noise(p * 2.0)), s > 0.8 ? colour * 0.62 : colour * 1.24, chip * 0.75);
  } else if (kind == ${kindOf("rug")}) {
    vec2 q = p / vec2(0.26, 0.2); vec2 f = abs(fract(q) - 0.5); float d = f.x + f.y; vec2 v = w / vec2(0.26, 0.2); float o = v.x + v.y;
    float ring = smoothstep(0.30 - o, 0.30 + o, d) * (1.0 - smoothstep(0.38 - o, 0.38 + o, d)); float heart = 1.0 - smoothstep(0.12 - o, 0.12 + o, d);
    float k = calm(v * 2.0); made = mix(mix(colour, vec3(0.80, 0.66, 0.42), ring * 0.7 * k), vec3(0.10, 0.13, 0.22), heart * 0.8 * k) * (0.92 + 0.12 * noise(p * vec2(160.0, 12.0)) * calm(w * 160.0));
  } else if (kind == ${kindOf("quilt")}) {
    vec2 q = p / 0.17; vec2 c = floor(q); float s = hash(c); vec2 f = fract(q); float half_ = smoothstep(-0.02, 0.02, s > 0.5 ? f.x - f.y : f.x + f.y - 1.0);
    vec3 a = colour * (0.75 + 0.5 * hash(c + 2.0)), b = mix(vec3(0.72, 0.68, 0.58), colour * 1.5, hash(c + 5.0)); float m = joint(q, vec2(0.03), w / 0.17); made = mix(a, b, half_ * 0.8 * calm(w / 0.17)) * (1.0 - 0.22 * m);
  } else if (kind == ${kindOf("weave")}) made = colour * (0.97 + 0.06 * sin(p.x * 376.8) * sin(p.y * 376.8) * calm(w * 120.0) + 0.05 * noise(p * 5.0));
  return made;
}`;

// While the game takes the page's place (play/whole.js) both stand in the same picture, and each dot of it shows one of them. uComes: how much of the game is there, 0 to 1, and how much of its road beyond the middle. uGoes: 1 for what belongs to the page.
export const MIDDLE = 6.5;          // where the middle of the road is
export const HANDOVER = /* glsl */`
uniform vec2 uComes; uniform float uGoes;
float dotOf(vec2 at) { return fract(52.9829189 * fract(dot(at, vec2(0.06711056, 0.00583715)))); }
bool isAway(float one, float comes) { return (comes > one) == (uGoes > 0.5); }`;

// Cassie stands in the light: what she keeps of the lamps (x) and of the sun (y), and how dark it is right under her (z). coat.js takes the two pictures of her
// that this reads, one from the lamp and one from under the floor, so the shadow lies on whatever she sits on: a desk, a bonnet, steps.
export const UNDER_CASSIE = /* glsl */`
uniform sampler2D uCatShade; uniform mat4 uCatShadeFrom; uniform sampler2D uCatUnder; uniform mat4 uCatUnderFrom;
uniform vec4 uCatSpot; uniform vec4 uCatDeep; uniform vec2 uCatKey;
vec2 spread(int i, float count) { float a = float(i) * 2.399963; return sqrt((float(i) + 0.5) / count) * vec2(cos(a), sin(a)); }
#ifdef PLAYED
// While she is played she stands on tyres, on stairs and on the tops of walls, and flies: whatever is under her keeps less light, however far down it is. uCatOver: which way she faces (cosine and sine), the lowest floor under her, and how dark it is straight under her.
uniform vec4 uCatOver;
vec3 underCassie(vec3 at) {
  vec3 off = at - uCatSpot.xyz; float aside = length(off.xz); if (aside > 1.25 || off.y > 1.05 || at.y < uCatOver.z - 0.45) return vec3(1.0);
  // Nothing of it goes through the floor she is over, onto what lies under a table or a roof. Upwards it ends over her paws when she stands against something.
  float there = smoothstep(1.25, 0.90, aside) * smoothstep(1.05, 0.85, off.y) * smoothstep(uCatOver.z - 0.45, uCatOver.z - 0.15, at.y), kept = 0.0, near = 0.0, many = 0.0; vec3 p = (uCatShadeFrom * vec4(at, 1.0)).xyz * 0.5 + 0.5;
  // Where the lamp's picture shows nothing of her it is 1, and a place that lies further away than the picture reaches is more than that: no shadow there.
  if (uCatKey.x + uCatKey.y > 0.01) for (int i = 0; i < 10; i++) { float her = textureLod(uCatShade, p.xy + spread(i, 10.0) * 0.07 / uCatDeep.y, 0.0).r, gap = (p.z - her) * uCatDeep.x; if (her < 1.0 && gap > 0.005) { near += gap; many += 1.0; } }
  if (many > 0.0) { float soft = clamp(near / many * 0.16, 0.006, 0.11) / uCatDeep.y; for (int i = 0; i < 26; i++) { float her = textureLod(uCatShade, p.xy + spread(i, 26.0) * soft, 0.0).r; if (her < 1.0) kept += smoothstep(0.002, 0.010, (p.z - her) * uCatDeep.x); } kept *= mix(1.0, 0.55, smoothstep(0.05, 0.60, near / many)) * exp(-max(near / many - 0.60, 0.0) / 0.80) / 26.0; }
  // Where she touches it and under her belly, from the picture taken from below. What she stands beside is not under her: there the picture shows her lower than the place itself. Where it shows nothing of her it is 1 as well, and it ends not far over her head.
  float touch = 0.0, over = 0.0; vec3 q = (uCatUnderFrom * vec4(at, 1.0)).xyz * 0.5 + 0.5; if (off.y > -0.60) for (int i = 0; i < 14; i++) {
    vec2 s = spread(i, 14.0); float her = textureLod(uCatUnder, q.xy + s * (0.25 + 0.75 * length(s)) * 0.046 / uCatDeep.w, 0.0).r, gap = (her - q.z) * uCatDeep.z; if (her < 1.0 && gap > -0.03) touch += exp(-max(gap, 0.0) / 0.020);
    her = textureLod(uCatUnder, q.xy + s * 0.19 / uCatDeep.w, 0.0).r; gap = (her - q.z) * uCatDeep.z; if (her < 1.0 && gap > -0.03) over += exp(-max(gap, 0.0) / 0.15) * (1.0 - 0.45 * dot(s, s));
  }
  // And all of her, softly: the higher she is over a place the wider and the paler. That is what one sees coming when she jumps.
  float high = max(-off.y, 0.0); vec2 lies = vec2(off.x * uCatOver.x - off.z * uCatOver.y, off.x * uCatOver.y + off.z * uCatOver.x) / (vec2(0.33, 0.21) * (1.0 + 0.45 * min(high, 2.0)));
  float under = uCatOver.w * exp(-high / 3.2) * (1.0 - smoothstep(0.08, 1.0, length(lies))) * smoothstep(0.28, 0.04, off.y);
  float held = 1.0 - 0.68 * smoothstep(0.04, 0.46, touch / 14.0) * there; return vec3((1.0 - 0.88 * kept * uCatKey.x * there) * held, (1.0 - kept * uCatKey.y * there) * held, (1.0 - 0.62 * touch / 14.0 * there) * (1.0 - 0.62 * over / 14.0 * there) * (1.0 - under * there));
}
// The other cats in the game (play/shades.js): the same sums with fewer looks, each in the quarter of the two pictures that is its own, and all lengths in its own measure.
uniform sampler2D uKinShade; uniform sampler2D uKinUnder; uniform mat4 uKinShadeFrom[4]; uniform mat4 uKinUnderFrom[4]; uniform vec4 uKinSpot[4]; uniform vec4 uKinDeep[4]; uniform vec4 uKinKey[4];
vec3 underOthers(vec3 at) {
  vec3 light = vec3(1.0); for (int n = 0; n < 4; n++) {
    vec4 spot = uKinSpot[n], deep = uKinDeep[n], key = uKinKey[n]; vec3 off = at - spot.xyz; float aside = length(off.xz), size = key.z; if (spot.w == 0.0 || aside > spot.w || off.y > 1.05 * size || at.y < key.w - 0.45 * size) continue;
    vec2 low = vec2(float(n & 1), float(n >> 1)) * 0.5 + 0.001, top = low + 0.498; float there = smoothstep(spot.w, spot.w * 0.72, aside) * smoothstep(1.05, 0.85, off.y / size) * smoothstep(key.w - 0.45 * size, key.w - 0.15 * size, at.y), kept = 0.0, near = 0.0, many = 0.0, touch = 0.0, over = 0.0; vec3 p = (uKinShadeFrom[n] * vec4(at, 1.0)).xyz * 0.5 + 0.5, q = (uKinUnderFrom[n] * vec4(at, 1.0)).xyz * 0.5 + 0.5;
    if (key.x + key.y > 0.01) for (int i = 0; i < 6; i++) { float its = textureLod(uKinShade, clamp(p.xy + spread(i, 6.0) * 0.035 * size / deep.y, low, top), 0.0).r, gap = (p.z - its) * deep.x; if (its < 1.0 && gap > 0.005 * size) { near += gap; many += 1.0; } }
    if (many > 0.0) { near /= many * size; float soft = clamp(near * 0.16, 0.006, 0.11) * 0.5 * size / deep.y; for (int i = 0; i < 16; i++) { float its = textureLod(uKinShade, clamp(p.xy + spread(i, 16.0) * soft, low, top), 0.0).r; if (its < 1.0) kept += smoothstep(0.002 * size, 0.010 * size, (p.z - its) * deep.x); } kept *= mix(1.0, 0.55, smoothstep(0.05, 0.60, near)) * exp(-max(near - 0.60, 0.0) / 0.80) / 16.0; }
    if (off.y > -0.60 * size) for (int i = 0; i < 10; i++) {
      vec2 s = spread(i, 10.0); float its = textureLod(uKinUnder, clamp(q.xy + s * (0.25 + 0.75 * length(s)) * 0.023 * size / deep.w, low, top), 0.0).r, gap = (its - q.z) * deep.z / size; if (its < 1.0 && gap > -0.03) touch += exp(-max(gap, 0.0) / 0.020);
      its = textureLod(uKinUnder, clamp(q.xy + s * 0.095 * size / deep.w, low, top), 0.0).r; gap = (its - q.z) * deep.z / size; if (its < 1.0 && gap > -0.03) over += exp(-max(gap, 0.0) / 0.15) * (1.0 - 0.45 * dot(s, s));
    }
    float high = max(-off.y, 0.0) / size, under = 0.50 * exp(-high / 3.2) * (1.0 - smoothstep(0.08, 1.0, aside / (0.30 * size * (1.0 + 0.45 * min(high, 2.0))))) * smoothstep(0.28, 0.04, off.y / size), held = 1.0 - 0.68 * smoothstep(0.04, 0.46, touch / 10.0) * there;          // and all of it, softly, as under Cassie
    light *= vec3((1.0 - 0.88 * kept * key.x * there) * held, (1.0 - kept * key.y * there) * held, (1.0 - 0.62 * touch / 10.0 * there) * (1.0 - 0.62 * over / 10.0 * there) * (1.0 - under * there));
  } return light;
}
#else
vec3 underCassie(vec3 at) {
  vec3 off = at - uCatSpot.xyz; if (dot(off, off) >= uCatSpot.w * uCatSpot.w) return vec3(1.0);
  float edge = smoothstep(1.0, 0.8, length(off) / uCatSpot.w), kept = 0.0, near = 0.0, many = 0.0; vec3 p = (uCatShadeFrom * vec4(at, 1.0)).xyz * 0.5 + 0.5;
  for (int i = 0; i < 10; i++) { float gap = (p.z - textureLod(uCatShade, p.xy + spread(i, 10.0) * 0.07 / uCatDeep.y, 0.0).r) * uCatDeep.x; if (gap > 0.005) { near += gap; many += 1.0; } }
  // The further the lamp's light has gone past her, the softer the edge of her shadow, and the more light has found its way round her into it.
  if (many > 0.0) { float soft = clamp(near / many * 0.20, 0.006, 0.075) / uCatDeep.y; for (int i = 0; i < 22; i++) kept += smoothstep(0.002, 0.010, (p.z - textureLod(uCatShade, p.xy + spread(i, 22.0) * soft, 0.0).r) * uCatDeep.x); kept *= mix(1.0, 0.40, smoothstep(0.03, 0.45, near / many)) / 22.0; }
  float touch = 0.0, over = 0.0; vec3 q = (uCatUnderFrom * vec4(at, 1.0)).xyz * 0.5 + 0.5;
  if (q.z > 0.0 && off.y < 0.12) for (int i = 0; i < 14; i++) { vec2 s = spread(i, 14.0); float gap = (textureLod(uCatUnder, q.xy + s * (0.25 + 0.75 * length(s)) * 0.046 / uCatDeep.w, 0.0).r - q.z) * uCatDeep.z; touch += exp(-max(gap, 0.0) / 0.020); gap = (textureLod(uCatUnder, q.xy + s * 0.19 / uCatDeep.w, 0.0).r - q.z) * uCatDeep.z; over += exp(-max(gap, 0.0) / 0.15) * (1.0 - 0.45 * dot(s, s)); }
  // Close to where she touches it the ground is dark whatever the lamps do: without that line her paws seem to hang in the air.
  float held = 1.0 - 0.68 * smoothstep(0.04, 0.46, touch / 14.0) * edge; return vec3((1.0 - 0.88 * kept * uCatKey.x * edge) * held, (1.0 - kept * uCatKey.y * edge) * held, (1.0 - 0.62 * touch / 14.0 * edge) * (1.0 - 0.62 * over / 14.0 * edge));
}
#endif`;
