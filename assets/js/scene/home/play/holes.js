// ABOUTME: The holes of the mouse in the walls: the piece of wall, skirting board and floor round each of them once more, cut out of the house's own triangles, light and all, and painted with the opening.
// ABOUTME: Only these pieces pay for it. Asked in the paint of the whole house it cost one part in twenty of every picture (measured 2026-12-31).
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { ROWS } from "../shading.js";

// What one sees there. Where a wall is laid of bricks one of them is missing, and where they are thin a corner of each of the two over it; a skirting board is gnawed open, and plaster is broken off round the hole, down to the bricks.
// The wall itself has the opening: whatever part of it lies there shows what one sees through it, the floor of the hole, its sides and its top, which the light reaches less the deeper they are. A picture of a hole laid onto the wall was flat, had none of the wall's light, and lay behind the skirting boards.
const HOLLOW = /* glsl */`
// Where it is, on the floor at the foot of its wall, and in w which way the wall looks, in quarters of a turn from +x to -z, and 4 more for a skirting board.
flat varying vec4 vHole;
float chance(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
// An arch of straight pieces, no two alike, so wide to each side and so high. x: how far a place is outside of it, negative inside; y: how far one looks along v until one meets it from inside.
vec2 arch(vec3 p, vec3 v, vec2 size, float rough, float own) {
  vec2 d = vec2(-1.0, 9.0); for (int k = 0; k < 8; k++) {
    float a = (float(k) + 0.6 * (chance(own + float(k)) - 0.5) * step(0.5, float(k)) * step(float(k), 6.5)) * 0.4488, much = 1.0 + rough * (chance(own + 17.0 + float(k)) - 0.5); vec2 n = vec2(cos(a), sin(a)); float off = dot(p.xy, n) - length(n * size) * much, goes = dot(v.xy, n);
    d.x = max(d.x, off); if (goes > 1e-4) d.y = min(d.y, max(-off, 0.0) / goes);
  } return d;
}
// colour: becomes what one sees there. fine: how much of the wall a dot of the screen shows (m). Tells what share of the light gets there.
float hollow(inout vec3 colour, float fine) {
  const vec3 BRICKS = vec3(0.225, 0.092, 0.058), DUST = vec3(0.150, 0.100, 0.072); vec3 o = vWorld - vHole.xyz; float quarter = mod(vHole.w, 4.0), own = floor(vHole.x * 5.0) + floor(vHole.z * 5.0) * 3.0; bool board = vHole.w > 3.5; vec2 ahead = quarter < 0.5 ? vec2(1.0, 0.0) : quarter < 1.5 ? vec2(0.0, -1.0) : quarter < 2.5 ? vec2(-1.0, 0.0) : vec2(0.0, 1.0), side = vec2(-ahead.y, ahead.x);
  vec3 p = vec3(dot(o.xz, side), o.y, dot(o.xz, ahead)), eye = vWorld - cameraPosition, v = normalize(vec3(dot(eye.xz, side), eye.y, dot(eye.xz, ahead))), n = normalize(vFacing);
  float kept = 1.0; if (n.y > 0.7) {
    // The floor before it: a little of what was broken out lies there, dust and a few crumbs, and no light comes back from the hole.
    float near = step(0.0, p.z) * smoothstep(0.17, 0.02, length(p.xz * vec2(1.0, 1.4))), dust = near * (0.18 + 0.30 * noise(p.xz * 46.0 + own)); vec2 q = p.xz / 0.017 + own, c = floor(q); float one = hash(c), turn = one * 40.0; vec2 f = fract(q) - 0.5 - 0.5 * (vec2(hash(c + 3.0), hash(c + 8.0)) - 0.5); f = abs(vec2(f.x * cos(turn) + f.y * sin(turn), f.y * cos(turn) - f.x * sin(turn))) * vec2(1.0, 0.7 + 0.7 * hash(c + 5.0));
    colour = mix(colour, DUST * 1.15, dust); colour = mix(colour, BRICKS * (0.7 + 0.6 * hash(c + 11.0)), near * step(0.72, one) * smoothstep(0.13, 0.13 - fine / 0.017, max(f.x, f.y) + 0.25 * min(f.x, f.y) - 0.10 * hash(c + 2.0))); kept = 1.0 - 0.40 * smoothstep(0.09, 0.05, abs(p.x)) * exp(-abs(p.z) / 0.030);
  } else {
    vec4 cell = uPattern[vKind * ${ROWS}]; vec2 d; float ring = 1.0; bool laid = !board && uPattern[vKind * ${ROWS} + 1].x > 0.4;
    if (laid) {
      // One brick, with the joints round it. A thin one leaves too little room: over it two corners are broken off.
      bool thin = cell.y < 0.07; float low = (floor(vHole.y / cell.y + 0.35) + 1.0) * cell.y - vHole.y, wide = 0.5 * cell.x * (1.0 + cell.z), up = (p.y - low) / cell.y, left = mix(0.058, 0.026 + 0.018 * chance(own), up), right = mix(0.056, 0.024 + 0.020 * chance(own + 3.0), up), tall = low + (0.86 + 0.14 * chance(own + 5.0)) * cell.y;
      d.x = max(abs(p.x) - wide, p.y - low); if (thin) d.x = min(d.x, max(max(p.x - right, -p.x - left) * 0.9, p.y - tall)); float over = v.y > 1e-4 ? (low - p.y) / v.y : 9.0; bool open_ = thin && (p.y > low || abs(p.x + v.x * over) < 0.045);
      d.y = min(abs(v.x) > 1e-4 ? ((thin && p.y > low ? (v.x > 0.0 ? right : left) : wide) - sign(v.x) * p.x) / abs(v.x) : 9.0, v.y > 1e-4 ? ((open_ ? tall : low) - p.y) / v.y : 9.0);
    } else { d = arch(p, v, board ? vec2(0.050, 0.076) : vec2(0.056, 0.088), board ? 0.10 : 0.16, own); if (!board) ring = arch(p, v, vec2(0.098, 0.136), 0.40, own + 40.0).x; }
    // Round it the plaster is gone, and one sees the bricks and its broken edge.
    if (ring < 0.0 && d.x > -fine) { vec2 q = vec2(p.x / 0.17, (vWorld.y) / 0.052); q.x += mod(floor(q.y), 2.0) * 0.5; vec2 f = abs(fract(q) - 0.5); float seam = max(smoothstep(0.455, 0.48, f.x), smoothstep(0.38, 0.44, f.y)); vec3 bare = mix(BRICKS * (0.62 + 0.5 * chance(floor(q.x) + floor(q.y) * 13.0 + own)), DUST * 1.5, seam * 0.7); colour = mix(colour, bare * mix(0.45, 1.0, smoothstep(0.0, 0.007, -ring)), smoothstep(0.0, fine, -ring)); }
    // Fresh wood where it was gnawed.
    if (board) colour = mix(colour, colour * 2.2 + 0.02, smoothstep(0.0045, 0.0045 - fine, d.x) * 0.8);
    float open = smoothstep(0.5 * fine, -0.5 * fine, d.x);
    float down = v.y < -1e-4 ? p.y / -v.y : 9.0, back = (0.16 + p.z) / max(-v.z, 1e-4), far = min(max(d.y, 0.0), min(down, back)), in_ = max(0.0, -(p.z + v.z * far)); vec3 at = p + v * far; bool floor_ = down <= min(d.y, back);
    vec3 seen = floor_ ? DUST * (0.75 + 0.5 * noise(at.xz * 60.0 + own)) : board && at.z > -0.020 ? colour * 2.0 + 0.015 : BRICKS * (0.8 + 0.35 * chance(floor(at.y / 0.052) + floor(at.z / 0.055) * 7.0 + own));
    float light = exp(-in_ / 0.040) * (floor_ ? 0.85 : at.y > p.y + 0.004 && v.y > 0.0 ? 0.40 : 0.62) * (far >= back ? 0.4 : 1.0); colour = mix(colour, seen, open); kept = mix(1.0, light, open);
  } return kept;
}`;

// Metres round a hole: how far to each side and up its piece of the wall goes, and out onto the floor; and how uneven that wall may be.
const [WIDE, HIGH, OUT, EVEN] = [0.17, 0.17, 0.17, 0.012];
// What of a many-sided face lies on that side of a level or upright plane. Every corner is a list: where it is, and then whatever else changes evenly from one to the next.
const cut = (face, k, at, side) => face.flatMap((a, i) => { const b = face[(i + 1) % face.length], [da, db] = [(a[k] - at) * side, (b[k] - at) * side], here = da >= 0 ? [a] : []; return (da < 0) === (db < 0) ? here : [...here, a.map((v, n) => v + ((b[n] - v) * da) / (da - db))]; });

// house: from planHouse, with its lists. dug: the holes of trails.json, in millimetres.
export function holesIn({ parts, table, low, lists: { place, light, what, facing, ids } }, dug) {
  const step = table.span / 65535, from = low.toArray(), corners = [], near = dug.filter(([, , , , how]) => how !== "low").map(([x, y, z, degrees, how]) => {          // under the cupboards nobody sees one
    const way = (degrees * Math.PI) / 180, ahead = [Math.round(Math.cos(way)), 0, -Math.round(Math.sin(way))], at = [x, y, z].map((v) => v / 1000), k = ahead[0] ? 0 : 2, most = [WIDE, HIGH, WIDE], least = [-WIDE, -0.02, -WIDE]; least[k] = ahead[k] > 0 ? -EVEN : -OUT; most[k] = ahead[k] > 0 ? OUT : EVEN;
    return { at, ahead, k, hole: [...at, degrees / 90 + (how === "board" ? 4 : 0)], least: least.map((v, i) => at[i] + v), most: most.map((v, i) => at[i] + v) };
  });
  // Which hole a triangle is near, if any, from the n-th on. This is asked in the numbers of the file itself, by something as small as this, because there are nearly half a million triangles and the page's thread waits: written into the loop below it took a third of a second.
  const [x0, x1, y1, z0, z1] = [["least", 0], ["most", 0], ["most", 1], ["least", 2], ["most", 2]].map(([side, q]) => Float64Array.from(near, (one) => (one[side][q] - from[q]) / step)), highest = Math.max(...y1); let paint = null;
  const beside = (n, a, b, c) => { const ax = place[a], bx = place[b], cx = place[c], az = place[a + 2], bz = place[b + 2], cz = place[c + 2]; for (; n < x0.length; n += 1) if ((ax <= x1[n] || bx <= x1[n] || cx <= x1[n]) && (ax >= x0[n] || bx >= x0[n] || cx >= x0[n]) && (az <= z1[n] || bz <= z1[n] || cz <= z1[n]) && (az >= z0[n] || bz >= z0[n] || cz >= z0[n])) return n; return -1; };
  for (const { name, at: moved, start, count } of table.parts) if (!moved) for (let t = start; t < start + count; t += 3) {
    const a = ids[t] * 3, b = ids[t + 1] * 3, c = ids[t + 2] * 3; if (place[a + 1] > highest && place[b + 1] > highest && place[c + 1] > highest) continue;
    for (let n = beside(0, a, b, c); n >= 0; n = beside(n + 1, a, b, c)) {
      const { at, ahead, k, hole, least, most } = near[n], look = ids[t] * 4, floor = facing[look + 1] > 88; if (!floor && facing[look + k] * ahead[k] < 88) continue;          // 88 of 127: more or less that way
      const three = [ids[t], ids[t + 1], ids[t + 2]], [x, y, z] = [0, 1, 2].map((q) => three.map((i) => place[i * 3 + q] * step + from[q])); if (floor ? Math.abs(y[0] - at[1]) > 0.02 : (k ? z : x).some((v) => Math.abs(v - at[k]) > EVEN)) continue;
      let face = three.map((i, m) => [x[m], y[m], z[m], light[i * 2] / 65535, light[i * 2 + 1] / 65535]); for (let q = 0; q < 3; q += 1) face = cut(cut(face, q, least[q], 1), q, most[q], -1); if (face.length < 3) continue;
      paint ??= parts[name].material; const rest = [...[0, 1, 2].map((q) => facing[look + q] / 127), 0, ...[0, 1, 2, 3].map((q) => what[look + q] / 255), ...hole]; for (let m = 1; m < face.length - 1; m += 1) for (const corner of [face[0], face[m], face[m + 1]]) corners.push(...corner.slice(0, 3).map((v, q) => (v - from[q]) / table.span), ...corner.slice(3), ...rest);
    }
  }
  if (!paint) throw new Error("none of the mouse's holes is in a wall of this house");
  const all = new THREE.InterleavedBuffer(new Float32Array(corners), 17), geometry = new THREE.BufferGeometry(); for (const [name, size, first] of [["position", 3, 0], ["aLight", 2, 3], ["aFacing", 4, 5], ["aWhat", 4, 9], ["aHole", 4, 13]]) geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(all, size, first));
  const { vertexShader, fragmentShader, defines, uniforms, uniformsGroups } = paint, mesh = new THREE.Mesh(geometry, Object.assign(new THREE.ShaderMaterial({ vertexShader, fragmentShader: fragmentShader.replace("void main() {", `${HOLLOW}\nvoid main() {`), defines: { ...defines, HOLES: 1 }, uniforms, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), { uniformsGroups })); mesh.frustumCulled = false; return mesh;
}
