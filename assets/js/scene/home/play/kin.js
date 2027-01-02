// ABOUTME: The four other cats of the game and how each is made out of Cassie's body: a big round ginger tom, a small tabby that is black and white, and two kittens, one gray and one white. None of them is a real cat.
// ABOUTME: Her skin is taken joint by joint, grown or shrunk there, pushed out or in, and set down on the ground again in each of its poses; every hair gets another colour. Sums only, done on a thread of their own (kin-aside.js); coat.js draws what comes out.
import * as THREE from "../../../../vendor/three/three.core.min.js";
import { POSES, Skeleton, ease, noise } from "../grow.js";

const { exp, hypot, max, min, sign } = Math, clamp = (v) => min(1, max(0, v));
// The plain standing cat, in her own units: her nose at x 440, her rump at -160, the ground at y 0. Where the middle of her tail, her forelegs and her hind legs runs there, and how far to the side a leg stands.
const TAIL = [[-154, 330], [-220, 307], [-282, 258], [-325, 212], [-358, 179], [-396, 156], [-440, 130]], FORE = [[246, 306], [232, 186], [247, 62], [264, 21]], HIND = [[-86, 283], [-66, 192], [-154, 112], [-150, 24]], ASIDE = 39;
function nearestOn(line, x, y) { let best = null; for (let i = 1; i < line.length; i += 1) { const [[ax, ay], [bx, by]] = [line[i - 1], line[i]], k = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)), px = ax + (bx - ax) * k, py = ay + (by - ay) * k, d = hypot(x - px, y - py); if (!best || d < best.d) best = { px, py, d, k: (i - 1 + k) / (line.length - 1) }; } return best; }

// size: how large the cat is against Cassie, by its trunk. grow: how much larger than that a joint is, with all that hangs on it. eyes: the same for its eyeballs and the lids round them.
// wide, sag: how much broader its trunk is, as a share, and how far its belly hangs, in units. neck, legs: how much thicker they are. tail: how thick it is at its root and at its tip. cheeks, short, brow: how far its cheeks stand out, which share of its muzzle is missing, how much higher its forehead is. ruff: how far the fur of its chest stands out.
// long, lift: how long its hairs are against hers, and how far they stand off. paint: what colour a hair has whose root is there on the plain cat: how dark it is, and how white. darker, whiter: what she has there.
// looks: its colours, as light and not as dots of a screen: pale and dark fur, white fur, skin, the rims of its eyes, its irises near the pupil and at their edge.
export const KIN = {
  ginger: {
    size: 1.15, grow: { head: 1.07, earL: 0.88, earR: 0.88, armL: 0.95, armR: 0.95, thighL: 0.96, thighR: 0.96, tail1: 0.94 }, eyes: 0.97, wide: 0.32, sag: 30, neck: 1.30, legs: 1.18, tail: [1.40, 1.35], cheeks: 16, short: 0.05, brow: 0, ruff: 14, long: 1.05, lift: 1.05,
    paint(x, y, z, darker, whiter) { const chin = ease(y, 372, 350) * ease(x, 392, 410), toes = ease(y, 34, 16), chest = ease(x, 232, 268) * ease(y, 318, 286) * ease(y, 205, 240) * ease(Math.abs(z), 46, 18); return [clamp(darker * 0.96 + 0.05), max(0.92 * chin, 0.72 * toes, 0.55 * chest, 0.35 * whiter)]; },
    looks: { pale: [0.600, 0.255, 0.066], dark: [0.265, 0.066, 0.012], white: [0.830, 0.690, 0.500], skin: [0.600, 0.285, 0.215], rim: [0.030, 0.012, 0.008], iris: [[0.420, 0.235, 0.030], [0.250, 0.098, 0.010]] }
  },
  tabby: {
    size: 0.86, grow: { head: 1.02, tail1: 0.96 }, eyes: 1.04, wide: 0.05, sag: 8, neck: 1.02, legs: 0.96, tail: [1.05, 1.05], cheeks: 2, short: 0.10, brow: 2, ruff: 4, long: 1.08, lift: 1.05,
    // Black over its ears and eyes with a white blaze between them, a black saddle and a black tail; its muzzle, throat, belly and legs are white. Where one goes over into the other it is uneven, and another way on each side.
    paint(x, y, z, darker) {
      const a = Math.abs(z), side = z > 0 ? 0 : 7.3, wave = 15 * noise(x * 0.016 + side, y * 0.016, 3.1) + 7 * noise(x * 0.05, y * 0.05 + side, 9.7), cap = x > 318 ? ease(a + 0.12 * wave, 4.5 + 17 * ease(y, 428, 368), 9 + 19 * ease(y, 428, 368)) * ease(y + 0.35 * wave + 0.34 * max(0, 74 - a), 372, 380) : 0;
      const saddle = x <= 318 ? ease(y + wave + (x > 120 ? (x - 120) * -0.20 : 0) + (x < -60 ? (-60 - x) * 0.45 : 0), 252, 264) * ease(x + wave, 262, 244) : 0, patch = x < -165 && (x < -215 || y > 215) ? ease(x + 0.4 * wave, -428, -414) : max(saddle, cap, x > 270 && x <= 330 ? ease(y + wave, 352, 364) * ease(x + 0.5 * wave, 296, 306) : 0);
      return [clamp((0.50 + 0.62 * darker) * patch), 1 - patch];
    },
    looks: { pale: [0.155, 0.128, 0.104], dark: [0.016, 0.0145, 0.014], white: [0.880, 0.855, 0.815], skin: [0.620, 0.330, 0.300], rim: [0.006, 0.005, 0.005], iris: [[0.190, 0.300, 0.062], [0.095, 0.150, 0.022]] }
  },
  gray: {
    size: 0.54, grow: { neck: 1.17, head: 1.21, earL: 1.06, earR: 1.06, armL: 0.88, armR: 0.88, thighL: 0.90, thighR: 0.90, handL: 1.10, handR: 1.10, footL: 1.06, footR: 1.06, tail1: 0.80, tail2: 0.90, tail3: 0.94 }, eyes: 1.18, wide: 0.24, sag: 15, neck: 1.08, legs: 1.14, tail: [1.25, 0.62], cheeks: 8, short: 0.30, brow: 9, ruff: 3, long: 1.80, lift: 1.85,
    paint: (x, y, z, darker) => [clamp(0.16 + 0.13 * darker + 0.05 * noise(x * 0.03, y * 0.03, z * 0.03)), 0],
    looks: { pale: [0.212, 0.221, 0.246], dark: [0.088, 0.093, 0.108], white: [0.420, 0.430, 0.450], skin: [0.150, 0.118, 0.118], rim: [0.010, 0.010, 0.011], iris: [[0.230, 0.270, 0.110], [0.120, 0.155, 0.062]] }
  },
  white: {
    paint: () => [0, 1],
    looks: { pale: [0.820, 0.800, 0.765], dark: [0.600, 0.560, 0.520], white: [0.905, 0.890, 0.860], skin: [0.700, 0.380, 0.345], rim: [0.034, 0.024, 0.025], iris: [[0.130, 0.290, 0.540], [0.045, 0.125, 0.310]] }
  }
};
KIN.white = { ...KIN.gray, ...KIN.white };          // the same kitten in another coat

// How far a place on the plain cat moves. flat: 1 when the cat lies and its belly does not hang, spread: how much of its width shows then: more when it lies on its belly, less when it lies on its side.
function moves({ eyes, wide, sag, neck, legs, tail, cheeks, short, brow, ruff }, [ex, ey, ez], R) {
  return (x, y, z, { flat, spread }, out) => {
    const a = Math.abs(z), s = sign(z) || 1; let dx = 0, dy = 0, dz = 0; const trunk = ease(x, -158, -20) * ease(x, 262, 130);
    dz += z * wide * spread * trunk * ease(y, 168, 214) * (1 - 0.45 * ease(y, 325, 385)); dy -= sag * (1 - 0.88 * flat) * ease(x, -120, 40) * ease(x, 262, 60) * ease(y, 300, 180);
    if (x < -150 && (x < -215 || y > 215)) { const { px, py, k } = nearestOn(TAIL, x, y), by = (tail[0] + (tail[1] - tail[0]) * k - 1) * ease(x, -150, -178); dx += (x - px) * by; dy += (y - py) * by; dz += z * by; }
    if (y < 214 && (x > 140 || x < 20)) { const { px } = nearestOn(x > 140 ? FORE : HIND, x, y), by = (legs - 1) * ease(y, 214, 165); dx += (x - px) * by; dz += (z - s * ASIDE) * by; }
    if (x > 205 && x < 352) { const on = ease(x, 205, 255) * ease(x, 352, 318), middle = 312 + (x - 225) * 0.55; dy += min(0, y - middle) * (neck - 1) * on * ease(y, 250, 290); dz += z * (neck - 1) * on * ease(y, 250, 290); dx += ruff * ease(x, 215, 262) * ease(x, 345, 300) * ease(y, 215, 250) * ease(y, 345, 305); }
    if (x > 296) {
      const on = ease(x, 296, 335); dz += s * cheeks * on * exp(-(((x - 368) / 34) ** 2) - ((y - 348) / 26) ** 2) * ease(a, 14, 44); dx -= short * max(0, x - 402) * ease(y, 398, 378); dy += brow * on * ease(y, 392, 424);
      // Round the eye all of it grows from the middle of the ball, and that fades into the face.
      const ox = x - ex, oy = y - ey, oz = z - s * ez, far = hypot(ox, oy, oz) / R, by = (eyes - 1) * ease(far, 2.5, 1.35); dx += ox * by; dy += oy * by; dz += oz * by;
    }
    out.set(dx, dy, dz);
  };
}

// What growCoat (grow.js) does her over with. Gives the joints of the other cat (bones), its table, what moves a place on its head (moved) and its colours (paint).
export function kinOf(name) {
  const recipe = KIN[name], { grow, eyes, long, lift, paint } = recipe;
  return function remakes(f, { table, bones, skins, plain }) {
    const n = table.corners, move = moves(recipe, table.eye, table.eyeRadius), at = bones.at, v = new THREE.Vector3(), d = new THREE.Vector3(), sum = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), SIDE = new THREE.Vector3(0, 0, 1), axis = new THREE.Vector3(), spare = [new THREE.Vector3(), new THREE.Vector3()];
    const main = Uint8Array.from({ length: n }, (_, i) => { let best = 0; for (let k = 1; k < 4; k += 1) if (f.shares[k][i] > f.shares[best][i]) best = k; return f.bones[best][i]; }), cornersOf = (...names) => { const ids = new Set(names.flatMap((b) => (at[b] === undefined ? [at[`${b}L`], at[`${b}R`]] : [at[b]]))), list = []; for (let i = 0; i < n; i += 1) if (ids.has(main[i])) list.push(i); return list; };
    const [fore, hind, rump] = [cornersOf("toes", "hand"), cornersOf("pad", "foot"), cornersOf("root", "thigh", "tail1", "tail2")], own = new Skeleton(table), poses = {};
    for (const [p, pose] of POSES.entries()) {
      const was = bones.poses[pose], turns = was.turns.map((t) => t.clone()), sizes = was.sizes.map((s, i) => s * (grow[table.names[i]] ?? 1)), root = was.root.clone(), lies = LIES[pose], { flat } = lies, from = skins[p].at, pushed = new Float32Array(n * 3); for (let i = 0; i < n; i += 1) { move(plain[i * 3], plain[i * 3 + 1], plain[i * 3 + 2], lies, d); d.toArray(pushed, i * 3); }
      // Where a corner is then: pushed in the frame of each joint it hangs on, and taken along by where that joint is now.
      const placed = (i, out) => { out.set(0, 0, 0); for (let k = 0; k < 4; k += 1) { const s = f.shares[k][i] / 255; if (!s) continue; const b = f.bones[k][i]; v.fromArray(from, i * 3).applyMatrix4(was.undo[b]).add(d.fromArray(pushed, i * 3)).applyMatrix4(own.world[b]); out.addScaledVector(v, s); } return out; }, lowest = (list) => list.reduce((low, i) => min(low, placed(i, sum).y), 9), stood = (list) => list.reduce((low, i) => min(low, from[i * 3 + 1]), 9), solve = () => own.solve(turns, sizes, root), middle = (names) => names.reduce((x, b) => x + own.world[at[b]].elements[12], 0) / names.length;
      // Its legs are shorter than hers and its belly hangs: it is tipped and lowered until its paws are on the ground again, and sitting its forepaws and its rump. Its head looks straight ahead all the same, and its hind legs point where they pointed.
      const sits = pose === "sit", behind = sits ? rump : hind, [toFore, toHind] = [stood(fore), stood(behind)], tip = (by) => { turns[at.root].premultiply(q.setFromAxisAngle(SIDE, by)); for (const [b, share] of [["neck", 0.5], ["head", 0.5], ...(sits ? [["thighL", 1], ["thighR", 1]] : [])]) about(at[b], -by * share); };
      const about = (id, by) => { own.world[bones.parents[id]].decompose(spare[0], q2, spare[1]); axis.copy(SIDE).applyQuaternion(q2.invert()); turns[id].premultiply(q.setFromAxisAngle(axis, by)); }; solve();
      if (!flat || sits) for (let go = 0; go < 7; go += 1) { const off = lowest(fore) - toFore - (lowest(behind) - toHind), apart = middle(["toesL", "toesR"]) - middle(sits ? ["root", "tail1"] : ["padL", "padR"]); tip(-Math.atan2(off, apart)); solve(); root.y -= lowest(behind) - toHind; solve(); } const all = Array.from({ length: n }, (_, i) => i), sunk = pose === "stand" ? 0 : stood(all) - lowest(flat === 1 ? all : rump); if (sunk > 0) { root.y += sunk; solve(); }
      // Lying, its paws go down to the floor they would hang over, and sitting its hind paws: each leg is turned a little from its hip or its shoulder.
      if (flat) for (const [limb, ends] of [["thigh", ["pad", "foot"]], ["arm", ["toes", "hand"]]]) for (const side of ["L", "R"]) { if (sits && limb === "arm") continue; const list = cornersOf(...ends.map((b) => b + side)), to = stood(list), id = at[limb + side]; for (let go = 0; go < 5; go += 1) { const off = lowest(list) - to, arm = spare[0].setFromMatrixPosition(own.world[at[ends[0] + side]]).x - spare[1].setFromMatrixPosition(own.world[id]).x; if (Math.abs(off) < 1e-3 || Math.abs(arm) < 0.05) break; about(id, clampTo(-off / arm, 0.12)); solve(); } }
      // And its tail lies as low as hers did at every joint.
      if (pose !== "stand") for (let i = 1; i < 6; i += 1) { const id = at[`tail${i}`], a = own.world[id].elements, b = own.world[at[`tail${i + 1}`]].elements, l = hypot(b[12] - a[12], b[13] - a[13], b[14] - a[14]), want = was.world[at[`tail${i + 1}`]].elements[13], turn = Math.asin(clampTo((want - a[13]) / l, 0.999)) - Math.asin(clampTo((b[13] - a[13]) / l, 0.999)); axis.set(a[14] - b[14], 0, b[12] - a[12]).normalize(); own.world[id].decompose(spare[0], q2, spare[1]); axis.applyQuaternion(q2.invert()); turns[id].multiply(q.setFromAxisAngle(axis, turn)); solve(); }
      const out = skins[p].at.slice(), low = new THREE.Vector3(9, 9, 9), top = new THREE.Vector3(-9, -9, -9); for (let i = 0; i < n; i += 1) { placed(i, sum).toArray(out, i * 3); low.min(sum); top.max(sum); } const span = max(top.x - low.x, top.y - low.y, top.z - low.z); skins[p].at = out; for (let k = 0; k < 3; k += 1) for (let i = 0; i < n; i += 1) f.places[p][k][i] = Math.round(((out[i * 3 + k] - low.getComponent(k)) / span) * 65535);
      poses[pose] = { low: low.toArray(), span, root: root.toArray(), turns: turns.map((t) => t.toArray()), sizes };
    }
    // Round her eyes it was worked out how dark it is between her brow and her cheeks. In a rounder face less of that is left, and a pale one would have rings there.
    const [ex, ey, ez] = table.eye, far = (i) => hypot(plain[i * 3] - ex, plain[i * 3 + 1] - ey, Math.abs(plain[i * 3 + 2]) - ez) / table.eyeRadius; for (let i = 0; i < n; i += 1) { const lit = 0.72 * ease(far(i), 3.4, 1.9); if (lit && plain[i * 3] > 340) for (const shade of f.shades) shade[i] += (255 - shade[i]) * lit; }
    for (let i = 0; i < n; i += 1) { const [dark, white] = paint(plain[i * 3], plain[i * 3 + 1], plain[i * 3 + 2], f.dark[i] / 255, f.white[i] / 255); f.long[i] = min(255, f.long[i] * long); f.lift[i] = min(255, f.lift[i] * lift); if (f.bare[i] > 90) continue; f.dark[i] = 255 * dark; f.white[i] = 255 * white; }          // bare skin keeps its own: the rims of its eyes
    const moved = ([x, y, z]) => { move(x, y, z, LIES.stand, d); return [x + d.x, y + d.y, z + d.z]; }, made = { ...table, poses, eye: moved(table.eye), eyeRadius: table.eyeRadius * eyes }; return { table: made, bones: new Skeleton(made), moved, paint };
  };
}
const LIES = { stand: { flat: 0, spread: 1 }, sit: { flat: 0.35, spread: 1.1 }, lie: { flat: 1, spread: 1.45 }, flop: { flat: 1, spread: 0.30 } };
const clampTo = (v, most) => min(most, max(-most, v));
