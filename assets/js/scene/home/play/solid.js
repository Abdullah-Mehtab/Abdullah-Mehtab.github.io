// ABOUTME: What is solid in the house and the city: a tree of boxes over their real triangles. It says how high the floor is under a paw, what a line meets first, and pushes a ball out of whatever it is in.
// ABOUTME: Plain sums, nothing here draws. Every triangle counts from both sides, because a wall is two thin faces with nothing between them. What carries her until she knocks it over (a chair, a stool) has a small tree of its own, which goes where the thing goes.
const LEAF = 5, BINS = 12, DEEP = 64;

// What moves by itself, swings, hangs in the air or can be knocked over is no ground and no wall; nor is what stands far off. The Blender scripts give some faces a number that says more: nothing meets it (AIRY: leaves, cloth; LINE: wires, thin pipes, paper on a wall, which stay in the picture when the camera is close), it is in
// the way but nobody stands on it (the points of a battlement), claws hold on it (bark, bamboo).
// LADDER: poles and rungs, in the way and good to hold on to, and no floor. RUNGS: the unseen face of a ladder, which is mostly air (loosen.py, holds). Only claws feel it (claw); for everything else it is not there.
export const [AIRY, SLICK, CLIMB, RUNGS, LADDER, LINE] = [255, 254, 253, 252, 251, 247]; const LOOSE = /^(loose|stands|hung|lever|spill|fan|train|robot|kite|flame|washing|swing|flag|pen|todoList|honour|lampStudy|lampShop|known|last|far|acrossFar|acrossWapda)/;
// The solid triangles of a house as house.js has unpacked it, each part where it stands. only: those of this one part instead, as if it stood in the middle of the world. standing: with what can be knocked over, as it stands at first, for tools that ask where she can get to.
export function trianglesOf(table, { place, what, ids }, only = null, standing = false) {
  const scale = table.span / 65535, half = -table.span / 2, mats = new Map(), byName = new Map(table.parts.map((p) => [p.name, p])), whole = (p) => { if (p === only) return null; if (mats.has(p.name)) return mats.get(p.name); let m = p.at || null; if (p.inside) { const up = whole(byName.get(p.inside)); if (up) m = m ? times(up, m) : up; } mats.set(p.name, m); return m; };
  const parts = only ? [only] : table.parts.filter((p) => (!LOOSE.test(p.name) || (standing && p.name.startsWith("stands"))) && !(p.inside && LOOSE.test(p.inside))); let n = 0; for (const p of parts) n += p.count; const out = new Float32Array(n * 3), kind = new Uint8Array(n / 3); let k = 0;
  for (const p of parts) {
    const m = whole(p), own = Boolean(p.at), [lx, ly, lz] = own ? [half, half, half] : table.low; for (let t = p.start; t < p.start + p.count; t += 3) { const says = what[ids[t] * 4 + 3]; if (says === AIRY || says === LINE) continue; kind[k / 9] = says >= LADDER ? says : 0; for (let c = 0; c < 3; c += 1) { const i = ids[t + c] * 3, x = place[i] * scale + lx, y = place[i + 1] * scale + ly, z = place[i + 2] * scale + lz; if (m) { out[k] = m[0] * x + m[4] * y + m[8] * z + m[12]; out[k + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; out[k + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; } else { out[k] = x; out[k + 1] = y; out[k + 2] = z; } k += 3; } if (bare(out, k - 9)) k -= 9; }
  }
  const seen = { tri: out.slice(0, k), kind: kind.slice(0, k / 9) }; if (only) return seen; const ladders = (table.marks || []).filter(({ what: w }) => w === "holds"); return ladders.length ? together([seen, { tri: new Float32Array(ladders.flatMap(({ corners: [a, b, c, d] }) => [...a, ...b, ...c, ...a, ...c, ...d])), kind: new Uint8Array(ladders.length * 2).fill(RUNGS) }]) : seen;
}
// Whether a triangle has no surface. The smallest ones end like that, because places are whole numbers and two corners can fall together. It is neither floor nor wall, and the place on it that is nearest to a point would not be a number (nearestOn).
const bare = (t, i) => { const ux = t[i + 3] - t[i], uy = t[i + 4] - t[i + 1], uz = t[i + 5] - t[i + 2], vx = t[i + 6] - t[i], vy = t[i + 7] - t[i + 1], vz = t[i + 8] - t[i + 2]; return (uy * vz - uz * vy) ** 2 + (uz * vx - ux * vz) ** 2 + (ux * vy - uy * vx) ** 2 < 1e-14; };
// Several of them as one.
export function together(lists) { const n = lists.reduce((sum, l) => sum + l.kind.length, 0), tri = new Float32Array(n * 9), kind = new Uint8Array(n); let at = 0; for (const l of lists) { tri.set(l.tri, at * 9); kind.set(l.kind, at); at += l.kind.length; } return { tri, kind }; }
const times = (a, b) => { const m = new Array(16); for (let c = 0; c < 4; c += 1) for (let r = 0; r < 4; r += 1) m[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return m; };

// tri: nine numbers to a triangle, its three corners one after another. kind: what each is.
export function growTree({ tri, kind }) {
  const n = tri.length / 9, order = new Uint32Array(n), mid = new Float32Array(n * 3), low = new Float32Array(n * 3), top = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) { order[i] = i; for (let k = 0; k < 3; k += 1) { const a = tri[i * 9 + k], b = tri[i * 9 + 3 + k], c = tri[i * 9 + 6 + k], lo = Math.min(a, b, c), hi = Math.max(a, b, c); low[i * 3 + k] = lo; top[i * 3 + k] = hi; mid[i * 3 + k] = (lo + hi) / 2; } }
  let box = new Float32Array(6 * 1024), link = new Int32Array(2 * 1024), many = 1; const grow = () => { const b = new Float32Array(box.length * 2), l = new Int32Array(link.length * 2); b.set(box); l.set(link); box = b; link = l; };
  const area = (b) => { const x = b[3] - b[0], y = b[4] - b[1], z = b[5] - b[2]; return x < 0 ? 0 : x * y + y * z + z * x; }, bins = Array.from({ length: BINS }, () => ({ n: 0, b: new Float64Array(6) })), right = new Float64Array(BINS), sum = new Float64Array(6), jobs = [[0, 0, n]];
  while (jobs.length) {
    const [node, from, to] = jobs.pop(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], cl = [Infinity, Infinity, Infinity], ch = [-Infinity, -Infinity, -Infinity];
    for (let i = from; i < to; i += 1) { const t = order[i] * 3; for (let k = 0; k < 3; k += 1) { if (low[t + k] < lo[k]) lo[k] = low[t + k]; if (top[t + k] > hi[k]) hi[k] = top[t + k]; const m = mid[t + k]; if (m < cl[k]) cl[k] = m; if (m > ch[k]) ch[k] = m; } }
    for (let k = 0; k < 3; k += 1) { box[node * 6 + k] = lo[k]; box[node * 6 + 3 + k] = hi[k]; }
    // Where to cut: along the longest side of what the middles span, at the one of a dozen places where the two halves have the least surface for what is in them.
    const spans = [0, 1, 2].map((k) => ch[k] - cl[k]), axis = spans[0] > spans[1] ? (spans[0] > spans[2] ? 0 : 2) : spans[1] > spans[2] ? 1 : 2; let cut = -1;
    if (to - from > LEAF && spans[axis] > 1e-6) {
      for (const b of bins) { b.n = 0; b.b.fill(Infinity, 0, 3); b.b.fill(-Infinity, 3, 6); } const scale = (BINS * 0.9999) / spans[axis];
      for (let i = from; i < to; i += 1) { const t = order[i] * 3, b = bins[((mid[t + axis] - cl[axis]) * scale) | 0]; b.n += 1; for (let k = 0; k < 3; k += 1) { if (low[t + k] < b.b[k]) b.b[k] = low[t + k]; if (top[t + k] > b.b[3 + k]) b.b[3 + k] = top[t + k]; } }
      const add = (b) => { for (let k = 0; k < 3; k += 1) { if (b[k] < sum[k]) sum[k] = b[k]; if (b[3 + k] > sum[3 + k]) sum[3 + k] = b[3 + k]; } }; let count = 0; sum.fill(Infinity, 0, 3); sum.fill(-Infinity, 3, 6); for (let k = BINS - 1; k > 0; k -= 1) { add(bins[k].b); count += bins[k].n; right[k] = count * area(sum); }
      let best = Infinity; count = 0; sum.fill(Infinity, 0, 3); sum.fill(-Infinity, 3, 6); for (let k = 0; k < BINS - 1; k += 1) { add(bins[k].b); count += bins[k].n; const cost = count * area(sum) + right[k + 1]; if (count > 0 && count < to - from && cost < best) { best = cost; cut = k + 1; } }
      if (cut > 0) { let i = from, j = to - 1; while (i <= j) { if ((((mid[order[i] * 3 + axis] - cl[axis]) * scale) | 0) < cut) i += 1; else { const keep = order[i]; order[i] = order[j]; order[j] = keep; j -= 1; } } cut = i; }
    }
    if (cut <= from || cut >= to) { link[node * 2] = from; link[node * 2 + 1] = to - from; continue; }
    if ((many + 2) * 2 > link.length) grow(); link[node * 2] = many; link[node * 2 + 1] = 0; jobs.push([many, from, cut], [many + 1, cut, to]); many += 2;
  }
  const sorted = new Float32Array(n * 9), kinds = new Uint8Array(n); for (let i = 0; i < n; i += 1) { sorted.set(tri.subarray(order[i] * 9, order[i] * 9 + 9), i * 9); kinds[i] = kind[order[i]]; } return { tri: sorted, kind: kinds, box: box.slice(0, many * 6), link: link.slice(0, many * 2) };
}

// Everything solid of several houses ([{ table, lists }]): the tree of what stays where it is, and in it, as others, one for each thing that can be knocked over, with its name and where it stands.
export const treesOf = (all) => ({ ...growTree(together(all.map(({ table, lists }) => trianglesOf(table, lists)))), others: all.flatMap(({ table, lists }) => table.parts.filter(({ name }) => name.startsWith("stands")).map((part) => ({ name: part.name, stands: part.at, ...growTree(trianglesOf(table, lists, part)) }))) });

// What can be asked of one tree. up: the way that is up for it, which is another one in a thing that lies on its side.
function feels({ tri, kind, box, link }, up3 = [0, 1, 0]) {
  let claws = false; const stack = new Int32Array(DEEP * 2), hit = { t: 0, nx: 0, ny: 0, nz: 0, what: 0, which: -1 };

  // What a line meets first within so far. d is a length of one. Gives back a note that is used again the next time, or null. up: only what faces upwards that much counts. below: only what looks down at whoever comes from under it counts, so that one can look up from inside a step.
  function ray(ox, oy, oz, dx, dy, dz, far, up = -2, below = false) {
    const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let best = far, found = -1, top = 0; stack[top++] = 0;
    while (top) {
      const node = stack[--top], b = node * 6; let a = (box[b] - ox) * ix, c = (box[b + 3] - ox) * ix, near = Math.min(a, c), end = Math.max(a, c); a = (box[b + 1] - oy) * iy; c = (box[b + 4] - oy) * iy; near = Math.max(near, Math.min(a, c)); end = Math.min(end, Math.max(a, c)); a = (box[b + 2] - oz) * iz; c = (box[b + 5] - oz) * iz; near = Math.max(near, Math.min(a, c)); end = Math.min(end, Math.max(a, c)); if (end < Math.max(0, near) || near > best) continue;
      const first = link[node * 2], many = link[node * 2 + 1]; if (!many) { stack[top++] = first; stack[top++] = first + 1; continue; }
      for (let i = first; i < first + many; i += 1) {
        if ((kind[i] === RUNGS && !claws) || (kind[i] === LADDER && up > -2)) continue; const p = i * 9, ax = tri[p], ay = tri[p + 1], az = tri[p + 2], ux = tri[p + 3] - ax, uy = tri[p + 4] - ay, uz = tri[p + 5] - az, vx = tri[p + 6] - ax, vy = tri[p + 7] - ay, vz = tri[p + 8] - az, px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz; if (det > -1e-12 && det < 1e-12) continue;
        const inv = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) * inv; if (u < -1e-5 || u > 1.00001) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < -1e-5 || u + v > 1.00001) continue; const t = (vx * qx + vy * qy + vz * qz) * inv; if (t < 0 || t >= best) continue;
        if (below || up > -2) { const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, high = nx * up3[0] + ny * up3[1] + nz * up3[2]; if (below && high > 0) continue; if (up > -2 && Math.abs(high) < up * Math.sqrt(nx * nx + ny * ny + nz * nz)) continue; } best = t; found = i;
      }
    }
    if (found < 0) return null; const p = found * 9, ux = tri[p + 3] - tri[p], uy = tri[p + 4] - tri[p + 1], uz = tri[p + 5] - tri[p + 2], vx = tri[p + 6] - tri[p], vy = tri[p + 7] - tri[p + 1], vz = tri[p + 8] - tri[p + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1, side = nx * dx + ny * dy + nz * dz > 0 ? -1 : 1; hit.t = best; hit.nx = (side * nx) / l; hit.ny = (side * ny) / l; hit.nz = (side * nz) / l; hit.what = kind[found]; hit.which = found; return hit;
  }

  // The place on a triangle that is nearest to a point (Ericson, Real-Time Collision Detection).
  let qx = 0, qy = 0, qz = 0; function nearestOn(p, x, y, z) {
    const ax = tri[p], ay = tri[p + 1], az = tri[p + 2], bx = tri[p + 3], by = tri[p + 4], bz = tri[p + 5], cx = tri[p + 6], cy = tri[p + 7], cz = tri[p + 8], ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, d1 = ux * (x - ax) + uy * (y - ay) + uz * (z - az), d2 = vx * (x - ax) + vy * (y - ay) + vz * (z - az); if (d1 <= 0 && d2 <= 0) { qx = ax; qy = ay; qz = az; return; }
    const d3 = ux * (x - bx) + uy * (y - by) + uz * (z - bz), d4 = vx * (x - bx) + vy * (y - by) + vz * (z - bz); if (d3 >= 0 && d4 <= d3) { qx = bx; qy = by; qz = bz; return; } const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); qx = ax + v * ux; qy = ay + v * uy; qz = az + v * uz; return; }
    const d5 = ux * (x - cx) + uy * (y - cy) + uz * (z - cz), d6 = vx * (x - cx) + vy * (y - cy) + vz * (z - cz); if (d6 >= 0 && d5 <= d6) { qx = cx; qy = cy; qz = cz; return; } const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); qx = ax + w * vx; qy = ay + w * vy; qz = az + w * vz; return; }
    const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); qx = bx + w * (cx - bx); qy = by + w * (cy - by); qz = bz + w * (cz - bz); return; } const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; qx = ax + ux * v + vx * w; qy = ay + uy * v + vy * w; qz = az + uz * v + vz * w;
  }
  // Every triangle that comes near a ball, one after another: does(where its corners begin).
  function around(x, y, z, r, does) { let top = 0; stack[top++] = 0; while (top) { const node = stack[--top], b = node * 6; if (box[b] > x + r || box[b + 3] < x - r || box[b + 1] > y + r || box[b + 4] < y - r || box[b + 2] > z + r || box[b + 5] < z - r) continue; const first = link[node * 2], many = link[node * 2 + 1]; if (!many) { stack[top++] = first; stack[top++] = first + 1; continue; } for (let i = first; i < first + many; i += 1) if (kind[i] !== RUNGS && does(i * 9) === true) return true; } return false; }
  let tx = 0, ty = 0, tz = 0, tr = 0; const within = (p) => { nearestOn(p, tx, ty, tz); return (qx - tx) ** 2 + (qy - ty) ** 2 + (qz - tz) ** 2 < tr * tr; }, touches = (x, y, z, r) => { tx = x; ty = y; tz = z; tr = r; return around(x, y, z, r, within); };
  // How deep a ball is in whatever it is in the deepest, if that is more than least, and which way out of that (out). level: what lies under it or over it does not count.
  let most = 0, wx = 0, wy = 0, wz = 0, level = false; const deeper = (p) => { nearestOn(p, tx, ty, tz); const dx = tx - qx, dy = ty - qy, dz = tz - qz, d = Math.sqrt(dx * dx + dy * dy + dz * dz), deep = tr - d; if (deep <= most || d <= 1e-7) return false; if (level) { const a = dx * up3[1] - dy * up3[0], b = dz * up3[1] - dy * up3[2], c = dx * up3[2] - dz * up3[0]; if (a * a + b * b + c * c < 0.12 * d * d) return false; } most = deep; wx = dx / d; wy = dy / d; wz = dz / d; return false; };
  function deepest(x, y, z, r, flat, least, out) { tx = x; ty = y; tz = z; tr = r; level = flat; most = least; around(x, y, z, r, deeper); if (most <= least) return 0; out[0] = wx; out[1] = wy; out[2] = wz; return most; }
  return { ray, claw(...line) { claws = true; const h = ray(...line); claws = false; return h; }, touches, deepest, up3 };
}

// Something that carries her as long as it stands (treesOf). lies: says where it is now, as a place and a quaternion; there: whether she feels it, which she does not while it falls; upset: it lies on its side, and then it is in the way and nobody stands on it.
function mover({ name, stands: s, ...tree }) {
  const { box } = tree, own = feels(tree), mid = [0, 1, 2].map((k) => (box[k] + box[3 + k]) / 2), wide = Math.hypot(box[3] - box[0], box[4] - box[1], box[5] - box[2]) / 2, m = [s[0], s[1], s[2], s[4], s[5], s[6], s[8], s[9], s[10]], at = [s[12], s[13], s[14]], centre = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0], hit = { t: 0, nx: 0, ny: 0, nz: 0, what: 0 };          // m: its three axes, one after another
  const into = (x, y, z, out) => { out[0] = m[0] * x + m[1] * y + m[2] * z; out[1] = m[3] * x + m[4] * y + m[5] * z; out[2] = m[6] * x + m[7] * y + m[8] * z; return out; }, outOf = (x, y, z, out) => { out[0] = m[0] * x + m[3] * y + m[6] * z; out[1] = m[1] * x + m[4] * y + m[7] * z; out[2] = m[2] * x + m[5] * y + m[8] * z; return out; };
  const settles = () => { outOf(...mid, centre); for (let k = 0; k < 3; k += 1) { centre[k] += at[k]; own.up3[k] = m[k * 3 + 1]; } }; settles();
  const one = { name, wide, centre, there: true, upset: false,
    lies({ x, y, z }, { x: i, y: j, z: k, w }) { m[0] = 1 - 2 * (j * j + k * k); m[1] = 2 * (i * j + k * w); m[2] = 2 * (i * k - j * w); m[3] = 2 * (i * j - k * w); m[4] = 1 - 2 * (i * i + k * k); m[5] = 2 * (j * k + i * w); m[6] = 2 * (i * k + j * w); m[7] = 2 * (j * k - i * w); m[8] = 1 - 2 * (i * i + j * j); at[0] = x; at[1] = y; at[2] = z; settles(); },
    // Its outermost corners, seen from so many sides: what it touches the ground with, however it lies.
    corners(many = 80) { const { tri } = tree, list = []; for (let k = 0; k < many; k += 1) { const up = 1 - (2 * k + 1) / many, out = Math.sqrt(1 - up * up), turn = k * 2.399963, d = [Math.cos(turn) * out, up, Math.sin(turn) * out]; let best = -Infinity, at_ = 0; for (let i = 0; i < tri.length; i += 3) { const far = tri[i] * d[0] + tri[i + 1] * d[1] + tri[i + 2] * d[2]; if (far > best) { best = far; at_ = i; } } const p = [...tri.subarray(at_, at_ + 3)]; if (!list.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 0.02)) list.push(p); } return list; },
    near: (x, y, z, r) => (x - centre[0]) ** 2 + (y - centre[1]) ** 2 + (z - centre[2]) ** 2 < (wide + r) ** 2,
    ray(claws, ox, oy, oz, dx, dy, dz, far, up, below) {
      const lx = centre[0] - ox, ly = centre[1] - oy, lz = centre[2] - oz, s = Math.max(0, Math.min(far, lx * dx + ly * dy + lz * dz)); if ((lx - s * dx) ** 2 + (ly - s * dy) ** 2 + (lz - s * dz) ** 2 > wide * wide) return null;
      into(ox - at[0], oy - at[1], oz - at[2], a); into(dx, dy, dz, b); const h = (claws ? own.claw : own.ray)(...a, ...b, far, up, below); if (!h) return null; outOf(h.nx, h.ny, h.nz, a); hit.t = h.t; hit.nx = a[0]; hit.ny = a[1]; hit.nz = a[2]; hit.what = one.upset ? SLICK : h.what; return hit;
    },
    touches(x, y, z, r) { return one.near(x, y, z, r) && own.touches(...into(x - at[0], y - at[1], z - at[2], a), r); },
    deepest(x, y, z, r, flat, least, out) { if (!one.near(x, y, z, r)) return 0; const deep = own.deepest(...into(x - at[0], y - at[1], z - at[2], a), r, flat, least, b); if (deep) outOf(...b, out); return deep; }
  }; return one;
}

// Everything that is solid, as one, with what can be knocked over (others, see treesOf). What she stands on, what is in her way and what she sees past is asked here and nowhere else.
export function solidOf({ others = [], ...tree }) {
  const fixed = feels(tree), movers = others.map(mover);
  const line = (claws, x, y, z, dx, dy, dz, far, up = -2, below = false) => { let h = (claws ? fixed.claw : fixed.ray)(x, y, z, dx, dy, dz, far, up, below); for (const one of movers) if (one.there) h = one.ray(claws, x, y, z, dx, dy, dz, h ? h.t : far, up, below) ?? h; return h; };
  const ray = (x, y, z, dx, dy, dz, far, up, below) => line(false, x, y, z, dx, dy, dz, far, up, below), claw = (x, y, z, dx, dy, dz, far, up, below) => line(true, x, y, z, dx, dy, dz, far, up, below);          // claws feel a ladder as one piece
  // How high the floor is under a place, looked for from there down so far. Null where there is none. What is steeper than a roof is no floor, and what nobody stands on is none either.
  const FLOOR = 0.5, floor = (x, y, z, down) => { const h = ray(x, y, z, 0, -1, 0, down, FLOOR); return h && h.what !== SLICK ? y - h.t : null; };
  // How high the highest thing is there, whether anybody can stand on it or not.
  const crest = (x, y, z, down) => { const h = ray(x, y, z, 0, -1, 0, down); return h ? y - h.t : null; };
  // How much room there is over a place, at the most so much.
  const over = (x, y, z, far) => { const h = ray(x, y, z, 0, 1, 0, far, -2, true); return h ? h.t : far; };
  // Whether a straight line from one place to another meets nothing.
  function sees(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz); return l < 1e-6 || !ray(ax, ay, az, dx / l, dy / l, dz / l, l); }
  const touches = (x, y, z, r) => fixed.touches(x, y, z, r) || movers.some((one) => one.there && one.touches(x, y, z, r));
  // Pushes a ball (at: x, y, z) out of whatever it is in, the deepest first, a few times over. way: gets the direction it was pushed in altogether. flat: it is only pushed to the side, and what lies under it or over it does not count. Tells how far it was pushed.
  const w = [0, 0, 0]; function push(at, r, way = null, flat = false, times = 4) {
    const [x0, y0, z0] = at; for (let n = 0; n < times; n += 1) { let deep = fixed.deepest(at[0], at[1], at[2], r, flat, 1e-5, w); for (const one of movers) if (one.there) deep = one.deepest(at[0], at[1], at[2], r, flat, deep || 1e-5, w) || deep; if (deep === 0) break; if (flat) { const l = Math.hypot(w[0], w[2]); at[0] += (w[0] / l) * deep; at[2] += (w[2] / l) * deep; } else { at[0] += w[0] * deep; at[1] += w[1] * deep; at[2] += w[2] * deep; } }
    const dx = at[0] - x0, dy = at[1] - y0, dz = at[2] - z0, l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (way) { way[0] = l ? dx / l : 0; way[1] = l ? dy / l : 0; way[2] = l ? dz / l : 0; } return l;
  }
  return { ray, claw, floor, crest, over, sees, movers, holds: ({ what }) => [CLIMB, RUNGS, LADDER].includes(what), rungs: ({ what }) => what === RUNGS, poles: ({ what }) => what === LADDER, touches, push };
}
