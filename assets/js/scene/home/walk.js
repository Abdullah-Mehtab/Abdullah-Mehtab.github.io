// ABOUTME: Cassie's ways through the house as plain sums: where she sits at each stop of the page, and the network of ways that joins those seats.
// ABOUTME: Nothing here draws, so it can be checked by itself. How she moves along a way is in travel.js.
import { GARAGE, HALL, KITCHEN, PLACE, STOREY, STUDY, BEDROOM, TOP, WORKSHOP } from "./plan.js";
import { clamp, mix } from "./way.js";

const [DOOR, BELOW] = [-3.09, -3.01], [LEFT, RIGHT] = [-2.72, 2.72], HALF_WAY = STOREY / 2 + 0.004, JUMP = 1;           // how deep she goes through the doors upstairs and downstairs, the middle of the galleries on both sides, the landing
// A point of a room, from the middle of its floor.
const from = (room) => (x, y, z, ...jump) => [PLACE[room][0] + x, PLACE[room][1] + y, z, ...jump];
const [study, bedroom, workshop, kitchen, garage, hall] = [STUDY, BEDROOM, WORKSHOP, KITCHEN, GARAGE, HALL].map(from), back = (way) => [...way].reverse(), up = STOREY;
// The stairs: on the line through the middle of the steps, from the gallery to the landing and from there to the ground, where she keeps to the near side to get round the corner.
const DEEP = -5.625, upper = [[LEFT, up, DEEP + 0.12], [-2.45, up, DEEP], [-0.45, 1.80, DEEP], [-0.08, HALF_WAY, DEEP]], lower = [[0.55, HALF_WAY, DEEP], [0.80, 1.44, DEEP + 0.03], [2.47, 0.17, -5.34], [2.80, 0, -5.14]];
// From the doors upstairs along the wooden galleries and behind the arches of the arcade, and the part of that from the stairs to the study.
const toStudy = [[LEFT, up, -4.6], [LEFT, up, -3.62], [-2.98, up, DOOR], [-3.5, up, DOOR]], round = [[-3.5, up, DOOR], [-2.98, up, DOOR], [LEFT, up, -3.62], [-2.64, up, -6.8], [-2.48, up, -7.75], [-2.1, up, -8.3], [2.1, up, -8.3], [2.48, up, -7.75], [2.64, up, -6.8], [RIGHT, up, -3.62], [2.98, up, DOOR], [3.5, up, DOOR]];
// From the foot of the stairs to the string bed, and from there to the door of the workshop.
const toBed = [[2.74, 0, -4.55], [1.45, 0, -3.45], [1.22, 0, -2.42]], outside = [2.74, 0, -3.5];

// Where she sits at each stop of the page and how she gets there from the stop before. A fourth number: she jumps to that point.
// sees: what she looks at when nothing else moves. act: what she does there (acts.js), pats: where her paw goes. greets: she says hello to whoever comes. close: a wall stands right behind her.
// hang: her tail hangs down over the edge, all of it or from joint number hangs on.
export const PATH = [
  // On the edge of the pavilion's roof, looking up at his face.
  { stop: "sky", way: [[-4.50, TOP + 1.96, -0.72]], pose: "sit", face: [0.80, -0.60], sees: [0.2, 13.4, -3.6] },
  // Over the roof, down the lit hole in it, along the gallery and down the stairs to the string bed.
  { stop: "house", way: [[-3.80, TOP, -1.70, JUMP], [-3.92, TOP, -3.2], [-4.42, TOP, -3.80], [-4.45, TOP + 0.16, -4.24, JUMP], [-4.40, up, -5.1, JUMP], [-3.5, up, -4.95], [-2.95, up, -4.98], ...upper, ...lower, ...toBed, [1.55, 0.417, -1.28, JUMP]], pose: "sit", face: [0.8, 0.6], sees: [1.5, 3, 7] },
  // Down on the desk, in the light of the lamp. mirror: she lies on her other side, so that we see her front.
  { stop: "study", way: [[1.22, 0, -2.42, JUMP], ...back(toBed).slice(1), ...back(lower), ...back(upper), ...toStudy, study(1.90, 0, -2.84), study(1.17, 0.765, -2.0, JUMP)], pose: "flop", mirror: true, face: [-0.80, 0.6], hang: 1, hangs: 4, greets: true },
  // On the old monitor, which is warm. Her tail hangs down from it.
  { stop: "bedroom", way: [study(1.90, 0, -2.84, JUMP), ...round, bedroom(-1.90, 0, -2.74), bedroom(-1.56, 0, -2.64), bedroom(-0.92, 1.267, -3.25, JUMP)], pose: "lie", face: [1, 0.22], hang: 1, greets: true },
  // On the landing of the stairs.
  { stop: "stairs", way: [bedroom(-1.56, 0, -2.64, JUMP), bedroom(-1.90, 0, -2.74), ...back(round).slice(0, -3), ...upper, [0.17, HALF_WAY, -5.34]], pose: "sit", face: [-0.35, 1], greets: true },
  // Low behind the robot's track, ready to jump at it.
  { stop: "workshop", way: [[0.40, HALF_WAY, -5.55], ...lower, toBed[0], outside, [3.0, 0, BELOW], [3.44, 0, BELOW], workshop(-1.86, 0, -2.80), workshop(-0.90, 0, -2.3)], pose: "lie", face: [0.8, 0.6], act: "stalk" },
  // Between her bowls and the list, which moves when she pats it.
  { stop: "kitchen", way: [workshop(-1.86, 0, -2.80), [3.44, 0, BELOW], [2.7, 0, BELOW], [0.7, 0, -2.3], [-1.3, 0, -2.15], [-2.75, 0, BELOW], [-3.46, 0, BELOW], kitchen(2.02, 0, -2.72), kitchen(1.30, 0, -1.2), kitchen(1.06, 0, -0.62)], pose: "sit", face: [0.90, 0.44], act: "pat", pats: kitchen(1.30, 0.05, -0.50), sees: kitchen(1.80, 0.62, -0.30), greets: true },
  // Out of the arch, along the paper and onto the bonnet, where she sleeps until somebody comes near.
  { stop: "garage", way: [[-4.95, 0, 0.35], [-5.55, 0, 1.55], [-9.6, 0, 1.78], garage(0.10, 0, 1.70), garage(0.10, 0.715, 0.05, JUMP)], pose: "flop", face: [0.9, 0.42], act: "sleep" },
  // All along the front of the house and in at the hall: on the chest under the mirror, washing a paw.
  { stop: "hall", way: [garage(0.50, 0, 1.78, JUMP), [-9.4, 0, 1.75], [0, 0, 1.6], [9.0, 0, 1.5], hall(-1.0, 0, 0.8), hall(-0.95, 0, -0.4), hall(-1.02, 0, -1.9), hall(-1.34, 0, -2.56), hall(-1.68, 0, -2.84), hall(-0.70, 0.82, -3.47, JUMP)], pose: "sit", face: [0.35, 1], act: "wash", greets: true, close: true },
  { stop: "street", way: [hall(0.10, 0, -2.92, JUMP), hall(0.90, 0, -2.3), hall(1.05, 0, -1.2), hall(2.50, 0, -1.18), hall(3.30, 0, -1.4), hall(5.40, 0, -1.75), hall(5.42, 0, -0.4), hall(5.10, 0, 0.6), hall(3.65, 0, 1.4)], pose: "sit", face: [0.75, -0.75], sees: hall(5.5, 1.5, 1.0) }
];
// Short cuts between rooms that do not follow one another down the page, for whoever picks a room from the picture of the house.
export const CUTS = [
  [toBed[2], [2.7, 0, BELOW]],
  [toBed[2], [0.7, 0, -2.3], [-0.1, 0, -1.25], [0, 0, 0.5], [0, 0, 1.6]],
  [hall(3.65, 0, 1.4), [9.0, 0, 1.5]]
];
const [LONGER, GAP] = [1.5, 1];          // a short cut counts as so much longer than it is, because down the page she keeps to the ways above; and so many metres of nothing part two of them on the line of the light

// The stairs as they are built (blender/courtyard.py): where each step goes down, from the gallery on the left to the ground on the right, with the landing half way. Where a paw is put that comes down about
// there, so far from the edge of its step, and how high that step is; null beside the stairs.
const RISE = STOREY / 18, RUN = 0.24, EDGE_OFF = 0.055, DOWN_AT = Array.from({ length: 18 }, (_, k) => -2.25 + Math.min(k, 8) * RUN + (k > 8 ? 1 + (k - 9) * RUN : 0));
export function tread(x, z) { if (z > -4.97 || z < -6.28) return null; let y = STOREY, on = x; for (const at of DOWN_AT) { if (x > at) y -= RISE; if (Math.abs(x - at) < EDGE_OFF) on = x > at ? at + EDGE_OFF : at - EDGE_OFF; } return [on, y]; }

// ---- jumps: gravity decides how long they take ------------------------------------------------------------------------------------------
const G = 9.81, OVER = 0.24, HOP = 0.9;          // how far over the edge she comes when she jumps up, in metres; how fast she goes up when she jumps down, in metres a second
// The time in the air for so many metres up or down, and how far the middle of the arc lies over the straight line between its ends.
export function flight(rise) { const off = rise > 0.05 ? Math.sqrt(2 * G * (rise + OVER)) : HOP, long = (off + Math.sqrt(off * off - 2 * G * rise)) / G; return { long, lift: (G * long * long) / 8 }; }

// ---- a stretch on the ground as a curve ---------------------------------------------------------------------------------------------------
const [STEP, CURVE] = [0.05, 0.17], [FAST, STAIRS, SIDEWAYS, BRAKE] = [4.6, 2.5, 7.5, 4.6];          // metres between two of its points, how far corners are rounded; her top speed and that on stairs (m/s); what she takes sideways in a curve and when she slows down (m/s²)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// pieces: [from, to, light at from, light at to, node, node] one after another. first, last: the way she faces at either end, as an angle, if that matters. end: how fast she may still be when she gets there.
function stretch(pieces, first, last, end) {
  const total = pieces.reduce((sum, [a, b]) => sum + far(a, b), 0), n = Math.max(4, Math.round(total / STEP)), each = total / n, raw = []; let k = 0, gone = 0;
  for (let i = 0; i <= n; i += 1) { const d = i * each; while (k < pieces.length - 1 && gone + far(pieces[k][0], pieces[k][1]) < d - 1e-9) { gone += far(pieces[k][0], pieces[k][1]); k += 1; } const [a, b, la, lb] = pieces[k], t = clamp((d - gone) / Math.max(far(a, b), 1e-6)); raw.push([...a.map((v, m) => mix(v, b[m], t)), mix(la, lb, t), k]); }
  // Past both ends the line goes on the way she faces there, so the curve begins and ends that way too.
  const pad = Math.ceil((3 * CURVE) / each), way = (angle, a, b) => { if (angle !== null) return [Math.cos(angle), 0, -Math.sin(angle)]; const l = far(a, b) || 1; return [0, 1, 2].map((m) => (b[m] - a[m]) / l); }, before = way(first, raw[0], raw[1]), after = way(last, raw[n - 1], raw[n]);
  const point = (i, m) => (i < 0 ? raw[0][m] + before[m] * i * each : i > n ? raw[n][m] + after[m] * (i - n) * each : raw[i][m]), weights = Array.from({ length: 2 * pad + 1 }, (_, j) => Math.exp(-((((j - pad) * each) / CURVE) ** 2) / 2)), whole = weights.reduce((a, b) => a + b, 0);
  const soft = raw.map((_, i) => [0, 1, 2].map((m) => weights.reduce((sum, w, j) => sum + w * point(i + j - pad, m), 0) / whole)), off = [0, n].map((i) => soft[i].map((v, m) => raw[i][m] - v)), reach = Math.min(0.7, total / 2), fade = (d) => { const t = clamp(d / reach); return (1 - t) * (1 - t) * (1 + 2 * t); };
  const at = soft.map((p, i) => p.map((v, m) => v + off[0][m] * fade(i * each) + off[1][m] * fade(total - i * each))), long = [0]; for (let i = 1; i <= n; i += 1) long.push(long[i - 1] + far(at[i], at[i - 1]));
  // Which way she faces: from a little behind her to a little ahead, as her body lies along the way.
  const near = Math.max(1, Math.round(0.14 / each)), turn = [], slope = []; for (let i = 0; i <= n; i += 1) { const a = at[Math.max(0, i - near)], b = at[Math.min(n, i + near)], flat = Math.hypot(b[0] - a[0], b[2] - a[2]), angle = flat > 1e-4 ? Math.atan2(a[2] - b[2], b[0] - a[0]) : turn[i - 1] ?? 0; turn.push(i ? turn[i - 1] + wrap(angle - turn[i - 1]) : angle); slope.push(Math.atan2(b[1] - a[1], Math.max(flat, 0.02))); }
  // How fast she may be at each point, so that she is slow enough for the next corner and for the end.
  const limit = turn.map((_, i) => { const a = Math.max(0, i - 2), b = Math.min(n, i + 2), bent = Math.abs(turn[b] - turn[a]) / Math.max(long[b] - long[a], 1e-4); return Math.min(Math.abs(slope[i]) > 0.25 ? STAIRS : FAST, Math.sqrt(SIDEWAYS / Math.max(bent, 1e-3))); }); limit[n] = Math.min(limit[n], end); for (let i = n - 1; i >= 0; i -= 1) limit[i] = Math.min(limit[i], Math.sqrt(limit[i + 1] ** 2 + 2 * BRAKE * (long[i + 1] - long[i])));
  return { at, light: raw.map((r) => r[3]), piece: raw.map((r) => pieces[r[4]]), long, turn, slope, limit, total: long[n], n };
}
// The place on a stretch so many metres from its beginning. i: where the search begins, the last place found.
export function along(s, d, out) {
  let i = clamp(out.i || 0, 0, s.n - 1); while (i < s.n - 1 && s.long[i + 1] < d) i += 1; while (i > 0 && s.long[i] > d) i -= 1; const k = clamp((d - s.long[i]) / Math.max(s.long[i + 1] - s.long[i], 1e-6)); out.i = i;
  for (let m = 0; m < 3; m += 1) out.at[m] = mix(s.at[i][m], s.at[i + 1][m], k); out.light = mix(s.light[i], s.light[i + 1], k); out.turn = mix(s.turn[i], s.turn[i + 1], k); out.slope = mix(s.slope[i], s.slope[i + 1], k); out.limit = mix(s.limit[i], s.limit[i + 1], k); return out;
}

// ---- the network ----------------------------------------------------------------------------------------------------------------------------
// The light she stands in is baked along one long line through all of it (cat-light.json): `long` is how far along that line a place is. Where the line comes by twice it is one place.
export function walkway(path = PATH, cuts = CUTS) {
  const line = [], nodes = [], known = new Map(), seats = {}; let long = 0;
  const node = (p) => { const key = p.slice(0, 3).map((v) => Math.round(v * 50)).join(" "); if (!known.has(key)) { known.set(key, nodes.length); nodes.push({ p: p.slice(0, 3), links: [] }); } return known.get(key); };
  function lay(way, cut) {
    way.forEach((w, i) => {
      const p = w.slice(0, 3), jump = Boolean(w[3]), id = node(w), last = line[line.length - 1]; if (cut && !i) { long += GAP; line.push({ p, long, lift: 0, id, gap: true }); return; } if (last) { const arc = jump ? flight(p[1] - last.p[1]).lift : 0; long += Math.max(far(p, last.p) + arc, 0.001); line.push({ p, long, lift: arc, id }); } else line.push({ p, long, lift: 0, id });
      if (!last) return; const a = line[line.length - 2], cost = (far(a.p, p) + (jump ? 0.6 : 0)) * (cut ? LONGER : 1); nodes[a.id].links.push({ to: id, cost, jump, la: a.long, lb: long }); nodes[id].links.push({ to: a.id, cost, jump, la: long, lb: a.long });
    });
  }
  for (const { stop, way, face, hang = 0, mirror = false, ...rest } of path) { lay(way, false); seats[stop] = { ...rest, hang, mirror, long, node: line[line.length - 1].id, p: line[line.length - 1].p, turn: Math.atan2(-face[1], face[0]) }; } for (const way of cuts) lay(way, true);

  // From every node the next one on the shortest way to a seat, and how far that is.
  const maps = new Map(); function map(goal) {
    if (maps.has(goal)) return maps.get(goal); const cost = nodes.map(() => Infinity), next = nodes.map(() => null), open = new Set([goal]); cost[goal] = 0;
    while (open.size) { let best = -1; for (const i of open) if (best < 0 || cost[i] < cost[best]) best = i; open.delete(best); for (const link of nodes[best].links) if (cost[best] + link.cost < cost[link.to]) { cost[link.to] = cost[best] + link.cost; next[link.to] = best; open.add(link.to); } }
    maps.set(goal, { cost, next }); return maps.get(goal);
  }
  // Her way from a place to a seat, cut where she jumps: stretches on the ground and jumps by turns. at: { node } on a seat, or { p, light, piece, turn } in the middle of a stretch, where she faces a way already.
  function way(at, name) {
    const goal = seats[name].node, { cost, next } = map(goal), pieces = []; let here = at.node;
    if (here === undefined) { const [, , , , a, b] = at.piece, behind = (n) => { const d = [nodes[n].p[0] - at.p[0], nodes[n].p[2] - at.p[2]]; return d[0] * Math.cos(at.turn) - d[1] * Math.sin(at.turn) < 0 && Math.hypot(...d) > 0.1 ? 0.8 : 0; }, price = (n) => cost[n] + far(at.p, nodes[n].p) + behind(n); here = price(a) < price(b) ? a : b; const lights = nodes[a].links.find((l) => l.to === b); pieces.push([at.p, nodes[here].p, at.light, here === a ? lights.la : lights.lb, a, b]); }
    while (here !== goal) { const to = next[here], link = nodes[here].links.filter((l) => l.to === to).sort((p, q) => p.cost - q.cost)[0]; pieces.push([nodes[here].p, nodes[to].p, link.la, link.lb, here, to, link.jump]); here = to; }
    const legs = []; let run = []; const facing = (p) => Math.atan2(p[0][2] - p[1][2], p[1][0] - p[0][0]), close = (then) => { if (!run.length) return; const last = legs[legs.length - 1], from = last ? last.turn : at.turn; legs.push({ ground: true, ...stretch(run, from !== undefined && Math.abs(wrap(facing(run[0]) - from)) < 1.6 ? from : null, then ? facing(then) : null, 0), b: run[run.length - 1][5] }); run = []; };
    for (const piece of pieces) { if (!piece[6]) { if (far(piece[0], piece[1]) > 0.02) run.push(piece); continue; } close(piece); const [a, b, la, lb] = piece; legs.push({ ground: false, a: piece[4], b: piece[5], from: a, to: b, la, lb, turn: facing(piece), rise: b[1] - a[1], flat: Math.hypot(b[0] - a[0], b[2] - a[2]), ...flight(b[1] - a[1]) }); } close(null); return legs;
  }
  // The place so many metres along the one long line, for the light and for whoever checks the house along it.
  function at(d, out) {
    let i = 1; while (i < line.length - 1 && line[i].long < d) i += 1; const a = line[i - 1], b = line[i], t = clamp((d - a.long) / (b.long - a.long)), k = b.gap ? Math.round(t) : t; for (let m = 0; m < 3; m += 1) { out.at[m] = mix(a.p[m], b.p[m], k); if (out.way) out.way[m] = (b.p[m] - a.p[m]) / (b.long - a.long); } out.at[1] += 4 * b.lift * k * (1 - k); out.jump = b.lift; return out;
  }
  return { line, nodes, seats, way, at, long };
}
