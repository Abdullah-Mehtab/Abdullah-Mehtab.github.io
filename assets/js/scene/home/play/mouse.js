// ABOUTME: The mouse: its shape, its fur and how both are drawn. One skin over bones and some thousand separate hairs on it, in the same light and with the same sheen as Cassie's; ears, feet, nose and tail are bare.
// ABOUTME: All of it is worked out here, nothing is fetched. The measures are those of a house mouse, but more than half as large again (SIZE): beside Cassie, who is a third larger than a real cat, one would hardly see it from where the player looks. How it holds itself and moves its legs is in scurry.js.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { FUR, LIGHT } from "../coat.js";
import { clamp, mix, soft } from "../way.js";

// Everything below is in the mouse's own millimetres (MM: one of them in metres) and lies straight: x from the root of the tail (0) to the tip of the nose, y up, z to its right. The bones (scurry.js) bend it.
export const SIZE = 1.6, MM = 0.001 * SIZE; const HAIRS = 12500, WIDE = 0.00042;                          // WIDE: how thick a hair is at its root (m)
export const [TRUNK_BONES, EVERY, TAIL_BONES, TAIL] = [7, 14, 10, 146];           // so many bones in a row from the tail to the neck, so far apart; so many in the tail, and how long that is
export const [HEAD, EARS, LEGS, TAILS] = [TRUNK_BONES, TRUNK_BONES + 1, TRUNK_BONES + 3, TRUNK_BONES + 15], BONES = TAILS + TAIL_BONES;          // the numbers of the bones: trunk, head, two ears, three to a leg (left hind, right hind, left fore, right fore), tail
export const NECK = 88, HIP = [30, -3, 9.5], SHOULDER = [73, -5, 8], EAR = [92.5, 10.6, 9.0], EYE = [105.8, 2.8, 8.2], BALL = 3.6;          // where the head turns, where the legs begin, the root of an ear, the middle of an eye and its radius
export const HIND = { upper: 20, lower: 23, toes: 23 }, FORE = { upper: 15, lower: 18, toes: 10 };          // how long the parts of the legs are

// Trunk and head, ring by ring: x, how high the middle of the ring lies, and how far from it the skin is above, below and to the sides.
const BODY = [
  [0, 0, 1.2, 1.2, 1.2], [1.5, 0, 4.4, 4.0, 4.2], [5, 0, 9.0, 7.8, 8.8], [11, 0, 14.0, 11.8, 13.6], [20, 0, 18.2, 15.4, 17.6], [31, 0, 20.4, 17.6, 19.6], [43, 0, 20.4, 18.4, 19.6], [55, 0, 19.0, 17.8, 18.2], [66, 0, 17.0, 16.0, 15.9], [76, 0, 15.2, 13.9, 13.9], [85, 0, 14.0, 12.3, 12.8],
  [92, 0.2, 13.7, 11.4, 12.7], [98, 0, 13.1, 10.6, 12.4], [103, -0.4, 11.9, 9.8, 11.5], [107.5, -1.0, 10.0, 8.7, 10.1], [111.5, -1.7, 8.0, 7.5, 8.6], [115, -2.3, 6.3, 6.3, 7.1], [117.8, -2.7, 4.9, 5.1, 5.8], [119.6, -2.8, 3.7, 4.0, 4.5], [120.9, -2.75, 2.6, 2.8, 3.0], [121.7, -2.65, 1.5, 1.6, 1.7], [122.1, -2.6, 0.4, 0.4, 0.4]];
// The legs, straight from hip or shoulder down: how far along, how thick there from front to back, and how thick from side to side. They begin inside the trunk.
const THIGH = [[-10, 0.5, 0.4], [-7, 8, 5.5], [-1, 12.6, 8.2], [7, 13.2, 8.6], [14, 11.2, 7.4], [20, 8.4, 6.0], [27, 5.6, 4.3], [34, 3.8, 3.1], [40, 2.7, 2.4], [43.6, 2.3, 2.1], [44.6, 0.4, 0.4]];
const ARM = [[-8, 0.5, 0.4], [-5, 6.0, 4.4], [0, 8.0, 5.8], [6, 7.4, 5.4], [12, 5.7, 4.6], [18, 4.3, 3.7], [25, 3.1, 2.7], [31, 2.2, 2.0], [33.6, 1.9, 1.8], [34.4, 0.4, 0.4]];

// A smooth line through rows of numbers; the first of each row says where. It never swings past one of them.
export function line(rows) {
  const n = rows.length, slopes = rows.map((_, i) => rows[0].map((_, c) => { if (!c || !i || i === n - 1) return 0; const a = (rows[i][c] - rows[i - 1][c]) / (rows[i][0] - rows[i - 1][0]), b = (rows[i + 1][c] - rows[i][c]) / (rows[i + 1][0] - rows[i][0]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); }));
  for (const i of [0, n - 1]) for (let c = 1; c < rows[0].length; c += 1) { const [p, q] = i ? [n - 2, n - 1] : [0, 1]; slopes[i][c] = (rows[q][c] - rows[p][c]) / (rows[q][0] - rows[p][0]); }
  return (x) => { let i = 0; while (i < n - 2 && x > rows[i + 1][0]) i += 1; const [a, b] = [rows[i], rows[i + 1]], wide = b[0] - a[0], t = clamp((x - a[0]) / wide), t2 = t * t, t3 = t2 * t; return a.map((v, c) => (c ? (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * wide * slopes[i][c] + (3 * t2 - 2 * t3) * b[c] + (t3 - t2) * wide * slopes[i + 1][c] : x)); };
}

// Which bones have a place, and with what share: three neighbours in a row, so that the skin bends without a kink.
function among(first, many, u) { const i = Math.round(u), f = u - i, at = (k) => first + clamp(i + k, 0, many - 1); return [[at(-1), 0.5 * (0.5 - f) ** 2], [at(0), 0.75 - f * f], [at(1), 0.5 * (0.5 + f) ** 2]]; }
const trunkHas = (x) => { const k = soft((x - 82) / 15), row = among(0, TRUNK_BONES, x / EVERY); return k > 0 ? [...row.map(([b, w]) => [b, w * (1 - k)]), [HEAD, k]] : row; };
const legHas = (leg, upper) => (x) => { const k = soft((x - upper + 5) / 10); return [[LEGS + leg * 3, 1 - k], [LEGS + leg * 3 + 1, k]]; };
const tailHas = (x) => among(TAILS, TAIL_BONES, (-x / TAIL) * (TAIL_BONES - 1));

// Four bones at the most, and their shares as whole numbers that add up to 255 exactly: whatever is missing would pull the place towards the middle of the map.
function hangs(has, bone, share) { const four = [...has, [0, 0], [0, 0], [0, 0]].slice(0, 4), all = four.reduce((sum, [, w]) => sum + w, 0), whole = four.map(([, w]) => Math.round((w / all) * 255)); whole[whole.indexOf(Math.max(...whole))] += 255 - whole.reduce((sum, w) => sum + w, 0); bone.push(...four.map(([b]) => b)); share.push(...whole); }

// What a piece of skin is. The shader paints by it.
const [FURRED, FOOT, BARE_TAIL, IN_EAR, ON_EAR, ON_EYE] = [0, 1, 2, 3, 4, 5];

function shape() {
  const at = [], way = [], more = [], bone = [], share = [], index = [], furred = [];
  const put = (p, kind, has, shade = 1) => { at.push(p[0] * MM, p[1] * MM, p[2] * MM); way.push(0, 0, 0); more.push(kind, shade); hangs(has, bone, share); return at.length / 3 - 1; };
  // Rings of corners become a skin, looked at from outside. round: the last corner of a ring is next to the first.
  const skin = (rings, turned = false) => { for (let i = 0; i + 1 < rings.length; i += 1) for (let k = 0, n = rings[i].length; k < n; k += 1) { const [a, b, c, d] = [rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]]; index.push(...(turned ? [a, b, c, a, c, d] : [a, c, b, a, d, c])); } };

  // Trunk and head in one. Whisker pads, cheeks and the brow over each eye stand out a little.
  const ring = line(BODY), sides = 26, xs = []; for (let x = 0; x < 88; x += x < 8 ? 2 : 4) xs.push(x); for (let x = 88; x < 121.8; x += x < 116 ? 2 : 0.8) xs.push(x); xs.push(122.1);
  const bump = (x, y, z, [cx, cy, cz], [rx, ry, rz], by) => by * Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((Math.abs(z) - cz) / rz) ** 2));
  const from = index.length; skin(xs.map((x) => { const [, mid, up, down, wide] = ring(x); return Array.from({ length: sides }, (_, k) => {
    const a = (k / sides) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); let y = mid + c * (c > 0 ? up : down), z = s * wide; const out = bump(x, y, z, [115.2, -3.4, 5.0], [4.0, 2.8, 2.6], 1.5) + bump(x, y, z, [107.5, -4, 8.4], [6, 4, 3], 0.9) + bump(x, y, z, [105, 6.6, 7.4], [5, 2.2, 3], 0.8) - bump(x, y, z, [EYE[0], EYE[1], EYE[2] + 1.6], [3.6, 3.2, 2.4], 1.2);
    y += c * out; z += s * out; return put([x, y, z], FURRED, trunkHas(x), mix(0.74, 1, soft((c + 0.95) / 1.1))); }); }), true); furred.push([from, index.length, "trunk"]);
  // The legs, and on them bare feet with their toes.
  for (const [leg, [rows, { upper }]] of [[THIGH, HIND], [THIGH, HIND], [ARM, FORE], [ARM, FORE]].entries()) {
    const side = leg % 2 ? 1 : -1, thick = line(rows), begins = index.length, has = legHas(leg, upper), last = rows[rows.length - 1][0], places = []; for (let x = rows[0][0]; x < last - 1; x += 3.4) places.push(x); places.push(last - 1, last);
    skin(places.map((x) => { const [, deep, wide] = thick(x); return Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return put([x, c * deep, s * wide], FURRED, has(x), mix(0.42, 1, soft((s * side + 1.0) / 1.5))); }); }), true); furred.push([begins, index.length, "leg", leg]);
    foot(leg, side);
  }
  // Its own frame: the ankle is the middle, x to the toes, y up, the sole a little under it. z here is outwards from the body.
  function foot(leg, side) {
    const hind = leg < 2, has = [[LEGS + leg * 3 + 2, 1]], palm = hind ? [[-3.2, 0.3, 0.3], [-2.4, 1.7, 1.7], [1, 2.1, 1.9], [7, 2.3, 1.6], [12, 3.0, 1.4], [15, 3.0, 1.1], [16, 1.8, 0.6]] : [[-1.8, 0.3, 0.3], [-1.2, 1.6, 1.5], [1.5, 2.2, 1.5], [4, 2.5, 1.2], [5.2, 1.6, 0.6]], low = hind ? -2.6 : -1.8;
    skin(palm.map(([x, wide, high]) => Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * 2 * Math.PI; return put([x, low + Math.max(0, x < 0 ? 0.8 : 0) + high * (0.8 + Math.cos(a)), wide * Math.sin(a)], FOOT, has, mix(0.55, 1, soft((Math.cos(a) + 1) / 1.6))); })), true);
    const toes = hind ? [[13, -2.5, -0.42, 5.2], [14.4, -1.3, -0.15, 7.0], [14.8, 0, 0.0, 7.4], [14.4, 1.3, 0.15, 7.0], [12.4, 2.6, 0.48, 5.0]] : [[3.6, -1.9, -0.55, 4.0], [4.4, -0.7, -0.18, 5.2], [4.4, 0.7, 0.18, 5.2], [3.6, 1.9, 0.55, 4.0]];
    for (const [x, z, turn, long] of toes) { const c = Math.cos(turn), s = Math.sin(turn * side); skin([[0, 0.75], [0.35, 0.72], [0.62, 0.62], [0.84, 0.74], [0.97, 0.45], [1.0, 0.1]].map(([t, r]) => Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * 2 * Math.PI, up = low + 0.75 + r * Math.cos(a) + 0.7 * Math.sin(Math.PI * Math.min(1, t * 1.15)), across = r * Math.sin(a); return put([x + c * long * t - s * across, up, z * side + s * long * t + c * across], FOOT, has, 0.9); })), true); }
  }
  // The tail, as long as all the rest of it.
  skin(Array.from({ length: 30 }, (_, i) => { const t = i / 29, r = 2.75 * (1 - t) ** 0.62 * (1 - 0.35 * t) + 0.35 * (1 - t ** 8) * Math.min(1, t * 6); return Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * 2 * Math.PI, x = 3 - t * (TAIL + 3); return put([x, r * Math.cos(a), r * Math.sin(a)], BARE_TAIL, tailHas(Math.min(0, x)), mix(0.6, 1, soft((Math.cos(a) + 1) / 1.5))); }); }));
  // Ears: a round leaf on a narrow foot, hollow to the front, thin. Its own frame: the root is the middle, y up the ear, x to where it opens.
  for (const [n, side] of [[0, -1], [1, 1]]) {
    const has = [[EARS + n, 1]], round = 20, rows = [0, 0.3, 0.55, 0.78, 0.93, 1], leaf = (r, k, back) => { const a = (k / round) * 2 * Math.PI, s = Math.sin(a), low = Math.max(0, -s), far = 10.6 + 1.9 * low ** 3 - 4.6 * low ** 1.5 * Math.abs(Math.cos(a)) ** 1.1, y = 11.7 + r * far * s, z = r * far * Math.cos(a) * (s < 0 ? 1 - 0.22 * low : 1); return [-3.2 * (1 - r * r) * (0.15 + 0.85 * soft((y - 3) / 9)) + 0.9 * r ** 6 - 0.16 * y - (back ? 0.55 * (1 - r ** 4) : 0), y, z * side]; };
    for (const back of [false, true]) skin(rows.map((r) => Array.from({ length: round }, (_, k) => put(leaf(r, k, back), back ? ON_EAR : IN_EAR, has, back ? 0.95 : mix(0.45, 1, soft(r * 1.1))))), (side > 0) !== back);
  }
  // Eyes: black beads that stand out of the head.
  for (const side of [-1, 1]) { const rows = 9, round = 14; skin(Array.from({ length: rows + 1 }, (_, i) => { const b = (i / rows) * Math.PI; return Array.from({ length: round }, (_, k) => { const a = (k / round) * 2 * Math.PI; return put([EYE[0] + BALL * Math.sin(b) * Math.cos(a), EYE[1] + BALL * Math.sin(b) * Math.sin(a), side * EYE[2] - BALL * Math.cos(b)], ON_EYE, [[HEAD, 1]]); }); }), true); }

  // Which way every corner looks, from the faces round it.
  const [a, b, c, u, v, n] = Array.from({ length: 6 }, () => new THREE.Vector3()), corner = (i, out) => out.fromArray(at, i * 3); for (let i = 0; i < index.length; i += 3) { corner(index[i], a); corner(index[i + 1], b); corner(index[i + 2], c); n.crossVectors(u.subVectors(b, a), v.subVectors(c, a)); for (let k = 0; k < 3; k += 1) { const j = index[i + k] * 3; way[j] += n.x; way[j + 1] += n.y; way[j + 2] += n.z; } }
  for (let i = 0; i < way.length; i += 3) { const l = Math.hypot(way[i], way[i + 1], way[i + 2]) || 1; way[i] /= l; way[i + 1] /= l; way[i + 2] /= l; }
  return { at, way, more, bone, share, index, furred };
}

// ---- its hairs --------------------------------------------------------------------------------------------------------------------------
// The same numbers every time, so that every mouse looks like the last one.
function dice(seed) { let s = seed; return () => { s = Math.imul(s ^ (s >>> 15), 1 | s); s ^= s + Math.imul(s ^ (s >>> 7), 61 | s); return ((s ^ (s >>> 14)) >>> 0) / 4294967296; }; }
// How long the coat is along the body: short on the face, longest over the rump.
const LONG = line([[0, 5.0], [10, 7.6], [30, 8.0], [60, 7.0], [80, 5.8], [92, 4.6], [101, 3.5], [109, 2.7], [114.5, 1.8], [119, 1.0], [123, 0.6]]);

function coatOf({ at, way, more, index, furred }) {
  const r = dice(20260612), root = [], out = [], lie = [], hair = [], tone = [], bone = [], share = [], v3 = () => new THREE.Vector3(), [p, n, g, a, b, c] = Array.from({ length: 6 }, v3);
  const faces = []; let sum = 0; for (const [from, to, piece, leg] of furred) for (let i = from; i < to; i += 3) { a.fromArray(at, index[i] * 3); b.fromArray(at, index[i + 1] * 3); c.fromArray(at, index[i + 2] * 3); const x = (a.x + b.x + c.x) / 3 / MM, thick = piece === "trunk" ? 1 + 1.1 * soft((x - 92) / 16) : 1.5; sum += p.crossVectors(b.sub(a), c.sub(a)).length() * thick; faces.push([sum, i, piece, leg]); }
  const add = (has, long, up, wide, kind, light, dark, belly) => { root.push(p.x, p.y, p.z); out.push(n.x, n.y, n.z); lie.push(g.x, g.y, g.z); hair.push(long * MM, up, wide, kind); tone.push(light, dark, belly, r()); hangs(has, bone, share); };
  // Whiskers, from both pads, none of them across an eye: they come first, because they are never left out.
  for (const side of [-1, 1]) for (let i = 0; i < 13; i += 1) { const row = i % 4, col = Math.floor(i / 4), x = 112.6 + 2.0 * col + 0.4 * row; if (row === 3 && !col) continue; p.set(x, -4.4 + 1.25 * row, side * (7.0 - 0.95 * col)).multiplyScalar(MM); n.set(0.05 + 0.24 * col, -0.42 + 0.24 * row + 0.10 * (r() - 0.5), side).normalize(); g.set(-0.50, -0.30, 0); add([[HEAD, 1]], (30 - 5.5 * col) * (0.85 + 0.3 * r()), 0, 0.5, 1, 1, 0.5, 0); }
    for (let k = 0; k < HAIRS; k += 1) {
    const pick = r() * sum; let [lo, hi] = [0, faces.length - 1]; while (lo < hi) { const m = (lo + hi) >> 1; if (faces[m][0] < pick) lo = m + 1; else hi = m; } const [, i, kind, own] = faces[lo], [ia, ib, ic] = [index[i], index[i + 1], index[i + 2]]; let [u, v] = [r(), r()]; if (u + v > 1) [u, v] = [1 - u, 1 - v]; const w = 1 - u - v;
    for (const [list, to] of [[at, p], [way, n]]) to.set(list[ia * 3] * w + list[ib * 3] * u + list[ic * 3] * v, list[ia * 3 + 1] * w + list[ib * 3 + 1] * u + list[ic * 3 + 1] * v, list[ia * 3 + 2] * w + list[ib * 3 + 2] * u + list[ic * 3 + 2] * v); n.normalize(); const light = more[ia * 2 + 1] * w + more[ib * 2 + 1] * u + more[ic * 2 + 1] * v, x = p.x / MM, y = p.y / MM, z = Math.abs(p.z / MM);
    if (kind === "trunk") {
      if (x > 120.4 || Math.hypot(x - EYE[0], y - EYE[1], z - EYE[2] - 1) < BALL + 0.7) continue;
      // Combed from the nose over the back to the tail, down along the flanks, and round the eye.
      g.set(-1, -0.28 * soft((x - 5) / 30) * Math.abs(n.z), 0); const ex = x - EYE[0], ey = y - EYE[1], near = Math.exp(-(ex * ex + ey * ey) / 45) * soft(z / 6); g.x += near * ex * 0.16; g.y += near * ey * 0.16; g.addScaledVector(n, -g.dot(n)).normalize();
      const under = soft((-n.y - 0.08) / 0.38), above = soft((n.y + 0.15) / 0.95), guard = r() < 0.10 + 0.12 * above ? 1 : 0; add(trunkHas(x), LONG(x)[1] * (0.78 + 0.36 * r() + 0.24 * guard) * (1 - 0.25 * under), 0.10 + 0.22 * r() + 0.08 * guard, 0.9 + 0.35 * r(), 0, light, clamp((0.20 + 0.52 * above + 0.45 * guard) * (1 - under) + 0.22 * (r() - 0.5)), under * 0.95 + 0.16 * soft((x - 105) / 10));
    } else {
      const hind = own < 2, { upper, lower } = hind ? HIND : FORE, t = clamp(x / (upper + lower)); if (x > upper + lower - 0.5 || x < -5) continue;
      g.set(1, 0, 0).addScaledVector(n, -n.x).normalize(); const inner = clamp(-(p.z / MM) * (own % 2 ? 1 : -1) / 6); add(legHas(own, upper)(x), mix(hind ? 6.6 : 5.4, 1.5, soft(t * 1.15)) * (0.75 + 0.45 * r()), 0.26 + 0.22 * r(), 0.9 + 0.3 * r(), 0, light, clamp(0.50 - 0.25 * t - 0.45 * inner + 0.2 * (r() - 0.5)), 0.30 * t + 0.65 * inner);
    }
  }
  return { root, out, lie, hair, tone, bone, share, many: root.length / 3 };
}

// ---- how it is drawn ----------------------------------------------------------------------------------------------------------------------
const MOVE = /* glsl */`
uniform vec4 uBones[${BONES * 3}]; uniform vec3 uAt; attribute vec4 aBones; attribute vec4 aShare;          // uAt: where it stands. The bones count from there.
// Which bones: whole numbers handed over as shares of 255, because plain bytes would make some graphics drivers build the shader again on the first frame.
#define SHARED(b) (uBones[b.x] * aShare.x + uBones[b.y] * aShare.y + uBones[b.z] * aShare.z + uBones[b.w] * aShare.w)
void gather(out vec4 r0, out vec4 r1, out vec4 r2) { ivec4 b = ivec4(aBones * 255.0 + 0.5) * 3; r0 = SHARED(b); b += 1; r1 = SHARED(b); b += 1; r2 = SHARED(b); }
vec3 put(vec4 r0, vec4 r1, vec4 r2, vec3 p) { vec4 q = vec4(p, 1.0); return uAt + vec3(dot(r0, q), dot(r1, q), dot(r2, q)); }
vec3 lead(vec4 r0, vec4 r1, vec4 r2, vec3 d) { return vec3(dot(r0.xyz, d), dot(r1.xyz, d), dot(r2.xyz, d)); }
`;
// The colours of a wild house mouse: hairs with a dark foot, a tawny band and a dark tip on the back, buff underneath.
const COLOURS = /* glsl */`
const vec3 FOOT_ = vec3(0.078, 0.054, 0.039), TAWNY = vec3(0.415, 0.250, 0.126), TIPS = vec3(0.042, 0.027, 0.018), BUFF = vec3(0.820, 0.725, 0.590), ROSE = vec3(0.66, 0.365, 0.320);
`;
const SKIN_VERTEX = /* glsl */`${MOVE}
attribute vec2 aMore; varying vec3 vAt; varying vec3 vOut; varying vec3 vPlain; varying vec2 vMore; varying vec3 vOwn;          // vOwn: which way a place looks on the straight mouse
void main() { vec4 r0, r1, r2; gather(r0, r1, r2); vAt = put(r0, r1, r2, position); vOut = lead(r0, r1, r2, normal); vPlain = position / ${MM}; vMore = aMore; vOwn = normal; gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0); }`;
const SKIN_FRAGMENT = /* glsl */`
varying vec3 vAt; varying vec3 vOut; varying vec3 vPlain; varying vec2 vMore; varying vec3 vOwn; uniform float uFloor; uniform vec4 uCut;
${LIGHT}${COLOURS}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  if (dot(uCut.xyz, vAt) + uCut.w < 0.0) discard;          // behind the face of the wall it is in its hole
  vec3 N = normalize(vOut), V = normalize(cameraPosition - vAt), c; float kind = vMore.x, shade = vMore.y, wet = 0.0, thin = 0.0, side = abs(vPlain.z);
  if (kind > 4.5) {
    // A black bead: hardly any colour of its own, what one sees is the room in it and one small sharp light.
    vec3 R = reflect(-V, N), sum = vec3(0.010, 0.006, 0.004) * (air(N) + 0.6 * uKeyTint[0]) + air(R) * (0.022 + 0.20 * pow(1.0 - max(dot(N, V), 0.0), 4.0)); for (int i = 0; i < 2; i++) sum += uKeyTint[i] * (0.9 * pow(max(dot(R, uKeyWay[i]), 0.0), 160.0) + 0.05 * pow(max(dot(R, uKeyWay[i]), 0.0), 10.0));
    vec3 up = normalize(V + vec3(0.0, 0.75, 0.0)); sum += (0.30 + 1.3 * dot(uAir[0] + 0.10 * uKeyTint[0], vec3(0.33))) * smoothstep(0.955, 0.985, dot(N, normalize(up + 0.35 * cross(V, vec3(0.0, 1.0, 0.0))))) * vec3(1.0, 0.98, 0.94);
    gl_FragColor = vec4(sum, 1.0);
  } else {
    if (kind < 0.5) {
      // The skin under the fur: what shows between the hairs is the dark foot of the coat. The nose is bare, and so is the rim of the eye.
      float under = smoothstep(-0.02, 0.45, -vOwn.y), above = smoothstep(-0.15, 0.80, vOwn.y); c = mix(mix(FOOT_, TAWNY, 0.62 - 0.30 * above), BUFF * 0.72, under) * (0.8 + 0.4 * grain(vPlain.xz * 0.9 + vPlain.y)); float nose = smoothstep(119.8, 121.0, vPlain.x) * smoothstep(-4.7, -3.7, vPlain.y), rim = smoothstep(${(BALL + 1.5).toFixed(2)}, ${(BALL + 0.5).toFixed(2)}, length(vec3(vPlain.xy, side) - vec3(${EYE.map((v) => v.toFixed(2)).join(", ")})));
      float hole = smoothstep(0.95, 0.35, length(vec2((side - 1.15) * 1.1, (vPlain.y + 2.9) * 1.3))) * smoothstep(120.1, 120.9, vPlain.x), lip = smoothstep(0.5, 0.1, side) * smoothstep(-3.2, -4.0, vPlain.y) * smoothstep(117.2, 119.2, vPlain.x); c = mix(c, ROSE * vec3(1.02, 0.92, 0.94), nose); c = mix(c, vec3(0.030, 0.014, 0.013), max(max(hole, lip * 0.6), rim * 0.85)); wet = 0.8 * nose;
    } else if (kind < 1.5) { c = ROSE * mix(0.78, 1.08, grain(vPlain.xz * 1.7)); c = mix(c, vec3(0.62, 0.52, 0.44), smoothstep(${(HIND.toes - 1.6).toFixed(1)}, ${(HIND.toes - 0.4).toFixed(1)}, vPlain.x) * 0.7); wet = 0.18; thin = 0.35; }
    else if (kind < 2.5) {
      // Rings of small scales, darker above.
      float ring = abs(fract(vPlain.x * 0.62) - 0.5) * 2.0, near = 1.0 - smoothstep(0.35, 0.9, fwidth(vPlain.x * 0.62)); c = mix(ROSE * vec3(0.70, 0.74, 0.76), vec3(0.150, 0.112, 0.098), 0.62 * smoothstep(-0.5, 0.7, N.y)) * mix(1.0, 0.74 + 0.36 * ring, near); wet = 0.16; thin = 0.15;
    } else { float rimmed = smoothstep(9.4, 10.8, length(vPlain.yz - vec2(11.7, 0.0))), veins = grain(vec2(atan(vPlain.z, vPlain.y - 1.0) * 5.0, vPlain.y * 0.35)); c = kind < 3.5 ? mix(ROSE * (0.80 + 0.26 * veins), vec3(0.34, 0.235, 0.20), 0.30 * smoothstep(3.0, 9.0, vPlain.y)) : mix(vec3(0.205, 0.150, 0.128), ROSE * 0.55, 0.35); c = mix(c, vec3(0.20, 0.14, 0.115), 0.55 * rimmed); thin = 1.0; wet = 0.05; }
    // Close over the floor hardly any light gets under it.
    shade *= mix(1.0, mix(0.45, 1.0, smoothstep(0.0, 0.034, vAt.y - uFloor)), smoothstep(0.35, -0.55, N.y)); float deep = mix(0.30, 1.0, shade); vec3 sum = c * air(N) * deep;
    for (int i = 0; i < 2; i++) { vec3 L = uKeyWay[i], H = normalize(L + V); float n = clamp(dot(N, L) * 0.78 + 0.22, 0.0, 1.0); sum += uKeyTint[i] * deep * (c * n + wet * (0.10 * pow(max(dot(N, H), 0.0), 60.0) + 0.05 * pow(max(dot(N, H), 0.0), 14.0)) * step(0.0, dot(N, L))) + uKeyTint[i] * thin * vec3(0.46, 0.17, 0.115) * clamp(-dot(N, L) * 0.9 + 0.1, 0.0, 1.0) * 0.75; }
    gl_FragColor = vec4(sum + outline(N, clamp(dot(N, V), 0.0, 1.0)) * (c * 0.7 + 0.05) * 0.6, 1.0);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// A hair is a curve from its root over a point to its tip, as Cassie's are. aHair: how long, how far it stands up, how thick, and whether it is a whisker. aTone: how much light gets there, how dark it is, how much of the belly it has, and a number of its own.
const HAIR_VERTEX = /* glsl */`${MOVE}
attribute vec3 aRoot; attribute vec3 aOut; attribute vec3 aLie; attribute vec4 aHair; attribute vec4 aTone; uniform float uHighAtOne; uniform float uWide; uniform float uFloor; uniform float uWhisk; uniform vec4 uCut; varying vec4 vCol;
${LIGHT}${FUR}${COLOURS}
void main() {
  vec4 r0, r1, r2; gather(r0, r1, r2); vec3 root = put(r0, r1, r2, aRoot); if (dot(uCut.xyz, root) + uCut.w < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vCol = vec4(0.0); return; } vec3 n = normalize(lead(r0, r1, r2, aOut)), g = normalize(lead(r0, r1, r2, aLie) + 1e-6); float t = position.y, own = aTone.w, stiff = aHair.w, long_ = aHair.x; vec3 chance = fract(own * vec3(91.7, 37.3, 13.1)) - 0.5, bow, tip;
  if (stiff > 0.5) { n = normalize(n - uWhisk * g); bow = long_ * 0.5 * n; tip = long_ * (n + 0.30 * g); }
  else { g = normalize(g + 0.34 * cross(n, g) * chance.x * 2.0); bow = normalize(g + n * (0.40 + aHair.y)) * long_ * 0.42; tip = bow + normalize(g + n * (aHair.y * 0.45 - 0.08) + vec3(0.0, -0.08, 0.0) + 0.22 * chance) * long_ * 0.62; }
  vec3 at = root + 2.0 * t * (1.0 - t) * bow + t * t * tip, way = (1.0 - 2.0 * t) * bow + t * tip; at.y = max(at.y, uFloor + 0.0004);
  float dark = aTone.y, belly = aTone.z; vec3 band = mix(TAWNY * (0.78 + 0.5 * own), BUFF * (0.85 + 0.25 * own), belly), c = mix(mix(FOOT_, BUFF * 0.5, belly), band, smoothstep(0.05, 0.42, t)); c = mix(c, mix(TIPS, band, 0.25 * belly), smoothstep(0.60, 0.92, t) * clamp(dark * 1.25 * (1.0 - belly), 0.0, 1.0)); if (stiff > 0.5) c = mix(vec3(0.10, 0.075, 0.06), vec3(0.62, 0.56, 0.50), smoothstep(0.1, 0.7, t));
  float shade = aTone.x * mix(1.0, mix(0.45, 1.0, smoothstep(0.0, 0.032, root.y - uFloor)), smoothstep(0.35, -0.55, n.y));
  vec3 sum = onHair(c, way + 1e-7, n, at, vec4(stiff > 0.5 ? 1.0 : t, stiff > 0.5 ? 1.0 : shade, mix(0.55, 1.0, shade), 0.0), cameraPosition);
  // Never thinner than a dot of the screen: what is lacking it makes up by letting through what is behind it.
  vec4 seen = viewMatrix * vec4(at, 1.0); vec3 w = (viewMatrix * vec4(way, 0.0)).xyz; vec2 aside = normalize(vec2(-w.y, w.x) + 1e-7); float px = uHighAtOne / max(-seen.z, 0.05), full = uWide * aHair.z * (stiff > 0.5 ? 1.0 - 0.7 * t : 1.0 - 0.86 * pow(t, 1.6)) * px, drawn = max(full, 1.1), much = clamp(full / drawn, 0.0, 1.0) * mix(1.0, stiff > 0.5 ? 0.6 : 0.78, t);
  if (stiff > 0.5) much = min(much * 2.6, 0.9) * smoothstep(90.0, 260.0, px); vCol = vec4(sum, much); seen.xy += aside * position.x * drawn * 0.5 / px; gl_Position = projectionMatrix * seen;
}`;
const HAIR_FRAGMENT = /* glsl */`varying vec4 vCol; void main() { gl_FragColor = vCol;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// What it takes from the floor under it: dark where it touches, and softer the way the first lamp throws it, as much of it as that lamp has of all the light there. uUnder: the middle of its body on the floor; uLies: half its length and half its width, and which way it lies.
const SHADOW_VERTEX = /* glsl */`uniform vec3 uUnder; uniform vec4 uLies; uniform vec3 uKeyWay[2]; uniform vec3 uKeyTint[2]; uniform vec3 uAir[4]; varying vec2 vOn; varying vec3 vThrown; varying vec3 vAt;
void main() {
  vec3 way = uKeyWay[0], loud = vec3(0.30, 0.59, 0.11); vec2 to = -way.xz / max(way.y, 0.45) * ${(24 * MM).toFixed(4)}; float key = dot(uKeyTint[0], loud) * max(way.y, 0.0); vThrown = vec3(to.x * uLies.z - to.y * uLies.w, to.x * uLies.w + to.y * uLies.z, key / (key + dot(uAir[0] + uAir[2], loud) + 1e-4));
  vOn = position.xz * uLies.xy * 1.9; vec2 p = vOn + vThrown.xy * 0.5; vAt = uUnder + vec3(p.x * uLies.z + p.y * uLies.w, 0.0015, -p.x * uLies.w + p.y * uLies.z); gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0); vOn = p;
}`;
const SHADOW_FRAGMENT = /* glsl */`uniform vec4 uLies; uniform vec4 uCut; varying vec2 vOn; varying vec3 vThrown; varying vec3 vAt; float under(vec2 p, float edge) { return 1.0 - smoothstep(edge, 1.0, length(p / uLies.xy)); }
void main() { if (dot(uCut.xyz, vAt) + uCut.w < 0.0) discard; float touches = 0.55 * under(vOn, 0.35), thrown = 0.72 * vThrown.z * under((vOn - vThrown.xy) * 0.80, 0.30); gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0 - (1.0 - touches) * (1.0 - thrown)); }`;

// Gives the mouse: its group for the scene, the numbers its light is written into (uAir, uKeyWay, uKeyTint, uEdge, as in coat.js), the rows its bones are written into, and where it stands.
export function buildMouse() {
  const v3 = () => new THREE.Vector3(), bones = Array.from({ length: BONES * 3 }, () => new THREE.Vector4()), body = shape(), fur = coatOf(body), sphere = new THREE.Sphere(v3(), Infinity), floats = (list, size) => new THREE.BufferAttribute(new Float32Array(list), size), bytes = (list, size) => new THREE.BufferAttribute(new Uint8Array(list), size, true), each = (list, size) => new THREE.InstancedBufferAttribute(new Float32Array(list), size), eachByte = (list, size) => new THREE.InstancedBufferAttribute(new Uint8Array(list), size, true);
  const uniforms = { uBones: { value: bones }, uAt: { value: v3() }, uFloor: { value: 0 }, uAir: { value: [v3().setScalar(0.4), v3(), v3().setScalar(0.1), v3()] }, uKeyWay: { value: [v3().set(-0.4, 0.8, 0.45).normalize(), v3().set(0.6, 0.4, -0.7).normalize()] }, uKeyTint: { value: [new THREE.Color(1, 1, 1), new THREE.Color(0, 0, 0)] }, uEdge: { value: new THREE.Color(0, 0, 0) }, uShadeLoud: { value: 1 }, uHighAtOne: { value: 1000 }, uWide: { value: WIDE }, uWhisk: { value: 0 }, uCut: { value: new THREE.Vector4(0, 0, 0, 1) }, uUnder: { value: v3() }, uLies: { value: new THREE.Vector4(0.06, 0.03, 1, 0) } };
  const skinShape = new THREE.BufferGeometry(); skinShape.setAttribute("position", floats(body.at, 3)); skinShape.setAttribute("normal", floats(body.way, 3)); skinShape.setAttribute("aMore", floats(body.more, 2)); skinShape.setAttribute("aBones", bytes(body.bone, 4)); skinShape.setAttribute("aShare", bytes(body.share, 4)); skinShape.setIndex(body.index); skinShape.boundingSphere = sphere;
  const strip = new THREE.InstancedBufferGeometry(); strip.setAttribute("position", floats([-1, 0, 0, 1, 0, 0, -1, 0.5, 0, 1, 0.5, 0, -1, 1, 0, 1, 1, 0], 3)); strip.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4]); for (const [name, list, size] of [["aRoot", fur.root, 3], ["aOut", fur.out, 3], ["aLie", fur.lie, 3], ["aHair", fur.hair, 4], ["aTone", fur.tone, 4]]) strip.setAttribute(name, each(list, size)); strip.setAttribute("aBones", eachByte(fur.bone, 4)); strip.setAttribute("aShare", eachByte(fur.share, 4)); strip.boundingSphere = sphere; strip.instanceCount = fur.many;
  const skin = new THREE.Mesh(skinShape, new THREE.ShaderMaterial({ vertexShader: SKIN_VERTEX, fragmentShader: SKIN_FRAGMENT, uniforms })), hairs = new THREE.Mesh(strip, new THREE.ShaderMaterial({ vertexShader: HAIR_VERTEX, fragmentShader: HAIR_FRAGMENT, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }));
  const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); flat.boundingSphere = sphere; const shadow = new THREE.Mesh(flat, new THREE.ShaderMaterial({ vertexShader: SHADOW_VERTEX, fragmentShader: SHADOW_FRAGMENT, uniforms, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); hairs.renderOrder = 1;
  const group = new THREE.Group(); for (const one of [shadow, skin, hairs]) { one.frustumCulled = false; group.add(one); }
  // Fewer hairs, each a little thicker, the smaller it is in the window. high: how many dots of the screen a metre is, one metre away; far: how far away it is.
  function thin(high, far) { const seen = (high / Math.max(far, 0.3)) * 130 * MM, some = clamp((seen - 6) / 110, 0.06, 1); uniforms.uHighAtOne.value = high; strip.instanceCount = 24 + Math.round((fur.many - 24) * some); uniforms.uWide.value = WIDE * Math.min(2.6, some ** -0.5); }
  group.visible = false; return { group, skin, hairs, shadow, uniforms, bones, thin, triangles: body.index.length / 3, many: fur.many };
}
