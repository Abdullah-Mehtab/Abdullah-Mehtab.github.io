// ABOUTME: Cassie knocks over what is too large for a tap of her paw: the plastic chair, the cane stool, a plant in its tin. She goes to the side from which it has room to fall, stands up against it (upright.js), looks at it, and pushes with both forepaws. How it falls is up to things.js.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { rearer, wayThere } from "./upright.js";
import { soft, wrap } from "../way.js";

// So many sides are looked at. In metres: how high her paws reach up a thing, how far before it her middle is until she stands up, and while she does: the lower it is the further off, or her head would be in it.
const SIDES = 24, REACH = 0.62, BEFORE = 0.50, close = (high) => (high > 0.55 ? 0.40 : 0.46);
// Seconds: until she is up, how long she looks at it with her paws on it, how long she pushes, and how long she looks after it.
const [UP, LOOKS, PUSH, AFTER] = [0.34, 0.32, 0.15, 1.3], ASIDE = 0.045, LEANS = 0.07, TIGHT = 2.5;          // how far beside her middle each paw is, and how far she goes along with it; TIGHT: a side with room for the thing only and not for the plant in it counts as so many seconds more
const BESIDE = 0.6;          // and so does each radian that she looks past a thing: of two she means the one before her

// begins: she stands up against it now; it hears against what.
export function toppler(walker, things, solid, begins) {
  const { me, told } = walker, stand = rearer(walker, solid), { paws } = stand, v3 = () => new THREE.Vector3(), at = v3(), pushes = v3(), grips = [v3(), v3()]; let after = 0, last = null;
  // Where a paw meets the near side of a thing: high over its foot, aside of the line through its middle. How far before its middle that is, or null.
  const side = (t, x, z, high, aside) => { const from = 0.9, h = t.large.ray(false, t.at.x - x * from - z * aside, t.at.y - t.mid + high, t.at.z - z * from + x * aside, x, 0, z, from); return h && from - h.t; };
  // The highest place on that side where both her paws find hold. Under its middle a push would only shift it.
  function hold(t, x, z) { for (let high = Math.min(REACH, t.high * 0.95); high > t.mid * 1.12; high -= 0.03) { const a = side(t, x, z, high, -ASIDE), b = side(t, x, z, high, ASIDE); if (a && b && Math.min(a, b) > t.wide * 0.55 && Math.abs(a - b) < 0.09) return { high, far: Math.max(a, b) }; } return null; }
  // Nothing in the way at two heights, over the whole width of a body: from a place, so far along a direction.
  const free = (x, y, z, dx, dz, far, wide, highs) => highs.every((high) => [-wide, 0, wide].every((aside) => !solid.ray(x - dz * aside, y + high, z + dx * aside, dx, 0, dz, far)));

  // What stands next to her that she can knock over, the one she looks at first, and how: the side she gets to the quickest among those where she has room to stand and it has room to fall. Null when there is none.
  function near() {
    let best = null; for (const t of things.larger) {
      const low = t.at.y - t.mid; if (t.hops || !t.asleep || t.large.upset || Math.hypot(t.at.x - me.at[0], t.at.z - me.at[2]) > t.wide + 0.65 || Math.abs(me.at[1] - low) > 0.12) continue;
      const past = BESIDE * Math.abs(wrap(Math.atan2(me.at[2] - t.at.z, t.at.x - me.at[0]) - me.turn)), yaw = Math.atan2(2 * (t.turn.w * t.turn.y + t.turn.x * t.turn.z), 1 - 2 * (t.turn.y ** 2 + t.turn.z ** 2)); for (let k = 0; k < SIDES; k += 1) {
        const way = wrap(yaw + (k * 2 * Math.PI) / SIDES), x = Math.cos(way), z = -Math.sin(way), grip = hold(t, x, z); if (!grip) continue; const stands = (d) => [t.at.x - x * (grip.far + d), low, t.at.z - z * (grip.far + d)], before = stands(BEFORE), dx = before[0] - me.at[0], dz = before[2] - me.at[2], far = Math.hypot(dx, dz), quick = wayThere(me, before, way) + past; if (best && quick >= best.cost) continue;
        const floor = solid.floor(before[0], low + 0.25, before[2], 0.5); if (floor === null || Math.abs(floor - low) > 0.08 || [-0.17, 0, 0.13].some((ahead) => solid.touches(before[0] + x * ahead, low + 0.21, before[2] + z * ahead, 0.09))) continue;
        if (far > 0.05 && !free(me.at[0], me.at[1], me.at[2], dx / far, dz / far, far, 0.10, [0.12, 0.27])) continue;
        // It has to have room itself. What grows out of it may touch something if there is no better side.
        const falls = (high) => { const end = t.wide + high * 0.9; return things.without(t, () => free(t.at.x, low, t.at.z, x, z, end, t.wide * 0.7, [0.09, Math.min(0.4, t.high * 0.6)]) && [0.4, 0.9].every((share) => { const f = solid.floor(t.at.x + x * end * share, low + 0.3, t.at.z + z * end * share, 0.6); return f !== null && Math.abs(f - low) < 0.1; })); };
        if (!falls(t.high)) continue; const cost = quick + (t.tall === t.high || falls(t.tall) ? 0 : TIGHT); if (best && cost >= best.cost) continue;
        best = { cost, thing: t, high: grip.high, way, up: 0.45 * (grip.high - 0.15), rises: UP, before, close: stands(close(grip.high)) };
      }
    } return best;
  }

  function begin(goal) {
    const { thing: t, way, high } = goal, x = Math.cos(way), z = -Math.sin(way), fast = things.pushFor(t, way, high), from = [...goal.close]; last = t; after = 0;
    stand.begin(goal, (s, dt) => {
      const pushing = s - UP - LOOKS, e = Math.max(0, Math.min(1, pushing / PUSH));
      paws.forEach((paw, i) => { const aside = (i ? -1 : 1) * ASIDE; if (pushing <= 0) { const far = side(t, x, z, high, aside) ?? t.wide; grips[i].set(t.at.x - x * (far + 0.006) - z * aside, t.at.y - t.mid + high, t.at.z - z * (far + 0.006) + x * aside); } paw.at.copy(grips[i]); paw.at.x += x * Math.min(0.22, fast * Math.max(0, pushing)); paw.at.z += z * Math.min(0.22, fast * Math.max(0, pushing)); paw.share = soft((s - 0.05) / (UP * 0.8)); paw.fold = 0.05 - 0.25 * soft(e); });
      if (pushing <= 0) return false; const lean = LEANS * soft(e); told.stays.at = [from[0] + x * lean, from[1], from[2] + z * lean];
      if (pushing - dt < PUSH) { at.copy(paws[0].at).lerp(paws[1].at, 0.5); things.leanOn(t, at, pushes.set(x, 0, z).multiplyScalar(fast)); after = AFTER; } return pushing >= PUSH;
    }, () => begins(t));
  }
  // asked: somebody wants something else of her.
  function update(dt, asked) { stand.update(dt, asked); if (after <= 0) return; after -= dt; if (after > 0 && !asked) me.watches = last.at; else { after = 0; if (me.watches === last.at) me.watches = null; } }
  return { near, begin, update, get rears() { return stand.rears; }, get busy() { return stand.busy; } };
}
