// ABOUTME: Picks the places where the light on Cassie is asked for, out of all the places she can reach (ways.mjs, PLACES=): close together in the rooms, in the store and where lamps hang low, a little further apart in the open.
// ABOUTME: Usage: node probes.mjs <places.json> <steps.json>
import { readFileSync, writeFileSync } from 'node:fs';
const [, , from, out] = process.argv, all = JSON.parse(readFileSync(from)), CELL = 4.6, kept = new Map(), list = [], key = (i, j, k) => `${i} ${j} ${k}`;
const inside = (x, z) => x > -13.4 && x < 13.4 && z > -9.3 && z < 0.4, store = (x, z) => z > 12.4 && x > -4.8 && x < 0.2;
const apart = ([x, y, z]) => (store(x, z) ? 0.45 : inside(x, z) ? (y > 3.1 && (y > 6.4 || Math.abs(x) > 8.3) ? 0.9 : 0.45) : 0.9);
// Dealt out by chance, always in the same order, so that what is close together does not all come from one corner.
let seed = 7; const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; for (let i = all.length - 1; i > 0; i -= 1) { const j = Math.floor(chance() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
for (const p of all) { const r = apart(p), i = Math.floor(p[0] / CELL), k = Math.floor(p[2] / CELL), j = Math.floor(p[1] / 2); let near = false; for (let a = -1; a <= 1 && !near; a += 1) for (let b = -1; b <= 1 && !near; b += 1) for (let h = -1; h <= 1 && !near; h += 1) for (const q of kept.get(key(i + a, j + h, k + b)) || []) if (Math.hypot(q[0] - p[0], (q[1] - p[1]) * 2.5, q[2] - p[2]) < r) { near = true; break; } if (near) continue; const id = key(i, j, k); if (!kept.has(id)) kept.set(id, []); kept.get(id).push(p); list.push(p); }
writeFileSync(out, JSON.stringify(list)); console.log(`${list.length} places out of ${all.length}`);
