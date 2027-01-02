// ABOUTME: What the four other cats want. By themselves: the ginger tom is everywhere and into everything, the tabby sleeps, and the kittens do all things together, the gray one first and the white one after it. With Cassie: they greet her, answer her, play tag, run after her, lie down with her, and come when the bell rings. Nobody fights.
// ABOUTME: Each has a story that goes on (errands.js), and what happens about it may break that off and begin another one. Where they go is in haunts.js and rounds.js.
import { clamp, wrap } from "../way.js";
import { BESIDE } from "./cuddles.js";
import { PLACES, STAYS } from "./haunts.js";
import { ducks, enjoys, flicks, licks, sniffs, wiggles } from "./gestures.js";
import { at, errandsOf, flatBetween, some, together, wayTo } from "./errands.js";
import { goesTo, roundsNet } from "./rounds.js";

const { hypot } = Math, pick = (list) => list[Math.floor(Math.random() * list.length)];
// Metres: how near Cassie has to come to be greeted; how close two noses come, and how far one may be to the side of the other.
const GREETS = 1.55, NOSES = 0.03, NEARLY = 0.13;
// Seconds: until somebody is greeted again; how long the kittens run after her; how long a game of tag lasts, for how long he cannot be caught after his turn, and after how long he gives up chasing her; how long somebody stays at the bell.
const AGAIN = 50, FOLLOW = 30, TAG = 50, HEAD_START = 1.7, CHASE = 16, AT_BELL = [8, 14];
// Around the stone ring with the bell there are places for all of them. Nobody takes one where Cassie stands (ROOM, metres), or where somebody else is going to sit (APART); the white kitten sits down beside the gray one.
const AT_TREE = [[0.50, 0, -2.25], [0.40, 0, -1.45], [-0.25, 0, -1.00], [-0.95, 0, -0.85], [-1.65, 0, -0.95], [-2.25, 0, -1.50], [-2.45, 0, -2.35], [0.95, 0, -3.00]], ROOM = 0.80, APART = 0.62;
// Under the string bed in the yard, where nothing falls on anybody: the two places, and the way they look out.
const UNDER = { gray: [6.45, 0, -13.62], white: [6.78, 0, -13.52] }, OUT = -1.35;

// cats: other.js, by their names. world: rounds (rounds.json), her (Cassie's walker), hunt, things, answers, pigeons, head (the middle of Cassie's head), nose (tells where the nose of a cat is), point (a place as a vector), unseen (whether nobody would see somebody come there), camera (where one sees all this from), bell, tapped (hears that somebody has touched Cassie), meets (hears who stands nose to nose with her).
export function mindsOf(cats, world) {
  const { her, hunt } = world, hers = her.me, metres = ({ knots, lines, places }) => ({ net: roundsNet({ knots: knots.map((k) => k.map((v) => v / 1000)), lines }), places }), grown = metres(world.rounds.grown), small = metres(world.rounds.small); let clock = 0;
  const minds = Object.fromEntries(Object.entries(cats).map(([name, cat]) => { const kitten = name === "gray" || name === "white", { net, places } = kitten ? small : grown, letter = kitten ? "k" : name[0]; return [name, { name, cat, kitten, net, knots: places, places: PLACES[kitten ? "small" : "grown"].filter(({ who }) => who.includes(letter)), e: errandsOf(cat, net, STAYS[name], world), been: new Map(), lies: null, greeted: -99, pokes: 0, poked: -99, far: 99, off: 0 }]; }));
  const { ginger, tabby, gray, white } = minds, both = [gray, white];
  // Three stories: one each for the grown ones, and one for the two kittens together.
  const stories = { ginger: { who: [ginger], what: "", now: null }, tabby: { who: [tabby], what: "", now: null }, kittens: { who: both, what: "", now: null } }, storyOf = (m) => stories[m.kitten ? "kittens" : m.name];
  // Whatever they were at is dropped, and nothing of it is left. Who lies goes on lying until it gets up.
  function begins(story, what, scene) { story.now?.return(); for (const { cat, e } of story.who) { cat.acts(null); cat.looks = null; cat.tilts = undefined; cat.tail = 0; cat.keen = false; cat.hurry = 1; cat.ears = 0; cat.swat.end(); cat.drinks.update(0, true); cat.scratch.update(0, true); cat.rears = null; cat.me.stretch = 0; if (!cat.told.stays) e.still(); } story.what = what; story.now = scene; }

  // ---- Cassie, as they see her ------------------------------------------------------------------------------------------------------------------
  // trail: where she has walked, a point every hand's breadth. slow: for how long she has been going slowly or standing; fast: for how long she has been running.
  const she = { at: [0, 0, 0], slow: 0, fast: 0, still: 0, trail: [] }, chest = () => hers.chest.at;
  function sees(dt) {
    for (let i = 0; i < 3; i += 1) she.at[i] = hers.at[i]; const { speed } = hers; she.slow = speed < 1.9 ? she.slow + dt : 0; she.fast = speed > 2.6 ? she.fast + dt : 0; she.still = speed < 0.08 ? she.still + dt : 0;
    const last = she.trail[she.trail.length - 1]; if (hers.doing === "walk" && (!last || flatBetween(last, she.at) > 0.11)) { she.trail.push([...she.at]); if (she.trail.length > 90) she.trail.shift(); }
    for (const m of Object.values(minds)) { const p = at(m.cat); m.far = hypot(p[0] - she.at[0], p[2] - she.at[2]); m.level = Math.abs(p[1] - she.at[1]) < 0.4; m.off = Math.abs(wrap(wayTo(she.at, p) - hers.turn)); }
  }
  // So far back on the way she has come (metres): null when her trail is not as long as that.
  function behindHer(metres_) { let left = metres_, last = she.at; for (let i = she.trail.length - 1; i >= 0; i -= 1) { const p = she.trail[i], d = flatBetween(last, p); if (d >= left) return p; left -= d; last = p; } return null; }
  const clearTo = (cat, to) => world.solid.sees(cat.spot.x, cat.spot.y + 0.25 * cat.size, cat.spot.z, to[0], to[1] + 0.25, to[2]);

  // ---- with their noses ---------------------------------------------------------------------------------------------------------------------------
  // Walks up to somebody until nose is before nose, slower and slower, and stays so for a while: if the other one comes on, it goes back. theirs: where that nose is, which is asked again and again. Nearer than it can get it does not try. Tells whether they met. meets: is told at the moment they do.
  function* noses(m, theirs, seconds = 1.1, meets = null) {
    const { cat, e } = m, { told } = cat; cat.tail = 1; yield* e.up(wayTo(at(cat), theirs())); let best = Infinity, held = 0, met = 0; for (let t = 0; t < 6 && met < seconds; ) {
      const dt = yield; t += dt; if (e.jumps()) continue; const to = theirs(), nose = world.nose(cat), c = Math.cos(cat.me.turn), s = Math.sin(cat.me.turn), dx = to[0] - nose.x, dz = to[2] - nose.z, ahead = dx * c - dz * s, far = hypot(dx, dz), off = Math.abs(wrap(wayTo(at(cat), to) - cat.me.turn)); if (far > 1.6) break; const close = ahead < 0 && far < 0.35; held = close || far < best - 0.01 ? 0 : held + dt; if (!held) best = Math.min(best, far); const there = met > 0 ? far < NEARLY * 1.5 : far < NEARLY && (ahead < NOSES * 1.5 || held > 0.25); if (there) { if (!met) meets?.(); met += dt; } else if (held > 0.9) break;
      e.still(); if (there && !close) continue; told.errand = true; told.way = wayTo(at(cat), to); told.backs = close; told.much = close || off > 0.6 ? 0.06 : clamp(((ahead - NOSES) / cat.size) * 0.9, 0.08, 0.5);
    } e.still(); return met > 0;
  }
  const hersNose = () => { const n = world.nose(null); return [n.x, n.y, n.z]; };
  function* greets(m) { const { cat, e } = m; m.greeted = clock; cat.looks = world.head; const rests = cat.me.seated > 0.5; if (rests) { cat.acts(null); yield* e.waits(some(1.6, 2.6), () => m.far > 2.2); cat.wink(); yield* e.waits(1.2); return; } if (yield* noses(m, hersNose, some(0.9, 1.4), () => world.meets(cat))) { if (Math.random() < 0.6) cat.speaks("trill"); cat.wink(); } yield* e.waits(0.7); cat.tail = 0.6; }

  // ---- the grown ones by themselves ------------------------------------------------------------------------------------------------------------------
  // Where to next: not where it has just been, rather near than far, and now and then where Cassie is.
  function chooses(m) {
    const from = m.net.nearest(at(m.cat), m.e.allowed), score = (p) => { const since = clock - (m.been.get(p.name) ?? -400), d = flatBetween(at(m.cat), p.at) + 2.2 * Math.abs(p.at[1] - m.cat.spot.y), toHer = flatBetween(she.at, p.at) + 3 * Math.abs(p.at[1] - she.at[1]); return d * some(0.3, 1.1) + Math.max(0, 200 - since) * 0.14 + (m.curious ?? 0) * Math.min(14, toHer) * some(0.4, 1.2) + (p.does === "naps" || p.does === "lies" ? m.sleepy ?? 0 : 0) + some(0, 5); };
    return from ? m.places.filter((p) => !occupied(m, p)).map((p) => [score(p), p]).sort((a, b) => a[0] - b[0])[0][1] : m.places[0];
  }
  // Somebody has that place already, Cassie or another one, or is on his way to it (wants).
  const TAKES = 0.75; function occupied(m, place) { const to = place.sits ?? place.at, near = (p) => flatBetween(p, to) < TAKES && Math.abs(p[1] - to[1]) < 0.5; return near(she.at) || Object.values(minds).some((o) => storyOf(o) !== storyOf(m) && (near(at(o.cat)) || (o.wants && near(o.wants)))); }
  // It lies there for so long. lies: what play.js asks for when Cassie wants to lie down beside it.
  function* rests(m, place, pose, seconds) { const { cat, e } = m; m.lies = { pose, since: clock, place }; try { yield* e.dozes(pose, seconds); while (beside === m) yield* e.dozes(pose, 4); } finally { m.lies = null; } cat.acts(null); }
  function* visits(m, place, pace = 1) { m.wants = place.sits ?? place.at; try { yield* spends(m, place, pace); } finally { m.wants = null; } }
  function* spends(m, place, pace) {
    const { cat, e } = m; m.been.set(place.name, clock); m.goal = place.name; if (!(yield* e.goes(m.knots[place.name], pace)) || occupied(m, place)) { yield* e.sits(); yield* e.waits(some(2, 5)); return; }
    if (place.does === "naps" || place.does === "lies") { if (!(yield* e.lies(place.at, place.turn, place.pose))) return; yield* rests(m, place, place.pose, some(...m.naps)); yield* e.up(wayTo(at(cat), m.net.knots[m.knots[place.name]])); if (Math.random() < 0.75) yield* e.stretches(); }
    else if (place.does === "sits") { const turn = place.looks === "pigeons" ? wayTo(at(cat), world.pigeons()) : place.turn ?? cat.me.turn; yield* e.turns(turn); yield* e.sits(turn); if (place.looks === "pigeons") { cat.looks = world.point(...world.pigeons()); cat.keen = true; yield* e.waits(some(8, 18)); cat.keen = false; cat.looks = null; } else yield* e.waits(some(3, 7)); if (Math.random() < 0.6) yield* e.washes(); yield* e.waits(some(2, 6)); }
    else if (place.does === "drinks") yield* e.drinks(place); else if (place.does === "scratches") yield* e.scratches(place); else if (place.does === "waits") { const hole = [...place.at]; hole[1] = cat.spot.y; if (!(yield* e.lurks(hole, some(9, 20), () => mouseNear(m)))) { yield* e.up(); if (Math.random() < 0.5) yield* e.taps(() => [hole[0] - 0.02, cat.spot.y + 0.05, hole[2]], 2, () => {}); } }
    else if (place.does === "taps") yield* meddles(m, place);
  }
  // He taps at it, and it wobbles, and it does not fall. He cannot believe it, tries again, and looks whether anybody has seen.
  function* meddles(m, place) {
    const { cat, e } = m, thing = world.wobbly(place.at), { sits } = place; if (!thing || (sits && !(yield* e.lies(sits, place.turn, "sit")))) return;
    if (!sits) yield* e.walks(() => { const to = wayTo(thing.at, at(cat)), d = thing.wide + 0.36 * cat.size; return [thing.at[0] + Math.cos(to) * d, cat.spot.y, thing.at[2] - Math.sin(to) * d]; }, 0.5, 0.03, 3);
    cat.keen = true; for (let n = 0, tries = 2 + Math.floor(Math.random() * 2); n < tries; n += 1) { cat.looks = world.point(...thing.at); yield* e.waits(some(0.5, 1.1)); const hit = () => thing.wobbles(wayTo(at(cat), thing.at)), where = () => thing.hit(at(cat)); if (sits) yield* e.bats(where, 2, hit); else yield* e.taps(where, 2, hit); cat.looks = world.point(...thing.at); yield* e.wonders(cat.looks, some(0.9, 1.6), pick([0.34, -0.34])); }
    cat.keen = false; cat.looks = null; if (m.far < 7) { yield* e.wonders(world.head, 1.5, 0); cat.speaks("meow"); yield* e.waits(0.9); } if (sits) { yield* e.waits(some(2, 5)); if (Math.random() < 0.6) yield* e.washes(); yield* e.up(wayTo(at(cat), m.net.knots[m.knots[place.name]])); }
  }
  // The ginger one calls on the tabby while she lies there: round to her face, smells at her, and sits down before her for a while.
  function* callsOn(m, other) {
    const { cat, e } = m, near = m.net.nearest(at(other.cat), m.e.allowed); if (!near || near.off > 1.6) return; const line = m.net.lines[near.line], knot = near.along < line.long / 2 ? line.a : line.b; if (!(yield* e.goes(knot)) || flatBetween(at(cat), at(other.cat)) > 4) return; const face = () => { const { x, z } = world.nose(other.cat), [hx, hy, hz] = at(other.cat), d = hypot(x - hx, z - hz) || 1, off = 0.38 * cat.size + 0.05; return [x + ((x - hx) / d) * off, hy, z + ((z - hz) / d) * off]; }; cat.tail = 1; yield* skirts(m, other, face, 1, 1); yield* e.walks(face, 0.6, 0.02, 3); const { x, y, z } = world.nose(other.cat); yield* e.turns(wayTo(at(cat), [x, y, z]), 0.2); cat.looks = other.cat.middle; cat.acts("sniffs", sniffs); yield* e.waits(1.5); cat.acts(null); cat.looks = null; cat.tail = 0; yield* e.waits(0.6); yield* e.sits(wayTo(at(cat), at(other.cat))); yield* e.waits(some(2, 4)); if (Math.random() < 0.6) yield* e.washes();
  }
  function* day(m) { for (;;) { if (m === ginger && Math.random() < 0.16 && tabby.lies) yield* callsOn(m, tabby); else yield* visits(m, chooses(m), m === ginger && Math.random() < 0.28 ? "runs" : m === ginger ? 1 : 0.62); yield* m.e.waits(some(0.4, 2)); } }

  // ---- the kittens, always both --------------------------------------------------------------------------------------------------------------------
  // The gray one goes, the white one goes after it and is never far behind. Whoever is ahead waits.
  function* follows(m, lead, far = 0.42) {
    const { cat, e } = m, steers = e.steerer(); let behind = 0; yield* e.up(); yield* e.down(); for (;;) {
      const dt = yield; if (e.jumps()) continue; const p = at(lead.cat), d = flatBetween(at(cat), p); if (d < far) { e.still(); continue; } steers(p, dt, d > 0.95 ? "runs" : 0.95, d < 0.8 ? far * 0.8 : 0); behind = d > 1.3 ? behind + dt : 0; if (behind > 1.2) { cat.speaks("mew"); behind = -2; }
    }
  }
  function* leads(m, other, goal, pace, there) { const { cat, e } = m; yield* e.up(); let back = 0; const way = () => flatBetween(at(cat), at(other.cat)) > 1.25; for (let tries = 0; tries < 9; tries += 1) { if (yield* e.goes(goal, pace, 0.2, () => way() || there?.())) return true; if (there?.()) return true; if (!way()) return false; yield* e.turns(wayTo(at(cat), at(other.cat)), 0.5); cat.looks = other.cat.middle; yield* e.waits(3.5, () => flatBetween(at(cat), at(other.cat)) < 0.6); cat.looks = null; back += 1; if (back > 5) return false; } return false; }
  // The white one comes up to the gray one, for no longer than so many seconds.
  function* comesUp(seconds) { const second = follows(white, gray); second.next(0); for (let t = 0; t < seconds && flatBetween(at(gray.cat), at(white.cat)) > 0.6; ) { const dt = yield; second.next(dt); t += dt; } second.return(); white.e.still(); }
  // Both on their way to a knot. Ends when the gray one is there, or near enough to somebody who lies on it (there), and the white one beside it.
  function* stroll(goal, pace = 1, there = null) { const second = follows(white, gray); second.next(0); const first = leads(gray, white, goal, pace, there); let got = first.next(0); while (!got.done) { const dt = yield; got = first.next(dt); second.next(dt); } second.return(); yield* comesUp(3); return got.value; }
  // To somebody who lies there, as near as his fur allows.
  const strollTo = (where) => stroll(nearestKnot(small, where(), gray), 1, () => flatBetween(at(gray.cat), where()) < 0.62);
  const knotOf = (name) => small.places[name], placeOf = (name) => PLACES.small.find((p) => p.name === name);
  // One ball of two cats: the gray one curls up, the white one round it.
  const BALL = { gray: [0, 0, 0], white: BESIDE["gray ring gray ring"][0] }; function inBall([x, y, z], turn, name) { const [ahead, aside, by] = BALL[name], c = Math.cos(turn), s = Math.sin(turn); return { at: [x + c * ahead + s * aside, y, z - s * ahead + c * aside], turn: turn + by }; }
  function* sleepsBoth(spot, turn, seconds) {
    const lies = function* (m, late) { yield* m.e.waits(late); const to = inBall(spot, turn, m.name); if (!(yield* m.e.lies(to.at, to.turn, "ring"))) { yield* m.e.sits(); return; } m.lies = { pose: "ring", since: clock, place: null }; try { yield* m.e.dozes("ring", seconds - late + some(0, 1.5)); while (beside === gray) yield* m.e.dozes("ring", 4); } finally { m.lies = null; } }; yield* together(lies(gray, 0), lies(white, 1.4)); yield* together(wakes(gray, 0), wakes(white, some(0.4, 1.2)));
  }
  function* wakes(m, late) { yield* m.e.waits(late); yield* m.e.up(); if (Math.random() < 0.7) yield* m.e.stretches(); }
  // One washes the other behind the ears, and then the other way round.
  function* washesOther(m, other, seconds) { const { cat, e } = m; cat.acts("lick", (t) => licks(t, cat, other.cat)); yield* e.waits(seconds); cat.acts(null); }
  function* washed(m, seconds) { m.cat.acts("licked", enjoys); yield* m.e.waits(seconds); m.cat.acts(null); }
  function* washEachOther() {
    const turn = gray.cat.me.turn; yield* gray.e.sits(turn); const c = Math.cos(turn), s = Math.sin(turn), to = [gray.cat.spot.x + s * 0.20, gray.cat.spot.y, gray.cat.spot.z + c * 0.20]; yield* white.e.walks(to, 0.5, 0.02, 3); yield* white.e.lies(to, turn + 0.35, "sit"); for (const [a, b] of [[gray, white], [white, gray]]) { const long = some(4, 6.5); yield* together(washesOther(a, b, long), washed(b, long)); yield* gray.e.waits(some(0.4, 0.9)); } if (Math.random() < 0.5) yield* together(gray.e.washes(), white.e.washes());
  }
  // Round and round a trunk, the white one behind, then the other way, until one of them has had enough.
  function* chasesRound([x, , z], radius) {
    const round = function* (m, way, seconds, behind) { const { cat, e } = m; yield* e.up(); let a = Math.atan2(cat.spot.z - z, cat.spot.x - x); cat.tail = 0.8; for (let t = -behind; t < seconds; ) { const dt = yield; t += dt; if (t < 0 || e.jumps()) { e.still(); continue; } a = Math.atan2(cat.spot.z - z, cat.spot.x - x); const on = a + way * (hypot(cat.spot.x - x, cat.spot.z - z) < radius * 0.75 ? 0.2 : 0.62), to = [x + Math.cos(on) * radius, cat.spot.y, z + Math.sin(on) * radius]; if (m === gray && t > seconds * 0.5 && !round.turned) { round.turned = true; way = -way; cat.speaks("mew"); } goesTo(to, cat.walker, cat.size, Math.sin(t * 1.3 + behind) > -0.2 ? "runs" : 1); } e.still(); cat.tail = 0; }; round.turned = false;
    const way = pick([1, -1]), long = some(7, 11); yield* together(round(gray, way, long, 0), round(white, way, long, 0.45)); const sit = function* (m, late) { yield* m.e.waits(late); yield* m.e.sits(wayTo(at(m.cat), at((m === gray ? white : gray).cat))); yield* m.e.waits(some(1.5, 3)); }; yield* together(sit(gray, 0), (function* () { yield* comesUp(5); yield* sit(white, 0); })());
  }
  // The small ball from the yard goes to and fro between them for as long as they can get at it, by a paw or by a leap that comes down on it.
  function* playsBall() {
    const { ball } = world, where = () => [ball.at.x, ball.at.y - ball.wide, ball.at.z], ok = () => STAYS.gray(...where()) && !ball.hops, turn = function* (m, other) {
      const { cat, e } = m; for (let n = 0; n < 6 && ok(); n += 1) {
        const leaps = Math.random() < 0.4; cat.keen = true; if (!(yield* e.walks(where, "runs", leaps ? 0.5 : 0.17 * cat.size + 0.07, 3.2))) break; cat.looks = ball.at; if (leaps) { cat.told.stalks = 1; cat.acts("wiggle", wiggles); } yield* e.waits(some(0.15, 0.5) + (leaps ? 0.3 : 0)); cat.acts(null); cat.told.stalks = 0; const far = flatBetween(at(cat), where()); if (!ok() || far > (leaps ? 1 : 0.5)) continue; const to = wayTo(where(), at(other.cat)) + some(-0.5, 0.5), rolls = () => world.rolls(ball, to, some(1.1, 1.9));
        if (leaps && far > 0.25 && cat.me.doing === "walk") { cat.walker.leaps.pounce(() => where().map((v) => v / cat.size), 0.10, false); yield* e.waits(0.25); yield* e.waits(1.2, () => cat.me.doing === "walk"); if (flatBetween(at(cat), where()) < 0.4) rolls(); } else { cat.swat.tap({ times: 1, place: () => where().map((v, i) => (v + (i === 1 ? 0.05 : 0)) / cat.size), hit: rolls }); yield* e.waits(1.4, () => !cat.swat.busy); }
        cat.looks = ball.at; yield* e.waits(some(0.4, 1.3)); } cat.looks = null; cat.keen = false; };
    yield* together(turn(gray, white), (function* () { yield* white.e.waits(1.1); yield* turn(white, gray); })()); yield* comesUp(5); yield* together(gray.e.sits(), white.e.sits()); yield* gray.e.waits(some(1, 3));
  }
  // Round whoever lies there to the side on which that place is, because nobody walks over anybody: in a bow, one of the two this way and the other that way (side: 1 or -1), unless that is by far the longer one.
  function* skirts(m, host, to, side, pace = "runs") {
    const { cat, e } = m, [x, , z] = at(host.cat), left = () => wrap(Math.atan2(to()[2] - z, to()[0] - x) - Math.atan2(cat.spot.z - z, cat.spot.x - x)); yield* e.up(); let turn = left(); const wide = Math.max(0.5, flatBetween(to(), at(host.cat))); if (Math.sign(turn) !== side && Math.abs(turn) < 2.2) side = -side;
    for (let t = 0; t < 4; ) { const dt = yield; t += dt; if (e.jumps()) continue; turn = left(); if (Math.abs(turn) < 0.4) break; const a = Math.atan2(cat.spot.z - z, cat.spot.x - x) + side * 0.75; goesTo([x + Math.cos(a) * wide, 0, z + Math.sin(a) * wide], cat.walker, cat.size, pace); } e.still();
  }
  // They go for the tip of the tabby's tail while she sleeps, one from each side and one after the other, until she has had enough and walks off.
  function* teases() {
    const near = small.net.nearest(at(tabby.cat), gray.e.allowed), line = near && near.off < 1.4 ? small.net.lines[near.line] : null; if (!line || tabby.cat.spot.y > 0.45) return; if (!(yield* strollTo(() => at(tabby.cat)))) return; let hits = 0; const tail = () => { const n = world.tail(tabby.cat); return [n.x, n.y + 0.02, n.z]; }, before = (side, off) => { const [tx, , tz] = tail(), [x, y, z] = at(tabby.cat), a = Math.atan2(tz - z, tx - x) - side * 1.3; return [tx + Math.cos(a) * off, y, tz + Math.sin(a) * off]; }; let whose = gray;
    const bothers = function* (m, late, side) {
      const { cat, e } = m, other = m === gray ? white : gray; yield* e.waits(late); yield* skirts(m, tabby, () => before(side, 0.46), side); yield* e.walks(() => tabby.lies && before(side, 0.46), 0.8, 0.02, 2.5);
      for (let n = 0; n < 3 && tabby.lies; n += 1) { cat.keen = true; cat.looks = world.point(...tail()); if (whose !== m) { cat.acts("wiggle", wiggles); yield* e.waits(4, () => whose === m || !tabby.lies); cat.acts(null); } yield* e.walks(() => tabby.lies && before(side, 0.27), 0.8, 0.02, 2); if (flatBetween(at(cat), tail()) < 0.42) yield* e.taps(tail, 2, () => { hits += 1; tabby.cat.acts("tail", (t) => flicks(t, tabby.lies?.pose)); }); yield* e.backs(1.6, () => flatBetween(at(cat), tail()) > 0.46); whose = other; } whose = other; cat.keen = false; cat.looks = null;
    }; yield* together(bothers(gray, 0, 1), bothers(white, 0.4, -1)); if (hits > 3 && tabby.lies) begins(stories.tabby, "has had enough", enough()); yield* together(gray.e.sits(wayTo(at(gray.cat), at(tabby.cat))), white.e.sits(wayTo(at(white.cat), at(tabby.cat)))); yield* gray.e.waits(some(2, 4));
  }
  function* kittensDay() {
    for (;;) {
      const tabbyNear = tabby.lies && tabby.cat.spot.y < 0.45 && STAYS.gray(...at(tabby.cat)), wish = Math.random(), been = (name) => clock - (gray.been.get(name) ?? -400) < 90;
      if (tabbyNear && wish < 0.30 && !been("tabby")) { gray.been.set("tabby", clock); if (Math.random() < 0.5) yield* teases(); else yield* sleepsBesideTabby(); }
      else if (wish < 0.24) { const place = pick(["stringBed", "stringBed", "bricks", "sun"].map(placeOf).filter((p) => !occupied(gray, p))); if (place) { gray.wants = place.at; try { if (yield* stroll(knotOf(place.name), 0.8)) if (!occupied(gray, place)) yield* sleepsBoth(place.at, place.turn ?? 0.6, some(28, 55)); } finally { gray.wants = null; } } }
      else if (wish < 0.48) { const [name, radius] = pick([["trunk", 0.95], ["tree", 1.30]]); if (yield* stroll(knotOf(name))) yield* chasesRound(name === "trunk" ? [4.10, 0, -12.30] : [-1.27, 0, -3.37], radius); }
      else if (wish < 0.70 && STAYS.gray(world.ball.at.x, 0, world.ball.at.z)) { if (yield* stroll(small.net.nearest([world.ball.at.x, 0, world.ball.at.z], gray.e.allowed) ? nearestKnot(small, [world.ball.at.x, 0, world.ball.at.z], gray) : knotOf("yardMiddle"))) yield* playsBall(); }
      else { const name = pick(["yardMiddle", "yardWest", "pump", "courtBack", "kitchen", "kitchenTable", "sun"]); if (been(name)) { yield* gray.e.waits(0.5); continue; } gray.been.set(name, clock); if (yield* stroll(knotOf(name), pick([1, 1, "runs"]))) { if (Math.random() < 0.6) yield* washEachOther(); else { yield* together(gray.e.sits(), white.e.sits()); yield* gray.e.waits(some(3, 7)); } } }
      yield* gray.e.waits(some(0.3, 1.5));
    }
  }
  const nearestKnot = ({ net }, to, m) => { const near = net.nearest(to, m.e.allowed), line = net.lines[near.line]; return near.along < line.long / 2 ? line.a : line.b; };
  // Against the belly of the tabby it is warm.
  function* sleepsBesideTabby() { if (!(yield* strollTo(() => at(tabby.cat))) || !tabby.lies) return; const spots = world.against(tabby.cat); if (!spots) return; const lies = function* (m, spot, late) { yield* m.e.waits(late); if (!(yield* m.e.lies(spot.at, spot.turn, spot.pose))) return; yield* m.e.dozes(spot.pose, some(22, 40), () => !tabby.lies); }; yield* together(lies(gray, spots[0], 0), lies(white, spots[1], 1.1)); yield* together(wakes(gray, 0.3), wakes(white, 0.9)); }

  // ---- what happens about them --------------------------------------------------------------------------------------------------------------------
  function* enough() { const { cat, e } = tabby; cat.ears = 0.5; cat.looks = null; yield* e.up(); cat.acts(null); const away = tabby.places.filter((p) => flatBetween(p.at, at(cat)) > 4 && (p.does === "naps" || p.does === "lies")); cat.ears = 0.25; yield* visits(tabby, pick(away.length ? away : tabby.places), 0.8); cat.ears = 0; }
  // A paw of Cassie's on the tabby: she gives it back, twice, and the third time she has had enough.
  function* patsBack() { const { cat, e } = tabby; cat.looks = world.head; if (cat.me.seated < 0.9 || cat.seat.pose !== "sit") yield* e.sits(wayTo(at(cat), chest())); else if (Math.abs(wrap(wayTo(at(cat), chest()) - cat.me.turn)) > 0.5) yield* e.sits(wayTo(at(cat), chest())); cat.looks = world.head; yield* e.waits(0.25); yield* e.bats(() => [chest()[0], chest()[1] + 0.30, chest()[2]], 2, () => world.tapped(0.4)); cat.looks = world.head; yield* e.waits(some(2.5, 4)); cat.wink(); yield* e.waits(2); }
  // Tag. He runs; who catches him is chased. Away from her over the net, back to her on her own trail.
  let tag = null; function* playsTag() {
    const { cat, e } = ginger; tag = { it: "she", until: clock + TAG, turns: 0, free: 0, caught: false }; cat.hurry = 1.6; try {
      while (clock < tag.until) {
        cat.tail = 0.5; tag.it = "she"; const far = (k) => flatBetween(grown.net.knots[k], she.at) + 2 * Math.abs(grown.net.knots[k][1] - she.at[1]), from = at(cat), goal = grown.net.knots.map((p, k) => [k, flatBetween(p, from) + 4 * Math.abs(p[1] - from[1])]).filter(([, d]) => d > 3 && d < 11).map(([k, d]) => [k, far(k) - 0.3 * d + some(0, 3)]).sort((a, b) => b[1] - a[1])[0]?.[0]; if (goal === undefined) break;
        const caught = () => clock > tag.free && (tag.caught || (ginger.far < 0.60 && ginger.level && hers.speed > 0.4)); tag.caught = false; tag.free = clock + HEAD_START; yield* e.goes(goal, "runs", 0.3, () => caught() || (ginger.far > 6.5 && flatBetween(at(cat), from) > 2.5)); let waited = 0;
        // He is there and she is not: he sits down, looks round for her, and is off again when she comes.
        while (!caught() && waited < 7) { if (waited === 0) { yield* e.turns(wayTo(at(cat), she.at), 0.5); cat.looks = world.head; if (ginger.far > 3) cat.speaks("trill"); } waited += yield; if (ginger.far < 2.4 && hers.speed > 1.2) break; } cat.looks = null; if (waited >= 7) break; if (!caught()) continue;
        // Now it is his turn. He runs for where she will be.
        tag.it = "he"; tag.turns += 1; tag.caught = false; cat.looks = world.head; yield* e.waits(0.55); cat.looks = null; const steers = e.steerer(); let lost = 0, near = false; for (let t = 0; !near && lost < 4 && t < CHASE; ) { const dt = yield; t += dt; if (e.jumps()) continue; const d = flatBetween(at(cat), she.at), on = d > 0.45 ? hers.speed * 0.45 : 0; lost = !ginger.level || d > 11 || cat.me.speed < 0.15 ? lost + dt : 0; steers([she.at[0] + Math.cos(hers.turn) * on, she.at[1], she.at[2] - Math.sin(hers.turn) * on], dt, "runs", on ? 0 : 0.34); near = d < 0.66 && ginger.level; } e.still(); if (!near) break;
        cat.swat.tap({ times: 1, place: () => { const h = hers.hips.at; return [h[0] / cat.size, (h[1] + 0.27) / cat.size, h[2] / cat.size]; }, hit: () => world.tapped(0.6) }); yield* e.waits(0.5); cat.speaks("trill"); cat.swat.end();
      }
      yield* e.sits(wayTo(at(cat), she.at)); cat.looks = world.head; yield* e.waits(2); cat.wink(); cat.looks = null; yield* e.washes();
    } finally { tag = null; cat.hurry = 1; cat.tail = 0; }
  }
  // The kittens run along with them and never keep up.
  function* runsAlong() { const second = follows(white, gray), steers = gray.e.steerer(); second.next(0); yield* gray.e.up(); yield* gray.e.down(); try { while (tag) { const dt = yield, { cat, e } = gray; second.next(dt); if (e.jumps()) continue; const p = at(ginger.cat), d = flatBetween(at(cat), p); if (!STAYS.gray(...p) || d > 9 || Math.abs(p[1] - cat.spot.y) > 0.4) { e.still(); continue; } cat.tail = 0.7; steers(p, dt, "runs", 0.7); } } finally { second.return(); } }
  // They hop out of the way of her paw and want to be chased.
  function* wantsChase() {
    const flees = function* (m) { const { cat, e } = m; yield* e.up(wayTo(she.at, at(cat))); const away = wayTo(she.at, at(cat)), to = [cat.spot.x + Math.cos(away) * 0.34, cat.spot.y, cat.spot.z - Math.sin(away) * 0.34], spot = cat.walker.spot(...to.map((v) => v / cat.size), away, 0.3); if (spot) cat.hops(spot.map((v) => v * cat.size), away); yield* e.waits(0.7, () => cat.me.doing === "walk" && cat.me.landed < 0.2); for (let t = 0; t < 11; ) { const dt = yield; t += dt; if (e.jumps()) continue; if (m.far > 2.1) { e.still(); cat.looks = world.head; if (m.far > 4 || she.still > 3) break; continue; } cat.looks = null; cat.tail = 0.8; const way = wayTo(she.at, at(cat)) + 0.5 * Math.sin(clock * 1.7 + (m === white ? 2 : 0)), goal = [cat.spot.x + Math.cos(way) * 1.4, cat.spot.y, cat.spot.z - Math.sin(way) * 1.4]; goesTo(STAYS.gray(...goal) ? goal : small.net.knots[knotOf("sun")], cat.walker, cat.size, "runs"); } e.still(); cat.tail = 0; };
    gray.cat.speaks("mew"); yield* together(flees(gray), flees(white)); yield* together(gray.e.sits(wayTo(at(gray.cat), she.at)), white.e.sits(wayTo(at(white.cat), she.at))); yield* gray.e.waits(2);
  }
  // Both come to her, and then go after her in a row as long as she takes her time.
  function* bothGreet() {
    for (const m of both) m.greeted = clock; const nose = (aside) => () => { const n = world.nose(null), c = Math.cos(hers.turn), s = Math.sin(hers.turn); return [n.x + s * aside - c * 0.01, n.y, n.z + c * aside + s * 0.01]; }; for (const { cat } of both) { cat.tail = 1; cat.looks = world.head; }
    gray.cat.speaks("mew"); yield* together(noses(gray, nose(-0.05), 1.3, () => world.meets(gray.cat)), (function* () { yield* white.e.waits(0.35); yield* noses(white, nose(0.05), 1.0); white.cat.speaks("mew"); })()); for (const { cat } of both) cat.wink();
    for (let t = 0; t < 4; ) { t += yield; if (hers.speed > 0.15) break; } if (hers.speed > 0.1 && she.fast < 0.3) yield* followsHer();
  }
  function* followsHer() {
    let t = 0; const inRow = { gray: 0.72, white: 1.12 }, steers = { gray: gray.e.steerer(), white: white.e.steerer() }; for (const { cat } of both) { cat.looks = null; cat.tail = 1; } while (t < FOLLOW) {
      const dt = yield; t += dt; if (she.fast > 0.7 || gray.far > 4.5 || !STAYS.gray(...she.at)) break; for (const m of both) { const { cat, e } = m; if (e.jumps()) continue; const to = behindHer(inRow[m.name]) ?? she.at, d = flatBetween(at(cat), to); if (d < 0.10 || (hers.speed < 0.1 && m.far < inRow[m.name])) { e.still(); cat.looks = world.head; continue; } cat.looks = null; steers[m.name](to, dt, d > 0.5 ? "runs" : 1); }
    } for (const { cat, e } of both) { e.still(); cat.tail = 0; } gray.cat.speaks("mew"); const sit = (m) => m.e.sits(wayTo(at(m.cat), she.at)); yield* together(sit(gray), sit(white)); for (const { cat } of both) cat.looks = world.head; yield* gray.e.waits(some(2, 3.5));
  }
  // Something has come down with a crash: under the bed with them, until it has been quiet for a while. From too far off they only duck.
  function* hides() {
    for (const { cat } of both) { cat.ears = 0.55; cat.keen = true; } const way = small.net.route(at(gray.cat), knotOf("under"), { allowed: gray.e.allowed }), flee = function* (m, late) { const { cat, e } = m; yield* e.waits(late); if (way && way.long < 17) { yield* e.goes(knotOf("under"), "runs", 0.3); if (yield* e.walks(UNDER[m.name], 0.8, 0.03, 3)) { yield* e.turns(OUT, 0.2); yield* e.sits(OUT, "lie"); } else yield* e.sits(cat.me.turn, "lie"); } else yield* e.sits(cat.me.turn, "lie"); cat.looks = null; cat.acts("ducks", ducks); yield* e.waits(way && way.long < 17 ? some(8, 11) : 2.4); cat.acts(null); };
    try { yield* together(flee(gray, 0), flee(white, 0.15)); } finally { for (const { cat } of both) { cat.ears = 0; cat.keen = false; } } yield* together(gray.e.up(OUT), white.e.up(OUT));
  }
  // A place from which one of them would hide Cassie from whoever plays her: near the line along which one sees her.
  function beforeCamera([x, , z]) { const c = world.camera(), dx = she.at[0] - c.x, dz = she.at[2] - c.z, on = clamp(((x - c.x) * dx + (z - c.z) * dz) / (dx * dx + dz * dz || 1)); return hypot(c.x + dx * on - x, c.z + dz * on - z) < 0.5; }
  // The bell: everybody comes, each to its place round the tree, and looks what she wants.
  const taken = new Map(); function seatFor(m) { taken.delete(m); if (m === white && taken.has(gray)) { const [x, y, z] = taken.get(gray), away = wayTo(world.bell, [x, y, z]); return [x + Math.sin(away) * 0.40, y, z + Math.cos(away) * 0.40]; } const free = AT_TREE.filter((p) => flatBetween(p, she.at) > ROOM && !beforeCamera(p) && [...taken.values()].every((q) => flatBetween(p, q) > APART)).sort((a, b) => flatBetween(a, at(m.cat)) - flatBetween(b, at(m.cat))); taken.set(m, free[0] ?? AT_TREE[3]); return taken.get(m); }
  function* comes(m, late, seconds) { const { cat, e } = m; yield* e.waits(late); cat.tail = 0.7; let to = AT_TREE[3]; if (flatBetween(at(cat), to) > 2.2 || Math.abs(cat.spot.y) > 0.5) yield* e.goes(m.knots.tree, "runs", 0.7); to = seatFor(m); yield* e.walks(to, 1, 0.05, 4); cat.tail = 0; yield* e.sits(wayTo(at(cat), world.bell)); cat.looks = world.head; if (Math.random() < 0.5) cat.speaks(m.kitten ? "mew" : "meow"); yield* e.waits(seconds); }
  // Beside Cassie it is warm as well. Where there is no room for two they go on with their day for a while (full).
  function* liesWithHer() { const spots = world.against(null); if (!spots) { gray.full = clock + 15; return; } if (!(yield* strollTo(() => she.at))) return; const lies = function* (m, spot, late) { yield* m.e.waits(late); if (!beside || !(yield* m.e.lies(spot.at, spot.turn, spot.pose))) return; while (beside) yield* m.e.dozes(spot.pose, 3); }; yield* together(lies(gray, spots[0], 0), lies(white, spots[1], 0.9)); yield* together(wakes(gray, 0.3), wakes(white, 0.8)); }

  // The mouse is out and in the open, and Cassie is not after it just now: nobody takes it from her.
  const MOUSE = 4.6; function mouseNear(m) { if (!hunt || !["goes", "flees"].includes(hunt.state) || hunt.creeps > 0.05 || hunt.busy || (hunt.state === "goes" && hunt.apart.d < 2.6)) return false; const { x, y, z } = hunt.it.at; return Math.abs(y - m.cat.spot.y) < 0.35 && flatBetween(at(m.cat), [x, y, z]) < MOUSE && clearTo(m.cat, [x, y, z]); }
  // He creeps up on it, wiggles, leaps, and comes down beside it. Then he runs after it for a while, and then he washes as if nothing had been.
  function* huntsMouse(m) {
    const { cat, e } = m, where = () => { const { x, y, z } = hunt.it.at; return [x, y, z]; }; yield* e.up(); cat.keen = true; cat.looks = hunt.it.at; try {
      for (let t = 0; t < 7 && hunt.state === "goes" && flatBetween(at(cat), where()) > 1.25 * cat.size + 0.25; ) { const dt = yield; t += dt; if (e.jumps()) continue; cat.told.stalks = 1; goesTo(where(), cat.walker, cat.size, 0.6); cat.told.stalks = 1; } e.still();
      if (hunt.state === "goes") { cat.told.stalks = 1; cat.acts("wiggle", wiggles); yield* e.waits(some(0.6, 1)); cat.acts(null); }
      if (["goes", "flees"].includes(hunt.state) && cat.me.doing === "walk") { const aside = pick([0.24, -0.24]), [x, y, z] = where(), way = wayTo(at(cat), where()); cat.walker.leaps.pounce(() => [(x + Math.sin(way) * aside) / cat.size, y / cat.size, (z + Math.cos(way) * aside) / cat.size], 0.11, false); yield* e.waits(0.3); hunt.hears(hunt.it.at, 1.3); yield* e.waits(1.2, () => cat.me.doing === "walk"); }
      for (let t = 0; t < some(3, 5) && hunt.state === "flees"; ) { const dt = yield; t += dt; if (e.jumps()) continue; if (!clearTo(cat, where()) || flatBetween(at(cat), where()) > 5) break; goesTo(where(), cat.walker, cat.size, "runs", 0.5); } e.still();
    } finally { cat.keen = false; cat.looks = null; cat.told.stalks = 0; }
    if (!m.kitten) { yield* e.sits(); cat.looks = world.head; yield* e.waits(0.8); cat.looks = null; yield* e.washes(); }
  }

  // Lets them notice what goes on. Whoever is at something with Cassie already, hunts or hides is left alone.
  let beside = null; function notices() {
    for (const [name, story] of Object.entries(stories)) {
      if (story.what !== "day") continue; const near = story.who.reduce((a, b) => (a.far < b.far ? a : b)), meets = near.level && near.far < GREETS && she.slow > 0.5 && near.off < 1.15 && ["walk", "rest"].includes(hers.doing) && hers.speed < 1.5 && clock - near.greeted > AGAIN && !hunt?.busy && !(hunt?.creeps > 0.1) && clearTo(near.cat, she.at);
      if (meets && !(near.lies && near.cat.asleep && near.far > 0.8)) { if (name === "kittens") begins(story, "greets", bothGreet()); else if (near.lies) { near.greeted = clock; near.cat.looks = world.head; near.cat.wink(); } else begins(story, "greets", greets(near)); continue; }
      if (name === "kittens" && beside && !gray.lies && STAYS.gray(...she.at) && clock > (gray.full ?? 0)) { begins(story, "with her", liesWithHer()); continue; }
      const hunter = story.who[0]; if (name !== "tabby" && !hunter.lies && clock - (hunter.hunted ?? -99) > 25 && story.who.some(mouseNear)) { hunter.hunted = clock; begins(story, "hunts", name === "kittens" ? together(huntsMouse(gray), (function* () { yield* white.e.waits(0.25); yield* huntsMouse(white); })()) : huntsMouse(ginger)); }
    }
  }
  // Nobody stands in her way: whoever is on its feet before her goes a step to the side, the sooner and the quicker the faster she comes.
  function makesWay(m) { const { cat } = m, { me, told } = cat; if (m.far > 0.5 + 0.28 * hers.speed || !m.level || m.off > 0.75 || hers.speed < 0.35 || me.doing !== "walk" || cat.swat.busy || storyOf(m).what === "tag") return; const side = Math.sign(wrap(wayTo(she.at, at(cat)) - hers.turn)) || 1; told.errand = true; told.runs = hers.speed > 2.2; told.backs = false; told.way = hers.turn + side * 1.35; told.much = 1; }

  // Whoever has wanted to go on for a while and is still where it was has got itself wedged in: it hops out, to the nearest place of the net where it has room.
  const WEDGED = 1.3; function freed(m, dt) {
    const { cat, net, e } = m, { me, told } = cat, p = at(cat), held = (m.held ??= { at: p, t: 0 }); if (me.doing !== "walk" || told.much < 0.1 || cat.swat.busy || flatBetween(p, held.at) > 0.10) { held.at = p; held.t = 0; return; } if ((held.t += dt) < WEDGED) return; held.t = 0; m.wedged = (m.wedged ?? 0) + 1; const near = net.nearest(p, e.allowed); if (!near) return; const way = net.lines[near.line];
    for (const on of [0, 0.35, -0.35, 0.7, -0.7, 1.1]) { const s = clamp(near.along + on, 0, way.long); let i = 0; while (i < way.many - 1 && way.far[i] < s) i += 1; const to = [way.at[i * 3], way.at[i * 3 + 1], way.at[i * 3 + 2]], d = flatBetween(p, to); if (d < 0.3 || d > 2.2) continue; const turn = wayTo(p, to), spot = cat.walker.spot(...to.map((v) => v / cat.size), turn, 0.3); if (spot && cat.hops(spot.map((v) => v * cat.size), turn)) return; }
  }

  // ---- what others tell them -------------------------------------------------------------------------------------------------------------------------
  const days = { ginger: () => day(ginger), tabby: () => day(tabby), kittens: () => kittensDay() };
  function update(dt) {
    clock += dt; for (const { net } of [grown, small]) net.ticks(dt); sees(dt); notices(); for (const [name, story] of Object.entries(stories)) { if (!story.now || story.now.next(dt).done) { begins(story, "day", days[name]()); story.now.next(dt); } } for (const m of Object.values(minds)) { makesWay(m); freed(m, dt); }
  }
  // Cassie meows. Whoever hears it answers, one after another, so that one finds them by ear. tells: is told who and after how many seconds.
  function called(tells) { for (const m of Object.values(minds)) { const d = flatBetween(at(m.cat), she.at) + 2 * Math.abs(m.cat.spot.y - she.at[1]); if (d > 32) continue; tells(m, 0.55 + Math.min(1.6, d * 0.06) + some(0, 0.35) + (m === white ? 0.45 : 0)); } }
  // Her paw is on one of them.
  function pats(cat) { const m = minds[cat.name], story = storyOf(m); if (m === ginger) { if (tag) { tag.caught = true; return; } begins(story, "tag", playsTag()); if (!["hides"].includes(stories.kittens.what) && !gray.lies && STAYS.gray(...at(ginger.cat))) begins(stories.kittens, "tag", runsAlong()); } else if (m === tabby) { m.pokes = clock - m.poked > 25 ? 1 : m.pokes + 1; m.poked = clock; if (m.pokes > 2) { m.pokes = 0; begins(story, "has had enough", enough()); } else begins(story, "pats back", patsBack()); } else begins(story, "plays", wantsChase()); }
  // Something has made a noise: where, and how loud.
  const CRASH = 0.34; function hears(where, loud) { if (loud < CRASH) return; const d = hypot(where.x - gray.cat.spot.x, where.y - gray.cat.spot.y, where.z - gray.cat.spot.z); if (d < 9 && !["hides", "comes"].includes(stories.kittens.what)) begins(stories.kittens, "hides", hides()); for (const m of [ginger, tabby]) if (hypot(where.x - m.cat.spot.x, where.z - m.cat.spot.z) < 8 && m.lies) { m.cat.looks = world.point(where.x, where.y, where.z); } }
  function rings() { const long = some(...AT_BELL); taken.clear(); begins(stories.ginger, "comes", comes(ginger, 0.3, long)); begins(stories.tabby, "comes", comes(tabby, 0.9, long)); begins(stories.kittens, "comes", together(comes(gray, 1.3, long), comes(white, 1.6, long))); }
  // Cassie lies down beside one of them, or gets up again (null).
  function liesDown(m) { beside = m; }
  // Where they are when somebody begins to play: in the middle of their day, and nobody sees them come.
  function arrive() {
    const START = { ginger: ["pavement", "storeDoor", "motorbike", "roofBed", "gate"], tabby: ["stringBed", "sun", "table", "washer"], gray: ["sun", "courtBack", "yardWest", "yardMiddle"] }; for (const [name, list] of Object.entries(START)) { const m = minds[name], free = list.map((n) => m.net.knots[m.knots[n]]).filter((p) => world.unseen(p)), [x, y, z] = free[0] ?? m.net.knots[m.knots[list[list.length - 1]]]; m.cat.place([x, y, z], some(-3, 3)); if (m === gray) white.cat.place([x + 0.3, y, z + 0.12], some(-3, 3)); }
  }
  Object.assign(ginger, { curious: 0.55, sleepy: 4, naps: [22, 48] }); Object.assign(tabby, { curious: 0.05, sleepy: -14, naps: [55, 130] }); arrive();
  // scenes: for the tools, which want to see one of them without waiting for it.
  const scenes = { visits: (name, place) => visits(minds[name], PLACES.grown.find((p) => p.name === place)), sleepsBoth: (place) => sleepsBoth(placeOf(place).at, placeOf(place).turn ?? 0.6, 30), washEachOther, chasesRound: () => chasesRound([4.10, 0, -12.30], 0.95), playsBall, teases, sleepsBesideTabby, hides, huntsMouse: (name) => huntsMouse(minds[name]), callsOn: () => callsOn(ginger, tabby), begins: (name, what, scene) => begins(stories[name], what, scene) };
  return { update, minds, stories, scenes, world, called, pats, hears, rings, liesDown, rests() { for (const story of Object.values(stories)) story.now?.return(); }, get tag() { return tag; }, get beside() { return beside; }, she };
}
