// ABOUTME: Writes down where the cat goes, every quarter of a metre of her way through the house, for blender/probes.py to ask how much light falls there.
// ABOUTME: Usage, from the repository's root: node assets/models/_source/home/tools/steps.mjs <steps.json>
import { writeFileSync } from 'node:fs';
import { walkway } from '../../../../js/scene/home/walk.js';
const EVERY = 0.25, walk = walkway(), out = { at: [], way: [], ends: [] }, steps = [];
for (let d = 0; d < walk.long + EVERY; d += EVERY) steps.push([...walk.at(Math.min(d, walk.long), out).at].map((v) => Number(v.toFixed(4))));
writeFileSync(process.argv[2], JSON.stringify(steps)); console.log(`${steps.length} steps along ${walk.long.toFixed(1)} metres`);
