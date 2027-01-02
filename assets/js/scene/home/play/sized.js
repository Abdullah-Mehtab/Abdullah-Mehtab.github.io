// ABOUTME: The world as a cat of another size meets it. For a kitten that is half as large as Cassie everything is twice as large, so it walks, jumps and lands by her own sums (roam.js, leap.js, stride.js) without any of them knowing that it is small.
// ABOUTME: Lengths are divided by its size on the way in and multiplied on the way out. Its time runs faster by the root of that: so things fall as they do for everybody, and small legs take quick steps.

// How much faster the time of a cat of that size runs.
export const haste = (size) => 1 / Math.sqrt(size);

// solid: what is solid for everybody (solid.js). Gives the same questions, asked and answered in the cat's own measure.
export function sizedFor(solid, size) {
  const k = 1 / size, hit = { t: 0, nx: 0, ny: 0, nz: 0, what: 0 }, told = (h) => { if (!h) return null; hit.t = h.t * k; hit.nx = h.nx; hit.ny = h.ny; hit.nz = h.nz; hit.what = h.what; return hit; }, up = (v) => (v === null ? null : v * k), ball = [0, 0, 0];
  return {
    size, ray: (x, y, z, dx, dy, dz, far, ...more) => told(solid.ray(x * size, y * size, z * size, dx, dy, dz, far * size, ...more)), claw: (x, y, z, dx, dy, dz, far, ...more) => told(solid.claw(x * size, y * size, z * size, dx, dy, dz, far * size, ...more)),
    floor: (x, y, z, down) => up(solid.floor(x * size, y * size, z * size, down * size)), crest: (x, y, z, down) => up(solid.crest(x * size, y * size, z * size, down * size)), over: (x, y, z, far) => solid.over(x * size, y * size, z * size, far * size) * k,
    sees: (ax, ay, az, bx, by, bz) => solid.sees(ax * size, ay * size, az * size, bx * size, by * size, bz * size), touches: (x, y, z, r) => solid.touches(x * size, y * size, z * size, r * size),
    push(at, r, way = null, flat = false, times = 4) { for (let i = 0; i < 3; i += 1) ball[i] = at[i] * size; const far = solid.push(ball, r * size, way, flat, times); for (let i = 0; i < 3; i += 1) at[i] = ball[i] * k; return far * k; },
    movers: solid.movers, holds: solid.holds, rungs: solid.rungs, poles: solid.poles
  };
}
