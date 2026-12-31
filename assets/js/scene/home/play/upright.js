// ABOUTME: Cassie stands up against something on her hind legs and comes down again: the way there, how upright she is, and where her forepaws are meanwhile. What she does up there belongs to whoever sends her: scratch.js sharpens her claws, topple.js pushes a chair over.
// ABOUTME: Where she goes is told to roam.js, how upright she is and where her forepaws are goes to stride.js. Whoever presses a key has her back at once.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { JUMPS } from "./leap.js";
import { LONG, MIDDLE } from "./stride.js";
import { HEAD, HEAD_TALL, NOSE as SNOUT, TALL, WIDE } from "./roam.js";
import { soft, wrap } from "../way.js";

const [RISES, DOWN, TRIES, STALLS, LEAVES] = [0.52, 0.36, 2.8, 0.5, 1.3], TURNS = 0.7, [ROUND, HOPS, HELD, CALM] = [0.9, 0.5, 0.2, 0.9];          // seconds: until she is up, unless somebody says otherwise; until she is down again; how long she tries to walk there, and how long when she gets no nearer; how long she steps back afterwards at the most. TURNS: so far off her way, in radians, she only turns. ROUND, HOPS, HELD: whoever only wants something pressed (quick) does not wait for her to walk round it: what would take her longer than that (s) and is no further off (m), or where she has got no nearer for so long (s), she does in one small hop
// Metres: how far ahead of her middle nothing may be over her, a little further than she looks before she ducks, and how far she goes back at the most to have room for all of her. LEAST: in metres a second, so fast she goes there when it is far.
const NOSE = 0.54, AWAY = 0.26, LEAST = 0.7;

// Whether she only has to step back a little to be there: she is too close to it already, and faces the right way.
const isBehind = (me, dx, dz, way) => dx * Math.cos(way) - dz * Math.sin(way) < 0 && Math.hypot(dx, dz) < 0.5 && Math.abs(dx * Math.sin(way) + dz * Math.cos(way)) < 0.16 && Math.abs(wrap(way - me.turn)) < 0.9;
// About how many seconds it takes her until she stands there and faces that way: among several places the quickest one is the best.
export function wayThere(me, [x, , z], way) {
  const dx = x - me.at[0], dz = z - me.at[2], far = Math.hypot(dx, dz); if (isBehind(me, dx, dz, way)) return far / 0.36; if (far < 0.12) return Math.abs(wrap(way - me.turn)) / 3.2;
  const to = Math.atan2(-dz, dx); return far / 0.8 + (Math.max(0, Math.abs(wrap(to - me.turn)) - TURNS) + Math.abs(wrap(way - to))) / 3.2;
}

export function rearer({ me, told, leaps }, solid) {
  // Straight back from a place: the nearest one where she can stand on all fours, on the same floor, with nothing over her and nothing against her, as roam.js feels it. Null when that is further away than AWAY.
  function freeAgain([x, y, z], way) {
    const c = Math.cos(way), s = -Math.sin(way), pushes = (ahead, high, thick) => solid.push([x + c * ahead, y + high, z + s * ahead], thick, null, true) > 1e-4, meets = (ahead, aside) => Boolean(solid.ray(x + c * ahead - s * aside, y + 0.355, z + s * ahead + c * aside, c, 0, s, SNOUT + HEAD)), gone = (ahead) => Math.abs((solid.floor(x + c * ahead, y + 0.2, z + s * ahead, 0.4) ?? 99) - y) > 0.08;
    for (let d = 0; d <= AWAY; d += 0.02) { const chest = LONG - MIDDLE - d, hips = -MIDDLE - d; if (gone(chest) || gone(hips) || [hips, (hips + chest) / 2, chest].some((ahead) => pushes(ahead, 0.275, WIDE)) || pushes(chest + SNOUT, 0.395, HEAD) || [0, 0.055, -0.055].some((aside) => meets(chest, aside))) continue; let free = true; for (let ahead = NOSE; free && ahead >= 0; ahead -= 0.03) { const high = ahead > 0.2 ? HEAD_TALL : TALL; free = solid.over(x + c * (ahead - d), y + 0.17, z + s * (ahead - d), high - 0.17) > high - 0.18; } if (free) return [x - c * d, y, z - s * d]; } return null;
  }
  const v3 = () => new THREE.Vector3(), paws = [0, 1].map(() => ({ at: v3(), share: 0, fold: 0.05, toe: 0, steep: 1.25, pulls: false })), rears = { up: 0, paws }, spot = v3(); let now = null;
  // goal: the way she faces there, how far up her shoulders go, where her middle is before that and while she stands up (before, close), and in how many seconds she rises.
  // does: is asked in every picture how long she has stood there by now, puts her paws where they belong and says true once she is done. begins: she has arrived.
  function begin(goal, does, begins = null) { now = { goal, does, begins, name: "comes", first: true, t: 0, up: 0, rest: Infinity, stalls: 0, backs: 0, freed: false, stood: null }; }
  function end() { if (now && now.name !== "ends") Object.assign(now, { name: "ends", t: 0, from: now.up, high: told.stays?.at ?? now.stood, free: freeAgain(now.goal.before, now.goal.way) ?? now.stood }); }
  // One small hop to where she has to stand. Beside a shelf she cannot turn on the spot: her head is in it. The further it is the higher, so that she never comes down in a hurry (CALM, metres a second).
  function hopsThere() { const { before, way, quick } = now.goal, low = (9.81 / 8) * (Math.hypot(before[0] - me.at[0], before[2] - me.at[2]) / CALM) ** 2, high = now.hops ? null : leaps.bow(before, [...(quick && low < 0.3 ? [Math.max(0.09, low)] : []), 0.35, 0.55, 0.75, 0.95]); if (!high) return false; now.hops = true; leaps.hop(before, way, false, high); return true; }
  // asked: somebody wants something else of her.
  function update(dt, asked) {
    if (!now) return; now.t += dt; const { t } = now, { way, up, close, before, rises = RISES } = now.goal;
    // Somebody has called her down and wants nothing more, and now her head is under the edge she stood up against. She would crouch there, so she takes a step or two back.
    if (now.name === "leaves") { const { free } = now, dx = free ? me.at[0] - free[0] : 0, dz = free ? me.at[2] - free[2] : 0, left = Math.hypot(dx, dz) < 2 * AWAY ? dx * Math.cos(way) - dz * Math.sin(way) : 0, goes = !asked && ["walk", "rest", "rise"].includes(me.doing) && t < LEAVES && left > 0.02; told.errand = told.backs = goes; if (goes) { told.runs = false; told.way = way; told.much = 0.06; } else now = null; return; }
    if (now.name === "comes") {
      told.backs = false; if (asked || !["walk", "rest", "rise", ...(now.hops ? JUMPS : [])].includes(me.doing)) { now = null; told.errand = false; return; } if (JUMPS.includes(me.doing)) return; told.errand = true; told.runs = false; const dx = before[0] - me.at[0], dz = before[2] - me.at[2], left = Math.hypot(dx, dz), off = wrap(way - me.turn);
      // First she turns to where she is going, or she would walk there in a curve and past it. Once there she only turns: that shifts her a little, and she would go to and fro.
      if (left < 0.12) now.there = true; else if (left > 0.28) now.there = false;
      // Something is in her way when she has got no nearer for a while: right beside a thing she cannot turn round. Then she steps back from it once, and tries again.
      const rest = wayThere(me, before, way); if (now.backs > 0) { now.backs -= dt; told.way = me.turn; told.much = 0.06; told.backs = true; return; } if (rest < now.rest - 0.04) { now.rest = rest; now.stalls = 0; } else now.stalls += dt;
      if (now.stalls > STALLS * 0.8 && !now.freed) { Object.assign(now, { freed: true, backs: 0.4, rest: Infinity, stalls: 0 }); return; } const tries = t < TRIES && now.stalls < STALLS;
      // Too close to it already, she takes a step or two backwards.
      if (now.goal.quick && left < HOPS && !now.there && ((now.first && rest > ROUND) || now.stalls > HELD) && hopsThere()) return; now.first = false;
      if (tries && !now.there && isBehind(me, dx, dz, way)) { told.way = way; told.much = 0.06; told.backs = true; return; }
      if (tries && !now.there) { told.way = Math.atan2(-dz, dx); told.much = Math.abs(wrap(told.way - me.turn)) > TURNS ? 0.06 : left > 0.5 ? 0.7 : 0.35; return; } if (tries && Math.abs(off) > 0.3) { told.way = way; told.much = 0.06; return; } told.much = 0; if (me.speed > 0.06 && t < TRIES) return;
      // Where she gets round to it badly she takes one small hop, or leaves it.
      if (left > 0.28 || Math.abs(off) > 0.5) { if (!hopsThere()) { now = null; told.errand = false; } return; } told.errand = false; Object.assign(now, { name: "stands", t: 0, stood: [...me.at] }); told.stays = { turn: way, at: before, stands: true };          // up first and then closer, or her head would go through the edge of what she stands up against
      now.begins?.(); return;
    }
    if (now.name === "stands") {
      // Somebody wants something else of her, or has put her somewhere else.
      if (asked || me.doing === "fly" || !told.stays?.stands) { end(); if (told.stays?.stands) told.stays = null; return; } told.much = 0; now.up = up * soft(t / rises); const near = soft((t / rises - 0.3) / 0.7); told.stays.at = before.map((v, i) => v + (close[i] - v) * near); const done = now.does(t, dt); me.watches = spot.copy(paws[0].at).lerp(paws[1].at, 0.5); if (done) end(); return;
    }
    // Down again, and meanwhile back to where there is room for all of her. Where she went up from (before) her head may be in the edge on all fours, and she would be pushed off it.
    const k = 1 - soft(t / DOWN), stays = told.stays?.stands, long = stays ? Math.max(DOWN, Math.hypot(now.high[0] - now.free[0], now.high[2] - now.free[2]) / LEAST) : DOWN; now.up = now.from * k; for (const paw of paws) { paw.share = Math.min(paw.share, k); paw.at.y -= dt * 0.5; } if (stays) told.stays.at = now.high.map((v, i) => v + (now.free[i] - v) * soft(t / long)); if (me.watches === spot) me.watches = null; if (t < long) return; if (stays) told.stays = null; Object.assign(now, { name: "leaves", t: 0, up: 0 }); for (const paw of paws) paw.share = 0;
  }
  return { paws, begin, update, get rears() { if (!now || now.up < 1e-4) return null; rears.up = now.up; return rears; }, get busy() { return Boolean(now); } };
}
