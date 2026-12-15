// ABOUTME: Returns the road and stop layout that Blender reads to build the island.
// ABOUTME: The exporter and the source check need the same JSON text, including its spacing.

import { ISLAND_RADIUS, roadPaths, worldZones } from '../../play-src/src/world/worldData.js';

export function islandLayout() {
  return JSON.stringify({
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
  }, null, 2);
}
