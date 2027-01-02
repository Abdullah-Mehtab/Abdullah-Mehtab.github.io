// ABOUTME: The small scenes the days of the four other cats are made of: walk somewhere, lie down, wash, drink, scratch, wait at a hole, tap at a jar. Each is a generator that is asked once a picture and told how many seconds have gone by, so one comes after the other like the lines of a story, and any of them can be broken off.
// ABOUTME: What they do with themselves is the same as Cassie's own (acts.js, perches.js). When which of them does what is decided in minds.js.
import { bat, quiet, sleep, stalk, wash } from "../acts.js";
import { along } from "../look.js";
import { clamp, wrap } from "../way.js";
import { SITS } from "./bodies.js";
import { lolls } from "./perches.js";
import { goesAlong, goesTo } from "./rounds.js";

const STRAIGHT = 9;          // so far it sees whether the way to somebody is free, in metres
const { hypot } = Math, some = (a, b) => a + (b - a) * Math.random();
export const flatBetween = (a, b) => hypot(a[0] - b[0], a[2] - b[2]), at = (cat) => [cat.spot.x, cat.spot.y, cat.spot.z], wayTo = ([x, , z], [tx, , tz]) => Math.atan2(z - tz, tx - x);

// cat: other.js. net: rounds.js. stays: tells of a place whether it may go there, or null. world: what there is besides (minds.js).
export function errandsOf(cat, net, stays, world) {
  const { me, told, size, walker } = cat, allowed = stays ? (k) => stays(...net.knots[k]) : null, jumps = () => !["walk", "rest", "rise"].includes(me.doing);

  function still() { told.much = 0; told.runs = false; told.errand = false; told.backs = false; told.stalks = 0; }
  // So many seconds, or until something is so. Tells whether it was.
  function* waits(seconds, until = null) { for (let t = 0; t < seconds; ) { if (until?.()) return true; t += yield; } return false; }
  // On its feet again, and down from whatever it lay on.
  // Who sits has its rump by its forepaws, and who stands does not. With somebody right before it, it gets up backwards, or its head would be in the other one's face.
  function* up(toward_ = null) {
    const c = Math.cos(me.turn), s = Math.sin(me.turn), close = me.seated > 0.5 && cat.others().some((balls) => balls.some(([x, y, z]) => { const dx = x - cat.spot.x, dz = z - cat.spot.z, on = dx * c - dz * s; return on > 0 && on < 0.62 * size && Math.abs(dx * s + dz * c) < 0.2 * size && Math.abs(y - cat.spot.y) < 0.6; })), [x0, y0, z0] = me.at, room = close && !cat.world.touches(x0 - c * 0.36, y0 + 0.28, z0 + s * 0.36, 0.09) && Math.abs((cat.world.floor(x0 - c * 0.36, y0 + 0.2, z0 + s * 0.36, 0.5) ?? 9) - y0) < 0.1; let back = 0;
    cat.acts(null); cat.looks = null; for (let t = 0; t < 6 && (me.doing !== "walk" || told.stays || me.seated > 0); ) {
      if (room && me.doing === "rise") { const to = 0.24 * (1 - me.seated), by = Math.max(0, to - back); back += by; for (const e of [me.hips, me.chest]) { e.at[0] -= c * by; e.at[2] += s * by; } } if (["rest", "rise"].includes(me.doing) || told.stays) { told.stays = null; told.errand = true; told.runs = false; told.way = toward_ ?? me.turn; told.much = 0.06; } else told.much = 0; t += yield; } still();
  }
  function* turns(turn, off = 0.25) { yield* up(); for (let t = 0; t < 1.6 && Math.abs(wrap(turn - me.turn)) > off; ) { told.errand = true; told.way = turn; told.much = 0.06; t += yield; } still(); }
  // Down from a bed or a counter on which it stands, towards the nearest place of the net: one hop, because nobody walks off an edge on an errand. Only to a floor that it sees from up there: that place may be under the bed.
  function* down() {
    for (let tries = 0; tries < 3; tries += 1) {
      const near = net.nearest(at(cat), allowed); if (!near || cat.spot.y - near.at[1] < 0.2) return; const way = wayTo(at(cat), near.at), [x, y, z] = near.at; yield* turns(way, 0.7); const far = flatBetween(at(cat), near.at), least = Math.max(0, 0.55 * size - far); let to = null;
      for (const more of [0, 0.15, 0.3, 0.5, 0.8]) { const on = least + more, spot = walker.spot((x + Math.cos(way) * on) / size, y / size, (z - Math.sin(way) * on) / size, way, 0.3); const deep = spot ? me.at[1] - spot[1] : 0; if (spot && cat.world.over(spot[0], spot[1] + 0.2, spot[2], deep) > deep - 0.02) { to = spot; break; } }
      if (!to || !cat.hops(to.map((v) => v * size), way)) { yield* waits(0.5); continue; } yield* waits(3, () => me.doing === "walk" && me.landed > 0.05 && me.landed < 2);
    }
  }
  // Goes backwards, its eyes where they were: for so long, or until it is so.
  function* backs(seconds, until = null) { still(); told.errand = true; told.backs = true; told.way = me.turn; told.much = 0.06; yield* waits(seconds, until); still(); }
  // Somebody is in its way: round him, on the side where he is not, or on the other one if there is a wall. To be asked after it has been told where to go. to: whom or what it wants to reach; who is there is not in the way.
  const BEFORE = 0.55; let rounds_ = { side: 0, t: 0 }; function passes(dt, to = null) {
    rounds_.t -= dt; if (told.much < 0.1 || told.backs) return; const { x, y, z } = cat.spot, c = Math.cos(told.way), s = Math.sin(told.way); let near = null; for (const balls of cat.others()) for (const [bx, by, bz, r] of balls) { const dx = bx - x, dz = bz - z, on = dx * c - dz * s, aside = dx * s + dz * c; if (on < 0 || on > BEFORE * size + r || Math.abs(aside) > r + 0.12 * size || Math.abs(by - y) > 0.5 || (to && hypot(bx - to[0], bz - to[2]) < 0.4) || (near && near.on < on)) continue; near = { on, aside }; }
    if (!near) return; if (rounds_.t < 0) { const side = near.aside < 0 ? -1 : 1, free = (k) => [0.25, 0.45].every((d) => !world.solid.touches(x + Math.cos(told.way + k * 1.1) * d, y + 0.3 * size, z - Math.sin(told.way + k * 1.1) * d, 0.09 * size)); rounds_.side = free(side) || !free(-side) ? side : -side; } rounds_.t = 0.5; told.way += rounds_.side * 1.1;
  }
  // Steers to a place that may move, once a picture: straight there if it sees it and the floor goes on, otherwise over the net. Tells how far it still is.
  function steerer() {
    let way = null, age = 9, looked = 0, straight = 0; const free = (to) => { const from = at(cat), d = flatBetween(from, to); if (d > STRAIGHT || Math.abs(to[1] - from[1]) > 0.3) return false; const dx = (to[0] - from[0]) / (d || 1), dz = (to[2] - from[2]) / (d || 1), w = 0.09 * size; if (![[0, 0.30], [w, 0.24], [-w, 0.24]].every(([aside, up]) => world.solid.sees(from[0] - dz * aside, from[1] + up * size, from[2] + dx * aside, to[0] - dz * aside, to[1] + up * size, to[2] + dx * aside))) return false; let y = from[1]; for (let s = 0.25; s < d; s += 0.25) { const f = world.solid.floor(from[0] + dx * s, y + 0.22 * size, from[2] + dz * s, 0.5 * size); if (f === null) return false; y = f; } return true; };
    let seen = false; return function steers(to, dt, pace, stops = 0) {
      if ((looked -= dt) <= 0) { looked = 0.12; seen = free(to); } age += dt; straight -= dt; if (seen || straight > 0) { if (seen) way = null; const left = goesTo(to, walker, size, pace, stops); passes(dt, to); return left; } if (!way || way.lost || age > 1.1) { const near = net.nearest(to, allowed); way = near ? net.route(at(cat), near, { allowed }) : null; age = 0; }
      // Where the net leads no nearer it goes straight on for a moment: whoever waited there for a better way would wait for ever.
      const left = way ? goesAlong(way, walker, size, dt, pace) : 0; if (left >= 0.1 * size) { passes(dt, to); return left + 0.5; } way = null; straight = 0.8; return goesTo(to, walker, size, pace, stops);
    };
  }
  // Along the net to one of its knots. Tells whether it got there. pace: how fast, or "runs". until: breaks it off.
  function* goes(goal, pace = 1, near = 0.14, until = null) {
    yield* up(); yield* down(); for (let tries = 0; tries < 4; tries += 1) {
      const way = net.route(at(cat), goal, { allowed }); if (!way) break; for (;;) { const dt = yield; if (until?.()) { still(); return false; } if (jumps()) { told.much = 0; continue; } const left = goesAlong(way, walker, size, dt, pace); if (left < near * size) { still(); return true; } if (way.lost) break; passes(dt); }
      // Something is in its way: round it, by another trail if there is one.
      net.shuts(at(cat)); yield* backs(0.5); yield* waits(0.2);
    } still(); return false;
  }
  // Straight to a place nearby that it sees: until it is so near (metres), and no longer than it should take.
  function* walks(to, pace = 1, stops = 0.06, seconds = 5) { yield* up(); let best = Infinity, held = 0; for (let t = 0; t < seconds; ) { const dt = yield; t += dt; if (jumps()) continue; const goal = typeof to === "function" ? to() : to; if (!goal) break; const left = goesTo(goal, walker, size, pace, stops); if (left < 0.05 * size) { still(); return true; } passes(dt, goal); held = left < best - 0.01 ? 0 : held + dt; best = Math.min(best, left); if (held > 0.9) break; } still(); return false; }
  // Lies or sits down at an exact spot, hopping up there from the floor before it. Tells whether it lies there.
  function* lies(spot, turn, pose, exact = true) { yield* up(); if (exact) yield* turns(wayTo(at(cat), spot), 0.5); if (!cat.settles(spot, turn, pose, exact)) return false; yield* waits(5, () => me.doing === "rest" && me.seated > 0.97); return me.doing === "rest" && (!spot || flatBetween(at(cat), spot) < 0.3); }
  // Sits down where it is, facing that way, or nearly that way if it would have a wall or somebody in its back otherwise.
  const fits = (turn) => SITS.every(([ahead, high, thick]) => !cat.world.touches(me.at[0] + Math.cos(turn) * ahead, me.at[1] + high, me.at[2] - Math.sin(turn) * ahead, thick * 0.8));
  function* sits(turn = me.turn, pose = "sit") { yield* up(); if (pose === "sit") turn = [0, 0.5, -0.5, 1, -1].map((off) => turn + off).find(fits) ?? me.turn; cat.settles(null, turn, pose, false); yield* waits(3, () => me.seated > 0.97); }

  // What it does there. It goes on until the time is over or something happens.
  const DOES = { ring: (t) => lolls(t, "ring"), flop: (t) => sleep(t, 0.4), loaf: (t) => lolls(t, "loaf"), neat: (t) => lolls(t, "neat"), edge: (t) => lolls(t, "edge"), lie: (t) => lolls(t, "loaf"), sit: () => quiet() };
  function* dozes(pose, seconds, until = null) { cat.acts(`doze ${pose}`, DOES[pose]); const broken = yield* waits(seconds, until); cat.acts(null); return broken; }
  function* washes(times = 1) { if (me.seated < 0.97 || cat.seat.pose !== "sit") yield* sits(); for (let n = 0; n < times; n += 1) { cat.paw = Math.random() < 0.5 ? 0 : 1; let over = false; cat.acts("wash", (t) => { const p = wash(t); over = p.over; return p; }); yield* waits(12, () => over); cat.acts(null); yield* waits(some(0.3, 0.8)); } }
  // Awake from a nap: shoulders down, hips up, and then it shakes itself awake with a step or two.
  function* stretches() { yield* up(); if (me.doing !== "walk") return; for (let t = 0; t < 2.3; ) { me.stretch = along(t, [[0, 0], [0.55, 1], [1.5, 1], [2.2, 0]]); cat.acts("stretch", (s) => { const p = quiet(), on = along(s, [[0, 0], [0.5, 1], [1.5, 1], [2.1, 0]]); p.own = 0.9 * on; p.head = [0, 0.34, 0]; p.lids = 1 - along(s, [[0.3, 0], [0.5, 1], [1.5, 1], [1.7, 0]]); p.ears = [0.22 * on, 0.22 * on]; p.jaw = 0.55 * along(s, [[0.5, 0], [0.8, 1], [1.25, 1], [1.5, 0]]); return p; }); t += yield; } me.stretch = 0; cat.acts(null); }
  function* drinks(place) { const { drinks: water } = cat, one = water.places.reduce((best, p) => (!best || hypot(p.at[0] * size - place.at[0], p.at[2] * size - place.at[2]) < hypot(best.at[0] * size - place.at[0], best.at[2] * size - place.at[2]) ? p : best), null); if (!one) return; water.begin(one); cat.acts("drink", () => water.act() ?? quiet()); for (let t = 0; t < 14 && water.busy; ) { const dt = yield; water.update(dt, false); t += dt; } cat.acts(null); still(); }
  function* scratches(place) { const one = cat.scratch.places.filter((p) => hypot(p.at[0] * size - place.at[0], p.at[2] * size - place.at[2]) < 0.9).sort((a, b) => hypot(a.from[0] - me.at[0], a.from[2] - me.at[2]) - hypot(b.from[0] - me.at[0], b.from[2] - me.at[2]))[0]; if (!one) return; cat.scratch.begin(one); cat.rears = cat.scratch; for (let t = 0; t < 12 && cat.scratch.busy; ) { const dt = yield; cat.scratch.update(dt, false); t += dt; } cat.rears = null; still(); }
  // Crouched before a hole of the mouse, its eyes on it, and now and then a wiggle.
  function* lurks(hole, seconds, until = null) { yield* turns(wayTo(at(cat), hole), 0.12); yield* lies(null, wayTo(at(cat), hole), "lie", false); cat.looks = world.point(hole[0], hole[1] + 0.05, hole[2]); cat.keen = true; cat.acts("stalk", stalk); const broken = yield* waits(seconds, until); cat.acts(null); cat.keen = false; cat.looks = null; return broken; }
  // Its paw at something, from where it stands: so many times, each a little after the last. where: in metres.
  function* taps(where, times, hit) { yield* up(); yield* turns(wayTo(at(cat), where()), 0.3); cat.swat.tap({ times, place: () => where().map((v) => v / size), hit }); yield* waits(3.5, () => !cat.swat.busy); }
  // The same sitting, as Cassie bats at what hangs before her: the place seen from its own middle.
  function* bats(where, times, hit) {
    const c = Math.cos(me.turn), s = Math.sin(me.turn), [x, y, z] = where(), dx = (x - cat.spot.x) / size, dz = (z - cat.spot.z) / size, unit = 0.38, ahead = (dx * c - dz * s) / unit, aside = (dx * s + dz * c) / unit, high = (y - cat.spot.y) / size / unit; cat.paw = aside > 0 ? 0 : 1; const goal = { x: clamp(ahead, 0.2, 0.78), y: clamp(high, 0.1, 0.9), out: Math.max(0.05, Math.abs(aside)) }; let over = false, last = -1;
    cat.acts("bat", (t) => { const p = bat(t, goal, times); if (p.hit >= 0 && p.hit !== last) { last = p.hit; hit(p.hit); } over = p.over; return p; }); yield* waits(1 + 0.5 * times, () => over); cat.acts(null);
  }
  // Looks at something, or at somebody, with its head a little to one side.
  function* wonders(where, seconds, tilt = 0.3) { cat.looks = where; cat.tilts = tilt; yield* waits(seconds); cat.tilts = undefined; cat.looks = null; }
  return { cat, net, allowed, steerer, waits, up, down, still, backs, turns, goes, walks, lies, sits, dozes, washes, stretches, drinks, scratches, lurks, taps, bats, wonders, jumps };
}

// Runs several of them at once, one for each cat, until all are done.
export function* together(...scenes) { const left = new Set(scenes); let dt = 0; for (const one of scenes) if (one.next(0).done) left.delete(one); try { while (left.size) { dt = yield; for (const one of [...left]) if (one.next(dt).done) left.delete(one); } } finally { for (const one of left) one.return(); } }
export { some };
