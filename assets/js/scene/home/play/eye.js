// ABOUTME: The camera behind Cassie. It goes round her as the hand says, comes round behind her again by itself when nobody turns it, and is never in a wall or behind one.
// ABOUTME: Where something is in its way, now or in a moment, it looks down on her more steeply or comes nearer, whichever changes less, and it takes its time to go back. In a corner, where neither helps, it swings round her to a side that is free.
// ABOUTME: Before she goes under something it comes down, and it stays low until it is out again itself. What hides her (hides) thins out (inTheWay in house.js) and it glides past it; it leaps only where it has lost sight of her or does not get out of her fur.
import { clamp, soft, wrap } from "../way.js";

export const LENS = 52;                                                  // how wide it sees from top to bottom, in degrees
// Close to her it sees wider. near: 0 at its place behind her, 1 right over her back.
export const wider = (near) => 12 * soft((near - 0.35) / 0.55);
const [FAR, HIGH, LOW, UP] = [1.62, 0.54, -1.20, 0.55];               // how far behind her it stays, how high over her feet it looks at, how far it looks down and up
const [BALL, SLIM, CLOSE] = [0.085, 0.068, 0.14];                       // so thick is the room it looks for and the room it gets by with; and how much lower it looks at her when it is close
const CLEAR = 0.25;                                                      // nearer to any of the parts of her below it would look into her fur, and play.js would not draw her
const LID = 0.85;                                                        // she is under something that is lower than this over the floor
const SOON = 0.33;                                                       // how far ahead in time it looks whether it will still see her (s)
const [BLINK, BLIND, VEILED] = [0.02, 0.2, 0.17];                        // how long it goes on its way without seeing her, seeing only a bit of her, and with nothing but furniture before her, which thins out, or while it comes nearer to where it sees her or has a free way there: then it glides. After that it leaps there (s)
const [IN, OUT, HURRY] = [14, 4, 26];                                    // how fast it changes its place behind her (spring): more steeply or nearer, back again, and while it does not see her
const SLIDES = 6;                                                        // how fast it goes along what holds it up, at the most (m/s)
const [TILTS, STEPS] = [[0, -0.18, -0.38, -0.60, -0.85, -1.08], [1, 0.86, 0.73, 0.61, 0.50, 0.40, 0.31, 0.22]];   // how much more steeply it may look down, and the shares of its distance that are tried
const UNDER = [0, 0.14, 0.28, 0.44, -0.18, -0.38, -0.60, -0.85, -1.08];  // the same where there is something close over her, a bed or a ceiling: it goes down to her
const DUCKS = 1.6;                                                       // how fast it goes down to look under something, and up again (m/s)
const [ROUND, BAD] = [[0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2.0, -2.0, 2.7, -2.7], 0.62];   // how far round her it looks for a free side, and from what cost on
const NOSE = 0.4;                                                        // so far before her middle a wall stops her
// The parts of her that count as seeing her: so far before her middle, so high over her feet. BACK: how high her middle is.
const [PARTS, BACK] = [[[0.34, 0.42], [0.16, 0.34], [-0.12, 0.34]], 0.30];
const [TAIL, BRUSH] = [[-0.30, 0.48], 0.24];                             // the middle of her tail, seen in the same way, and how near to it the camera has fur before it
const BESIDE = 0.62;                                                     // how far round to her side it stands while she climbs, in radians

export function follower(solid) {
  const eye = { at: [0, 0, 0], yaw: 0, pitch: -0.2, look: [0, 0, 0], tilted: -0.2, near: 0, seen: 0, gap: 9, hides: 0 }; let quiet = 0, wants = FAR, far = FAR, calm = 0, there = null, bad = 0, sides = null, swings = null, back = 0, first = 0, goal = { share: 1, tip: 0, cost: 0, seen: 1 }, wait = 0, close = null, closeFor = 0, lead = 0, dived = 0, now = 1, blind = 0, gone = 0, low = false, soon = null, lost = false, before = null, cap = HIGH, whirl = 0, hand = 0, turned = 0, still = 9, brink = false, since = 0, left = 0, patience = 0.3;
  // hand: how fast the hand turns it (rad/s), turned: how far it has since the last frame, still: how long it has not. brink: she stands before an edge and looks down, and a beam right before it would hide what lies there. since: how long it has had this goal, left: how far it is from there. patience: how long all has to be well before it goes back to a nicer place, and longer each time that one did not last.
  // share, tip: what share of its distance it stands behind her and how much more steeply it looks down, and how fast each changes. goes: how fast she goes along x, y and z. shove: how far what is in its way holds it from its place.
  const share = { is: 1, goes: 0 }, tip = { is: 0, goes: 0 }, goes = [0, 0, 0], shove = [0, 0, 0];
  const ahead = (yaw = eye.yaw, pitch = eye.pitch) => [Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.sin(yaw) * Math.cos(pitch)], spot = [0, 0, 0], put = (yaw, pitch, long) => { const [x, y, z] = ahead(yaw, pitch); spot[0] = eye.look[0] - x * long; spot[1] = eye.look[1] - y * long; spot[2] = eye.look[2] - z * long; return spot; };
  // How high over her feet it looks at: lower while she is low, lower too where it has to be close to her, or it would look over her back, and never into what is over her.
  const lower = (share) => CLOSE * soft((0.50 - share) / 0.26), height = (me) => Math.min(HIGH - lower(share.is) - me.low * 0.9 - 0.18 * (me.seated ?? 0), 0.04 + solid.over(me.at[0], me.at[1] + 0.12, me.at[2], 0.5));
  // Where those parts are: along her back, and upright, a little off the bark, while she hangs on a trunk. Before a wall they reach as far as it lets them (reach), or a place inside a cupboard would show her head well.
  const reach = [1, 1, 1], seenAt = [0, 0, 0], partAt = (me, i) => { const c = Math.cos(me.turn), s = Math.sin(me.turn); if (me.doing === "climb" || me.doing === "hang") { const k = i / 2; for (let q = 0; q < 3; q += 1) seenAt[q] = me.chest.at[q] + (me.hips.at[q] - me.chest.at[q]) * k; seenAt[0] -= c * 0.10; seenAt[1] += 0.40 - 0.08 * k; seenAt[2] += s * 0.10; } else { const [d, high] = PARTS[i], far = d * reach[i], up = BACK + (high - BACK) * reach[i]; seenAt[0] = me.at[0] + c * far; seenAt[1] = me.at[1] + up - me.low; seenAt[2] = me.at[2] - s * far; } return seenAt; };
  const reaches = (me) => { const c = Math.cos(me.turn), s = Math.sin(me.turn), [x, y, z] = me.at; for (let i = 0; i < PARTS.length; i += 1) { const [d, high] = PARTS[i], long = Math.hypot(d, high - BACK), h = solid.ray(x, y + BACK - me.low, z, (c * d) / long, (high - BACK) / long, (-s * d) / long, long + 0.04); reach[i] = h ? Math.max(0, h.t - 0.04) / long : 1; } };
  // How well she is seen from there, 0 to 1. A thin post between them does not matter as long as most of her is free.
  function sees(me, at) { let seen = 0; for (let i = 0; i < PARTS.length; i += 1) if (solid.sees(...partAt(me, i), ...at)) seen += 1; return seen / PARTS.length; }
  const tailAt = (me) => [me.at[0] + Math.cos(me.turn) * TAIL[0], me.at[1] + TAIL[1] - me.low, me.at[2] - Math.sin(me.turn) * TAIL[0]], brushes = (me, [x, y, z]) => { const p = tailAt(me); return Math.hypot(x - p[0], y - p[1], z - p[2]) < BRUSH; };
  const gapFrom = (me, [x, y, z]) => { let least = Infinity; for (let i = 0; i < PARTS.length; i += 1) { const p = partAt(me, i); least = Math.min(least, Math.hypot(x - p[0], y - p[1], z - p[2])); } return least; }, free = (me, at) => gapFrom(me, at) > CLEAR && !solid.touches(...at, SLIM);
  // Whether it is a piece of furniture that hides her from there, and no wall: then there is nothing between them higher up, over that thing. What is close about her does not thin out, so nothing may stand there.
  function through(me, [x, y, z]) { const [mx, my, mz] = me.at, k = 0.42 / Math.hypot(x - mx, y - my - 0.27, z - mz); if (k >= 1 || !solid.sees(mx, my + 0.27, mz, mx + (x - mx) * k, my + 0.27 + (y - my - 0.27) * k, mz + (z - mz) * k)) return false; const over = Math.max(y, solid.over(mx, my + 0.3, mz, 0.85) < 0.85 ? (solid.crest(mx, my + 1.9, mz, 1.9) ?? my) + 0.12 : my + 1.05); return solid.sees(x, y, z, x, over, z) && solid.sees(x, over, z, mx, over, mz); }
  // How much room there is over the floor beside her, or 9 where nothing is over it, where she would not fit or where something stands between.
  const roomAt = ({ at: [x, y, z] }, dx, dz) => { const room = 0.12 + solid.over(x + dx, y + 0.12, z + dz, LID - 0.11); return room > 0.22 && room < LID && solid.sees(x, y + 0.2, z, x + dx, y + 0.2, z + dz) ? room : 9; };
  // soon: where she will be in a moment, if she goes on like this and nothing stops her. low: she is under something, or will be then, or there is something low on the way from her to it, or it is still under there itself.
  function looksUp(me, yaw) {
    const [x, y, z] = me.at, speed = Math.hypot(...goes); let room = 9, k = 0; if (speed > 0.3) { const way = goes.map((v) => v / speed), h = solid.ray(x, y + 0.27, z, ...way, speed * SOON + NOSE); k = Math.max(0, h ? Math.min(speed * SOON, h.t - NOSE) : speed * SOON); if (me.doing === "walk") for (const part of [1 / 3, 2 / 3, 1]) room = Math.min(room, roomAt(me, way[0] * k * part, way[2] * k * part)); k /= speed; }
    low = room < 9 || me.low > 0.04 || roomAt(me, 0, 0) < 9 || [0.4, 0.8, 1.2].some((d) => d < Math.hypot(eye.at[0] - x, eye.at[2] - z) && roomAt(me, -Math.cos(yaw) * d, Math.sin(yaw) * d) < 9) || (eye.at[1] - y < LID && solid.over(...eye.at, 0.6) < 0.6);
    soon = k > 0.02 ? { ...me, at: me.at.map((v, i) => v + goes[i] * k), low: room < 9 ? Math.max(me.low, clamp(0.42 - room, 0, 0.17)) : me.low } : null;
  }
  // The best place for it at this angle: as it stands if she is seen, now and in a moment, wherever she goes or the hand turns it, otherwise steeper or nearer. seen: how well it sees her from there now. Seen badly it costs 1 more, in a moment 1.2, or half of that as long as it still sees her half way there, on the other side of a board that it is under itself, or of a gate or a wall while the hand turns it, half as much; only through the furniture 2 more, and 9 is no place at all.
  // Once it has lost sight of her, what is a long way from where it stands costs more too. Every place is looked at with the height that goes with it (lower), or it would go to and fro between two of them.
  function find(me, yaw, pitch) {
    const deep = low || lost, tilts = deep ? UNDER : TILTS, highest = Math.max(pitch, deep ? 0.36 : 0), turns = Math.abs(hand) > 0.2 && yaw === eye.yaw, stands = (tilt, k, by = 0) => { put(yaw + by, clamp(pitch + tilt, -1.36, highest), far * k); spot[1] += lower(share.is) - lower(k); return spot; }, stay = now < 0.34 && !sides ? 0.8 : 0, costs = (tilt, k) => (1 - k) * 1.0 + Math.abs(tilt) * 0.72 + Math.abs(tilt - goal.tip) * 0.12 + Math.abs(k - goal.share) * 0.10 + stay * (Math.abs(tilt - tip.is) + Math.abs(k - share.is)); let best = null;
    // How well it will see her from there in a moment, or at a part of that: where she will be, and at the angle the hand will have turned it to.
    const later = (tilt, k, part) => {
      let seen = 1; if (soon) { const on = soon.at.map((v, i) => (v - me.at[i]) * part); stands(tilt, k); for (let i = 0; i < 3; i += 1) spot[i] += on[i]; seen = solid.touches(...spot, BALL) ? 0 : sees({ ...soon, at: me.at.map((v, i) => v + on[i]) }, spot); }
      return turns && seen ? Math.min(seen, solid.touches(...stands(tilt, k, clamp(hand * SOON * part, -1, 1)), SLIM) ? 0 : sees(me, spot)) : seen;
    };
    for (const tilt of tilts) { for (const k of STEPS) {
      let cost = costs(tilt, k); if ((best && cost >= best.cost) || gapFrom(me, stands(tilt, k)) < CLEAR || solid.touches(...spot, BALL)) continue; const seen = sees(me, spot); if (seen === 0) continue; if (k < 0.55 && brushes(me, spot)) cost += 0.35; if (brink && yaw === eye.yaw && solid.ray(...spot, ...ahead(yaw, clamp(pitch + tilt, -1.36, highest) + 0.30), 1.2)) cost += 0.8; if ((turns || (low && yaw === eye.yaw)) && now >= 0.34 && !solid.sees(...eye.at, ...spot)) cost += 0.5;
      const all = later(tilt, k, 1), half = turns || all < 0.6 ? later(tilt, k, 0.5) : 1, then = turns ? Math.min(all, half) : all; cost += (1 - Math.min(seen, then)) * 0.35 + (seen < 0.6 ? 1 : 0) + (then < 0.6 ? (half < 0.6 ? 1.2 : 0.6) : 0); if (!best || cost < best.cost) best = { cost, share: k, tip: tilt, seen }; if (seen === 1 && then === 1) break;
    } if (best && best.cost < 0.02) break; }
    // In a corner none of them is free. Then the place beside one of them that is, close to her, or nearly over her back: settle() pushes it out of the wall in the same way.
    if (!best) for (const tilt of [...tilts, -1.15 - pitch, -1.34 - pitch]) for (const k of STEPS) { if (k > 0.5) continue; const cost = 1.2 + costs(tilt, k); if (best && cost >= best.cost) continue; const at = [...stands(tilt, k)], pushed = solid.push(at, SLIM + 0.004); if (pushed < 0.35 && gapFrom(me, at) >= CLEAR && !solid.touches(...at, SLIM) && sees(me, at) > 0.6) best = { cost: Math.min(1.95, cost + pushed), share: k, tip: tilt, seen: 1 }; }
    if (!best) for (const tilt of tilts) for (const k of STEPS) { const cost = 2 + costs(tilt, k); if (!(best && cost >= best.cost) && free(me, stands(tilt, k)) && through(me, spot)) best = { cost, share: k, tip: tilt, seen: 0 }; }
    return best ?? { cost: 9, share: STEPS[STEPS.length - 2], tip: low ? 0.28 : -0.6, seen: 0 };
  }
  // Where the hand turns it to a side on which none of its usual places is free, it goes to the one that will do there as soon as that one does here.
  function foresees(me, next) {
    if (Math.abs(hand) < 0.2 || next.cost < 1) return next; const later = find(me, wrap(eye.yaw + clamp(hand * SOON, -1, 1)), eye.pitch); if (later.seen < 0.6) return next;
    put(eye.yaw, clamp(eye.pitch + later.tip, -1.36, UP), far * later.share); spot[1] += lower(share.is) - lower(later.share); return gapFrom(me, spot) > CLEAR && !solid.touches(...spot, SLIM) && sees(me, spot) > 0.6 ? later : next;
  }
  // Looks at her from this side for the first time.
  const meets = (me, yaw) => { reaches(me); eye.look = [me.at[0], me.at[1] + height(me), me.at[2]]; eye.at = [...eye.look]; looksUp(me, yaw); };
  // Lets something come to rest at a place without going past it, the sooner the higher quick is.
  const spring = (what, to, quick, dt) => { const d = what.is - to, t = (what.goes + quick * d) * dt, e = Math.exp(-quick * dt); what.is = to + (d + t) * e; what.goes = (what.goes - quick * t) * e; };
  const place = () => put(eye.yaw, clamp(eye.pitch + tip.is, -1.36, UP), far * share.is), leaps = () => { eye.look[1] += lower(share.is) - lower(goal.share); tip.is = goal.tip; share.is = goal.share; tip.goes = share.goes = blind = gone = 0; shove.fill(0); };
  // Whether it sees her all the way from where it is to that place. Else it would set out for a nicer one behind a post, lose her, turn round, and begin again.
  const shows = (me, to) => [0.33, 0.67].every((part) => { const k = share.is + (to.share - share.is) * part; put(eye.yaw, clamp(eye.pitch + tip.is + (to.tip - tip.is) * part, -1.36, UP), far * k); spot[1] += lower(share.is) - lower(k); return sees(me, spot) > 0.6; });
  // Where it wants to be.
  const aim = () => { put(eye.yaw, clamp(eye.pitch + goal.tip, -1.36, UP), far * goal.share); spot[1] += lower(share.is) - lower(goal.share); return spot; };
  // Takes it to its place, but out of her fur and out of everything solid, and never through something to where it would not see her: there it goes along what holds it up.
  function settle(me, dt) {
    const was = left; aim(); left = Math.hypot(...eye.at.map((v, i) => v - spot[i])); const nears = left < was - 0.03, at = [...place()], fades = Math.exp(-dt * 6); for (let i = 0; i < 3; i += 1) at[i] += shove[i] * fades; for (let i = 0; i < PARTS.length; i += 1) { const p = partAt(me, i), d = Math.hypot(at[0] - p[0], at[1] - p[1], at[2] - p[2]); if (d < CLEAR && d > 1e-3) for (let q = 0; q < 3; q += 1) at[q] = p[q] + ((at[q] - p[q]) * CLEAR) / d; }
    if (me.doing !== "climb" && me.doing !== "hang") { const p = tailAt(me), d = Math.hypot(at[0] - p[0], at[1] - p[1], at[2] - p[2]); if (d < BRUSH && d > 1e-3) { const by = (BRUSH / d - 1) * 0.6; for (let q = 0; q < 3; q += 1) at[q] += (at[q] - p[q]) * by; } }
    const pushed = solid.push(at, SLIM + 0.004); now = sees(me, at); const held = (pushed > 0 && solid.touches(...at, SLIM)) || (now === 0 && !solid.sees(...eye.at, ...at));
    if (held) { const step = at.map((v, i) => v - eye.at[i]), k = Math.min(1, (SLIDES * dt) / (Math.hypot(...step) || 1)); for (let i = 0; i < 3; i += 1) at[i] = eye.at[i] + step[i] * k; solid.push(at, SLIM + 0.004); if (solid.touches(...at, SLIM) || !solid.sees(...eye.at, ...at)) for (let i = 0; i < 3; i += 1) at[i] = eye.at[i]; now = sees(me, at); }
    const near = gapFrom(me, at) < CLEAR - 0.01; blind = now < 0.34 || near ? blind + dt : 0; gone = now === 0 || near ? gone + dt : 0;
    if (goal.seen > 0.6 && (gone > BLINK || blind > BLIND || (held && now === 0)) && !(Math.min(blind, since) < VEILED && !near && (nears || solid.sees(...eye.at, ...aim()) || through(me, at)))) { leaps(); place(); for (let i = 0; i < 3; i += 1) at[i] = spot[i]; now = sees(me, at); }
    // Pressed against something while she stands and nobody turns it, it keeps still, or it would tremble by a few millimetres.
    const rests = pushed > 0 && quiet > 0.3 && Math.hypot(...goes) < 0.05 && Math.hypot(at[0] - eye.at[0], at[1] - eye.at[1], at[2] - eye.at[2]) < 0.005; place(); for (let i = 0; i < 3; i += 1) { if (!rests) eye.at[i] = at[i]; shove[i] = eye.at[i] - spot[i]; }
  }
  return {
    eye, ahead, find: (me, yaw) => { meets(me, yaw); return find(me, yaw, -0.22).cost; },
    // begins: the first look at her, from further away, so that one sees where she is. It comes closer once she goes.
    start(me, yaw = me.turn, begins = false) { meets(me, yaw); eye.yaw = yaw; eye.pitch = -0.24; far = wants; first = begins ? 1.1 : 0; quiet = 0; there = null; back = 0; bad = 0; sides = swings = null; lost = false; now = 1; eye.hides = 0; goes.fill(0); before = null; cap = HIGH; goal = find(me, yaw, eye.pitch); leaps(); whirl = 0; calm = 1; },
    turn(x, y) { turned -= x; if (x) still = 0; if (x || y) { quiet = 0; there = null; if (!lost) { sides = swings = null; bad = 0; } } eye.yaw = wrap(eye.yaw - x); eye.pitch = clamp(eye.pitch - y, LOW, UP); },
    // Goes round to one side of her for some seconds, so that one sees what her paw does and where the thing falls (side: 1 to her right), or to the other one where that is free and this is not.
    beside(me, side, pitch = -0.36, nearer = 1.35) { const [a, b] = [1.12, -1.12].map((off) => { const yaw = wrap(me.turn + off * side); return { yaw, cost: find(me, yaw, pitch).cost }; }), { yaw } = b.cost < a.cost - 0.25 ? b : a; there = [yaw, pitch]; close = nearer; closeFor = 4; },
    // Goes round to where something is to be seen, unless somebody turns it meanwhile. nearer: how close, for some seconds.
    towards(yaw, pitch, nearer = null) { there = [yaw, pitch]; close = nearer; closeFor = nearer === null ? 0 : 6; },
    zoom(by) { wants = clamp(wants * Math.exp(by), 0.75, 4.2); },
    // While she naps it draws back slowly and goes round her a little.
    drift(dt, rests) { back += ((rests && quiet > 2 ? 0.7 : 0) - back) * (1 - Math.exp(-dt * (rests ? 0.4 : 2.4))); if (rests && quiet > 2) eye.yaw = wrap(eye.yaw + dt * 0.05); },
    // steers: how much the camera comes round with her because somebody turns her to the side with the keys: 1 while she goes on ahead as well, less for the side alone, or she would run in a small circle, and 0 for none of it.
    // deep: she stands before an edge and it goes down so far there. Then it looks over the edge with her.
    update(dt, me, steers, deep = 0) {
      reaches(me); hand += (turned / Math.max(dt, 1e-3) - hand) * (1 - Math.exp(-dt * 12)); turned = 0; still += dt; quiet += dt; closeFor -= dt; const flies = !["walk", "rest", "rise"].includes(me.doing), fast = soft((me.speed - 2.4) / 1.8); first *= Math.exp(-dt * (me.speed > 0.2 || flies ? 1.4 : 0.04)); const wish = (closeFor > 0 && me.speed < 0.3 ? Math.min(close, wants) : wants) + first + back + 0.30 * fast + (flies ? 0.18 : 0); far += (wish - far) * (1 - Math.exp(-dt * 2.4));
      if (before) for (let i = 0; i < 3; i += 1) goes[i] += ((me.at[i] - before[i]) / Math.max(dt, 1e-3) - goes[i]) * (1 - Math.exp(-dt * 10)); before = [...me.at]; cap += clamp((low && soon ? height(soon) : HIGH) - cap, -DUCKS * dt, DUCKS * dt);
      // What it looks at goes with her, a little softer up and down than along, so that stairs and jumps do not shake it. When she falls fast it is quicker there instead.
      const sinks = flies ? Math.min(0, me.chest.vy ?? 0) : 0; if (sinks < -3) dived = 1.4; lead += (sinks * 0.045 - lead) * (1 - Math.exp(-dt * 9)); const k = 1 - Math.exp(-dt * 15), up = me.at[1] + lead + Math.min(height(me), cap) + (me.doing === "climb" ? 0.10 + 0.24 * clamp(me.jump.goes, -1, 1) : 0), off_ = up - eye.look[1], quick = sinks < -2 ? 13 + 1.6 * Math.min(6, -sinks - 2) : Math.abs(off_) > 0.5 ? 13 : flies ? 7.5 : 8.5; eye.look[0] += (me.at[0] - eye.look[0]) * k; eye.look[2] += (me.at[2] - eye.look[2]) * k; eye.look[1] += off_ * (1 - Math.exp(-dt * quick));
      if (there) { const off = wrap(there[0] - eye.yaw), by = 1 - Math.exp(-dt * 3.2); eye.yaw = wrap(eye.yaw + off * by); eye.pitch += (there[1] - eye.pitch) * by; quiet = 0; if ((Math.abs(off) < 0.02 && Math.abs(there[1] - eye.pitch) < 0.02) || me.speed > 0.2) there = null; }
      // Behind her again, once nobody has turned it for a while. Not when she comes towards it: then it would whirl round.
      if (me.speed > 0.4 && !flies && quiet > (steers ? 0.35 : 1.3)) { const off = wrap(me.turn - eye.yaw); if (Math.abs(off) < 2.4) eye.yaw = wrap(eye.yaw + clamp(off, -1.1, 1.1) * (1 - Math.exp(-dt * (steers ? 1.5 * steers : 0.95) * clamp(me.speed / 1.7, 0.4, 1.35)))); eye.pitch += (-0.21 - eye.pitch) * (1 - Math.exp(-dt * 0.55)); }
      brink = deep > 0.9; if (deep > 0.9 && quiet > 0.6) eye.pitch += (-0.40 - 0.30 * soft(deep / 5) - eye.pitch) * (1 - Math.exp(-dt * 1.8)); else if (dived > 0 && !flies && quiet > 0.3) { dived -= dt; eye.pitch += (-0.20 - eye.pitch) * (1 - Math.exp(-dt * 3.2)); } else if (sinks < -4 && quiet > 0.3) eye.pitch += (-0.42 - eye.pitch) * (1 - Math.exp(-dt * 2.2));
      // On a trunk it stands behind her and to one side, so that one sees her legs work, and looks up a little to where she is going.
      if ((me.doing === "climb" || me.doing === "hang") && quiet > 0.25) { const off = wrap(me.turn - eye.yaw), beside = wrap(off - (off < 0 ? -BESIDE : BESIDE)); eye.yaw = wrap(eye.yaw + beside * (1 - Math.exp(-dt * 2.4))); eye.pitch += ((me.doing === "climb" ? 0.10 + 0.14 * clamp(me.jump.goes, -1, 1) : 0) - eye.pitch) * (1 - Math.exp(-dt * 1.6)); }
      // Where it should stand is worked out ten times a second, and in every frame while it sees less than half of her.
      wait -= dt; calm += dt; if (wait <= 0 || now < 0.5) { wait = 0.09; if (still < 0.1 || Math.hypot(...goes) > 0.1) patience = 0.3; looksUp(me, eye.yaw); const next = foresees(me, find(me, eye.yaw, eye.pitch)), was = goal; if (next.share < goal.share - 0.02 || next.tip < goal.tip - 0.02) { goal = next; if (calm > patience && calm < patience + 1) patience = Math.min(8, patience * 2.5); calm = 0; } else if (calm > patience && (goal.cost > 1 || shows(me, next))) goal = next; if (Math.abs(goal.share - was.share) > 0.15 || Math.abs(goal.tip - was.tip) > 0.2) since = 0; } since += dt;
      // Pressed into a corner: one direction after another is looked at, one a frame, and it swings to the best of them. If there is no good place on this side at all (lost) it looks at all of them at once and swings faster. While the hand turns it, it obeys the hand: nothing new swings, and nothing against it. Where it sees her well and is only close to her, that has more time. While she walks and is well seen it does not swing: the keys go by where it looks, and she would leave her way.
      if (still < 0.25) { if (swings !== null && wrap(swings - eye.yaw) * hand < 0) swings = null; if (whirl * hand < 0) whirl = 0; }
      lost = goal.cost >= 2; bad = (goal.cost > BAD && (now < 0.6 || eye.gap < 0.55 || goal.share < 0.45)) || now < 0.34 ? bad + dt : 0; if (me.speed > 0.3 && now > 0.6 && !lost) sides = swings = null; else if (bad > (lost ? 0.03 : now > 0.6 ? 0.5 : 0.22) && (lost ? still : quiet) > 0.25 && !sides && swings === null) sides = { n: 0, best: null, was: goal.cost };
      while (sides) { const off = ROUND[sides.n], cost = find(me, wrap(eye.yaw + off), eye.pitch).cost + Math.abs(off) * 0.13; if (!sides.best || cost < sides.best.cost) sides.best = { cost, yaw: wrap(eye.yaw + off) }; sides.n += 1; if (sides.n >= ROUND.length) { swings = sides.best.cost < sides.was - 0.22 ? sides.best.yaw : null; sides = null; bad = swings === null ? (lost ? -0.3 : -0.5) : 0; } if (!lost) break; }
      const off = swings === null ? 0 : wrap(swings - eye.yaw), most = lost ? 6 : 3; whirl += (clamp(off * (lost ? 12 : 6), -most, most) - whirl) * (1 - Math.exp(-dt * 14)); if (swings !== null || Math.abs(whirl) > 0.01) { eye.yaw = wrap(eye.yaw + whirl * dt); quiet = Math.min(quiet, 1); } if (Math.abs(off) < 0.05) swings = null;
      // Before she goes down over an edge it is over her already, or the edge would come between them.
      const dives = me.jump?.kind === "down" && (me.jump.rise ?? 0) < -0.9 && (me.doing === "gather" || me.doing === "fly"), steep = dives ? Math.min(goal.tip, -0.66) : goal.tip;
      const quickly = (nearer) => (now < 0.34 ? HURRY : nearer ? IN : OUT); spring(share, goal.share, quickly(goal.share < share.is), dt); spring(tip, steep, quickly(Math.abs(steep) > Math.abs(tip.is)), dt); settle(me, dt);
      const dx = eye.look[0] - eye.at[0], dy = eye.look[1] - eye.at[1], dz = eye.look[2] - eye.at[2], long = Math.hypot(dx, dy, dz); eye.near = clamp(1 - long / FAR); eye.seen = Math.atan2(-dz, dx); eye.tilted = Math.asin(clamp(dy / long, -1, 1)); eye.gap = gapFrom(me, eye.at); eye.hides += (now < 1 ? 1 - eye.hides : -eye.hides) * (1 - Math.exp(-dt * (now < 1 ? 18 : 4))); return eye;
    }
  };
}
