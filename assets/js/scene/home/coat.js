// ABOUTME: Cassie's body and her coat: one skin that sits, lies and stands, some hundred thousand separate hairs on it, her eyes, nose and whiskers.
// ABOUTME: Shape: "Fripouille" by guillaume.bolis (CC BY 4.0), fitted to photos of Cassie, whose own markings colour every hair. What is in the files, and how they were made, is in assets/models/_source/home/README.md.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { nextFrame, warm } from "./warm.js";
import { HINGE, LONGEST, POSES, Skeleton, UNIT, ease } from "./grow.js";

const [SEGMENTS, TWINS] = [3, 2];
const WIDE = 0.0020, SAMPLE = 72000;

const BLANK = Object.assign(new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), { needsUpdate: true });
// ---- light and fur, the same for skin and hair --------------------------------------------------------------------------------------------
const LIGHT = /* glsl */`
uniform vec3 uKeyWay[2]; uniform vec3 uKeyTint[2]; uniform vec3 uAir[4]; uniform vec3 uEdge;
vec3 air(vec3 n) { return max(uAir[0] + uAir[1] * n.x + uAir[2] * n.y + uAir[3] * n.z, uAir[0] * 0.12); }
// The cool light behind her that lifts her off the room, on the velvet of her outline only.
vec3 outline(vec3 n, float facing) { return uEdge * pow(1.0 - facing, 3.0) * clamp(dot(n, vec3(0.28, 0.62, -0.73)) * 0.75 + 0.45, 0.0, 1.0); }
const vec3 SILVER = vec3(0.480, 0.458, 0.424), BLACK = vec3(0.040, 0.037, 0.036), SNOW = vec3(0.860, 0.835, 0.795), SKIN = vec3(0.62, 0.350, 0.315);
`;
const MOVE = /* glsl */`
attribute vec4 aBones; attribute vec4 aShare; uniform vec4 uFrom[BONES * 3]; uniform vec4 uTo[BONES * 3]; uniform float uMix;
// Which bones: whole numbers handed over as shares of 255, because plain bytes would make some graphics drivers build the whole shader again on the first frame.
void gather(const bool to, out vec4 r0, out vec4 r1, out vec4 r2) {
  ivec4 b = ivec4(aBones * 255.0 + 0.5) * 3; r0 = r1 = r2 = vec4(0.0);
  if (to) { r0 = uTo[b.x] * aShare.x + uTo[b.y] * aShare.y + uTo[b.z] * aShare.z + uTo[b.w] * aShare.w; r1 = uTo[b.x + 1] * aShare.x + uTo[b.y + 1] * aShare.y + uTo[b.z + 1] * aShare.z + uTo[b.w + 1] * aShare.w; r2 = uTo[b.x + 2] * aShare.x + uTo[b.y + 2] * aShare.y + uTo[b.z + 2] * aShare.z + uTo[b.w + 2] * aShare.w; }
  else { r0 = uFrom[b.x] * aShare.x + uFrom[b.y] * aShare.y + uFrom[b.z] * aShare.z + uFrom[b.w] * aShare.w; r1 = uFrom[b.x + 1] * aShare.x + uFrom[b.y + 1] * aShare.y + uFrom[b.z + 1] * aShare.z + uFrom[b.w + 1] * aShare.w; r2 = uFrom[b.x + 2] * aShare.x + uFrom[b.y + 2] * aShare.y + uFrom[b.z + 2] * aShare.z + uFrom[b.w + 2] * aShare.w; }
}
vec3 put(vec4 r0, vec4 r1, vec4 r2, vec3 p) { vec4 q = vec4(p, 1.0); return vec3(dot(r0, q), dot(r1, q), dot(r2, q)); }
vec3 lead(vec4 r0, vec4 r1, vec4 r2, vec3 d) { return vec3(dot(r0.xyz, d), dot(r1.xyz, d), dot(r2.xyz, d)); }
// Her lower jaw turns about its hinge. share: 0 above her lips, 1 on her chin.
uniform vec4 uJaw; uniform vec3 uJawAxis; uniform vec4 uEyes[2]; uniform mat3 uHead; uniform vec2 uUp; uniform vec2 uShut; attribute vec4 aFace; attribute vec4 aLid;
vec3 unfold(vec2 e) { vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0); return normalize(v); }
vec3 swung(vec3 p, float a) { float c = cos(a), s = sin(a); return p * c + cross(uJawAxis, p) * s + uJawAxis * dot(uJawAxis, p) * (1.0 - c); }
// How much light gets behind a foreleg that is off the ground (uUp: how far each is): pale fur all round throws it from one side to the other.
float behind() { return aFace.y > 0.0 ? 0.0 : 0.72 * aLid.y * max(uUp.x * smoothstep(0.42, 0.55, aLid.z), uUp.y * smoothstep(0.58, 0.45, aLid.z)); }
// aFace: how much of a place is her lower jaw, how much of it is eyelid, how late in a blink that part of the lid arrives, and which eye it belongs to together with how much light the shut lid gets there.
// aLid: whether a hair grows between her lips; and on a lid, where that skin lies once the eye is shut, how far out from the middle of the eye, and which way it faces; and how near it is to the line where the lids meet.
// The lids are skin that waits under the eyeball and comes over it from above. The ball sinks back under them (uBack), so that shut they lie in her face without a step. Gives back how far a place is over.
float lit = 0.92, closed = 0.0;                    // the same, right out to the edge of the socket: the dark rim of the open eye goes with the lid and is not left behind there
float face(inout vec3 at, inout vec3 n) {
  if (uJaw.w != 0.0 && aFace.x > 0.0) { at = uJaw.xyz + swung(at - uJaw.xyz, uJaw.w * aFace.x); n = swung(n, uJaw.w * aFace.x); }
  if (aFace.y <= 0.0) return 0.0; int e = aFace.w > 0.5 ? 1 : 0; lit = (aFace.w * 255.0 - float(e) * 128.0) / 127.0; float shut = e == 1 ? uShut.y : uShut.x, over = aFace.y * smoothstep(min(aFace.z + 0.10, 0.84), min(aFace.z + 0.30, 0.98), shut); float R = uEyes[e].w; vec3 from = (at - uEyes[e].xyz) / R; float far = length(from); from /= far;
  closed = over / aFace.y * smoothstep(0.0, 0.3, aFace.y); float laid = smoothstep(0.84, 1.0, shut); at = uEyes[e].xyz + from * R * mix(far, mix(max(far, 1.045), aLid.x * 2.0, laid), over); n = normalize(mix(n, mix(from, normalize(uHead * unfold(aLid.yz * 2.0 - 1.0)), laid), over)); return over;
}
`;
const SHADE = /* glsl */`
uniform sampler2D uShade; uniform mat4 uShadeFrom; uniform float uShadeDeep; uniform float uShadeLoud;
// How much of the first lamp gets here past her own body.
float open(vec3 at, vec3 n, float slack) {
  vec4 p = uShadeFrom * vec4(at + n * slack, 1.0); vec3 q = p.xyz / p.w * 0.5 + 0.5; if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return 1.0; float s = 0.0;
  for (int i = 0; i < 8; i++) { float a = float(i) * 2.399963, r = sqrt((float(i) + 0.5) / 8.0) * 0.011; float d = texture2D(uShade, q.xy + r * vec2(cos(a), sin(a))).r; s += smoothstep(-uShadeDeep, 0.0, d - q.z); } return 1.0 - (1.0 - s / 8.0) * uShadeLoud;
}
`;

// Seen in the mirror (MIRROR): she is drawn once more, turned round at the glass, in front of it by a hair's breadth so that what hangs before the glass still hides her, and only
// where one looks at her through it. uGlass: its middle, how deep it hangs, how wide it is.
const IN_GLASS = `
#ifdef MIRROR
  { float behind_ = uGlass.z - cameraPosition.z + gl_Position.w, flat_ = cameraPosition.z - uGlass.z - 0.003 - 0.010 * clamp(1.0 - behind_ / 1.3, 0.0, 1.0); gl_Position.z = (projectionMatrix[3][2] - projectionMatrix[2][2] * flat_) / flat_ * gl_Position.w; }
#endif
`, THROUGH_GLASS = `
#ifdef MIRROR
  { vec3 ray = vAt - cameraPosition; vec2 through_ = (cameraPosition + ray * ((uGlass.z - cameraPosition.z) / ray.z)).xy - uGlass.xy; if (dot(through_, through_) > uGlass.w * uGlass.w) discard; }
#endif
`, GLASS_TINT = `
#ifdef MIRROR
  sum *= vec3(0.78, 0.84, 0.82);
#endif
`, GLASS = `
#ifdef MIRROR
uniform vec4 uGlass;
#endif
`;

const HAIR_VERTEX = /* glsl */`${GLASS}
attribute vec4 aRootFrom; attribute vec4 aRootTo; attribute vec4 aWayFrom; attribute vec4 aWayTo; attribute vec4 aLook; attribute vec4 aMore;
uniform vec3 uLowFrom; uniform vec3 uLowTo; uniform vec2 uSpan; uniform float uHighAtOne; uniform float uWide; uniform float uTime; uniform float uCatSize;
varying vec4 vCol; varying vec3 vWay; varying vec3 vOut; varying vec3 vAt; varying vec4 vHow;
${MOVE}${LIGHT}${SHADE}
vec3 chance(int n) { uvec3 v = uvec3(uint(n)) * uvec3(1597334677u, 3812015801u, 2798796415u); v = (v.x ^ v.y ^ v.z) * uvec3(1597334677u, 3812015801u, 2798796415u); return vec3(v) / 4294967295.0; }
void main() {
  vec3 dice = chance(gl_InstanceID + 11), dice2 = chance(gl_InstanceID + 700001); vec4 r0, r1, r2; gather(false, r0, r1, r2);
  vec3 root = put(r0, r1, r2, aRootFrom.xyz * uSpan.x + uLowFrom), n = lead(r0, r1, r2, unfold(aWayFrom.xy)), g = lead(r0, r1, r2, unfold(aWayFrom.zw)); float shade = aRootFrom.w;
  if (uMix > 0.001) { gather(true, r0, r1, r2); root = mix(root, put(r0, r1, r2, aRootTo.xyz * uSpan.y + uLowTo), uMix); n = mix(normalize(n), normalize(lead(r0, r1, r2, unfold(aWayTo.xy))), uMix); g = mix(normalize(g), normalize(lead(r0, r1, r2, unfold(aWayTo.zw))), uMix); shade = mix(shade, aRootTo.w, uMix); }
  vec3 laid = n; float jaw = aFace.x, over = face(root, n); if (aMore.z > 0.9) n = laid; else g -= n * dot(g, n) * step(0.001, over); if (uJaw.w != 0.0 && jaw > 0.0) g = swung(g, uJaw.w * jaw);
  mat3 turn = mat3(modelMatrix) / uCatSize; root = (modelMatrix * vec4(root, 1.0)).xyz; n = normalize(turn * n); g = normalize(turn * g);
  if (aMore.z < 0.9) { vec3 across = cross(n, g); root += (across * (dice2.x - 0.5) + g * (dice.z - 0.5)) * uCatSize * 0.0125; }
  shade = max(max(shade, behind()), mix(0.92 * aFace.y, lit, closed));          // the shade was worked out with her eyes open, when her lids lie in the dark
  float t = position.y, s = 1.0 - t, reach = aLook.z * ${(LONGEST * UNIT).toFixed(4)} * uCatSize, wide = uWide * uCatSize; bool whisker = aMore.z > 0.9; vec3 at, way;
  if (whisker) {   // stiff, long, a little bent down by its own weight
    reach *= 2.3; float free = 1.0 - aLook.x; vec3 bend = (vec3(0.0, -0.20, 0.0) - g * 0.34) * free; float sway = 0.012 * sin(uTime * 1.3 + dice.x * 6.3) * free; root += g * (1.0 - free) * uCatSize * 0.004; at = root + reach * (n * t + (bend + sway) * t * t); way = normalize(n + 2.0 * (bend + sway) * t); wide *= mix(1.55 * (1.0 - 0.78 * t), (1.9 + 1.2 * aFace.y) * (1.0 - 0.62 * aLook.w * aLook.w), aLook.x);
  } else {
    // Combed along the skin, neighbours leaning the same way, no two alike.
    vec3 b = cross(n, g); float a = (aMore.x * 2.0 - 1.0) * 0.62 + (dice.x - 0.5) * 0.44; g = g * cos(a) + b * sin(a); reach *= 0.66 + 0.62 * dice.y; float up = aLook.w * (0.75 + 0.7 * dice.z) + (aMore.y * 2.0 - 1.0) * 0.12;
    vec3 first = normalize(g + n * (0.42 + up * 1.15)), last = normalize(g + n * (up * 0.42 - 0.06) + vec3(0.0, -0.10, 0.0) + (dice2 - 0.5) * 0.26); vec3 p1 = root + first * reach * 0.40, p2 = p1 + last * reach * 0.64;
    at = root * s * s + p1 * 2.0 * s * t + p2 * t * t; way = normalize((p1 - root) * s + (p2 - p1) * t); wide *= (0.72 + 0.56 * dice2.x) * (1.0 - 0.88 * pow(t, 1.7)) * mix(0.62, 1.0, smoothstep(0.02, 0.09, aLook.z * ${(LONGEST * UNIT).toFixed(4)}));
  }
  if (aFace.y <= 0.0 && aLid.x > 0.5) wide *= 1.0 - smoothstep(0.02, 0.10, -uJaw.w);          // nothing grows inside her mouth
  wide *= 1.0 - aFace.y * (1.0 - smoothstep(0.35, 0.95, over));                          // nor on a lid that is still under the eye
  vec4 seen = viewMatrix * vec4(at, 1.0); vec3 w = (viewMatrix * vec4(way, 0.0)).xyz; vec2 side = normalize(vec2(-w.y, w.x) + 1e-5); float px = uHighAtOne / max(-seen.z, 0.05), full = wide * px, drawn = max(full, 1.1);
  seen.xy += side * position.x * drawn * 0.5 / px; gl_Position = projectionMatrix * seen; ${IN_GLASS}
  // Black hairs, silver hairs, white ones, and among the silver always a few that are neither: that is what makes grey fur look like fur.
  float dark = aLook.x, white = aLook.y; if (!whisker) { dark = max(dark * (1.0 - 0.80 * closed), 0.96 * over * smoothstep(0.55, 0.95, aLid.w)); white = mix(white, max(white, 0.60), closed); } float mixed = (1.0 - abs(2.0 * dark - 1.0)) * 0.42 + 0.08 * (1.0 - white); dark = clamp(dark + (dice2.y - 0.5) * mixed, 0.0, 1.0); dark = mix(dark, 0.0, step(0.97, dice2.z) * 0.5);
  vec3 pale = mix(SILVER, SNOW, white), tip = mix(pale * (0.90 + 0.20 * dice2.z), BLACK, smoothstep(0.02, 0.92, dark)), foot = mix(pale * 1.05, mix(SILVER * 0.55, BLACK, 0.45), dark); vec3 c = mix(foot, tip, smoothstep(0.05, 0.55, t)); c = mix(c, SKIN * 0.9, aMore.w * 0.45); if (whisker) c = mix(vec3(0.92, 0.90, 0.87), mix(vec3(0.105, 0.058, 0.052), vec3(0.036, 0.025, 0.023), aFace.y), aLook.x);
  vCol = vec4(c, clamp(full / drawn, 0.0, 1.0) * (whisker ? mix(1.0 - 0.55 * t, 0.70 + 0.25 * aFace.y, aLook.x) : mix(1.0, 0.72, t))); vWay = way; vOut = n; vAt = at; vHow = vec4(whisker && aLook.x > 0.5 ? 1.0 : t, whisker ? 1.0 : shade, max(open(root, n, reach * 0.35), 0.75 * behind()), whisker ? (aLook.x > 0.5 ? -1.0 : 0.0) : aMore.z * 2.0);
}`;
const HAIR_FRAGMENT = /* glsl */`${GLASS}
uniform float uGone; varying vec4 vCol; varying vec3 vWay; varying vec3 vOut; varying vec3 vAt; varying vec4 vHow;
${LIGHT}
__SKY__
void main() { ${THROUGH_GLASS}
  vec3 T = normalize(vWay), N = normalize(vOut), V = normalize(cameraPosition - vAt), c = vCol.rgb; float deep = mix(0.60, 1.0, smoothstep(0.0, 0.80, vHow.x)) * mix(0.38, 1.0, vHow.y), tv = dot(T, V), sv = sqrt(max(1.0 - tv * tv, 0.0)), facing = clamp(dot(N, V), 0.0, 1.0); vec3 sum = c * air(normalize(N + 0.25 * V)) * deep; bool ink = vHow.w < -0.5; if (ink) sum = c * (air(N) + 0.13 * uKeyTint[0]);       // the line of her mouth and of her closed lids: dark skin, no fur that could catch a light
  for (int i = 0; i < 2 && !ink; i++) {
    vec3 L = uKeyWay[i]; float past = i == 0 ? vHow.z : 1.0, tl = dot(T, L), sl = sqrt(max(1.0 - tl * tl, 0.0)), n = dot(N, L), wrap = clamp(n * 0.62 + 0.38, 0.0, 1.0); wrap *= wrap * 0.4 + 0.6; vec3 soft = mix(vec3(1.0, 0.70, 0.52), vec3(1.0), smoothstep(0.05, 0.62, wrap)); float along = sl * sv - tl * tv;
    float gloss = 0.070 * pow(max(along, 0.0), 70.0), sheen = 0.105 * pow(max(along, 0.0), 14.0), through = 0.55 * pow(clamp(-dot(V, L), 0.0, 1.0), 3.0) * pow(1.0 - facing, 2.0) * smoothstep(0.2, 1.0, vHow.x);
    sum += uKeyTint[i] * mix(0.26, 1.0, past) * deep * (c * soft * wrap * mix(1.0, sl, 0.35) + (vec3(0.8) * gloss + sqrt(c) * sheen) * clamp(n * 0.8 + 0.35, 0.0, 1.0)) + uKeyTint[i] * through * (c * 0.8 + 0.06) * mix(0.35, 1.0, past);
    // Light behind an ear shines through it; and all round her outline the fur catches what comes from behind, like velvet.
    sum += uKeyTint[i] * (vHow.w * vec3(0.46, 0.18, 0.12) * clamp(-n * 0.9 + 0.1, 0.0, 1.0) * 0.55 + (c * 0.7 + 0.05) * pow(1.0 - facing, 3.5) * clamp(0.65 - 0.65 * dot(V, L) + 0.2 * n, 0.0, 1.0) * mix(0.4, 1.0, past) * 0.50 * smoothstep(0.1, 0.6, vHow.x) * smoothstep(0.25, 0.95, vHow.y));
  }
  if (!ink) sum += outline(N, facing) * (c * 0.7 + 0.10) * smoothstep(0.1, 0.6, vHow.x) * smoothstep(0.25, 0.95, vHow.y);
  ${GLASS_TINT}
  gl_FragColor = vec4(sum, vCol.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb = mix(gl_FragColor.rgb, skyAt(gl_FragCoord.xy), uGone);
}`;

const SKIN_VERTEX = /* glsl */`${GLASS}
attribute vec3 aOutFrom; attribute vec3 aTo; attribute vec3 aOutTo; attribute vec2 aShades; attribute vec4 aFur; attribute vec3 aKind; attribute vec3 aPlain; uniform float uCatSize;
varying vec4 vFur; varying vec3 vKind; varying vec3 vOut; varying vec3 vAt; varying float vShade; varying vec3 vPlain; varying float vPast; varying float vBehind;
${MOVE}${SHADE}
void main() {
  vec4 r0, r1, r2; gather(false, r0, r1, r2); vec3 at = put(r0, r1, r2, position), n = normalize(lead(r0, r1, r2, aOutFrom)); vShade = aShades.x;
  if (uMix > 0.001) { gather(true, r0, r1, r2); at = mix(at, put(r0, r1, r2, aTo), uMix); n = normalize(mix(n, normalize(lead(r0, r1, r2, aOutTo)), uMix)); vShade = mix(vShade, aShades.y, uMix); }
  float over = face(at, n); vShade = max(max(vShade, behind()), mix(0.92 * aFace.y, lit, closed));
  vec4 w = modelMatrix * vec4(at, 1.0); vAt = w.xyz; vOut = normalize(mat3(modelMatrix) * n); vBehind = behind(); vFur = aFur; vFur.x = max(vFur.x * (1.0 - 0.85 * closed), 0.9 * over * smoothstep(0.55, 0.95, aLid.w)); vFur.y = mix(vFur.y, max(vFur.y, 0.60), closed); vKind = aKind; vPlain = aPlain; gl_Position = projectionMatrix * viewMatrix * w; ${IN_GLASS} vPast = max(open(w.xyz, vOut, 0.02 * uCatSize), 0.75 * behind());
}`;
const SKIN_FRAGMENT = /* glsl */`${GLASS}
uniform float uGone; uniform vec4 uJaw; varying vec4 vFur; varying vec3 vKind; varying vec3 vOut; varying vec3 vAt; varying float vShade; varying vec3 vPlain; varying float vPast; varying float vBehind;
${LIGHT}
__SKY__
// Her soles on the plain cat: one large pad and four toe beans, measured from the middle of the large one. Under 1 on a pad. sole() below is the same sum.
float pads(vec3 p) { float hind = step(p.x, 60.0); vec2 q = vec2(p.x - mix(261.0, -137.0, hind), abs(abs(p.z) - mix(36.0, 31.0, hind))); return min(length(q / vec2(8.8, 12.4)) + 0.22 * smoothstep(5.0, 0.0, q.y) * smoothstep(0.0, -8.0, q.x), min(length((q - vec2(23.0, 7.2)) / vec2(5.9, 4.6)), length((q - vec2(14.8, 17.4)) / vec2(5.4, 4.3)))); }
float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float grain(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main() { ${THROUGH_GLASS}
  vec3 N = normalize(vOut), V = normalize(cameraPosition - vAt); float bare = vKind.x, nose = smoothstep(0.35, 0.75, vKind.y);
  vec3 pale = mix(SILVER, SNOW, vFur.y), fur = mix(pale * 0.62, BLACK, smoothstep(0.05, 0.85, vFur.x)) * (0.72 + 0.5 * grain(vPlain * vec3(0.9, 1.6, 1.6))); fur = mix(fur, SKIN * 0.85, vFur.z * 0.75);
  // The skin that shows: pink nose and soles, black rims of the eyes, and the small black mark she has at one side of her nose.
  vec3 pink = SKIN * mix(1.0, 0.80 + 0.4 * grain(vPlain * 3.1), 0.7); float a = abs(vPlain.z), at = vPlain.y, front = step(425.0, vPlain.x), curl = length(vec2((a - 6.7) * 0.62 + (at - 369.4) * 0.35, (at - 369.4 + (a - 6.7) * 0.30) * 1.25)), hole = smoothstep(1.75, 0.75, curl) * front, mark = smoothstep(3.0, 1.2, length((vPlain.yz - vec2(371.2, -9.2)) * vec2(0.85, 0.80))) * step(400.0, vPlain.x), line = smoothstep(0.65, 0.15, a) * smoothstep(371.0, 368.0, at) * front * 0.45;
  vec3 skin = mix(pink * vFur.z, vec3(0.012, 0.010, 0.010), smoothstep(0.35, 0.8, vFur.x)); skin *= mix(vec3(1.0), mix(vec3(0.72, 0.52, 0.52), vec3(1.10, 1.12, 1.12), smoothstep(362.0, 377.0, at)), nose) * mix(1.0, 0.66, smoothstep(5.5, 8.6, a) * nose); skin = mix(skin, vec3(0.030, 0.014, 0.013), max(max(mark * 0.92, hole * 0.95), line)); vec3 c = mix(fur, skin, smoothstep(0.25, 0.7, bare)); float wet = bare * (0.35 + 0.65 * nose); if (vPlain.y < 9.0 && vPlain.x < 320.0) { float pad = pads(vPlain), on = smoothstep(1.05, 0.93, pad); c = mix(mix(fur, SNOW * 0.52 * (0.8 + 0.4 * grain(vPlain * 1.4)), smoothstep(0.25, 0.7, bare)), SKIN * (0.92 - 0.30 * pad * pad), on); wet = 0.30 * on; }
  // Between her lips when they are apart: dark, a pink tongue low in it, two small teeth above and a dark lip below. in_: 0 at her upper lip, 1 at the lower one, wherever between the corners.
  // Under her chin, where the jaw ends in the throat, it runs from 1 to 0 as well; that is below 336 and is fur.
  float gape = smoothstep(0.02, 0.10, -uJaw.w) * smoothstep(334.0, 338.0, vPlain.y), wide = abs(vPlain.z), in_ = vFur.w / max(pow(1.0 - smoothstep(3.0, 15.5, wide), 0.8), 0.12), inside_ = gape * smoothstep(0.03, 0.08, in_) * smoothstep(1.0, 0.95, in_) * smoothstep(13.5, 12.0, wide); if (inside_ > 0.0) {
    float tongue = smoothstep(1.06, 0.90, length(vec2((in_ - 0.76) / 0.25, wide / 6.8))), tooth = smoothstep(0.45, -0.1, abs(wide - 5.8) - 1.05 * (1.0 - in_ / 0.30)) * step(in_, 0.30);
    vec3 there = mix(vec3(0.105, 0.027, 0.027) * (0.75 + 0.8 * smoothstep(0.35, 0.05, in_)), vec3(0.62, 0.225, 0.215) * (0.78 + 0.30 * smoothstep(0.6, 0.95, in_)) * (1.0 - 0.15 * smoothstep(1.1, 0.2, wide)), tongue); there = mix(there, vec3(0.86, 0.82, 0.74), tooth); c = mix(c, there, inside_); wet = mix(wet, 0.40 * tongue, inside_); }
  float deep = mix(mix(0.25, 1.0, vShade), 0.85, inside_); vec3 sum = c * (air(N) + vBehind * 0.55 * uAir[0]) * deep;
  for (int i = 0; i < 2; i++) { vec3 L = uKeyWay[i], H = normalize(L + V); float past = i == 0 ? mix(0.26, 1.0, max(vPast, 0.75 * inside_)) : 1.0, n = clamp(dot(N, L) * 0.75 + 0.25, 0.0, 1.0); sum += uKeyTint[i] * vKind.z * vec3(0.46, 0.18, 0.12) * clamp(-dot(N, L) * 0.9 + 0.1, 0.0, 1.0) * 0.8; sum += uKeyTint[i] * past * deep * (c * n + wet * (0.10 * pow(max(dot(N, H), 0.0), 90.0) + 0.05 * pow(max(dot(N, H), 0.0), 18.0)) * step(0.0, dot(N, L))); }
  ${GLASS_TINT}
  gl_FragColor = vec4(sum, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb = mix(gl_FragColor.rgb, skyAt(gl_FragCoord.xy), uGone);
}`;

const EYE_VERTEX = /* glsl */`${GLASS}uniform float uBack; varying vec3 vBall; varying vec3 vOut; varying vec3 vAt; varying vec3 vLook; varying float vAcross; void main() { vBall = position; vAcross = sign((modelMatrix * vec4(0.0, 0.0, 1.0, 0.0)).x); vOut = normalize(mat3(modelMatrix) * position); vec4 w = modelMatrix * vec4(position - vec3(uBack, 0.0, 0.0), 1.0); vAt = w.xyz; vLook = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - position; gl_Position = projectionMatrix * viewMatrix * w; ${IN_GLASS} }`;
const EYE_FRAGMENT = /* glsl */`${GLASS}
uniform float uGone; uniform float uWideOpen; uniform float uLids; uniform vec2 uGaze; uniform float uSide; uniform float uGlint; varying vec3 vBall; varying vec3 vOut; varying vec3 vAt; varying vec3 vLook; varying float vAcross;
${LIGHT}
__SKY__
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float bump(float phi, float at, float wide) { float d = phi - radians(at); d = atan(sin(d), cos(d)) / wide; return exp(-d * d); }
// How far off her lids are, in degrees from the middle of the eye, all the way round: wider than high, the upper lid resting on the iris, a small dark corner
// towards the nose. Read off her photos, where the eye is 0.8 as high as it is wide. shape.py lays the skin to the same line.
float lids(float phi) {
  float c = abs(cos(phi)) / (cos(phi) > 0.0 ? 48.0 : 46.0), t = abs(sin(phi)) / (sin(phi) > 0.0 ? 40.0 : 41.0); return pow(pow(c, 2.15) + pow(t, 2.15), -1.0 / 2.15) + (12.0 * bump(phi, 204.0, 0.22) + 5.0 * bump(phi, 12.0, 0.30)) * smoothstep(0.25, 0.9, uLids);
}
void main() { ${THROUGH_GLASS}
  vec3 N = normalize(vOut), V = normalize(cameraPosition - vAt), n = normalize(vBall), v = normalize(vLook), R = reflect(-V, N);
  // The iris lies a little behind the clear front of the eye: what is seen of it depends on where one stands. Her pupils are round and large, as in every photo
  // of her, and black all through: anything pale inside them makes an eye look glazed. The gold ring shows all the way round.
  vec3 in_ = refract(-v, n, 0.75), hit = n + in_ * (0.22 / max(-in_.x, 0.25)); vec2 p = hit.zy - uGaze; float r = length(p), a = atan(p.y, p.x), w = max(0.018, fwidth(r) * 0.75), wide = mix(0.38, 0.57, uWideOpen), hole = 1.0 - smoothstep(wide - w, wide + w, r), ring = smoothstep(0.735 - w, 0.735 + w, r);
  float rays = grain(vec2(a * 9.0, r * 3.0)) * 0.6 + grain(vec2(a * 23.0, r * 6.0)) * 0.4; vec3 gold = mix(vec3(0.400, 0.330, 0.072), vec3(0.270, 0.178, 0.028), smoothstep(0.46, 0.72, r)) * (0.72 + 0.50 * rays) * mix(1.0, 0.45, smoothstep(0.64, 0.74, r));
  // Light falls through the clear front and lights the far side of the ring: that is what gives an eye its depth.
  vec3 key = uKeyWay[0]; float across = dot(normalize(p + 1e-4), normalize(vec2(-key.x, -key.y) * vec2(sign(vOut.x * n.z + 1e-4), 1.0) + 1e-4)); gold *= 0.86 + 0.34 * across * smoothstep(wide, 0.7, r); vec3 c = mix(mix(gold, vec3(0.006, 0.004, 0.003), ring), vec3(0.0), hole);
  // Half shut, both lids have come the same way and leave an almond: content, where a lowered upper lid alone looks sulky. Shut, they meet low and in a curve.
  float shut = 1.0 - clamp(uLids, 0.0, 1.0), line = mix(-0.04 + 0.10 * n.z * n.z, -0.30 + 0.62 * n.z * n.z, smoothstep(0.35, 0.95, shut)), y = (n.y - line) / max(uLids, 0.035) + line; vec2 q = vec2(n.z * uSide, y); float far = acos(clamp(1.0 - 0.5 * (dot(q, q) + (1.0 - n.x) * (1.0 - n.x)), -1.0, 1.0)), phi = atan(q.y, q.x), past = degrees(far) - lids(phi), soft = fwidth(past) * 0.75;
  // The upper lid throws a narrow shadow on the ball, no more than that.
  float under = mix(0.55, 1.0, smoothstep(-1.0, -11.0, past + 5.0 * smoothstep(-0.1, 0.6, n.y))); vec3 even = air(N) * 0.8 + 0.10 * (uKeyTint[0] + uKeyTint[1]); vec3 sum = c * even; for (int i = 0; i < 2; i++) sum += uKeyTint[i] * c * (0.20 + 0.55 * max(dot(N, uKeyWay[i]), 0.0)); sum *= under;
  sum += air(R) * (0.012 + 0.6 * pow(1.0 - max(dot(N, V), 0.0), 5.0)) * (1.0 - hole * 0.7);
  // One small sharp light in each eye, in the same corner of both pupils: two that sit differently make the eyes look apart.
  float gr = length((p - vec2(0.21 * uGlint * vAcross, 0.25)) / vec2(0.125, 0.14)), gw = max(0.10, fwidth(gr) * 0.8); sum += (1.0 - smoothstep(1.0 - gw, 1.0 + gw, gr)) * (0.35 + 2.2 * dot(uAir[0] + 0.12 * uKeyTint[0] + 0.05 * uKeyTint[1], vec3(0.33))) * vec3(1.0, 0.98, 0.94) * 1.5;
  vec3 light = air(N) * 0.8 + uKeyTint[0] * clamp(dot(N, uKeyWay[0]) * 0.7 + 0.3, 0.0, 1.0), rim = vec3(0.0040, 0.0032, 0.0032) * light, fur = mix(mix(SILVER * 0.16, SNOW * 0.26, grain(vBall.yz * vec2(34.0, 13.0))), mix(SILVER * 0.80, SNOW * 0.62, grain(vec2(vBall.z * 46.0 + vBall.y * 9.0, vBall.y * 11.0))) * mix(1.0, 0.86, smoothstep(0.3, 0.75, n.y)), smoothstep(0.04, 0.30, shut)) * light;
  sum = mix(sum, rim, max(smoothstep(-soft, soft, past), smoothstep(0.24, 0.10, uLids))); float band = mix(4.2 + 2.6 * bump(phi, 70.0, 1.0) + 4.5 * bump(phi, 204.0, 0.45), 3.4, smoothstep(0.2, 0.8, shut)) / mix(1.0, max(uLids, 0.30), step(0.0, abs(sin(phi)) - 0.35)); sum = mix(sum, fur, smoothstep(band, band + 3.0, past));
  ${GLASS_TINT}
  gl_FragColor = vec4(sum, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb = mix(gl_FragColor.rgb, skyAt(gl_FragCoord.xy), uGone);
}`;

const CAST_VERTEX = /* glsl */`uniform mat4 uShadeFrom; attribute vec3 aOutFrom; attribute vec3 aTo; ${MOVE} void main() { vec4 r0, r1, r2; gather(false, r0, r1, r2); vec3 at = put(r0, r1, r2, position); if (uMix > 0.001) { gather(true, r0, r1, r2); at = mix(at, put(r0, r1, r2, aTo), uMix); } gl_Position = uShadeFrom * modelMatrix * vec4(at, 1.0); }`;

// grown: what growCoat (grow.js) worked out from the same table.
export function buildCoat(table, grown, sky) {
  const { skins, plain, boneOf, shareOf, fur, kind, skinFace, skinLid, roots, ways, hairBone, hairShare, look, more, faces, lidded, extras } = grown, bones = new Skeleton(table), n = table.corners, head = bones.at.head, BONES = bones.count, v3 = () => new THREE.Vector3();
  const common = { uFrom: { value: Array.from({ length: BONES * 3 }, () => new THREE.Vector4()) }, uTo: { value: Array.from({ length: BONES * 3 }, () => new THREE.Vector4()) }, uMix: { value: 0 }, uCatSize: { value: 1 }, uGone: { value: 0 }, uTime: { value: 0 }, uJaw: { value: new THREE.Vector4() }, uJawAxis: { value: v3().set(0, 0, 1) }, uEyes: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uHead: { value: new THREE.Matrix3() }, uUp: { value: new THREE.Vector2() }, uShut: { value: new THREE.Vector2() }, uKeyWay: { value: [v3().set(-0.4, 0.8, 0.45).normalize(), v3().set(0.6, 0.4, -0.7).normalize()] }, uKeyTint: { value: [new THREE.Color(1, 1, 1), new THREE.Color(0, 0, 0)] }, uAir: { value: [v3().setScalar(0.4), v3(), v3().setScalar(0.1), v3()] }, uEdge: { value: new THREE.Color(0, 0, 0) }, uShade: { value: BLANK }, uShadeFrom: { value: new THREE.Matrix4() }, uShadeDeep: { value: 0.012 }, uShadeLoud: { value: 1 }, ...sky.uniforms };
  const say = (text) => text.replace("__SKY__", sky.code), group = new THREE.Group();
  const skinShape = new THREE.BufferGeometry(); skinShape.setIndex(new THREE.BufferAttribute(grown.ids, 1)); const poseShape = skins.map(({ at, out }) => ({ at: new THREE.BufferAttribute(at, 3), out: new THREE.BufferAttribute(out, 3) })); skinShape.boundingSphere = new THREE.Sphere(v3(), Infinity);
  skinShape.setAttribute("aBones", new THREE.BufferAttribute(boneOf, 4, true)); skinShape.setAttribute("aShare", new THREE.BufferAttribute(shareOf, 4, true)); const quad = (list, size) => { const b = new THREE.InterleavedBuffer(list, 4); return new THREE.InterleavedBufferAttribute(b, size, 0, true); }; skinShape.setAttribute("aFur", quad(fur, 4)); skinShape.setAttribute("aFace", new THREE.BufferAttribute(skinFace, 4, true)); skinShape.setAttribute("aLid", new THREE.BufferAttribute(skinLid, 4, true)); skinShape.setAttribute("aKind", quad(kind, 3)); skinShape.setAttribute("aPlain", new THREE.BufferAttribute(plain, 3)); const shades = new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true); skinShape.setAttribute("aShades", shades);
  const skin = new THREE.Mesh(skinShape, new THREE.ShaderMaterial({ vertexShader: SKIN_VERTEX, fragmentShader: say(SKIN_FRAGMENT), uniforms: common, defines: { BONES } })); skin.frustumCulled = false; group.add(skin);

  const strip = new THREE.InstancedBufferGeometry(), edge = [], ids = []; for (let i = 0; i <= SEGMENTS; i += 1) { edge.push(-1, i / SEGMENTS, 0, 1, i / SEGMENTS, 0); if (i < SEGMENTS) { const a = i * 2; ids.push(a, a + 1, a + 3, a, a + 3, a + 2); } } strip.setAttribute("position", new THREE.BufferAttribute(new Float32Array(edge), 3)); strip.setIndex(ids); strip.boundingSphere = new THREE.Sphere(v3(), Infinity);
  // Her whiskers and her mouth come first in the list and are drawn once more at the end, or the hairs of her cheeks would be painted over them.
  const over = new THREE.InstancedBufferGeometry(); over.setAttribute("position", strip.attributes.position); over.setIndex(ids); over.boundingSphere = strip.boundingSphere; over.instanceCount = extras * TWINS; const few = new THREE.InstancedBufferGeometry(); few.setAttribute("position", strip.attributes.position); few.setIndex(ids); few.boundingSphere = strip.boundingSphere; const both = (name, list) => { for (const shape of [strip, over, few]) shape.setAttribute(name, list); };
  const each_ = (list, whole) => new THREE.InstancedBufferAttribute(list, 4, whole, TWINS), put = (name, list, whole) => both(name, each_(list, whole)); put("aBones", hairBone, true); put("aShare", hairShare, true); put("aLook", look, true); put("aMore", more, true); put("aFace", faces, true); put("aLid", lidded, true); const poseHair = POSES.map((_, p) => ({ root: each_(roots[p], true), way: each_(ways[p], true) }));
  const hairUniforms = { ...common, uLowFrom: { value: v3() }, uLowTo: { value: v3() }, uSpan: { value: new THREE.Vector2(1, 1) }, uHighAtOne: { value: 1000 }, uWide: { value: WIDE } };
  const hairs = new THREE.Mesh(strip, new THREE.ShaderMaterial({ vertexShader: HAIR_VERTEX, fragmentShader: say(HAIR_FRAGMENT), uniforms: hairUniforms, defines: { BONES }, side: THREE.DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true })); hairs.frustumCulled = false; const whiskersOver = new THREE.Mesh(over, hairs.material); whiskersOver.frustumCulled = false; whiskersOver.renderOrder = 1; group.add(hairs, whiskersOver);

  // ---- her eyes, on the bone of her head
  const glint = { value: 1 }, ball = new THREE.SphereGeometry(1, 48, 32).rotateZ(Math.PI / 2), eyes = [1, -1].map((side) => { const uniforms = { ...common, uWideOpen: { value: 0.55 }, uLids: { value: 1 }, uBack: { value: 0 }, uGaze: { value: new THREE.Vector2() }, uSide: { value: side }, uGlint: glint }; const mesh = new THREE.Mesh(ball, new THREE.ShaderMaterial({ vertexShader: EYE_VERTEX, fragmentShader: say(EYE_FRAGMENT), uniforms })); mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; mesh.userData.at = new THREE.Matrix4().makeTranslation(...[0, 1, 2].map((i) => table.eye[i] * (i === 2 ? side : 1) - table.joints[head][i])).multiply(new THREE.Matrix4().makeRotationY(-side * table.eyeTurn)).scale(v3().setScalar(table.eyeRadius)); group.add(mesh); return mesh; });

  // ---- her tongue: a small wet pink thing that only shows while she washes
  const TONGUE_FRAGMENT = `varying vec3 vBall; varying vec3 vOut; varying vec3 vAt; varying vec3 vLook; ${LIGHT} void main() { vec3 N = normalize(vOut), V = normalize(cameraPosition - vAt), c = vec3(0.66, 0.255, 0.245) * (0.82 + 0.18 * smoothstep(0.0, 0.5, abs(vBall.z))); vec3 sum = c * air(N); for (int i = 0; i < 2; i++) sum += uKeyTint[i] * (c * clamp(dot(N, uKeyWay[i]) * 0.7 + 0.3, 0.0, 1.0) + 0.10 * pow(max(dot(N, normalize(uKeyWay[i] + V)), 0.0), 26.0)); gl_FragColor = vec4(sum, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`, tongue = new THREE.Mesh(ball, new THREE.ShaderMaterial({ vertexShader: EYE_VERTEX, fragmentShader: TONGUE_FRAGMENT, uniforms: { ...common, uBack: { value: 0 } } })); tongue.matrixAutoUpdate = false; tongue.frustumCulled = false; tongue.visible = false; group.add(tongue);
  const licking = new THREE.Matrix4(), place = v3(), size = v3(), lean = new THREE.Quaternion();
  // The balls sink back once the lids are over them, not before, or the skin that waits underneath would show through.
  function shut(left, right) { common.uShut.value.set(1 - left, 1 - right); [left, right].forEach((open, i) => { const u = eyes[i].material.uniforms; u.uLids.value = open; u.uBack.value = 0.27 * ease(1 - open, 0.84, 1); }); }
  // jaw: how far her mouth is open, 0 to 1. out: how far her tongue is out, 0 to 1. To be called after pose().
  function mouth(jaw, out) {
    const world = bones.world[head]; common.uJaw.value.set(HINGE[0] - table.joints[head][0], HINGE[1] - table.joints[head][1], 0, 0).setW(1).applyMatrix4(world); common.uJaw.value.w = -0.46 * jaw; common.uJawAxis.value.setFromMatrixColumn(world, 2).normalize(); tongue.visible = out > 0.02; if (!tongue.visible) return;
    licking.compose(place.set(438 + 5.5 * out - table.joints[head][0], 351.2 - 4.5 * out - table.joints[head][1], 0), lean.setFromAxisAngle(size.set(0, 0, 1), -0.75), size.set(3.0 + 5.2 * out, 1.5, 4.3)); tongue.matrix.multiplyMatrices(world, licking); tongue.matrixWorldNeedsUpdate = true;
  }

  const wideFor = (share) => WIDE / Math.sqrt(share) ** 0.92;
  // ---- what the mirror in the hall shows of her: the same skin, hairs and eyes, with lamps and light turned round as well
  function reflection(glass) {
    const turned = { uKeyWay: { value: [v3(), v3()] }, uAir: { value: [v3(), v3(), v3(), v3()] }, uEdge: { value: new THREE.Color(0, 0, 0) }, uShade: { value: BLANK }, uShadeLoud: { value: 0 }, uGlass: glass, uWide: { value: WIDE } }, other = new THREE.Group(), round = new THREE.Matrix4().makeScale(1, 1, -1).setPosition(0, 0, 2 * glass.value.z); other.matrixAutoUpdate = false; other.visible = false;
    for (const mesh of [skin, hairs, ...eyes]) { const { vertexShader, fragmentShader, uniforms, defines, side, transparent, depthWrite, forceSinglePass } = mesh.material, twin = new THREE.Mesh(mesh === hairs ? few : mesh.geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...uniforms, ...turned }, defines: { ...defines, MIRROR: 1 }, side, transparent, depthWrite, forceSinglePass })); twin.matrixAutoUpdate = false; twin.matrix = mesh.matrix; twin.frustumCulled = false; if (transparent) twin.renderOrder = -1; other.add(twin); }
    // She is small in there, and hardly anybody looks: a few of her hairs will do, each as much wider. To be called when the rest of her is ready to be drawn. seen: whether she is anywhere near the glass.
    return { group: other, show(seen) { other.visible = seen; if (!seen) return; const some = Math.min(table.hairs * TWINS * 0.05, strip.instanceCount * 0.5); few.instanceCount = extras * TWINS + Math.round(some); turned.uWide.value = wideFor(some / (table.hairs * TWINS)); other.matrix.multiplyMatrices(round, group.matrixWorld); other.updateMatrixWorld(true); const [from, to] = [common, turned]; from.uKeyWay.value.forEach((way, i) => to.uKeyWay.value[i].copy(way).setZ(-way.z)); from.uAir.value.forEach((part, i) => to.uAir.value[i].copy(part).multiplyScalar(i === 3 ? -1 : 1)); } };
  }

  // ---- which pose she goes from and to, and how far she is on the way
  let pair = ""; function wear(from, to) {
    if (pair === from + to) return; pair = from + to; const [a, b] = [POSES.indexOf(from), POSES.indexOf(to)]; skinShape.setAttribute("position", poseShape[a].at); skinShape.setAttribute("aOutFrom", poseShape[a].out); skinShape.setAttribute("aTo", poseShape[b].at); skinShape.setAttribute("aOutTo", poseShape[b].out); both("aRootFrom", poseHair[a].root); both("aWayFrom", poseHair[a].way); both("aRootTo", poseHair[b].root); both("aWayTo", poseHair[b].way);
    for (let i = 0; i < n; i += 1) { shades.array[i * 4] = grown.shades[a][i]; shades.array[i * 4 + 1] = grown.shades[b][i]; } shades.needsUpdate = true; hairUniforms.uLowFrom.value.copy(bones.poses[from].low); hairUniforms.uLowTo.value.copy(bones.poses[to].low); hairUniforms.uSpan.value.set(bones.poses[from].span, bones.poses[to].span);
  }
  function pose(from, to, mix, turns, sizes, root) { wear(from, to); bones.solve(turns, sizes, root); bones.moved(from, common.uFrom.value); common.uMix.value = mix; if (mix > 0.001) bones.moved(to, common.uTo.value); common.uHead.value.setFromMatrix4(bones.world[head]); eyes.forEach((e, i) => { e.matrix.multiplyMatrices(bones.world[head], e.userData.at); e.matrixWorldNeedsUpdate = true; common.uEyes.value[i].setFromMatrixPosition(e.matrix); common.uEyes.value[i].w = e.matrix.getMaxScaleOnAxis(); }); }
  // Two cameras look at her once a frame: the first lamp's, so that what it cannot see lies in her shadow, and one from under the floor, for the dark right below her.
  const filmed = (size) => { const depth = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); depth.minFilter = depth.magFilter = THREE.NearestFilter; return new THREE.WebGLRenderTarget(size, size, { depthTexture: depth, depthBuffer: true }); };     // a depth picture that is asked to blend its dots reads as nothing at all
  const [film, below] = [filmed(640), filmed(320)], stage = new THREE.Scene(), casts = { uShadeFrom: { value: new THREE.Matrix4() } }, [lampSees, floorSees] = [THREE.BackSide, THREE.FrontSide].map((side) => new THREE.ShaderMaterial({ vertexShader: CAST_VERTEX, fragmentShader: "void main() { gl_FragColor = vec4(1.0); }", uniforms: { ...common, ...casts }, defines: { BONES }, side })), caster = new THREE.Mesh(skinShape, lampSees), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 10), middle = v3(); caster.frustumCulled = false; caster.matrixAutoUpdate = false; stage.add(caster);
  function take(renderer, target, from, at, up, wide, deep, out) {
    eye.left = eye.bottom = -wide; eye.right = eye.top = wide; eye.near = 0; eye.far = deep; eye.position.copy(from); eye.up.copy(up); eye.lookAt(at); eye.updateProjectionMatrix(); eye.updateMatrixWorld(); casts.uShadeFrom.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse); out.copy(casts.uShadeFrom.value);
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(target); renderer.clear(); renderer.render(stage, eye); renderer.setRenderTarget(was);
  }
  // Hands her shape in every pose to the graphics card, a pose a frame. Otherwise each would travel there in the middle of a step, the first time she sits down or gets up. Nothing of it is drawn.
  async function carry(renderer, camera) {
    const scene = new THREE.Scene(), shapes = [strip, over, few], many = shapes.map((shape) => shape.instanceCount), { autoClear } = renderer; scene.add(group); skinShape.setDrawRange(0, 0);
    for (const name of [...POSES, "sit"]) { wear(name, name); for (const shape of shapes) shape.instanceCount = 0; renderer.autoClear = false; renderer.render(scene, camera); renderer.autoClear = autoClear; await nextFrame(); }
    shapes.forEach((shape, i) => { shape.instanceCount = many[i]; }); skinShape.setDrawRange(0, Infinity); scene.remove(group);
  }
  // How long this machine needs to draw a sample of her hairs (SAMPLE), in milliseconds, as large as she is where the page shows her largest. It is drawn on the page's own canvas and drawn over at once (redraw), so nobody sees it; the clock runs
  // until the graphics card says that it is done.
  async function sample(renderer, redraw) {
    const gl = renderer.getContext(), scene = new THREE.Scene(), window_ = renderer.getDrawingBufferSize(new THREE.Vector2()), eye = new THREE.PerspectiveCamera(28, window_.x / window_.y, 0.1, 50), bare = new THREE.Mesh(strip, hairs.material); eye.position.set(0.1, 0.25, 3.9); eye.updateMatrixWorld(); bare.frustumCulled = false; bare.scale.setScalar(common.uCatSize.value); scene.add(bare);
    hairUniforms.uHighAtOne.value = window_.y / (2 * Math.tan((14 * Math.PI) / 180)); const many = strip.instanceCount, wide = hairUniforms.uWide.value, { autoClear } = renderer; let best = Infinity;
    for (let go = 0; go < 3; go += 1) {
      await nextFrame(); strip.instanceCount = SAMPLE; hairUniforms.uWide.value = wideFor(SAMPLE / (table.hairs * TWINS)); renderer.autoClear = false; const from = performance.now(); for (let k = 0; k < 4; k += 1) renderer.render(scene, eye); renderer.autoClear = autoClear; strip.instanceCount = many; hairUniforms.uWide.value = wide;
      const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); redraw(); gl.flush(); while (gl.clientWaitSync(done, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() - from < 600) await new Promise((next) => setTimeout(next, 0)); gl.deleteSync(done); best = Math.min(best, performance.now() - from); if (best > 150) break;
    } return best;
  }
  // Both ways of filming her, made ready for the kind of picture they are drawn into.
  async function ready(renderer) { for (const material of [lampSees, floorSees]) { caster.material = material; const was = renderer.getRenderTarget(); renderer.setRenderTarget(film); const warmed = warm(renderer, eye, stage); renderer.setRenderTarget(was); await warmed; } }
  const from = v3(), up = v3(), [Y, Z] = [v3().set(0, 1, 0), v3().set(0, 0, 1)];
  // wide: how much of the world round her the films show, in metres to each side. ground: the point under her. house: the values that house.js darkens the room with.
  function cast(renderer, wide, ground, house) {
    group.updateWorldMatrix(true, false); caster.matrix.copy(group.matrixWorld); caster.matrixWorld.copy(group.matrixWorld); middle.setFromMatrixPosition(bones.world[bones.at.spine]).applyMatrix4(group.matrixWorld); const way = common.uKeyWay.value[0]; common.uShadeDeep.value = (0.062 * common.uCatSize.value) / (wide * 4); caster.material = lampSees;
    take(renderer, film, from.copy(way).multiplyScalar(wide * 2).add(middle), middle, Math.abs(way.y) > 0.95 ? Z : Y, wide, wide * 4, common.uShadeFrom.value); common.uShade.value = film.depthTexture; if (!house) return; caster.material = floorSees;
    take(renderer, below, from.set(middle.x, ground.y - 0.12, middle.z), up.copy(from).add(Y), Z, wide, wide * 2, house.uCatUnderFrom.value); house.uCatShade.value = film.depthTexture; house.uCatShadeFrom.value.copy(common.uShadeFrom.value); house.uCatUnder.value = below.depthTexture; house.uCatDeep.value.set(wide * 4, wide * 2, wide * 2, wide * 2); house.uCatSpot.value.set(middle.x, ground.y, middle.z, wide * 1.5);
  }
  // Fewer hairs, each a little wider, when she is small in the window or the machine is slow.
  function thin(share) { const some = Math.min(1, Math.max(0.03, share)); strip.instanceCount = extras * TWINS + Math.round(table.hairs * TWINS * some); hairUniforms.uWide.value = wideFor(some); }
  thin(1); wear("sit", "sit"); return { group, bones, pose, mouth, shut, thin, ready, carry, sample, cast, reflection, eyes, skin, hairs, uniforms: common, hair: hairUniforms, count: table.hairs };
}
