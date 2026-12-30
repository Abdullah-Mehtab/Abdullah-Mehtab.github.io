// ABOUTME: The pigeons of the roofs: one flock that pecks about before its loft or on the left roof, looks up when Cassie comes near, and goes up all at once when she runs at it: one round over the yard and the roofs, and down at the other of its two places. By night it sleeps until she comes.
// ABOUTME: All of them are one draw call. What a wing does is worked out where it is drawn; where each bird goes is plain sums.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { clamp, mix, soft, wrap } from "../way.js";

// The two places: x, height, z, how far round they spread. The left roof, where the game begins, and the grain before the loft (place.py, FLOCK, has the same two).
const PLACES = [[-6.75, 6.6, -6.70, 1.0], [5.20, 6.6, -7.75, 1.0]], MANY = 13;
// The way of a round, from where the bunch has gathered in the air to where it breaks up to come down: to the other place, and back to the same one. Both are for a start on the left roof; from the loft they are mirrored, 0.4 m higher because the neighbours on the left are, and moved so far to the street or away from it that they lead past the loft and past the neighbour behind the terrace. They keep the whole bunch clear of the neighbours (10.3 on the left, 9.9 on the right), the pavilion (10.24) and the neem (10.7).
const ROUND = [[-3.8, 11.6, -12.8], [-1.2, 12.3, -19.2], [4.4, 12.5, -23.6], [11.5, 12.5, -24.5], [17.2, 12.5, -22.2], [19.5, 12.5, -16.5], [17.2, 12.6, -10.8], [11.5, 12.3, -9.2]], FINE = 0.1;          // a round is kept as a place for every 10 cm of it
const ways = (points, moved) => PLACES.map((_, from) => {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => (from ? new THREE.Vector3(PLACES[0][0] + PLACES[1][0] - x, y + 0.4, z + moved) : new THREE.Vector3(x, y, z)))); curve.arcLengthDivisions = 1500;
  const n = Math.round(curve.getLength() / FINE); return { long: n * FINE, at: new Float64Array(curve.getSpacedPoints(n).flatMap((p) => p.toArray())) };
});
const OVER = ways(ROUND, 2.3), BACK = ways([...ROUND, [5.6, 11.8, -8.8], [2.6, 11.3, -9.1]], -1.05);
const SPEED = 8, BEATS = 8.5, WIDE = 2.1, HIGH = 1.1;                      // how fast they fly (m/s), how often they beat their wings a second, how far the bunch reaches to each side and up and down (m)
const CALM = [150, 270], LOUD = 0.2;                                       // left alone for so many seconds they go up for a round by themselves; how loud a knock has to be to send them up (things.js: how loud the thing is, times how hard it hits)
const STEP = 0.054;                                                        // how far it walks with one step (m)
const some = (a, b) => a + (b - a) * Math.random();

const rad = Math.PI / 180, SPAN = 0.295, WRIST = 0.125, LEAN = 0.75, BREAST = [0.064, 0.010], WHITE = "vec3(0.64, 0.63, 0.60)";          // how long a wing is and where its wrist sits (m); how steeply the neck leaves the trunk, and where

// One bird, 32 cm from beak to tail and 65 cm across its wings, looking to +x. Every corner has its place on the piece it belongs to, and the shader puts the pieces together: aPart says which piece (0 the trunk, 1 neck, head and beak, 2 a wing from above, 3 from below, 4 the tail, 5 a leg, 6 the shadow under it),
// and how far along the neck, across the wing or up the leg it is. aShut: where it lies on the bird that sits with its wings folded; there the feathers get their colours.
function shape() {
  const at = [], way = [], part = [], shut = [], index = []; const put = (p, n, k, along, s = p) => { const l = Math.hypot(...n) || 1; at.push(...p); way.push(n[0] / l, n[1] / l, n[2] / l); part.push(k, along); shut.push(...s); return at.length / 3 - 1; };
  // Rings of corners become a skin; closed: the last corner of a ring is next to the first.
  const skin = (rings, closed) => { for (let i = 0; i + 1 < rings.length; i += 1) for (let k = 0, n = rings[i].length; k < (closed ? n : n - 1); k += 1) { const [a, b, c, d] = [rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]]; index.push(a, b, c, a, c, d); } };
  // From the root of the tail over breast and neck to the forehead: how far along, where on its piece, half its height and width, and for the neck how far up it. The beak has rings of its own, the first of them with the cere.
  const sweep = (rows, sides) => skin(rows.map(([along, x, y, high, wide, up = -1, lean = 0], i) => { const [a, b] = [rows[Math.max(0, i - 1)], rows[Math.min(rows.length - 1, i + 1)]], falls = (a[3] + a[4] - b[3] - b[4]) / 2 / (b[0] - a[0]), c = Math.cos(lean), s = Math.sin(lean); return Array.from({ length: sides }, (_, k) => { const t = (k / sides) * 2 * Math.PI, u = high * Math.cos(t), z = wide * Math.sin(t), flat = Math.hypot(wide * Math.cos(t), high * Math.sin(t)), n = [falls, (wide * Math.cos(t)) / flat, (high * Math.sin(t)) / flat]; return put([x - u * s, y + u * c, z], [n[0] * c - n[1] * s, n[0] * s + n[1] * c, n[2]], up < 0 ? 0 : 1, Math.max(0, up), [along, y + u, z]); }); }), true);
  sweep([[-0.112, -0.112, 0.004, 0.007, 0.018], [-0.084, -0.084, 0.001, 0.021, 0.032], [-0.050, -0.050, -0.002, 0.038, 0.043], [-0.014, -0.014, -0.004, 0.0505, 0.051], [0.020, 0.020, -0.004, 0.0565, 0.055], [0.043, 0.043, -0.001, 0.0560, 0.0545, -1, 0.28], [0.057, 0.054, 0.004, 0.0530, 0.0525, -1, 0.53], [0.066, 0, 0, 0.0490, 0.0500, 0], [0.081, 0, 0, 0.0422, 0.0435, 0.17], [0.096, 0, 0, 0.0345, 0.0355, 0.37], [0.110, 0, 0, 0.0270, 0.0270, 0.60], [0.121, 0, 0, 0.0218, 0.0205, 0.80], [0.130, -0.0060, -0.0015, 0.0178, 0.0172, 1, 0.80], [0.138, 0.0010, 0.0010, 0.0192, 0.0176, 1, 0.35], [0.147, 0.0090, 0.0010, 0.0185, 0.0165, 1], [0.156, 0.0180, -0.0003, 0.0153, 0.0135, 1], [0.164, 0.0250, -0.0024, 0.0095, 0.0082, 1], [0.169, 0.0285, -0.0036, 0.0046, 0.0046, 1]], 12);
  sweep([[0.200, 0.024, -0.0032, 0.0066, 0.0058, 1], [0.208, 0.0325, -0.0036, 0.0054, 0.0046, 1], [0.216, 0.0395, -0.0048, 0.0034, 0.0029, 1], [0.224, 0.0450, -0.0080, 0.0007, 0.0007, 1]], 6);
  // The wings, station by station from the root to the tip: how far out, front and hind edge when it is spread; and folded: how far along the body and how far round it from its back the front edge lies, and the same for the hind edge. Both roots meet on the back. The hand comes out from under the arm and lies along the flank, its tips on the tail.
  const stations = [[0, 0.048, -0.066, 0.016, 0, -0.100, 0], [0.030, 0.051, -0.069, 0.033, 33, -0.103, 30], [0.060, 0.056, -0.069, 0.049, 60, -0.100, 55], [0.093, 0.064, -0.067, 0.054, 85, -0.090, 80], [WRIST, 0.070, -0.064, 0.043, 108, -0.070, 104], [0.160, 0.061, -0.067, -0.005, 113, -0.060, 90], [0.205, 0.040, -0.075, -0.062, 110, -0.112, 48], [0.255, 0.002, -0.083, -0.120, 102, -0.150, 24], [SPAN, -0.052, -0.074, -0.164, 84, -0.172, 26]];
  const body = [[-0.17, 0.003, 0.021], [-0.135, 0.006, 0.025], [-0.10, 0.016, 0.030], [-0.06, 0.034, 0.045], [-0.02, 0.0440, 0.0545], [0.02, 0.0490, 0.0580], [0.058, 0.0435, 0.0530]], round = (x, which) => { const i = clamp(body.findIndex((b) => b[0] > x), 1, body.length - 1), [a, b] = [body[i - 1], body[i]]; return mix(a[which], b[which], clamp((x - a[0]) / (b[0] - a[0]))); };
  // Across a wing: how far from its front edge, how thick, which way it looks, and how high it lies on the body.
  const above = [[0, 0, [0.75, 0.66], 0.0008], [0.25, 0.0075, [0.10, 1], 0.0028], [0.58, 0.0060, [-0.05, 1], 0.0024], [1, 0, [-0.09, 1], 0]], below = [[0, 0, [0.6, -0.8], -0.005], [1, 0, [0, -1], -0.003]];
  for (const s of [-1, 1]) for (const [k, rows] of [[2, above], [3, below]]) skin(stations.map(([out, front, hind, frontAt, frontTurn, hindAt, hindTurn]) => rows.map(([c, thick, n, lies]) => { const x = mix(frontAt, hindAt, c), a = mix(frontTurn, hindTurn, c) * rad, lift = lies - (out > WRIST ? 0.0045 : 0); return put([mix(front, hind, c), thick * (1 - (0.6 * out) / SPAN), s * out], [...n, 0], k, c, [x, 0.003 + (round(x, 1) + lift) * Math.cos(a), s * (round(x, 2) + lift) * Math.sin(a)]); })), false);
  // The tail as a fan: how far from its root, and which way, from -1 to 1.
  skin([0, 0.058, 0.097].map((r) => [-1, -0.6, -0.2, 0.2, 0.6, 1].map((a) => put([r * (1 - 0.06 * a * a), a, 0], [0.06, 1, 0.5 * a], 4, a, [-0.088 - r, 0.004, 0.024 * a]))), false);
  // A leg: feathers down to the heel, a thin bare rod, three toes before and one behind.
  for (const s of [-1, 1]) {
    const rod = (rows, sides, k0 = 0) => skin(rows.map(([up, r]) => Array.from({ length: sides }, (_, k) => { const a = ((k + k0) / sides) * 2 * Math.PI, c = Math.cos(a), n = Math.sin(a); return put([r * c, 0, r * n], [c, 0, n], 5, up, [0, 0, s]); })), true); rod([[2, 0.019], [0.95, 0.0046]], 5); rod([[1, 0.0027], [0.06, 0.0027]], 3, 0.5);
    for (const [a, long] of [[0, 0.031], [36, 0.027], [-36, 0.026], [180, 0.017]]) { const c = Math.cos(a * rad), n = Math.sin(a * rad), top = put([0, 0.0056, 0], [0, 1, 0], 5, 0, [0, 0, s]), tip = put([long * c, 0.0012, long * n], [c, 1, n], 5, 0, [long, 0, s]), [l, r] = [1, -1].map((q) => put([-q * 0.0032 * n, 0.0004, q * 0.0032 * c], [-q * n, 0.4, q * c], 5, 0, [0, 0, s])); index.push(top, l, tip, top, tip, r); }
  }
  const [a, b, c, d] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => put([x, 0, z], [0, 1, 0], 6, 0)); index.push(a, b, c, a, c, d);
  const g = new THREE.BufferGeometry(); for (const [name, list, wide] of [["position", at, 3], ["normal", way, 3], ["aShut", shut, 3], ["aPart", part, 2]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), wide)); g.setIndex(index); return g;
}
const VERTEX = /* glsl */`
const float STEP = ${STEP};
attribute vec3 aShut; attribute vec2 aPart; attribute vec4 aDoes; attribute vec3 aLight; attribute vec4 aTone; attribute vec2 aMoves;
// aDoes: how far the wings are spread; how high they are, or on the ground where in its step it is; how deep it pecks, or in the air how far its legs are drawn up; how far its neck is stretched (1), or drawn in and the bird sunk down asleep (-1), or in the air how far its wrists are bent. aMoves: how far the head is turned to the left, how long its steps are, from 0 (it stands) to 1.
varying vec3 vAt; varying vec3 vShut; varying vec2 vPart; varying vec3 vWay; varying vec3 vSeen; varying vec3 vLit; varying vec4 vTone; varying vec3 vFlies;          // vFlies: how far the wings are spread, how much of the lamps of the streets reaches it, how deep it sleeps
// How it holds itself: how steep the trunk is, how high above its feet, which way the head looks and which way the neck comes up to it; and where the head is, seen from the middle of the trunk.
const vec4 RESTS = vec4(0.28, 0.094, -0.06, 1.10), SLEEPS = vec4(0.08, 0.066, -0.34, 0.90), LOOKS = vec4(0.42, 0.101, 0.00, 1.25), PECKS = vec4(-0.24, 0.088, -1.25, -0.95), FLIES = vec4(0.0, 0.100, -0.04, 0.10);
const vec2 HEAD_RESTS = vec2(0.083, 0.088), HEAD_SLEEPS = vec2(0.077, 0.055), HEAD_LOOKS = vec2(0.074, 0.140), HEAD_PECKS = vec2(0.122, -0.043), HEAD_FLIES = vec2(0.108, 0.020);
vec2 along(float a) { return vec2(cos(a), sin(a)); }
vec2 turned(vec2 v, vec2 to) { return vec2(v.x * to.x - v.y * to.y, v.x * to.y + v.y * to.x); }
void main() {
  float kind = aPart.x, open = aDoes.x, still = 1.0 - open, sleeps = max(-aDoes.w, 0.0) * still, looks = max(aDoes.w, 0.0) * still, pecks = aDoes.z * still, drawn = aDoes.z * open, side = aShut.z < 0.0 ? -1.0 : 1.0;
  vec4 holds = mix(mix(mix(mix(RESTS, SLEEPS, sleeps), LOOKS, looks), PECKS, pecks), FLIES, open); vec2 head = mix(mix(mix(mix(HEAD_RESTS, HEAD_SLEEPS, sleeps), HEAD_LOOKS, looks), HEAD_PECKS, pecks), HEAD_FLIES, open), hip = vec2(0.0, holds.y), steep = along(holds.x); vec3 at, way;
  float plump = 1.0 + 0.08 * sleeps; if (kind < 0.5) { at = vec3(hip + turned(vec2(position.x, position.y * plump), steep), position.z * plump); way = vec3(turned(normal.xy, steep), normal.z); }
  else if (kind < 1.5) {
    // A walking pigeon holds its head still over the ground while the body goes on below it, and then thrusts it forward to where the next step ends.
    float t = aPart.y, u = 1.0 - t, now = fract(aDoes.y / ${Math.PI}), thrust = aMoves.y * still * STEP * (0.325 - (now < 0.65 ? now : 0.65 - 0.65 * smoothstep(0.65, 1.0, now)));
    // The neck is a bow from the breast to the head, and the last part of it turns into the way the head looks.
    vec2 from = hip + turned(vec2(${BREAST}), steep), to = hip + head + vec2(thrust, 0.0); float pull = 0.40 * distance(from, to); vec2 a = from + pull * along(holds.x + ${LEAN} - 0.45 * pecks), b = to - pull * along(holds.w), bow = normalize(u * u * (a - from) + 2.0 * u * t * (b - a) + t * t * (to - b)); bow = normalize(mix(bow, along(holds.z), smoothstep(0.70, 1.0, t)));
    float thick = 1.0 + (0.9 * sleeps - 0.10 * looks - 0.2 * open) * t * u; vec2 middle = u * u * u * from + 3.0 * u * u * t * a + 3.0 * u * t * t * b + t * t * t * to; at = vec3(turned(vec2(position.x, position.y * thick), bow), position.z * thick); way = vec3(turned(normal.xy, bow), normal.z);
    // Turned aside, the head takes the upper half of the neck with it.
    vec2 aside = along(aMoves.x * still * (1.0 - pecks) * smoothstep(0.30, 1.0, t)); at = vec3(middle, 0.0) + vec3(at.x * aside.x + at.z * aside.y, at.y, at.z * aside.x - at.x * aside.y); way = vec3(way.x * aside.x + way.z * aside.y, way.y, way.z * aside.x - way.x * aside.y);
  } else if (kind < 3.5) {
    // Spread, the hand hangs behind the arm: when the wings come up the wrists are bent, and the tips are drawn in and back.
    float out_ = abs(position.z), hand = max(out_ - ${WRIST}, 0.0), bent = aDoes.w * open, arm = aDoes.y + 0.25 * bent; vec2 a = along(arm), h = along(arm - 1.05 * bent), here = normalize(mix(a, h, smoothstep(-0.03, 0.05, out_ - ${WRIST}))), reach = min(out_, ${WRIST}) * a + hand * h + position.y * vec2(-here.y, here.x);
    vec3 wide = vec3(position.x - 0.65 * bent * hand, holds.y + 0.028 + reach.y, side * (0.030 + reach.x)), wideWay = vec3(normal.x, normal.y * here.x, -side * normal.y * here.y), shutWay = normalize(vec3(aShut.x * 26.0, aShut.y * 380.0, aShut.z * 330.0));
    at = mix(vec3(hip + turned(vec2(aShut.x, aShut.y * plump), steep), aShut.z * plump), wide, open); way = mix(vec3(turned(shutWay.xy, steep), shutWay.z), wideWay, open);
  } else if (kind < 4.5) {
    // The tail is a narrow roof on the ground and a fan in the air, widest while it brakes with its legs out.
    float a = position.y, fan = a * mix(0.07, mix(0.80, 0.35, drawn), open); vec2 back = vec2(-0.088 - position.x * cos(fan), 0.006 - 0.02 * position.x - mix(0.10, 0.07, open) * a * a * (0.02 + position.x)); at = vec3(hip + turned(back, steep), 0.021 * a + position.x * sin(fan)); way = vec3(turned(normal.xy, steep), normal.z);
  } else if (kind < 5.5) {
    // It stands with its feet beside each other; when it walks they change places, and whichever comes forward is lifted.
    float up = aPart.y, pace = aDoes.y + side * 1.5708; vec2 top = hip + turned(vec2(-0.004, -0.020), steep), stands = vec2(0.010 + 0.004 * side + aMoves.y * STEP * asin(sin(pace)) / ${Math.PI}, aMoves.y * 0.020 * max(cos(pace), 0.0)), hangs = mix(vec2(0.012, 0.018), hip + vec2(-0.082, -0.030), drawn), foot = mix(stands, hangs, open), heel = mix(foot, top, 0.5) + vec2(-0.013 * (1.0 - sleeps) * (1.0 - drawn), 0.0);
    at = vec3((up < 1.0 ? mix(foot, heel, up) : mix(heel, top, up - 1.0)) + vec2(position.x * mix(1.0, -0.5, drawn), position.y), side * mix(0.021, 0.024, clamp(up - 1.0, 0.0, 1.0)) + position.z); way = normal;
  } else { at = vec3(position.x * 0.135 - 0.02, 0.005, position.z * 0.075); way = normal; }
  vec4 world = instanceMatrix * vec4(at, 1.0), seen = viewMatrix * world; vSeen = seen.xyz; vWay = (viewMatrix * instanceMatrix * vec4(way, 0.0)).xyz; vAt = position; vShut = aShut; vPart = aPart; vLit = aLight; vTone = aTone;
  // The lamps of the streets shine up at whoever flies above the roofs; close over a roof it stands between them.
  vFlies = vec3(open, open * smoothstep(8.0, 11.5, world.y), sleeps); gl_Position = projectionMatrix * seen;
}`;
const FRAGMENT = /* glsl */`
uniform vec3 uLampTint; varying vec3 vAt; varying vec3 vShut; varying vec2 vPart; varying vec3 vWay; varying vec3 vSeen; varying vec3 vLit; varying vec4 vTone; varying vec3 vFlies;
// 1 for a bird that has this kind of coat (COATS).
float kinds(float k) { return 1.0 - step(0.5, abs(vTone.w - k)); }
// Feathers that lie over each other like tiles: 0 at the root of one and 1 at its round tip; and a number from 0 to 1 that each of them has for itself.
vec2 plume(vec2 at) { float row = floor(at.y), x = at.x + 0.5 * mod(row, 2.0), q = fract(x) - 0.5, far = at.y - row + 2.0 * q * q; if (far > 1.0) { row += 1.0; x = at.x + 0.5 * mod(row, 2.0); far = 0.0; } return vec2(far, fract(sin(floor(x) * 12.9 + row * 78.2) * 437.5)); }
// 1 between two borders, with edges as soft as the distance asks for.
float band(float v, float from, float to, float soft) { return smoothstep(from - soft, from + soft, v) * (1.0 - smoothstep(to - soft, to + soft, v)); }
void main() {
  float kind = vPart.x, soft = 0.0005 + 0.0008 * length(vSeen); if (kind > 5.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, 0.42 * (1.0 - vFlies.x) * (1.0 - smoothstep(0.15, 1.0, length(vAt.xz)))); return; }
  vec3 n = normalize(vWay), eye = normalize(-vSeen), up = normalize((viewMatrix * vec4(0.15, 1.0, 0.25, 0.0)).xyz); if (kind > 3.5 && kind < 4.5 && dot(n, eye) < 0.0) n = -n; float above = dot(n, up), under = smoothstep(0.15, -0.25, above), feathers = 1.0;
  // The marks of a rock pigeon are the bird's own colour, much darker. Only a grey one has a neck that shines. aTone.w says which kind of coat it is (COATS).
  vec3 coat = vTone.rgb, dark = coat * dot(coat, vec3(0.16)), colour = coat; float grey = smoothstep(0.95, 1.1, coat.b / coat.r), white = 0.0, near_ = 1.0 - smoothstep(0.0016, 0.0034, soft);
  if (kind < 1.5) {
    // Below and in front it is darker than on its wings. The neck is slate, and its small feathers catch the light in green, further down in purple, so that no stripe has an edge.
    float s = vShut.x, at = s + 0.012 * above; vec2 tile = plume(vec2(atan(vShut.z, -vShut.y) * 7.0, -150.0 * s)); at += 0.014 * (tile.y - 0.5); colour = mix(coat * mix(0.92, 0.80, grey), vec3(0.60, 0.62, 0.66), 0.8 * grey * smoothstep(-0.066, -0.080, s) * smoothstep(-0.004, 0.006, vShut.y));
    float neck = smoothstep(0.058, 0.090, at) * (1.0 - smoothstep(0.112, 0.130, s)), glints = pow(max(dot(n, normalize(eye + up)), 0.0), 3.0) * mix(1.0, 0.40 + 1.2 * tile.y, near_); colour = mix(colour, coat * mix(0.72, 0.32, grey), max(neck, smoothstep(0.112, 0.130, s)));
    colour += grey * neck * (0.25 + glints) * mix(vec3(0.060, 0.016, 0.054), vec3(0.002, 0.078, 0.042), smoothstep(0.078, 0.100, at)) + (1.0 - grey) * neck * glints * coat * 0.25;
    // White: the head of a bald one and its belly, everything of a saddled one, and of a ringed one everything but the feathers round its neck.
    white = kinds(2.0) * max(smoothstep(0.106, 0.112, at), 1.0 - smoothstep(-0.034, -0.024, vShut.y)) + kinds(3.0) + kinds(4.0) * (1.0 - smoothstep(0.066, 0.074, at) * (1.0 - smoothstep(0.110, 0.118, at)) * smoothstep(0.30, 0.36, tile.y + 22.0 * (s - 0.075)));
    if (s > 0.18) { feathers = 0.0; colour = mix(mix(vec3(0.36, 0.25, 0.21), vec3(0.075, 0.075, 0.080), grey * (1.0 - white)), vec3(0.62, 0.60, 0.57), (1.0 - smoothstep(0.031 - soft, 0.031 + soft, vAt.x)) * smoothstep(-0.003 - soft, -0.003 + soft, vAt.y)); }
  } else if (kind < 3.5) {
    // Across the arm two bars, on the hand long dark feathers. From below a wing is nearly white, with a dark hind edge.
    vec2 tile = plume(vec2(abs(vAt.z) * 72.0, vPart.y * 9.0)); float out_ = abs(vAt.z), c = vPart.y + 0.10 * (1.0 - out_ / ${WRIST}), hand = smoothstep(${WRIST} - mix(0.004, 0.030, vFlies.x), ${WRIST} + mix(0.012, 0.035, vFlies.x), out_), wave = 0.006 * sin(out_ * 230.0), edge = 8.0 * soft, quills = 0.5 + 0.5 * sin((vPart.y * 0.55 + (out_ - ${WRIST}) * 1.5) * 75.0);
    colour = mix(coat * mix(0.95, 1.32, smoothstep(0.02, 0.34, vPart.y)) * (1.0 - 0.10 * near_ * smoothstep(0.70, 1.0, tile.x)), dark, max(band(c + wave, 0.60, 0.70, edge), band(c - wave, 0.82, 0.95, edge)) * (1.0 - hand)); colour = mix(colour, dark, kinds(5.0) * (1.0 - hand) * 0.85 * smoothstep(0.10, 0.20, vPart.y) * smoothstep(0.45, 0.60, tile.x) * smoothstep(0.38, 0.44, tile.y)); colour = mix(colour, mix(coat * mix(0.62, 0.95, vFlies.x), dark, mix(0.35, 0.0, vFlies.x) + mix(0.65, 1.0, vFlies.x) * smoothstep(0.20, mix(0.75, 1.05, vFlies.x), vPart.y * mix(1.0, 0.7, vFlies.x) + (out_ - ${WRIST}) * 3.0)) * (0.82 + 0.36 * quills), hand);
    if (kind > 2.5) colour = mix(colour, mix(vec3(0.50, 0.51, 0.53), coat * 0.5, smoothstep(0.66, 0.98, vPart.y + 0.45 * smoothstep(0.20, ${SPAN}, out_))) * (0.90 + 0.20 * quills * smoothstep(0.06, 0.16, out_)), vFlies.x);
    white = (kinds(2.0) + kinds(3.0)) * smoothstep(${WRIST - 0.012}, ${WRIST}, out_ + 0.014 * tile.y) + kinds(3.0) * (1.0 - smoothstep(0.10, 0.22, vPart.y + 0.10 * tile.y)) + kinds(4.0);
  } else if (kind < 4.5) { colour = mix(coat * 0.85, dark, smoothstep(0.057 - soft, 0.061 + soft, vAt.x)) * (0.90 + 0.10 * cos(vAt.y * 18.85)); white = kinds(2.0) + kinds(3.0); }
  else if (vPart.y > 1.0) white = kinds(2.0) + kinds(3.0) + kinds(4.0); else { feathers = 0.0; colour = mix(vec3(0.42, 0.070, 0.062), vec3(0.06, 0.05, 0.05), smoothstep(0.020, 0.024, vShut.x)); }
  if (feathers > 0.5) colour = mix(colour, ${WHITE} * (1.0 - 0.07 * near_ * smoothstep(0.9, 1.0, vPart.y) * step(1.5, kind)), min(white + kinds(1.0), 1.0));
  // An orange eye with a pale ring round it; asleep the lid is over it.
  if (vPart.y > 0.98 && kind > 0.5 && kind < 1.5 && vShut.x < 0.18) { float d = length(vAt.xy - vec2(0.0085, 0.0038)); colour = mix(colour, mix(mix(vec3(0.42, 0.40, 0.38), colour * 1.25, vFlies.z), mix(vec3(0.62, 0.17, 0.03), vec3(0.012), 1.0 - smoothstep(0.0021 - soft, 0.0021 + soft, d)), (1.0 - smoothstep(0.0040 - soft, 0.0040 + soft, d)) * (1.0 - step(0.5, vFlies.z))), 1.0 - smoothstep(0.0048 - soft, 0.0048 + soft, d)); }
  // The second light is that of the lamps below; times its own red it is thirteen times stronger by night than by day. By night that is what one sees of the flock against the sky, and it flashes as the bunch turns. By day the same side lies in the shade and is dark before the sky.
  gl_FragColor = vec4(colour * (vLit * (0.66 + 0.46 * above) + uLampTint * uLampTint.r * vFlies.y * (0.010 + 0.030 * under)), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// What people in Lahore keep on their roofs: about half of them grey, the others white, brown and pied. Each with its colour and its kind of coat: 0 two bars across the wing, 1 white, 2 bald: head, belly, tail and the tips of the wings white, 3 saddled: white but for the wings, 4 ringed: white but for the neck and the tail, 5 checked.
const COATS = [[0.27, 0.29, 0.335, 0], [0.50, 0.46, 0.41, 1], [0.20, 0.215, 0.25, 5], [0.215, 0.090, 0.052, 0], [0.31, 0.33, 0.375, 0], [0.24, 0.26, 0.30, 2], [0.25, 0.27, 0.315, 0], [0.20, 0.080, 0.045, 4], [0.165, 0.178, 0.205, 0], [0.50, 0.46, 0.41, 1], [0.26, 0.28, 0.325, 5], [0.23, 0.100, 0.060, 3], [0.29, 0.31, 0.355, 0]];

// around: the light at a place (probes.js). shared: the page's colours of light. sound: what is heard of them. day: whether it is day; by night they sleep.
export function pigeons(solid, around, shared, sound, day = () => true) {
  const geometry = shape(), does = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 4), 4), light = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 3), 3), tone = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 4), 4), moves = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 2), 2); geometry.setAttribute("aDoes", does); geometry.setAttribute("aMoves", moves); geometry.setAttribute("aLight", light); geometry.setAttribute("aTone", tone);
  const mesh = new THREE.InstancedMesh(geometry, new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { uLampTint: shared.uLampTint }, side: THREE.DoubleSide, transparent: true }), MANY); mesh.frustumCulled = false; mesh.renderOrder = -1;          // only their shadows let something through, so they come before everything else that does
  const v3 = () => new THREE.Vector3(), now = new Float32Array(20), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, "YZX"), large = new THREE.Vector3(), spot = v3(), last = v3(), fright = v3(), here = new THREE.Color();
  // place: which of the two is theirs, also while they are on their way to it. calm: for how long nobody has chased them, and stays: how long they stand that. joined, landed: how many have reached the round, and have begun to come down. time: how long the game has seen them fly, and next: when the last of them so far will be down.
  let place = 0, calm = 0, stays = 0, joined = 0, landed = 0, time = 0, next = 0, night = false;
  // What a bird knows of its flight: home, the place it sits at or is on its way to; from and leaves, where a stretch begins and how fast it goes there; end and comes, the same for its end; leg, which of the three stretches it is on (rises), t and long, for how many seconds already and how many it takes; aside, how far it has given way to others; rank, its place in the bunch from the next start on, and slot, the one it flies in now; waits, for how many seconds it stays down after a fright; last, how fast it is at the end of the round; flown, for how many seconds it has been in the air. neck: how far that is stretched, step, where in its step it is, gaze, how far the head is turned, and stride, how long the steps are, as aDoes and aMoves have them. faces: which way it means to stand. glance: for how long it still looks to where it looks now, looks, how far to the side that is, and tall, how far it stretches its neck for it.
  const birds = Array.from({ length: MANY }, (_, i) => { const [r, g, b, kind] = COATS[i], shade = some(0.9, 1.1); tone.setXYZW(i, r * shade, g * shade, b * shade, kind); return { at: v3(), to: v3(), from: v3(), leaves: v3(), end: v3(), comes: v3(), speeds: v3(), aside: v3(), light: new THREE.Color(), start: new THREE.Color(), beat: some(0, 6.283), size: some(0.92, 1.1), turn: 0, tilt: 0, roll: 0, open: 0, peck: 0, does: "looks", left: 0, t: 0, waits: 0, leg: 0, long: 1, last: 0, way: null, home: 0, flown: 0, rank: 0, slot: 0, neck: 0, step: 0, gaze: 0, stride: 0, faces: 0, glance: 0, looks: 0, tall: 0 }; });
  const sits = (b) => b.does !== "flies" && b.does !== "goes";
  // How bright it is where they sit or fly to, as one colour for the whole flock. What arrives there (now) stays the same, but the colours of the light go over into those of the game while it begins.
  const reads = ([x, y, z]) => around(spot.set(x, y, z), now);
  function colours() { const { uLampTint: { value: a }, uSkyTint: { value: b }, uSunTint: { value: c } } = shared, lamp = 0.55 * Math.hypot(now[0], now[1], now[2]) + now[3] + 0.01, sky = now[7] + 0.10, sun = 0.5 * now[11] + now[12]; here.setRGB(a.r * lamp + b.r * sky + c.r * sun, a.g * lamp + b.g * sky + c.g * sun, a.b * lamp + b.b * sky + c.b * sun).multiplyScalar(1.25); }
  // Whether somebody else sits, or means to sit, so near to a spot.
  const taken = (b, x, z, gap) => birds.some((o) => o !== b && (Math.hypot(o.to.x - x, o.to.z - z) < gap || (sits(o) && Math.hypot(o.at.x - x, o.at.z - z) < gap)));
  // How high the roof is at a spot, or null where nobody so thick can stand or has no room to open the wings and go up. To sleep they want it level all round, so that no tail hangs in the water dish.
  const level = (x, y, z) => [0, 1, 2, 3, 4, 5, 6, 7].every((k) => Math.abs((solid.floor(x + 0.2 * Math.cos((k * Math.PI) / 4), y + 0.4, z + 0.2 * Math.sin((k * Math.PI) / 4), 0.8) ?? Infinity) - y) < 0.02);
  const ground = (x, z, thick) => { const y = PLACES[place][1], f = solid.floor(x, y + 0.4, z, 0.8); return f === null || Math.abs(f - y) > 0.06 || solid.touches(x, f + 0.16, z, thick) || solid.touches(x, f + 0.5, z, 0.28) || (night && !level(x, f, z)) ? null : f; };
  // A free spot in their place, a hand from the next bird, for b.to. likes: how little it would like a spot, for who picks the best of them; without that the first one will do.
  function perch(b, likes = null) {
    const [x, y, z, r] = PLACES[place]; let least = Infinity; b.to.set(1e3, 0, 0);
    for (let k = 0; k < 40; k += 1) { const a = some(0, 6.283), d = r * (1 + 0.05 * Math.max(0, k - 25)) * Math.sqrt(Math.random()), px = x + d * Math.cos(a), pz = z + d * Math.sin(a), f = ground(px, pz, likes ? 0.15 : 0.10); if (f === null || taken(b, px, pz, likes ? 0.34 : 0.24)) continue; const cost = likes ? likes(px, pz) : 0; if (cost < least) { least = cost; b.to.set(px, f, pz); } if (!likes) return; }
    if (least === Infinity) b.to.set(x, y, z);
  }
  // Sets off on foot to a spot, unless something is in the way. None of them goes further from their place than this: from behind the battlement or under the pavilion nobody gets up into the air.
  function heads(b, x, z) {
    const { at } = b, [px, , pz, r] = PLACES[place], f = Math.hypot(x - px, z - pz) < r + 1.5 ? ground(x, z, 0.10) : null; if (f === null || taken(b, x, z, 0.24) || !solid.sees(at.x, at.y + 0.16, at.z, x, f + 0.16, z)) { b.to.copy(at); b.left = 0.4; return; }
    b.to.set(x, f, z); b.does = "walks"; b.t = 0;
  }
  // The game begins: all of them are on the left roof.
  function begins() {
    place = 0; calm = 0; stays = some(...CALM); night = !day(); reads(PLACES[0]); colours(); for (const b of birds) b.to.set(1e3, 0, 0);
    birds.forEach((b, i) => { perch(b); b.at.copy(b.to); b.speeds.set(0, 0, 0); b.aside.set(0, 0, 0); b.light.copy(here); Object.assign(b, { does: "looks", left: some(0, 2), t: 0, turn: some(0, 6.283), tilt: 0, roll: 0, open: 0, peck: 0, home: 0, neck: night ? -1 : 0, step: 0, gaze: 0, stride: 0, glance: 0 }); b.faces = b.turn; if (night) b.left = 0; shows(b, i, 0, 0); });
  }

  // flap: how high its wings are. bent: how far their wrists are.
  function shows(b, i, flap, bent) { mesh.setMatrixAt(i, m.compose(b.at, q.setFromEuler(e.set(b.roll, b.turn, b.tilt)), large.setScalar(b.size))); does.setXYZW(i, b.open, b.does === "flies" ? flap : b.step, b.peck, mix(b.neck, bent, b.open)); moves.setXY(i, b.gaze, b.stride); light.setXYZ(i, b.light.r, b.light.g, b.light.b); mesh.instanceMatrix.needsUpdate = does.needsUpdate = moves.needsUpdate = light.needsUpdate = true; }

  // Up they go, the nearest to the fright first. Whoever was about to come down stays in the air.
  function goUp(x, z, wild) {
    let first = Infinity; for (const b of birds) if (sits(b)) first = Math.min(first, Math.hypot(b.at.x - x, b.at.z - z)); const was = PLACES[birds.find(sits).home]; calm = 0; stays = some(...CALM); joined = landed = 0; fright.set(x, 0, z); reads(PLACES[place]);
    // They sort themselves on the ground already: whoever sits further to the right also flies there, so that nobody has to cross another's way.
    birds.slice().sort((a, b) => a.at.x - b.at.x).forEach((b, k) => { b.rank = k; });
    for (const b of birds) if (sits(b)) { b.waits = (Math.hypot(b.at.x - x, b.at.z - z) - first) * 0.11 + Math.random() * (wild ? 0.10 : 0.28); b.does = "goes"; b.t = 0; b.flown = 0; } else if (b.does === "flies" && b.leg === 2) rises(b); sound.wings(spot.set(was[0], was[1], was[2]), wild ? 1 : 0.7);
  }
  // One of the three numbers of a round, u places from its beginning.
  function between(at, u, which) { const k = Math.min(Math.floor(u), at.length / 3 - 2), p = k * 3 + which; return mix(at[p], at[p + 3], u - k); }
  // Where a bird is so many metres along the round: in its own place in the bunch, in which nobody quite keeps still. The bunch is narrower at both ends.
  function along(b, s, out) {
    const { long, at } = b.way, i = b.slot, wide = 0.55 + 0.45 * soft(Math.min(s, long - s) / 9), side = wide * (WIDE * ((2 * i + 1) / MANY - 1) + 0.18 * Math.sin(s * 0.31 + i * 1.7)), high = wide * (HIGH * (2 * ((i * 0.618) % 1) - 1) + 0.14 * Math.sin(s * 0.23 + i * 2.9));
    const n = at.length / 3 - 1, u = clamp(s / FINE, 0, n), from = Math.max(0, u - 2.5), to = Math.min(n, u + 2.5), dx = between(at, to, 0) - between(at, from, 0), dz = between(at, to, 2) - between(at, from, 2), l = Math.sqrt(dx * dx + dz * dz); out.set(between(at, u, 0) - (dz / l) * side, between(at, u, 1) + high, between(at, u, 2) + (dx / l) * side);
  }
  // The three stretches of a flight: up to the round (0), the round (1), down from it (2). The first and the last are curves of their own for every bird, from a place and a speed to a place and a speed.
  function rises(b) {
    b.does = "flies"; b.leg = 0; b.t = 0; b.slot = b.rank; b.way = (b.home === place ? BACK : OVER)[b.home]; b.home = place; b.from.copy(b.at); b.leaves.copy(b.speeds).setY(Math.max(b.speeds.y, 4 * (7 - b.at.y)));          // who turns back on the way down sinks on for a moment, but not into the roof
    b.aside.set(0, 0, 0); b.start.copy(b.light); b.to.set(1e3, 0, 0);
    along(b, 0.3, b.comes); along(b, 0, b.end); b.comes.sub(b.end).setLength(SPEED); b.long = (2.2 * b.from.distanceTo(b.end)) / (b.leaves.length() + SPEED);
  }
  // The later one joins the round the longer it takes over it, and nobody is down before the one before (lands), so that they come down one after another.
  function rounds(b) { const { long } = b.way; b.leg = 1; b.long = long / (SPEED * 0.95) + joined * 0.13; b.last = (2 * long) / b.long - SPEED; joined += 1; b.start.copy(b.light); }
  function lands(b, me) {
    const { long } = b.way, [x, y, z, r] = PLACES[place]; b.leg = 2; b.from.copy(b.at); along(b, long - 0.3, b.leaves); along(b, long, b.end); b.leaves.sub(b.end).setLength(-b.last); b.aside.set(0, 0, 0);
    // The first go furthest in, and everybody keeps to the own side of the bunch, so that nobody has to fly through those who sit there already. Nobody comes down beside her.
    // A spot is no good if the way down to it, steep at the end, leads through the battlement or the loft.
    const dx = x - b.at.x, dz = z - b.at.z, l = Math.hypot(dx, dz), deep = r * (0.9 - (1.8 * landed) / MANY), aside = 0.8 * r * ((2 * b.slot + 1) / MANY - 1), beside = Math.abs(me.at[1] - y) < 2; landed += 1; perch(b, (px, pz) => Math.abs(((px - x) * dx + (pz - z) * dz) / l - deep) + Math.abs(((pz - z) * dx - (px - x) * dz) / l - aside) + (solid.touches(px - (dx / l) * 0.45, y + 0.65, pz - (dz / l) * 0.45, 0.28) || solid.touches(px - (dx / l) * 0.9, y + 1.25, pz - (dz / l) * 0.9, 0.35) ? 3 : 0) + (beside ? 9 * Math.max(0, 1.1 - Math.hypot(px - me.at[0], pz - me.at[2])) : 0));
    b.end.copy(b.to); b.comes.set((dx / l) * 0.2, -1.4, (dz / l) * 0.2); next = Math.max(time + (2 * b.from.distanceTo(b.end)) / (b.last + 1.1), next + 0.22); b.long = next - time;
  }
  // One bird in the air: where it is after another dt, and what its wings do.
  let flap = 0, bent = 0, tucked = 0; function flies(b, dt, me, i) {
    if (b.leg < 2 && b.t >= b.long) { const more = b.t - b.long; if (b.leg === 0) rounds(b); else if (b.home === place) lands(b, me); else rises(b); b.t = b.leg === 1 ? more : dt; }
    const k = clamp(b.t / b.long), { at, speeds } = b; b.flown += dt; last.copy(at); let brakes = 0, fades = 1; tucked = b.leg === 0 ? soft((k - 0.3) / 0.4) : b.leg === 1 ? 1 : 1 - soft((k - 0.6) / 0.25);
    if (b.leg === 1) { along(b, SPEED * b.t + ((b.last - SPEED) * b.t * b.t) / (2 * b.long), at); } else { const kk = k * k, k3 = kk * k; spot.set(0, 0, 0).addScaledVector(b.from, 2 * k3 - 3 * kk + 1).addScaledVector(b.leaves, (k3 - 2 * kk + k) * b.long).addScaledVector(b.end, 3 * kk - 2 * k3).addScaledVector(b.comes, (k3 - kk) * b.long); at.copy(spot); if (b.leg === 2) { brakes = soft((k - 0.72) / 0.2); fades = 1 - soft((k - 0.76) / 0.24); } }
    at.addScaledVector(b.aside, fades); speeds.subVectors(at, last).divideScalar(Math.max(dt, 1e-3)); const flat = Math.hypot(speeds.x, speeds.z), by = flat > 0.05 ? clamp(wrap(Math.atan2(-speeds.z, speeds.x) - b.turn) * (1 - Math.exp(-dt * 12)), -10 * dt, 10 * dt) : 0; b.turn += by;
    // Whoever turns leans into it, as far as the speed and the bend ask for.
    b.roll += (-Math.atan((flat * by) / Math.max(dt, 1e-3) / 9.81) * soft((flat - 2) / 3) - b.roll) * (1 - Math.exp(-dt * 6));
    // The wings beat hard at the start and at the end; on the round now and then a stretch of gliding runs through the bunch.
    const climbs = clamp(Math.atan2(speeds.y, Math.max(flat, 1e-3)), -0.7, 1.1), glides = b.leg === 0 ? 0 : (1 - brakes) * soft((Math.sin(b.flown * 1.25 + i * 0.22) - 0.1) / 0.45); b.beat += dt * BEATS * 2 * Math.PI * (1 + 0.25 * Math.max(brakes, b.leg === 0 ? 1 - k : 0)); flap = mix(0.10 + 1.02 * Math.sin(b.beat), 0.24, glides); bent = mix(0.12 + 0.75 * Math.max(0, Math.cos(b.beat)), 0.15, glides); b.light.lerpColors(b.start, here, b.leg === 1 ? soft(k) : b.leg);
    if (b.leg === 2 && k === 1) { at.copy(b.to); speeds.set(0, 0, 0); b.does = "looks"; b.left = some(0.3, 1.6); b.step = 0; b.faces = b.turn; b.glance = 0; } return mix(climbs * 0.8, 0.75, brakes);
  }
  // Who comes too close to another in the air gives way, both of them by half. Close above the roof everybody keeps to the own way.
  const free = (b) => (b.does !== "flies" ? 0 : b.leg === 0 ? soft((b.at.y - 7) / 1.2) : b.leg === 1 ? 1 : 1 - 0.45 * soft((b.t / b.long - 0.4) / 0.3) - 0.55 * soft((b.t / b.long - 0.84) / 0.13));
  function apart(dt) {
    for (let i = 0; i < MANY; i += 1) for (let j = i + 1; j < MANY; j += 1) { const a = birds[i], b = birds[j], room = 0.95 * Math.min(free(a), free(b)); spot.subVectors(a.at, b.at); const d = spot.length(); if (d >= room || d < 1e-4) continue; spot.multiplyScalar(((room - d) * 4 * dt) / d); a.aside.add(spot); b.aside.sub(spot); }
    const fades = Math.exp(-dt * 0.9); for (const b of birds) b.aside.multiplyScalar(fades);
  }
  // The one Cassie watches: the nearest within 5 m, and rather one on the ground than one in the air.
  const near = (me) => { let best = null, least = 5; for (const b of birds) { const d = Math.hypot(b.at.x - me.at[0], b.at.z - me.at[2]) + (b.does === "flies" ? 1.5 : 0); if (Math.abs(b.at.y - me.at[1]) < 2.5 && d < least) { least = d; best = b; } } return best?.at ?? null; };

  // Chased from one place they always go to the other, however near she is.
  function flee(x, z, wild) { place = 1 - place; goUp(x, z, wild); }
  // Something has made a noise: at a place, so loud.
  function hears(at, loud) { if (loud > LOUD && birds.some((b) => sits(b) && Math.abs(b.at.y - at.y) < 2 && b.at.distanceTo(at) < 4)) flee(at.x, at.z, true); }

  function update(dt, me) {
    const [x, y, z, r] = PLACES[place]; let down = 0; for (const b of birds) if (sits(b)) down += 1;
    if (down && Math.hypot(x - me.at[0], z - me.at[2]) < r + 6 && Math.abs(y - me.at[1]) < 3) { const dares = me.speed < 0.05 ? 0.55 : 0.75 + 0.52 * Math.min(me.speed, 5) - 0.35 * me.duck; for (const b of birds) if (sits(b) && Math.hypot(b.at.x - me.at[0], b.at.y - me.at[1], b.at.z - me.at[2]) < dares) { flee(me.at[0], me.at[2], me.speed > 2.4 || me.doing === "fly"); down = 0; break; } }
    if (down === MANY) { calm += dt; if (calm > stays && !night) goUp(x, z, false); else if (me.at[1] < y - 2.5) return; }          // from below nobody sees them behind the battlement
    colours(); time += dt; if (down < MANY) apart(dt); for (let i = 0; i < MANY; i += 1) {
      const b = birds[i], { at } = b; let open = 0, peck = 0, tilt = 0, neck = b.tall, gaze = 0, stride = 0; flap = bent = 0; b.t += dt; b.left -= dt;
      // Nobody jumps up into the one who has just left beside him, or towards the street, where the loft and the pavilion stand.
      if (b.does === "goes" && b.t > b.waits && (b.t > b.waits + 0.8 || !birds.some((o) => o.does === "flies" && o.leg === 0 && at.distanceTo(o.at) < 0.75))) { const ax = at.x - fright.x, az = at.z - fright.z, l = Math.hypot(ax, az) || 1; b.speeds.set((0.7 * ax) / l, 3.2, Math.min(0, (0.7 * az) / l)); rises(b); }
      if (b.does === "flies") { tilt = flies(b, dt, me, i); open = 1; peck = tucked; }
      else if (sits(b)) {
        const d = Math.hypot(at.x - me.at[0], at.z - me.at[2]), sees = d < 3.6 && Math.abs(at.y - me.at[1]) < 1.6;
        // Its eyes are at the sides of its head: who watches her turns one of them to her. Otherwise the head jumps from one thing to the next and is held still between.
        b.glance -= dt; if (b.glance < 0) { b.glance = some(0.4, 2.4); b.looks = some(-1.1, 1.1); b.tall = some(-0.1, 0.65); }
        if (sees) { const to = wrap(Math.atan2(at.z - me.at[2], me.at[0] - at.x) - b.turn); neck = 1; gaze = clamp(to - Math.sign(to) * (Math.PI / 2), -1.2, 1.2); } else gaze = b.looks;
        if (night) { if (sees) b.left = Math.max(b.left, some(2, 5)); else if (b.left < 0) { neck = -1; gaze = 0; } b.does = "looks"; } else if (b.does === "pecks") { const u = (b.t * (1.6 + 0.8 * ((i * 0.618) % 1))) % 1; peck = Math.sin(Math.PI * clamp(u / 0.62)) ** 0.8; if (b.left < 0) { b.does = "looks"; b.left = some(0.4, 2.2); } }
        else if (b.does === "walks") { const dx = b.to.x - at.x, dz = b.to.z - at.z, l = Math.hypot(dx, dz), off = wrap(Math.atan2(-dz, dx) - b.turn), by = Math.min(l, (sees ? 0.55 : 0.34) * Math.max(0, Math.cos(off)) * dt), blocked = l > 0.02 && birds.some((o) => { const p = o.does === "flies" ? o.to : o.at, ox = p.x - at.x, oz = p.z - at.z; return o !== b && ox * ox + oz * oz < 0.05 && ox * dx + oz * dz > 0; }); b.turn += clamp(off * (1 - Math.exp(-dt * 9)), -6 * dt, 6 * dt); b.faces = b.turn; gaze = 0; if (l > 1e-4 && !blocked) { at.x += (dx / l) * by; at.z += (dz / l) * by; } b.step = (b.step + (by * Math.PI) / (STEP * b.size)) % (2 * Math.PI); stride = 1; neck = 0.35; if (l < 0.02 || blocked) { if (blocked) b.to.copy(at); b.does = Math.random() < 0.7 ? "pecks" : "looks"; b.left = some(0.8, 2.6); b.t = 0; } }
        else if (b.left < 0) { if (sees) { const a = Math.atan2(at.z - me.at[2], at.x - me.at[0]) + some(-0.7, 0.7); heads(b, at.x + 0.5 * Math.cos(a), at.z + 0.5 * Math.sin(a)); } else if (Math.random() < 0.45) { b.does = "pecks"; b.t = 0; b.left = some(0.9, 3); } else { perch(b); const far = b.to.distanceTo(at), k = far > 1.1 ? 0.6 / far : 1; heads(b, mix(at.x, b.to.x, k), mix(at.z, b.to.z, k)); } } else if (sees && Math.random() < dt * 0.5) b.faces = b.turn + some(-0.9, 0.9);
        // On the spot it turns with small steps.
        const round = b.faces - b.turn; if (Math.abs(round) > 1e-3) { const by = clamp(round, -3.5 * dt, 3.5 * dt); b.turn += by; b.step = (b.step + 8 * Math.abs(by)) % (2 * Math.PI); stride = 0.4; }
        b.light.lerp(here, 1 - Math.exp(-dt * 3)); b.roll *= Math.exp(-dt * 12);
      }
      b.open += (open - b.open) * (1 - Math.exp(-dt * 30)); b.peck += (peck - b.peck) * (1 - Math.exp(-dt * 26)); b.gaze += (gaze - b.gaze) * (1 - Math.exp(-dt * 20)); b.stride += (stride - b.stride) * (1 - Math.exp(-dt * 14)); b.tilt += (tilt - b.tilt) * (1 - Math.exp(-dt * 10)); b.neck += (neck - b.neck) * (1 - Math.exp(-dt * (neck < 0 ? 1.5 : 14))); shows(b, i, flap, bent);
    }
  }
  begins(); return { mesh, birds, begins, update, hears, near };
}
