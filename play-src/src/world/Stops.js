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
    this.places = new Map();
    this.marks = new Map();
    this.grounds = [];
  }

  // What a stop has laid on the ground at a point: 'paved' or 'dirt', or null where no stop has laid anything.
  groundAt(x, z) {
    for (const ground of this.grounds) {
      if (x < ground.minX || x > ground.maxX || z < ground.minZ || z > ground.maxZ) continue;
      const t = ground.triangles;
      for (let i = 0; i < t.length; i += 6) {
        const a = (t[i + 2] - t[i]) * (z - t[i + 1]) - (t[i + 3] - t[i + 1]) * (x - t[i]);
        const b = (t[i + 4] - t[i + 2]) * (z - t[i + 3]) - (t[i + 5] - t[i + 3]) * (x - t[i + 2]);
        const c = (t[i] - t[i + 4]) * (z - t[i + 5]) - (t[i + 1] - t[i + 5]) * (x - t[i + 4]);
        if ((a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0)) return ground.surface;
      }
    }
    return null;
  }

  // Keeps a piece of a stop's ground as flat triangles, so the car can be told what it is driving on.
  rememberGround(mesh) {
    const surface = mesh.userData.surface;
    if (surface !== 'paved' && surface !== 'dirt') throw new Error(`The stop ground "${mesh.name}" does not say whether it is paved or dirt.`);
    mesh.updateMatrixWorld(true);
    const position = mesh.geometry.attributes.position;
    const index = mesh.geometry.index;
    const count = index ? index.count : position.count;
    const triangles = new Float32Array(count * 2);
    const point = new THREE.Vector3();
    const ground = { surface, triangles, minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
    for (let i = 0; i < count; i += 1) {
      point.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld);
      triangles[i * 2] = point.x;
      triangles[i * 2 + 1] = point.z;
      ground.minX = Math.min(ground.minX, point.x);
      ground.maxX = Math.max(ground.maxX, point.x);
      ground.minZ = Math.min(ground.minZ, point.z);
      ground.maxZ = Math.max(ground.maxZ, point.z);
    }
    this.grounds.push(ground);
  }

  // A place a stop's model names for the game to put something of its own: where its middle is, the turn about y
  // of the way it faces, and its width and height. A stop that does not name it stops the page.
  markOf(id, name) {
    const mark = this.marks.get(`${id}:${name}`);
    if (!mark) throw new Error(`The stop "${id}" in the island model marks no place called "${name}".`);
    return mark;
  }

  // Where a built stop stands: its middle, and the directions to its front (towards its road) and its right.
  placeOf(id) {
    return this.places.get(id) || null;
  }

  // A camera that shows a built stop from the road side, a little to its right.
  viewOf(id) {
    const place = this.placeOf(id);
    if (!place) return null;
    const { middle, front, right } = place;
    return {
      position: new THREE.Vector3(middle.x + front.x * 26 + right.x * 12, middle.y + 8, middle.z + front.z * 26 + right.z * 12),
      target: new THREE.Vector3(middle.x, middle.y + 4, middle.z),
      fov: 50
    };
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
      // A stop's surfaces are numbered from the lowest up, and each is drawn over the one before.
      material.polygonOffsetFactor = GROUND_PULL - flush;
      material.polygonOffsetUnits = GROUND_PULL - flush;
      mesh.material = applyEveningShading(material);
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      this.rememberGround(mesh);
    } else {
      // The lit parts of a stop are one object with its colours written on its points.
      const painted = Boolean(mesh.geometry.attributes.color);
      mesh.material = applyEveningShading(new THREE.MeshLambertMaterial({ name: mesh.material.name, color: colour, vertexColors: painted }));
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
    const place = holder.userData.place;
    if (!Array.isArray(place) || place.length !== 4) throw new Error(`The stop "${id}" does not say where it stands.`);
    this.places.set(id, {
      middle: new THREE.Vector3(place[0], place[1], place[2]),
      front: new THREE.Vector3(Math.sin(place[3]), 0, Math.cos(place[3])),
      right: new THREE.Vector3(Math.cos(place[3]), 0, -Math.sin(place[3]))
    });
    for (const [key, value] of Object.entries(holder.userData)) {
      if (!key.startsWith('mark_')) continue;
      if (!Array.isArray(value) || value.length !== 6) throw new Error(`The stop "${id}" gives its mark "${key}" as ${Array.isArray(value) ? value.length : 'no'} numbers; it takes six.`);
      this.marks.set(`${id}:${key.slice('mark_'.length)}`, { position: new THREE.Vector3(value[0], value[1], value[2]), turn: value[3], width: value[4], height: value[5] });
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
