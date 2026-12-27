// ABOUTME: How Cassie gets from one seat to another: she gets up, turns, walks or runs as fast as the way allows, gathers herself, jumps, lands and sits down. While nobody can see her she is there at once.
// ABOUTME: Plain sums that know nothing of the picture, so they can be run by themselves: where she is, which way she faces, how fast she goes and what she is in the middle of.
import { along } from "./walk.js";
import { clamp, mix, soft } from "./way.js";

const [RISES, SITS, GATHERS, GIVES] = [0.53, 0.7, 0.26, 0.07];          // seconds she takes to get up, to sit down, to gather herself before a jump; and the time her legs give way in when she lands
export const PUSHES = 0.08, BEND = 0.0532;          // seconds she takes to push off; how far her body goes down for one measure of crouch, in metres
const [HASTE, STOPS, QUICK, STROLL] = [3.4, 7, 5.2, 2.2];                 // how fast she gets faster and slower (m/s²), how fast she turns on the spot (radians a second), and her pace when she comes into sight (m/s)
const BEHIND = 11;                      // so fast she goes where the house hides her, in metres a second
const SLIDES = 0.13, TAIL = 0.55, NOSE = 0.6;                    // so far her body still goes on over her paws when they have landed on a seat; how far she reaches behind her and ahead of her middle, in metres
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), toward = (now, goal, most) => now + clamp(goal - now, -most, most);

// What she is in the middle of (doing): rest, rise, walk, gather, fly, land. t: for how long. seated: 1 sits, 0 stands. jump, k: the jump she is in and how far through it (0 to 1). crouch: how far she bends her legs, below 0 she
// stretches them. left: how many metres are left to the seat, gone: how many she has come from the last one. ahead: the place she is going to next. skipped: nobody saw how she got where she is.
export function traveller(ways) {
  const me = { at: [0, 0, 0], light: 0, turn: 0, speed: 0, spin: 0, slope: 0, seated: 1, crouch: 0, doing: "rest", t: 0, jump: null, k: 0, seat: "", goal: "", left: 0, gone: 0, ahead: [0, 0, 0], landed: 9, fell: 0, skipped: false, owes: 0 };
  let legs = [], leg = 0, d = 0, wish = "", other = null; const spot = { at: [0, 0, 0], i: 0 }, look = { at: [0, 0, 0], i: 0 };

  function settle(name) { const seat = ways.seats[name]; Object.assign(me, { light: seat.long, turn: seat.turn, speed: 0, spin: 0, slope: 0, seated: 1, crouch: 0, doing: "rest", t: 0, jump: null, seat: name, goal: name, left: 0, gone: 0, landed: 9, owes: 0 }); for (let i = 0; i < 3; i += 1) me.at[i] = me.ahead[i] = seat.p[i]; legs = []; leg = 0; wish = name; other = null; }
  const start = (list) => { legs = list; leg = 0; d = 0; spot.i = look.i = 0; me.left = legs.reduce((sum, l) => sum + (l.ground ? l.total : l.flat), 0); };
  // On to the next piece of her way: a stretch on the ground, a jump, or the seat itself.
  function begin() { const now = legs[leg]; me.t = 0; d = 0; spot.i = look.i = 0; if (!now) { Object.assign(me, { doing: "rest", seat: me.goal, speed: 0, left: 0 }); for (let i = 0; i < 3; i += 1) me.at[i] = ways.seats[me.goal].p[i]; me.light = ways.seats[me.goal].long; return; } me.doing = now.ground ? "walk" : "gather"; if (!now.ground) { me.speed = 0; me.jump = now; } }
  const standing = () => { const now = legs[leg]; return now?.ground ? { p: [...me.at], light: me.light, piece: now.piece[Math.min(spot.i, now.n)], turn: me.turn } : { node: now ? now.a : ways.seats[me.seat].node }; };
  // Somebody has gone somewhere else meanwhile. She takes the new way from where she is; if it lies behind her she stops first.
  function rethink(name) {
    if (name === me.goal) { other = null; return; } if (me.doing === "fly" || me.doing === "land") return;
    if (me.seated > 0) { if (name === me.seat) { Object.assign(me, { goal: name, doing: "rest" }); legs = []; return; } start(ways.way({ node: ways.seats[me.seat].node }, name)); Object.assign(me, { goal: name, doing: "rise", gone: 0 }); return; }
    if (wish !== name) { wish = name; other = null; } if (!other || me.speed < 0.5) other = ways.way(standing(), name); if (!other.length) { me.goal = name; legs = []; leg = 0; begin(); return; }
    const first = other[0], turn = first.ground ? first.turn[0] : first.turn; if (me.doing === "walk" && me.speed > 0.5 && Math.abs(wrap(turn - me.turn)) > 1.3) return; if (me.speed > 0.5) other = ways.way(standing(), name); const { speed } = me; start(other); other = null; me.goal = name; begin(); me.speed = Math.min(speed, legs[0].ground ? speed : 0);
  }

  // Which way she faces from one moment to the next: no faster than a cat steps round, and without a jerk at either end.
  function face(goal, most, dt) { const off = wrap(goal - me.turn), want = clamp(off * 9, -most, most); me.spin = toward(me.spin, want, 60 * dt); let by = me.spin * dt; if (Math.abs(by) > Math.abs(off) && by * off > 0) by = off; me.turn = wrap(me.turn + by); return wrap(goal - me.turn); }

  // As far as nobody can see her, from the tip of her tail to her nose, she does not walk: she is where she would come out again. If that was all outside the window she comes out at once; if it was behind something in the picture, after as long
  // as one expects (owes). Tells whether she is still behind it. hidden: how well a place is hidden, 0 not at all, 1 by the house, 2 because it is outside the window.
  const part = [0, 0, 0], least = (places) => Math.min(places(-TAIL), places(0), places(NOSE)), whole = (p, turn, hidden) => least((off) => { part[0] = p[0] + off * Math.cos(turn); part[1] = p[1]; part[2] = p[2] - off * Math.sin(turn); return hidden(part); }), ahead = (now, from, hidden) => least((off) => hidden(along(now, clamp(from + off, 0, now.total), look).at));
  function unseen(hidden, dt) {
    if (me.goal === me.seat || me.doing === "fly" || me.doing === "land" || !whole(me.at, me.turn, hidden)) { me.owes = 0; return false; } if (me.seated > 0) { me.seated = 0; begin(); } let moved = false, behind = 0;
    for (;;) {
      const now = legs[leg]; if (!now) { settle(me.goal); me.skipped = true; return false; } const step = now.ground ? Math.min(now.total, d + 0.2) - d : now.flat, how = now.ground ? ahead(now, d + step, hidden) : hidden(now.to); if (!how) break;
      me.left -= step; me.gone += step; moved = true; if (how === 1) behind += now.ground ? step : step + Math.abs(now.rise); if (now.ground) { d += step; if (now.total - d > 1e-3) continue; } leg += 1; begin();
    }
    const now = legs[leg]; if (moved && now.ground) { along(now, d, spot); for (let i = 0; i < 3; i += 1) me.at[i] = spot.at[i]; Object.assign(me, { light: spot.light, turn: spot.turn, slope: spot.slope, speed: Math.min(spot.limit, STROLL), doing: "walk", spin: 0 }); } else if (moved) { for (let i = 0; i < 3; i += 1) me.at[i] = now.from[i]; Object.assign(me, { light: now.la, turn: now.turn, slope: 0, speed: 0, spin: 0 }); }
    me.owes = Math.max(0, me.owes - dt) + behind / BEHIND; me.skipped = moved || me.owes > 0; return me.owes > 0;
  }

  // goal: the seat she should be at. still: no movement, she simply is there. busy: she has a paw up and has to put it down before she gets up. hidden: tells of a place how well it is hidden, see unseen().
  function move(dt, goal, { still = false, busy = false, hidden = () => 0 } = {}) {
    me.skipped = false; if (still || !me.goal) { settle(goal); return me; } rethink(goal); me.t += dt; me.landed += dt; if (unseen(hidden, dt)) return me;
    if (me.doing === "rise") { me.seated = busy ? me.seated : Math.max(0, me.seated - dt / RISES); if (me.seated === 0) begin(); else if (me.seated < 0.45) face(legs[0].ground ? legs[0].turn[0] : legs[0].turn, QUICK * (1 - 1.8 * me.seated), dt); }
    const now = legs[leg];
    if (me.doing === "walk") {
      along(now, d, spot); const left = now.total - d, last = leg === legs.length - 1, seat = ways.seats[me.goal]; along(now, Math.min(now.total, d + 0.05 + me.speed * 0.05), look); let goal_ = look.turn; if (last && left < 0.4) goal_ += clamp(wrap(seat.turn - goal_), -1, 1) * soft(1 - left / 0.4) * 0.8;
      // Before she goes anywhere she looks that way, and she slows down when she does not.
      const off = Math.abs(face(goal_, me.speed > 1.2 ? 11 : QUICK, dt)), most = (other ? 0 : Math.max(spot.limit, 0.14)) * clamp((1.25 - off) / 0.8); me.speed = most > me.speed ? Math.min(most, me.speed + HASTE * dt) : Math.max(most, me.speed - STOPS * dt); const step = Math.min(left, me.speed * dt); d += step; me.left -= step; me.gone += step; along(now, d, spot);
      for (let i = 0; i < 3; i += 1) me.at[i] = spot.at[i]; me.light = spot.light; me.slope = spot.slope; if (now.total - d < 0.004) { leg += 1; const next = legs[leg]; begin(); if (next) me.speed = 0; }
    } else if (me.doing === "gather") { me.slope = 0; for (let i = 0; i < 3; i += 1) me.at[i] = now.from[i]; const off = Math.abs(face(now.turn, 6.5, dt)); if (me.t >= GATHERS && off < 0.12) { me.doing = "fly"; me.t = 0; } }
    else if (me.doing === "fly") {
      const last = leg === legs.length - 1, slide = last ? Math.min(SLIDES, now.flat * 0.2) : 0; const pushed = me.t < PUSHES ? (me.t * me.t) / (2 * PUSHES) : me.t - PUSHES / 2; me.k = clamp(pushed / now.long); const share = (me.k * (now.flat - slide)) / Math.max(now.flat, 1e-6); me.speed = (now.flat - slide) / now.long; face(now.turn, 6.5, dt); me.slope = 0;
      for (const i of [0, 2]) me.at[i] = mix(now.from[i], now.to[i], share); me.at[1] = now.from[1] + now.rise * me.k + 4 * now.lift * me.k * (1 - me.k); me.fell = Math.max(0, (4 * now.lift * (2 * me.k - 1) - now.rise) / now.long); me.light = mix(now.la, now.lb, share); me.left -= me.speed * dt; me.gone += me.speed * dt;
      if (me.k >= 1) { me.landed = 0; if (last) { me.doing = "land"; me.t = 0; } else { const { speed } = me; leg += 1; begin(); me.speed = speed; me.jump = now; } }
    } else if (me.doing === "land") { const slide = Math.min(SLIDES, now.flat * 0.2), long = (2 * slide) / Math.max(me.speed, 0.4), t = clamp(me.t / long), share = 1 - (slide / now.flat) * (1 - t) ** 2; for (const i of [0, 2]) me.at[i] = mix(now.from[i], now.to[i], share); me.at[1] = now.to[1]; me.light = mix(now.la, now.lb, share); if (t >= 1) { leg += 1; begin(); } }
    if (me.doing === "rest") { const seat = ways.seats[me.seat], off = Math.abs(face(seat.turn, QUICK * (1 - 0.7 * me.seated), dt)); if (off < 0.5 && me.landed > 2.4 * GIVES) me.seated = Math.min(1, me.seated + dt / SITS); }

    // How far she bends her legs: down before a jump, stretched as she takes off, and giving way when she lands.
    const deep = me.jump ? 0.9 + 0.7 * clamp(me.jump.rise) : 1; if (me.doing === "gather") me.crouch = deep * soft(me.t / (GATHERS * 0.8)); else if (me.doing === "fly") me.crouch = me.t < 0.1 ? mix(deep, -0.6, soft(me.t / 0.1)) : mix(-0.6, 0, soft((me.t - 0.1) / 0.22)); else me.crouch = me.landed < 8 * GIVES ? Math.min(2.6, (me.fell * me.landed * Math.exp(-me.landed / GIVES)) / BEND) : 0;
    const next = legs[leg]; if (me.doing === "walk" && next?.ground) { const far = d + 0.9; along(next, Math.min(next.total, far), look); for (let i = 0; i < 3; i += 1) me.ahead[i] = far > next.total && legs[leg + 1] && !legs[leg + 1].ground ? mix(look.at[i], legs[leg + 1].to[i], clamp((far - next.total) / 0.5)) : look.at[i]; } else if (me.jump && (me.doing === "gather" || me.doing === "fly")) for (let i = 0; i < 3; i += 1) me.ahead[i] = me.jump.to[i]; return me;
  }
  return { me, move, settle };
}
