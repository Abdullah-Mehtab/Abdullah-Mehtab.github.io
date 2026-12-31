// ABOUTME: How fast Cassie may go towards what is before her, so that she comes to it softly however fast she was: a wall, a piece of furniture, an edge. She sees it as far ahead as she needs to slow down.
// ABOUTME: What she walks up, ducks under or goes down by herself is not in her way, and along what she meets at a slant she goes on.
const BRAKES = 13;                                                       // how hard she slows down for it (m/s²): 0.8 m out of a run
const [MEETS, HALTS] = [0.45, 0.15];                                    // how fast she still is when her nose is at a wall, and at an edge (m/s)
const LOOKS = 0.50;                                                      // and never less far ahead than this (m)
const FEELERS = [[0, 0.27], [0.075, 0.27], [-0.075, 0.27], [0, 0.40]];   // where she looks along: so far to her right, so high over her feet
const SLIM = 0.06;                                                       // so thick is what she feels for bars with: more than fits between two of them (m)
const hyp = Math.hypot;

// steps: what she walks up. low: how much room she needs under something, ducked. reach: how far her nose is before her shoulders.
export function slower(solid, { steps, low, reach }) {
  // near: how far before her shoulders something stands that she goes straight at, as wall has found it.
  const seen = { near: Infinity };
  // Whether she can go on where a line met something: up it, stair after stair, or under it.
  function passes(x, y, z, c, s, far, high) {
    const n = Math.ceil(far / 0.11), px = x + c * far, pz = z - s * far; let f = y; for (let i = 1; i <= n; i += 1) { const g = solid.floor(x + (c * far * i) / n, f + steps - 0.02, z - (s * far * i) / n, steps + 0.12); if (g === null) return false; f = g; }
    return f > y + high - 0.03 || (0.12 + solid.over(px, f + 0.12, pz, 0.6) > low && solid.sees(x, y + 0.19, z, px, f + 0.19, pz));
  }
  // at: her shoulders on the ground. Gives the most she may go, in metres a second.
  function wall([x, , z], y, turn, ducked, speed) {
    const c = Math.cos(turn), s = Math.sin(turn), far = Math.max(reach + (speed * speed) / (2 * BRAKES), LOOKS); let most = Infinity; seen.near = Infinity;
    for (const [o, high] of FEELERS) {
      const px = x + s * o, pz = z + c * o, h = solid.ray(px, y + high - ducked, pz, c, 0, -s, far); if (!h) continue; const { t } = h, flat = hyp(h.nx, h.nz), into = flat < 0.35 ? 0 : (s * h.nz - c * h.nx) / flat; if (into < 0.1) continue;
      const may = Math.sqrt(MEETS * MEETS + 2 * BRAKES * Math.max(0, t - reach) * into) / into; if ((may < most || into > 0.75) && !passes(px, y, pz, c, s, t + 0.05, high - ducked)) { most = Math.min(most, may); if (!o && into > 0.75) seen.near = Math.min(seen.near, t); }
    } return most;
  }
  // Going along the floor step by step: up to an edge that is deeper than she goes down without stopping (hops), or to a railing, whose bars the lines of sight above slip through.
  function ground([x, y, z], turn, ducked, speed, hops) {
    const c = Math.cos(turn), s = Math.sin(turn), far = (speed * speed) / (2 * BRAKES) + reach, floor = (d, from, deep = steps + 0.27) => solid.floor(x + c * d, from + steps, z - s * d, deep), barred = (d, f) => solid.touches(x + c * d, f + 0.275 - ducked, z - s * d, SLIM);
    const last = (good, gone, there) => { for (let i = 0; i < 3; i += 1) { const half = (good + gone) / 2; if (there(half)) good = half; else gone = half; } return good; }; let f = y, d = 0; while (d < far) {
      const next = Math.min(far, d + 0.09), g = floor(next, f); if (g === null) return floor(next, f, steps + hops) !== null ? Infinity : Math.sqrt(HALTS * HALTS + 2 * BRAKES * Math.max(0, last(d, next, (at) => floor(at, f) !== null) - 0.05));
      if (barred(next, g)) return Math.sqrt(MEETS * MEETS + 2 * BRAKES * Math.max(0, last(d, next, (at) => !barred(at, g)) + SLIM - reach)); f = g; d = next;
    } return Infinity;
  }
  return { wall, ground, seen };
}
