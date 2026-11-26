// ABOUTME: Stands the street lamps from the island model along the roads and makes their lanterns glow.
// ABOUTME: A lantern is a surface brighter than white, which bloom turns into glow. A car that hits a lamp knocks it over.
import * as THREE from 'three';
import { applyEveningShading, EVENING } from './EveningLight.js';

// How many times brighter than white a lit lantern is. Anything above 1 blooms.
const LANTERN_BRIGHTNESS = 5.5;
const POOL_RADIUS = 7.5;
// The post is this thick and this tall for collision, matching the model. It is light, so a car that hits it
// knocks it flat and drives on instead of stopping dead against it.
const POST_RADIUS = 0.11;
const POST_HEIGHT = 4.3;
const POST_DENSITY = 0.35;
// A lamp leaning further than this, as the cosine of its lean, has been knocked over and stops lighting the ground.
const UPRIGHT_ENOUGH = 0.9;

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
        ? new THREE.MeshBasicMaterial({ color: EVENING.lamp.clone().multiplyScalar(LANTERN_BRIGHTNESS) })
        : applyEveningShading(new THREE.MeshLambertMaterial({ color: part.material.color.clone() }));
      material.name = part.material.name;
      // The part keeps its place inside the lamp, so the geometry is moved into the lamp's own space once.
      const geometry = part.geometry.clone().applyMatrix4(new THREE.Matrix4().copy(lamp.matrixWorld).invert().multiply(part.matrixWorld));
      const mesh = new THREE.InstancedMesh(geometry, material, count);
      mesh.name = `lamp_${isGlass ? 'lanterns' : 'posts'}`;
      mesh.castShadow = !isGlass;
      this.group.add(mesh);
      return mesh;
    });
    const meshes = this.meshes;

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
      // The pool of light lies under the lantern, which hangs out over the road from the post.
      dummy.position.set(x + Math.sin(yaw) * 1.5, ground + 0.02, z + Math.cos(yaw) * 1.5);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      pools.setMatrixAt(index, dummy.matrix);
      const body = this.world.physics.createLooseCylinder([x, ground, z], POST_HEIGHT, POST_RADIUS, {
        debugName: `lamp_post_${index}`,
        visualName: 'lamp_posts',
        density: POST_DENSITY
      });
      body.setRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), false);
      this.lamps.push({ body, lit: true });
    }
    for (const mesh of [...meshes, pools]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      // A knocked lamp can end up anywhere, so the whole set is always drawn.
      mesh.frustumCulled = false;
    }
    this.world.scene.add(this.group);
  }

  // Lamps that have been hit are drawn where the physics has them. One that has gone over loses its pool of light.
  update() {
    let moved = false;
    this.lamps.forEach((lamp, index) => {
      if (lamp.body.isSleeping()) return;
      const position = lamp.body.translation();
      const rotation = lamp.body.rotation();
      this.dummy.position.set(position.x, position.y, position.z);
      this.dummy.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      this.dummy.scale.setScalar(1);
      this.dummy.updateMatrix();
      for (const mesh of this.meshes) mesh.setMatrixAt(index, this.dummy.matrix);
      moved = true;
      // How upright the post still is: 1 standing, 0 lying flat.
      const upright = 1 - 2 * (rotation.x * rotation.x + rotation.z * rotation.z);
      if (lamp.lit && upright < UPRIGHT_ENOUGH) {
        lamp.lit = false;
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.pools.setMatrixAt(index, this.dummy.matrix);
        this.pools.instanceMatrix.needsUpdate = true;
      }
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
