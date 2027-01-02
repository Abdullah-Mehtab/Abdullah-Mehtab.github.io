// ABOUTME: Cassie's body and her coat: one skin that sits, lies and stands, some hundred thousand separate hairs on it, her eyes, nose and whiskers.
// ABOUTME: Shape: "Fripouille" by guillaume.bolis (CC BY 4.0), fitted to photos of Cassie, whose own markings colour every hair. What is in the files, and how they were made, is in assets/models/_source/home/README.md.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { nextFrame, warm } from "./warm.js";
import { HINGE, LONGEST, POSES, Skeleton, UNIT, ease } from "./grow.js";

const [SEGMENTS, TWINS] = [3, 2];
const WIDE = 0.0020, SAMPLE = 72000;
const ROW = 512;                 // so many strands lie side by side in the pictures that COMB_FRAGMENT makes of them

const BLANK = Object.assign(new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), { needsUpdate: true });
// ---- light and fur, the same for skin and hair --------------------------------------------------------------------------------------------
const PAINTS = "const vec3 SILVER = vec3(0.480, 0.458, 0.424), BLACK = vec3(0.040, 0.037, 0.036), SNOW = vec3(0.860, 0.835, 0.795), SKIN = vec3(0.62, 0.350, 0.315);";
export const LIGHT = /* glsl */`
uniform vec3 uKeyWay[2]; uniform vec3 uKeyTint[2]; uniform vec3 uAir[4]; uniform vec3 uEdge;
vec3 air(vec3 n) { return max(uAir[0] + uAir[1] * n.x + uAir[2] * n.y + uAir[3] * n.z, uAir[0] * 0.12); }
// The cool light behind her that lifts her off the room, on the velvet of her outline only.
vec3 outline(vec3 n, float facing) { return uEdge * pow(1.0 - facing, 3.0) * clamp(dot(n, vec3(0.28, 0.62, -0.73)) * 0.75 + 0.45, 0.0, 1.0); }
${PAINTS}
`;
// A direction kept as two numbers.
const UNFOLD = /* glsl */`vec3 unfold(vec2 e) { vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0); return normalize(v); }`;
const MOVE = /* glsl */`
attribute vec4 aBones; attribute vec4 aShare; uniform highp sampler2D uBones; uniform float uMix;
// How each of her bones has moved, three rows of numbers to a bone: since the pose she comes from in the first line of the picture, since the one she goes to in the second.
#define BONE(i) texelFetch(uBones, ivec2(i, line), 0)
#define SHARED(b) (BONE(b.x) * aShare.x + BONE(b.y) * aShare.y + BONE(b.z) * aShare.z + BONE(b.w) * aShare.w)
// Which bones: whole numbers handed over as shares of 255, because plain bytes would make some graphics drivers build the whole shader again on the first frame.
void gather(const bool to, out vec4 r0, out vec4 r1, out vec4 r2) { ivec4 b = ivec4(aBones * 255.0 + 0.5) * 3; int line = to ? 1 : 0; r0 = SHARED(b); b += 1; r1 = SHARED(b); b += 1; r2 = SHARED(b); }
vec3 put(vec4 r0, vec4 r1, vec4 r2, vec3 p) { vec4 q = vec4(p, 1.0); return vec3(dot(r0, q), dot(r1, q), dot(r2, q)); }
vec3 lead(vec4 r0, vec4 r1, vec4 r2, vec3 d) { return vec3(dot(r0.xyz, d), dot(r1.xyz, d), dot(r2.xyz, d)); }
// Her lower jaw turns about its hinge. share: 0 above her lips, 1 on her chin.
uniform vec4 uJaw; uniform vec3 uJawAxis; uniform vec4 uEyes[2]; uniform mat3 uHead; uniform vec2 uUp; uniform vec2 uShut; attribute vec4 aFace; attribute vec4 aLid;
${UNFOLD}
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
  for (int i = 0; i < 8; i++) { float a = float(i) * 2.399963, r = sqrt((float(i) + 0.5) / 8.0) * 0.011; float d = textureLod(uShade, q.xy + r * vec2(cos(a), sin(a)), 0.0).r; s += smoothstep(-uShadeDeep, 0.0, d - q.z); } return 1.0 - (1.0 - s / 8.0) * uShadeLoud;
}
`;

// Seen in the mirror (MIRROR): she is drawn once more, turned round at the glass, in front of it by a hair's breadth so that what hangs before the glass still hides her, and only
// where one looks at her through it. uGlass: its middle, how deep it hangs, how wide it is.
const IN_GLASS = `
#ifdef MIRROR
  { float flat_ = gl_Position.w * (uGlass.z - cameraPosition.z) / min(inGlass.z - cameraPosition.z, -0.001) - 0.003 - 0.010 * clamp(1.0 - (uGlass.z - inGlass.z) / 1.3, 0.0, 1.0); gl_Position.z = (projectionMatrix[3][2] - projectionMatrix[2][2] * flat_) / flat_ * gl_Position.w; }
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

// What a place on a hair looks like. c: its colour; way: which way the hair goes there; out: which way the skin under it faces; how: how far out on the hair, how much light gets in between the hairs there, how much of the first lamp, and how thin the skin is
// (an ear) or, below 0, that it is a painted line and no hair; eye: from where one looks.
export const FUR = /* glsl */`
vec3 onHair(vec3 c, vec3 way, vec3 out_, vec3 at, vec4 how, vec3 eye) {
  vec3 T = normalize(way), N = normalize(out_), V = normalize(eye - at); if (how.w < -0.5) return c * (air(N) + 0.13 * uKeyTint[0]);          // the line of her mouth and of her closed lids: dark skin, no fur that could catch a light
  float deep = mix(0.60, 1.0, smoothstep(0.0, 0.80, how.x)) * mix(0.38, 1.0, how.y), tv = dot(T, V), sv = sqrt(max(1.0 - tv * tv, 0.0)), facing = clamp(dot(N, V), 0.0, 1.0); vec3 sum = c * air(normalize(N + 0.25 * V)) * deep;
  for (int i = 0; i < 2; i++) {
    vec3 L = uKeyWay[i]; float past = i == 0 ? how.z : 1.0, tl = dot(T, L), sl = sqrt(max(1.0 - tl * tl, 0.0)), n = dot(N, L), wrap = clamp(n * 0.62 + 0.38, 0.0, 1.0); wrap *= wrap * 0.4 + 0.6; vec3 soft = mix(vec3(1.0, 0.70, 0.52), vec3(1.0), smoothstep(0.05, 0.62, wrap)); float along = sl * sv - tl * tv;
    float gloss = 0.070 * pow(max(along, 0.0), 70.0), sheen = 0.105 * pow(max(along, 0.0), 14.0), through = 0.55 * pow(clamp(-dot(V, L), 0.0, 1.0), 3.0) * pow(1.0 - facing, 2.0) * smoothstep(0.2, 1.0, how.x);
    sum += uKeyTint[i] * mix(0.26, 1.0, past) * deep * (c * soft * wrap * mix(1.0, sl, 0.35) + (vec3(0.8) * gloss + sqrt(c) * sheen) * clamp(n * 0.8 + 0.35, 0.0, 1.0)) + uKeyTint[i] * through * (c * 0.8 + 0.06) * mix(0.35, 1.0, past);
    // Light behind an ear shines through it; and all round her outline the fur catches what comes from behind, like velvet.
    sum += uKeyTint[i] * (how.w * vec3(0.46, 0.18, 0.12) * clamp(-n * 0.9 + 0.1, 0.0, 1.0) * 0.55 + (c * 0.7 + 0.05) * pow(1.0 - facing, 3.5) * clamp(0.65 - 0.65 * dot(V, L) + 0.2 * n, 0.0, 1.0) * mix(0.4, 1.0, past) * 0.50 * smoothstep(0.1, 0.6, how.x) * smoothstep(0.25, 0.95, how.y));
  }
  return sum + outline(N, facing) * (c * 0.7 + 0.10) * smoothstep(0.1, 0.6, how.x) * smoothstep(0.25, 0.95, how.y);
}`;
// From light to what the screen shows, as three.js does it at the end of a shader that draws on the screen. For one that draws into a picture it leaves half of that out.
const SHOWN = `${THREE.ShaderChunk.tonemapping_pars_fragment.replace("uniform float toneMappingExposure;", "const float toneMappingExposure = 1.0;")}
vec3 shown(vec3 c) { return sRGBTransferOETF(vec4(AgXToneMapping(c), 1.0)).rgb; }`;

// Every strand is worked out once a frame, as two dots in a picture full of whole numbers: in the left half where it grows and how it bends, in the right half how wide it is and what it looks like in the light at four places from its root to its tip. The eight
// corners it is drawn with only look that up. If each corner worked out all of it again and every dot of it the light, that alone would be two thirds of what a whole picture of the page costs the graphics card (measured 2026-12-28).
// One picture and not several at once: for several, the graphics driver under Chrome and Edge on Windows builds the whole shader a second time on the first frame, and everything stands still for 0.4 s (measured 2026-12-28).
// The mirror shows her from another side, so there the light is worked out for every dot, from a picture of its own that only a strand's colours and the way its skin faces are written into (MIRROR).
// A strand is a curve from its root over a point to its tip. kind: 0 a hair, 1 a whisker, 2 a piece of the line of her mouth or of her closed lids.
const COMB_VERTEX = "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }";
// How far her hairs grow from the point she stands on at the most, in metres, and how many times as wide as usual one is at the most.
const NUMBERS = "const float SPREAD = 2.0, WIDEST = 4.0;";
const COMB_FRAGMENT = /* glsl */`
precision highp usampler2D; precision highp isampler2D;
layout(location = 0) out highp uvec4 strand_;
uniform usampler2D uRootFrom; uniform usampler2D uRootTo; uniform isampler2D uWayFrom; uniform isampler2D uWayTo; uniform sampler2D uHairBones; uniform sampler2D uHairShare; uniform sampler2D uLook; uniform sampler2D uMore; uniform sampler2D uFace; uniform sampler2D uLid;
uniform vec3 uLowFrom; uniform vec3 uLowTo; uniform vec2 uSpan; uniform float uTime; uniform float uCatSize; uniform vec3 uEye; uniform mat4 uPlace; ${NUMBERS}
${MOVE.replace(/attribute vec4 (\w+);/g, "vec4 $1;")}${LIGHT}${SHADE}${FUR}
${SHOWN}
vec3 chance(int n) { uvec3 v = uvec3(uint(n)) * uvec3(1597334677u, 3812015801u, 2798796415u); v = (v.x ^ v.y ^ v.z) * uvec3(1597334677u, 3812015801u, 2798796415u); return vec3(v) / 4294967295.0; }
uint bytes(vec4 v) { uvec4 b = uvec4(clamp(v, 0.0, 1.0) * 255.0 + 0.5); return b.x | b.y << 8 | b.z << 16 | b.w << 24; }
uint low(uint pair) { return pair & 65535u; }
vec2 folded(vec3 v) { v /= abs(v.x) + abs(v.y) + abs(v.z); return v.z >= 0.0 ? v.xy : (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0); }
void main() {
  // Two strands to a hair, side by side.
  ivec2 here = ivec2(gl_FragCoord.xy); bool second = here.x >= ${ROW}; if (second) here.x -= ${ROW}; ivec2 hair = ivec2(here.x / ${TWINS}, here.y); int strand = here.y * ${ROW} + here.x; aBones = texelFetch(uHairBones, hair, 0); aShare = texelFetch(uHairShare, hair, 0); aFace = texelFetch(uFace, hair, 0); aLid = texelFetch(uLid, hair, 0);
  vec4 aLook = texelFetch(uLook, hair, 0), aMore = texelFetch(uMore, hair, 0), aRootFrom = vec4(texelFetch(uRootFrom, hair, 0)) / 65535.0, aWayFrom = max(vec4(texelFetch(uWayFrom, hair, 0)) / 127.0, -1.0);
  vec3 dice = chance(strand + 11), dice2 = chance(strand + 700001); vec4 r0, r1, r2; gather(false, r0, r1, r2);
  vec3 root = put(r0, r1, r2, aRootFrom.xyz * uSpan.x + uLowFrom), n = lead(r0, r1, r2, unfold(aWayFrom.xy)), g = lead(r0, r1, r2, unfold(aWayFrom.zw)); float shade = aRootFrom.w;
  if (uMix > 0.001) { vec4 aRootTo = vec4(texelFetch(uRootTo, hair, 0)) / 65535.0, aWayTo = max(vec4(texelFetch(uWayTo, hair, 0)) / 127.0, -1.0); gather(true, r0, r1, r2); root = mix(root, put(r0, r1, r2, aRootTo.xyz * uSpan.y + uLowTo), uMix); n = mix(normalize(n), normalize(lead(r0, r1, r2, unfold(aWayTo.xy))), uMix); g = mix(normalize(g), normalize(lead(r0, r1, r2, unfold(aWayTo.zw))), uMix); shade = mix(shade, aRootTo.w, uMix); }
  vec3 laid = n; float jaw = aFace.x, over = face(root, n); if (aMore.z > 0.9) n = laid; else g -= n * dot(g, n) * step(0.001, over); if (uJaw.w != 0.0 && jaw > 0.0) g = swung(g, uJaw.w * jaw);
  mat3 turn = mat3(uPlace) / uCatSize; root = (uPlace * vec4(root, 1.0)).xyz; n = normalize(turn * n); g = normalize(turn * g);
  if (aMore.z < 0.9) { vec3 across = cross(n, g); root += (across * (dice2.x - 0.5) + g * (dice.z - 0.5)) * uCatSize * 0.0125; }
  shade = max(max(shade, behind()), mix(0.92 * aFace.y, lit, closed));          // the shade was worked out with her eyes open, when her lids lie in the dark
  float long_ = aLook.z * ${(LONGEST * UNIT).toFixed(4)}, reach = long_ * uCatSize, wide = uCatSize, kind = 0.0; vec3 bow, tip;
  if (aMore.z > 0.9) {   // stiff, long, a little bent down by its own weight
    kind = aLook.x > 0.5 ? 2.0 : 1.0; reach *= 2.3; float free = 1.0 - aLook.x; vec3 bend = (vec3(0.0, -0.20, 0.0) - g * 0.34) * free; float sway = 0.012 * sin(uTime * 1.3 + dice.x * 6.3) * free; root += g * (1.0 - free) * uCatSize * 0.004; bow = reach * n * 0.5; tip = reach * (n + bend + sway);
    wide *= mix(1.55, (1.9 + 1.2 * aFace.y) * (1.0 - 0.62 * aLook.w * aLook.w), aLook.x);
  } else {
    // Combed along the skin, neighbours leaning the same way, no two alike.
    vec3 b = cross(n, g); float a = (aMore.x * 2.0 - 1.0) * 0.62 + (dice.x - 0.5) * 0.44; g = g * cos(a) + b * sin(a); reach *= 0.66 + 0.62 * dice.y; float up = aLook.w * (0.75 + 0.7 * dice.z) + (aMore.y * 2.0 - 1.0) * 0.12;
    bow = normalize(g + n * (0.42 + up * 1.15)) * reach * 0.40; tip = bow + normalize(g + n * (up * 0.42 - 0.06) + vec3(0.0, -0.10, 0.0) + (dice2 - 0.5) * 0.26) * reach * 0.64; wide *= (0.72 + 0.56 * dice2.x) * mix(0.62, 1.0, smoothstep(0.02, 0.09, long_));
  }
  if (aFace.y <= 0.0 && aLid.x > 0.5) wide *= 1.0 - smoothstep(0.02, 0.10, -uJaw.w);          // nothing grows inside her mouth
  wide *= 1.0 - aFace.y * (1.0 - smoothstep(0.35, 0.95, over));                          // nor on a lid that is still under the eye
  // Black hairs, silver hairs, white ones, and among the silver always a few that are neither: that is what makes grey fur look like fur.
  float dark = aLook.x, white = aLook.y; if (kind < 0.5) { dark = max(dark * (1.0 - 0.80 * closed), 0.96 * over * smoothstep(0.55, 0.95, aLid.w)); white = mix(white, max(white, 0.60), closed); } float mixed = (1.0 - abs(2.0 * dark - 1.0)) * 0.42 + 0.08 * (1.0 - white); dark = clamp(dark + (dice2.y - 0.5) * mixed, 0.0, 1.0); dark = mix(dark, 0.0, step(0.97, dice2.z) * 0.5);
  vec3 pale = mix(SILVER, SNOW, white), end = mix(pale * (0.90 + 0.20 * dice2.z), BLACK, smoothstep(0.02, 0.92, dark)), foot = mix(pale * 1.05, mix(SILVER * 0.55, BLACK, 0.45), dark), pink = SKIN * 0.9; end = mix(end, pink, aMore.w * 0.45); foot = mix(foot, pink, aMore.w * 0.45);
  if (kind > 0.5) end = foot = mix(vec3(0.92, 0.90, 0.87), mix(vec3(0.105, 0.058, 0.052), vec3(0.036, 0.025, 0.023), aFace.y), aLook.x);
  float thin = aMore.z * 2.0; if (kind > 0.5) { shade = 1.0; thin = kind > 1.5 ? -1.0 : 0.0; }
#ifdef MIRROR
  strand_ = uvec4(bytes(vec4(sqrt(foot), shade)), bytes(vec4(sqrt(end), 0.0)), packSnorm2x16(folded(n)), bytes(vec4(aMore.z)));          // colours as roots, because eight bits are too coarse for the dark ones
#else
  // Her roots lie within SPREAD of the point she stands on, so 16 bits are enough for each of the three numbers.
  if (!second) { vec3 at = (root - uPlace[3].xyz) / SPREAD; strand_ = uvec4(packSnorm2x16(at.xy), low(packSnorm2x16(at.zz)) | packHalf2x16(bow.xx) << 16, packHalf2x16(bow.yz), packHalf2x16(tip.xy)); return; }
  float lamp = max(open(root, n, reach * 0.35), 0.75 * behind()); uint seen[4];
  for (int i = 0; i < (second ? 4 : 0); i++) { float t = float(i) / 3.0; seen[i] = bytes(vec4(shown(onHair(mix(foot, end, smoothstep(0.05, 0.55, t)), (1.0 - 2.0 * t) * bow + t * tip, n, root + 2.0 * t * (1.0 - t) * bow + t * t * tip, vec4(kind > 1.5 ? 1.0 : t, shade, lamp, thin), uEye)), 0.0)); }
  strand_ = uvec4(low(packHalf2x16(tip.zz)) | uint(clamp(sqrt(wide / uCatSize / WIDEST), 0.0, 1.0) * 255.0 + 0.5) << 16 | uint(kind < 1.5 ? kind : 2.0 + aFace.y * 253.0) << 24, seen[0] | seen[1] << 24, seen[1] >> 8 | seen[2] << 16, seen[2] >> 16 | seen[3] << 8);
#endif
}`;

const HAIR_VERTEX = /* glsl */`${GLASS}
uniform highp usampler2D uComb; uniform mat4 uPlace; uniform float uCatSize; uniform float uHighAtOne; uniform float uWide; ${NUMBERS}
varying vec4 vCol;
vec4 shares(uint b) { return vec4(b & 255u, (b >> 8) & 255u, (b >> 16) & 255u, b >> 24) / 255.0; }
#ifdef MIRROR
uniform highp usampler2D uCombTurned; varying vec3 vWay; varying vec3 vOut; varying vec3 vAt; varying vec4 vHow;
${UNFOLD}
#else
uniform float uGone;
__SKY__
#endif
void main() {
  ivec2 strand = ivec2(gl_InstanceID % ${ROW}, gl_InstanceID / ${ROW}); uvec4 a = texelFetch(uComb, strand, 0), b = texelFetch(uComb, strand + ivec2(${ROW}, 0), 0);
  vec3 root = uPlace[3].xyz + SPREAD * vec3(unpackSnorm2x16(a.x), unpackSnorm2x16(a.y).x), bow = vec3(unpackHalf2x16(a.y >> 16).x, unpackHalf2x16(a.z)), tip = vec3(unpackHalf2x16(a.w), unpackHalf2x16(b.x).x); float kind = float(b.x >> 24), t = position.y, broad = float((b.x >> 16) & 255u) / 255.0;
  // How much of what is behind it a hair lets through, from its root to its tip.
  float wide = uWide * uCatSize * WIDEST * broad * broad * (kind < 0.5 ? 1.0 - 0.88 * pow(t, 1.7) : kind < 1.5 ? 1.0 - 0.78 * t : 1.0), there = kind < 0.5 ? mix(1.0, 0.72, t) : kind < 1.5 ? mix(1.0, 0.45, t) : 0.70 + 0.25 * (kind - 2.0) / 253.0;
#ifdef MIRROR
  root.z = 2.0 * uGlass.z - root.z; bow.z = -bow.z; tip.z = -tip.z;
#endif
  vec3 at = root + 2.0 * t * (1.0 - t) * bow + t * t * tip, way = (1.0 - 2.0 * t) * bow + t * tip;
  vec4 seen = viewMatrix * vec4(at, 1.0); vec3 w = (viewMatrix * vec4(way, 0.0)).xyz; vec2 side = normalize(vec2(-w.y, w.x) + 1e-7); float px = uHighAtOne / max(-seen.z, 0.05), full = wide * px, drawn = max(full, 1.1), much = clamp(full / drawn, 0.0, 1.0) * there;
  seen.xy += side * position.x * drawn * 0.5 / px; gl_Position = projectionMatrix * seen; vec3 inGlass = at; ${IN_GLASS}
#ifdef MIRROR
  uvec4 c = texelFetch(uCombTurned, strand, 0); vec4 foot = shares(c.x), end = shares(c.y); vOut = unfold(unpackSnorm2x16(c.z)); vOut.z = -vOut.z; vWay = way; vAt = at; vCol = vec4(mix(foot.rgb * foot.rgb, end.rgb * end.rgb, smoothstep(0.05, 0.55, t)), much); vHow = vec4(kind > 1.5 ? 1.0 : t, foot.a, 1.0, kind < 0.5 ? shares(c.w).x * 2.0 : kind > 1.5 ? -1.0 : 0.0);
#else
  int place = int(t * 3.0 + 0.5); vCol = vec4(shares(place == 0 ? b.y : place == 1 ? b.y >> 24 | b.z << 8 : place == 2 ? b.z >> 16 | b.w << 16 : b.w >> 8).rgb, much); if (uGone > 0.0) vCol.rgb = mix(vCol.rgb, skyAt((gl_Position.xy / gl_Position.w * 0.5 + 0.5) * uWindow), uGone);
#endif
}`;
const HAIR_FRAGMENT = /* glsl */`${GLASS}
varying vec4 vCol;
#ifdef MIRROR
uniform float uGone; varying vec3 vWay; varying vec3 vOut; varying vec3 vAt; varying vec4 vHow;
${LIGHT}${FUR}
__SKY__
void main() { ${THROUGH_GLASS}
  vec3 sum = onHair(vCol.rgb, vWay, vOut, vAt, vHow, cameraPosition);
  ${GLASS_TINT}
  gl_FragColor = vec4(sum, vCol.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb = mix(gl_FragColor.rgb, skyAt(gl_FragCoord.xy), uGone);
}
#else
void main() { gl_FragColor = vCol; }
#endif`;

const SKIN_VERTEX = /* glsl */`${GLASS}
attribute vec3 aOutFrom; attribute vec3 aTo; attribute vec3 aOutTo; attribute vec2 aShades; attribute vec4 aFur; attribute vec3 aKind; attribute vec3 aPlain; uniform float uCatSize;
varying vec4 vFur; varying vec3 vKind; varying vec3 vOut; varying vec3 vAt; varying float vShade; varying vec3 vPlain; varying float vPast; varying float vBehind;
${MOVE}${SHADE}
void main() {
  vec4 r0, r1, r2; gather(false, r0, r1, r2); vec3 at = put(r0, r1, r2, position), n = normalize(lead(r0, r1, r2, aOutFrom)); vShade = aShades.x;
  if (uMix > 0.001) { gather(true, r0, r1, r2); at = mix(at, put(r0, r1, r2, aTo), uMix); n = normalize(mix(n, normalize(lead(r0, r1, r2, aOutTo)), uMix)); vShade = mix(vShade, aShades.y, uMix); }
  float over = face(at, n); vShade = max(max(vShade, behind()), mix(0.92 * aFace.y, lit, closed));
  vec4 w = modelMatrix * vec4(at, 1.0); vAt = w.xyz; vOut = normalize(mat3(modelMatrix) * n); vBehind = behind(); vFur = aFur; vFur.x = max(vFur.x * (1.0 - 0.85 * closed), 0.9 * over * smoothstep(0.55, 0.95, aLid.w)); vFur.y = mix(vFur.y, max(vFur.y, 0.60), closed); vKind = aKind; vPlain = aPlain; gl_Position = projectionMatrix * viewMatrix * w; vec3 inGlass = w.xyz; ${IN_GLASS} vPast = max(open(w.xyz, vOut, 0.02 * uCatSize), 0.75 * behind());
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

const EYE_VERTEX = /* glsl */`${GLASS}uniform float uBack; varying vec3 vBall; varying vec3 vOut; varying vec3 vAt; varying vec3 vLook; varying float vAcross; void main() { vBall = position; vAcross = sign((modelMatrix * vec4(0.0, 0.0, 1.0, 0.0)).x); vOut = normalize(mat3(modelMatrix) * position); vec4 w = modelMatrix * vec4(position - vec3(uBack, 0.0, 0.0), 1.0); vAt = w.xyz; vLook = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - position; gl_Position = projectionMatrix * viewMatrix * w; vec3 inGlass = w.xyz; ${IN_GLASS} }`;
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

export const filmed = (size) => { const depth = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); depth.minFilter = depth.magFilter = THREE.NearestFilter; return new THREE.WebGLRenderTarget(size, size, { depthTexture: depth, depthBuffer: true }); };          // a depth picture that is asked to blend its dots reads as nothing at all

// Another cat is drawn by the same shaders with colours of its own (looks, play/kin.js): what is a number in hers is told to them there. The small black mark beside her nose is hers alone, and the lamp's picture of another cat is a quarter of one that all four share (play/shades.js).
const OTHERS = [[PAINTS, "uniform vec3 SILVER; uniform vec3 BLACK; uniform vec3 SNOW; uniform vec3 SKIN; uniform vec3 uRim; uniform vec3 uIris[2];"], ["vec3(0.400, 0.330, 0.072), vec3(0.270, 0.178, 0.028)", "uIris[0], uIris[1]"], ["rim = vec3(0.0040, 0.0032, 0.0032) * light", "rim = uRim * light"], ["vec3(0.012, 0.010, 0.010), smoothstep(0.35, 0.8, vFur.x)", "uRim, smoothstep(0.35, 0.8, vFur.x)"], ["max(max(mark * 0.92, hole * 0.95), line)", "max(hole * 0.95, line)"], ["/ 8.0) * 0.011;", "/ 8.0) * 0.0055;"]], dressed = (text) => OTHERS.reduce((all, [hers, its]) => all.replace(hers, its), text);

// Her bones, her shaders and everything that moves them. Her shape and her hairs come later, with fill(): they take a while to grow, and meanwhile the shaders can be got ready. looks: the colours of another cat.
export function buildCoat(table, sky, looks = null) {
  const bones = new Skeleton(table), n = table.corners, head = bones.at.head, BONES = bones.count, v3 = () => new THREE.Vector3(); let poseShape = [], poseHair = [], poseShade = [], extras = 0, most = 1; const moved = new THREE.DataTexture(new Float32Array(BONES * 3 * 4 * 2), BONES * 3, 2, THREE.RGBAFormat, THREE.FloatType), [sinceFrom, sinceTo] = [0, 1].map((line) => moved.image.data.subarray(line * BONES * 12, (line + 1) * BONES * 12)); moved.needsUpdate = true;
  const common = { uBones: { value: moved }, uMix: { value: 0 }, uCatSize: { value: 1 }, uGone: { value: 0 }, uTime: { value: 0 }, uJaw: { value: new THREE.Vector4() }, uJawAxis: { value: v3().set(0, 0, 1) }, uEyes: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uHead: { value: new THREE.Matrix3() }, uUp: { value: new THREE.Vector2() }, uShut: { value: new THREE.Vector2() }, uKeyWay: { value: [v3().set(-0.4, 0.8, 0.45).normalize(), v3().set(0.6, 0.4, -0.7).normalize()] }, uKeyTint: { value: [new THREE.Color(1, 1, 1), new THREE.Color(0, 0, 0)] }, uAir: { value: [v3().setScalar(0.4), v3(), v3().setScalar(0.1), v3()] }, uEdge: { value: new THREE.Color(0, 0, 0) }, uShade: { value: BLANK }, uShadeFrom: { value: new THREE.Matrix4() }, uShadeDeep: { value: 0.012 }, uShadeLoud: { value: 1 }, ...sky.uniforms, ...(looks ? { SILVER: { value: v3().set(...looks.pale) }, BLACK: { value: v3().set(...looks.dark) }, SNOW: { value: v3().set(...looks.white) }, SKIN: { value: v3().set(...looks.skin) }, uRim: { value: v3().set(...looks.rim) }, uIris: { value: looks.iris.map((c) => v3().set(...c)) } } : {}) };
  const own = looks ? dressed : (text) => text, say = (text) => own(text.replace("__SKY__", sky.code)), group = new THREE.Group();
  const skinShape = new THREE.BufferGeometry(), shades = new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true); skinShape.boundingSphere = new THREE.Sphere(v3(), Infinity);
  const skin = new THREE.Mesh(skinShape, new THREE.ShaderMaterial({ vertexShader: own(SKIN_VERTEX), fragmentShader: say(SKIN_FRAGMENT), uniforms: common, defines: { BONES } })); skin.frustumCulled = false; group.add(skin);

  const strip = new THREE.InstancedBufferGeometry(), edge = [], ids = []; for (let i = 0; i <= SEGMENTS; i += 1) { edge.push(-1, i / SEGMENTS, 0, 1, i / SEGMENTS, 0); if (i < SEGMENTS) { const a = i * 2; ids.push(a, a + 1, a + 3, a, a + 3, a + 2); } } strip.setAttribute("position", new THREE.BufferAttribute(new Float32Array(edge), 3)); strip.setIndex(ids); strip.boundingSphere = new THREE.Sphere(v3(), Infinity);
  // Her whiskers and her mouth come first in the list and are drawn once more at the end, or the hairs of her cheeks would be painted over them.
  const like = () => { const shape = new THREE.InstancedBufferGeometry(); shape.setAttribute("position", strip.attributes.position); shape.setIndex(ids); shape.boundingSphere = strip.boundingSphere; return shape; }, over = like(), few = like();
  const hairUniforms = { ...common, uPlace: { value: new THREE.Matrix4() }, uComb: { value: null }, uHighAtOne: { value: 1000 }, uWide: { value: WIDE } };
  const hairs = new THREE.Mesh(strip, new THREE.ShaderMaterial({ vertexShader: say(HAIR_VERTEX), fragmentShader: say(HAIR_FRAGMENT), uniforms: hairUniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true })); hairs.frustumCulled = false; const whiskersOver = new THREE.Mesh(over, hairs.material); whiskersOver.frustumCulled = false; whiskersOver.renderOrder = 1; group.add(hairs, whiskersOver);
  // The comb: one triangle over the whole picture. aside: the one for the mirror, which is only drawn while she is seen in there.
  const combUniforms = { ...common, ...Object.fromEntries(["uRootFrom", "uRootTo", "uWayFrom", "uWayTo", "uHairBones", "uHairShare", "uLook", "uMore", "uFace", "uLid"].map((name) => [name, { value: null }])), uLowFrom: { value: v3() }, uLowTo: { value: v3() }, uSpan: { value: new THREE.Vector2(1, 1) }, uEye: { value: v3() }, uPlace: hairUniforms.uPlace };
  const whole = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), anywhere = new THREE.Camera(), comber = (wide, defines) => {
    const mesh = new THREE.Mesh(whole, new THREE.ShaderMaterial({ vertexShader: COMB_VERTEX, fragmentShader: own(COMB_FRAGMENT), glslVersion: THREE.GLSL3, uniforms: combUniforms, defines: { BONES, ...defines }, blending: THREE.NoBlending, depthTest: false, depthWrite: false, toneMapped: false })); mesh.frustumCulled = false;
    return { mesh, picture: new THREE.WebGLRenderTarget(wide, 1, { format: THREE.RGBAIntegerFormat, internalFormat: "RGBA32UI", type: THREE.UnsignedIntType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }) };
  }, combing = comber(ROW * 2, {}); let aside = null; hairUniforms.uComb.value = combing.picture.texture;

  // ---- her eyes, on the bone of her head
  const glint = { value: 1 }, ball = new THREE.SphereGeometry(1, 48, 32).rotateZ(Math.PI / 2), eyes = [1, -1].map((side) => { const uniforms = { ...common, uWideOpen: { value: 0.55 }, uLids: { value: 1 }, uBack: { value: 0 }, uGaze: { value: new THREE.Vector2() }, uSide: { value: side }, uGlint: glint }; const mesh = new THREE.Mesh(ball, new THREE.ShaderMaterial({ vertexShader: EYE_VERTEX, fragmentShader: say(EYE_FRAGMENT), uniforms })); mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; mesh.userData.at = new THREE.Matrix4().makeTranslation(...[0, 1, 2].map((i) => table.eye[i] * (i === 2 ? side : 1) - table.joints[head][i])).multiply(new THREE.Matrix4().makeRotationY(-side * table.eyeTurn)).scale(v3().setScalar(table.eyeRadius)); group.add(mesh); return mesh; });

  // ---- her tongue: a small wet pink thing that only shows while she washes or drinks
  const TONGUE_FRAGMENT = `varying vec3 vBall; varying vec3 vOut; varying vec3 vAt; varying vec3 vLook; ${LIGHT} void main() { vec3 N = normalize(vOut), V = normalize(cameraPosition - vAt), c = vec3(0.66, 0.255, 0.245) * (0.82 + 0.18 * smoothstep(0.0, 0.5, abs(vBall.z))); vec3 sum = c * air(N); for (int i = 0; i < 2; i++) sum += uKeyTint[i] * (c * clamp(dot(N, uKeyWay[i]) * 0.7 + 0.3, 0.0, 1.0) + 0.10 * pow(max(dot(N, normalize(uKeyWay[i] + V)), 0.0), 26.0)); gl_FragColor = vec4(sum, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`, tongue = new THREE.Mesh(ball, new THREE.ShaderMaterial({ vertexShader: EYE_VERTEX, fragmentShader: own(TONGUE_FRAGMENT), uniforms: { ...common, uBack: { value: 0 } } })); tongue.matrixAutoUpdate = false; tongue.frustumCulled = false; tongue.visible = false; group.add(tongue);
  const licking = new THREE.Matrix4(), place = v3(), size = v3(), lean = new THREE.Quaternion();
  // The balls sink back once the lids are over them, not before, or the skin that waits underneath would show through.
  function shut(left, right) { common.uShut.value.set(1 - left, 1 - right); [left, right].forEach((open, i) => { const u = eyes[i].material.uniforms; u.uLids.value = open; u.uBack.value = 0.27 * ease(1 - open, 0.84, 1); }); }
  // jaw: how far her mouth is open, 0 to 1. out: how far her tongue is out, 0 to 1. To be called after pose().
  function mouth(jaw, out) {
    const world = bones.world[head]; common.uJaw.value.set(HINGE[0] - table.joints[head][0], HINGE[1] - table.joints[head][1], 0, 0).setW(1).applyMatrix4(world); common.uJaw.value.w = -0.46 * jaw; common.uJawAxis.value.setFromMatrixColumn(world, 2).normalize(); tongue.visible = out > 0.02; if (!tongue.visible) return;
    licking.compose(place.set(438 + 5.5 * out - table.joints[head][0], 351.2 - 4.5 * out - table.joints[head][1], 0), lean.setFromAxisAngle(size.set(0, 0, 1), -0.75), size.set(3.0 + 5.2 * out, 1.5, 4.3)); tongue.matrix.multiplyMatrices(world, licking); tongue.matrixWorldNeedsUpdate = true;
  }

  // inGlass: how many of the strands the mirror shows when so many are drawn of her outside.
  const wideFor = (share) => WIDE / Math.sqrt(share) ** 0.92, inGlass = (drawn = Infinity) => extras * TWINS + Math.round(Math.min(table.hairs * TWINS * 0.05, drawn * 0.5));
  // ---- what the mirror in the hall shows of her: the same skin, hairs and eyes, with lamps and light turned round as well
  function reflection(glass) {
    const turned = { uKeyWay: { value: [v3(), v3()] }, uAir: { value: [v3(), v3(), v3(), v3()] }, uEdge: { value: new THREE.Color(0, 0, 0) }, uShade: { value: BLANK }, uShadeLoud: { value: 0 }, uGlass: glass, uWide: { value: WIDE }, uCombTurned: { value: null } }, other = new THREE.Group(), round = new THREE.Matrix4().makeScale(1, 1, -1).setPosition(0, 0, 2 * glass.value.z); other.matrixAutoUpdate = false; other.visible = false; aside = comber(ROW, { MIRROR: 1 }); aside.picture.setSize(ROW, Math.ceil(inGlass() / ROW)); turned.uCombTurned.value = aside.picture.texture;
    for (const mesh of [skin, hairs, ...eyes]) { const { vertexShader, fragmentShader, uniforms, defines, side, transparent, depthWrite, forceSinglePass } = mesh.material, twin = new THREE.Mesh(mesh === hairs ? few : mesh.geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...uniforms, ...turned }, defines: { ...defines, MIRROR: 1 }, side, transparent, depthWrite, forceSinglePass })); twin.matrixAutoUpdate = false; twin.matrix = mesh.matrix; twin.frustumCulled = false; if (transparent) twin.renderOrder = -1; other.add(twin); }
    // She is small in there, and hardly anybody looks: a few of her hairs will do, each as much wider. To be called when the rest of her is ready to be drawn. seen: whether she is anywhere near the glass.
    return { group: other, ready: (renderer) => combReady(renderer, aside), show(seen) { other.visible = aside.wanted = seen && other.parent !== null; if (!other.visible) return; few.instanceCount = inGlass(strip.instanceCount); turned.uWide.value = wideFor((few.instanceCount - extras * TWINS) / (table.hairs * TWINS)); other.matrix.multiplyMatrices(round, group.matrixWorld); other.updateMatrixWorld(true); const [from, to] = [common, turned]; from.uKeyWay.value.forEach((way, i) => to.uKeyWay.value[i].copy(way).setZ(-way.z)); from.uAir.value.forEach((part, i) => to.uAir.value[i].copy(part).multiplyScalar(i === 3 ? -1 : 1)); } };
  }

  // ---- which pose she goes from and to, and how far she is on the way
  let pair = ""; function wear(from, to) {
    if (pair === from + to) return; pair = from + to; const [a, b] = [POSES.indexOf(from), POSES.indexOf(to)]; skinShape.setAttribute("position", poseShape[a].at); skinShape.setAttribute("aOutFrom", poseShape[a].out); skinShape.setAttribute("aTo", poseShape[b].at); skinShape.setAttribute("aOutTo", poseShape[b].out); combUniforms.uRootFrom.value = poseHair[a].root; combUniforms.uWayFrom.value = poseHair[a].way; combUniforms.uRootTo.value = poseHair[b].root; combUniforms.uWayTo.value = poseHair[b].way;
    for (let i = 0; i < n; i += 1) { shades.array[i * 4] = poseShade[a][i]; shades.array[i * 4 + 1] = poseShade[b][i]; } shades.needsUpdate = true; combUniforms.uLowFrom.value.copy(bones.poses[from].low); combUniforms.uLowTo.value.copy(bones.poses[to].low); combUniforms.uSpan.value.set(bones.poses[from].span, bones.poses[to].span);
  }
  function pose(from, to, mix, turns, sizes, root) { wear(from, to); bones.solve(turns, sizes, root); bones.moved(from, sinceFrom); common.uMix.value = mix; if (mix > 0.001) bones.moved(to, sinceTo); moved.needsUpdate = true; common.uHead.value.setFromMatrix4(bones.world[head]); eyes.forEach((e, i) => { e.matrix.multiplyMatrices(bones.world[head], e.userData.at); e.matrixWorldNeedsUpdate = true; common.uEyes.value[i].setFromMatrixPosition(e.matrix); common.uEyes.value[i].w = e.matrix.getMaxScaleOnAxis(); }); }
  // Two cameras look at her once a frame: the first lamp's, so that what it cannot see lies in her shadow, and one from under the floor, for the dark right below her.
  const [film, below] = [filmed(640), filmed(320)], stage = new THREE.Scene(), casts = { uShadeFrom: { value: new THREE.Matrix4() } }, [lampSees, floorSees] = [THREE.BackSide, THREE.FrontSide].map((side) => new THREE.ShaderMaterial({ vertexShader: CAST_VERTEX, fragmentShader: "void main() { gl_FragColor = vec4(1.0); }", uniforms: { ...common, ...casts }, defines: { BONES }, side })), caster = new THREE.Mesh(skinShape, lampSees), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 10), middle = v3(); caster.frustumCulled = false; caster.matrixAutoUpdate = false; stage.add(caster);
  // corner: where in the target its picture goes, one quarter of it, for a cat that shares it with others.
  const quarter = new THREE.Matrix4(); function take(renderer, target, from, at, up, wide, deep, out, corner = null) {
    eye.left = eye.bottom = -wide; eye.right = eye.top = wide; eye.near = 0; eye.far = deep; eye.position.copy(from); eye.up.copy(up); eye.lookAt(at); eye.updateProjectionMatrix(); eye.updateMatrixWorld(); casts.uShadeFrom.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse); out.copy(casts.uShadeFrom.value); if (corner) { const half = target.width / 2, [x, y] = corner; target.viewport.set(x * half, y * half, half, half); target.scissor.copy(target.viewport); target.scissorTest = true; out.premultiply(quarter.makeScale(0.5, 0.5, 1).setPosition(x - 0.5, y - 0.5, 0)); }
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(target); renderer.clear(); renderer.render(stage, eye); renderer.setRenderTarget(was);
  }
  // Hands her shape in every pose to the graphics card, a pose a frame. Otherwise each would travel there in the middle of a step, the first time she sits down or gets up. Nothing of it is drawn.
  async function carry(renderer, camera) {
    const scene = new THREE.Scene(), { autoClear } = renderer; scene.add(group); skinShape.setDrawRange(0, 0); hairs.visible = whiskersOver.visible = false;
    for (const name of [...POSES, "sit"]) { wear(name, name); comb(renderer, ROW, camera.position); renderer.autoClear = false; renderer.render(scene, camera); renderer.autoClear = autoClear; await nextFrame(); }
    hairs.visible = whiskersOver.visible = true; skinShape.setDrawRange(0, Infinity); scene.remove(group);
  }
  // How long this machine needs to draw a sample of her hairs (SAMPLE), in milliseconds, as large as she is where the page shows her largest, in a picture so many dots high. It is drawn on the page's own canvas and drawn over at once (redraw), so nobody sees it; the clock runs
  // until the graphics card says that it is done.
  async function sample(renderer, redraw, high) {
    const gl = renderer.getContext(), scene = new THREE.Scene(), window_ = renderer.getDrawingBufferSize(new THREE.Vector2()), eye = new THREE.PerspectiveCamera(28, window_.x / high, 0.1, 50), bare = new THREE.Mesh(strip, hairs.material), large = common.uCatSize.value, there = new THREE.Matrix4().makeScale(large, large, large); eye.position.set(0.1, 0.25, 3.9); eye.setViewOffset(window_.x, high, 0, 0, window_.x, window_.y); eye.updateMatrixWorld(); bare.frustumCulled = false; scene.add(bare);
    hairUniforms.uHighAtOne.value = high / (2 * Math.tan((14 * Math.PI) / 180)); const many = strip.instanceCount, wide = hairUniforms.uWide.value, { autoClear } = renderer; let best = Infinity;
    for (let go = 0; go < 3; go += 1) {
      await nextFrame(); strip.instanceCount = SAMPLE; hairUniforms.uWide.value = wideFor(SAMPLE / (table.hairs * TWINS)); renderer.autoClear = false; const from = performance.now(); for (let k = 0; k < 4; k += 1) { comb(renderer, SAMPLE, eye.position, there); renderer.render(scene, eye); } renderer.autoClear = autoClear; strip.instanceCount = many; hairUniforms.uWide.value = wide;
      const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); redraw(); gl.flush(); while (gl.clientWaitSync(done, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() - from < 600) await new Promise((next) => setTimeout(next, 0)); gl.deleteSync(done); best = Math.min(best, performance.now() - from); if (best > 150) break;
    } return best;
  }
  // Both ways of filming her, made ready for the kind of picture they are drawn into.
  const into = (renderer, picture, things, camera) => { const was = renderer.getRenderTarget(); renderer.setRenderTarget(picture); const warmed = warm(renderer, camera, things); renderer.setRenderTarget(was); return warmed; }, combReady = (renderer, { picture, mesh }) => into(renderer, picture, mesh, anywhere);
  const ready = (renderer) => Promise.all([...[lampSees, floorSees].map((material) => { caster.material = material; return into(renderer, film, stage, eye); }), combReady(renderer, combing)]);
  // Works out so many strands for this frame, as they are seen from the eye, wherever she stands (place). What the pictures held before does not matter, and a phone need not fetch it for that.
  function comb(renderer, count, from, place = group.matrixWorld) {
    const was = renderer.getRenderTarget(), gl = renderer.getContext(), { autoClear } = renderer; combUniforms.uPlace.value.copy(place); combUniforms.uEye.value.copy(from); renderer.autoClear = false;
    for (const [{ picture, mesh }, many] of aside?.wanted ? [[combing, count], [aside, few.instanceCount]] : [[combing, count]]) { picture.viewport.w = picture.scissor.w = Math.min(picture.height, Math.ceil(many / ROW)); renderer.setRenderTarget(picture); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]); renderer.render(mesh, anywhere); }
    renderer.autoClear = autoClear; renderer.setRenderTarget(was);
  }
  const from = v3(), up = v3(), [Y, Z] = [v3().set(0, 1, 0), v3().set(0, 0, 1)];
  // wide: how much of the world round her the films show, in metres to each side. ground: the point under her. house: the values that house.js darkens the room with. low: how far below that point the camera under her stands. shared: the two pictures another cat is filmed into, and which quarter of them is its own.
  function cast(renderer, wide, ground, house, low = 0.12, shared = null) {
    const [lamps, floors, corner] = shared ? [shared.film, shared.below, shared.corner] : [film, below, null];
    group.updateWorldMatrix(true, false); caster.matrix.copy(group.matrixWorld); caster.matrixWorld.copy(group.matrixWorld); middle.setFromMatrixPosition(bones.world[bones.at.spine]).applyMatrix4(group.matrixWorld); const way = common.uKeyWay.value[0]; common.uShadeDeep.value = (0.062 * common.uCatSize.value) / (wide * 4); caster.material = lampSees;
    take(renderer, lamps, from.copy(way).multiplyScalar(wide * 2).add(middle), middle, Math.abs(way.y) > 0.95 ? Z : Y, wide, wide * 4, common.uShadeFrom.value, corner); common.uShade.value = lamps.depthTexture; if (!house) return; caster.material = floorSees;
    take(renderer, floors, from.set(middle.x, ground.y - low, middle.z), up.copy(from).add(Y), Z, wide, wide * 2, house.uCatUnderFrom.value, corner); house.uCatShade.value = lamps.depthTexture; house.uCatShadeFrom.value.copy(common.uShadeFrom.value); house.uCatUnder.value = floors.depthTexture; house.uCatDeep.value.set(wide * 4, wide * 2, wide * 2, wide * 2); house.uCatSpot.value.set(middle.x, ground.y, middle.z, wide * 1.5);
  }
  // Fewer hairs, each a little wider, when she is small in the window or the machine is slow. No more than have grown (most).
  function thin(share) { const some = Math.min(most, Math.max(0.03, share)); strip.instanceCount = extras * TWINS + Math.round(table.hairs * TWINS * some); hairUniforms.uWide.value = wideFor(some); }
  // grown: what growCoat (grow.js) worked out from the same table.
  function fill({ ids, skins, plain, boneOf, shareOf, fur, kind, skinFace, skinLid, roots, ways, hairBone, hairShare, look, more, faces, lidded, ...grown }) {
    skinShape.dispose(); for (const { value } of Object.values(combUniforms)) if (value?.isDataTexture && value !== moved) value.dispose(); for (const { root, way } of poseHair) { root.dispose(); way.dispose(); } pair = "";          // what the graphics card holds of an earlier, thinner coat
    const each = (list, size, whole) => new THREE.BufferAttribute(list, size, whole), quad = (list, size) => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(list, 4), size, 0, true); skinShape.setIndex(each(ids, 1)); poseShape = skins.map(({ at, out }) => ({ at: each(at, 3), out: each(out, 3) })); poseShade = grown.shades; extras = grown.extras; most = grown.many / table.hairs; over.instanceCount = extras * TWINS;
    for (const [name, attribute] of Object.entries({ aBones: each(boneOf, 4, true), aShare: each(shareOf, 4, true), aFur: quad(fur, 4), aFace: each(skinFace, 4, true), aLid: each(skinLid, 4, true), aKind: quad(kind, 3), aPlain: each(plain, 3), aShades: shades })) skinShape.setAttribute(name, attribute);
    // Everything about a hair is a dot in a picture, half as wide as a row of strands, because it has two of them.
    const wide = ROW / TWINS, rows = Math.ceil((extras + grown.many) / wide), sheet = (list, format, type) => { const all = new list.constructor(wide * rows * 4); all.set(list); return Object.assign(new THREE.DataTexture(all, wide, rows, format, type), { needsUpdate: true }); };
    for (const [name, list] of Object.entries({ uHairBones: hairBone, uHairShare: hairShare, uLook: look, uMore: more, uFace: faces, uLid: lidded })) combUniforms[name].value = sheet(list, THREE.RGBAFormat, THREE.UnsignedByteType); poseHair = POSES.map((_, p) => ({ root: sheet(roots[p], THREE.RGBAIntegerFormat, THREE.UnsignedShortType), way: sheet(ways[p], THREE.RGBAIntegerFormat, THREE.ByteType) }));
    combing.picture.setSize(ROW * 2, rows); thin(1); wear("sit", "sit");
  }
  return { group, bones, fill, pose, mouth, shut, thin, ready, carry, sample, cast, comb: (renderer, from) => comb(renderer, strip.instanceCount, from), reflection, eyes, skin, hairs, uniforms: common, hair: hairUniforms, count: table.hairs, get most() { return most; } };
}
