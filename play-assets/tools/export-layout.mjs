// ABOUTME: Writes the road and stop layout from worldData.js as JSON for the Blender island script.
// ABOUTME: worldData.js stays the one place where road control points and stop positions are typed.

import { writeFile } from 'node:fs/promises';
import { roadPaths, worldZones } from '../../play-src/src/world/worldData.js';
import { islandLayout } from './island-layout.mjs';

const output = process.argv[2];
if (!output) throw new Error('Usage: node play-assets/tools/export-layout.mjs <output.json>');

await writeFile(output, islandLayout());
console.log(`Wrote ${roadPaths.length} roads and ${worldZones.length} stops to ${output}`);
