// ABOUTME: Cats are solid to each other. What a cat asks the world (solid.js) is answered here with the other cats in it: a few balls for each, where its back and its head are. So nobody walks through anybody, and whoever is pressed gives way a little.
// ABOUTME: They are in the way and nothing more: no floor to stand on, and the camera does not see them.
// How high over its feet a cat of Cassie's size feels what is beside its body (BEADS in roam.js).
const way_ = [0, 0, 0], FEET = 0.275;

// Sitting it stands upright over the place it sits on: how far ahead of that, how high, how thick, for its rump, its chest and its head.
export const SITS = [[-0.06, 0.13, 0.105], [0.04, 0.30, 0.088], [0.13, 0.50, 0.092]];
// The balls of a cat: x, y, z and how thick, in metres. Lying it is lower and broader than on its feet.
export function ballsOf({ me, size, poses }, out) {
  const lies = me.seated > 0.6, flat = lies && poses.has("lies"), sits = lies && !flat, { hips, chest } = me, c = Math.cos(me.turn + (me.chestWay ?? 0)), s = Math.sin(me.turn + (me.chestWay ?? 0)), high = flat ? 0.11 : 0.27 - 0.6 * (me.low ?? 0), thick = flat ? 0.125 : 0.098; let n = 0; const put = (x, y, z, r) => { const b = (out[n] ??= [0, 0, 0, 0]); b[0] = x * size; b[1] = y * size; b[2] = z * size; b[3] = r * size; n += 1; };
  if (sits) { for (const [ahead, up, r] of SITS) put(me.at[0] + Math.cos(me.turn) * ahead, me.at[1] + up, me.at[2] - Math.sin(me.turn) * ahead, r); out.length = n; return out; }
  for (const k of [0, 0.5, 1]) put(hips.at[0] + (chest.at[0] - hips.at[0]) * k, hips.at[1] + (chest.at[1] - hips.at[1]) * k + high, hips.at[2] + (chest.at[2] - hips.at[2]) * k, thick);
  put(chest.at[0] + c * 0.15, chest.at[1] + (flat ? 0.16 : 0.37 - 1.2 * (me.low ?? 0)), chest.at[2] - s * 0.15, 0.078); out.length = n; return out;
}

// solid: the world without them. others: gives the balls of every cat but the one that asks, size: how large that one is.
export function withCats(solid, others, size = 1) {
  const spare = { t: 0, nx: 0, ny: 0, nz: 0, what: 0 };
  // The first ball a level line meets. Whoever looks straight down or up sees past them.
  function meets(x, y, z, dx, dy, dz, far) { if (Math.abs(dy) > 0.8) return null; let best = null; for (const balls of others()) for (const [bx, by, bz, r] of balls) { const ox = x - bx, oy = y - by, oz = z - bz, b = ox * dx + oy * dy + oz * dz, c = ox * ox + oy * oy + oz * oz - r * r; if (c < 0 || b > 0) continue; const h = b * b - c; if (h < 0) continue; const t = -b - Math.sqrt(h); if (t < far && (!best || t < best.t)) { best = spare; best.t = t; best.nx = (ox + dx * t) / r; best.ny = (oy + dy * t) / r; best.nz = (oz + dz * t) / r; best.what = 0; } } return best; }
  const ray = (x, y, z, dx, dy, dz, far, up = -2, below = false) => { const h = solid.ray(x, y, z, dx, dy, dz, far, up, below); return up > -2 || below ? h : meets(x, y, z, dx, dy, dz, h ? h.t : far) ?? h; };
  const touched = (x, y, z, r) => { for (const balls of others()) for (const [bx, by, bz, q] of balls) if ((x - bx) ** 2 + (y - by) ** 2 + (z - bz) ** 2 < (r + q) ** 2) return true; return false; };
  return {
    ...solid, ray, touches: (x, y, z, r) => solid.touches(x, y, z, r) || touched(x, y, z, r),
    sees(ax, ay, az, bx, by, bz) { if (!solid.sees(ax, ay, az, bx, by, bz)) return false; const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz); return l < 1e-6 || !meets(ax, ay, az, dx / l, dy / l, dz / l, l); },
    // First out of the cats, always to the side, then out of the walls: nobody is pushed into one. Whoever lies there is in the way of its legs as well, however low: only who has its feet over him, or its back under him, gets past.
    push(at, r, way = null, flat = false, times = 4) {
      const [x, y, z] = at; for (const balls of others()) for (const [bx, by, bz, q] of balls) { if (at[1] - FEET * size > by + q - 0.03 || at[1] + r < by - q) continue; const dx = at[0] - bx, dz = at[2] - bz, l = Math.hypot(dx, dz) || 1e-4, reach = r + q; if (l < reach) { at[0] += (dx / l) * (reach - l); at[2] += (dz / l) * (reach - l); } }
      const far = solid.push(at, r, way_, flat, times), dx = at[0] - x, dy = at[1] - y, dz = at[2] - z, l = Math.hypot(dx, dy, dz); if (way) { way[0] = l ? dx / l : 0; way[1] = l ? dy / l : 0; way[2] = l ? dz / l : 0; } return Math.max(far, l);
    }
  };
}
