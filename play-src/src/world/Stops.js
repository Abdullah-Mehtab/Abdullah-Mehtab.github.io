// ABOUTME: Stands up the stops that are built into the island model: their walls, their lit windows, their ground and their solid boxes.
// ABOUTME: A stop is modelled in Blender and found here by name, so adding one changes no code in this file.
import * as THREE from 'three';
import { applyEveningShading } from './EveningLight.js';

// A stop's own ground lies on the terrain like a road does, and is drawn over it the same way.
const GROUND_PULL = -3;

export class Stops {
  constructor(world) {
    this.world = world;
    this.groups = new Map();
  }

  build() {
    const parts = [];
    const holders = [];
    for (const object of this.world.islandModel.children) {
      if (!object.name.startsWith('stop_')) continue;
      if (object.isMesh) parts.push(object);
      else if (object.name.endsWith('_solids')) holders.push(object);
    }
    for (const mesh of parts) this.dress(mesh);
    for (const holder of holders) this.makeSolid(holder);
    for (const [id, group] of this.groups) {
      if (!group.userData.solid) throw new Error(`The stop "${id}" in the island model has parts but no list of solid boxes.`);
      this.world.scene.add(group);
    }
  }

  groupFor(id) {
    if (!this.groups.has(id)) {
      const group = new THREE.Group();
      group.name = `stop_${id}`;
      this.groups.set(id, group);
    }
    return this.groups.get(id);
  }

  dress(mesh) {
    const { stop: id, glow, flush } = mesh.userData;
    if (!id) throw new Error(`The stop part "${mesh.name}" does not say which stop it belongs to.`);
    const colour = mesh.material.color.clone();
    if (Number.isFinite(glow)) {
      // A lit surface is brighter than white, which the bloom pass turns into glow, and shade does not dim it.
      mesh.material = new THREE.MeshBasicMaterial({ name: mesh.material.name, color: colour.multiplyScalar(glow) });
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    } else if (flush) {
      const material = new THREE.MeshLambertMaterial({ name: mesh.material.name, color: colour, side: THREE.DoubleSide });
      material.polygonOffset = true;
      material.polygonOffsetFactor = GROUND_PULL;
      material.polygonOffsetUnits = GROUND_PULL;
      mesh.material = applyEveningShading(material);
      mesh.castShadow = false;
      mesh.receiveShadow = true;
    } else {
      mesh.material = applyEveningShading(new THREE.MeshLambertMaterial({ name: mesh.material.name, color: colour }));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    this.groupFor(id).add(mesh);
  }

  makeSolid(holder) {
    const id = holder.name.slice('stop_'.length, -'_solids'.length);
    const boxes = holder.userData.boxes;
    if (!Array.isArray(boxes) || boxes.length < 7 || boxes.length % 7 !== 0) {
      throw new Error(`The stop "${id}" lists its solid boxes as ${Array.isArray(boxes) ? boxes.length : 'no'} numbers; it takes seven a box.`);
    }
    const group = this.groupFor(id);
    for (let index = 0; index < boxes.length; index += 7) {
      const [x, y, z, width, height, depth, turn] = boxes.slice(index, index + 7);
      this.world.physics.createFixedBox([x, y, z], [width, height, depth], {
        debugName: `stop_${id}_solid_${index / 7}`,
        visualName: group.name,
        rotation: [0, turn, 0],
        friction: 0.85,
        restitution: 0.02
      });
    }
    group.userData.solid = true;
  }
}
