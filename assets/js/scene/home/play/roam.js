// ABOUTME: Cassie under somebody's hands: where she goes. Her shoulders lead and her hips follow, both stand on whatever is really under them, and every part of her is kept out of walls.
// ABOUTME: She goes everywhere a cat goes: up steps, over low things, along the top of a wall, under a table, down from anywhere. Plain sums; stride.js moves her legs to it. How she jumps, falls and climbs is in leap.js.
import { clamp, mix, soft, wrap } from "../way.js";
import { LONG, MIDDLE } from "./stride.js";
import { leaper } from "./leap.js";

const [WALKS, TROTS, RUNS, CREEPS] = [0.72, 1.7, 4.7, 0.55];          // metres a second: when somebody only leans on the stick, as she usually goes, flat out, and ducked
const [SETS_OFF, STROLLS] = [0.96, [0.75, 1.75]];                               // she sets off walking, this fast, and goes over into a trot between so many seconds of going on
const QUICKEST = 5.4;                                                            // how fast she comes round at the most (radians a second): faster than her legs could step she would only be swung about
const PIVOTS = 4.2;                                                              // and how fast on the top of a wall, about her middle
const BACKS = 0.36;                                                              // how fast she goes backwards, out of a place where she cannot turn (m/s)
const [HASTE, SPRINTS, STOPS] = [5.5, 7.5, 10];                                  // how fast she gets faster, in a run too, and slower (m/s²)
const [STEP, REACH, HOPS] = [0.26, 0.27, 0.56];                                  // what she walks up, what she walks down, and what she hops onto by herself, in metres
export const [TALL, HEAD_TALL, DUCKS] = [0.40, 0.50, 0.175];                            // how much room her back and her head need when she stands, and how much lower she can make herself
export const [WIDE, HEAD, NOSE] = [0.092, 0.088, 0.150];                              // half as thick as her body is, and her head; how far before her shoulders the middle of her head is
const HIGH = 2.2; const MEANS_IT = 1.6;                                    // from so high up she does not go down by herself, and how long somebody has to press to mean it (s)
const SITS_AFTER = 5, [RISES, SITS] = [0.34, 0.75];
const BESIDE = 0.30; export const BOWS = [0.18, 0.35, 0.55, 0.75];                  // m from an exact place at which she only shuffles there, and how high she hops to one, the lowest that is free
const toward = (now, goal, most) => now + clamp(goal - now, -most, most);

export function roamer(solid) {
  // hips, chest: the points of the floor under them: at, how fast they go (v), and how high the floor there is (floor), which at[1] goes after softly (settle). turn: which way her back points. hipWay, chestWay: how far hips and shoulders face away from that. low: how much lower than standing she is.
  const end = () => ({ at: [0, 0, 0], v: [0, 0, 0], floor: 0, up: 0, there: true });
  const me = { hips: end(), chest: end(), at: [0, 0, 0], turn: 0, spin: 0, speed: 0, backs: 0, hipWay: 0, chestWay: 0, low: 0, duck: 0, ducks: 0, roll: 0, shift: 0, leans: 0, across: false, watches: null, atWater: false, pitch: 0, dipFore: 0, dipHind: 0, doing: "walk", t: 0, seated: 0, fell: 0, falls: 0, landed: 9, jump: null, skipped: false, ahead: [0, 0, 0], grip: null };
  // What she is told: which way to go and how much, whether to run, to jump (once), whether the key for that is still held, and to stay where she is. forth, aside: the same as somebody presses it, for a trunk, where forward is up. errand: these are her own steps and nobody's keys, to something she wants to reach. Then she does not hop onto what is in her way, or she would jump into the bucket she wants to drink from. backs: she steps back, facing where she is told to go.
  const told = { way: 0, much: 0, forth: null, aside: null, runs: false, jumps: false, holds: false, errand: false, backs: false, stays: null }; let asked = 0, idle = 0, stayed = null, edge = 0, wall = 0, halves = 0, tries = 0;
  let strolls = 0; const soften = { fore: 0, hind: 0 }; const leaps = leaper(solid, me, told, () => keepOut());

  // The floor under a place, no higher over y than she steps up and no lower than she steps down. A wall no wider than a hand is a floor too: it is looked for to both sides as well, as long as nothing stands between.
  const SPREAD = [0, 0.035, -0.035, 0.07, -0.07, 0.11, -0.11]; let aside = 0;
  function under(x, z, y, turn, up = STEP, down = REACH) { const sx = Math.sin(turn), sz = Math.cos(turn); aside = 0; for (const o of SPREAD) { const f = solid.floor(x + sx * o, y + up, z + sz * o, up + down); if (f !== null && (!o || solid.sees(x, y + 0.2, z, x + sx * o, y + 0.2, z + sz * o))) { aside = o; return f; } } return null; }
  // Whether she can be with her shoulders there: a floor, and room over it, at the least as much as she needs ducked. Tells how high the floor is, or null.
  const on = (x, z, y) => solid.floor(x, y + STEP, z, STEP + REACH);          // the floor under one point and nowhere beside it
  function fits(x, z, y, turn) { const f = under(x, z, y, turn); return f !== null && 0.12 + solid.over(x, f + 0.12, z, 0.6) > TALL - DUCKS ? f : null; }

  function place(at, turn, seated = 0) {
    const c = Math.cos(turn), s = Math.sin(turn); for (const [e, d] of [[me.hips, -MIDDLE], [me.chest, LONG - MIDDLE]]) { e.at[0] = at[0] + c * d; e.at[2] = at[2] - s * d; e.floor = under(e.at[0], e.at[2], at[1], turn, 0.3, 0.6) ?? at[1]; e.at[1] = e.floor; e.up = 0; e.v.fill(0); e.there = true; }
    tight = flips = spun = brink = skirt = waits = begun = slack = 0; other = false; braced = pivots = stand = null; Object.assign(me, { turn, spin: 0, speed: 0, backs: 0, hipWay: 0, chestWay: 0, low: 0, duck: 0, roll: 0, pitch: 0, across: false, dipFore: 0, dipHind: 0, doing: seated ? "rest" : "walk", t: 0, seated, fell: 0, falls: 0, landed: 9, jump: null, grip: null, skipped: true }); soften.fore = soften.hind = 0; strolls = 0; idle = edge = wall = eases = 0; perched = false; told.stays = null; told.jumps = false; middle();
  }
  function middle() { const k = MIDDLE / LONG; for (let i = 0; i < 3; i += 1) { me.at[i] = mix(me.hips.at[i], me.chest.at[i], k); me.ahead[i] = me.chest.at[i]; } }

  // ---- keeping out of walls ------------------------------------------------------------------------------------------------------------------
  // Four balls along her back and one for her head. What pushes one of them moves the end of her that it is nearer to. Hips and shoulders stay as far apart as her back is long.
  // Her body rises to a step a little after she has seen it. What it runs into is reckoned from the step, or every stair would brake her.
  const tall = (e) => (me.doing === "walk" ? Math.max(e.at[1], Math.min(e.floor, e.at[1] + STEP)) : e.at[1]);
  const ball = [0, 0, 0], BEADS = [[1, WIDE], [0.66, WIDE], [0.33, WIDE], [0, WIDE]]; let pressed = false;          // whether something pushes her behind her shoulders
  function keepOut() {
    const { hips, chest } = me; let pushed = 0; pressed = false; for (let n = 0; n < 3; n += 1) {
      let moved = headOut();
      for (const [k, r] of BEADS) { ball[0] = mix(hips.at[0], chest.at[0], k); ball[1] = mix(tall(hips), tall(chest), k) + 0.275 - me.low; ball[2] = mix(hips.at[2], chest.at[2], k); const x = ball[0], z = ball[2]; if (solid.push(ball, r, null, true) <= 1e-4) continue; if (k < 1) pressed = true; const dx = ball[0] - x, dz = ball[2] - z; chest.at[0] += dx * k; chest.at[2] += dz * k; hips.at[0] += dx * (1 - k); hips.at[2] += dz * (1 - k); moved += Math.hypot(dx, dz); }
      const dx = chest.at[0] - hips.at[0], dz = chest.at[2] - hips.at[2], long = Math.hypot(dx, dz) || 1e-6, flat = spanned(), off = (long - flat) / long; hips.at[0] += dx * off * 0.7; hips.at[2] += dz * off * 0.7; chest.at[0] -= dx * off * 0.3; chest.at[2] -= dz * off * 0.3; pushed += moved; if (moved < 2e-4) break;
    }
    if (Math.hypot(chest.at[0] - hips.at[0], chest.at[2] - hips.at[2]) > 0.05) me.turn = Math.atan2(hips.at[2] - chest.at[2], chest.at[0] - hips.at[0]); return pushed;
  }
  // Her head: first how far it gets from her shoulders before it meets something, so that it never is on the other side of a wall, then the ball round it. Whatever it meets moves her shoulders back. Going up she carries it higher, or the edge of the step after the next one would be a wall to her: from standing right before it she could not set off.
  const SIDES = [0, 0.055, -0.055]; function headOut() {
    const { chest } = me, way = me.turn + me.chestWay, c = Math.cos(way), s = Math.sin(way), foot = tall(chest) + 0.4 * clamp(tall(chest) - tall(me.hips), 0, 0.2), y = foot + 0.355 - me.low * 1.25, far = NOSE + HEAD; let moved = 0; for (const o of SIDES) { const h = solid.ray(chest.at[0] + s * o, y, chest.at[2] + c * o, c, 0, -s, far); if (!h) continue; const l = Math.hypot(h.nx, h.nz); if (l < 0.35) continue; const nx = h.nx / l, nz = h.nz / l, into = -(c * nx - s * nz); if (into < 0.05) continue; const by = (far - h.t) * into; chest.at[0] += nx * by; chest.at[2] += nz * by; moved += by; }
    ball[0] = chest.at[0] + c * NOSE; ball[1] = foot + 0.395 - me.low * 1.35; ball[2] = chest.at[2] - s * NOSE; const x = ball[0], z = ball[2]; if (solid.push(ball, HEAD, null, true) > 1e-4) { chest.at[0] += ball[0] - x; chest.at[2] += ball[2] - z; moved += Math.hypot(ball[0] - x, ball[2] - z); } return moved;
  }
  // How far apart hips and shoulders are on the ground: less on stairs, and less when her back is bent.
  const spanned = () => { const dy = clamp(me.chest.at[1] - me.hips.at[1], -LONG * 0.85, LONG * 0.85), bent = Math.max(0.1, me.chestWay - me.hipWay); return Math.sqrt(LONG * LONG - dy * dy) * (1 - 0.06 * bent * bent); };

  // ---- on her feet ------------------------------------------------------------------------------------------------------------------------------
  // The nearest way to the one she is told that has a floor she can go on to. What stands in the way she slides along by being pushed; this is for edges, and for what is too low.
  const ASIDE = [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.1, -1.1]; let kept = 0, reason = "";
  function open(way, far) {
    const { at } = me.chest; reason = ""; let best = null, cost = 9; for (const off of ASIDE) { const a = way + off, f = fits(at[0] + Math.cos(a) * far, at[2] - Math.sin(a) * far, at[1], a); if (f === null) { if (!off) reason = under(at[0] + Math.cos(a) * far, at[2] - Math.sin(a) * far, at[1], a) === null ? "edge" : "low"; continue; } const c = Math.abs(off) + (off && Math.sign(off) !== Math.sign(kept) && kept ? 0.3 : 0); if (c < cost) { cost = c; best = off; } if (!off) break; } if (best !== null) kept = best; return best;
  }

  // Standing across a wall, all four paws on it: one end of her hangs over its edge, and what carries that end is a little nearer to the other one.
  function overEdge(e) { const way = e === me.hips ? 1 : -1, c = Math.cos(me.turn) * way, s = Math.sin(me.turn) * way; for (const d of [0.04, 0.08, 0.12, 0.16, 0.20]) { const f = on(e.at[0] + c * d, e.at[2] - s * d, e.at[1]); if (f !== null && Math.abs(f - e.at[1]) < 0.08) return f; } return null; }
  function settle(e, dt) {
    // Her body goes after the floor like something on a spring, a little ahead of it when she moves, so that it does not lag behind on stairs.
    const goal = e.floor, w = 21 + (e.floor > e.at[1] ? 9 * Math.min(me.speed, 4) : 0), off = e.at[1] - goal, t = (e.up + w * off) * dt, k = Math.exp(-w * dt); e.at[1] = goal + (off + t) * k; e.up = (e.up - w * t) * k; if (Math.abs(e.at[1] - goal) > 0.7) { e.at[1] = goal; e.up = 0; }
  }

  // What stands in her way she goes round or along by herself: a post, the leg of a table, the frame of a door, the bars of a banister. While the way she is told is shut she takes the nearest one to the side of it that is open for a forearm's length, step after step on stairs, and keeps to that side. skirt: how far off the way she is told that is. waits: how long until she tries again when it was in vain, and twice as long each time, or pressed against a shelf she would sway to and fro for ever.
  const OFF = [0.25, 0.5, 0.75, 1.0]; let skirt = 0, looks = 0, waits = 0, vain = 0.25, tried = 0, nowhere = 0, turns = false; const last = { at: [0, 0], turn: 0, t: 0 }; const since = { at: [0, 0], t: 0 };
  function opens(way) { const [x, y, z] = me.chest.at, c = Math.cos(way), s = Math.sin(way); let high = y; return [0.12, 0.24, 0.36].every((d) => { const px = x + c * d, pz = z - s * d, f = under(px, pz, high, way); if (f === null) return false; high = Math.max(f, high - 0.1); return !solid.touches(px, high + 0.28, pz, 0.095) && (d < 0.2 || !solid.touches(px + c * 0.1, high + 0.395, pz - s * 0.1, HEAD)); }); }
  function round(dt) {
    if (Math.abs(wrap(told.way - tried)) > 0.3) { tried = told.way; waits = 0; vain = 0.25; } waits = Math.max(0, waits - dt); const { at } = me.chest;
    if (!skirt) { if (waits > 0 || nowhere < 0.2) return 0; since.at = [at[0], at[2]]; since.t = 0; looks = 0; skirt = wrap(me.turn - told.way) < 0 ? -1e-3 : 1e-3; }
    since.t += dt; if (since.t > 0.6) { if (Math.hypot(at[0] - since.at[0], at[2] - since.at[1]) < 0.12) { skirt = 0; waits = vain; vain = Math.min(8, vain * 4); return 0; } since.at = [at[0], at[2]]; since.t = 0; vain = 0.25; }
    if ((looks -= dt) <= 0) { looks = 0.08; if (opens(told.way)) return (skirt = 0); const side = Math.sign(skirt), first = Math.abs(skirt) < 0.01; let best = 0; find: for (const o of OFF) for (const q of first ? [side, -side] : [side]) if (opens(told.way + q * o)) { best = q * o; break find; } if (!best) { skirt = 0; waits = vain; vain = Math.min(8, vain * 4); return 0; } skirt = best; stand = null; }
    return skirt;
  }
  // Whether she cannot face that way at all: a wall is right before her, and behind her there would be nothing to stand on. On a window sill she stays lengthwise, or the pane would push her off it backwards.
  function cramped(way) { const [x, y, z] = me.chest.at, c = Math.cos(way), s = Math.sin(way); if (!solid.ray(x, y + 0.30, z, c, 0, -s, NOSE + HEAD)) return false; const f = on(x - c * LONG, z + s * LONG, y); return f === null || f < y - 0.15; }
  // Going slowly she turns about a place behind her shoulders, so that hips and shoulders both have only a part of the way to go. Not where her hips would come off an edge or against something by it.
  function swings(hx, hz, c, s) { const goal = 0.36 * soft((0.95 - me.speed) / 0.55); if (goal > 0.02 && Math.abs(me.spin) > 0.3) { const by = Math.sign(me.spin) * 0.09, x = hx + s * by, z = hz + c * by, f = on(x, z, me.hips.at[1]); if (f === null || Math.abs(f - me.hips.floor) > 0.05 || solid.touches(x, me.hips.at[1] + 0.275 - me.low, z, WIDE)) return 0; } return goal; }
  // In a tight place she cannot swing round her hips: she turns on the spot, her hips going the other way (tight), then tries it the other way round (flips: how often), and where she is told to go back she backs out.
  // Told to go nearly straight back, both ways round are as far, and with every sway of her shoulders the other one would be the shorter: she keeps to the one she has begun.
  let begun = 0; function farRound(off) { if (Math.abs(off) < 2) { begun = 0; return off; } begun ||= Math.sign(off); if (Math.sign(off) !== begun) off += begun * 2 * Math.PI; if (other && Math.abs(off) > Math.PI) { other = false; off -= begun * 2 * Math.PI; begun = -begun; } return off; }
  let tight = 0, flips = 0, other = false, faced = 0, spun = 0, brink = 0, braced = null;
  // Askew between a wall and a corner she is held at her hips and her back though the way is open to her shoulders, and with every turn towards where she is told to go she wedges herself in again. For a moment she does not turn (slack): what presses on her lays her straight, and she gets through.
  let slack = 0;
  // On the top of a wall there is no ground beside her to walk round on. Where she would stand just as well the other way round she turns about her middle, and her shoulders and her hips go out over the edges for a moment. pivots: which way that is, what she was told then, and for how long. Once begun she does it to the end, or she would be left lying across a rail.
  let pivots = null; const carries = (way) => { const [x, y, z] = me.at, c = Math.cos(way), s = Math.sin(way); return on(x, z, y) !== null && [LONG - MIDDLE, -MIDDLE].every((d) => under(x + c * d, z - s * d, y, way) !== null); };
  // With an edge on the side she has to come round to she goes no further, brakes straight on if she is fast, and then turns on the spot: turning as she goes she would be carried over it. Beside a wall there is no edge.
  const careful = (turnBy) => { if (pivots || Math.abs(turnBy) < 0.9) return false; const [x, y, z] = me.chest.at, o = Math.sign(turnBy), s = o * Math.sin(me.turn), c = o * Math.cos(me.turn); return [0.15, 0.30].some((d) => on(x - s * d, z - c * d, y) === null && solid.sees(x, y + 0.2, z, x - s * d, y + 0.2, z - c * d)); };
  // With her head behind a flower pot by a wall she can turn neither way, and whoever held a key to one side held it for nothing. When she has got nowhere for a moment (JAMMED, seconds) though she is told to go somewhere else than ahead, and something presses on her all the while or there are walls on both sides, she backs out by her own length. After that she can turn.
  const JAMMED = 0.5, jam = { at: [0, 0], way: 0, t: 0, held: 0, out: 0, from: null }; function backsOut(dt, off, held) {
    const [x, y, z] = me.at; if (told.much < 0.3 || told.errand || pivots || braced !== null || edge > 0) { Object.assign(jam, { at: [x, z], t: 0, held: 0, out: 0 }); return; }
    if (jam.out > 0) { jam.out -= dt; if (Math.hypot(x - jam.from[0], z - jam.from[1]) > LONG * 1.15 || Math.abs(off) < 0.5) jam.out = 0; if (jam.out <= 0) Object.assign(jam, { at: [x, z], t: 0, held: 0, out: 0 }); return; }
    if (Math.abs(off) < 0.7 || Math.abs(wrap(told.way - jam.way)) > 0.3 || Math.hypot(x - jam.at[0], z - jam.at[1]) > 0.14) { Object.assign(jam, { at: [x, z], way: told.way, t: 0, held: 0 }); return; } jam.t += dt; if (held) jam.held += dt; if (jam.t < JAMMED || jam.held < jam.t * 0.5) return;
    const c = Math.cos(me.turn), s = Math.sin(me.turn), { at } = me.hips; if ([0.10, 0.22].every((d) => under(at[0] - c * d, at[2] + s * d, at[1], me.turn) !== null) && !solid.touches(at[0] - c * 0.12, y + 0.28, at[2] + s * 0.12, WIDE * 0.8)) Object.assign(jam, { out: 1.1, from: [x, z] }); else jam.t = jam.held = 0;
  }
  function walk(dt) {
    const { hips, chest } = me, wants = told.much > 0.05, front = me.turn + me.chestWay * 0.5, off = wants ? wrap(told.way - front) : 0, usual = mix(SETS_OFF, TROTS, soft((strolls - STROLLS[0]) / (STROLLS[1] - STROLLS[0]))), most = told.runs ? RUNS : mix(WALKS * clamp(told.much / 0.45), usual, soft((told.much - 0.5) / 0.4)); strolls = wants ? Math.min(3, strolls + dt * (told.runs || me.speed > SETS_OFF * 1.2 ? 2.5 : 1)) : Math.max(0, strolls - dt * 5); let goes = wants ? Math.min(most, me.duck > 0.3 ? CREEPS : 9) : 0, way = told.way, atEdge = false, shut_ = false; if (pivots && ((pivots.t += dt) > 2 || (wants && Math.abs(wrap(told.way - pivots.told)) > 0.6))) pivots = null;
    // Before an edge she stops and looks down. Low ones she goes down by herself, a moment later. From high up she wants to be told: with the jump key at once, or by whoever goes on pressing for long enough to mean it.
    if (pivots) { way = pivots.way; goes = edge = 0; me.across = true; } else if (wants) {
      const far = 0.075 + me.speed * 0.055, there = open(told.way, far), shut = there === null || (reason && Math.abs(there) > 0.6), deep = (shut && reason === "edge" && Math.abs(off) < 0.7) || brink > 0 ? leaps.drop(told.way) : null; atEdge = shut && reason === "edge"; if (shut) goes = 0; else { way = told.way + (round(dt) || there); if (there || skirt) goes *= 0.75; }
      // Told to turn to something that lies beyond an edge, she turns and stays on it.
      if (deep !== null && !(told.errand && told.much < 0.1)) { edge += dt; if (edge > (deep < HOPS ? 0.05 : deep < HIGH ? 0.42 : MEANS_IT) && me.landed > 0.15) { edge = 0; leaps.down(told.way); return; } } else edge = Math.max(0, edge - dt * 3);
    } else { edge = skirt = waits = 0; vain = 0.25; }
    if (braced !== null) { if (!wants || Math.abs(wrap(told.way - braced)) > 0.3) braced = null; else { goes = 0; brink = 0.12; } }
    if (wants && !pivots && braced === null && Math.abs(wrap(way - me.turn)) > 0.35 && cramped(way)) { const { at: [x, y, z] } = chest; shut_ = Boolean(solid.ray(x, y + 0.20, z, -Math.cos(way), 0, Math.sin(way), LONG)); goes = 0; way = front; }          // shut_: it is a wall that is behind her there, and no edge
    if (jam.out > 0) { goes = 0; way = front; } const least = pivots || (wants && braced === null) ? farRound(wrap(way - front)) : 0, hardly = wants && Math.abs(least) > 0.6 && me.speed < 0.7 && Math.abs(spun) > 0.8 * dt && wrap(me.turn - faced) * Math.sign(spun) < 0.35 * Math.abs(spun); tight = hardly ? tight + dt : Math.max(0, tight - dt * 1.2); if (tight > 0.62) { other = !other; tight = 0.2; flips += 1; } if (Math.abs(least) < 0.7) { other = false; flips = 0; } faced = me.turn; const turnBy = other ? least - Math.sign(least) * 2 * Math.PI : least, onSpot = soft((tight - 0.05) / 0.12), fastest = pivots ? PIVOTS : me.speed < 0.6 ? QUICKEST : clamp(7.4 / me.speed, 2.6, QUICKEST), cares = careful(turnBy); slack = wants && pressed && !skirt && nowhere >= 0.2 && Math.abs(least) < 0.6 ? 0.4 : Math.max(0, slack - dt); const wish = slack || (cares && me.speed > 0.3) ? 0 : clamp(turnBy * 8, -fastest, fastest); if (cares) { goes = 0; if (me.speed < 0.3 && carries(way)) pivots = { way, told: told.way, t: 0 }; } me.spin = toward(me.spin, wish, (me.speed > 2.5 ? 34 : 60) * dt);
    // Turning, she is slower, and nearly on the spot when it is far round. On stairs and in low places she takes care.
    goes *= clamp((1.95 - Math.abs(turnBy)) / 1.4, 0.12, 1) * (1 - onSpot) * (1 - 0.42 * clamp(Math.abs(chest.at[1] - hips.at[1]) / 0.22)); const was = me.speed; me.speed = goes > me.speed ? Math.min(goes, me.speed + (told.runs ? SPRINTS : HASTE) * dt) : Math.max(goes, me.speed - STOPS * dt); me.haste = (me.haste ?? 0) + ((me.speed - was) / dt - (me.haste ?? 0)) * (1 - Math.exp(-dt * 12));
    // Her shoulders go where they face and swing round her hips. half: how much of the turn her hips do instead, going the other way.
    const cx = chest.at[0], cz = chest.at[2], hx = hips.at[0], hz = hips.at[2], c = Math.cos(me.turn), s = Math.sin(me.turn), side = me.spin * LONG, half = pivots ? MIDDLE / LONG : Math.max(0.5 * onSpot, swings(hx, hz, c, s)); spun = me.spin * dt; me.backs = toward(me.backs, (told.backs || jam.out > 0 || (onSpot === 1 && Math.cos(least) < -0.1)) && under(hx - c * 0.1, hz + s * 0.1, hips.at[1], me.turn) !== null ? BACKS : 0, 3 * dt); const along = me.speed - me.backs; chest.at[0] += (c * along - s * side * (1 - half)) * dt; chest.at[2] += (-s * along - c * side * (1 - half)) * dt; hips.at[0] += (c * along + s * side * half) * dt; hips.at[2] += (-s * along + c * side * half) * dt;
    backsOut(dt, off, keepOut() > 1e-4 || shut_); brink = Math.max(0, brink - dt);
    // At an edge her shoulders do not go past it, by walking or by turning, and turning on the spot does not take her hips off either: on the narrow top of a wall she stands across it as far as that goes, and then she is still.
    // The side of a gutter is no edge, though no paw can stand on that hair's breadth: there is ground again right behind it.
    const gone_ = (e, x, z) => { if (!e.there || on(e.at[0], e.at[2], e.at[1]) !== null || on(x, z, e.at[1]) === null) return false; const dx = e.at[0] - x, dz = e.at[2] - z, l = Math.hypot(dx, dz) || 1; return ![0.02, 0.04].some((d) => on(e.at[0] + (dx / l) * d, e.at[2] + (dz / l) * d, e.at[1]) !== null); }; if (pivots) { const off = Math.abs(wrap(way - me.turn)); if (off < 0.05 || (wants && off < 0.4 && [chest, hips].every(({ at }) => on(at[0], at[2], at[1]) !== null))) pivots = null; } else if ((atEdge || edge > 0 || me.speed < 0.3) && !me.backs && (gone_(chest, cx, cz) || (me.speed < 0.05 && gone_(hips, hx, hz)))) { chest.at[0] = cx; chest.at[2] = cz; hips.at[0] = hx; hips.at[2] = hz; me.turn = Math.atan2(hz - cz, cx - hx); me.spin = 0; me.speed = 0; brink = 0.12; if (atEdge || edge > 0) braced = told.way; else if (Math.abs(least) > 0.5 && carries(way)) pivots = { way, told: told.way, t: 0 }; }
    const gone = Math.hypot(chest.at[0] - cx, chest.at[2] - cz), meant = Math.hypot(me.speed, side) * dt;
    // What she runs into takes her speed. Knee-high things she hops onto.
    if (wants && meant > 1e-5 && gone < meant * 0.55 && Math.abs(turnBy) < 0.8) { wall += dt; if (wall > 0.06) me.speed = Math.min(me.speed, Math.max(0, gone / dt)); if (wall > 0.10 && !told.errand && me.landed > 0.25 && !(me.ducks > 0.1) && (tries -= dt) < 0) { tries = 0.12; if (leaps.step(told.way, HOPS)) { wall = 0; return; } } } else wall = Math.max(0, wall - dt * 4);

    // What is under both ends, looked for a little ahead of them. Whoever stands half beside the top of a wall is drawn back over it, and whoever turns round up there is carried by what is under her middle, whatever stands lower beside the wall.
    const lead = 0.075; for (const e of [chest, hips]) { const x = e.at[0] + clamp(e.v[0] * lead, -0.14, 0.14), z = e.at[2] + clamp(e.v[2] * lead, -0.14, 0.14); let f = (solid.sees(e.at[0], e.at[1] + 0.2, e.at[2], x, e.at[1] + 0.2, z) ? under(x, z, e.at[1], me.turn, STEP, REACH + 0.02) : null) ?? under(e.at[0], e.at[2], e.at[1], me.turn, STEP, REACH + 0.02) ?? (me.across ? overEdge(e) : null); if (pivots) f = on(me.at[0], me.at[2], me.at[1]) ?? f; e.there = f !== null; if (f !== null) { e.floor = f; if (Math.abs(aside) > 0.02 && !pivots) { const by = Math.sign(aside) * Math.min(Math.abs(aside), dt * 0.35); e.at[0] += Math.sin(me.turn) * by; e.at[2] += Math.cos(me.turn) * by; } } settle(e, dt); }
    if (me.across && [hips, chest].every(({ at }) => on(at[0], at[2], at[1]) !== null)) me.across = false;
    // One end of her far below the other is no way to walk: she jumps down after it.
    if (Math.abs(chest.at[1] - hips.at[1]) > 0.33) { leaps.slip(chest.at[1] < hips.at[1] ? 1 : -1); return; }
    // A place that only holds one end of her and is too small for more is no place to stay: she goes down from it.
    halves = chest.there !== hips.there && me.speed < 0.4 ? halves + dt : 0; if (halves > 0.7) { halves = 0; leaps.slip(hips.there ? 1 : -1); return; }
    // Nothing under her hips: they are drawn after her shoulders. Nothing under her shoulders either: she falls.
    if (!chest.there && !hips.there) { leaps.fall(); return; } if (!hips.there) { hips.floor = Math.min(hips.floor, chest.floor); if (me.speed < 0.3) { hips.at[0] += c * dt * 0.5; hips.at[2] -= s * dt * 0.5; const f = fits(chest.at[0] + c * 0.06, chest.at[2] - s * 0.06, chest.at[1], me.turn); if (f !== null) { chest.at[0] += c * dt * 0.5; chest.at[2] -= s * dt * 0.5; } } } if (!chest.there) { chest.floor = Math.min(chest.floor, hips.floor); if (me.speed < 0.3) { chest.at[0] -= c * dt * 0.5; chest.at[2] += s * dt * 0.5; hips.at[0] -= c * dt * 0.5; hips.at[2] += s * dt * 0.5; } }
    if (!stand?.high) duck(dt); bends(dt, wants ? turnBy : 0);
  }

  // She makes herself as low as what is over her asks for, her head first. Over a rim that stands on the ground and is lower than her chin (a bucket) she holds her head, there is no way under it. At water her head goes down to it by itself, and the spout over the bucket does not count: she would have to duck under it only if she went on, over the rim. How much room there is ahead is measured from the floor there, step after step, or the next stair would be a ceiling to her; and only as far as she can see from her shoulders, or the coping of a wall would be one, over the inside of that wall.
  function duck(dt) {
    const { hips, chest } = me, way = me.turn + me.chestWay, c = Math.cos(way), s = Math.sin(way), y = Math.max(chest.at[1], chest.floor); let need = 0, stands = y;
    if (!me.atWater) for (const d of [0.06, 0.15, 0.24, 0.30 + 0.09 * Math.min(me.speed, 2)]) { const x = chest.at[0] + c * d, z = chest.at[2] - s * d; if (![y + 0.2, stands + STEP + 0.12].some((h) => solid.sees(chest.at[0], y + 0.2, chest.at[2], x, h, z))) break; stands = Math.max(stands, solid.floor(x, stands + STEP, z, STEP + 0.1) ?? -99); const lower = HEAD_TALL - 0.17 - solid.over(x, stands + 0.17, z, HEAD_TALL - 0.17); if (lower > need && (solid.crest(x, stands + HEAD_TALL, z, HEAD_TALL) - stands > 0.305 || solid.sees(chest.at[0], y + 0.12, chest.at[2], chest.at[0] + c * 0.4, y + 0.12, chest.at[2] - s * 0.4))) need = lower; } for (const k of [0, 0.5, 1]) { const high = mix(Math.max(hips.at[1], hips.floor), y, k); need = Math.max(need, TALL - 0.15 - solid.over(mix(hips.at[0], chest.at[0], k), high + 0.15, mix(hips.at[2], chest.at[2], k), TALL - 0.15)); }
    const goal = clamp(need / DUCKS); me.ducks = goal; me.duck += (goal - me.duck) * (1 - Math.exp(-dt * (goal > me.duck ? 18 : 7))); me.low = me.duck * DUCKS;
  }
  // Her back bends into a turn, shoulders first, hips after them, and her body leans into it when she is fast.
  function bends(dt, turnBy) {
    const goal = clamp(me.spin * 0.120 + turnBy * 0.125, -0.72, 0.72); me.chestWay += (goal - me.chestWay) * (1 - Math.exp(-dt * 13)); me.hipWay += (-0.72 * me.chestWay - me.hipWay) * (1 - Math.exp(-dt * 8)); me.roll += (clamp(-me.spin * me.speed * 0.022, -0.24, 0.24) - me.roll) * (1 - Math.exp(-dt * 9));
    me.pitch += (clamp((me.haste ?? 0) * 0.012, -0.12, 0.09) - me.pitch) * (1 - Math.exp(-dt * 10));
  }
  // What a landing presses together springs back.
  function give(dt) { for (const [name, w] of [["dipFore", 12], ["dipHind", 11]]) { const which = name === "dipFore" ? "fore" : "hind", x = me[name], v = soften[which], t = (v + w * x) * dt, k = Math.exp(-w * dt); me[name] = clamp((x + t) * k, -0.02, 0.15); soften[which] = (v - w * t) * k; } }

  // Whatever she does, neither end of her ever goes through a face: a wall is hollow, and whoever is inside one falls out of the world.
  const kept_ = [[0, 0, 0], [0, 0, 0]], ends_ = [me.chest, me.hips], whole = () => { const y = 0.262 - me.low, { chest, hips } = me; return solid.sees(chest.at[0], tall(chest) + y, chest.at[2], hips.at[0], tall(hips) + y, hips.at[2]); }, wasWhole = () => { const y = 0.262 - me.low, [c, h] = kept_; return solid.sees(c[0], c[1] + y, c[2], h[0], h[1] + y, h[2]); }, back_ = (i) => { for (let k = 0; k < 3; k += 1) ends_[i].at[k] = kept_[i][k]; }; const note = () => { for (const [i, e] of [me.chest, me.hips].entries()) for (let k = 0; k < 3; k += 1) kept_[i][k] = e.at[k]; };
  function holdBack() {
    let held = false; for (const [i, e] of [me.chest, me.hips].entries()) { const y = 0.26 - me.low + tall(e) - e.at[1]; const [x0, y0, z0] = kept_[i], dx = e.at[0] - x0, dy = e.at[1] - y0, dz = e.at[2] - z0, l = Math.hypot(dx, dy, dz); if (l < 1e-6 || l > 1.5) continue; const h = solid.ray(x0, y0 + y, z0, dx / l, dy / l, dz / l, l + 0.02); if (!h) continue; held = true; const k = Math.max(0, h.t - 0.03) / l; e.at[0] = x0 + dx * k; e.at[2] = z0 + dz * k; if (me.doing !== "walk") { e.at[1] = y0 + dy * k; leaps.hits(h.nx, h.ny, h.nz); } }
    // In the air she slides over the top of a wall that has come between her shoulders and her hips.
    if (me.doing === "fly" && !whole() && wasWhole()) for (const up of [0.03, 0.03, 0.05, 0.08]) { for (const e of ends_) e.at[1] += up; leaps.lifts(); if (whole()) break; }
    // Nor is there ever a wall between them. When one has come between, first her hips stay where they were, then her shoulders, then all of her. What was between them already does not hold her: she walks out of it.
    if (!whole() && wasWhole()) { held = true; const now = ends_.map((e) => [...e.at]); back_(1); if (!whole()) { back_(0); for (let k = 0; k < 3; k += 1) me.hips.at[k] = now[1][k]; if (!whole()) back_(1); } if (me.doing !== "walk") leaps.hits(-Math.cos(me.turn), 0, Math.sin(me.turn)); }
    if (held) { const dx = me.chest.at[0] - me.hips.at[0], dz = me.chest.at[2] - me.hips.at[2]; if (Math.hypot(dx, dz) > 0.05) me.turn = Math.atan2(-dz, dx); if (me.doing === "walk") me.speed *= 0.5; } return held;
  }

  // On the ground nothing takes her further in one step than she could go herself: what she stands against pushes her off bit by bit. For a moment (eases, seconds) even softer, when somebody has called her away from standing up against something: her head is in it then.
  const EASES = 0.3; let eases = 0; function gently(h) { eases -= h; const most = eases > 0 ? Math.max(me.speed, 1) * 1.3 * h : Math.max(me.speed, 2) * 1.6 * h + 0.012; for (const [i, e] of ends_.entries()) { const [x, , z] = kept_[i], dx = e.at[0] - x, dz = e.at[2] - z, l = Math.hypot(dx, dz); if (l > most) { e.at[0] = x + (dx / l) * most; e.at[2] = z + (dz / l) * most; } } const dx = me.chest.at[0] - me.hips.at[0], dz = me.chest.at[2] - me.hips.at[2]; if (Math.hypot(dx, dz) > 0.05) me.turn = Math.atan2(-dz, dx); }

  // Whoever has come to a stand stays there. With one end of her on the edge of a stair, the step under her paws and the wall beside her took turns with her otherwise: her hips went two centimetres to and fro, twelve times a second. The same when somebody presses her on against something that does not give way. She stands when she has got nowhere: when the middle of the places she was at in the second half of that time is the middle of those in the first. After that only another key moves her, and no push: ducked or not she would touch something else each time.
  let stand = null; function stays(h) {
    const wants = told.much > 0.05, now = [me.chest.at[0], me.chest.at[2], me.hips.at[0], me.hips.at[2]], long = wants ? 0.6 : 0.4;
    if (!stand || stand.wants !== wants || (wants && Math.abs(wrap(told.way - stand.way)) > 0.05) || (!stand.high && now.some((v, i) => Math.abs(v - stand.at[i]) > 0.15))) stand = { at: now, turn: 0, way: told.way, wants, t: 0, went: [0, 0, 0, 0], high: null };
    if (!stand.high) { const half = stand.t < long / 2 ? -h : h; now.forEach((v, i) => { stand.went[i] += (v - stand.at[i]) * half; }); if ((stand.t += h) < long) return; if (stand.went.some((v) => Math.abs(v) > 0.03 * (long / 2))) { stand = null; return; } Object.assign(stand, { at: now, turn: me.turn, high: ends_.map((e) => [e.at[1], e.floor]) }); }
    ends_.forEach((e, i) => { e.at[0] = stand.at[i * 2]; e.at[2] = stand.at[i * 2 + 1]; [e.at[1], e.floor] = stand.high[i]; e.up = 0; e.there = true; }); me.turn = stand.turn; me.speed = me.spin = 0; duck(h);
  }

  // ---- once a frame --------------------------------------------------------------------------------------------------------------------------
  function move(dt) {
    const wants = told.much > 0.05; wayBack(dt, told.jumps); if (wants || told.jumps) { idle = 0; told.stays = null; } else if (me.watches) idle = 0; else idle += dt; if (told.jumps) { asked = 0.22; told.jumps = false; }
    // Before she goes down, whoever draws her has to have seen her stand there once: that is when a pose is taken (cat.js).
    const rested = me.doing === "rest" && told.stays === stayed;
    // Told to stay in another way than before she gets up first, or whoever sits there already would go on sitting where she is to lie.
    if (told.stays !== stayed) { const stood = stayed?.stands; stayed = told.stays; if (stayed) { idle = 0; if (me.doing === "rest") { me.doing = "rise"; me.t = 0; } } else if (stood && me.doing === "rest") { idle = 0; me.doing = "walk"; me.t = 0; perched = false; eases = EASES; } }
    for (let left = Math.min(dt, 0.1); left > 1e-6;) {
      const h = Math.min(left, 1 / 90); left -= h; asked -= me.doing === "rise" || me.doing === "rest" ? 0 : h; me.t += h; me.landed += h; give(h); note(); const faced = me.turn, stood = me.doing === "walk" || me.doing === "gather";
      if (me.doing === "rest" || me.doing === "rise") {
        // Where she is to stand up against something she stays on her feet, and straightens up out of whatever she ducked under on the way there (stands, upright.js).
        if (me.doing === "rest") { me.speed = 0; me.spin = 0; for (const e of ends_) e.v.fill(0); if (told.stays?.turn !== undefined) turnOnSpot(told.stays.turn, h, 3.2); if (told.stays?.at) { shuffle(told.stays.at, h); perched = true; } if (wants || asked > 0 || (told.stays === null && idle === 0)) { me.doing = "rise"; me.t = 0; } else if (told.stays?.stands) { me.duck *= Math.exp(-9 * h); me.low = me.duck * DUCKS; } else if (!told.stays?.at || me.seated > 0 || (rested && Math.abs(wrap(told.stays.turn - me.turn)) < 0.3)) me.seated = Math.min(1, me.seated + h / SITS); }
        if (me.doing === "rise") { me.seated = Math.max(0, me.seated - h / RISES); if (me.seated === 0) { me.doing = "walk"; me.t = 0; if (told.stays?.at) perched = false; else if (perched) hopsOff(); } }
      } else if (me.doing === "walk" && told.stays?.at && !wants && asked <= 0) {
        // Whatever has taken her away from there meanwhile, she hops: shuffle is for the last bit only.
        const { at, turn } = told.stays; if (Math.hypot(at[0] - me.at[0], at[2] - me.at[2]) > BESIDE || Math.abs(at[1] - me.at[1]) > 0.12) leaps.back(at, turn, true, leaps.bow(at, BOWS) ?? undefined); else { me.doing = "rest"; me.t = 0; }
      } else if (me.doing === "walk") {
        // A key pressed a little early is remembered, and who holds it goes on from one place to the next.
        if (asked > 0 && me.landed > 0.06 || (told.holds && me.landed > 0.24 && me.landed < 0.9 && leaps.target?.rise > 0.3) || (told.holds && wants && me.landed > 0.18 && me.landed < 1.2 && leaps.target && !leaps.target.down && !leaps.target.clings)) { asked = 0; leaps.jump(wants ? told.way : me.turn); } else { walk(h); if (me.doing === "walk" && !wants && me.speed < 0.02 && idle > (told.stays ? 0.05 : SITS_AFTER) && me.duck < 0.1 && !me.across && me.chest.there && me.hips.there) { me.doing = "rest"; me.t = 0; } }
      } else { if (me.doing === "climb" && asked > 0 && me.t > 0.12) { asked = 0; leaps.off(); } leaps.go(h, soften); }
      if (me.doing !== "walk") { braced = pivots = null; brink = 0; me.across = false; }
      if (stood) gently(h); if (me.doing !== "hang" && !leaps.free && !(perched && me.doing === "rest")) holdBack(); if (me.doing === "walk" && Math.abs(wrap(me.turn - faced)) > 0.30) { back_(0); back_(1); me.turn = faced; me.spin = 0; }
      // Pressed on, what counts is whether she gets anywhere and not how fast she would like to go. Whoever hardly touches the stick may take his time.
      if (me.doing !== "walk" || jam.out > 0 || (wants ? told.much < 0.3 || ((turns || (tight > 0 && flips < 2)) && Math.abs(wrap(told.way - me.turn)) > 0.5) : me.speed > 0.05)) stand = null; else if (stand?.high || (me.chest.there && me.hips.there)) stays(h);
      // How long she has been told to go on and has got nowhere, whatever it is that holds her, and whether she still turns.
      if ((last.t += h) >= 0.1) { const { at } = me.chest, on = Math.hypot(at[0] - last.at[0], at[2] - last.at[1]); nowhere = wants && me.doing === "walk" && on < 0.1 * Math.max(0.1, me.speed * 0.3) ? nowhere + last.t : 0; turns = Math.abs(wrap(me.turn - last.turn)) > 0.05; Object.assign(last, { at: [at[0], at[2]], turn: me.turn, t: 0 }); if (nowhere > 0.15) me.speed = Math.min(me.speed, 0.3); }
      // How fast each end of her goes, from where it really has got to: whoever is wedged in and pushed back does not go at all, however hard somebody presses.
      if (stood && me.doing === "walk") for (const [i, e] of ends_.entries()) for (const q of [0, 2]) e.v[q] += ((e.at[q] - kept_[i][q]) / h - e.v[q]) * (1 - Math.exp(-h * 30));
      middle(); if (!leaps.free) leaps.keeps(h);
    }
    leaps.look(dt, wants ? told.way : me.turn); return me;
  }
  // The way she came: the last places where she stood well. If nothing helps any more, whatever somebody presses, she hops back to one of them. trapped: how long she has been where she is, how many ways were tried, and how often a jump. Whoever only pushes the keys for walking has to have tried nearly all of them, or somebody who looks round in a corner would be hopped out of it.
  const trail = [], trapped = { at: [0, 0, 0], long: 0, ways: 0, jumps: 0 }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  function wayBack(dt, asked) {
    const { at } = me; if (me.doing === "walk" && me.chest.there && me.hips.there && me.duck < 0.4 && me.speed > 0.3 && (!trail.length || far(trail[trail.length - 1].at, at) > 0.45)) { trail.push({ at: [...at], turn: me.turn }); if (trail.length > 24) trail.shift(); }
    if (at[1] < -4) { const last = trail.pop(); if (last) { place(last.at, last.turn); return; } } if ((far(trapped.at, at) > (me.doing === "fly" ? 0.10 : 0.16) && leaps.slips < 3) || ["rest", "hang", "climb"].includes(me.doing)) { Object.assign(trapped, { long: 0, ways: 0, jumps: 0 }); for (let i = 0; i < 3; i += 1) trapped.at[i] = at[i]; return; } const wants = told.much > 0.05; if (!wants && !asked && me.doing === "walk") return;
    trapped.long += dt; if (wants) trapped.ways |= 1 << (Math.round((told.way / Math.PI) * 4) & 7); if (asked) trapped.jumps += 1; let tried = 0; for (let i = 0; i < 8; i += 1) tried += (trapped.ways >> i) & 1;
    if (me.doing === "walk" || me.doing === "gather" ? trapped.jumps < 2 ? trapped.long < 4.5 || tried < 6 : trapped.long < 2.2 || tried < 4 : leaps.slips < 3 && (trapped.long < 1.1 || me.t < 0.8)) return; Object.assign(trapped, { long: 0, ways: 0, jumps: 0 }); me.rescued = (me.rescued ?? 0) + 1; me.before = `${me.doing}${me.jump ? ` ${me.jump.kind}` : ""}`; for (let i = trail.length - 1; i >= 0; i -= 1) { const { at: to, turn } = trail[i]; if (far(to, at) < 0.5) continue; trail.length = i; leaps.back(to, turn); return; }
    // She has not come far enough to have a way back: to the nearest place where she can stand.
    for (const r of [0.6, 1.0, 1.6, 2.4, 3.4]) for (let k = 0; k < 8; k += 1) { const a = me.turn + (k * Math.PI) / 4, x = at[0] + r * Math.cos(a), z = at[2] - r * Math.sin(a), to = solid.sees(at[0], at[1] + 0.45, at[2], x, at[1] + 0.45, z) && spot(x, at[1], z, a, 0.2); if (to && far(to, at) > 0.45) { leaps.back(to, a); return; } }
  }
  // The last centimetres to the exact place where she lies down, while she does. There is room for her there, so what is close by does not hold her while she turns round. What moves under her takes her along (goal: where it was a moment ago, and not where she lay or stood before).
  let perched = false; const goal = [0, 0, 0]; function shuffle([x, y, z], h) { if (!perched) { goal[0] = x; goal[2] = z; } const by = 1 - Math.exp(-h * 9), along = [x - goal[0], z - goal[2]].map((v) => (Math.abs(v) < 0.1 ? v : 0)), dx = along[0] + (x - along[0] - me.at[0]) * by, dz = along[1] + (z - along[1] - me.at[2]) * by; goal[0] = x; goal[2] = z; for (const e of ends_) { e.at[0] += dx; e.at[1] += (y - e.at[1]) * by; e.at[2] += dz; e.floor = e.at[1]; e.up = 0; e.there = true; } }
  // Up from such a place. Where it ends close before her she hops down at once, the way somebody presses. And some are no place to stand on, as the hole in a tyre: from there she hops off in any case, to the nearest floor that has room for her.
  function hopsOff() {
    perched = false; const [x, y, z] = me.at, wants = told.much > 0.05, way = wants ? told.way : me.turn, stands = ends_.every(({ at }) => under(at[0], at[2], at[1], me.turn) !== null); if (stands && (!wants || on(x + 0.45 * Math.cos(way), z - 0.45 * Math.sin(way), y) !== null)) return;
    for (let i = 0; i < (stands ? 3 : 12); i += 1) for (const far of [0.55, 0.8, 1.1]) for (const down of [0, 0.6, 1.2]) { const a = way + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 6), px = x + far * Math.cos(a), pz = z - far * Math.sin(a), to = solid.sees(x, y + 0.4, z, px, y + 0.4, pz) ? spot(px, y - down, pz, a, 0.1) : null; if (to && Math.hypot(to[0] - x, to[2] - z) > 0.4) { asked = 0; leaps.back(to, a); return; } }
  }
  function turnOnSpot(goal, h, most) { const off = wrap(goal - me.turn); if (Math.abs(off) < 0.01) return; const by = clamp(off * 6, -most, most) * h, k = me.turn + by, c = Math.cos(k), s = Math.sin(k), [x, , z] = me.at; me.hips.at[0] = x - c * MIDDLE; me.hips.at[2] = z + s * MIDDLE; me.chest.at[0] = x + c * (LONG - MIDDLE); me.chest.at[2] = z - s * (LONG - MIDDLE); me.turn = k; }

  // The nearest place to a point where she can stand turned that way, with all of her on the floor and nothing against her. Null where there is none.
  function spot(x, y, z, turn, far = 0.6) {
    const c = Math.cos(turn), s = Math.sin(turn); let best = null; for (let r = 0; r <= far; r += 0.06) { for (let k = 0; k < (r ? 12 : 1); k += 1) { const a = (k * Math.PI) / 6, px = x + r * Math.cos(a), pz = z + r * Math.sin(a), f = solid.floor(px, y + 0.35, pz, 1.0); if (f === null) continue; let ok = true; for (const d of [-MIDDLE, 0.04, LONG - MIDDLE]) { const g = solid.floor(px + c * d, f + 0.2, pz - s * d, 0.4); if (g === null || Math.abs(g - f) > 0.12 || solid.touches(px + c * d, g + 0.24, pz - s * d, 0.085)) { ok = false; break; } } if (ok) { const high = f + 0.27, end = LONG - MIDDLE; ok = solid.sees(px - c * MIDDLE, high, pz + s * MIDDLE, px + c * end, high, pz - s * end) && solid.sees(px + c * end, high + 0.08, pz - s * end, px + c * (end + NOSE), high + 0.08, pz - s * (end + NOSE)); } if (!ok || solid.over(px, f + 0.2, pz, 0.4) < 0.16) continue; const cost = r + Math.abs(f - y) * 1.5; if (!best || cost < best.cost) best = { cost, at: [px, f, pz] }; } if (best && best.cost < r) break; } return best?.at ?? null;
  }
  return { me, told, place, move, spot, get target() { return leaps.target; }, get edge() { return edge; }, get atEdge() { return braced !== null || edge > 0.05; }, leaps };
}
