// ABOUTME: The mouse and Cassie's hunt for it: when it comes out of its hole, where it goes, what it notices and when it runs; how she creeps up on it, leaps at it, and holds it under her forepaws for two seconds. It is never hurt and never carried.
// ABOUTME: It runs on the net of trails.js, scurry.js moves its legs, mouse.js draws it. How she walks and leaps is up to roam.js and leap.js, which are only told.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { quiet } from "../acts.js";
import { lightAlong } from "../lit.js";
import { clamp, mix, soft, wrap } from "../way.js";
import { scurrier } from "./scurry.js";
import { DEEP, trailNet } from "./trails.js";

// Seconds: until it comes out for the first time after she has come down to where it lives, and between two times; how long she holds it.
const FIRST = [12, 22], AGAIN = [50, 100], HOLDS = 2;
// Metres: how far from her it comes out; from how far off she watches it, and creeps; how far she leaps at it, running a little further, and from how far off she tries; how far from between her forepaws it may be when she lands and still be caught.
const COMES = [2.4, 8.0], WATCHES = 6, CREEPS = 2.9, LEAPS = 1.85, RUNNING = 0.55, TRIES = 2.5, CATCHES = 0.28, AHEAD = 0.11;
// How it takes fright: as a number from 0 (it has noticed nothing) over WARY (it sits up and looks at her) to 1 (it runs).
const WARY = 0.5, NOTICES = 4.0, CALMS = 0.40, EYES = { up: 1.5, stands: 0.9, sits: 0.6, sniffs: 0.3 };
// How long it runs before her: metres of trail to the hole it makes for. It dodges when she is so near behind it, and cannot do it again for so many seconds: who leaps right after that has it, and whoever has got close behind it has a good chance. STEPS_ASIDE, SIDEWAYS: how far that takes it, and how fast it gets beside its trail or back onto it (m/s). LONGEST: after so many seconds the next hole will do.
const RUNS = [10, 21], [NEAR, TIRED] = [0.80, 1.3], STEPS_ASIDE = 0.28, SIDEWAYS = 2.8, LONGEST = 8;
const { hypot: hyp } = Math, some = (a, b) => a + (b - a) * Math.random();

// table: trails.json. mouse: from mouse.js. ahead: which way the camera looks. holds: is told true when she has it, and false when she has let it go. squeaks: is told where it squeaks, and how often.
export function hunter({ walker, solid, table, mouse, shared, probes, around, lampOf, night, ahead, holds, lampsAt, squeaks = () => {} }) {
  const { me, told, leaps } = walker, net = trailNet(table, solid), floorAt = (x, y, z) => solid.floor(x, y + 0.06, z, 0.4) ?? y, legs = scurrier(mouse, floorAt), it = legs.me, v3 = () => new THREE.Vector3(), eyes = v3(), spot = v3(), faced = v3(), here = { x: 0, y: 0, z: 0, turn: 0 }, soon = { ...here }, paws = [0, 1].map(() => ({ at: v3(), share: 0, fold: 0, toe: 0, steep: 0, flat: true })), rears = { up: 0, paws };
  // seen: she can see it. ready: from where she stands a leap would reach it.
  // state: away, peeks (its nose is out of the hole), goes (about its business), flees, pinned, slips (it has got free and is off). way, s: the way it is on and how far along it is. drift: how far beside that it is; aside: how far to its right it means to be.
  let state = "away", way = null, s = 0, since = 0, wait = some(...FIRST), clock = 0, fear = 0, seen = false, ready = false, looked = 0, stop = 0, goal = 0, wants = 0, aside = 0, dodged = -9, brakes = 0, lost = 0, replanned = 0, creeps = 0, still = 0, asked = 0, leap = null, caught = 0; const drift = [0, 0];

  // How far it is from her shoulders, and how far off the way she faces.
  const apart = { d: 99, off: 0, dy: 0 }; function measures() { const [x, y, z] = me.chest.at, dx = it.at.x - x, dz = it.at.z - z; apart.d = hyp(dx, dz); apart.off = Math.abs(wrap(Math.atan2(-dz, dx) - me.turn)); apart.dy = it.at.y - y; }
  const level = () => Math.abs(apart.dy) < 0.4;
  // Whether she sees it, from her shoulders or from her head, past whatever thin thing stands between: the leg of a chair hides no mouse.
  function visible() { const [x, y, z] = me.chest.at, c = Math.cos(me.turn), n = -Math.sin(me.turn), dx = it.at.x - x, dz = it.at.z - z, l = hyp(dx, dz) || 1; return [[0, 0.24], [0.14, 0.42]].some(([on, up]) => [0, 0.06, -0.06].some((by) => solid.sees(x + c * on, y + up, z + n * on, it.at.x - (dz / l) * by, it.at.y + 0.08, it.at.z + (dx / l) * by))); }

  // ---- out of its hole and back -------------------------------------------------------------------------------------------------------------
  // A hole near her, rather one she sees and before her than behind her, and from there a way to another one that leads past her at a distance where a cat cannot help it.
  let only = null; function comesOut() {
    const [cx, cy, cz] = me.at, [lx, , lz] = ahead(), list = []; for (const h of net.holes) { if (only !== null && h.number !== only) continue; const dx = h.x - cx, dz = h.z - cz, d = hyp(dx, dz); if (d < COMES[0] || d > COMES[1] || Math.abs(h.y - cy) > 0.7) continue; const open = solid.sees(cx, cy + 0.4, cz, h.x + h.dx * 0.14, h.y + 0.07, h.z + h.dz * 0.14); list.push([d * 0.5 + (open ? 0 : 5) - (1.6 * (dx * lx + dz * lz)) / d + some(0, 1.5), h]); }
    list.sort((a, b) => a[0] - b[0]); for (const [, h] of list.slice(0, 4)) {
      const tree = net.spread({ hole: h.number }); let best = null, least = Infinity; for (const g of net.holes) { const far = tree.cost[g.number]; if (g === h || !(far > 2.2 && far < 15)) continue; const w = net.route(tree, g.number); let near = 99; for (let i = 0; i < w.many; i += 2) near = Math.min(near, hyp(w.at[i * 3] - cx, w.at[i * 3 + 2] - cz)); const cost = Math.abs(near - 1.9) + (far < 4 ? 0.8 : 0) + some(0, 0.7); if (cost < least && !net.blocked(w)) { least = cost; best = w; } }
      if (!best) continue; way = best; s = DEEP - 0.42; const at = net.place(way, s, here); legs.place(at.x, at.y, at.z, at.turn); it.pose = "stands"; drift.fill(0); aside = fear = 0; goal = DEEP - 0.055; wants = 0.5; stop = some(0.7, 1.4); bolted = 0; seen = false; looked = 0; measures(); enters("peeks"); return true;
    } return false;
  }
  // It squeaks when it takes fright, dodges her, is caught and gets free, and never twice in one breath.
  const BREATH = 0.6; let said = -9; function says(many) { if (clock - said < BREATH) return; said = clock; squeaks(it.at, many); }
  function enters(name) { if (state !== name) since = 0; state = name; }
  function away(next = AGAIN) { enters("away"); way = null; fear = 0; leap = null; wait = some(...next); mouse.group.visible = false; }

  // ---- running for its life -----------------------------------------------------------------------------------------------------------------
  // Every trail that leads close past her counts as longer than it is.
  const past = (x, z) => ({ at, many }) => { let near = 9; for (let i = 0; i < many; i += 2) near = Math.min(near, hyp(at[i * 3] - x, at[i * 3 + 2] - z)); return near < 1.4 ? (1.4 - near) * 16 : 0; };
  // How often whoever runs so far behind it (BEHIND) loses sight of it on that way: at every corner, every door, and wherever something stands between.
  const BEHIND = 2.2; function hides({ at, far, many, long }, from) { let [x, y, z] = from, lost_ = 0, on = 1.1; for (let i = 0; i < many && far[i] < long - DEEP; i += 1) { if (far[i] < on) continue; const [px, py, pz] = [at[i * 3], at[i * 3 + 1], at[i * 3 + 2]]; if (!solid.sees(x, y + 0.45, z, px, py + 0.08, pz)) lost_ += 1; [x, y, z] = [px, py, pz]; on = far[i] + BEHIND; } return lost_; }
  // quick: straight into the next hole. Otherwise it leads her a dance: a long way, if there is one, on which she keeps it in sight. Round the next corner and through a door it would be gone, and that would be the end of it for whoever plays.
  function flees(quick = false, name = "flees") {
    // Half out of its hole it comes out first, and half in it is gone anyway.
    if (state !== "pinned" && way) { if (way.from !== undefined && s < DEEP + 0.25) { goal = way.long; wants = 3.6; stop = 0; fear = 1.2; enters("goes"); return; } if (s > way.long - DEEP - 0.12) return; }
    const [cx, , cz] = me.chest.at, from = net.nearest(it.at.x, it.at.y, it.at.z), tree = net.spread(from, past(cx, cz)), [low, high] = quick ? [0.6, 9] : RUNS; let best = null, least = Infinity;
    const ways = net.holes.filter((g) => tree.cost[g.number] < 70).map((g) => { const w = net.route(tree, g.number), far = w.long - DEEP, i = Math.max(1, w.far.findIndex((v) => v >= 0.25)), into = Math.cos(Math.atan2(w.at[2] - w.at[i * 3 + 2], w.at[i * 3] - w.at[0]) - Math.atan2(it.at.z - cz, cx - it.at.x)); return [(tree.cost[g.number] - far) * 0.12 + (into > 0.3 ? 1.6 : 0) + (quick ? far * 0.35 : Math.abs(far - (low + high) / 2) / 6 + some(0, 0.8)) + (far < low ? 2 + (low - far) * 0.4 : far > high ? 1.5 : 0), w]; });
    // Whether it can be seen on it is asked last, and only of those that may still be the best.
    for (const [first, w] of ways.sort((a, b) => a[0] - b[0])) { if (first >= least) break; const dear = first + (quick ? 0 : hides(w, me.chest.at) * 0.9); if (dear < least && !net.blocked(w)) { least = dear; best = w; } }
    if (!best) { if (state !== "pinned") return; best = net.route(net.spread(from), net.holes.reduce((a, b) => (hyp(b.x - it.at.x, b.z - it.at.z) < hyp(a.x - it.at.x, a.z - it.at.z) ? b : a)).number); if (!best) { away(); return; } }
    takes(best); wants = 3.4; it.looks = 0; replanned = clock; if (state !== name) says(1); enters(name);
  }
  // It goes on along another way from where it is: whatever it is beside that way it makes up for little by little.
  function takes(next) { way = next; s = 0; const p = net.place(way, 0, here); drift[0] = it.at.x - p.x; drift[1] = it.at.z - p.z; aside = 0; }

  // ---- about its business -------------------------------------------------------------------------------------------------------------------
  // What it notices of her. Creeping she is hardly heard, and while it has its nose on the floor hardly seen; whoever stands still is nothing at all to it. Whoever runs is heard round a corner.
  function notices(dt) {
    if ((looked -= dt) < 0) { looked = 0.12; seen = level() && visible(); ready = seen && state === "goes" && s > DEEP + 0.08 && apart.d < LEAPS && apart.off < 0.6 && reaches([it.at.x, it.at.y, it.at.z]).free > apart.d - 0.10; }
    const { d } = apart, fast = me.doing === "walk" ? me.speed : me.doing === "rest" ? 0 : 1.5, near = soft((3.4 - d) / 2.6), moves = fast < 0.06 ? 0.01 : creeps > 0.5 ? 0.30 : 0.75 + fast * 0.5, sharp = EYES[it.pose] * (it.speed > 0.4 ? 0.5 : 1); let rate = seen ? NOTICES * sharp * near * moves : 0;
    if (fast > 2.4 && level()) rate = Math.max(rate, 5 * soft((4.4 - d) / 2)); if (d < 0.40 && fast > 0.06 && level()) rate = 6; fear = clamp(fear + (rate > 0.06 ? rate : -CALMS) * dt, 0, 1.2);
  }
  // The next place on its way from there where it stops: in the open, if there is one not much further on. Under a shelf nobody gets at it.
  const clearing = (from) => { for (let at = from; at < Math.min(way.long - DEEP - 0.35, from + 4.5); at += 0.15) { const p = net.place(way, at, soon); if (solid.over(p.x, p.y + 0.06, p.z, 0.6) > 0.48) return at; } return from; };
  const POSES = [["sniffs", 0.48, 0.9, 1.9], ["up", 0.80, 0.8, 1.5], ["sits", 1, 0.8, 1.7]]; let busy = 0, bolted = 0;
  function rests_() { const r = Math.random(), [pose, , a, b] = it.pose === "sniffs" ? POSES[1] : POSES.find(([, p]) => r < p); it.pose = pose; stop = some(a, b); }
  function wanders(dt) {
    notices(dt); if (fear >= 1 && s > DEEP + 0.25) { flees(); return; }
    // Something is there: it sits up and looks at it, and does not go on until it is easy again.
    if (fear > WARY && it.speed < 0.3) { it.pose = "up"; stop = Math.max(stop, 0.5); it.looks = clamp(wrap(Math.atan2(it.at.z - me.chest.at[2], me.chest.at[0] - it.at.x) - it.turn), -1.3, 1.3) * 0.9; } else it.looks *= Math.exp(-dt * 6);
    if (stop > 0) { wants = 0; stop -= dt; if (stop > 0) return; if (creeps > 0.5 && busy < 6 && s > DEEP + 0.3) { busy += some(1, 1.6); rests_(); return; } busy = 0; if (net.blocked(way, s)) { flees(true); return; } it.pose = "stands"; const end = way.long - DEEP - 0.35, on = s + some(0.7, 2.1); goal = on > end - 0.4 ? way.long : clearing(on); wants = some(1.5, 2.7); return; }
    if (s >= goal - 0.02) { if (goal >= way.long) { away(); return; } rests_(); return; } if (goal - s < 0.16 && goal < way.long) wants = Math.max(0.35, (goal - s) * 9);
  }
  // Charged from far enough away it dashes out and runs, more often than not; from near by it is back in its hole.
  function peeks(dt) { notices(dt); if (fear > 0.8 && apart.d > 1.5 && !bolted) { bolted = 1; if (Math.random() < 0.7) { goal = way.long; wants = 3.6; stop = 0; enters("goes"); return; } } if (fear > 0.8 || (apart.d < 1.0 && me.speed > 0.1)) { goal = -1; wants = -1.4; if (s < 0.15) away([5, 12]); return; } if (s < goal) { wants = 0.55; return; } wants = 0; if ((stop -= dt) < 0) { stop = 0; busy = 0; goal = clearing(DEEP + some(0.5, 1.4)); wants = some(1.5, 2.4); enters("goes"); } }

  // ---- before her -----------------------------------------------------------------------------------------------------------------------------
  const RIGHT = (turn) => [Math.sin(turn), Math.cos(turn)], open = (dx, dz) => { const x = it.at.x + dx, z = it.at.z + dz, f = solid.floor(x, it.at.y + 0.08, z, 0.16); return f !== null && !solid.touches(x, f + 0.055, z, 0.042) && solid.sees(it.at.x, it.at.y + 0.05, it.at.z, x, f + 0.05, z); };
  // Half behind her or half gone it has lost her: then it makes for the nearest hole.
  function runs(dt) {
    const { d } = apart, gone = s > way.long - DEEP; if (s >= way.long - 0.02) { away(state === "slips" ? AGAIN : [30, 60]); return; } wants = 3.3 + 0.95 * soft((0.90 - d) / 0.6) - 0.85 * soft((d - 2.6) / 1.8);
    if (brakes > 0) { brakes -= dt; wants = 0.5; if (brakes <= 0) { flees(state === "slips" || since > LONGEST, state); return; } } if (gone) { aside = 0; return; }
    lost = d > 4.2 || me.speed < 0.6 ? lost + dt : 0; if (state === "flees" && clock - replanned > 0.6) { if ((lost > 1.3 || since > LONGEST) && way.long - s > 6) { lost = 0; flees(true); return; } // She has cut it off.
      const p = net.place(way, Math.min(way.long, s + 0.9), here), [cx, , cz] = me.chest.at; if ((hyp(p.x - cx, p.z - cz) < 0.55 && d < 1.6 && way.long - DEEP - s > 1.2 && level()) || net.blocked(way, s + 0.2)) { flees(since > LONGEST); return; } }
    if (state === "flees" && d < NEAR && clock - dodged > TIRED + 0.2 && me.speed > 2 && it.speed > 2 && level()) { const [rx, rz] = RIGHT(it.turn), first = Math.random() < 0.5 ? 1 : -1, to = [first, -first].find((q) => open(rx * STEPS_ASIDE * q, rz * STEPS_ASIDE * q)); dodged = clock; if (to) aside = STEPS_ASIDE * to; else wants = 4.6; } if (clock - dodged > 0.42) aside = 0;
  }

  // ---- under her paws ---------------------------------------------------------------------------------------------------------------------------
  // Whether the mouse is what she would leap at now: not too far before her, or below her: from a bench or a crate she comes down on it as well.
  const would = () => !["away", "pinned", "slips"].includes(state) && ["walk", "rest", "rise"].includes(me.doing) && apart.d <= TRIES && apart.off <= 1.0 && apart.dy <= 0.25 && apart.dy >= -1.1;
  // Space: true if she goes for it. Sitting, she gets up first. With something right before her nose it is a jump like any other.
  function leapsAt() { measures(); if (!would() || reaches([it.at.x, it.at.y, it.at.z]).free < Math.min(0.16, apart.d - 0.10)) return false; asked = 0.6; return true; }
  // Where it will be so many seconds from now, if nothing disturbs it.
  function willBe(left, fast = Math.max(0, it.speed)) { if (!way || state === "pinned") return [it.at.x, it.at.y, it.at.z]; const p = net.place(way, Math.min(way.long - DEEP, s + (leap?.goes === 0 ? Math.min(fast * left, (fast * fast) / 68) : fast * left)), here), k = Math.max(0, 1 - (SIDEWAYS * left) / Math.max(0.01, hyp(...drift))); return [p.x + drift[0] * k, p.y, p.z + drift[1] * k]; }
  // Whether it gets away is settled as she goes off: one that has noticed nothing does not and stays where it is (goes: 0), one that is wary may, and one that runs does the more surely the further she is behind it (ESCAPES), less so when it has only just dodged. If it does not it falters, so that she comes down on it. If it does she comes down where it would have been,
  // or as far that way as she gets: something may stand between them, or it is in the mouth of its hole.
  const [TAKES, ESCAPES] = [0.5, [0.15, 0.95]];          // seconds from there until her forepaws are down, when she runs; metres: from so far behind it never gets away, and from so much further always
  // How far she gets towards a place if she leaps from where she stands: what is between stops her, and under a bench there is no room for a leap.
  function reaches(to) {
    const [x, y, z] = me.chest.at, dx = to[0] - x, dz = to[2] - z, far = hyp(dx, dz) || 1e-3, [c, n] = [dx / far, dz / far], clear = visible() ? far : Math.min(...[-0.07, 0.07].map((by) => solid.ray(x - n * by, y + 0.16, z + c * by, c, 0, n, far)?.t ?? far)) - 0.08;
    let room = far; for (let d = 0.1; d < room; d += 0.1) if (solid.over(x + c * d, y + 0.12, z + n * d, 0.42) < 0.36) room = Math.max(0, d - 0.12); return { far, at: [c, n], free: Math.min(clear, room) };
  }
  function goesOff() {
    const [x, y, z] = me.chest.at, chase = state === "flees", hole = way.from !== undefined && s < DEEP + 0.08 ? net.holes[way.from] : s > way.long - DEEP - 0.08 ? net.holes[way.hole] : null, most = LEAPS + (me.speed > 2.5 ? RUNNING : 0);
    let escapes = Boolean(hole) || (chase ? Math.random() < soft((apart.d * (clock - dodged < TIRED ? 0.6 : 1) - ESCAPES[0]) / ESCAPES[1]) : fear > WARY && Math.random() < (fear - 0.30) * 1.25); const falters = !chase ? 0 : escapes ? it.speed : clamp((most - 0.1 - apart.d) / TAKES, 0.6, it.speed);
    leap = { goes: falters }; const to = hole ? [hole.x + hole.dx * 0.26, it.at.y, hole.z + hole.dz * 0.26] : willBe(chase ? TAKES : 0.1, falters), { far, at: [c, n], free } = reaches(to), reach = Math.min(free, most), short = reach < far - 0.10;
    if (hole) { fear = 1.2; bolted = 1; } if (reach < 0.16 && short) { leap = null; return; } escapes ||= short;
    leap = { escapes, goes: falters, reacts: escapes ? some(0.10, 0.20) : Infinity, aims: escapes ? [x + c * reach, to[1], z + n * reach] : null, done: false }; leaps.pounce((left) => leap?.aims ?? willBe(left), AHEAD, !escapes);
  }
  function pins() {
    enters("pinned"); said = -9; says(2); caught += 1; wants = 0; it.speed = 0; it.pose = "pinned"; it.looks = it.nods = it.tilts = 0; leap = null; holds(true);
  }
  function lets() { holds(false); told.stalks = 0; dodged = clock; flees(true, "slips"); it.pose = "stands"; wants = 3.9; }
  // Both forepaws on its back, one behind the other, each on her own side of it.
  function paw(dt) {
    const on = state === "pinned" ? soft(since / 0.10) : Math.max(0, paws[0].share - dt / 0.16); for (const p of paws) p.share = on; me.leans = Math.max(0, 0.7 * on); if (state !== "pinned") return; const c = Math.cos(it.turn), n = -Math.sin(it.turn), [rx, rz] = RIGHT(me.turn), over = it.at.y + mix(0.075, 0.056, soft(since / 0.12)) + 0.004 * Math.sin(since * 31); const ends = [0.034, -0.040].map((k) => [it.at.x + c * k, it.at.z + n * k]).sort((a, b) => (b[0] - a[0]) * rx + (b[1] - a[1]) * rz); ends.forEach(([x, z], i) => { const out = i ? -0.016 : 0.016; paws[i].at.set(x + rx * out, over, z + rz * out); });
  }

  // ---- once a picture, before she moves ------------------------------------------------------------------------------------------------------
  // other: somebody wants something else of her than what she is doing.
  function update(dt, other) {
    clock += dt; since += dt; net.ticks(dt); if (state === "away") { creeps = Math.max(0, creeps - dt * 4); told.stalks = creeps; paw(dt); const ground = me.at[1] < 0.8 && ["walk", "rest"].includes(me.doing); if (ground) wait -= dt * (me.doing === "rest" ? 1.6 : 1); if (wait < 0 && !comesOut()) wait = 2.5; return; }
    measures(); const { d, off } = apart;
    // The leap that has been asked for, as soon as she stands; and what has come of it, as soon as her forepaws are down.
    if (asked > 0) { asked -= dt; if (me.doing === "walk" && me.landed > 0.06) { asked = 0; goesOff(); } else if (me.doing === "rest" || me.doing === "rise") { told.errand = true; told.much = 0.06; told.way = Math.atan2(me.chest.at[2] - it.at.z, it.at.x - me.chest.at[0]); } }
    if (leap) { if ((leap.reacts -= dt) < 0 && !leap.fled) { leap.fled = true; if (state === "flees") { brakes = 0.34; dodged = clock; says(1); } else if (state === "goes") { flees(); wants = 4.2; } } if (me.jump?.pins && me.doing === "land" && !leap.done) { leap.done = true; const [x, , z] = me.chest.at, c = Math.cos(me.turn), n = -Math.sin(me.turn), miss = hyp(it.at.x - x - c * AHEAD, it.at.z - z - n * AHEAD); if (miss < CATCHES && Math.abs(apart.dy) < 0.2 && !leap.escapes) pins(); else { leap = null; if (state === "goes") flees(); } } else if (!me.jump?.pins && me.doing === "walk" && me.landed > 0.05) leap = null; }

    if (leap && !leap.escapes && !leap.done && state !== "pinned") { wants = leap.goes; if (!leap.goes) it.pose = "stands"; } else if (state === "goes") wanders(dt); else if (state === "peeks") peeks(dt); else if (state === "flees" || state === "slips") runs(dt); if (state === "away") { it.speed = 0; return; }
    if (state === "pinned") { told.much = 0; told.jumps = told.runs = false; told.stalks = creeps = 0.4; const k = 1 - Math.exp(-dt * 22), c = Math.cos(me.turn), n = -Math.sin(me.turn), dx = me.chest.at[0] + c * AHEAD - it.at.x, dz = me.chest.at[2] + n * AHEAD - it.at.z, l = hyp(dx, dz); if (l > 0.07 && since < 0.3 && open((dx * k * (l - 0.07)) / l, (dz * k * (l - 0.07)) / l)) { it.at.x += (dx * k * (l - 0.07)) / l; it.at.z += (dz * k * (l - 0.07)) / l; } if (since > HOLDS || (other && since > 0.35) || !["walk", "land", "rest", "rise"].includes(me.doing)) lets(); }
    // She creeps when somebody walks her up to it and does not run: low, slowly, her belly near the floor.
    else { const hunts = ["goes", "peeks"].includes(state) && !told.runs && d < CREEPS && d > 0.3 && off < 1.25 && seen && level() && me.doing === "walk"; still = me.speed < 0.06 && told.much < 0.05 ? still + dt : 0; creeps = clamp(creeps + (hunts && still < 12 ? dt * 5 : -dt * 4)); told.stalks = creeps; }
    paw(dt); moves(dt);
  }
  // How much of how far it is beside its trail has room at a place of it, from all of that to nothing.
  const room = (p, x, z) => [1, 0.6, 0.3, 0].find((k) => !k || !solid.touches(p.x + x * k, p.y + 0.06, p.z + z * k, 0.040));
  // Whether there is room so far to the right of its trail, and ground, for as long as it takes to get back onto it: before the wall with its hole at the latest, and before a sharp bend, behind which its side would be ahead of it.
  // Where there is not, it steps aside less far, and no further again in the same dodge, or it would shiver at a kerb.
  function roomy(off) { const on = 0.06 + Math.max(it.speed, wants) * (Math.abs(off) / SIDEWAYS + 0.12); if (s + on > way.long - DEEP - 0.05) return false; for (let d = 0.04; d < on + 0.06; d += 0.06) { const p = net.place(way, s + d, soon), [x, z] = RIGHT(p.turn).map((v) => v * off); if (Math.abs(wrap(p.turn - here.turn)) > 0.6 || room(p, x, z) !== 1 || solid.crest(p.x + x, p.y + 0.08, p.z + z, 0.18) === null) return false; } return true; }
  function moves(dt) {
    if (state !== "pinned") {
      const quick = wants > it.speed ? 24 : 34; it.speed += clamp(wants - it.speed, -quick * dt, quick * dt); s = clamp(s + it.speed * dt, 0, way.long); const p = net.place(way, s, here), [rx, rz] = RIGHT(p.turn);
      while (aside && !roomy(aside)) aside = Math.abs(aside) > 0.1 ? aside * 0.7 : 0;
      if (aside || drift[0] || drift[1]) {
        const dx = rx * aside - drift[0], dz = rz * aside - drift[1], by = Math.min(1 - Math.exp(-dt * 16), (SIDEWAYS * dt) / Math.max(hyp(dx, dz), 1e-6)); drift[0] += dx * by; drift[1] += dz * by; if (hyp(...drift) < 0.002) drift.fill(0);
        // Whatever it touches there it brushes along. Only out of a wall it is back on its trail at once.
        const at = [p.x + drift[0], p.y + 0.06, p.z + drift[1]], pushed = solid.push(at, 0.040, null, true); if (pushed > 0.07) { const k = room(p, ...drift); drift[0] *= k; drift[1] *= k; } else if (pushed) { drift[0] = at[0] - p.x; drift[1] = at[2] - p.z; }
      }
      const x = p.x + drift[0], z = p.z + drift[1], dx = x - it.at.x, dz = z - it.at.z, l = hyp(dx, dz), faces = it.speed > 0.5 && l > 0.25 * it.speed * dt ? Math.atan2(-dz, dx) : p.turn, most = 17 * dt; it.turn = wrap(it.turn + clamp(wrap(faces - it.turn) * (1 - Math.exp(-dt * 26)), -most, most));
      // On the edge of a step, or beside its trail, the floor may be a little higher.
      const floor = solid.floor(x, p.y + 0.08, z, 0.2); it.at.set(x, Math.max(p.y, floor ?? p.y), z);
    }
    // At either end of its way the wall cuts it off: what is behind its face is in the hole.
    const { value: cut } = mouse.uniforms.uCut, h = !way || state === "pinned" ? null : way.from !== undefined && s < DEEP + 0.45 ? net.holes[way.from] : s > way.long - DEEP - 0.45 ? net.holes[way.hole] : null; if (h) cut.set(h.dx, 0, h.dz, -(h.dx * h.x + h.dz * h.z)); else cut.set(0, 0, 0, 1);
    legs.update(dt);
  }

  // ---- what others ask ------------------------------------------------------------------------------------------------------------------------
  const light = lightAlong(probes, around, (had) => (night ? Math.min(0.34, 0.16 + 1.3 * had) : 0.22), () => faced, lampOf(() => it.at)), own = Object.create(shared, { uCatKey: { value: { value: new THREE.Vector2() } } });
  // dots: how many of them a metre is that is one metre away.
  function shows(dt, camera, dots) { mouse.group.visible = state !== "away"; if (state === "away") return; faced.copy(camera.position).sub(it.at).normalize(); spot.copy(it.at).setY(it.at.y + 0.04); const { lamp, screen } = lampsAt(spot); light(spot, own, lamp, screen, dt, mouse.uniforms); mouse.thin(dots, camera.position.distanceTo(it.at)); }
  // What her eyes are on: the mouse, as long as she can see it and need not turn round for it.
  function prey(walking) { if (state === "away" || apart.d > WATCHES || apart.off > (walking ? 1.3 : 1.7)) return null; if (state !== "pinned" && !seen && !(state === "flees" || state === "slips")) return null; return eyes.copy(it.at).setY(it.at.y + 0.05); }
  // Her ears, her hips and the tip of her tail while she has her eyes on it: still, and as soon as a leap would reach it a wiggle.
  function act() { if (state === "away" || (creeps < 0.05 && state !== "pinned")) return null; const p = quiet(); p.ears = [-0.28 * creeps, -0.28 * creeps]; p.sink = 0.42 * creeps; p.lash = creeps * (still > 0.3 ? 1 : 0.4); if (state === "goes" && still > 0.35 && ready) p.wiggle = soft((still - 0.35) / 0.4) * Math.sin(clock * 2 * Math.PI * 4.2); return p; }
  // Something has made a noise: at a place, so loud.
  function hears(at, loud) { if (["goes", "peeks"].includes(state) && hyp(at.x - it.at.x, at.z - it.at.z) < 4) fear = Math.min(1.2, fear + loud); }
  function rests() { if (state === "pinned") holds(false); away(FIRST); net.opens(); creeps = asked = aside = 0; told.stalks = 0; me.leans = 0; for (const p of paws) p.share = 0; } rests(); caught = 0;
  return { update, shows, prey, act, hears, rests, leapsAt, net, it, get rears() { return paws[0].share > 0.001 ? rears : null; }, get busy() { return state === "pinned"; }, get state() { return state; }, get fear() { return fear; }, get creeps() { return creeps; }, get caught() { return caught; }, get apart() { return apart; }, get ready() { return ready; }, get would() { return would(); }, get way() { return way; }, get along() { return s; }, get leap() { return leap; }, visible,
    // For the tools: it comes out in so many seconds, and from this hole.
    soon(seconds = 0, hole = null) { if (state === "away") wait = seconds; only = hole; } };
}
