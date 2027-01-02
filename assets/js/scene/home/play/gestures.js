// ABOUTME: What the other cats do with each other and Cassie never does by herself: wash somebody behind the ears and be washed, flick the tip of a tail that is being teased, smell at somebody who sleeps, duck when something crashes, wiggle before a leap.
// ABOUTME: Each only says where things should be at its moment, as in acts.js: gait.js moves the bones. Eyes are open or shut, never half.
import { quiet } from "../acts.js";
import { along } from "../look.js";
import { soft } from "../way.js";
import { lolls } from "./perches.js";

const LICK = 0.62;          // a cat licks about 1.4 times a second when it grooms (Noel and Hu 2018)

// Washes somebody: its face goes to the other one's head, and up it with every stroke.
export function licks(t, cat, other) { const p = quiet(), k = (t / LICK) % 1, on = soft(t / 0.4), stroke = Math.sin(Math.PI * k) ** 1.5; cat.looks = other.middle; p.tongue = on * soft(k / 0.22) * soft((0.80 - k) / 0.22); p.jaw = 0.16 * p.tongue; p.nod = [0, on * (0.16 * stroke - 0.10), 0.05 * on * Math.sin(t * 0.9)]; p.lean = 0.10 * on; p.lids = 1 - along(t, [[0.5, 0], [0.7, 1]]); p.ears = [0.14 * on, 0.14 * on]; return p; }
// Is washed: eyes shut, its head pushed up against the tongue.
export function enjoys(t) { const p = quiet(), on = soft(t / 0.5); p.own = 0.85 * on; p.head = [0.10 * Math.sin(t * 0.7), 0.14 + 0.05 * Math.sin(t * 1.5), 0.24 * Math.sin(t * 0.45)]; p.lids = 1 - along(t, [[0.2, 0], [0.45, 1]]); p.ears = [0.26 * on, 0.26 * on]; p.fold = 0.15 * on; p.purr = soft((t - 0.8) / 1); return p; }
// Somebody is at its tail: it goes on lying, but the tail does not.
export function flicks(t, pose) { const p = lolls(20, pose ?? "loaf"); p.lids = 1; p.asleep = false; p.own = 0; p.lash = along(t % 2.4, [[0, 0], [0.12, 1], [1.5, 1], [2.1, 0.2]]); p.ears = [0.3, 0.3]; return p; }
// Low, ears flat, eyes wide.
export function ducks(t) { const p = quiet(), on = soft(t / 0.15), calms = soft((t - 3) / 4); p.sink = 0.5 * on * (1 - 0.6 * calms); p.ears = [0.5 * on * (1 - calms), 0.5 * on * (1 - calms)]; p.fold = 0.55 * on * (1 - calms); p.breath = 1.5; return p; }
// Smells at somebody who lies there: its head goes down to the other one, in small nods.
export function sniffs(t) { const p = quiet(), on = along(t, [[0, 0], [0.35, 1], [1.2, 1], [1.5, 0]]); p.own = 0.8 * on; p.head = [0, -0.85 * on, 0]; p.nod = [0, on * (-0.30 + 0.035 * Math.sin(t * 2 * Math.PI * 3)), 0]; p.lean = 0.16 * on; p.ears = [-0.12 * on, -0.12 * on]; return p; }
export function wiggles(t) { const p = quiet(), on = soft(t / 0.2); p.sink = 0.42 * on; p.ears = [-0.28, -0.28]; p.lash = on; p.wiggle = on * Math.sin(t * 2 * Math.PI * 4.2); return p; }
