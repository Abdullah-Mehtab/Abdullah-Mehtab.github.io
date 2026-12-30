// ABOUTME: Where Cassie makes herself comfortable while somebody plays her, and what she does there: on the fridge, in the fork of the mango tree, down in the tyres, with her paws over the edge of the roof. She looks at whoever plays her, dozes, hears something and looks again.
// ABOUTME: She has to climb up to such a place by herself. On the last bit she hops to one exact spot, found on the finished shapes, so that she lies on the thing and neither in it nor over it.
import { quiet } from "../acts.js";
import { along } from "../look.js";
import { clamp, soft } from "../way.js";

const SAYS = { loaf: "Lie down", ring: "Curl up", edge: "Lie down", neat: "Sit", tyre: "Climb in" };
// The pose (poses.js), the place her middle comes to, and which way she faces there.
const SPOTS = [
  // In the house: the kitchen's table and the top of the fridge, the warm rack in the workshop, the chest under the mirror, the roof of the car, the desk in the study, and the landing of the stairs in the courtyard.
  ["neat", -6.93, 0.755, -1.49, -1.40], ["loaf", -4.34, 1.870, -3.57, 3.14], ["ring", 7.75, 1.600, -3.38, 0.26], ["neat", 10.00, 0.820, -3.56, 0], ["loaf", -10.96, 0.993, -1.35, -0.52], ["edge", -5.63, 4.074, -1.66, -1.57], ["edge", 0.53, 1.654, -5.61, 0],
  // In the yard and beside it: the washing machine, the plastic chair, the old bricks, the blue drum, the cane stool, the top of the far wall, the fork of the tree, and a crate with straw in it.
  ["loaf", 8.81, 0.918, -9.81, 0], ["neat", -1.06, 0.412, -12.92, 0], ["loaf", -1.16, 0.413, -16.74, 0.26], ["neat", 7.72, 0.928, -16.64, -1.57], ["neat", 6.45, 0.420, -14.82, 0.52], ["loaf", 9.08, 1.749, -17.20, 3.14], ["ring", 4.01, 2.754, -12.09, -1.57], ["neat", 15.01, 0.569, -8.74, -1.05],
  // In the street: the tyres, the seat of the motorbike and that of the rickshaw, the long bench of the tea stall, the counter of the store, and the oil drum.
  ["tyre", 22.91, 0.292, 5.31, 3.14], ["loaf", -8.85, 0.774, 11.51, 3.14], ["loaf", -13.91, 0.761, 3.20, -1.57], ["loaf", 5.93, 0.330, 9.49, 0], ["neat", -2.96, 1.060, 13.29, 1.31], ["neat", 23.06, 0.757, 10.13, 2.88],
  // On the roofs: the wall towards the old city, the small roof over the stairs, the pigeons' loft, the water tank, and the cooler on the low wing.
  ["neat", -6.00, 6.997, -9.28, 1.57], ["edge", -5.99, 8.560, -0.47, -1.57], ["edge", 5.05, 7.800, -6.44, 1.57], ["loaf", 6.68, 8.740, -1.87, 1.57], ["ring", -6.61, 3.920, -9.90, -1.57]
];
// A place as play.js has them. over: from so high up she can get there with a hop; from further down she has to climb first.
export const PERCHES = SPOTS.map(([pose, x, y, z, turn]) => ({ says: SAYS[pose], spot: [x, y, z], turn, pose, near: 1.1, over: y - 0.75, exact: true }));          // gone: see carried

// The chair and the stool can be knocked over. Such a place goes along when the thing is shifted, and there is none while it moves or lies on its side. larger: those things (things.js).
export function carried(larger) {
  const links = PERCHES.flatMap((place, i) => { const [, x, y, z, turn] = SPOTS[i], t = larger.find(({ home, wide, high }) => Math.hypot(home.x - x, home.z - z) < wide && y > home.y && y < home.y + high + 0.03); return t ? [{ t, place, home: { spot: [x, y, z], turn } }] : []; });
  return { update() { for (const { t, place, home } of links) {
    place.gone = !t.asleep || Boolean(t.hops) || t.large.upset; if (place.gone) continue; const { x, y, z, w } = t.turn, r = t.rest, by = 2 * (Math.atan2(y, w) - Math.atan2(r.y, r.w)), c = Math.cos(by), s = Math.sin(by), dx = home.spot[0] - t.home.x, dz = home.spot[2] - t.home.z;
    place.spot[0] = t.at.x + dx * c + dz * s; place.spot[1] = home.spot[1] + t.at.y - t.mid - t.home.y; place.spot[2] = t.at.z - dx * s + dz * c; place.turn = home.turn + by;
  } } };
}

// The robot that follows its line through the workshop, as such a place that moves: it goes on under her, and slower. robot: its part in the page's house (life.js drives it).
const DECK = 0.118, SLOWER = 0.7;
export function ridden(robot) {
  const spot = [0, 0, 0], place = { says: "Ride", spot, turn: 0, pose: "loaf", near: 0.9, over: -0.3, exact: true }; return { place, update(rides) { const { x, y, z } = robot.position; spot[0] = x; spot[1] = y + DECK; spot[2] = z; place.turn = robot.rotation.y; robot.userData.pace = rides ? SLOWER : 1; } };
}

// She has settled so many seconds ago. Awake her eyes are quite open, and asleep they are shut: half shut they look drunk. An ear that hears something wakes her.
const [AWAKE, DOZES] = [14, 8];
export function lolls(t, pose) {
  const p = quiet(); p.purr = 0.6 * soft((t - 3) / 2);
  if (pose === "ring") { const u = t % 6.3; p.own = along(t, [[0.4, 0], [1.9, 1]]); p.head = [0, -0.05, 0]; p.lids = along(t, [[0.5, 1], [0.8, 0], [1.1, 0], [1.4, 0.9], [1.8, 0.9], [2.2, 0]]); p.breath = 1.9; p.asleep = t > 2.2; p.ears = [0.16, 0.16 - 0.5 * along(u, [[3.0, 0], [3.08, 1], [3.16, 0.2], [3.24, 0.9], [3.42, 0]])]; return p; }
  const u = t % (AWAKE + DOZES) - AWAKE; if (u < -0.6) return p; const down = along(u, [[-0.6, 0], [0.9, 1], [DOZES - 0.30, 1], [DOZES, 0]]);
  p.lids = along(u, [[-0.3, 1], [0.1, 0], [DOZES - 0.28, 0], [DOZES - 0.10, 1]]); p.breath = 1 + 0.6 * down; p.nod = [0, -0.16 * down, 0]; p.ears = [0.12 * down, 0.12 * down - 0.6 * along(u, [[DOZES - 0.62, 0], [DOZES - 0.52, 1], [DOZES - 0.38, 0.3], [DOZES - 0.20, 1], [DOZES, 0]])]; return p;
}

// Where she looks there: at whoever plays her most of the time, and now and then at something else before her, further down where she lies on an edge. now: seconds; at: the middle of her head; faces: which way her head looks straight ahead; you: the camera.
export function looking() {
  let until = 0, you = true, yaw = 0, pitch = 0; return function look(now, { x, y, z }, faces, low, eye, out) {
    if (now > until || until > now + 9) { you = !you || Math.random() < 0.4; until = now + (you ? 3 + 3 * Math.random() : 1.1 + 1.7 * Math.random()); yaw = (Math.random() - 0.5) * 1.9; pitch = (low ? -0.55 : -0.12) + 0.35 * (Math.random() - 0.5); }
    if (you) { out.copy(eye); return; } const a = faces + yaw; out.set(x + Math.cos(a) * Math.cos(pitch) * 3, y + clamp(Math.sin(pitch), -1, 1) * 3, z - Math.sin(a) * Math.cos(pitch) * 3);
  };
}
