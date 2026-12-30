// ABOUTME: The light at any place where Cassie can be (probes.json, tools/probes.py): what arrives there from each of the four lights, mixed from the places nearest to her in the same room.
const WIDE = 20, SQUARE = 1.6, KEEPS = 6, EASES = 10.5;          // EASES: how fast the light on somebody who walks goes over into that of the next place, as a share of what is left each second
export function lightAround(table) {
  const { at, light, most, room } = table, n = at.length / 3, squares = new Map(), key = (i, k) => i * 4096 + k; for (let p = 0; p < n; p += 1) { const id = key(Math.floor(at[p * 3] / SQUARE), Math.floor(at[p * 3 + 2] / SQUARE)); if (!squares.has(id)) squares.set(id, []); squares.get(id).push(p); }
  const best = [], soft = new Float32Array(WIDE); let begun = false, last = [0, 0, 0];
  // place: a vector in the house. dt: how long ago it was asked last, for whoever walks; without it the light is that of the place at once. Writes the numbers that lit.js reads for a step of her way.
  return function around(place, now, dt = 9) {
    const [i0, k0] = [Math.floor(place.x / SQUARE), Math.floor(place.z / SQUARE)], mine = roomAt(place); let wide = 1; do { best.length = 0; for (let i = -wide; i <= wide; i += 1) for (let k = -wide; k <= wide; k += 1) for (const p of squares.get(key(i0 + i, k0 + k)) || []) { const dx = at[p * 3] - place.x, dy = (at[p * 3 + 1] - place.y) * 1.8, dz = at[p * 3 + 2] - place.z, d = dx * dx + dy * dy + dz * dz + (room[p] === mine ? 0 : 3); best.push([d, p]); } wide += 1; } while (best.length < 3 && wide < 6);
    best.sort((a, b) => a[0] - b[0]); if (best.length > KEEPS) best.length = KEEPS; if (!best.length) return; let sum = 0; const far = best[best.length - 1][0] * 1.05 + 1e-3; for (const one of best) { one[2] = ((1 - one[0] / far) ** 2) / (one[0] + 0.03); sum += one[2]; }
    const jump = Math.hypot(place.x - last[0], place.y - last[1], place.z - last[2]) > 1.5; last = [place.x, place.y, place.z]; const share = 1 - Math.exp(-dt * EASES); for (let c = 0; c < WIDE; c += 1) { let v = 0; for (const [, p, w] of best) v += light[p * WIDE + c] * w; v = ((v / sum) / 999) * most[c]; soft[c] = begun && !jump ? soft[c] + (v - soft[c]) * share : v; now[c] = soft[c]; } begun = true;
  };
}
// Which room of the house a place is in, so that no light comes through a wall: the rooms in a row from the left, 1 to 5, and ten more in the storey above; 80 is on the roofs. Out of doors it is the street (90), the store across it (95), or the yard behind the house with the one beside it (91).
// 19 is the stair well under the hole in the roof, which lies inside the study and has a lamp of its own. tools/probes.py says the same.
export const roomAt = ({ x, y, z }) => (z > 12.4 && x > -4.8 && x < 0.2 ? 95 : z > 0.5 ? 90 : z < -9.3 || x > 13.4 ? 91 : y > 6.4 ? 80 : y > 3.1 && x > -5.4 && x < -3.3 && z > -5.8 && z < -4.2 ? 19 : (y > 3.1 ? 10 : 0) + (x < -8.3 ? 1 : x < -3.2 ? 2 : x < 3.2 ? 3 : x < 8.3 ? 4 : 5));
