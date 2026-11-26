// ABOUTME: Stands the street lamps from the island model along the roads and makes their lanterns glow.
// ABOUTME: A lantern is a surface brighter than white, which bloom turns into glow. A car that hits a lamp at speed knocks it over.
import * as THREE from 'three';
import { applyEveningShading, EVENING } from './EveningLight.js';

// How many times brighter than white a lit lantern is. Anything above 1 blooms.
const LANTERN_BRIGHTNESS = 5.5;
const POOL_RADIUS = 7.5;
// The post and its arm for collision, matching the model. Together they weigh about a sixteenth of the car, so
// a hit costs the car a little speed and sends the lamp over, not into the sky.
const POST = { height: 4.15, radius: 0.11, weight: 1.0 };
const ARM = { center: [0, 4.02, 0.9], halfSize: [0.25, 0.1, 0.9], weight: 0.35 };
// A car going slower than this, in metres a second, is stopped by a lamp like by any post. Faster, the lamp
// breaks off its foot.
const BREAKAWAY_SPEED = 8;
// How close the car's middle comes to a post before its nose can touch it, and how much further ahead a fast car
// is looked for, in seconds of travel.
const CAR_REACH = 3.6;
const LOOK_AHEAD = 0.15;
// A let-go post moving faster than this, in metres or radians a second, has been hit.
const HIT_SPEED = 1.5;
const DARK_GLASS = new THREE.Color(0x2a2620);

export class Lamps {
  constructor(world) {
    this.world = world;
    this.lamps = [];
    this.dummy = new THREE.Object3D();
  }

  build() {
    const model = this.world.islandModel;
    const lamp = model.getObjectByName('lamp');
    const places = model.getObjectByName('lamp_places')?.userData?.places;
    if (!lamp) throw new Error('The island model has no object named "lamp".');
    if (!Array.isArray(places) || places.length < 3) throw new Error('The island model says nowhere to stand its lamps.');
    const count = places.length / 3;

    const parts = [];
    lamp.updateMatrixWorld(true);
    lamp.traverse((object) => {
      if (object.isMesh) parts.push(object);
    });
    if (!parts.some((part) => part.material.name === 'lamp_glass')) {
      throw new Error('The lamp model has no part made of the material "lamp_glass", so nothing would glow.');
    }

    this.group = new THREE.Group();
    this.group.name = 'lamps';
    const dummy = new THREE.Object3D();
    this.meshes = parts.map((part) => {
      const isGlass = part.material.name === 'lamp_glass';
      const material = isGlass
        ? new THREE.MeshBasicMaterial({ color: 0xffffff })
        : applyEveningShading(new THREE.MeshLambertMaterial({ color: part.material.color.clone() }));
      material.name = part.material.name;
      // The part keeps its place inside the lamp, so the geometry is moved into the lamp's own space once.
      const geometry = part.geometry.clone().applyMatrix4(new THREE.Matrix4().copy(lamp.matrixWorld).invert().multiply(part.matrixWorld));
      const mesh = new THREE.InstancedMesh(geometry, material, count);
      mesh.name = `lamp_${isGlass ? 'lanterns' : 'posts'}`;
      mesh.castShadow = !isGlass;
      if (isGlass) this.lanterns = mesh;
      this.group.add(mesh);
      return mesh;
    });
    const meshes = this.meshes;
    this.litGlass = EVENING.lamp.clone().multiplyScalar(LANTERN_BRIGHTNESS);

    const pools = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(POOL_RADIUS * 2, POOL_RADIUS * 2).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: EVENING.lamp.clone().multiplyScalar(0.55),
        alphaMap: makePoolTexture(),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -10,
        polygonOffsetUnits: -10
      }),
      count
    );
    pools.name = 'lamp_pools';
    pools.renderOrder = 4;
    this.pools = pools;
    this.group.add(pools);

    for (let index = 0; index < count; index += 1) {
      const x = places[index * 3];
      const z = places[index * 3 + 1];
      const yaw = places[index * 3 + 2];
      const ground = this.world.island.heightAt(x, z);
      dummy.position.set(x, ground, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.updateMatrix();
      for (const mesh of meshes) mesh.setMatrixAt(index, dummy.matrix);
      this.lanterns.setColorAt(index, this.litGlass);
      // The pool of light lies under the lantern, which hangs out over the road from the post.
      dummy.position.set(x + Math.sin(yaw) * 1.5, ground + 0.02, z + Math.cos(yaw) * 1.5);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      pools.setMatrixAt(index, dummy.matrix);
      const body = this.world.physics.createBreakawayPost([x, ground, z], yaw, POST, ARM, {
        debugName: `lamp_post_${index}`,
        visualName: 'lamp_posts'
      });
      this.lamps.push({ body, x, z, foot: { x, y: ground, z }, turn: body.rotation(), standing: true, loose: false });
    }
    this.lanterns.instanceColor.needsUpdate = true;
    for (const mesh of [...meshes, pools]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      // A knocked lamp can end up anywhere, so the whole set is always drawn.
      mesh.frustumCulled = false;
    }
    this.world.scene.add(this.group);
  }

  wasHit(body) {
    const velocity = body.linvel();
    const spin = body.angvel();
    return Math.hypot(velocity.x, velocity.y, velocity.z) > HIT_SPEED || Math.hypot(spin.x, spin.y, spin.z) > HIT_SPEED;
  }

  // A standing lamp is fixed in the ground, and let go only while a car is coming at it fast enough to break it
  // off. One that has been hit is drawn where the physics has it, goes dark and loses its pool of light.
  update(vehicle) {
    const car = vehicle?.body ? vehicle.body.translation() : null;
    const velocity = car ? vehicle.body.linvel() : null;
    const speed = car ? Math.hypot(velocity.x, velocity.z) : 0;
    const reach = CAR_REACH + speed * LOOK_AHEAD;
    let moved = false;
    this.lamps.forEach((lamp, index) => {
      if (lamp.standing) {
        if (!lamp.loose || !this.wasHit(lamp.body)) {
          const coming = Boolean(car) && speed > BREAKAWAY_SPEED && Math.hypot(car.x - lamp.x, car.z - lamp.z) < reach;
          if (coming === lamp.loose) return;
          if (!coming) {
            // The car went by without touching it, so it is fixed again exactly where it stood.
            lamp.body.setTranslation(lamp.foot, false);
            lamp.body.setRotation(lamp.turn, false);
          }
          this.world.physics.setPostLoose(lamp.body, coming);
          lamp.loose = coming;
          return;
        }
        lamp.standing = false;
        this.lanterns.setColorAt(index, DARK_GLASS);
        this.lanterns.instanceColor.needsUpdate = true;
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.pools.setMatrixAt(index, this.dummy.matrix);
        this.pools.instanceMatrix.needsUpdate = true;
      }
      if (lamp.body.isSleeping()) return;
      const position = lamp.body.translation();
      const rotation = lamp.body.rotation();
      this.dummy.position.set(position.x, position.y, position.z);
      this.dummy.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      this.dummy.scale.setScalar(1);
      this.dummy.updateMatrix();
      for (const mesh of this.meshes) mesh.setMatrixAt(index, this.dummy.matrix);
      moved = true;
    });
    if (moved) for (const mesh of this.meshes) mesh.instanceMatrix.needsUpdate = true;
  }
}

// A round patch, bright in the middle and gone at the rim. An alpha map is read from brightness.
function makePoolTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgb(255, 255, 255)');
  gradient.addColorStop(0.25, 'rgb(150, 150, 150)');
  gradient.addColorStop(0.6, 'rgb(45, 45, 45)');
  gradient.addColorStop(1, 'rgb(0, 0, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}
