// ABOUTME: The trails of the mouse: holes at the foot of the walls, and the net of ways between them that keeps close to walls, worked out from the shapes themselves, so that it never runs through anything (assets/models/home/play/trails.json).
// ABOUTME: Usage, from the repository's root: node assets/models/_source/home/tools/trails.mjs writes the file. Whether it still fits the shapes asks checkCassieHunts in tools/check-site.mjs. MODELS: another folder of shapes. MAP=out.png needs sharp and draws them.
import { writeFileSync } from 'node:fs';
import { PATTERNS, ROWS, patternRows } from '../../../../js/scene/home/shading.js';
import { solidOf, treesOf } from '../../../../js/scene/home/play/solid.js';
import { shapes } from './escapes.mjs';

const MODELS = process.env.MODELS || 'assets/models/home/play', FILE = `${MODELS}/trails.json`;
// The holes: x and z on the face of the wall, and which way that looks (degrees: 0 to +x, 90 to -z, 180 to -x, 270 to +z). In the kitchen it is the dark gap under the cupboards, everywhere else a brick that is missing.
const HOLES = [
  [-13.20, -1.20, 0], [-8.40, -1.30, 180],                                                   // garage
  [-7.35, -3.28, 270, "low"], [-5.35, -3.28, 270, "low"],                                    // kitchen: the board under the cupboards stands back, and only that is flat
  [-3.20, -5.05, 0], [3.20, -8.30, 180], [3.20, -1.00, 180],                                 // courtyard
  [3.40, -2.15, 0], [7.15, -3.80, 270], [8.20, -1.50, 180],                                  // workshop
  [10.40, -3.80, 270], [13.20, -2.30, 180], [8.40, -2.10, 0],                                // hall
  [4.95, -17.06, 270], [10.25, -17.06, 270], [13.30, -17.06, 270], [-1.55, -12.30, 0], [-1.55, -10.30, 0], [14.40, -15.90, 180], [14.40, -10.90, 180],          // yard
  [17.40, -8.98, 270], [13.40, -8.20, 0], [13.40, -2.40, 0],                                 // side yard
  [14.20, -0.28, 270], [20.40, -0.28, 270], [22.70, -0.28, 270],                             // before the house
  [-11.40, 12.28, 90], [-7.35, 12.28, 90], [3.00, 12.30, 90], [10.00, 12.30, 90], [15.00, 12.30, 90], [21.30, 12.30, 90], [-4.70, 13.90, 0], [0.10, 15.00, 180]           // across the road, and in the store
];
// The mouse in metres: half as wide as it is with its fur, as high as it carries its ears when it runs, how high a step it hops, how far before its hole it runs straight at it, and how much more room it leaves beside what can be knocked over: that never stands quite where it stood.
const [WIDE, HIGH, STEP, STRAIGHT, KEEPS] = [0.045, 0.10, 0.17, 0.22, 0.035], CELL = 0.05, [X0, X1, Z0, Z1] = [-13.7, 23.6, -17.4, 16.6], nx = Math.round((X1 - X0) / CELL), nz = Math.round((Z1 - Z0) / CELL);
const ROAD = (x, y, z) => y < -0.05 && z > 2.2 && z < 11.3;                       // it keeps off the road
const all = await Promise.all(['house', 'city'].map((name) => shapes(MODELS, name))).catch((error) => { console.error(`nothing was worked out: ${error.message}`); process.exit(2); }), solid = solidOf(treesOf(all));
const vector = (degrees) => [Math.round(Math.cos((degrees * Math.PI) / 180)), -Math.round(Math.sin((degrees * Math.PI) / 180))];

// The inside of a hollow step is no place: under a low ceiling there has to be a way out into the open, straight on to one of eight sides.
const shutIn = (x, f, z) => { if (solid.over(x, f + 0.02, z, 0.3) > 0.28) return false; for (let q = 0; q < 8; q += 1) { const c = Math.cos(q * 0.7854), n = Math.sin(q * 0.7854), far = solid.ray(x, f + 0.05, z, c, 0, n, 3.2)?.t ?? 3.2; for (let d = 0.12; d < far; d += 0.12) if (solid.over(x + c * d, f + 0.05, z + n * d, 0.3) > 0.28) return false; } return true; };
// Every floor at a place on which it fits, from y0 down: with room over it and nothing at its sides.
const floorsAt = (x, z, y0 = 0.36) => { let y = y0; const list = []; for (let n = 0; n < 6; n += 1) { const f = solid.floor(x, y, z, y + 0.24); if (f === null) break; if (solid.over(x, f + 0.02, z, 0.25) > HIGH - 0.02 && !solid.touches(x, f + 0.055, z, WIDE - 0.004) && !solid.movers.some((one) => one.touches(x, f + 0.055, z, WIDE + KEEPS)) && !ROAD(x, f, z) && !shutIn(x, f, z)) list.push(f); y = f - 0.015; } return list; };
const fits = (x, z, y0) => floorsAt(x, z, y0).at(-1) ?? null;          // the lowest: the ground under the car, not its own floor
// Whether a point of a trail is one: the floor is where the trail says it is, and it fits there.
const good = (x, y, z) => floorsAt(x, z, y + 0.13).some((f) => Math.abs(f - y) < 0.02);
// Whether it gets from one point to the next in a straight line, as high as the higher of them.
const through = (a, b) => [0.2, 0.4, 0.6, 0.8].every((k) => !solid.touches(a[0] + (b[0] - a[0]) * k, Math.max(a[1], b[1]) + 0.06, a[2] + (b[2] - a[2]) * k, WIDE - 0.012));
// Whether the wall round a hole is flat and stands on the floor.
function flat([x, z, degrees, low]) { const [dx, dz] = vector(degrees), f = solid.floor(x + dx * 0.1, 0.36, z + dz * 0.1, 0.7); if (f === null) return null; for (const w of [-0.10, -0.05, 0, 0.05, 0.10]) for (const h of low ? [0.015, 0.05] : [0.015, 0.05, 0.09]) { const r = solid.ray(x + dx * 0.2 - dz * w, f + h, z + dz * 0.2 + dx * w, -dx, 0, -dz, 0.4); if (!r || Math.abs(r.t - 0.2) > 0.022) return null; } return f; }

// What a level line meets first in what does not move: how far off, and which pattern that is painted with.
function painted(x, y, z, dx, dz) {
  let best = null; for (const { table, lists: { place, what, ids } } of all) { const step = table.span / 65535, [lx, ly, lz] = table.low, at = (i) => [place[i * 3] * step + lx, place[i * 3 + 1] * step + ly, place[i * 3 + 2] * step + lz]; for (const { at: moved, start, count } of table.parts) { if (moved) continue; for (let t = start; t < start + count; t += 3) {
    const a = at(ids[t]), [k, u] = dx ? [0, 2] : [2, 0], b = at(ids[t + 1]), c = at(ids[t + 2]); if (Math.abs(a[k] - b[k]) + Math.abs(a[k] - c[k]) > 1e-3) continue; const far = (a[k] - (dx ? x : z)) * (dx || dz); if (far < 0 || far > 0.5 || (best && far >= best.far)) continue;          // a wall lies level with one of the axes
    const [pu, pv] = [dx ? z : x, y], sides = [[a, b], [b, c], [c, a]].map(([p, q]) => (q[u] - p[u]) * (pv - p[1]) - (q[1] - p[1]) * (pu - p[u])); if (sides.every((v) => v >= -1e-9) || sides.every((v) => v <= 1e-9)) best = { far, pattern: table.palette[what[ids[t] * 4]][2] };
  } } } return best;
}
// The hole in the middle of a brick of its wall, where that is laid of bricks, as play/holes.js breaks it out; and where a skirting board stands before the wall, on the face of that.
function placed([x, z, degrees, low]) {
  const [dx, dz] = vector(degrees), y = solid.floor(x + dx * 0.1, 0.36, z + dz * 0.1, 0.7), [foot, wall] = [0.03, 0.12].map((h) => painted(x + dx * 0.2, y + h, z + dz * 0.2, -dx, -dz)); if (low) return [x, z, degrees, low]; const out = wall.far - foot.far; if (out > 0.008) return [x + dx * out, z + dz * out, degrees, 'board'];
  const [[wide, high], [shift]] = patternRows().slice(PATTERNS.indexOf(wall.pattern) * ROWS), off = shift * (Math.floor(y / high + 0.35) & 1), at = (v) => (Math.floor(v / wide + off) + 0.5 - off) * wide; return shift ? [dx ? x : at(x), dz ? z : at(z), degrees] : [x, z, degrees];
}

// ---- where it can go, and how much it likes it there -------------------------------------------------------------------------------------
const id = (i, k) => k * nx + i, middle = (n) => [X0 + ((n % nx) + 0.5) * CELL, Z0 + (Math.floor(n / nx) + 0.5) * CELL], cell = (x, z) => id(Math.floor((x - X0) / CELL), Math.floor((z - Z0) / CELL)), floors = new Float32Array(nx * nz).fill(NaN), wall = new Float32Array(nx * nz).fill(9);
for (let n = 0; n < nx * nz; n += 1) floors[n] = fits(...middle(n)) ?? NaN;
{ const wave = []; for (let n = 0; n < nx * nz; n += 1) if (Number.isNaN(floors[n])) { wall[n] = 0; wave.push(n); } for (let q = 0; q < wave.length; q += 1) { const n = wave[q], i = n % nx, k = (n - i) / nx; for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) { const j = i + a, l = k + b; if (j < 0 || l < 0 || j >= nx || l >= nz) continue; const m = id(j, l), d = wall[n] + CELL * Math.hypot(a, b); if (d < wall[m] - 1e-6) { wall[m] = d; wave.push(m); } } } }
// A mouse keeps a hand's breadth off the wall and crosses the open only where it has to. used: a way that is there already is as good as a wall, so that ways which lead along together become one.
const used = new Uint8Array(nx * nz), dear = (n) => (used[n] ? 0.62 : 1) * (1 + 1.5 * Math.min(1, Math.max(0, (wall[n] - 0.16) / 0.55)) + (wall[n] < 0.076 ? 0.9 : 0));
const NEXT = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], joins = new Uint8Array(nx * nz);
// Which of its eight neighbours a cell is joined with: no step too high between them, and nothing standing on it.
for (let n = 0; n < nx * nz; n += 1) { if (Number.isNaN(floors[n])) continue; const i = n % nx, k = (n - i) / nx; NEXT.forEach(([a, b], bit) => { const j = i + a, l = k + b; if (j < 0 || l < 0 || j >= nx || l >= nz) return; const m = id(j, l), [f, g] = [floors[n], floors[m]]; if (Number.isNaN(g) || Math.abs(g - f) > STEP || (a && b && (Number.isNaN(floors[id(j, k)]) || Number.isNaN(floors[id(i, l)])))) return; if (Math.abs(g - f) > 0.02) { const [x, z] = middle(n), [px, pz] = middle(m), h = Math.max(f, g) + 0.05; if (!solid.sees(x, h, z, px, h, pz)) return; } joins[n] |= 1 << bit; }); }
// The cheapest ways from one cell to all others, or until all in goals are reached.
const heapCost = new Float64Array(nx * nz * 4), heapCell = new Int32Array(nx * nz * 4), OFF = NEXT.map(([a, b]) => b * nx + a), LONG = NEXT.map(([a, b]) => CELL * Math.hypot(a, b) * 0.5);
function spread(from, goals) {
  const cost = new Float64Array(nx * nz).fill(Infinity), back = new Int32Array(nx * nz).fill(-1), left = new Set(goals); let size = 0; cost[from] = 0;
  const push = (c, n) => { let i = size; size += 1; while (i) { const p = (i - 1) >> 1; if (heapCost[p] <= c) break; heapCost[i] = heapCost[p]; heapCell[i] = heapCell[p]; i = p; } heapCost[i] = c; heapCell[i] = n; }, pop = () => { size -= 1; const c = heapCost[size], n = heapCell[size]; let i = 0; for (;;) { let q = 2 * i + 1; if (q >= size) break; if (q + 1 < size && heapCost[q + 1] < heapCost[q]) q += 1; if (c <= heapCost[q]) break; heapCost[i] = heapCost[q]; heapCell[i] = heapCell[q]; i = q; } heapCost[i] = c; heapCell[i] = n; };
  push(0, from); while (size && left.size) { const d = heapCost[0], n = heapCell[0]; pop(); if (d > cost[n]) continue; left.delete(n); const here = dear(n); for (let bit = 0; bit < 8; bit += 1) { if (!(joins[n] & (1 << bit))) continue; const m = n + OFF[bit], c = d + LONG[bit] * (here + dear(m)); if (c < cost[m]) { cost[m] = c; back[m] = n; push(c, m); } } }
  return { cost, to(goal) { const list = []; for (let n = goal; n >= 0; n = back[n]) list.push(n); return list.reverse(); } };
}

// ---- the holes and the ways between them --------------------------------------------------------------------------------------------------
// Which cells hang together at all.
const land = new Int32Array(nx * nz).fill(-1); for (let n = 0; n < nx * nz; n += 1) { if (land[n] >= 0 || Number.isNaN(floors[n])) continue; const wave = [n]; land[n] = n; for (let q = 0; q < wave.length; q += 1) for (let bit = 0; bit < 8; bit += 1) if (joins[wave[q]] & (1 << bit)) { const m = wave[q] + OFF[bit]; if (land[m] < 0) { land[m] = n; wave.push(m); } } }
const near = (a, b) => land[a] === land[b];
const holes = HOLES.map(placed).map((hole) => { const f = flat(hole), [x, z, degrees] = hole, [dx, dz] = vector(degrees); if (f === null) { console.error(`no flat wall at ${hole}`); process.exitCode = 1; } let best = -1, least = 0.2; for (let a = -3; a <= 3; a += 1) for (let b = -3; b <= 3; b += 1) { const px = x + dx * STRAIGHT + a * CELL, pz = z + dz * STRAIGHT + b * CELL, n = cell(px, pz); if (Number.isNaN(floors[n])) continue; const [mx, mz] = middle(n), d = Math.hypot(mx - x - dx * STRAIGHT, mz - z - dz * STRAIGHT); if (d < least) { least = d; best = n; } } if (best < 0) { console.error(`no room before the hole at ${hole}`); process.exitCode = 1; } return { x, z, y: f ?? 0, degrees, low: hole[3], at: best }; });
const far = holes.map(({ at }) => { const { cost } = spread(at, holes.filter((h) => near(at, h.at)).map((h) => h.at)); return holes.map((h) => cost[h.at]); }), pairs = [], ways = [];
// Each hole is joined with its four nearest. Then whatever still lies apart, by the shortest way there is.
holes.forEach((_, i) => { const near = far[i].map((d, j) => [d, j]).filter(([d, j]) => j !== i && d < Infinity).sort((a, b) => a[0] - b[0]).slice(0, 4); for (const [d, j] of near) if (!pairs.some(([, a, b]) => (a === i && b === j) || (a === j && b === i))) pairs.push([d, i, j]); });
{ const group = holes.map((_, i) => i), root = (i) => (group[i] === i ? i : root(group[i])); for (const [, a, b] of pairs) group[root(a)] = root(b); for (;;) { let best = null; far.forEach((row, i) => row.forEach((d, j) => { if (d < Infinity && root(i) !== root(j) && (!best || d < best[0])) best = [d, i, j]; })); if (!best) break; pairs.push(best); group[root(best[1])] = root(best[2]); } }
pairs.sort((a, b) => a[0] - b[0]); for (const [, a, b] of pairs) { const way = spread(holes[a].at, [holes[b].at]).to(holes[b].at); for (const n of way) used[n] = 1; ways.push(way); }

// The net: cells with two neighbours lie along a trail, all others are where trails meet or end.
const net = new Map(), link = (a, b) => { if (!net.has(a)) net.set(a, new Set()); net.get(a).add(b); }; for (const way of ways) for (let i = 1; i < way.length; i += 1) { link(way[i - 1], way[i]); link(way[i], way[i - 1]); }
const ends = new Set(holes.map((h) => h.at)), knots = [...net.keys()].filter((n) => net.get(n).size !== 2 || ends.has(n)); let trails = []; const taken = new Set(); for (const from of knots) for (const first of net.get(from)) { const line = [from, first]; let [was, n] = [from, first]; while (net.get(n).size === 2 && !ends.has(n)) { const [p, q] = net.get(n); [was, n] = [n, p === was ? q : p]; line.push(n); } const key = [line[0], line[1], line[line.length - 2], n].join(), other = [n, line[line.length - 2], line[1], line[0]].join(); if (taken.has(key) || taken.has(other)) continue; taken.add(key); trails.push(line); }
// Knots that lie within a hand of each other are one. Of two trails between the same two knots that hardly differ, the shorter one stays.
const spots = new Map(knots.map((n) => [n, n])), of = (n) => (spots.get(n) === n ? n : of(spots.get(n))); for (const line of trails) { const [a, b] = [of(line[0]), of(line[line.length - 1])]; if (a !== b && line.length <= 5) { if (ends.has(b) && !ends.has(a)) spots.set(a, b); else if (!ends.has(b)) spots.set(b, a); } }
trails = trails.map((line) => ({ a: of(line[0]), b: of(line[line.length - 1]), line })).filter(({ a, b, line }) => a !== b || line.length > 40); trails.sort((p, q) => p.line.length - q.line.length); trails = trails.filter((t, i) => !trails.slice(0, i).some((o) => ((o.a === t.a && o.b === t.b) || (o.a === t.b && o.b === t.a)) && t.line.length < o.line.length * 1.6 + 8));

// From cells to a line without corners: drawn taut a little at a time, but never nearer to anything than it was allowed to be.
const list = [...new Set(trails.flatMap(({ a, b }) => [a, b]))], order = [...holes.map((h) => h.at), ...list.filter((n) => !ends.has(n))], number = new Map(order.map((n, i) => [n, i])), mm = (v) => Math.round(v * 1000);
function drawn({ a, b, line }) {
  let p = [a, ...line.slice(1, -1), b].map(middle); const free = (x, z, y) => { const f = fits(x, z, y + 0.10); return f !== null && Math.abs(f - y) < STEP && !solid.touches(x, f + 0.055, z, WIDE + 0.008); };
  for (let round = 0; round < 60; round += 1) for (let i = 1; i < p.length - 1; i += 1) { const x = (p[i - 1][0] + 2 * p[i][0] + p[i + 1][0]) / 4, z = (p[i - 1][1] + 2 * p[i][1] + p[i + 1][1]) / 4, y = floors[cell(...p[i])]; if (free(x, z, Number.isNaN(y) ? 0.1 : y)) p[i] = [x, z]; }
  const out = [p[0]]; let [x, z] = p[0]; for (let i = 1; i < p.length; i += 1) { let [dx, dz] = [p[i][0] - x, p[i][1] - z], l = Math.hypot(dx, dz); while (l > 0.10) { x += (dx / l) * 0.10; z += (dz / l) * 0.10; out.push([x, z]); [dx, dz] = [p[i][0] - x, p[i][1] - z]; l = Math.hypot(dx, dz); } } if (Math.hypot(out[out.length - 1][0] - p[p.length - 1][0], out[out.length - 1][1] - p[p.length - 1][1]) > 0.03) out.push(p[p.length - 1]); else out[out.length - 1] = p[p.length - 1];
  // Between two cells there may be the edge of a step: a point that is none goes to the nearest one that is.
  const settled = ([px, pz]) => { for (let r = 0; r <= 0.06; r += 0.01) for (let q = 0; q < (r ? 12 : 1); q += 1) { const x = mm(px + r * Math.cos(q * 0.5236)) / 1000, z = mm(pz + r * Math.sin(q * 0.5236)) / 1000, f = fits(x, z); if (f !== null && good(x, mm(f) / 1000, z)) return [x, mm(f) / 1000, z]; } console.error(`a trail cannot go on at ${px.toFixed(2)}, ${pz.toFixed(2)}`); process.exitCode = 1; return [px, 0, pz]; };
  // Nor may the straight line from one to the next cut a corner: then there is one more between them.
  const line_ = out.map(settled); for (let i = 1, more = 0; i < line_.length && more < 400; i += 1) { const [a_, b_] = [line_[i - 1], line_[i]]; if (Math.hypot(a_[0] - b_[0], a_[2] - b_[2]) < 0.03 || through(a_, b_)) continue; const mid = settled([(a_[0] + b_[0]) / 2, (a_[2] + b_[2]) / 2]); if (Math.hypot(mid[0] - a_[0], mid[2] - a_[2]) < 0.012 || Math.hypot(mid[0] - b_[0], mid[2] - b_[2]) < 0.012) continue; line_.splice(i, 0, mid); i -= 1; more += 1; }
  return line_.flatMap((p_) => p_.map(mm));
}
const table = { holes: holes.map(({ x, y, z, degrees, low }) => [mm(x), mm(y), mm(z), degrees, ...(low ? [low] : [])]), trails: trails.map((t) => [number.get(t.a), number.get(t.b), drawn(t)]) }, long = table.trails.reduce((sum, [, , l]) => sum + l.length / 30, 0);
if (process.exitCode) { console.error('not written'); process.exit(1); } writeFileSync(FILE, JSON.stringify(table)); console.log(`${table.holes.length} holes, ${order.length - holes.length} crossings, ${table.trails.length} trails, ${long.toFixed(0)} m together, ${(JSON.stringify(table).length / 1024).toFixed(1)} KB`);
if (process.env.MAP) { const { createRequire } = await import('node:module'), sharp = createRequire(`${process.cwd()}/.claude-tools/package.json`)('sharp'), P = 2, W = nx * P, H = nz * P, px = Buffer.alloc(W * H * 3, 20), dot = (x, z, c, r) => { const u = Math.round(((x - X0) / CELL) * P), v = Math.round(((z - Z0) / CELL) * P); for (let a = -r; a <= r; a += 1) for (let b = -r; b <= r; b += 1) { const o = ((v + a) * W + u + b) * 3; if (o >= 0 && o < px.length - 2) { px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; } } }; for (let n = 0; n < nx * nz; n += 1) if (!Number.isNaN(floors[n])) { const [x, z] = middle(n); dot(x, z, [96, 92, 86], 1); } table.trails.forEach(([, , l], t) => { for (let k = 0; k < l.length; k += 3) dot(l[k] / 1000, l[k + 2] / 1000, [[255, 190, 60], [120, 220, 120], [120, 190, 255], [255, 130, 180]][t % 4], 1); }); for (const n of order.slice(holes.length)) dot(...middle(n), [255, 255, 255], 2); for (const [x, , z] of table.holes) dot(x / 1000, z / 1000, [255, 40, 40], 4); await sharp(px, { raw: { width: W, height: H, channels: 3 } }).png().toFile(process.env.MAP); }
