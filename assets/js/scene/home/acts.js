// ABOUTME: What Cassie does with herself, each a short scene with a beginning and an end: greeting, washing, patting, stalking, sleeping, being stroked, and having had enough. And her face when she meows.
// ABOUTME: Every scene only says where things should be at its moment t; gait.js moves the bones, look.js the head, coat.js draws. Times in seconds, places in her own measure.
import { clamp, mix, soft } from "./way.js";
import { along } from "./look.js";

export const quiet = () => ({ own: 0, head: [0, 0, 0], nod: [0, 0, 0], lids: 1, jaw: 0, tongue: 0, ears: [0, 0], fold: 0, paw: null, lean: 0, wiggle: 0, lash: 0, sink: 0, breath: 1, asleep: false, over: false });

// What a meow does to her face, t seconds after she begins it, long the sound: her mouth is widest where a meow is highest (Schötz and van de Weijer 2014), her eyes squeeze shut, her nose goes up, her ears lean out.
// LEAD: so much earlier than the sound her mouth begins to move.
export const LEAD = 0.06;
export function meow(t, long) {
  const end = LEAD + long; return { jaw: along(t, [[0, 0], [LEAD + 0.07, 1], [end - 0.22, 0.85], [end, 0]]), shut: along(t, [[0, 1], [0.10, 0], [end - 0.10, 0], [end, 1]]), nod: along(t, [[0, 0], [0.18, 0.13], [end - 0.16, 0.11], [end + 0.14, 0]]), ears: 0.30 * along(t, [[0, 0], [0.16, 1], [end - 0.12, 1], [end + 0.15, 0]]) };
}

// She looks at you, says hello (SAYS seconds into it), and winks. long: how many seconds the hello takes, nought when she has said it here before.
export const SAYS = 0.56;
export function greet(t, long) { const p = quiet(), then = SAYS + long; p.wink = t > then + 0.54; p.nod[2] = along(t, [[then + 0.44, 0], [then + 0.62, 0.13], [then + 0.97, 0.13], [then + 1.37, 0]]); p.over = t > then + 1.92; return p; }

// Licks a paw, rubs it over her face, licks again, puts it down and looks up.
// Her toes point ahead while she stands on them. Off the ground they straighten and go on where the paw points; without that one looks at a flat sole.
const LIFTED = -1.05;
// A paw in the plane of its leg, pointing at an angle: nought is ahead, a quarter turn below that is down.
const hang = (angle) => ({ way: [Math.cos(angle), Math.sin(angle), 0], back: [-Math.sin(angle), Math.cos(angle), 0] });
// A cat licks about 1.4 times a second when it grooms (Noel and Hu 2018).
const LICK = 0.62, LICKS = 0.42, UP = LICKS + LICK * 4, RUBS = UP + 0.36, RUB = 0.76, DOWN = RUBS + RUB * 2, AGAIN = DOWN + 0.32, END = AGAIN + LICK * 2 + 0.50, licking = (t, from, to) => (t > from && t < to ? ((t - from) / LICK) % 1 : -1);
export function wash(t) {
  const p = quiet(); p.own = along(t, [[0, 0], [0.30, 1], [END - 0.45, 1], [END - 0.05, 0]]); const share = along(t, [[0, 0], [0.36, 1], [END - 0.50, 1], [END - 0.08, 0]]), wipe = along(t, [[UP, 0], [RUBS, 1], [DOWN, 1], [DOWN + 0.28, 0]]), rub = -wipe * Math.cos(clamp((t - RUBS) / RUB, 0, 2) * Math.PI * 2);          // twice over her face: -1 up at the ear, 1 down on the cheek
  const k = Math.max(licking(t, LICKS, UP), licking(t, AGAIN, AGAIN + LICK * 2)), stroke = k < 0 ? 0 : Math.sin(Math.PI * k) ** 1.5; p.tongue = k < 0 ? 0 : soft(k / 0.22) * soft((0.80 - k) / 0.22);
  // The paw goes on where the forearm points, with a soft bend and its back to us, and never folds. While she licks it lies across under her chin; then the forearm stands up beside her face
  // and the paw rubs from her ear down over her eye to her cheek, her head pushing against it.
  const low = 0.5 * wipe + 0.5 * rub; p.paw = { x: 0.535, y: 0.735 + 0.016 * stroke, way: [0.42, 0.40, 0.70], back: [0.62, 0.25, -0.52], round: 0.13, toe: LIFTED, press: wipe, twist: 1.5, on: { at: [mix(398, 436, low), mix(452, 384, low), mix(58, 36, low)], way: [mix(0.10, 0.34, low), mix(0.86, 0.52, low), mix(0.50, 0.78, low)], back: [0.74, 0.12, -0.60] }, share };
  p.head = [mix(-0.10, -0.42, wipe), mix(-0.52, -0.50, wipe) - 0.18 * rub, mix(0.05, 0.36, wipe) + 0.12 * rub]; p.nod = [0, 0.13 * stroke - 0.05, 0]; p.lids = along(t, [[0.10, 1], [0.34, 0], [END - 0.42, 0], [END - 0.26, 1]]); p.ears = [0.12 + 0.85 * wipe * low, 0.12]; p.jaw = 0.16 * p.tongue; p.over = t > END + 2.6; return p;
}

// Bats at a place in front of her: cocks the paw, strikes, a few times, then puts it down. at: the place, in her own measure: ahead, up, and out from her middle on the side of that paw.
const STRIKE = 0.42, REST = { x: 0.24, y: 0.02, out: 0.086 };
export function bat(t, at, times) {
  const p = quiet(), end = 0.24 + times * STRIKE, n = Math.min(times - 1, Math.floor((t - 0.24) / STRIKE)), u = t < 0.24 ? -1 : (t - 0.24) / STRIKE - n, hit = u < 0 || t > end ? 0 : along(u, [[0, 0], [0.24, 1], [0.36, 1], [0.78, 0]]), up = along(t, [[0, 0], [0.22, 1], [end, 1], [end + 0.30, 0]]);
  const to = (name, share, more) => mix(mix(REST[name], mix(REST[name], at[name], share) + more, up), at[name], hit), limp = hang(-1.36 - 0.75 * up), far = Math.hypot(at.x - 0.14, at.y - 0.98, at.out - 0.11) || 1, aim = [(at.x - 0.14) / far, (at.y - 0.98) / far - 0.25, -(at.out - 0.11) / far];          // cocked, the paw hangs from its wrist; striking, it points where the leg points
  p.paw = { x: to("x", 0.62, 0), y: to("y", 0.6, 0.17), out: to("out", 0.55, 0), way: limp.way.map((v, i) => mix(v, aim[i], hit)), back: [mix(limp.back[0], 0.35, hit), mix(limp.back[1], 1, hit), 0], toe: mix(LIFTED * up, -0.55, hit), share: along(t, [[0, 0], [0.12, 1], [end + 0.12, 1], [end + 0.34, 0]]) };
  p.lean = 0.10 * up + 0.05 * hit; p.nod = [0, -0.05 * hit, 0]; p.ears = [-0.22, -0.22]; p.lash = 0.7; p.hit = hit > 0.9 && u < 0.4 ? n : -1; p.over = t > end + 0.4; return p;
}

// She has had enough of being poked: ears flat, a paw up on one side with her arm bent, and one slap across what pokes her, fastest where it lands (LANDS seconds into it). Then she watches it go, looks at you and shuts her eyes for a moment.
// at: where it is, from: her shoulder on that side, both in her own measure: ahead, up, and out from her middle on the side of that paw. wind: the way her paw goes to get a swing, ahead and out,
// a length of one: to the side when she faces you, ahead when you see her from the side, so that the swing is always seen.
export const LANDS = 0.24;
export function smack(t, at, from, wind) {
  const p = quiet(), sweep = along(t, [[LANDS - 0.10, -1], [LANDS + 0.10, 1]]), out = Math.max(0, -sweep), in_ = Math.max(0, sweep), cross = along(t, [[0, 0], [0.09, 1], [0.95, 1], [1.6, 0]]), [far, aside_] = wind, x = mix(at.x, from.x + 0.17 + 0.37 * Math.max(0, far), out) - 0.20 * far * in_, y = Math.max(0.12, mix(at.y, from.y + 0.22, out) - 0.42 * in_), aside = mix(at.out, from.out + 0.05 + 0.25 * aside_, out) - 0.20 * aside_ * in_;
  const way = [x - from.x, y - from.y, from.out - aside], long = Math.hypot(...way) || 1; for (let i = 0; i < 3; i += 1) way[i] /= long; way[0] -= 0.5 * sweep * far; way[2] += 0.5 * sweep * aside_; const PALM = 0.11;          // the wrist stays behind, the paw is what lands
  p.paw = { free: true, x: x - PALM * way[0], y: y - PALM * way[1], out: aside + PALM * way[2], way, back: [0.2 + 0.8 * far, 0.40, -0.9 * aside_], toe: -0.35, share: along(t, [[0, 0], [0.13, 1], [0.34, 1], [0.74, 0]]) };
  p.ears = [0.62 * cross, 0.62 * cross]; p.fold = 0.75 * cross; p.lash = along(t, [[0, 0], [0.2, 1], [1.9, 1], [2.6, 0]]); p.lean = 0.10 * along(t, [[0.05, 0], [LANDS, 1], [0.5, 0]]); p.nod = [0, -0.07 * along(t, [[0, 0], [0.12, 1], [0.5, 0]]), 0];
  p.hit = t >= LANDS; p.done = t > 2.0; p.over = t > 3.2; return p;
}

// Low behind something that moves: still, still, a wiggle, a start that comes to nothing, and still again.
export function stalk(t) {
  const p = quiet(), u = t % 7.4; p.sink = 0.72 * soft(t / 0.9); p.ears = [-0.28, -0.28]; p.wiggle = along(u, [[2.6, 0], [3.1, 1], [4.0, 1], [4.15, 0]]) * Math.sin(u * 2 * Math.PI * 4.2); p.lash = along(u, [[1.2, 0.35], [2.6, 1], [4.1, 1], [5.2, 0.35]]); p.lean = along(u, [[4.12, 0], [4.26, 0.26], [4.44, 0.20], [4.95, 0]]); p.still = true; return p;
}

// Asleep: her chin on the ground, her face to the room, slow deep breaths, an ear that hears something. toward: how far she would have to turn her head to face the visitor.
export function sleep(t, toward) {
  const p = quiet(); p.own = along(t, [[0, 0], [1.5, 1]]); p.head = [clamp(toward * 0.72, -0.85, 0.85), -0.04, 0.16 * Math.sign(toward)]; p.sink = along(t, [[0.25, 0], [1.9, 1]]); p.lids = along(t, [[0.10, 1], [0.42, 0], [0.62, 0], [0.86, 0.85], [1.02, 0.85], [1.34, 0]]); p.breath = 1.9; p.asleep = true; const u = t % 6.3; p.ears = [0.16, 0.16 - 0.5 * along(u, [[3.0, 0], [3.08, 1], [3.16, 0.2], [3.24, 0.9], [3.42, 0]])]; return p;
}

// A hand on her: she shuts her eyes and pushes up into it, and goes with it from side to side, her face still turned to you. After five seconds of that she purrs. hand: where it is from the middle of her head,
// sideways and up; yaw: how her head was turned when it came.
const PLEASED = 5;
export function stroked(t, hand, yaw) { const p = quiet(), on = soft(t / 0.28); p.own = on; p.head = [yaw * 0.86 + clamp(-hand.side * 0.9, -0.22, 0.22), 0.22 + clamp(hand.up * 0.6, -0.1, 0.12), clamp(hand.side * 1.9, -0.36, 0.36)]; p.lids = 1 - soft(t / 0.22); p.ears = [0.34 * on, 0.34 * on]; p.fold = 0.25 * on; p.purr = soft((t - PLEASED) / 1.2); return p; }
