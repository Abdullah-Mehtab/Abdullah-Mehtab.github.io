// ABOUTME: Cassie's way through the house as plain sums: where she sits at each stop of the page, and how she gets from one to the next.
// ABOUTME: One long line from the roof to the street, its corners rounded. Nothing here draws, so it can be checked by itself.
import { GARAGE, HALL, KITCHEN, PLACE, STOREY, STUDY, BEDROOM, TOP, WORKSHOP } from "./plan.js";
import { clamp, mix } from "./way.js";

const [DOOR, BELOW] = [-3.09, -3.01], [LEFT, RIGHT] = [-2.72, 2.72], HALF_WAY = STOREY / 2 + 0.004;           // how deep she goes through the doors upstairs and downstairs, the middle of the galleries on both sides, the landing
// A point of a room, from the middle of its floor.
const from = (room) => (x, y, z, ...jump) => [PLACE[room][0] + x, PLACE[room][1] + y, z, ...jump];
const [study, bedroom, workshop, kitchen, garage, hall] = [STUDY, BEDROOM, WORKSHOP, KITCHEN, GARAGE, HALL].map(from), back = (way) => [...way].reverse(), up = STOREY;
// The stairs: on the line through the middle of the steps, from the gallery to the landing and from there to the ground.
const DEEP = -5.625, upper = [[LEFT, up, DEEP + 0.12], [-2.45, up, DEEP], [-0.45, 1.80, DEEP], [-0.08, HALF_WAY, DEEP]], lower = [[0.55, HALF_WAY, DEEP], [0.80, 1.44, DEEP], [2.47, 0.17, DEEP], [2.82, 0, DEEP + 0.06]];
// From the doors upstairs along the wooden galleries and behind the arches of the arcade, and the part of that from the stairs to the study.
const toStudy = [[LEFT, up, -4.6], [LEFT, up, -3.62], [-2.98, up, DOOR], [-3.5, up, DOOR]], round = [[-3.5, up, DOOR], [-2.98, up, DOOR], [LEFT, up, -3.62], [-2.64, up, -6.8], [-2.48, up, -7.75], [-2.1, up, -8.3], [2.1, up, -8.3], [2.48, up, -7.75], [2.64, up, -6.8], [RIGHT, up, -3.62], [2.98, up, DOOR], [3.5, up, DOOR]];
// From the foot of the stairs to the string bed.
const toBed = [[2.66, 0, -4.75], [1.35, 0, -3.5], [1.2, 0, -2.35]];

// Where she sits at each stop of the page and how she gets there from the stop before. A fourth number says how high she jumps to that point.
// sees: what she looks at when nothing else moves. act: what she does there (acts.js), pats: where her paw goes. greets: she says hello to whoever comes. close: a wall stands right behind her.
// hang: her tail hangs down over the edge, all of it or from joint number hangs on.
export const PATH = [
  // On the edge of the pavilion's roof, looking up at his face.
  { stop: "sky", way: [[-4.50, TOP + 1.96, -0.72]], pose: "sit", face: [0.80, -0.60], sees: [0.2, 13.4, -3.6] },
  // Over the roof, down the lit hole in it, along the gallery and down the stairs to the string bed.
  { stop: "house", way: [[-3.75, TOP, -1.80, 1.30], [-3.95, TOP, -3.4], [-4.45, TOP, -3.85], [-4.45, TOP + 0.16, -4.24, 0.10], [-4.40, up, -5.1, 0.45], [-3.5, up, -4.95], [-2.95, up, -4.98], ...upper, ...lower, ...toBed, [1.55, 0.417, -1.28, 0.42]], pose: "sit", face: [0.8, 0.6], sees: [1.5, 3, 7] },
  // Down on the desk, in the light of the lamp. mirror: she lies on her other side, so that we see her front.
  { stop: "study", way: [[1.2, 0, -2.35, 0.2], ...back(toBed).slice(1), ...back(lower), ...back(upper), ...toStudy, study(1.86, 0, -2.80), study(1.85, 0, -1.5), study(1.17, 0.765, -2.0, 0.62)], pose: "flop", mirror: true, face: [-0.80, 0.6], hang: 1, hangs: 4, greets: true },
  // On the old monitor, which is warm. Her tail hangs down from it.
  { stop: "bedroom", way: [study(1.85, 0, -1.5, 0.5), study(1.86, 0, -2.80), ...round, bedroom(-1.80, 0, -2.80), bedroom(-1.12, 0, -2.42), bedroom(-0.92, 1.267, -3.25, 0.42)], pose: "lie", face: [1, 0.22], hang: 1, greets: true },
  // On the landing of the stairs.
  { stop: "stairs", way: [bedroom(-1.12, 0, -2.42, 0.48), bedroom(-1.80, 0, -2.80), ...back(round).slice(0, -3), ...upper, [0.17, HALF_WAY, -5.34]], pose: "sit", face: [-0.35, 1], greets: true },
  // Low behind the robot's track, ready to jump at it.
  { stop: "workshop", way: [[0.40, HALF_WAY, -5.55], ...lower, [2.74, 0, -4.7], [2.74, 0, -3.45], [3.0, 0, BELOW], [3.44, 0, BELOW], workshop(-2.06, 0, -2.78), workshop(-1.70, 0, -2.55), workshop(-0.90, 0, -2.3)], pose: "lie", face: [0.8, 0.6], act: "stalk" },
  // Between her bowls and the list, which moves when she pats it.
  { stop: "kitchen", way: [workshop(-1.70, 0, -2.55), workshop(-2.06, 0, -2.78), [3.44, 0, BELOW], [2.8, 0, BELOW], [0.7, 0, -2.3], [-1.3, 0, -2.15], [-2.75, 0, BELOW], [-3.46, 0, BELOW], kitchen(2.10, 0, -2.76), kitchen(1.90, 0, -2.3), kitchen(1.30, 0, -1.2), kitchen(1.06, 0, -0.62)], pose: "sit", face: [0.90, 0.44], act: "pat", pats: kitchen(1.30, 0.05, -0.50), sees: kitchen(1.80, 0.62, -0.30), greets: true },
  // Out of the arch, along the paper and onto the bonnet, where she sleeps until somebody comes near.
  { stop: "garage", way: [[-4.95, 0, 0.35], [-5.4, 0, 1.55], [-9.7, 0, 1.75], garage(0.10, 0, 2.05), garage(0.10, 0.715, 0.05, 0.5)], pose: "flop", face: [0.9, 0.42], act: "sleep" },
  // All along the front of the house and in at the hall: on the chest under the mirror, washing a paw.
  { stop: "hall", way: [garage(0.35, 0, 2.0, 0.35), [-9.4, 0, 1.7], [0, 0, 1.6], [9.0, 0, 1.5], hall(-1.0, 0, 0.8), hall(-0.95, 0, -0.4), hall(-1.05, 0, -1.9), hall(-1.68, 0, -2.86), hall(-0.70, 0.82, -3.47, 0.35)], pose: "sit", face: [0.35, 1], act: "wash", greets: true, close: true },
  { stop: "street", way: [hall(0.10, 0, -2.92, 0.40), hall(0.90, 0, -2.3), hall(1.05, 0, -1.2), hall(2.50, 0, -1.18), hall(3.30, 0, -1.4), hall(5.40, 0, -1.75), hall(5.42, 0, -0.4), hall(5.10, 0, 0.6), hall(3.65, 0, 1.4)], pose: "sit", face: [0.75, -0.75], sees: hall(5.5, 1.5, 1.0) }
];

// The stairs as they are built (blender/courtyard.py): where each step goes down, from the gallery on the left to the ground on the right, with the landing half way. How high the ground is under a paw;
// null beside the stairs.
const RISE = STOREY / 18, RUN = 0.24, DOWN_AT = Array.from({ length: 18 }, (_, k) => -2.25 + Math.min(k, 8) * RUN + (k > 8 ? 1 + (k - 9) * RUN : 0)), EASE = 0.034;
export function stepUnder(x, z) { if (z > -4.97 || z < -6.28) return null; let y = STOREY; for (const at of DOWN_AT) y -= RISE * clamp((x - at + EASE) / (2 * EASE)); return y; }

const ROUND = 0.3;                    // how wide she takes a corner, in metres

// The line she walks, with the distance walked at every point of it, and how far along it each seat is.
export function walkway(path = PATH) {
  const corners = [], stops = []; for (const { stop, way, face, hang = 0, mirror = false, ...rest } of path) { for (const [x, y, z, jump = 0] of way) corners.push({ p: [x, y, z], jump }); corners[corners.length - 1].seat = true; stops.push([stop, corners.length - 1, { ...rest, hang, mirror, turn: Math.atan2(-face[1], face[0]) }]); }
  const points = [], seats = {}, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), between = (a, b, t) => a.map((v, i) => mix(v, b[i], t)); let long = 0;
  const add = (p, jump = 0) => { if (points.length) long += Math.max(far(p, points[points.length - 1].p), 0.001); points.push({ p, jump, long }); };
  corners.forEach(({ p, jump, seat }, i) => {
    const a = corners[i - 1], c = corners[i + 1], level = a && c && !seat && !jump && !c.jump && a.p[1] === p[1] && c.p[1] === p[1];
    if (level) { const ra = Math.min(ROUND, 0.45 * far(a.p, p)), rc = Math.min(ROUND, 0.45 * far(c.p, p)), from = between(p, a.p, ra / far(a.p, p)), to = between(p, c.p, rc / far(c.p, p)); for (let k = 0; k <= 5; k += 1) add(between(between(from, p, k / 5), between(p, to, k / 5), k / 5)); } else add(p, jump);
    for (const [stop, corner, rest] of stops) if (corner === i) seats[stop] = { long, ...rest };
  });
  // A jump takes as long as gravity makes it: how fast she then goes along its curve.
  points.forEach((p, i) => { if (p.jump) p.pace = (p.long - points[i - 1].long) / Math.sqrt((8 * p.jump) / 9.81); });
  // Where she is after so many metres: the place, the way ahead (straight up a jump's curve too), how high she is in the air, how far through the jump, and how high the ground lies at both its ends.
  // onward: she goes on from here, so at a point between two pieces of her way the one that follows counts, and not the one that ends there.
  function at(d, out, onward = false) {
    let i = 1; while (i < points.length - 1 && (onward ? points[i].long <= d : points[i].long < d)) i += 1; const a = points[i - 1], b = points[i], far_ = b.long - a.long, k = clamp((d - a.long) / far_), { jump } = b; for (let n = 0; n < 3; n += 1) { out.at[n] = mix(a.p[n], b.p[n], k); out.way[n] = (b.p[n] - a.p[n]) / far_; }
    out.lift = 4 * jump * k * (1 - k); out.at[1] += out.lift; out.way[1] += 4 * jump * (1 - 2 * k) / far_; out.jump = jump; out.k = k; out.ends[0] = a.p[1]; out.ends[1] = b.p[1]; return out;
  }
  return { points, seats, at, long };
}
