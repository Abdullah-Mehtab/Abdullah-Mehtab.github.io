// ABOUTME: Writes the road and stop layout from worldData.js as JSON for the Blender island script.
// ABOUTME: worldData.js stays the one place where road control points and stop positions are typed.

import { writeFile } from 'node:fs/promises';
import { ISLAND_RADIUS, roadPaths, worldZones } from '../../play-src/src/world/worldData.js';

const output = process.argv[2];
if (!output) throw new Error('Usage: node play-assets/tools/export-layout.mjs <output.json>');

await writeFile(output, JSON.stringify({
  islandRadius: ISLAND_RADIUS,
  roads: roadPaths.map((path) => ({
    id: path.id,
    hierarchy: path.hierarchy,
    closed: Boolean(path.closed),
    width: path.width,
    shoulder: path.shoulder,
    points: path.points
  })),
  zones: worldZones.map((zone) => ({ id: zone.id, x: zone.position[0], z: zone.position[2], radius: zone.radius }))
}, null, 2));
console.log(`Wrote ${roadPaths.length} roads and ${worldZones.length} stops to ${output}`);
