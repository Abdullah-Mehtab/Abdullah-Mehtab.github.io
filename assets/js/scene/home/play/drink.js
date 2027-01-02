// ABOUTME: Cassie drinks: she walks up to a bucket or a pan, bends down to the water and laps it with her tongue, looks up from it now and then, and licks her lips when she has had enough.
// ABOUTME: Where she goes is told to roam.js like somebody's keys, what her head and tongue do is an act like those of acts.js. Whoever presses a key has her back at once.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { clamp, soft, wrap } from "../way.js";
import { quiet } from "../acts.js";
import { along } from "../look.js";
import { JUMPS } from "./leap.js";
import { LONG, MIDDLE } from "./stride.js";

// A house cat laps 3.5 times a second, give or take 0.4. Her tongue is out for half of that: it touches the water after 75 ms and is in again 70 ms later, with 3 cm between its highest and its lowest place (Reis, Jung, Aristoff and Stocker, Science 2010).
const LAP = 1 / 3.5, TOUCHES = 0.075, IN = 0.145;
const [BENDS, LOOKS, RISES, LICKS] = [0.65, 0.9, 0.45, 0.62], BOUTS = [5, 5, 4];          // seconds: she bends down, looks up, stands up, licks her lips once; and how many laps she takes before each look
// When her tongue goes out each time, and how far she is bent down meanwhile, 0 to 1: up from the water between one bout and the next, and down again a moment before the first lap.
const LAPS = [], BENT = [[0, 0]]; let done = BENDS; for (const [i, laps] of BOUTS.entries()) { if (i) { BENT.push([done, 1], [done + LOOKS * 0.38, 0.12], [done + LOOKS * 0.55, 0.12]); done += LOOKS; } BENT.push([done - 0.15, 1]); for (let n = 0; n < laps; n += 1) LAPS.push(done + n * LAP); done += laps * LAP; } const DONE = done; BENT.push([DONE, 1], [DONE + RISES, 0]);
const LAPPED = [[0, 0], [TOUCHES, 1], [IN, 0]], LISTENS = [[[0.5, 0], [0.62, 1], [1.0, 1], [1.2, 0]], [[1.6, 0], [1.72, 1], [2.1, 1], [2.3, 0]]];          // how far her tongue is out, so long after it went out; and when each ear turns to the side, over and over, in 2.6 seconds
const STANDS = 0.25, NEAR = 0.012, BEFORE = 0.09, TRIES = 2.6;          // how far her shoulders are from the middle of the water, how exactly, how far before that she turns to it, in metres, and how long she tries to walk there, in seconds
// Her neck and her head as two rods, measured on her bones in the way she stands: how high the first joint is over the floor, how long each is and how steep it lies; the second goes from there to the tip of her tongue when it is out.
const NECK = 0.342, RODS = [[0.1114, 0.645], [0.172, -0.325]], NOSE_DOWN = -0.7;

// How she has to hold herself so that the tip of her tongue just touches water that stands so high over the floor. rises: how much higher her forepaws stand than her hind ones, on the slab of a pump for one. fore: how much lower her shoulders are; sink: how far her neck goes down, as in acts.js. To something low she goes down on her forelegs, at a bucket she stretches a little.
export function bent(over, rises) {
  const fore = clamp(0.142 - 0.68 * over, -0.02, 0.12), slope = Math.asin(clamp((rises - fore) / LONG, -1, 1)), [[neck, a], [head, b]] = RODS, high = (sink) => NECK - fore + neck * Math.sin(a + 0.3 * NOSE_DOWN - 1.36 * sink + 0.35 * slope) + head * Math.sin(b + NOSE_DOWN - 0.14 * sink + 0.175 * slope);
  let low = -0.3, top = 1.2; for (let i = 0; i < 20; i += 1) { const mid = (low + top) / 2; if (high(mid) > over) low = mid; else top = mid; } return { fore, sink: (low + top) / 2 };
}

// all: the house and the city, with the places where she can drink among their marks (drinks). Of each it makes a place as play.js has them, and drinks says how high the water stands over the floor there. begins: called when she has come to the water.
export function drinker({ me, told, spot, leaps }, all, sound, begins, size = 1) {          // size: of another cat than Cassie, who lives in a measure of its own (sized.js)
  const places = all.flatMap(({ table }) => table.marks).filter(({ what }) => what === "drinks").map(({ at, over }) => ({ says: "Drink", at: at.map((v) => v / size), near: 1.0, lifts: 0.34, drinks: over / size })), water = new THREE.Vector3(); let now = null;
  const far = () => Math.hypot(water.x - me.chest.at[0], water.z - me.chest.at[2]), faces = () => Math.atan2(me.at[2] - water.z, water.x - me.at[0]);
  function end() { now = null; me.atWater = told.errand = told.backs = false; if (me.watches === water) me.watches = null; }
  // Straight up to it from where she is, if there is room for her at the rim, or first round to the nearest side that has room. Then she turns to it and goes on until her shoulders are right before the rim, or steps back if she is too near.
  function begin({ at: [x, y, z], drinks: over }) {
    water.set(x, y, z); const from = faces(), beside = (turn, far) => spot(x - Math.cos(turn) * (far + LONG - MIDDLE), y - over, z + Math.sin(turn) * (far + LONG - MIDDLE), turn, 0); for (let k = 0; k < 16; k += 1) { const turn = from + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 8), to = beside(turn, STANDS + BEFORE), rim = beside(turn, STANDS); if (to && rim) { me.watches = water; now = { name: Math.abs(rim[1] - me.at[1]) > 0.2 ? "leaves" : k ? "comes" : "turns", t: 0, to, rim, turn, laps: 0 }; return; } }
  }
  // asked: somebody wants something else of her.
  function update(dt, asked) {
    if (!now) return; now.t += dt; if (asked || !["walk", "rest", "rise", ...(now.name === "hops" ? JUMPS : [])].includes(me.doing)) { end(); return; } told.runs = false; told.errand = true; told.backs = false; me.atWater = now.name !== "comes" && now.name !== "leaves"; const { t, to } = now;
    if (now.name === "drinks") { while (t >= LAPS[now.laps] + TOUCHES) { now.laps += 1; sound.lap(water); } me.watches = along(t, BENT) > 0.5 ? water : null; if (t > DONE + RISES + LICKS) end(); return; }
    // What holds her up on the way she gets over with one small hop. From the top of a wall she hops as well, once she is on her feet.
    if (now.name === "leaves" && me.doing !== "walk") { told.way = me.turn; told.much = 0.06; return; } if (now.name !== "hops" && (t > TRIES || now.name === "leaves")) { now.name = "hops"; leaps.hop(now.rim, now.turn); return; } if (JUMPS.includes(me.doing)) { me.duck = me.low = 0; return; }          // she comes down with her head up, over the rim and not against it
    const dx = to[0] - me.at[0], dz = to[2] - me.at[2], left = Math.hypot(dx, dz), haste = (m) => (m > 0.5 ? 0.7 : m > 0.2 ? 0.35 : m > 0 ? 0.15 : 0.06);
    if (now.name === "comes") { if (left > 0.10) { told.way = Math.atan2(-dz, dx); told.much = haste(left); return; } now.name = "turns"; }
    if (now.name === "turns") { const rest = Math.hypot(water.x - me.at[0], water.z - me.at[2]) - (STANDS + LONG - MIDDLE); if (Math.abs(wrap(faces() - me.turn)) > 0.06 || Math.abs(rest) > NEAR || me.doing !== "walk") { told.way = faces(); told.much = haste(rest - NEAR); told.backs = rest < -NEAR; return; } }
    if (me.speed > 0.03 || me.dipFore > 0.01) return;          // and she has caught herself after a hop
    if (far() > STANDS + 0.05) { end(); return; } Object.assign(now, { name: "drinks", t: 0 }); begins();
  }
  // What she does at this moment, for cat.js, or null when she does not drink. Her shoulders go down with her head, and stay nearly as low while she looks up. How she holds herself is worked out from where her paws are at this moment: coming down from a hop her hips still sink by a hand's breadth.
  function act() {
    if (now?.name !== "drinks") return null; const { t } = now, holds = bent(water.y - me.chest.at[1], me.chest.at[1] - me.hips.at[1]), p = quiet(), down = along(t, BENT), front = Math.max(down, 0.85 * soft(t / BENDS) * soft((DONE + RISES - t) / RISES)), lick = clamp((t - DONE - RISES) / LICKS);
    me.dipFore = holds.fore * front; p.own = Math.max(down, 0.02); p.head = [0, NOSE_DOWN, 0]; p.sink = holds.sink * down; p.tongue = Math.max(along(t - (LAPS.findLast((from) => t >= from) ?? DONE), LAPPED), Math.sin(Math.PI * lick) ** 1.5); p.jaw = 0.32 * p.tongue; p.nod[1] = 0.06 * Math.sin(Math.PI * lick);
    // Drinking she cannot look about, so one ear after the other turns to listen.
    p.ears = LISTENS.map((ear) => 0.10 + 0.34 * along(t % 2.6, ear) * down); return p;
  }
  return { places, begin, update, act, get busy() { return Boolean(now); } };
}
