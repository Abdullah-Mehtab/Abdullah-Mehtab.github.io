// ABOUTME: Grows Cassie's coat: where each of some hundred thousand hairs has its root in each of her poses, which way it lies, what colour it is, and what her lids and her lips do to it. Only sums, no picture (coat.js draws it).
// ABOUTME: It takes a second or more, so grow-aside.js does it on a thread of its own while the page goes on moving. Shape: "Fripouille" by guillaume.bolis (CC BY 4.0); what is in the files is in assets/models/_source/home/README.md.
import * as THREE from "../../../vendor/three/three.core.min.js";
import { turn } from "./warm.js";

export const UNIT = 0.0029;                 // one of the body's own units, in the measure of her poses
export const LONGEST = 48;                  // a hair, in those units
const WHISKERS = 44;
// Her mouth on the front of the plain cat (up, sideways), from under the nose down and then round under one pad and up at the end (the other side is the same): short dark strands laid end to end.
const MOUTH = [[362, 0], [355.4, 0], [353.9, 1.7], [352.7, 3.7], [351.9, 5.8], [351.6, 7.9], [351.9, 9.9], [352.7, 11.8], [353.9, 13.4], [355.5, 14.8]];
export const POSES = ["stand", "sit", "lie", "flop"];

const fract = (v) => v - Math.floor(v);
// Smooth random numbers in space, about -1 to 1.
export function noise(x, y, z) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]; let [u, v, w] = [x - i, y - j, z - k]; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const at = (a, b, c) => { let h = Math.imul(i + a, 73856093) ^ Math.imul(j + b, 19349663) ^ Math.imul(k + c, 83492791); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };
  const row = (b, c) => at(0, b, c) * (1 - u) + at(1, b, c) * u, slab = (c) => row(0, c) * (1 - v) + row(1, c) * v; return slab(0) * (1 - w) + slab(1) * w;
}

// Undoes pack_cat.py: a column holds the steps from one corner to the next, low bytes and high bytes apart.
function unpackCat(buffer, { corners: n, triangles: m, hairs }) {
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
  // How each bone has moved since the pose the skin was made in: three rows of four numbers to a bone.
  moved(pose, out) { for (let i = 0; i < this.count; i += 1) { const e = this.product.multiplyMatrices(this.world[i], this.poses[pose].undo[i]).elements; for (let r = 0; r < 3; r += 1) for (let k = 0; k < 4; k += 1) out[i * 12 + r * 4 + k] = e[k * 4 + r]; } }
}

const fold = (x, y, z, out, at) => { const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let [a, b] = [x / s, y / s]; if (z < 0) [a, b] = [(1 - Math.abs(b)) * (a >= 0 ? 1 : -1), (1 - Math.abs(a)) * (b >= 0 ? 1 : -1)]; out[at] = Math.round(a * 127); out[at + 1] = Math.round(b * 127); };

// The pads of her soles, the same sum as pads() in the shader of her skin.
function sole(x, z) { const hind = x < 60, u = x - (hind ? -137 : 261), v = Math.abs(Math.abs(z) - (hind ? 31 : 36)); return Math.min(Math.hypot(u / 8.8, v / 12.4) + 0.22 * ease(v, 5, 0) * ease(u, 0, -8), Math.hypot((u - 23) / 5.9, (v - 7.2) / 4.6), Math.hypot((u - 14.8) / 5.4, (v - 17.4) / 4.3)); }

// How much of a place on the plain cat belongs to her lower jaw: her chin all of it, her upper lip and her cheeks nothing. Her lips meet right under the nose and run down
// round the two pads beside it.
export const ease = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const HINGE = [394, 351, 0];
function chin(x, y, z) { if (x < 388 || y > 357 || y < 318) return 0; const a = Math.abs(z), lip = 354.6 - 6.5 * ease(a, 2, 13) - 0.2 * Math.max(0, 424 - x); return (1 - ease(y, lip - 1.9, lip + 0.3)) * (1 - ease(a, 3, 15.5)) ** 0.8 * ease(x, 390, 406) * ease(y, 319, 328); }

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

// Which way a skin faces at each of its corners (out), from the triangles that meet there.
function outwards(ids, { at, out }) {
  out.fill(0); for (let t = 0; t < ids.length; t += 3) { const [a, b, c] = [ids[t] * 3, ids[t + 1] * 3, ids[t + 2] * 3], ux = at[b] - at[a], uy = at[b + 1] - at[a + 1], uz = at[b + 2] - at[a + 2], vx = at[c] - at[a], vy = at[c + 1] - at[a + 1], vz = at[c + 2] - at[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { out[q] += x; out[q + 1] += y; out[q + 2] += z; } }
  for (let i = 0; i < at.length; i += 3) { const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1; out[i] /= l; out[i + 1] /= l; out[i + 2] /= l; }
}

// All of it as plain lists of numbers. What each means to the picture is said where coat.js hands them over. share: how many of her hairs to grow, up to 1 for all of them; they are thinned out evenly. breathe: called between small pieces of the work,
// to let the page move; a thread of its own does not need that. kin: makes another cat out of her before her hairs are spread: moves her skin in every pose and says how her joints are then (bones), where a place on her head has got to (moved), and what colour a hair has (paint). play/kin.js.
export async function growCoat(table, buffer, share = 1, breathe = turn, kin = null) {
  const f = unpackCat(buffer, table), bones = new Skeleton(table), n = table.corners, m = table.triangles; const v3 = () => new THREE.Vector3(); await breathe();
  // ---- the skin in each pose, with the way it faces
  const skins = []; for (const [p, name] of POSES.entries()) { await breathe(); const { low, span } = bones.poses[name], at = new Float32Array(n * 3), out = new Float32Array(n * 3); for (let i = 0; i < n; i += 1) { at[i * 3] = f.places[p][0][i] / 65535 * span + low.x; at[i * 3 + 1] = f.places[p][1][i] / 65535 * span + low.y; at[i * 3 + 2] = f.places[p][2][i] / 65535 * span + low.z; }
    outwards(f.ids, { at, out }); skins.push({ at, out }); }
  await breathe();
  // The plain standing cat, as she was before any pose: her markings and her nose are placed on it.
  const plain = new Float32Array(n * 3), undo = bones.poses.stand.undo, spot = v3(), sum = v3(); for (let i = 0; i < n; i += 1) { sum.set(0, 0, 0); for (let k = 0; k < 4; k += 1) { const s = f.shares[k][i] / 255; if (!s) continue; const b = f.bones[k][i]; spot.fromArray(skins[0].at, i * 3).applyMatrix4(undo[b]).add(bones.joints[b]); sum.addScaledVector(spot, s); } sum.toArray(plain, i * 3); }
  const faced = new Float32Array(n * 3); for (let i = 0; i < n * 3; i += 3) spot.fromArray(skins[0].out, i).transformDirection(undo[bones.at.head]).toArray(faced, i);          // which way the skin of her head faces there
  await breathe(); const faceOf = faceTeller(table, plain, faced); await breathe(); const own = kin?.(f, { table, bones, skins, plain }) ?? null, lies = own?.bones ?? bones, moved = own?.moved ?? ((from) => from), paint = own?.paint ?? null; if (own) { for (const skin of skins) outwards(f.ids, skin); await breathe(); } const four = (lists) => { const out = new Uint8Array(n * 4); lists.forEach((l, k) => { for (let i = 0; i < n; i += 1) out[i * 4 + k] = l[i]; }); return out; }, boneOf = four(f.bones), shareOf = four(f.shares);
  const fur = new Uint8Array(n * 4), kind = new Uint8Array(n * 4), skinFace = new Uint8Array(n * 4), skinLid = new Uint8Array(n * 4); for (let i = 0; i < n; i += 1) { if (!(i & 1023)) await breathe(); fur.set([f.dark[i], f.white[i], f.pink[i], 255 * chin(plain[i * 3], plain[i * 3 + 1], plain[i * 3 + 2])], i * 4); faceOf(plain[i * 3], plain[i * 3 + 1], plain[i * 3 + 2], skinFace, skinLid, i * 4); kind.set([f.bare[i], f.leather[i], f.thinness[i], 0], i * 4); }

  // ---- the hairs: spread over each triangle by the same sum that coloured them (coat.py)
  const front = (y, z) => { let x = 400, near = Infinity; for (let i = 0; i < n; i += 1) { if (plain[i * 3] < 418) continue; const d = (plain[i * 3 + 1] - y) ** 2 + (plain[i * 3 + 2] - z) ** 2; if (d < near) { near = d; x = plain[i * 3]; } } return x; }, extra = [...whiskers(front), ...lashes(table)], many = Math.min(table.hairs, Math.ceil(table.hairs * share)), total = many + extra.length, roots = POSES.map(() => new Uint16Array(total * 4)), ways = POSES.map(() => new Int8Array(total * 4)), hairBone = new Uint8Array(total * 4), hairShare = new Uint8Array(total * 4), look = new Uint8Array(total * 4), more = new Uint8Array(total * 4), faces = new Uint8Array(total * 4), lidded = new Uint8Array(total * 4);
  let stride = Math.floor(table.hairs * 0.6180339887) | 1; const common_ = (a, b) => (b ? common_(b, a % b) : a); while (common_(stride, table.hairs) !== 1) stride += 2;
  const signed = Int8Array.from(f.way[0]), signed1 = Int8Array.from(f.way[1]), signed2 = Int8Array.from(f.way[2]), clamp = (v) => Math.min(255, Math.max(0, v)); let hair = 0;
  for (let t = 0; t < m; t += 1) {
    if (!(t & 63)) await breathe(); const [A, B, C] = [f.ids[t * 3], f.ids[t * 3 + 1], f.ids[t * 3 + 2]], count = f.each[t]; if (!count) continue; const s = skins[0].at, e = [s[B * 3] - s[A * 3], s[B * 3 + 1] - s[A * 3 + 1], s[B * 3 + 2] - s[A * 3 + 2]], h = [s[C * 3] - s[A * 3], s[C * 3 + 1] - s[A * 3 + 1], s[C * 3 + 2] - s[A * 3 + 2]], ee = e[0] ** 2 + e[1] ** 2 + e[2] ** 2, hh = h[0] ** 2 + h[1] ** 2 + h[2] ** 2, eh = e[0] * h[0] + e[1] * h[1] + e[2] * h[2], det = ee * hh - eh * eh || 1e-12;
    for (let k = 0; k < count; k += 1, hair += 1) {
      // Neighbours on her body are far apart in the list, so its beginning is a thinner coat all over.
      const place = (hair * stride) % table.hairs; if (place >= many) continue;
      let a = fract(0.5 + (k + 1) * 0.7548776662466927 + t * 0.6180339887498949), c = fract(0.5 + (k + 1) * 0.5698402909980532 + t * 0.7548776662466927); if (a + c > 1) { a = 1 - a; c = 1 - c; } const o = 1 - a - c, j = extra.length + place, q = j * 4, near = o >= a && o >= c ? A : a >= c ? B : C, mixed = (l) => l[A] * o + l[B] * a + l[C] * c;
      const gx = mixed(signed), gy = mixed(signed1), gz = mixed(signed2), ge = gx * e[0] + gy * e[1] + gz * e[2], gh = gx * h[0] + gy * h[1] + gz * h[2], u = (ge * hh - gh * eh) / det, v = (gh * ee - ge * eh) / det;
      for (let p = 0; p < POSES.length; p += 1) {
        const { at, out } = skins[p], P = f.places[p], R = roots[p], W = ways[p]; R[q] = mixed(P[0]); R[q + 1] = mixed(P[1]); R[q + 2] = mixed(P[2]); R[q + 3] = mixed(f.shades[p]) * 257;
        fold(out[A * 3] * o + out[B * 3] * a + out[C * 3] * c, out[A * 3 + 1] * o + out[B * 3 + 1] * a + out[C * 3 + 1] * c, out[A * 3 + 2] * o + out[B * 3 + 2] * a + out[C * 3 + 2] * c, W, q); fold((at[B * 3] - at[A * 3]) * u + (at[C * 3] - at[A * 3]) * v, (at[B * 3 + 1] - at[A * 3 + 1]) * u + (at[C * 3 + 1] - at[A * 3 + 1]) * v, (at[B * 3 + 2] - at[A * 3 + 2]) * u + (at[C * 3 + 2] - at[A * 3 + 2]) * v, W, q + 2);
      }
      for (let i = 0; i < 4; i += 1) { hairBone[q + i] = boneOf[near * 4 + i]; hairShare[q + i] = shareOf[near * 4 + i]; }
      const x = plain[A * 3] * o + plain[B * 3] * a + plain[C * 3] * c, y = plain[A * 3 + 1] * o + plain[B * 3 + 1] * a + plain[C * 3 + 1] * c, z = plain[A * 3 + 2] * o + plain[B * 3 + 2] * a + plain[C * 3 + 2] * c, lean = noise(x * 0.055, y * 0.055, z * 0.055) * 0.55 + noise(x * 0.15, y * 0.15, z * 0.15) * 0.45, rise = noise(x * 0.11 + 40, y * 0.11, z * 0.11), colour = f.colours[hair];
      look[q] = (colour >> 2) * 4.0476; look[q + 1] = (colour & 3) * 85; if (paint) { const [dark, white] = paint(x, y, z, look[q] / 255, look[q + 1] / 255); look[q] = clamp(255 * dark); look[q + 1] = clamp(255 * white); } look[q + 2] = y < 12 && x < 320 && sole(x, z) < 1 ? 0 : clamp(mixed(f.long) * (1 + 0.22 * noise(x * 0.08, y * 0.08 + 9, z * 0.08))); look[q + 3] = mixed(f.lift); more[q] = 127.5 + 127 * lean; more[q + 1] = 127.5 + 127 * rise; more[q + 2] = mixed(f.thinness) * 0.45; faceOf(x, y, z, faces, lidded, q); more[q + 3] = mixed(f.pink) * (1 - mixed(f.bare) / 255);
    }
  }
  await breathe(); const head = bones.at.head, turned = v3(), normal = v3(); for (const [j, w] of extra.entries()) { if (!(j & 7)) await breathe();
    let best = 0, near = Infinity; for (let i = 0; i < n; i += 1) { const d = (plain[i * 3] - w.from[0]) ** 2 + (plain[i * 3 + 1] - w.from[1]) ** 2 + (plain[i * 3 + 2] - w.from[2]) ** 2; if (d < near) { near = d; best = i; } } const q = j * 4;
    for (let p = 0; p < POSES.length; p += 1) { const R = roots[p]; if (w.exact) { const { low, span, world } = lies.poses[POSES[p]]; turned.set(...moved(w.from)).sub(bones.joints[head]).applyMatrix4(world[head]).sub(low).multiplyScalar(65535 / span).toArray(R, q); } else for (let i = 0; i < 3; i += 1) R[q + i] = f.places[p][i][best]; R[q + 3] = 65535; turned.set(...w.way).normalize().transformDirection(lies.poses[POSES[p]].world[head]); fold(turned.x, turned.y, turned.z, ways[p], q); normal.fromArray(skins[p].out, best * 3); fold(normal.x, normal.y, normal.z, ways[p], q + 2); }
    hairBone[q] = head; hairShare[q] = 255; if (w.lid) { faceOf(...w.from, faces, lidded, q, 0.055); faces.set([0, 255, 158, w.lid === 2 ? 245 : 117], q); } look.set([w.mouth || w.lid ? 255 : 0, 255, clamp(w.long / LONGEST * 255), 255 * (w.thin ?? 0.55 + 0.45 * (w.mouthEnd ?? 0))], q); more.set([128, 128, 255, 0], q);
  }
  return { ids: f.ids, shades: f.shades, skins, plain, boneOf, shareOf, fur, kind, skinFace, skinLid, roots, ways, hairBone, hairShare, look, more, faces, lidded, extras: extra.length, many };
}
