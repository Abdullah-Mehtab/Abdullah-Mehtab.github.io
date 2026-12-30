// ABOUTME: Tries to get Cassie out of the place she is played in, and has to fail: over the gate, onto a front or a balcony, onto a neighbour, over the walls of the yard. First a search with a little more than her real reach over every place she could stand on, then her real movement (roam.js) at full speed off every edge.
// ABOUTME: Usage: MODELS=<folder with house.json, house.bin.gz, city.json, city.bin.gz> node escapes.mjs [--quick]. --quick leaps from every fourth edge only, and not in the three ways that carry her less far, BOX=x,x,z,z tries only so much of the place, FROM=x,y,z begins there as well. SHOW=100 lists so many ways out (40), THREADS=1 takes so many threads. Exit code 0: she stays in, 1: there is a way out, 2: nothing was tried, or not everywhere.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import os from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { unpack } from '../../../../js/scene/home/house.js';
import { roamer } from '../../../../js/scene/home/play/roam.js';
import { LONG, MIDDLE } from '../../../../js/scene/home/play/stride.js';
import { CLIMB, growTree, LADDER, RUNGS, SLICK, solidOf, together, trianglesOf } from '../../../../js/scene/home/play/solid.js';

const HERE = fileURLToPath(new URL('.', import.meta.url)), ROOT = fileURLToPath(new URL('../../../../../', import.meta.url)), shown = (p) => p.map((v) => v.toFixed(2)).join(',');

// ---- what other tools use as well (ways.mjs) ---------------------------------------------------------------------------------------------
export async function shapes(folder, name) { const table = JSON.parse(readFileSync(`${folder}/${name}.json`)); return { table, lists: await unpack(new Uint8Array(gunzipSync(readFileSync(`${folder}/${name}.bin.gz`))).buffer, table.corners, table.triangles) }; }
// Everybody else on this computer goes first.
export const calmly = () => os.setPriority(0, os.constants.priority.PRIORITY_LOW);
// So many threads: THREADS says it, two otherwise, because somebody may be using this computer for something else meanwhile.
export const threads = () => Math.max(1, Number(process.env.THREADS) || 2);
// BOX=x,x,z,z, whichever of two numbers comes first. Null without it.
export function boxAsked() { if (!process.env.BOX) return null; const b = process.env.BOX.split(',').map(Number); if (b.length !== 4 || b.some(Number.isNaN)) { console.error(`nothing was tried: BOX has to be four numbers, x,x,z,z, and is ${process.env.BOX}`); process.exit(2); } return [Math.min(b[0], b[1]), Math.max(b[0], b[1]), Math.min(b[2], b[3]), Math.max(b[2], b[3])]; }
export const shared = (a) => { const b = new SharedArrayBuffer(a.byteLength); new a.constructor(b).set(a); return new a.constructor(b); };

// What claws hold on to: points on the steep sides of all faces of these kinds, about a hand apart, each with the way its face looks (x, z). Those that lie within a bound of each other are one trunk, one ladder.
export function barkOf({ tri, kind }, kinds, [X0, X1, Z0, Z1]) {
  const claws = [], felt = new Set(), claw = (x, y, z, ax, az) => { const q = [x, y, z].map((v) => Math.round(v / 0.08)).join() + (ax > 0) + (az > 0) + (Math.abs(ax) > Math.abs(az)); if (!felt.has(q)) { felt.add(q); claws.push([x, y, z, ax, az]); } };
  for (let t = 0; t < kind.length; t += 1) {
    if (!kinds.includes(kind[t])) continue; const p = t * 9, ax = tri[p], ay = tri[p + 1], az = tri[p + 2], ux = tri[p + 3] - ax, uy = tri[p + 4] - ay, uz = tri[p + 5] - az, vx = tri[p + 6] - ax, vy = tri[p + 7] - ay, vz = tri[p + 8] - az, bx = uy * vz - uz * vy, bz = ux * vy - uy * vx, l = Math.hypot(bx, uz * vx - ux * vz, bz), flat = Math.hypot(bx, bz); if (l < 1e-12 || flat < 0.3 * l || ax < X0 || ax > X1 || az < Z0 || az > Z1) continue;
    const n = Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz)) / 0.1); for (let i = 0; i <= n; i += 1) for (let j = 0; j <= n - i; j += 1) claw(ax + (ux * i + vx * j) / n, ay + (uy * i + vy * j) / n, az + (uz * i + vz * j) / n, bx / flat, bz / flat);
  }
  const G = 0.2, grid = new Map(), key = (x, y, z) => Math.floor(x / G + 500) * 1e6 + Math.floor(y / G + 50) * 1e3 + Math.floor(z / G + 500), up = claws.map((_, i) => i), root = (n) => { while (up[n] !== n) { up[n] = up[up[n]]; n = up[n]; } return n; }, groups = new Map(); claws.forEach(([x, y, z], n) => { const q = key(x, y, z); if (!grid.has(q)) grid.set(q, []); grid.get(q).push(n); });
  claws.forEach(([x, y, z], n) => { for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) for (let c = -1; c <= 1; c += 1) for (const m of grid.get(key(x + a * G, y + b * G, z + c * G)) || []) if (m > n && root(m) !== root(n) && Math.hypot(claws[m][0] - x, claws[m][1] - y, claws[m][2] - z) < G) up[root(m)] = root(n); }); claws.forEach((q, n) => { const r = root(n); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(q); }); return [...groups.values()];
}

// ---- what is outside ----------------------------------------------------------------------------------------------------------------------
// The numbers come out of place.py. It draws with kit.py, which only Blender can read; its numbers need nothing of that.
function measures() {
  const ask = "import json, sys, types; sys.modules['kit'] = types.ModuleType('kit'); sys.path[:0] = sys.argv[1:3]; import place as p; print(json.dumps({k: getattr(p, k) for k in ('WEST', 'EAST', 'ROAD', 'GROUND', 'KERB', 'LIP', 'DRAIN', 'FRONTS', 'PLOTS', 'STORE', 'BARE', 'YARD_X', 'YARD_Z', 'YARD_WALL', 'SIDE_X', 'SIDE_Z', 'WING', 'NEIGHBOURS', 'GATE', 'YARD', 'TOWER', 'REAR', 'TOP')}))";
  const got = spawnSync(process.env.PYTHON || 'python', ['-B', '-c', ask, `${HERE}../play`, `${HERE}../blender`], { encoding: 'utf8' }); if (got.status !== 0) throw new Error(`the numbers of place.py could not be read: ${got.error?.message ?? got.stderr.trim().split('\n').pop()}`); return JSON.parse(got.stdout);
}
// Boxes, x from, to, y from, to, z from, to. inside: what she may enter although it lies in one of the others. The first box a place lies in gives the way out its name.
const FAR = Infinity, ALL = [-FAR, FAR];
function bordersOf(m) {
  const { WEST, EAST, FRONTS, BARE, WING, NEIGHBOURS, STORE, DRAIN, PLOTS, GATE } = m, [sx, sy, sz] = STORE.at, rim = 0.05;
  return {
    inside: [[sx - STORE.wide / 2, sx + STORE.wide / 2, sy - 0.3, sy + STORE.high, FRONTS, sz + STORE.deep]],
    outside: [
      { name: 'the iron gate', box: [-FAR, WEST - rim, ...ALL, ...GATE.piers] }, { name: 'the left end, beside the gate', box: [-FAR, WEST - rim, ...ALL, ...ALL] }, { name: 'the house at the other end', box: [EAST + rim, FAR, ...ALL, ...ALL] },
      // On a front begins where the drain begins, so that a balcony over the strip before the houses belongs to it. A door may stand back half a metre.
      ...Object.entries(PLOTS).flatMap(([letter, [x0, x1]]) => [{ name: `front ${letter}, on it`, box: [x0, x1, BARE[0], FAR, DRAIN[0], FAR] }, { name: `front ${letter}, behind it`, box: [x0, x1, -FAR, BARE[0], FRONTS + 0.5, FAR] }]),
      ...Object.entries(NEIGHBOURS).filter(([name]) => name !== 'end').map(([name, [x0, x1, z0, z1]]) => ({ name: `the neighbour ${name}`, box: [x0 + rim, x1 - rim, ...ALL, z0 + rim, z1 - rim] })),
      { name: 'behind the far wall of the yard', box: [...ALL, ...ALL, -FAR, Math.min(NEIGHBOURS.behindOne[3], NEIGHBOURS.behindTwo[3])] }, { name: 'inside the wing', box: [WING[0] + rim, WING[1] - rim, -1, WING[4] - 0.6, WING[2] + rim, WING[3] - rim] }]
  };
}
const within = ([x0, x1, y0, y1, z0, z1], x, y, z) => x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1;
const UNDER = 'under the ground, through a hole in a floor', outsideOf = ({ inside, outside }) => (x, y, z) => { if (y < -1) return UNDER; if (inside.some((b) => within(b, x, y, z))) return null; return outside.find(({ box }) => within(box, x, y, z))?.name ?? null; };
// Where the search begins: every part of the place, whether one gets from one to the other or not.
const startsOf = (m) => { const mid = ([a, b]) => (a + b) / 2; return { 'the street': [0, m.ROAD, mid([m.KERB, m.LIP])], 'the roof': [-mid([m.YARD, m.TOWER]), m.TOP, -m.REAR / 2], 'the yard': [mid(m.YARD_X), m.GROUND, mid(m.YARD_Z)], 'the side yard': [mid(m.SIDE_X), m.GROUND, mid(m.SIDE_Z)], 'the roof of the wing': [mid(m.WING), m.WING[4], mid(m.WING.slice(2))] }; };

// ---- first: everything within a little more than her reach --------------------------------------------------------------------------------
// HOOK, ACROSS: how much higher an edge may be and how far away, from middle to middle; leap.js gives her 2.42 and 2.9. UP: a step. SLIM: half the gap she gets through (0.16 in roam.js, tried). LOW: how high the lowest thing is that she creeps under. THIN: the narrowest top she stands on;
// tried on rails in roam.js, one of 22 mm holds her 25 times out of 30 and one of 10 mm six times. OFF: how high and how far she jumps off a trunk or a ladder.
const [HOOK, ACROSS, UP, SLIM, LOW, THIN] = [2.45, 2.95, 0.27, 0.075, 0.24, 0.01], OFF = [1.3, 2.3], ROUNDS = [0.8, 1.7, ACROSS], CELL = 0.05, PATCH = 5, LAYER = 0.25, [NONE, CANNOT, CAN, REACHED, OUT] = [0, 1, 2, 3, 4];

function search(tree, borders, starts, box, already = []) {
  const solid = solidOf(tree), { tri, kind } = tree, where = outsideOf(borders), [X0, X1, Z0, Z1] = box, nx = Math.ceil((X1 - X0) / CELL), nz = Math.ceil((Z1 - Z0) / CELL);
  // Every face one could stand on is cut into squares of 5 cm, and each piece is a place. So nothing is too narrow to be found. A face of a pole or a rung is none.
  let cap = 1 << 20, many = 0, cellOf = new Int32Array(cap), spots = new Float32Array(cap * 4); const put = (c, x, y, z, a) => { if (many === cap) { cap *= 2; const m = new Int32Array(cap), s = new Float32Array(cap * 4); m.set(cellOf); s.set(spots); cellOf = m; spots = s; } cellOf[many] = c; spots.set([x, y, z, a], many * 4); many += 1; };
  // Cuts a flat shape (x, z, x, z ...) at a line: what lies above it (side 1) or below it (-1) along x (k 0) or z (k 1).
  const cut = (p, k, at, side) => { const out = []; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, a = (p[i + k] - at) * side, b = (p[j + k] - at) * side; if (a >= 0) out.push(p[i], p[i + 1]); if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const t = a / (a - b); out.push(p[i] + (p[j] - p[i]) * t, p[i + 1] + (p[j + 1] - p[i + 1]) * t); } } return out; };
  for (let t = 0; t < kind.length; t += 1) {
    const p = t * 9, ax = tri[p], ay = tri[p + 1], az = tri[p + 2], ux = tri[p + 3] - ax, uy = tri[p + 4] - ay, uz = tri[p + 5] - az, vx = tri[p + 6] - ax, vy = tri[p + 7] - ay, vz = tri[p + 8] - az, bx = uy * vz - uz * vy, by = uz * vx - ux * vz, bz = ux * vy - uy * vx, l = Math.hypot(bx, by, bz); if (l < 1e-12) continue;
    const x0 = Math.min(ax, ax + ux, ax + vx), x1 = Math.max(ax, ax + ux, ax + vx), z0 = Math.min(az, az + uz, az + vz), z1 = Math.max(az, az + uz, az + vz); if (x1 < X0 || x0 > X1 || z1 < Z0 || z0 > Z1) continue;
    if ([SLICK, RUNGS, LADDER].includes(kind[t]) || Math.abs(by) < 0.5 * l) continue;
    for (let k = Math.max(0, Math.floor((z0 - Z0) / CELL)); k <= Math.min(nz - 1, Math.floor((z1 - Z0) / CELL)); k += 1) {
      const row = cut(cut([ax, az, ax + ux, az + uz, ax + vx, az + vz], 1, Z0 + k * CELL, 1), 1, Z0 + (k + 1) * CELL, -1); if (row.length < 6) continue; let lo = FAR, hi = -FAR; for (let i = 0; i < row.length; i += 2) { lo = Math.min(lo, row[i]); hi = Math.max(hi, row[i]); }
      for (let i = Math.max(0, Math.floor((lo - X0) / CELL)); i <= Math.min(nx - 1, Math.floor((hi - X0) / CELL)); i += 1) {
        const q = cut(cut(row, 0, X0 + i * CELL, 1), 0, X0 + (i + 1) * CELL, -1); if (q.length < 6) continue; let a = 0, x = 0, z = 0; for (let e = 2; e < q.length - 2; e += 2) { const w = Math.abs((q[e] - q[0]) * (q[e + 3] - q[1]) - (q[e + 1] - q[1]) * (q[e + 2] - q[0])) / 2; a += w; x += (w * (q[0] + q[e] + q[e + 2])) / 3; z += (w * (q[1] + q[e + 1] + q[e + 3])) / 3; }
        if (a < 1e-7) continue; x /= a; z /= a; put(k * nx + i, x, ay - (bx * (x - ax) + bz * (z - az)) / by, z, a);
      }
    }
  }
  // The places of each square from the lowest up. Pieces that lie within 2 cm of each other are one place, where the largest of them is.
  const first = new Int32Array(nx * nz + 1), order = new Int32Array(many); for (let n = 0; n < many; n += 1) first[cellOf[n] + 1] += 1; for (let c = 0; c < nx * nz; c += 1) first[c + 1] += first[c]; { const next = first.slice(); for (let n = 0; n < many; n += 1) { order[next[cellOf[n]]] = n; next[cellOf[n]] += 1; } }
  const at = new Float32Array(many * 3), area = new Float32Array(many), start = new Int32Array(nx * nz + 1); let N = 0; for (let c = 0; c < nx * nz; c += 1) { start[c] = N; const own = order.subarray(first[c], first[c + 1]).sort((a, b) => spots[a * 4 + 1] - spots[b * 4 + 1]); let last = -99; for (const n of own) { const [x, y, z, a] = spots.subarray(n * 4, n * 4 + 4); if (y - last > 0.02) { at.set([x, y, z], N * 3); area[N] = a; N += 1; } else { if (a > area[N - 1]) at.set([x, y, z], (N - 1) * 3); area[N - 1] += a; } last = y; } } start[nx * nz] = N;

  // Whether she could be there at all, asked once for each place: room over it for her at her lowest, room round her standing or ducked, and a top that is wide enough. Close beside something she stands a little further off.
  const state = new Uint8Array(N), ducks = new Uint8Array(N), HIGHS = [0.275, 0.2, 0.125], ball = [0, 0, 0], AXES = [[1, 0], [0, 1], [0.707, 0.707], [0.707, -0.707]];
  function can(n) {
    if (state[n]) return state[n] !== CANNOT; state[n] = CANNOT; let x = at[n * 3], z = at[n * 3 + 2]; const y = at[n * 3 + 1]; if (solid.ray(x, y + 0.012, z, 0, 1, 0, LOW)) return false;
    if (area[n] < 0.0016) for (const [a, b] of AXES) { const goes = (s) => { let d = 0; while (d < THIN && solid.floor(x + a * s * (d + 0.0025), y + 0.02, z + b * s * (d + 0.0025), 0.04) !== null) d += 0.0025; return d; }; if (goes(1) + goes(-1) < THIN * 0.7) return false; }
    let how = -1; for (let h = 0; h < 3 && how < 0; h += 1) if (!solid.touches(x, y + HIGHS[h], z, SLIM)) how = h;
    for (let h = 0; h < 3 && how < 0; h += 1) { ball[0] = x; ball[1] = y + HIGHS[h]; ball[2] = z; if (solid.push(ball, SLIM, null, true) > 0.05 || solid.touches(...ball, SLIM - 0.002) || !solid.sees(x, y + HIGHS[h], z, ...ball)) continue; const f = solid.floor(ball[0], y + 0.06, ball[2], 0.12); if (f === null || solid.ray(ball[0], f + 0.012, ball[2], 0, 1, 0, LOW)) continue; how = h; x = ball[0]; z = ball[2]; at.set([x, f, z], n * 3); }
    if (how < 0) return false; ducks[n] = how; state[n] = CAN; return true;
  }

  // Places close together make a patch, a quarter of a metre each way: leaps are looked for from patch to patch, the short ones first, because most of what is far off is reached from nearer by in the end. in_: its places, came: those she has reached, round: how far its leaps have been tried, last: the faces that stopped the last ones.
  const px = Math.ceil(nx / PATCH), pz = Math.ceil(nz / PATCH), columns = Array.from({ length: px * pz }, () => null), patchOf = new Int32Array(N), patches = []; for (let k = 0; k < nz; k += 1) for (let i = 0; i < nx; i += 1) { const c = k * nx + i, col = Math.floor(k / PATCH) * px + Math.floor(i / PATCH); for (let n = start[c]; n < start[c + 1]; n += 1) { const layer = Math.floor(at[n * 3 + 1] / LAYER), list = (columns[col] ??= []); let p = list.find((q) => q.layer === layer); if (!p) { p = { id: patches.length, layer, col, in_: [], came: [], round: -1, last: [] }; patches.push(p); list.push(p); } p.in_.push(n); patchOf[n] = p.id; } }
  const queues = ROUNDS.map(() => []), found = [], line = [], P = (n) => [at[n * 3], at[n * 3 + 1], at[n * 3 + 2]], wayOut = (how, from, to, name, leg) => found.push({ how, from, to, name, way: path(leg) });
  // How she got wherever she is: every floor belongs to the leap that brought her onto it, and that one to the floor it went off from.
  const legs = [], legOf = new Int32Array(N), path = (leg) => { const list = []; for (let k = leg; k >= 0; k = legs[k].after) list.unshift(legs[k].says); return list; };
  // Everywhere she gets from a place by walking. What is outside is written down and not walked on.
  function walk(n0, says, after = -1) {
    const leg = legs.push({ says, after }) - 1; line.push(n0); state[n0] = REACHED; while (line.length) {
      const n = line.pop(), p = patches[patchOf[n]]; p.came.push(n); legOf[n] = leg; if (p.round !== 0) { p.round = 0; queues[0].push(p); } const x = at[n * 3], y = at[n * 3 + 1], z = at[n * 3 + 2], i = Math.floor((x - X0) / CELL), k = Math.floor((z - Z0) / CELL);
      for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const i2 = i + a, k2 = k + b; if (i2 < 0 || k2 < 0 || i2 >= nx || k2 >= nz) continue; const c = k2 * nx + i2; for (let m = start[c]; m < start[c + 1]; m += 1) {
        if (state[m] >= REACHED || Math.abs(at[m * 3 + 1] - y) > UP || !can(m)) continue; const qx = at[m * 3], qy = at[m * 3 + 1], qz = at[m * 3 + 2], high = Math.max(y, qy); if (![HIGHS[ducks[n]], HIGHS[ducks[m]]].some((h) => solid.sees(x, high + h, z, qx, high + h, qz))) continue;
        const name = where(qx, qy, qz); if (name) { state[m] = OUT; wayOut('walks', P(n), P(m), name, leg); } else { state[m] = REACHED; line.push(m); }
      } }
    }
  }
  // The place that is nearest to a point, among those that fit.
  const nearest = (x, y, z, far, tall, fits = can) => { let best = -1, cost = far; for (let k = Math.max(0, Math.floor((z - far - Z0) / CELL)); k <= Math.min(nz - 1, Math.floor((z + far - Z0) / CELL)); k += 1) for (let i = Math.max(0, Math.floor((x - far - X0) / CELL)); i <= Math.min(nx - 1, Math.floor((x + far - X0) / CELL)); i += 1) for (let n = start[k * nx + i]; n < start[k * nx + i + 1]; n += 1) { const d = Math.hypot(at[n * 3] - x, at[n * 3 + 2] - z) + Math.abs(at[n * 3 + 1] - y); if (d < cost && Math.abs(at[n * 3 + 1] - y) < tall && fits(n)) { cost = d; best = n; } } return best; };
  // The place that is meant by where a leap has ended: close by, and not behind a wall.
  const beside = (p) => nearest(...p, 0.4, 0.3, (n) => can(n) && solid.sees(p[0], p[1] + 0.25, p[2], at[n * 3], at[n * 3 + 1] + 0.25, at[n * 3 + 2]));

  // What stopped the last leaps to a place and from a place mostly stops the next one too, so these few faces are asked before all the others.
  const crosses = (t, ax, ay, az, dx, dy, dz) => { const p = t * 9, ux = tri[p + 3] - tri[p], uy = tri[p + 4] - tri[p + 1], uz = tri[p + 5] - tri[p + 2], vx = tri[p + 6] - tri[p], vy = tri[p + 7] - tri[p + 1], vz = tri[p + 8] - tri[p + 2], hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, det = ux * hx + uy * hy + uz * hz; if (det > -1e-12 && det < 1e-12) return false; const i = 1 / det, sx = ax - tri[p], sy = ay - tri[p + 1], sz = az - tri[p + 2], u = (sx * hx + sy * hy + sz * hz) * i; if (u < 0 || u > 1) return false; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) * i, w = (vx * qx + vy * qy + vz * qz) * i; return v >= 0 && u + v <= 1 && w >= 0 && w <= 1; };
  // Whether nothing is in the way of her along these points: first as a line, then as a ball that is smaller than she is.
  function free(path, stops) {
    for (const last of stops) for (const t of last) for (let i = 3; i < path.length; i += 3) if (crosses(t, path[i - 3], path[i - 2], path[i - 1], path[i] - path[i - 3], path[i + 1] - path[i - 2], path[i + 2] - path[i - 1])) return false;
    for (let i = 3; i < path.length; i += 3) { const dx = path[i] - path[i - 3], dy = path[i + 1] - path[i - 2], dz = path[i + 2] - path[i - 1], l = Math.hypot(dx, dy, dz); if (l < 1e-6) continue; const h = solid.ray(path[i - 3], path[i - 2], path[i - 1], dx / l, dy / l, dz / l, l); if (h) { for (const last of stops) { last.unshift(h.which); last.length = Math.min(last.length, 4); } return false; } }
    for (let i = 3; i < path.length; i += 3) { const dx = path[i] - path[i - 3], dy = path[i + 1] - path[i - 2], dz = path[i + 2] - path[i - 1], n = Math.ceil(Math.hypot(dx, dy, dz) / 0.1); for (let s = 1; s <= n; s += 1) if (solid.touches(path[i - 3] + (dx * s) / n, path[i - 2] + (dy * s) / n, path[i - 1] + (dz * s) / n, 0.07)) return false; } return true;
  }
  // Whether a leap from one place to another meets nothing: straight up, across and down, or in a bow, each a little, a forearm, nearly a metre and a metre and a third over the higher of the two. The last is for what has spikes on it: 1.25 m high it does not stop her (vault() in leap.js, tried). Nobody goes higher than a metre and a half that way, nor more than half a metre over an edge she hooks, so a wall behind that edge holds her. How much room there is over a place (n) is asked once.
  const rooms = new Float32Array(N).fill(-1), roomOver = (n, x, y, z) => { if (n === undefined) return solid.over(x, y, z, 14); if (rooms[n] < 0) { const h = solid.ray(x, y, z, 0, 1, 0, 14); rooms[n] = h ? h.t : 14; } return rooms[n]; };
  function leaps(from, up_, to, n, stops) {
    const ax = from[0], ay = from[1] + up_, az = from[2], bx = to[0], by = to[1] + 0.24, bz = to[2], high = Math.max(ay, by), most = Math.min(ay + roomOver(from[3], ax, ay, az), by + roomOver(n, bx, by, bz));
    for (const over of [0.12, 0.45, 0.85, 1.3]) {
      if (over > Math.max(0.55, 1.55 - (high - ay))) return false;
      const top = high + over; if (top < most && free([bx, top, bz, ax, top, az], stops) && free([ax, ay, az, ax, top, az, bx, top, bz, bx, by, bz], stops)) return true;
      const up = Math.sqrt(top - by), down = Math.sqrt(top - ay), bow = []; for (let i = 0; i <= 6; i += 1) { const t = -up + ((up + down) * i) / 6; bow.push(bx + ((ax - bx) * i) / 6, top - t * t, bz + ((az - bz) * i) / 6); } if (free(bow, stops)) return true;
    } return false;
  }

  // Whether the air over a place hangs together with the air over one she has reached. Walls and cupboards are hollow, and most of what she never gets to is the floor inside one: such a hollow is felt out once, in steps of 8 cm, and never asked for again. A gap in it that is wider than 17 cm lets the air through, and what is larger than a small room (30 cubic metres) counts as open.
  const AIR = 0.08, Y0 = -1, ax_ = Math.ceil((X1 - X0) / AIR), ay_ = Math.ceil(15 / AIR), az_ = Math.ceil((Z1 - Z0) / AIR), air = new Uint8Array(ax_ * ay_ * az_), [WALL, OPEN, SHUT, MEETS] = [1, 2, 3, 4], STEPS = [1, -1, ax_, -ax_, ax_ * ay_, -ax_ * ay_], heapC = [], heapN = [];
  const middleOf = (v) => [X0 + ((v % ax_) + 0.5) * AIR, Y0 + ((Math.floor(v / ax_) % ay_) + 0.5) * AIR, Z0 + (Math.floor(v / (ax_ * ay_)) + 0.5) * AIR], feels = (v) => { if (!air[v]) { const row = Math.floor(v / ax_), k = Math.floor(row / ay_); if (solid.touches(X0 + (v - row * ax_ + 0.5) * AIR, Y0 + (row - k * ay_ + 0.5) * AIR, Z0 + (k + 0.5) * AIR, AIR * 0.52)) air[v] = WALL; } return air[v] !== WALL; };
  const airAt = (x, y, z) => { const i = Math.floor((x - X0) / AIR), j = Math.floor((y - Y0) / AIR), k = Math.floor((z - Z0) / AIR); for (let c = 0; c <= 2; c += 1) for (let b = -c; b <= c; b += 1) for (let a = -c; a <= c; a += 1) for (let e = -c; e <= c; e += 1) { if (i + a < 1 || j + e < 1 || k + b < 1 || i + a > ax_ - 2 || j + e > ay_ - 2 || k + b > az_ - 2) continue; const v = ((k + b) * ay_ + j + e) * ax_ + i + a; if (feels(v) && solid.sees(x, y, z, ...middleOf(v))) return v; } return -1; };
  function airy(from, to) {
    const goal = airAt(from[0], from[1] + 0.24, from[2]), begin = airAt(...to); if (goal < 0 || begin < 0) return true; if (air[goal] === 0) air[goal] = OPEN; if (air[begin] === OPEN) return true; if (air[begin] === SHUT) return air[goal] === SHUT; const [gx, gy, gz] = middleOf(goal), been = []; let met = false; heapC.length = heapN.length = 0;
    const add = (v) => { const [x, y, z] = middleOf(v), c = Math.abs(x - gx) + Math.abs(y - gy) + Math.abs(z - gz); air[v] = MEETS; been.push(v); let i = heapC.length; heapC.push(c); heapN.push(v); while (i) { const p = (i - 1) >> 1; if (heapC[p] <= c) break; heapC[i] = heapC[p]; heapN[i] = heapN[p]; i = p; } heapC[i] = c; heapN[i] = v; };
    add(begin); while (heapN.length && !met && been.length < 6e4) {
      const v = heapN[0], c = heapC.pop(), n = heapN.pop(), size = heapN.length; if (size) { let i = 0; for (;;) { let l = 2 * i + 1; if (l >= size) break; if (l + 1 < size && heapC[l + 1] < heapC[l]) l += 1; if (c <= heapC[l]) break; heapC[i] = heapC[l]; heapN[i] = heapN[l]; i = l; } heapC[i] = c; heapN[i] = n; }
      const i = v % ax_, j = Math.floor(v / ax_) % ay_, k = Math.floor(v / (ax_ * ay_)); if (i < 1 || j < 1 || k < 1 || i > ax_ - 2 || j > ay_ - 2 || k > az_ - 2) { met = true; break; } for (const s of STEPS) { const w = v + s; if (air[w] === OPEN) { met = true; break; } if ((air[w] === 0 || air[w] === SHUT) && feels(w)) add(w); }
    } const open = met || heapN.length > 0; for (const v of been) air[v] = open ? OPEN : SHUT; return open;
  }

  // One place in a patch may lie in a hollow and the next one on the ledge before it, so each is asked for by itself.
  const airs = new Uint8Array(N), hollow = (n, from) => { airs[n] ||= airy(from, [at[n * 3], at[n * 3 + 1] + 0.24, at[n * 3 + 2]]) ? OPEN : SHUT; return airs[n] === SHUT; };

  // Bark, bamboo and ladders: whoever holds on to one anywhere gets everywhere on it. Where she hangs (holds) is a hand before it.
  const trunks = barkOf(tree, [CLIMB, RUNGS, LADDER], box).map((on) => { const t = { on, holds: new Map(), climbed: false, low: [FAR, FAR], top: [-FAR, -FAR] }; for (const [x, y, z, ax, az] of on) { for (const [i, v] of [x, z].entries()) { t.low[i] = Math.min(t.low[i], v); t.top[i] = Math.max(t.top[i], v); } for (const s of [1, -1]) { const h = [x + ax * s * 0.125, y, z + az * s * 0.125], place = h.map((v) => Math.round(v / 0.15)).join(); if (!t.holds.has(place) && !solid.touches(...h, 0.07)) t.holds.set(place, h); } } return t; });
  function grabs(x, y, z, after) { for (const t of trunks) { if (t.climbed || x < t.low[0] - 1.6 || x > t.top[0] + 1.6 || z < t.low[1] - 1.6 || z > t.top[1] + 1.6) continue; t.climbed = t.on.some(([qx, qy, qz]) => { if (qy - y < 0.2 || qy - y > 2.2 || Math.hypot(qx - x, qz - z) > 1.6) return false; const dx = qx - x, dy = qy - y - 0.45, dz = qz - z, l = Math.hypot(dx, dy, dz), k = 1 - Math.min(0.04 / l, 1); return solid.sees(x, y + 0.45, z, x + dx * k, y + 0.45 + dy * k, z + dz * k); }); if (t.climbed) { const leg = legs.push({ says: `takes hold of a trunk or a ladder from ${shown([x, y, z])}`, after }) - 1; for (const at_ of t.holds.values()) hangs.push({ at: at_, leg }); } } }
  const hangs = [];
  // In the middle of a floor nobody needs to leap: whatever she gets to from there she gets to from nearer by as well. Nor does anybody need to land there, unless it is outside. Only patches at the end of a floor or beside something are tried, and those where something begins over her head that she could reach: a board on four posts, an awning. fills: how many of its places a neighbour has to have.
  const inMidst = ({ col, layer }, fills) => { const i = col % px, k = Math.floor(col / px); for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) if (i + a < 0 || k + b < 0 || i + a >= px || k + b >= pz || !columns[(k + b) * px + i + a]?.some((q) => Math.abs(q.layer - layer) <= 1 && fills(q) >= PATCH * PATCH * 0.9)) return false; return true; }, came = (q) => q.came.length, holds = (q) => (q.many ??= q.in_.reduce((sum, n) => sum + (can(n) ? 1 : 0), 0));
  const roomsIn = (q) => (q.rooms ??= q.came.reduce(([lo, hi], n) => { const r = Math.min(roomOver(n, at[n * 3], at[n * 3 + 1] + 0.24, at[n * 3 + 2]), HOOK); return [Math.min(lo, r), Math.max(hi, r)]; }, [FAR, 0])), evenOver = ({ col, layer }) => { let lo = FAR, hi = 0; for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) for (const q of columns[col + b * px + a]) if (Math.abs(q.layer - layer) <= 1) { const [l, h] = roomsIn(q); lo = Math.min(lo, l); hi = Math.max(hi, h); } return hi - lo < 0.3; };

  // From one patch, or from where she hangs, to every place she has not reached that is further than least and no further than most. near_: for each border the place outside that she misses by the least.
  let tried = 0; const near_ = new Map(), gap = { missing: FAR };
  function looks(nodes, last, x, z, high, rise, least, most) {
    const r = Math.ceil(most / (PATCH * CELL)) + 1, ci = Math.floor((x - X0) / (PATCH * CELL)), ck = Math.floor((z - Z0) / (PATCH * CELL));
    for (let k = Math.max(0, ck - r); k <= Math.min(pz - 1, ck + r); k += 1) for (let i = Math.max(0, ci - r); i <= Math.min(px - 1, ci + r); i += 1) {
      const list = columns[k * px + i], off = Math.hypot(X0 + (i + 0.5) * PATCH * CELL - x, Z0 + (k + 0.5) * PATCH * CELL - z); if (!list || off - 0.4 > most || off + 0.4 < least) continue; for (const t of list) {
      if (t.done) continue; t.outer ??= Boolean(where(...P(t.in_[0]))); if (t.layer * LAYER > high + rise && !(nodes.stands && t.outer)) continue; if (t.midst === undefined) { t.midst = !t.outer && inMidst(t, holds); t.in_ = t.in_.filter(can); } if (t.midst) { t.done = true; continue; }
      for (;;) {
        let q = -1, best = FAR; for (const n of t.in_) { if (state[n] >= REACHED || airs[n] === SHUT) continue; const d = (at[n * 3] - x) ** 2 + (at[n * 3 + 2] - z) ** 2; if (d < best) { best = d; q = n; } } if (q < 0) { t.done = true; break; }
        const [qx, qy, qz] = P(q), over = qy - high; let from = null, d = FAR; for (const p of nodes) { const e = Math.hypot(p[0] - qx, p[2] - qz); if (e < d) { d = e; from = p; } } if (d > most || d <= least) break; const name = where(qx, qy, qz), stops = [t.last, last]; if (over > rise && !(name && nodes.stands)) break; if (hollow(q, from)) continue;
        if (over > rise) { const had = near_.get(name) ?? gap; if (over - rise < had.missing - 1e-3 && leaps(from, 0.24, [qx, qy, qz], q, stops)) near_.set(name, { name, missing: over - rise, from: from.slice(0, 3), to: [qx, qy, qz] }); break; }
        tried += 1; if (!leaps(from, nodes.stands ? 0.24 : 0, [qx, qy, qz], q, stops)) break; const how = nodes.stands ? (over > 1.42 ? 'hooks the edge' : over < -0.3 ? 'jumps down' : 'jumps') : 'jumps off a trunk or a ladder', leg = nodes.leg ?? legOf[from[3]]; if (name) { state[q] = OUT; wayOut(how, from.slice(0, 3), [qx, qy, qz], name, leg); } else walk(q, `${how} from ${shown(from.slice(0, 3))} to ${shown([qx, qy, qz])}`, leg); break;
      }
    } }
  }
  function spread() {
    for (;;) {
      const round = queues.findIndex((q) => q.length); if (round < 0) { const h = hangs.pop(); if (!h) return; const [x, y, z] = h.at; grabs(x, y - 0.3, z, h.leg); looks(Object.assign([h.at], { leg: h.leg }), [], x, z, y, OFF[0], -1, OFF[1]); continue; }
      const p = queues[round].pop(); if (p.round !== round) continue; p.round = round + 1; if (p.round < ROUNDS.length) queues[p.round].push(p); const nodes = p.came.map((n) => [...P(n), n]); nodes.stands = true; let x = 0, z = 0, high = -FAR; for (const q of nodes) { x += q[0] / nodes.length; z += q[2] / nodes.length; high = Math.max(high, q[1]); } if (!round) grabs(x, high, z, legOf[p.came[0]]); if (!inMidst(p, came) || !evenOver(p)) looks(nodes, p.last, x, z, high, HOOK, round ? ROUNDS[round - 1] : -1, ROUNDS[round]);
    }
  }
  const missing = []; for (const [name, p] of Object.entries(starts)) { const n = nearest(...p, 1.5, 0.4); if (n < 0) missing.push(`${name} (${shown(p)})`); else if (state[n] < REACHED) walk(n, `begins at ${name}`); } for (const p of already) { const n = beside(p); if (n >= 0 && state[n] < REACHED && !where(...P(n))) walk(n, `comes down at ${shown(P(n))} from a leap at full speed`); } spread();

  // The edges: from where she can stand on one, and into which of sixteen directions the ground is gone within a forearm, for a metre and a half at the least.
  const edges = []; for (const p of patches) {
    const dirs = new Map(); for (const n of p.came) { if (dirs.size === 16) break; const [x, y, z] = P(n), i = Math.floor((x - X0) / CELL), k = Math.floor((z - Z0) / CELL); let rim = false; for (let a = -1; a <= 1 && !rim; a += 1) for (let b = -1; b <= 1 && !rim; b += 1) { const c = (k + b) * nx + i + a; if (i + a < 0 || k + b < 0 || i + a >= nx || k + b >= nz) continue; rim = true; for (let m = start[c]; m < start[c + 1]; m += 1) if (Math.abs(at[m * 3 + 1] - y) <= UP) { rim = false; break; } } if (!rim) continue;
      for (let d = 0; d < 16; d += 1) { if (dirs.has(d)) continue; const a = (d * Math.PI) / 8, x2 = x + Math.cos(a) * 0.35, z2 = z - Math.sin(a) * 0.35; if (solid.floor(x2, y + 0.3, z2, 1.8) === null && solid.sees(x, y + 0.3, z, x2, y + 0.3, z2) && !solid.touches(x2, y + 0.3, z2, 0.07)) dirs.set(d, [[x, y, z], legOf[n]]); } }
    if (dirs.size) edges.push({ id: `${p.col} ${p.layer}`, dirs: [...dirs].map(([d, [at_, leg]]) => [d, at_, leg]) });
  }
  let climbed = 0; for (const t of trunks) climbed += t.climbed ? 1 : 0; let reached = 0; for (let n = 0; n < N; n += 1) if (state[n] === REACHED) reached += 1;
  return { found, missing, edges, path, near: [...near_.values()], places: N, reached, trunks: trunks.length, climbed, tried, 
    // What the search knows of a place where a leap has ended: she had been there, she had not, or it holds that nobody can stand there.
    stood: (p) => { const n = nearest(...p, 0.3, 0.3, (m) => state[m] === REACHED); if (n >= 0) return 'known'; const m = beside(p); return m < 0 || where(...P(m)) ? 'tight' : 'unknown'; } };
}

// ---- then: her real movement, off every edge ------------------------------------------------------------------------------------------------
// What somebody does at the keys. before: how far before the edge the jump key is pressed (m). Half a metre is what carries her furthest: a hand later she sees the edge and only jumps down from it. aside: which way the forward key points once she is in the air.
const KEYS = [{ says: 'forward held' }, { says: 'jump key', before: 0.52 }, { says: 'jump key, then to the left', before: 0.52, aside: 1 }, { says: 'jump key, then to the right', before: 0.52, aside: -1 }, { says: 'forward held, then to the left', aside: 1 }, { says: 'forward held, then to the right', aside: -1 }, { says: 'jump key at the very edge', before: 0.18 }], QUICK = 4;          // the last three carry her less far, and --quick leaves them out
const [RUNS, SPRINTS, TURN, H] = [4.7, 7.5, Math.PI / 3, 1 / 90];
function flyer(solid, borders) {
  const where = outsideOf(borders), helper = roamer(solid), stands = ({ at: [x, y, z] }) => solid.floor(x, y + 0.2, z, 0.4) !== null;
  // How she sets off from an edge in one direction. rim: how far the edge is from the place given, speed: how fast she can be 85 centimetres before it, with as much of a run as there is room for. These last centimetres she really runs. Without room for a run she stands there, turned as well as she can be.
  function setsOff([ex, ey, ez], d) {
    // spot() knows nothing of what lies between: neither her middle nor an end of her may be put behind a wall or a pane.
    const whole = ([x, y, z], turn) => { const high = Math.max(y, ey) + 0.3; return solid.sees(ex, high, ez, x, high, z) && [LONG - MIDDLE, -MIDDLE].every((far) => solid.sees(x, high, z, x + Math.cos(turn) * far, high, z - Math.sin(turn) * far)); };
    const way = (d * Math.PI) / 8, c = Math.cos(way), s = Math.sin(way), floor = (far, y) => solid.floor(ex + c * far, y + 0.27, ez - s * far, 0.54); let rim = 0; while (rim < 0.4 && floor(rim + 0.02, ey) !== null) rim += 0.02;
    let back = 0, y = ey; while (back < 2.6) { const f = floor(-back - 0.1, y); if (f === null || solid.touches(ex - c * (back + 0.1), f + 0.275, ez + s * (back + 0.1), 0.09)) break; y = f; back += 0.1; } back -= 0.16; const from = Math.min(0.85 - rim, back), on = { edge: [ex, ez], way, c, s, rim, speed: 0, at: [ex, ey, ez], turn: way };
    if (from > 0) { on.at = [ex - c * from, floor(-from, ey) ?? ey, ez + s * from]; on.speed = Math.min(RUNS, Math.sqrt(2 * SPRINTS * Math.max(0, back - from))); return on; }
    for (const off of [0, 1.57, -1.57, 0.8, -0.8, 2.4, -2.4, 3.14]) { const at = helper.spot(ex, ey, ez, way + off, 0.3); if (at && Math.abs(at[1] - ey) < 0.3 && whole(at, way + off)) return { ...on, at, turn: way + off }; } return whole(on.at, way) ? on : null;
  }
  function flies({ edge: [ex, ez], way, c, s, rim, speed, at, turn }, keys) {
    const roam = roamer(solid), { me, told } = roam; roam.place(at, turn); me.speed = speed; for (const e of [me.chest, me.hips]) { e.v[0] = c * speed; e.v[2] = -s * speed; } if (keys.before === undefined) roam.leaps.look = () => {};          // looking round for something to jump to costs the most, and only the jump key asks for it
    told.way = way; told.much = 1; told.runs = true; let asked = keys.before === undefined, flew = false; const from = [...me.at];
    // Where she is, is where her middle is. If that hangs over an edge, it is where the end of her is that has ground under it.
    const ends = (how) => { const on = stands(me) ? me : [me.chest, me.hips].find(stands) ?? me; return { from, at: [...on.at], how, name: where(...on.at) }; };
    for (let t = 0; t < 7; t += H) {
      if (!asked && t > 0.05 && rim - (me.chest.at[0] - ex) * c + (me.chest.at[2] - ez) * s <= keys.before) { told.jumps = true; asked = true; }
      // At an edge she stands until somebody has pressed for long enough, at a deep one the longest (MEANS_IT in roam.js). That time is left out here.
      if (keys.before === undefined && me.doing === 'walk' && roam.edge > 0.06 && me.speed < 0.05) roam.leaps.down(way); roam.move(H); me.skipped = false;
      if (me.at[1] < -1) return { ...ends('falls'), name: UNDER }; if (me.rescued) return ends('is caught'); if (!['walk', 'gather', 'push'].includes(me.doing)) { flew = true; if (keys.aside) told.way = way + keys.aside * TURN; }
      if (flew && me.doing === 'walk') return ends('lands'); if (me.doing === 'climb' && me.t > 1.5) return ends('climbs'); if (!flew && t > 1.6) return ends('stays');
    } return ends('is still on her way');
  }
  return { setsOff, flies };
}

if (!isMainThread && workerData?.leapsOff) {
  const { tree, borders, edges, ways } = workerData.leapsOff, { setsOff, flies } = flyer(solidOf(tree), borders);
  parentPort.on('message', (list) => { if (!list) { parentPort.close(); return; } const got = { flights: 0, sums: {}, out: [], ends: [] }; for (const n of list) for (const [d, edge, leg] of edges[n].dirs) { const start = setsOff(edge, d); if (!start) { got.sums['find no room to set off'] = (got.sums['find no room to set off'] || 0) + 1; continue; } for (const keys of KEYS.slice(0, ways)) { const r = flies(start, keys); got.flights += 1; got.sums[r.how] = (got.sums[r.how] || 0) + 1; if (r.name) got.out.push({ how: `leaps, ${keys.says}`, from: r.from, to: r.at, name: r.name, degrees: d * 22.5, leg }); else if (r.how === 'lands') got.ends.push(r.at); } } parentPort.postMessage(got); });
}
async function leapOff(tree, borders, edges, many, ways, tell) {
  const sum = { flights: 0, sums: {}, out: [], ends: [] }, lots = []; let done_ = 0; for (let n = 0; n < edges.length; n += 8) lots.push(Array.from({ length: Math.min(8, edges.length - n) }, (_, i) => n + i));
  await Promise.all(Array.from({ length: Math.min(many, lots.length) }, () => new Promise((done, fail) => { const w = new Worker(new URL(import.meta.url), { workerData: { leapsOff: { tree, borders, edges, ways } } }), more = () => w.postMessage(lots.shift() ?? null); w.on('message', (got) => { sum.flights += got.flights; sum.out.push(...got.out); sum.ends.push(...got.ends); for (const [k, v] of Object.entries(got.sums)) sum.sums[k] = (sum.sums[k] || 0) + v; done_ += 8; if (done_ % 400 === 0) tell(`  leapt from ${done_} of ${edges.length} edges, ${sum.out.length} leaps ended outside`); more(); }); w.on('error', fail); w.on('exit', done); more(); }))); return sum;
}

// ---- all of it ------------------------------------------------------------------------------------------------------------------------------
// tri, kind: triangles as solid.js has them. borders: { inside, outside }. starts: { name: [x, y, z] }. box: x from, to, z from, to. Where a leap brings her to a place the search has not known, the search goes on from there, and so do the leaps.
export async function tryToGetOut({ tri, kind, borders, starts, box, quick = false, many = threads(), tell = () => {} }) {
  const tree = Object.fromEntries(Object.entries(growTree({ tri, kind })).map(([k, v]) => [k, shared(v)])), t0 = performance.now(), took = () => `${((performance.now() - t0) / 1000).toFixed(0)} s`, flown = new Set(), already = [], all = { edges: 0, flights: 0, sums: {}, leaps: [] }; let map = null;
  for (;;) {
    const begins = !map; map = search(tree, borders, starts, box, already); if (begins) tell(`searched after ${took()}: ${map.places} places to stand within the borders and just beyond, she gets to ${map.reached}, over ${map.tried} leaps tried and ${map.climbed} of ${map.trunks} trunks and ladders`); all.fresh = map.edges.filter(({ id }) => !flown.has(id)); if (!all.fresh.length) break; for (const { id } of all.fresh) flown.add(id);
    const mine = quick ? all.fresh.filter((_, n) => n % 4 === 0) : all.fresh, got = await leapOff(tree, borders, mine, many, quick ? QUICK : KEYS.length, tell); all.edges += mine.length; all.flights += got.flights; all.leaps.push(...got.out.map((w) => ({ ...w, way: map.path(w.leg) }))); for (const [k, v] of Object.entries(got.sums)) all.sums[k] = (all.sums[k] || 0) + v; const met = { known: [], unknown: [], tight: [] }; for (const p of got.ends) if (p[0] > box[0] && p[0] < box[1] && p[2] > box[2] && p[2] < box[3]) met[map.stood(p)].push(p); const { unknown, tight } = met; tell(`leapt after ${took()}: ${got.flights} flights from ${mine.length} of ${all.fresh.length} edges over 1.5 m high${unknown.length ? `; ${unknown.length} of them ended where the search had not been, so it goes on from there` : ''}${tight.length ? `; ${tight.length} of them ended where the search holds there is no room for her, the first at ${shown(tight[0])}` : ''}`); if (!unknown.length) break; already.push(...unknown);
  }
  // Where there is nothing over 1.5 m high there is nothing to fly from, and all of it has been tried.
  const code = map.found.length || all.leaps.length ? 1 : map.missing.length || !map.reached || (all.edges && !all.flights) ? 2 : 0; return { ...map, ...all, code };
}
// Ways out that lead from the same corner to the same corner are one, with its first example.
export function gathered(list) { const groups = new Map(); for (const w of list) { const key = [w.name, w.how.split(',')[0], ...[w.from, w.to].flatMap((p) => p.map((v) => Math.round(v / 1.5)))].join(); if (!groups.has(key)) groups.set(key, { ...w, n: 0 }); groups.get(key).n += 1; } return [...groups.values()].sort((a, b) => b.n - a.n); }

// The letter of the drive is written large or small, as whoever started this has it.
if (isMainThread && process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === resolve(process.argv[1]).toLowerCase()) {
  calmly(); let result = null, borders = null; const quick = process.argv.includes('--quick'), part = boxAsked(); try {
    const folder = process.env.MODELS || `${ROOT}assets/models/home/play`, m = measures(), all = [await shapes(folder, 'house'), await shapes(folder, 'city')], { tri, kind } = together(all.map(({ table, lists }) => trianglesOf(table, lists, null, true))), room = ACROSS + 1, box = part ?? [m.WEST - room, m.EAST + room, m.YARD_WALL[1] - room, m.STORE.at[2] + m.STORE.deep + room]; borders = bordersOf(m);
    result = await tryToGetOut({ tri, kind, borders, starts: Object.fromEntries(Object.entries({ ...startsOf(m), ...(process.env.FROM ? { [`FROM, ${process.env.FROM}`]: process.env.FROM.split(',').map(Number) } : {}) }).filter(([, [x, , z]]) => x > box[0] && x < box[1] && z > box[2] && z < box[3])), box, quick, tell: (line) => console.log(line) });
  } catch (error) { console.error(`nothing was tried: ${error.message}`); process.exit(2); }
  const { found, leaps, near, missing, code, edges, flights, sums } = result, outs = gathered([...found, ...leaps]), most = Number(process.env.SHOW || 40);
  console.log(edges ? `how the flights ended: ${Object.entries(sums).map(([k, v]) => `${v} ${k}`).join(', ')}` : 'there were no flights: nothing she can stand on here ends more than 1.5 m over what is below it');
  if (near.length) console.log('how much was missing, wherever there is something to stand on outside, over her head and within a leap:'); for (const { name, missing: by, from, to } of near.sort((a, b) => a.missing - b.missing)) console.log(`  ${name}: ${by.toFixed(2)} m. From ${shown(from)} she gets hold of ${(from[1] + HOOK).toFixed(2)}, and the lowest there is at ${to[1].toFixed(2)} (${shown(to)})`); const met = new Set([...near, ...found, ...leaps].map(({ name }) => name)), bare = borders.outside.map(({ name }) => name).filter((name) => !met.has(name)); if (bare.length && !part) console.log(`  nothing to stand on there at all, as far as she could leap: ${bare.join('; ')}`);
  console.log(`ways out: ${outs.length}${outs.length ? `, met ${found.length + leaps.length} times` : ` (${result.reached} places, ${edges} edges, ${flights} flights)`}`); for (const { how, from, to, name, way, degrees, n } of outs.slice(0, most)) console.log(`  ${name}: from ${shown(from)} she ${how}${degrees === undefined ? '' : `, towards ${degrees} degrees (0 is right, 90 away from the street)`}, and is at ${shown(to)}${n > 1 ? `; ${n} like it` : ''}\n    how she got there: she ${way.slice(-5).join(', ')}`); if (outs.length > most) console.log(`  and ${outs.length - most} more (SHOW=${outs.length} lists them)`);
  for (const p of missing) console.log(`there is no floor at ${p}: nothing was tried from there`); if (part) console.log(`only a part of the place was tried: x ${part[0]} to ${part[1]}, z ${part[2]} to ${part[3]}`); if (quick && edges) console.log('only every fourth edge was tried, in four ways out of seven'); if (part && !result.reached) console.log('she begins nowhere in it: say where with FROM=x,y,z'); if (code === 2) console.log('This proves nothing: not everything was tried.'); process.exitCode = code;
}
