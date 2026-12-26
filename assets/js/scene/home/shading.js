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

export const PATTERNS = ["none", "plaster", "brick", "concrete", "planks", "tiles", "terrazzo", "rooftiles", "walltiles", "grain", "rug", "quilt", "weave", "smallbrick", "bark"];

export const SURFACE = /* glsl */`
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// A joint of the given width between cells of size one, gone to its average before it gets finer than the screen's dots.
float joint(vec2 p, vec2 wide) {
  vec2 d = abs(fract(p - 0.5) - 0.5), w = fwidth(p);
  vec2 line = 1.0 - smoothstep(wide * 0.5 - w * 0.5, wide * 0.5 + w * 0.5, d);
  vec2 far = smoothstep(0.25, 0.7, w);
  line = mix(line, wide, far);
  return max(line.x, line.y);
}
float calm(vec2 p) { vec2 w = fwidth(p); return 1.0 - smoothstep(0.2, 0.75, max(w.x, w.y)); }
vec3 surface(vec3 colour, int kind, vec3 at, vec3 normal) {
  vec3 n = abs(normal), made = colour;
  vec2 p = n.y > 0.6 ? at.xz : n.x > n.z ? at.zy : at.xy;
  if (kind == 1) made = colour * (0.965 + 0.07 * noise(p * 1.7) + 0.02 * noise(p * 23.0) * calm(p * 23.0));
  if (kind == 2) {
    vec2 q = p / vec2(0.245, 0.083); float row = floor(q.y); q.x += mod(row, 2.0) * 0.5;
    float tone = hash(floor(q) + 3.0); float m = joint(q, vec2(0.05, 0.13));
    made = mix(colour * (0.84 + 0.3 * mix(0.5, tone, calm(q))), colour * 1.28 + 0.03, m * 0.55);
  }
  if (kind == 3) made = colour * (0.93 + 0.12 * noise(p * 1.1) + 0.05 * noise(p * 9.0));
  if (kind == 4) {
    vec2 q = p / vec2(0.135, 1.35); float col = floor(q.x); q.y += hash(vec2(col, 7.0)) * 3.0;
    float tone = hash(vec2(col, floor(q.y))); float m = joint(q, vec2(0.035, 0.004));
    float grain = noise(vec2(p.x * 90.0, p.y * 3.0 + tone * 40.0)) * calm(vec2(p.x * 90.0, 0.0));
    made = colour * (0.86 + 0.26 * tone + 0.08 * grain) * (1.0 - 0.55 * m);
  }
  if (kind == 5) { vec2 q = p / 0.42; float m = joint(q, vec2(0.022)); made = colour * (0.95 + 0.09 * hash(floor(q)) + 0.03 * noise(p * 7.0)) * (1.0 - 0.3 * m); }
  if (kind == 6) {
    vec2 q = p * 34.0; vec2 c = floor(q); float s = hash(c); float r = length(fract(q) - 0.3 - 0.4 * vec2(hash(c + 9.0), hash(c + 17.0)));
    float chip = (1.0 - smoothstep(0.18, 0.3, r)) * step(0.45, s) * calm(q);
    made = mix(colour * (0.98 + 0.05 * noise(p * 2.0)), s > 0.8 ? colour * 0.62 : colour * 1.24, chip * 0.75);
  }
  if (kind == 7) { vec2 q = p / vec2(0.3, 0.15); q.x += mod(floor(q.y), 2.0) * 0.5; float m = joint(q, vec2(0.04, 0.08)); made = colour * (0.86 + 0.28 * hash(floor(q))) * (1.0 - 0.32 * m); }
  if (kind == 8) { vec2 q = p / 0.115; float m = joint(q, vec2(0.06)); made = mix(colour * (0.92 + 0.16 * hash(floor(q))), vec3(0.86, 0.85, 0.8), m * 0.5); }
  if (kind == 9) { float g = noise(vec2(p.x * 3.0, p.y * 46.0)) * 0.6 + noise(vec2(p.x * 7.0, p.y * 120.0)) * 0.4 * calm(p * 120.0); made = colour * (0.88 + 0.22 * g); }
  if (kind == 10) {
    vec2 q = p / vec2(0.26, 0.2); vec2 f = abs(fract(q) - 0.5); float d = f.x + f.y; float w = fwidth(d);
    float ring = smoothstep(0.30 - w, 0.30 + w, d) * (1.0 - smoothstep(0.38 - w, 0.38 + w, d)); float heart = 1.0 - smoothstep(0.12 - w, 0.12 + w, d);
    float k = calm(q * 2.0); made = mix(mix(colour, vec3(0.80, 0.66, 0.42), ring * 0.7 * k), vec3(0.10, 0.13, 0.22), heart * 0.8 * k) * (0.92 + 0.12 * noise(p * vec2(160.0, 12.0)) * calm(p * 160.0));
  }
  if (kind == 11) {
    vec2 q = p / 0.17; vec2 c = floor(q); float s = hash(c); vec2 f = fract(q); float half_ = smoothstep(-0.02, 0.02, s > 0.5 ? f.x - f.y : f.x + f.y - 1.0);
    vec3 a = colour * (0.75 + 0.5 * hash(c + 2.0)), b = mix(vec3(0.72, 0.68, 0.58), colour * 1.5, hash(c + 5.0)); float m = joint(q, vec2(0.03)); made = mix(a, b, half_ * 0.8 * calm(q)) * (1.0 - 0.22 * m);
  }
  if (kind == 12) { vec2 q = p * 60.0; float t = (sin(q.x * 6.28) * sin(q.y * 6.28)) * calm(q * 2.0); made = colour * (0.97 + 0.06 * t + 0.05 * noise(p * 5.0)); }
  // The thin flat bricks that Lahore was built of, laid in light mortar.
  if (kind == 13) {
    vec2 q = p / vec2(0.17, 0.052); float row = floor(q.y); q.x += mod(row, 2.0) * 0.5; float tone = hash(floor(q) + 5.0), m = joint(q, vec2(0.05, 0.17)), old = noise(p * 0.7) * 0.5 + noise(p * 2.6) * 0.5;
    made = mix(colour * (0.76 + 0.48 * mix(0.5, tone, calm(q))) * (0.86 + 0.28 * old), colour * 1.30 + 0.02, m * 0.5);
  }
  if (kind == 14) { float g = noise(vec2(p.x * 26.0 + 3.0 * noise(p * 3.0), p.y * 3.4)); made = colour * (0.62 + 0.76 * g * calm(p * 14.0) + 0.38 * (1.0 - calm(p * 14.0))); }
  return made;
}`;

// Cassie stands in the light: what she keeps of the lamps (x) and of the sun (y), and how dark it is right under her (z). coat.js takes the two pictures of her
// that this reads, one from the lamp and one from under the floor, so the shadow lies on whatever she sits on: a desk, a bonnet, steps.
export const UNDER_CASSIE = /* glsl */`
uniform sampler2D uCatShade; uniform mat4 uCatShadeFrom; uniform sampler2D uCatUnder; uniform mat4 uCatUnderFrom;
uniform vec4 uCatSpot; uniform vec4 uCatDeep; uniform vec2 uCatKey;
vec2 spread(int i, float count) { float a = float(i) * 2.399963; return sqrt((float(i) + 0.5) / count) * vec2(cos(a), sin(a)); }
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
}`;
