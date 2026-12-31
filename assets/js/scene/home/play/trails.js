// ABOUTME: The net of trails the mouse runs on (trails.json, worked out by assets/models/_source/home/tools/trails.mjs): where a place is on it, and the ways that lead from there to its holes.
// ABOUTME: Every point of it was tried beforehand: there is floor under it and nothing in the way. Only what Cassie has pushed over may lie across it meanwhile; such a trail is shut for a while.
import { clamp, soft } from "../way.js";

// Metres: how deep a way goes on behind the face of the wall, over how much way the mouse goes up a step, how far before and behind its edge it has to be as high as that, and by how much it clears it; seconds: how long a trail stays shut.
export const DEEP = 0.60; const [HOPS, EDGE, CLEARS, SHUT] = [0.11, 0.135, 0.03, 6];

export function trailNet({ holes: dug, trails }, solid) {
  const holes = dug.map(([x, y, z, degrees], i) => { const way = (degrees * Math.PI) / 180; return { number: i, x: x / 1000, y: y / 1000, z: z / 1000, way, dx: Math.cos(way), dz: -Math.sin(way) }; }), knots = [];
  const lines = trails.map(([a, b, list], n) => { const many = list.length / 3, at = Float64Array.from(list, (v) => v / 1000), far = new Float64Array(many); for (let i = 1; i < many; i += 1) far[i] = far[i - 1] + Math.hypot(at[i * 3] - at[i * 3 - 3], at[i * 3 + 2] - at[i * 3 - 1]); for (const [from, to] of [[a, b], [b, a]]) (knots[from] ??= []).push({ line: n, to }); return { a, b, at, far, many, long: far[many - 1], shut: 0 }; });
  let clock = 0;

  // The nearest place on the net to a point: on which line, how far along it, and how far off.
  function nearest(x, y, z) { let best = null; lines.forEach(({ at, far, many }, line) => { for (let i = 0; i < many; i += 1) { const d = Math.hypot(at[i * 3] - x, (at[i * 3 + 1] - y) * 3, at[i * 3 + 2] - z); if (!best || d < best.off) best = { line, along: far[i], off: d }; } }); return best; }
  // How far it is from a place to every knot, and over which line one gets there. dear: how much further a line counts than it is long, for one that leads past her.
  function spread({ line, along, hole }, dear = null) {
    const cost = new Float64Array(knots.length).fill(Infinity), over = new Int32Array(knots.length).fill(-1), done = new Uint8Array(knots.length), prices = new Map(), price = (n) => { if (!prices.has(n)) prices.set(n, lines[n].shut > clock ? Infinity : dear ? dear(lines[n]) : 0); return prices.get(n); };
    if (hole !== undefined) cost[hole] = 0; else { const { a, b, long } = lines[line], more = price(line); cost[a] = along + more * (along / long); cost[b] = long - along + more * (1 - along / long); }
    for (;;) { let n = -1; for (let i = 0; i < cost.length; i += 1) if (!done[i] && cost[i] < Infinity && (n < 0 || cost[i] < cost[n])) n = i; if (n < 0) return { cost, over, start: { line, along, hole } }; done[n] = 1; for (const { line: l, to } of knots[n] ?? []) { const c = cost[n] + lines[l].long + price(l); if (c < cost[to]) { cost[to] = c; over[to] = l; } } }
  }
  // The way from there into a hole (its number), as points one after another: along the net, straight at the wall and on behind its face. from: the hole it comes out of, if it does. Null if none leads there.
  function route({ over, cost, start }, to) {
    if (!(cost[to] < Infinity)) return null; const back = []; let n = to; while (over[n] >= 0) { const l = lines[over[n]]; back.push([l, l.b === n]); n = l.b === n ? l.a : l.b; } const points = [], add = (x, y, z) => { const k = points.length; if (k && Math.hypot(x - points[k - 3], z - points[k - 1]) < 0.012) return; points.push(x, y, z); };
    if (start.hole !== undefined) { const { x, y, z, dx, dz } = holes[start.hole]; add(x - dx * DEEP, y, z - dz * DEEP); add(x, y, z); } else { const { at, far, many, a } = lines[start.line], down = n === a; for (let k = 0; k < many; k += 1) { const i = down ? many - 1 - k : k; if (down ? far[i] <= start.along : far[i] >= start.along) add(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]); } }
    for (const [{ at, many }, forward] of back.reverse()) for (let k = 0; k < many; k += 1) { const i = forward ? k : many - 1 - k; add(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]); } const { x, y, z, dx, dz } = holes[to]; add(x, y, z); add(x - dx * DEEP, y, z - dz * DEEP); return way(points, to, start.hole);
  }
  // Points as a way with a length. How high it leads (high) is worked out when it is first asked for: of all the ways that are looked at only one is taken.
  function way(points, hole, from) {
    const many = points.length / 3, at = Float64Array.from(points), far = new Float64Array(many); for (let i = 1; i < many; i += 1) far[i] = far[i - 1] + Math.hypot(at[i * 3] - at[i * 3 - 3], at[i * 3 + 2] - at[i * 3 - 1]);
    let high = null; return { at, far, many, long: far[many - 1], hole, from, get high() { return (high ??= heights(at, far, many)); } };
  }
  // Over the edge of a step it goes up beforehand and comes down behind it, or the mouse would walk into the edge.
  function heights(at, far, many) {
    const high = new Float64Array(many), round = (i, wide, does) => { for (let k = i; k >= 0 && far[i] - far[k] < wide; k -= 1) does(k, 1 - (far[i] - far[k]) / wide); for (let k = i + 1; k < many && far[k] - far[i] < wide; k += 1) does(k, 1 - (far[k] - far[i]) / wide); }, top = high.map((_, i) => { let most = -Infinity; round(i, EDGE, (k) => { most = Math.max(most, at[k * 3 + 1]); }); return most; });
    for (let i = 0; i < many; i += 1) { let [sum, all, low, most] = [0, 0, Infinity, -Infinity]; round(i, HOPS, (k, w) => { sum += w * top[k]; all += w; low = Math.min(low, top[k]); most = Math.max(most, top[k]); }); high[i] = most - low < 0.03 ? top[i] : Math.max(top[i], sum / all + CLEARS * soft((most - low - 0.03) / 0.08)); } return high;
  }
  // Where one is after so many metres of a way, and which way it goes there: from a hand behind to a hand ahead, so that nobody turns at a corner in one picture.
  function between(w, s, k) { let i = w.last ?? 0; while (i > 0 && w.far[i] > s) i -= 1; while (i < w.many - 2 && w.far[i + 1] < s) i += 1; w.last = i; const e = clamp((s - w.far[i]) / Math.max(1e-6, w.far[i + 1] - w.far[i])); return k === 1 ? w.high[i] + (w.high[i + 1] - w.high[i]) * e : w.at[i * 3 + k] + (w.at[i * 3 + 3 + k] - w.at[i * 3 + k]) * e; }
  function place(w, s, out) { const to = Math.min(w.long, s + 0.09), from = Math.max(0, s - 0.05); const [x0, z0] = [between(w, from, 0), between(w, from, 2)], [x1, z1] = [between(w, to, 0), between(w, to, 2)]; out.x = between(w, s, 0); out.y = between(w, s, 1); out.z = between(w, s, 2); out.turn = Math.atan2(z0 - z1, x1 - x0); return out; }
  // What has been pushed about since the trails were worked out: only that can lie across one.
  const homes = solid.movers.map(({ centre }) => [...centre]), strays = () => solid.movers.filter(({ there, upset, centre }, i) => there && (upset || centre.some((v, k) => Math.abs(v - homes[i][k]) > 0.02)));
  // Whether some of it does, from s on: asked every five centimetres, because the leg of a chair is thin. The trail it lies on is shut for a while then.
  function blocked(w, s = 0) { const about = strays(); if (about.length) for (let i = 0; i < w.many - 1; i += 1) for (const e of [0, 0.5]) { const far = w.far[i] + (w.far[i + 1] - w.far[i]) * e; if (far < s || (w.from !== undefined && far < DEEP) || w.long - far < DEEP) continue; const [x, y, z] = [0, 1, 2].map((k) => w.at[i * 3 + k] + (w.at[i * 3 + 3 + k] - w.at[i * 3 + k]) * e); if (!about.some((one) => one.touches(x, y + 0.055, z, 0.036))) continue; const { line } = nearest(x, y, z); lines[line].shut = clock + SHUT; return true; } return false; }

  return { holes, lines, nearest, spread, route, place, blocked, ticks(dt) { clock += dt; }, opens() { for (const line of lines) line.shut = 0; } };
}
