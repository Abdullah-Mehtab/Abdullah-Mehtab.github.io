// ABOUTME: What Cassie does with a paw on her hind legs. She presses something that is higher than her shoulders: the bell on the stone ring, the lantern on its crate, a headlamp of the car. She stands up against what it is on (upright.js), rests her forepaws on the edge, and puts one of them on it. Or she hooks a tin out of its shelf: a paw on its lid, and it comes past her shoulder and falls.
// ABOUTME: From where she stands she looks for the nearest place where her body has room and her paw gets there.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { rearer, wayThere } from "./upright.js";
import { clamp, mix, soft } from "../way.js";

// Metres: what is higher over her feet than that she has to stand up for; how near to it her middle may be and how far off: nearer her head would be where it is; how far behind that she sets out.
const HIGHER = 0.40, [NEAREST, FARTHEST] = [0.45, 0.51], BEHIND = 0.12, ASIDE = 0.042, HEAD = [0.30, 0.34, 0.075];          // her head: ahead of her middle, over her feet as she walks, how thick
// Seconds: she is up; she looks at it; her paw goes up, down on it, and back to the edge.
const [UP, LOOKS, LIFTS, PRESSES, BACK] = [0.34, 0.14, 0.14, 0.07, 0.17], OVER = 0.055;          // so high over it the paw goes first
// How much room there has to be over her feet, from her hips to her head, so that she need not crouch (ahead of her middle, height: metres). A side where she would have to counts as so many seconds further off.
// Hooking: so far before her middle and so far to the side of it her paw is on the lid (beside its edge there has to be room for her head, and between the tin and her for the tin); how far her paw draws it, outwards as well, and how long that takes; how far she leans over to it.
const HOOKS = 0.415, CLEAR = 0.105, [DRAWS, WIDENS, LASTS] = [0.19, 0.015, 0.21], LEANS = 0.03, HIDDEN = 0.8, SLANTS = [0, 0.3, -0.3, 0.55, -0.55];
const UPRIGHT = [[-0.18, 0.40], [0, 0.40], [0.13, 0.45], [0.30, 0.50]], CROUCHED = 1.6;

export function reacher(walker, solid) {
  const { me } = walker, stand = rearer(walker, solid), { paws } = stand, v3 = () => new THREE.Vector3(), rests = [v3(), v3()], rests_ = v3(), above = v3(), goal = v3();
  // Her chest, her middle and her hips have room there, on the same floor as she is on now, so has her head once she is up so far, and nothing is in the way as she goes there.
  function room([x, y, z], c, s, low, up) {
    if (solid.touches(x + c * HEAD[0], low + HEAD[1] + up, z + s * HEAD[0], HEAD[2])) return false;
    const f = solid.floor(x, low + 0.25, z, 0.5); if (f === null || Math.abs(f - low) > 0.08) return false; if ([-0.18, 0, 0.13].some((ahead) => solid.touches(x + c * ahead, low + 0.20, z + s * ahead, 0.085))) return false;
    const dx = x - me.at[0], dz = z - me.at[2], far = Math.hypot(dx, dz); return far < 0.06 || [0.10, 0.24].every((high) => [-0.06, 0.06].every((aside) => solid.sees(me.at[0] - (dz / far) * aside, me.at[1] + high, me.at[2] + (dx / far) * aside, x - (dz / far) * aside, low + high, z + (dx / far) * aside)));
  }
  const upright = ([x, y, z], c, s) => UPRIGHT.every(([ahead, high]) => solid.over(x + c * ahead, y + 0.17, z + s * ahead, high - 0.17) > high - 0.18);
  // Whether she has to stand up for it at all.
  const needs = ([, y]) => y - me.at[1] > HIGHER;
  // Where she has to stand for that: straight on from where she is, or further round. Null where there is no room, as under a bed.
  function place([x, y, z]) {
    const low = me.at[1], up = clamp(y - low - 0.34, 0.07, 0.27), to = Math.atan2(me.at[2] - z, x - me.at[0]); let best = null;
    for (let k = 0; k < 24; k += 1) { const way = to + Math.ceil(k / 2) * (k % 2 ? 0.26 : -0.26), c = Math.cos(way), s = -Math.sin(way), spot = (d) => [x - c * d, low, z - s * d]; for (let d = NEAREST; d <= FARTHEST; d += 0.02) { if (!room(spot(d + BEHIND), c, s, low, 0) || !room(spot(d + BEHIND / 2), c, s, low, up * 0.6) || !room(spot(d), c, s, low, up)) continue; const free = upright(spot(d + BEHIND), c, s), cost = d * 3 + wayThere(me, spot(d + BEHIND), way) + (free ? 0 : CROUCHED); if (!best || cost < best.cost) best = { cost, way, close: spot(d), before: spot(d + BEHIND), up, rises: UP, d }; if (free) break; } } return best;
  }
  // Where she has to stand to hook something out of a shelf: straight before it, or aslant where something else is in her way (SLANTS, radians), with the thing to one side of her, and best on the side to which the camera can go round, or her back would hide it (HIDDEN, seconds further off). out: the way it comes. Null where there is no room on either side.
  function beside(t, out) {
    const low = me.at[1], line = [Math.cos(out.turn), -Math.sin(out.turn)], lid = [t.at.x + line[0] * t.wide * 0.55, t.at.y - t.mid + t.high, t.at.z + line[1] * t.wide * 0.55], up = clamp(lid[1] - low - 0.42, 0.10, 0.27); let best = null;
    for (const slant of SLANTS) { if (best) break; const way = out.turn + Math.PI + slant, c = Math.cos(way), s = -Math.sin(way); for (const side of [1, -1]) for (const more of [0, 0.03, -0.03]) { const aside = side * (t.wide + CLEAR + more), spot = (d) => [lid[0] - c * d + s * aside, low, lid[2] - s * d - c * aside]; if (!room(spot(HOOKS + BEHIND), c, s, low, 0) || !room(spot(HOOKS + BEHIND / 2), c, s, low, up * 0.6) || !room(spot(HOOKS), c, s, low, up)) continue; const [x, , z] = spot(HOOKS), eye = [x - 1.3 * Math.cos(way + side * 1.12), low + 0.65, z + 1.3 * Math.sin(way + side * 1.12)], cost = wayThere(me, spot(HOOKS + BEHIND), way) + (upright(spot(HOOKS + BEHIND), c, s) ? 0 : CROUCHED) + Math.abs(more) + (solid.touches(...eye, 0.22) || !solid.sees(x, low + 0.45, z, ...eye) ? HIDDEN : 0); if (!best || cost < best.cost) best = { cost, way, close: spot(HOOKS), before: spot(HOOKS + BEHIND), up, rises: UP, d: HOOKS, aside, lid, line }; } } return best;
  }
  // What a forepaw rests on meanwhile: the edge of something before her, else its front, else nothing.
  function edge(place_, [, y], aside, out) {
    const { way, close: [x, low, z], d } = place_, c = Math.cos(way), s = -Math.sin(way), at = (ahead) => [x + c * ahead - s * aside, z + s * ahead + c * aside]; for (let ahead = 0.17; ahead < d; ahead += 0.02) { const [px, pz] = at(ahead), f = solid.floor(px, y - 0.02, pz, y - low - 0.15); if (f !== null && f - low > 0.18) { const [qx, qz] = at(ahead + 0.03); return out.set(qx, f + 0.004, qz); } }
    const [px, pz] = at(0), high = y - 0.10, h = solid.ray(px, high, pz, c, 0, s, 0.5); if (h) return out.set(px + c * (h.t - 0.008), high, pz + s * (h.t - 0.008)); const [qx, qz] = at(0.26); return out.set(qx, low + 0.36, qz);
  }
  // place_: from place; at: what she presses, hit: is told when her paw is on it; begins: she stands there.
  function begin(place_, at, hit, begins = null) {
    let pressed = false; const c = Math.cos(place_.way), s = -Math.sin(place_.way); goal.set(...at); above.copy(goal).setY(goal.y + OVER).addScaledVector(rests[0].set(c, 0, s), -0.02); rests.forEach((rest, i) => edge(place_, at, (i ? -1 : 1) * ASIDE, rest));
    const [cx, , cz] = place_.close, one = (goal.x - cx) * -s + (goal.z - cz) * c >= 0 ? 0 : 1;          // the paw on the side it is on
    stand.begin({ ...place_, quick: true }, (t) => {
      const k = t - UP - LOOKS; paws.forEach((paw, i) => { paw.share = soft((t - 0.04) / (UP * 0.85)); paw.at.copy(rests[i]); paw.fold = -0.25; paw.toe = 0; paw.steep = 0.5; if (i !== one || k <= 0) return;
        if (k < LIFTS) { const e = soft(k / LIFTS); paw.at.lerpVectors(rests[i], above, e); paw.at.y += 0.03 * Math.sin(Math.PI * e); paw.fold = mix(-0.25, -0.7, e); } else if (k < LIFTS + PRESSES) { const e = (k - LIFTS) / PRESSES; paw.at.lerpVectors(above, goal, e); paw.fold = mix(-0.7, -0.35, e); } else { const e = soft((k - LIFTS - PRESSES) / BACK); paw.at.lerpVectors(goal, rests[i], e); paw.at.y += 0.03 * Math.sin(Math.PI * e); paw.fold = mix(-0.35, -0.25, e); }
      }); if (!pressed && k >= LIFTS + PRESSES) { pressed = true; paws[one].at.copy(goal); hit(); } return k >= LIFTS + PRESSES + BACK;
    }, begins);
  }
  // place_: from beside. draws: is told where her paw is and how fast it goes while it has the thing. at: where that is, which she looks after once she has let go of it (AFTER, seconds).
  const AFTER = 1.1, speed = v3(), last = v3(); let leans = 0, leant = false, after = null; function hooks(place_, at, draws, begins = null) {
    const { way, lid, aside, line: [ox, oz] } = place_, c = Math.cos(way), s = -Math.sin(way), side = Math.sign(aside), one = side > 0 ? 0 : 1; goal.set(...lid); above.copy(goal).setY(goal.y + OVER).addScaledVector(rests[0].set(c, 0, s), 0.01); rests.forEach((rest, i) => edge(place_, lid, (i ? -1 : 1) * ASIDE, rest)); const ends = v3().copy(goal).addScaledVector(rests_.set(ox, 0, oz), DRAWS).addScaledVector(rests_.set(-s, 0, c), side * WIDENS); ends.y -= 0.05; let had = false;
    stand.begin({ ...place_, quick: true }, (t, dt) => {
      const k = t - UP - LOOKS, held = k - LIFTS - PRESSES; leant = true; me.shift = leans = -side * LEANS * soft((t - UP * 0.5) / 0.2) * (1 - soft((held - LASTS) / BACK)); paws.forEach((paw, i) => { paw.share = soft((t - 0.04) / (UP * 0.85)); paw.at.copy(rests[i]); paw.fold = -0.25; paw.toe = 0; paw.steep = 0.5; if (i !== one || k <= 0) return;
        if (k < LIFTS) { const e = soft(k / LIFTS); paw.at.lerpVectors(rests[i], above, e); paw.at.y += 0.04 * Math.sin(Math.PI * e); paw.fold = mix(-0.25, -0.7, e); } else if (held < 0) { const e = 1 + held / PRESSES; paw.at.lerpVectors(above, goal, e); paw.fold = mix(-0.7, -0.45, e); } else if (held < LASTS) { const e = held / LASTS; paw.at.lerpVectors(goal, ends, e * (0.45 + 0.55 * e)); paw.fold = -0.45; paw.toe = -0.25; } else { const e = soft((held - LASTS) / BACK); paw.at.lerpVectors(ends, rests[i], e); paw.at.y += 0.05 * Math.sin(Math.PI * e); paw.fold = mix(-0.45, -0.25, e); }
      }); if (held >= 0 && held < LASTS && dt > 0) { if (!had) last.copy(goal); had = true; speed.copy(paws[one].at).sub(last).divideScalar(dt); draws(paws[one].at, speed); } last.copy(paws[one].at); if (held >= LASTS && after?.at !== at) after = { at, t: AFTER }; return held >= LASTS + BACK;
    }, begins);
  }
  function update(dt, asked) {
    leant = false; stand.update(dt, asked); if (!leant && leans) me.shift = leans = stand.rears && Math.abs(leans) > 1e-3 ? leans * Math.exp(-dt * 14) : 0;
    if (!after) return; if ((after.t -= dt) > 0 && !asked) me.watches = after.at; else { if (me.watches === after.at) me.watches = null; after = null; }
  }
  return { needs, place, beside, begin, hooks, update, get rears() { return stand.rears; }, get busy() { return stand.busy; } };
}
