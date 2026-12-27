// ABOUTME: Cassie's body and her coat: one skin that sits, lies and stands, some hundred thousand separate hairs on it, her eyes, nose and whiskers.
// ABOUTME: Shape: "Fripouille" by guillaume.bolis (CC BY 4.0), fitted to photos of Cassie, whose own markings colour every hair. What is in the files, and how they were made, is in assets/models/_source/home/README.md.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { warm } from "./warm.js";

const UNIT = 0.0029;                 // one of the body's own units, in the measure of her poses
const LONGEST = 48;                  // a hair, in those units
const [SEGMENTS, WHISKERS, TWINS] = [3, 44, 2];
// Her mouth on the front of the plain cat (up, sideways), from under the nose down and then round under one pad and up at the end (the other side is the same): short dark strands laid end to end.
const MOUTH = [[362, 0], [355.4, 0], [353.9, 1.7], [352.7, 3.7], [351.9, 5.8], [351.6, 7.9], [351.9, 9.9], [352.7, 11.8], [353.9, 13.4], [355.5, 14.8]];
const WIDE = 0.0020;
const POSES = ["stand", "sit", "lie", "flop"];

const BLANK = Object.assign(new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), { needsUpdate: true });
const fract = (v) => v - Math.floor(v);
// Smooth random numbers in space, about -1 to 1.
function noise(x, y, z) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]; let [u, v, w] = [x - i, y - j, z - k]; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const at = (a, b, c) => { let h = Math.imul(i + a, 73856093) ^ Math.imul(j + b, 19349663) ^ Math.imul(k + c, 83492791); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };
  const row = (b, c) => at(0, b, c) * (1 - u) + at(1, b, c) * u, slab = (c) => row(0, c) * (1 - v) + row(1, c) * v; return slab(0) * (1 - w) + slab(1) * w;
}

// Undoes pack_cat.py: a column holds the steps from one corner to the next, low bytes and high bytes apart.
export function unpackCat(buffer, { corners: n, triangles: m, hairs }) {
  const bytes = new Uint8Array(buffer); let at = 0;
  const wide = () => { const out = new Uint16Array(n); let v = 0; for (let i = 0; i < n; i += 1) { v = (v + bytes[at + i] + (bytes[at + n + i] << 8)) & 65535; out[i] = v; } at += 2 * n; return out; };
  const narrow = () => { const out = new Uint8Array(n); let v = 0; for (let i = 0; i < n; i += 1) { v = (v + bytes[at + i]) & 255; out[i] = v; } at += n; return out; };
  const list = (count, read) => Array.from({ length: count }, read); const places = POSES.map(() => list(3, wide)), shades = list(POSES.length, narrow), bones = list(4, narrow), shares = list(4, narrow), way = list(3, narrow), [long, lift, bare, leather, dark, white, pink, thinness] = list(8, narrow);
  const ids = new Uint16Array(m * 3), t = ids.length; let high = 0; for (let i = 0; i < t; i += 1) { const back = bytes[at + i] | (bytes[at + t + i] << 8); ids[i] = high - back; if (!back) high += 1; } at += 2 * t;
  const each = bytes.subarray(at, at + m); at += m; const colours = bytes.subarray(at, at + hairs); at += hairs; if (at !== bytes.length || high !== n) throw new Error("Cassie's file does not fit its table");
  return { places, shades, bones, shares, way, long, lift, bare, leather, dark, white, pink, thinness, ids, each, colours };
}

// ---- her skeleton: every joint turns and grows on its own; a pose is a list of turns --------------------------------------------------
export class Skeleton {
  constructor(table) {
    this.names = table.names; this.at = Object.fromEntries(table.names.map((name, i) => [name, i])); this.parents = table.parents; this.count = table.names.length;
    this.offset = table.joints.map((j, i) => (table.parents[i] < 0 ? new THREE.Vector3() : new THREE.Vector3(...j).sub(new THREE.Vector3(...table.joints[table.parents[i]]))));
    this.joints = table.joints.map((j) => new THREE.Vector3(...j)); this.world = table.names.map(() => new THREE.Matrix4()); this.local = new THREE.Matrix4(); this.size = new THREE.Vector3(); this.product = new THREE.Matrix4();
    this.poses = Object.fromEntries(POSES.map((name) => { const p = table.poses[name], pose = { turns: p.turns.map((q) => new THREE.Quaternion(...q)), sizes: p.sizes, root: new THREE.Vector3(...p.root), low: new THREE.Vector3(...p.low), span: p.span }; this.solve(pose.turns, pose.sizes, pose.root); pose.world = this.world.map((w) => w.clone()); pose.undo = this.world.map((w) => w.clone().invert()); return [name, pose]; }));
  }
  solve(turns, sizes, root) {
    for (let i = 0; i < this.count; i += 1) { const p = this.parents[i]; this.local.compose(p < 0 ? root : this.offset[i], turns[i], this.size.setScalar(sizes[i])); if (p < 0) this.world[i].copy(this.local); else this.world[i].multiplyMatrices(this.world[p], this.local); }
  }
  // How each bone has moved since the pose the skin was made in: three rows to a bone.
  moved(pose, out) { for (let i = 0; i < this.count; i += 1) { const e = this.product.multiplyMatrices(this.world[i], this.poses[pose].undo[i]).elements; for (let r = 0; r < 3; r += 1) out[i * 3 + r].set(e[r], e[4 + r], e[8 + r], e[12 + r]); } }
}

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

const fold = (x, y, z, out, at) => { const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let [a, b] = [x / s, y / s]; if (z < 0) [a, b] = [(1 - Math.abs(b)) * (a >= 0 ? 1 : -1), (1 - Math.abs(a)) * (b >= 0 ? 1 : -1)]; out[at] = Math.round(a * 127); out[at + 1] = Math.round(b * 127); };

// The pads of her soles, the same sum as pads() in the shader of her skin.
function sole(x, z) { const hind = x < 60, u = x - (hind ? -137 : 261), v = Math.abs(Math.abs(z) - (hind ? 31 : 36)); return Math.min(Math.hypot(u / 8.8, v / 12.4) + 0.22 * ease(v, 5, 0) * ease(u, 0, -8), Math.hypot((u - 23) / 5.9, (v - 7.2) / 4.6), Math.hypot((u - 14.8) / 5.4, (v - 17.4) / 4.3)); }

// How much of a place on the plain cat belongs to her lower jaw: her chin all of it, her upper lip and her cheeks nothing. Her lips meet right under the nose and run down
// round the two pads beside it.
const ease = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const HINGE = [394, 351, 0];
export function chin(x, y, z) { if (x < 388 || y > 357 || y < 318) return 0; const a = Math.abs(z), lip = 354.6 - 6.5 * ease(a, 2, 13) - 0.2 * Math.max(0, 424 - x); return (1 - ease(y, lip - 1.9, lip + 0.3)) * (1 - ease(a, 3, 15.5)) ** 0.8 * ease(x, 390, 406) * ease(y, 319, 328); }

// The outline of her lids round an eye, in degrees from its middle: the same sum as lids() in the shader of the eye and opening() in shape.py.
const swell = (phi, at, wide) => { const d = Math.atan2(Math.sin(phi - at), Math.cos(phi - at)) / wide; return Math.exp(-d * d); }, RAD = Math.PI / 180;
const outline = (phi) => ((Math.abs(Math.cos(phi)) / (Math.cos(phi) > 0 ? 48 : 46)) ** 2.15 + (Math.abs(Math.sin(phi)) / (Math.sin(phi) > 0 ? 40 : 41)) ** 2.15) ** (-1 / 2.15) + 12 * swell(phi, 204 * RAD, 0.22) + 5 * swell(phi, 12 * RAD, 0.30);
const meet = (across, shut = 1) => { const a = across * across, k = ease(shut, 0.35, 0.95); return (-0.04 + 0.10 * a) * (1 - k) + (-0.30 + 0.62 * a) * k; };          // the line the lids close towards, on an eyeball of size one; the shader of the eye has the same
// How far shut the eye is when the edge of a lid passes a place on the ball.
const RIMS = [1, -1].map((up) => Array.from({ length: 41 }, (_, i) => { const phi = (up * Math.PI * i) / 40, far = Math.sin(outline(phi) * RAD); return [far * Math.cos(phi), far * Math.sin(phi)]; }));
function passed(ny, nz) {
  const rim = RIMS[ny > meet(nz) ? 0 : 1]; let i = 1; while (i < 40 && rim[i][0] > nz) i += 1; const [[za, ya], [zb, yb]] = [rim[i - 1], rim[i]], y = ya + (yb - ya) * Math.min(1, Math.max(0, (nz - za) / (zb - za || 1)));
  for (let shut = 0; shut < 1; shut += 0.02) { const line = meet(nz, shut), edge = line + (1 - shut) * (y - line); if (y > 0 ? ny > edge : ny < edge) return shut; } return 1;
}
// What aFace and aLid say about a place on the plain cat. Shut, her lids are a skin stretched over the socket from the fur all round it: how far out that fur lies and which way it
// faces are read off the body itself, each as a sum of a few waves round the eye, and waves of that kind fade towards the middle by themselves. The wall of her nose faces sideways
// and has no say in that. The ball behind rounds it a little.
const [SOCKET, WAVES, BINS, MOUND] = [8, 4, 36, 0.11];
function faceTeller(table, plain, faced) {
  const [ex, ey, ez] = table.eye, c = Math.cos(table.eyeTurn), s = Math.sin(table.eyeTurn), R = table.eyeRadius;
  const seen = (x, y, z) => { const side = z > 0 ? 1 : -1, dx = x - ex, dy = y - ey, dz = z - ez * side, r = Math.hypot(dx, dy, dz), nx = (dx * c + dz * s * side) / r, ny = dy / r, nz = ((-dx * s * side + dz * c) / r) * side, phi = Math.atan2(ny, nz); return { side, r: r / R, nx, ny, nz, phi, far: Math.acos(Math.min(1, Math.max(-1, nx))) / RAD, edge: outline(phi) }; };
  const waves = (sum, got) => {
    for (let k = 1; k < BINS && got.includes(0); k += 1) for (let b = 0; b < BINS; b += 1) if (!got[b]) { const near = [(b + BINS - 1) % BINS, (b + 1) % BINS].filter((n) => got[n]); for (const n of near) { sum[b] += sum[n] / got[n]; got[b] += 1; } }
    return Array.from({ length: WAVES + 1 }, (_, k) => { let [u, v] = [0, 0]; for (let b = 0; b < BINS; b += 1) { const a = ((b + 0.5) / BINS) * 2 * Math.PI * k; u += (sum[b] / got[b]) * Math.cos(a); v += (sum[b] / got[b]) * Math.sin(a); } return [(u * (k ? 2 : 1)) / BINS, (v * (k ? 2 : 1)) / BINS]; });
  };
  const rings = [1, -1].map((which) => {
    const lists = Array.from({ length: 4 }, () => [new Float64Array(BINS), new Float64Array(BINS)]);
    for (let i = 0; i < plain.length; i += 3) { if (plain[i] < ex - 1.7 * R || Math.abs(plain[i + 1] - ey) > 1.7 * R) continue; const p = seen(plain[i], plain[i + 1], plain[i + 2]); if (p.side !== which || p.r > 1.75 || p.r < 0.4 || p.nx < 0.1) continue; const t = p.far / (p.edge + SOCKET), b = Math.floor((p.phi / (2 * Math.PI) + 1) * BINS) % BINS; if (t > 0.98 && t < 1.16) { lists[0][0][b] += p.r * p.nx; lists[0][1][b] += 1; } if (t > 1.06 && t < 1.40 && faced[i] * c + faced[i + 2] * s * which > 0.68) for (let k = 0; k < 3; k += 1) { lists[k + 1][0][b] += faced[i + k]; lists[k + 1][1][b] += 1; } }
    return lists.map(([sum, got]) => waves(sum, got));
  });
  const within = (list, t, phi) => list.reduce((all, [u, v], k) => all + t ** k * (u * Math.cos(k * phi) + v * Math.sin(k * phi)), 0);
  return (x, y, z, out, lid, at, lift = 0) => {
    // Behind her forelegs it is dark while she stands on them. How much of a place that is, and behind which leg: it gets lighter when that leg is up.
    lid[at + 1] = 255 * ease(x, 100, 150) * ease(x, 318, 292) * ease(y, 90, 150) * ease(y, 345, 300) * ease(Math.abs(z), 80, 55); lid[at + 2] = 127.5 + 1.6 * Math.max(-79, Math.min(79, z));
    const jaw = chin(x, y, z), aside = Math.abs(z), between = jaw / Math.max((1 - ease(aside, 3, 15.5)) ** 0.8, 0.12); out[at] = 255 * jaw; lid[at] = between > 0.05 && between < 0.95 && aside < 13 && y > 336 ? 255 : 0; if (x < ex - 1.6 * R || Math.abs(y - ey) > 1.6 * R) return; const { side, r, nx, ny, nz, phi, far, edge } = seen(x, y, z); if (r > 1.6 || r < 0.4 || nx < 0) return; const past = far - edge; if (past > SOCKET) return;
    const line = meet(nz); out[at + 1] = 255 * (1 - ease(past, 3.5, SOCKET)); out[at + 2] = 255 * passed(ny, nz); const t = far / (edge + SOCKET), [height, ...way] = rings[side > 0 ? 0 : 1].map((list) => within(list, t, phi)), corner = 2.2 * swell(phi, 196 * RAD, 0.95) * ease(t, 0.1, 0.6), slope = 2.6 * MOUND * t * (1 - t * t), tilt = [corner, Math.sin(phi) * slope, Math.cos(phi) * slope * side];          // corner: the wall beside her nose faces sideways and would catch the light from behind her that her brow keeps off
    let [px, py, pz] = [way[0] + tilt[0] * c - tilt[2] * s * side, way[1] + tilt[1], way[2] + tilt[0] * s * side + tilt[2] * c]; const l = Math.abs(px) + Math.abs(py) + Math.abs(pz); [px, py, pz] = [px / l, py / l, pz / l]; if (pz < 0) [px, py] = [(1 - Math.abs(py)) * (px >= 0 ? 1 : -1), (1 - Math.abs(px)) * (py >= 0 ? 1 : -1)];
    out[at + 3] = (side > 0 ? 0 : 128) + 127 * (0.92 - 0.55 * swell(phi, 200 * RAD, 0.62) * ease(t, 0.35, 0.9)); lid[at] = 127.5 * ((height + MOUND * (1 - t * t) ** 2) / Math.max(nx, 0.3) + lift); lid[at + 1] = 127.5 + 127.5 * px; lid[at + 2] = 127.5 + 127.5 * py; lid[at + 3] = 255 * Math.max(0, 1 - Math.abs(ny - line) / 0.30) * ease(0.80 - Math.abs(nz), 0, 0.12);
  };
}
// The dark line where her lids meet, strand after strand.
function lashes(table) {
  const [ex, ey, ez] = table.eye, c = Math.cos(table.eyeTurn), s = Math.sin(table.eyeTurn), R = table.eyeRadius * 1.13, list = [], on = (across, side) => { const y = meet(across), x = Math.sqrt(Math.max(0, 1 - y * y - across * across)), z = across * side; return [ex + R * (x * c - z * s * side), ey + R * y, ez * side + R * (x * s * side + z * c)]; };
  for (const side of [1, -1]) for (let k = 0; k < 9; k += 1) { const [a, b] = [on(-0.70 + 0.155 * k, side), on(-0.70 + 0.155 * (k + 1), side)], way = b.map((v, i) => v - a[i]); list.push({ from: a, way, long: (Math.hypot(...way) * 1.9) / 2.3, lid: side > 0 ? 1 : 2, thin: Math.abs(k - 4) / 4, exact: true }); } return list;
}

// Her whiskers and the long hairs over her eyes: where each grows on the plain cat (sideways positive), and which way.
function whiskers(front) {
  const list = []; for (const s of [1, -1]) {
    for (let row = 0; row < 4; row += 1) for (let k = 0; k < 4 + (row % 2); k += 1) list.push({ from: [437 - k * 4.2 - row * 0.8, 366 - row * 4.2, s * (10.5 + k * 3.1 + row * 0.7)], way: [0.62 - k * 0.13, 0.24 - row * 0.22 + 0.05 * k, s * 1.0], long: 26 + k * 3.6 - Math.abs(row - 1.5) * 3 });
    for (let k = 0; k < 4; k += 1) list.push({ from: [417 - k * 1.5, 417 + k * 1.2, s * (21 + k * 4)], way: [0.45 - 0.1 * k, 1.0, s * (0.15 + 0.22 * k)], long: 17 + 3 * (k % 2) });
  } const strands = list.slice(0, WHISKERS); for (const s of [1, -1]) for (let k = 0; k < MOUTH.length - 1; k += 1) { const [a, b] = [MOUTH[k], MOUTH[k + 1]].map(([y, z]) => [front(y, z * s) + 0.5, y, z * s]), way = b.map((v, i) => v - a[i]); strands.push({ from: a, way, long: (Math.hypot(...way) * 1.6) / 2.3, mouth: true, mouthEnd: k / (MOUTH.length - 2), exact: true }); } return strands;
}

// Built a few thousandths of a second at a time, so that the page goes on moving meanwhile. Each pause lets a frame through, and where frames are
// slow the next piece is as long as the pause was: at 8 ms a piece, a computer that draws in software drew 195 frames before she was there, for two minutes.
export async function buildCoat(table, buffer, sky) {
  let since = performance.now(), piece = 8; const breathe = async () => { const now = performance.now(); if (now - since < piece) return; await new Promise((go) => setTimeout(go, 0)); since = performance.now(); piece = Math.min(100, Math.max(8, since - now)); };
  const f = unpackCat(buffer, table), bones = new Skeleton(table), n = table.corners, m = table.triangles, BONES = bones.count; const v3 = () => new THREE.Vector3(); await breathe();
  // ---- the skin in each pose, with the way it faces
  const skins = POSES.map((name, p) => { const { low, span } = bones.poses[name], at = new Float32Array(n * 3), out = new Float32Array(n * 3); for (let i = 0; i < n; i += 1) { at[i * 3] = f.places[p][0][i] / 65535 * span + low.x; at[i * 3 + 1] = f.places[p][1][i] / 65535 * span + low.y; at[i * 3 + 2] = f.places[p][2][i] / 65535 * span + low.z; }
    for (let t = 0; t < m * 3; t += 3) { const [a, b, c] = [f.ids[t] * 3, f.ids[t + 1] * 3, f.ids[t + 2] * 3], ux = at[b] - at[a], uy = at[b + 1] - at[a + 1], uz = at[b + 2] - at[a + 2], vx = at[c] - at[a], vy = at[c + 1] - at[a + 1], vz = at[c + 2] - at[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { out[q] += x; out[q + 1] += y; out[q + 2] += z; } }
    for (let i = 0; i < n * 3; i += 3) { const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1; out[i] /= l; out[i + 1] /= l; out[i + 2] /= l; } return { at, out }; });
  await breathe();
  // The plain standing cat, as she was before any pose: her markings and her nose are placed on it.
  const plain = new Float32Array(n * 3), undo = bones.poses.stand.undo, spot = v3(), sum = v3(); for (let i = 0; i < n; i += 1) { sum.set(0, 0, 0); for (let k = 0; k < 4; k += 1) { const s = f.shares[k][i] / 255; if (!s) continue; const b = f.bones[k][i]; spot.fromArray(skins[0].at, i * 3).applyMatrix4(undo[b]).add(bones.joints[b]); sum.addScaledVector(spot, s); } sum.toArray(plain, i * 3); }
  const faced = new Float32Array(n * 3); for (let i = 0; i < n * 3; i += 3) spot.fromArray(skins[0].out, i).transformDirection(undo[bones.at.head]).toArray(faced, i);          // which way the skin of her head faces there
  const faceOf = faceTeller(table, plain, faced), four = (lists) => { const out = new Uint8Array(n * 4); lists.forEach((l, k) => { for (let i = 0; i < n; i += 1) out[i * 4 + k] = l[i]; }); return out; }, boneOf = four(f.bones), shareOf = four(f.shares);
  const common = { uFrom: { value: Array.from({ length: BONES * 3 }, () => new THREE.Vector4()) }, uTo: { value: Array.from({ length: BONES * 3 }, () => new THREE.Vector4()) }, uMix: { value: 0 }, uCatSize: { value: 1 }, uGone: { value: 0 }, uTime: { value: 0 }, uJaw: { value: new THREE.Vector4() }, uJawAxis: { value: v3().set(0, 0, 1) }, uEyes: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uHead: { value: new THREE.Matrix3() }, uUp: { value: new THREE.Vector2() }, uShut: { value: new THREE.Vector2() }, uKeyWay: { value: [v3().set(-0.4, 0.8, 0.45).normalize(), v3().set(0.6, 0.4, -0.7).normalize()] }, uKeyTint: { value: [new THREE.Color(1, 1, 1), new THREE.Color(0, 0, 0)] }, uAir: { value: [v3().setScalar(0.4), v3(), v3().setScalar(0.1), v3()] }, uEdge: { value: new THREE.Color(0, 0, 0) }, uShade: { value: BLANK }, uShadeFrom: { value: new THREE.Matrix4() }, uShadeDeep: { value: 0.012 }, uShadeLoud: { value: 1 }, ...sky.uniforms };
  const say = (text) => text.replace("__SKY__", sky.code), group = new THREE.Group();
  const skinShape = new THREE.BufferGeometry(); skinShape.setIndex(new THREE.BufferAttribute(f.ids, 1)); const poseShape = skins.map(({ at, out }) => ({ at: new THREE.BufferAttribute(at, 3), out: new THREE.BufferAttribute(out, 3) })); skinShape.boundingSphere = new THREE.Sphere(v3(), Infinity);
  const fur = new Uint8Array(n * 4), kind = new Uint8Array(n * 4), skinFace = new Uint8Array(n * 4), skinLid = new Uint8Array(n * 4); for (let i = 0; i < n; i += 1) { fur.set([f.dark[i], f.white[i], f.pink[i], 255 * chin(plain[i * 3], plain[i * 3 + 1], plain[i * 3 + 2])], i * 4); faceOf(plain[i * 3], plain[i * 3 + 1], plain[i * 3 + 2], skinFace, skinLid, i * 4); kind.set([f.bare[i], f.leather[i], f.thinness[i], 0], i * 4); }
  skinShape.setAttribute("aBones", new THREE.BufferAttribute(boneOf, 4, true)); skinShape.setAttribute("aShare", new THREE.BufferAttribute(shareOf, 4, true)); const quad = (list, size) => { const b = new THREE.InterleavedBuffer(list, 4); return new THREE.InterleavedBufferAttribute(b, size, 0, true); }; skinShape.setAttribute("aFur", quad(fur, 4)); skinShape.setAttribute("aFace", new THREE.BufferAttribute(skinFace, 4, true)); skinShape.setAttribute("aLid", new THREE.BufferAttribute(skinLid, 4, true)); skinShape.setAttribute("aKind", quad(kind, 3)); skinShape.setAttribute("aPlain", new THREE.BufferAttribute(plain, 3)); const shades = new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true); skinShape.setAttribute("aShades", shades);
  const skin = new THREE.Mesh(skinShape, new THREE.ShaderMaterial({ vertexShader: SKIN_VERTEX, fragmentShader: say(SKIN_FRAGMENT), uniforms: common, defines: { BONES } })); skin.frustumCulled = false; group.add(skin);

  // ---- the hairs: spread over each triangle by the same sum that coloured them (coat.py)
  const front = (y, z) => { let x = 400, near = Infinity; for (let i = 0; i < n; i += 1) { if (plain[i * 3] < 418) continue; const d = (plain[i * 3 + 1] - y) ** 2 + (plain[i * 3 + 2] - z) ** 2; if (d < near) { near = d; x = plain[i * 3]; } } return x; }, extra = [...whiskers(front), ...lashes(table)], total = table.hairs + extra.length, roots = POSES.map(() => new Uint16Array(total * 4)), ways = POSES.map(() => new Int8Array(total * 4)), hairBone = new Uint8Array(total * 4), hairShare = new Uint8Array(total * 4), look = new Uint8Array(total * 4), more = new Uint8Array(total * 4), faces = new Uint8Array(total * 4), lidded = new Uint8Array(total * 4);
  let stride = Math.floor(table.hairs * 0.6180339887) | 1; const common_ = (a, b) => (b ? common_(b, a % b) : a); while (common_(stride, table.hairs) !== 1) stride += 2;
  const signed = Int8Array.from(f.way[0]), signed1 = Int8Array.from(f.way[1]), signed2 = Int8Array.from(f.way[2]), clamp = (v) => Math.min(255, Math.max(0, v)); let hair = 0;
  for (let t = 0; t < m; t += 1) {
    if (!(t & 63)) await breathe(); const [A, B, C] = [f.ids[t * 3], f.ids[t * 3 + 1], f.ids[t * 3 + 2]], count = f.each[t]; if (!count) continue; const s = skins[0].at, e = [s[B * 3] - s[A * 3], s[B * 3 + 1] - s[A * 3 + 1], s[B * 3 + 2] - s[A * 3 + 2]], h = [s[C * 3] - s[A * 3], s[C * 3 + 1] - s[A * 3 + 1], s[C * 3 + 2] - s[A * 3 + 2]], ee = e[0] ** 2 + e[1] ** 2 + e[2] ** 2, hh = h[0] ** 2 + h[1] ** 2 + h[2] ** 2, eh = e[0] * h[0] + e[1] * h[1] + e[2] * h[2], det = ee * hh - eh * eh || 1e-12;
    for (let k = 0; k < count; k += 1, hair += 1) {
      let a = fract(0.5 + (k + 1) * 0.7548776662466927 + t * 0.6180339887498949), c = fract(0.5 + (k + 1) * 0.5698402909980532 + t * 0.7548776662466927); if (a + c > 1) { a = 1 - a; c = 1 - c; } const o = 1 - a - c, j = extra.length + ((hair * stride) % table.hairs), q = j * 4, near = o >= a && o >= c ? A : a >= c ? B : C, mixed = (l) => l[A] * o + l[B] * a + l[C] * c;
      const gx = mixed(signed), gy = mixed(signed1), gz = mixed(signed2), ge = gx * e[0] + gy * e[1] + gz * e[2], gh = gx * h[0] + gy * h[1] + gz * h[2], u = (ge * hh - gh * eh) / det, v = (gh * ee - ge * eh) / det;
      for (let p = 0; p < POSES.length; p += 1) {
        const { at, out } = skins[p], P = f.places[p], R = roots[p], W = ways[p]; R[q] = mixed(P[0]); R[q + 1] = mixed(P[1]); R[q + 2] = mixed(P[2]); R[q + 3] = mixed(f.shades[p]) * 257;
        fold(out[A * 3] * o + out[B * 3] * a + out[C * 3] * c, out[A * 3 + 1] * o + out[B * 3 + 1] * a + out[C * 3 + 1] * c, out[A * 3 + 2] * o + out[B * 3 + 2] * a + out[C * 3 + 2] * c, W, q); fold((at[B * 3] - at[A * 3]) * u + (at[C * 3] - at[A * 3]) * v, (at[B * 3 + 1] - at[A * 3 + 1]) * u + (at[C * 3 + 1] - at[A * 3 + 1]) * v, (at[B * 3 + 2] - at[A * 3 + 2]) * u + (at[C * 3 + 2] - at[A * 3 + 2]) * v, W, q + 2);
      }
      for (let i = 0; i < 4; i += 1) { hairBone[q + i] = boneOf[near * 4 + i]; hairShare[q + i] = shareOf[near * 4 + i]; }
      const x = plain[A * 3] * o + plain[B * 3] * a + plain[C * 3] * c, y = plain[A * 3 + 1] * o + plain[B * 3 + 1] * a + plain[C * 3 + 1] * c, z = plain[A * 3 + 2] * o + plain[B * 3 + 2] * a + plain[C * 3 + 2] * c, lean = noise(x * 0.055, y * 0.055, z * 0.055) * 0.55 + noise(x * 0.15, y * 0.15, z * 0.15) * 0.45, rise = noise(x * 0.11 + 40, y * 0.11, z * 0.11), colour = f.colours[hair];
      look[q] = (colour >> 2) * 4.0476; look[q + 1] = (colour & 3) * 85; look[q + 2] = y < 12 && x < 320 && sole(x, z) < 1 ? 0 : clamp(mixed(f.long) * (1 + 0.22 * noise(x * 0.08, y * 0.08 + 9, z * 0.08))); look[q + 3] = mixed(f.lift); more[q] = 127.5 + 127 * lean; more[q + 1] = 127.5 + 127 * rise; more[q + 2] = mixed(f.thinness) * 0.45; faceOf(x, y, z, faces, lidded, q); more[q + 3] = mixed(f.pink) * (1 - mixed(f.bare) / 255);
    }
  }
  const head = bones.at.head, turned = v3(), normal = v3(); extra.forEach((w, j) => {
    let best = 0, near = Infinity; for (let i = 0; i < n; i += 1) { const d = (plain[i * 3] - w.from[0]) ** 2 + (plain[i * 3 + 1] - w.from[1]) ** 2 + (plain[i * 3 + 2] - w.from[2]) ** 2; if (d < near) { near = d; best = i; } } const q = j * 4;
    for (let p = 0; p < POSES.length; p += 1) { const R = roots[p]; if (w.exact) { const { low, span, world } = bones.poses[POSES[p]]; turned.set(...w.from).sub(bones.joints[head]).applyMatrix4(world[head]).sub(low).multiplyScalar(65535 / span).toArray(R, q); } else for (let i = 0; i < 3; i += 1) R[q + i] = f.places[p][i][best]; R[q + 3] = 65535; turned.set(...w.way).normalize().transformDirection(bones.poses[POSES[p]].world[head]); fold(turned.x, turned.y, turned.z, ways[p], q); normal.fromArray(skins[p].out, best * 3); fold(normal.x, normal.y, normal.z, ways[p], q + 2); }
    hairBone[q] = head; hairShare[q] = 255; if (w.lid) { faceOf(...w.from, faces, lidded, q, 0.055); faces.set([0, 255, 158, w.lid === 2 ? 245 : 117], q); } look.set([w.mouth || w.lid ? 255 : 0, 255, clamp(w.long / LONGEST * 255), 255 * (w.thin ?? 0.55 + 0.45 * (w.mouthEnd ?? 0))], q); more.set([128, 128, 255, 0], q);
  });
  const strip = new THREE.InstancedBufferGeometry(), edge = [], ids = []; for (let i = 0; i <= SEGMENTS; i += 1) { edge.push(-1, i / SEGMENTS, 0, 1, i / SEGMENTS, 0); if (i < SEGMENTS) { const a = i * 2; ids.push(a, a + 1, a + 3, a, a + 3, a + 2); } } strip.setAttribute("position", new THREE.BufferAttribute(new Float32Array(edge), 3)); strip.setIndex(ids); strip.boundingSphere = new THREE.Sphere(v3(), Infinity);
  // Her whiskers and her mouth come first in the list and are drawn once more at the end, or the hairs of her cheeks would be painted over them.
  const over = new THREE.InstancedBufferGeometry(); over.setAttribute("position", strip.attributes.position); over.setIndex(ids); over.boundingSphere = strip.boundingSphere; over.instanceCount = extra.length * TWINS; const both = (name, list) => { strip.setAttribute(name, list); over.setAttribute(name, list); };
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

  // ---- what the mirror in the hall shows of her: the same skin, hairs and eyes, with lamps and light turned round as well
  function reflection(glass) {
    const turned = { uKeyWay: { value: [v3(), v3()] }, uAir: { value: [v3(), v3(), v3(), v3()] }, uEdge: { value: new THREE.Color(0, 0, 0) }, uShade: { value: BLANK }, uShadeLoud: { value: 0 }, uGlass: glass }, other = new THREE.Group(), round = new THREE.Matrix4().makeScale(1, 1, -1).setPosition(0, 0, 2 * glass.value.z); other.matrixAutoUpdate = false; other.visible = false;
    for (const mesh of [skin, hairs, ...eyes]) { const { vertexShader, fragmentShader, uniforms, defines, side, transparent, depthWrite, forceSinglePass } = mesh.material, twin = new THREE.Mesh(mesh.geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...uniforms, ...turned }, defines: { ...defines, MIRROR: 1 }, side, transparent, depthWrite, forceSinglePass })); twin.matrixAutoUpdate = false; twin.matrix = mesh.matrix; twin.frustumCulled = false; if (transparent) twin.renderOrder = -1; other.add(twin); }
    // To be called when the rest of her is ready to be drawn. seen: whether she is anywhere near the glass.
    return { group: other, show(seen) { other.visible = seen; if (!seen) return; other.matrix.multiplyMatrices(round, group.matrixWorld); other.updateMatrixWorld(true); const [from, to] = [common, turned]; from.uKeyWay.value.forEach((way, i) => to.uKeyWay.value[i].copy(way).setZ(-way.z)); from.uAir.value.forEach((part, i) => to.uAir.value[i].copy(part).multiplyScalar(i === 3 ? -1 : 1)); } };
  }

  // ---- which pose she goes from and to, and how far she is on the way
  let pair = ""; function wear(from, to) {
    if (pair === from + to) return; pair = from + to; const [a, b] = [POSES.indexOf(from), POSES.indexOf(to)]; skinShape.setAttribute("position", poseShape[a].at); skinShape.setAttribute("aOutFrom", poseShape[a].out); skinShape.setAttribute("aTo", poseShape[b].at); skinShape.setAttribute("aOutTo", poseShape[b].out); both("aRootFrom", poseHair[a].root); both("aWayFrom", poseHair[a].way); both("aRootTo", poseHair[b].root); both("aWayTo", poseHair[b].way);
    for (let i = 0; i < n; i += 1) { shades.array[i * 4] = f.shades[a][i]; shades.array[i * 4 + 1] = f.shades[b][i]; } shades.needsUpdate = true; hairUniforms.uLowFrom.value.copy(bones.poses[from].low); hairUniforms.uLowTo.value.copy(bones.poses[to].low); hairUniforms.uSpan.value.set(bones.poses[from].span, bones.poses[to].span);
  }
  function pose(from, to, mix, turns, sizes, root) { wear(from, to); bones.solve(turns, sizes, root); bones.moved(from, common.uFrom.value); common.uMix.value = mix; if (mix > 0.001) bones.moved(to, common.uTo.value); common.uHead.value.setFromMatrix4(bones.world[head]); eyes.forEach((e, i) => { e.matrix.multiplyMatrices(bones.world[head], e.userData.at); e.matrixWorldNeedsUpdate = true; common.uEyes.value[i].setFromMatrixPosition(e.matrix); common.uEyes.value[i].w = e.matrix.getMaxScaleOnAxis(); }); }
  // Two cameras look at her once a frame: the first lamp's, so that what it cannot see lies in her shadow, and one from under the floor, for the dark right below her.
  const filmed = (size) => { const depth = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); depth.minFilter = depth.magFilter = THREE.NearestFilter; return new THREE.WebGLRenderTarget(size, size, { depthTexture: depth, depthBuffer: true }); };     // a depth picture that is asked to blend its dots reads as nothing at all
  const [film, below] = [filmed(640), filmed(320)], stage = new THREE.Scene(), casts = { uShadeFrom: { value: new THREE.Matrix4() } }, [lampSees, floorSees] = [THREE.BackSide, THREE.FrontSide].map((side) => new THREE.ShaderMaterial({ vertexShader: CAST_VERTEX, fragmentShader: "void main() { gl_FragColor = vec4(1.0); }", uniforms: { ...common, ...casts }, defines: { BONES }, side })), caster = new THREE.Mesh(skinShape, lampSees), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 10), middle = v3(); caster.frustumCulled = false; caster.matrixAutoUpdate = false; stage.add(caster);
  function take(renderer, target, from, at, up, wide, deep, out) {
    eye.left = eye.bottom = -wide; eye.right = eye.top = wide; eye.near = 0; eye.far = deep; eye.position.copy(from); eye.up.copy(up); eye.lookAt(at); eye.updateProjectionMatrix(); eye.updateMatrixWorld(); casts.uShadeFrom.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse); out.copy(casts.uShadeFrom.value);
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(target); renderer.clear(); renderer.render(stage, eye); renderer.setRenderTarget(was);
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
  function thin(share) { const all = table.hairs * TWINS, count = Math.round(all * Math.min(1, Math.max(0.05, share))); strip.instanceCount = extra.length * TWINS + count; hairUniforms.uWide.value = WIDE / Math.sqrt(count / all) ** 0.92; }
  thin(1); wear("sit", "sit"); return { group, bones, pose, mouth, shut, thin, ready, cast, reflection, eyes, skin, hairs, uniforms: common, hair: hairUniforms, count: table.hairs };
}
