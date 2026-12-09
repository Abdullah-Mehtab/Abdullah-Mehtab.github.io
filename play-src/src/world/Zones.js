// ABOUTME: Creates the portfolio stops and stands the kept FCC building on the university's plot.
// ABOUTME: Gives that building its colliders; every other stop's building comes from the island model (Stops.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { applyEveningShading } from './EveningLight.js';
import { worldZones } from './worldData.js';

const FCC_ZONE_ID = 'education';
const FCC_ASSET_NAME = 'EnvLandmark_library';
// The model's entrance faces its own -z, and its walls are not centred on its origin. Both solid boxes are given
// in the model's space as centre and size, in metres: the walls, and the plinth with the entrance steps.
const FCC_SOLIDS = [
  { name: 'walls', centre: [0, 6.2, 2.4], size: [17.6, 12.4, 11.4] },
  { name: 'plinth', centre: [0, 0.29, 1.0], size: [18.6, 0.58, 14.4] }
];

export class Zones {
  constructor(world) {
    this.world = world;
  }

  build() {
    for (const definition of worldZones) {
      this.createZone(definition);
    }
  }

  createZone(definition) {
    const zone = {
      ...definition,
      position: new THREE.Vector3(definition.position[0], definition.position[1], definition.position[2]),
      visited: false
    };
    this.world.zones.push(zone);

    const group = new THREE.Group();
    group.name = `ZONE_${definition.id}_${definition.name.replace(/\s+/g, '_')}`;
    group.position.copy(zone.position);
    if (zone.id === FCC_ZONE_ID) this.addFccBuilding(group, zone);
    this.world.scene.add(group);
  }

  addFccBuilding(group, zone) {
    const source = this.world.cloneEnvironmentAsset(FCC_ASSET_NAME);
    if (!source) throw new Error(`The FCC building model (${FCC_ASSET_NAME}) is missing from the loaded models.`);
    const building = this.mergeStaticMeshes(source, zone.id);
    building.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
        applyEveningShading(object.material);
      }
    });
    group.add(building);

    // The plot, and which way its road lies, come from the island model. The entrance is turned to the road.
    const place = this.world.stops.placeOf(zone.id);
    if (!place) throw new Error('The island model has no plot for the university, so the FCC building has nowhere to stand.');
    const turn = Math.atan2(place.front.x, place.front.z) + Math.PI;
    group.position.set(place.middle.x, place.middle.y, place.middle.z);
    group.rotation.y = turn;
    for (const solid of FCC_SOLIDS) {
      const [x, y, z] = solid.centre;
      this.world.physics.createFixedBox(
        [place.middle.x + x * Math.cos(turn) + z * Math.sin(turn), place.middle.y + y, place.middle.z - x * Math.sin(turn) + z * Math.cos(turn)],
        solid.size,
        {
          debugName: `ZONE_${zone.id}_${solid.name}`,
          visualName: building.name,
          rotation: [0, turn, 0],
          friction: 0.85,
          restitution: 0.02
        }
      );
    }
  }

  mergeStaticMeshes(asset, zoneId) {
    asset.updateMatrixWorld(true);
    const byMaterial = new Map();
    const passthrough = [];

    asset.traverse((object) => {
      if (!object.isMesh || !object.geometry || Array.isArray(object.material)) {
        if (object.isMesh) passthrough.push(object.clone());
        return;
      }
      const material = object.material;
      const geometry = object.geometry.clone();
      geometry.applyMatrix4(object.matrixWorld);
      const key = `${materialSignature(material)}:${geometrySignature(geometry)}`;
      if (!byMaterial.has(key)) byMaterial.set(key, { material, geometries: [] });
      byMaterial.get(key).geometries.push(geometry);
    });

    const group = new THREE.Group();
    group.name = `VIS_Landmark_${zoneId}`;
    for (const [index, entry] of Array.from(byMaterial.values()).entries()) {
      const merged = entry.geometries.length === 1 ? entry.geometries[0] : mergeGeometries(entry.geometries, false);
      if (!merged) {
        for (const geometry of entry.geometries) geometry.dispose();
        continue;
      }
      const mesh = new THREE.Mesh(merged, entry.material);
      mesh.name = `FCCStaticMaterial_${index}`;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    for (const object of passthrough) group.add(object);
    return group.children.length ? group : asset;
  }
}

function geometrySignature(geometry) {
  const attributes = Object.entries(geometry.attributes)
    .map(([name, attribute]) => `${name}:${attribute.itemSize}:${attribute.normalized ? 1 : 0}:${attribute.array?.constructor?.name || 'array'}`)
    .sort()
    .join('|');
  return `${geometry.index ? 'indexed' : 'plain'}:${attributes}`;
}

function materialSignature(material) {
  return [
    material.type,
    material.color?.getHexString?.() || '',
    material.emissive?.getHexString?.() || '',
    material.emissiveIntensity ?? '',
    material.roughness ?? '',
    material.metalness ?? '',
    material.opacity ?? 1,
    material.transparent ? 1 : 0,
    material.side ?? THREE.FrontSide,
    material.vertexColors ? 1 : 0,
    material.alphaTest ?? 0,
    textureSignature(material.map)
  ].join(':');
}

function textureSignature(texture) {
  if (!texture) return '';
  return texture.source?.uuid || texture.image?.src || texture.uuid;
}
