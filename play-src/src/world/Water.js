// ABOUTME: Builds stylized ocean, shallow shelf, and animated coast foam for /play.
// ABOUTME: Uses the same irregular island outline as the terrain so water no longer reads as a circle.
import * as THREE from 'three';
import { ISLAND_RADIUS, WORLD_HALF_SIZE } from './worldData.js';
import { getIslandBoundaryRadius, getIslandBoundaryRatio, makeIslandBandGeometry, WATER_Y } from './WorldMaterials.js';

const SPLASH_LIMITS = { low: 12, medium: 24, high: 40 };
const WAKE_LIMITS = { low: 10, medium: 26, high: 42 };
const FOAM_STREAK_LIMITS = { low: 6, medium: 14, high: 24 };
const SPLASH_PROFILE = {
  burstsPerWheel: 2,
  shoreIntensity: 0.78,
  waterIntensity: 1.08,
  shoreLife: 0.82,
  waterLife: 0.96,
  lifeJitter: 0.22,
  baseScale: 0.82,
  scaleJitter: 0.66,
  lateralSpread: 2.2,
  verticalMin: 1.0,
  verticalMax: 1.62
};
const WAKE_PROFILE = {
  shoreScale: 0.82,
  waterScale: 1.05,
  shoreLife: 1.18,
  waterLife: 1.55,
  stretchBase: 1.18,
  stretchSpeed: 0.032,
  stretchMax: 2.7,
  expansion: 2.6
};
const FOAM_STREAK_PROFILE = {
  shoreLife: 1.05,
  waterLife: 1.32,
  shoreWidth: 0.52,
  waterWidth: 0.72,
  shoreLength: 3.35,
  waterLength: 4.7,
  speedStretch: 0.055,
  expansion: 1.1
};
const SHORE_WAKE_RATIO = 0.94;
const WATER_DRAG_RATIO = 1.012;
const WATER_RESPAWN_RATIO = 1.04;

export class Water {
  constructor(world) {
    this.world = world;
    this.waterMeshes = [];
    this.foamMeshes = [];
    this.splashes = [];
    this.wakes = [];
    this.foamStreaks = [];
    this.maxSplashes = SPLASH_LIMITS.medium;
    this.maxWakes = WAKE_LIMITS.medium;
    this.maxFoamStreaks = FOAM_STREAK_LIMITS.medium;
    this.lastSplashAt = -Infinity;
    this.lastSplashAudioAt = -Infinity;
    this.lastWakeAt = -Infinity;
    this.splashCursor = 0;
    this.submergeTime = 0;
    this.wakeCursor = 0;
    this.foamStreakCursor = 0;
    this.splashDummy = new THREE.Object3D();
    this.wakeDummy = new THREE.Object3D();
    this.foamStreakDummy = new THREE.Object3D();
    this.splashGeometry = new THREE.SphereGeometry(0.18, 6, 4);
    this.splashMaterial = new THREE.MeshBasicMaterial({
      color: 0xeafff7,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    this.wakeGeometry = new THREE.RingGeometry(0.58, 1.0, 28);
    this.wakeGeometry.rotateX(-Math.PI / 2);
    this.wakeMaterial = new THREE.MeshBasicMaterial({
      color: 0xeafff7,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    this.foamStreakGeometry = makeFoamStreakGeometry();
    this.foamStreakMaterial = new THREE.MeshBasicMaterial({
      color: 0xf2fff8,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
  }

  build() {
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_HALF_SIZE * 5.5, WORLD_HALF_SIZE * 5.5, 80, 80), this.world.materials.water);
    ocean.name = 'ToyIslandOcean';
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = WATER_Y;
    ocean.renderOrder = -5;
    this.world.scene.add(ocean);
    this.waterMeshes.push(ocean);

    this.createShallowShelf();
    this.createShoreFoam();
    this.createSplashPool();
    this.createWakePool();
    this.createFoamStreakPool();
    this.applyQuality();
  }

  createShallowShelf() {
    const shelf = new THREE.Mesh(
      makeIslandBandGeometry(ISLAND_RADIUS, 1.0, 1.22, 156),
      this.world.materials.shoreWash
    );
    shelf.name = 'ToyIslandShallowShelf';
    shelf.position.y = WATER_Y + 0.08;
    shelf.renderOrder = -3;
    this.world.scene.add(shelf);
    this.waterMeshes.push(shelf);
  }

  createShoreFoam() {
    const rings = [
      { inner: 1.01, outer: 1.024, opacity: 0.22, speed: 0.006 },
      { inner: 1.035, outer: 1.052, opacity: 0.14, speed: -0.004 },
      { inner: 1.065, outer: 1.084, opacity: 0.08, speed: 0.003 }
    ];

    for (let i = 0; i < rings.length; i += 1) {
      const ring = rings[i];
      const material = this.world.materials.foam.clone();
      material.opacity = ring.opacity;
      const mesh = new THREE.Mesh(
        makeIslandBandGeometry(ISLAND_RADIUS, ring.inner, ring.outer, 156),
        material
      );
      mesh.name = `ToyIslandFoam_${i}`;
      mesh.position.y = WATER_Y + 0.06 + i * 0.006;
      mesh.userData.foamSpeed = ring.speed;
      mesh.renderOrder = -4 + i;
      this.world.scene.add(mesh);
      this.waterMeshes.push(mesh);
      this.foamMeshes.push(mesh);
    }
  }

  createWakePool() {
    const capacity = WAKE_LIMITS.high;
    this.wakeMesh = new THREE.InstancedMesh(this.wakeGeometry, this.wakeMaterial, capacity);
    this.wakeMesh.name = 'WaterWheelWake_Rings';
    this.wakeMesh.frustumCulled = false;
    this.wakeMesh.renderOrder = -1;
    this.wakes = Array.from({ length: capacity }, () => ({
      active: false,
      life: 0,
      maxLife: 1,
      position: new THREE.Vector3(),
      rotationY: 0,
      baseScale: 1,
      stretch: 1
    }));
    for (let index = 0; index < capacity; index += 1) {
      this.hideWakeInstance(index);
    }
    this.wakeMesh.instanceMatrix.needsUpdate = true;
    this.world.scene.add(this.wakeMesh);
  }

  createSplashPool() {
    const capacity = SPLASH_LIMITS.high;
    this.splashMesh = new THREE.InstancedMesh(this.splashGeometry, this.splashMaterial, capacity);
    this.splashMesh.name = 'WaterWheelSplash_Instanced';
    this.splashMesh.frustumCulled = false;
    this.splashMesh.renderOrder = 2;
    this.splashMesh.visible = false;
    this.splashMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.splashes = Array.from({ length: capacity }, () => ({
      active: false,
      life: 0,
      maxLife: 1,
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      baseScale: 1,
      rotationY: 0
    }));
    for (let index = 0; index < capacity; index += 1) {
      this.hideSplashInstance(index);
    }
    this.splashMesh.instanceMatrix.needsUpdate = true;
    this.world.scene.add(this.splashMesh);
  }

  createFoamStreakPool() {
    const capacity = FOAM_STREAK_LIMITS.high;
    this.foamStreakMesh = new THREE.InstancedMesh(this.foamStreakGeometry, this.foamStreakMaterial, capacity);
    this.foamStreakMesh.name = 'WaterWheelFoam_Streaks';
    this.foamStreakMesh.frustumCulled = false;
    this.foamStreakMesh.renderOrder = 1;
    this.foamStreakMesh.visible = false;
    this.foamStreakMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.foamStreaks = Array.from({ length: capacity }, () => ({
      active: false,
      life: 0,
      maxLife: 1,
      position: new THREE.Vector3(),
      rotationY: 0,
      width: 1,
      length: 1
    }));
    for (let index = 0; index < capacity; index += 1) {
      this.hideFoamStreakInstance(index);
    }
    this.foamStreakMesh.instanceMatrix.needsUpdate = true;
    this.world.scene.add(this.foamStreakMesh);
  }

  applyQuality() {
    const profile = this.world.getQualityProfile();
    const waterQuality = profile.water || 'medium';
    this.maxSplashes = SPLASH_LIMITS[waterQuality] ?? SPLASH_LIMITS.medium;
    this.maxWakes = WAKE_LIMITS[waterQuality] ?? WAKE_LIMITS.medium;
    this.maxFoamStreaks = FOAM_STREAK_LIMITS[waterQuality] ?? FOAM_STREAK_LIMITS.medium;
    this.foamMeshes.forEach((mesh, index) => {
      mesh.visible = waterQuality === 'high' || (waterQuality === 'medium' && index < 2) || index === 0;
    });
    if (this.splashMesh) {
      this.splashMesh.count = Math.min(this.maxSplashes, this.splashes.length);
      this.splashMesh.instanceMatrix.needsUpdate = true;
    }
    if (this.wakeMesh) {
      this.wakeMesh.count = Math.min(this.maxWakes, this.wakes.length);
      this.wakeMesh.instanceMatrix.needsUpdate = true;
    }
    if (this.foamStreakMesh) {
      this.foamStreakMesh.count = Math.min(this.maxFoamStreaks, this.foamStreaks.length);
      this.foamStreakMesh.instanceMatrix.needsUpdate = true;
    }
    this.trimSplashPool();
    this.trimWakePool();
    this.trimFoamStreakPool();
  }

  update(dt, elapsed, vehiclePosition, vehicle) {
    if (this.world.materials.water.uniforms?.time) {
      this.world.materials.water.uniforms.time.value = elapsed;
    }
    for (const material of [this.world.materials.shoreWash, this.world.materials.wetSandBlend]) {
      if (material?.uniforms?.time) material.uniforms.time.value = elapsed;
    }
    for (const mesh of this.waterMeshes) {
      if (mesh.name.includes('Foam')) {
        mesh.rotation.z += dt * (mesh.userData.foamSpeed || 0.004);
        const base = mesh.name.endsWith('_0') ? 0.2 : mesh.name.endsWith('_1') ? 0.12 : 0.07;
        mesh.material.opacity = base + Math.sin(elapsed * 0.7 + mesh.position.y * 80) * 0.035;
      }
    }
    this.updateVehicleWaterInteraction(dt, elapsed, vehiclePosition, vehicle);
    this.updateSplashes(dt);
    this.updateWakes(dt);
    this.updateFoamStreaks(dt);
  }

  updateVehicleWaterInteraction(dt, elapsed, vehiclePosition, vehicle) {
    if (!vehiclePosition || !vehicle?.body) return;

    const boundaryRatio = getIslandBoundaryRatio(vehiclePosition.x, vehiclePosition.z, ISLAND_RADIUS);
    const speed = Math.abs(vehicle.speed || 0);
    const nearShore = boundaryRatio > SHORE_WAKE_RATIO;
    const inWater = boundaryRatio > WATER_DRAG_RATIO || vehiclePosition.y < WATER_Y + 0.24;
    const currentSurface = this.world.surfaceState || {};
    this.world.surfaceState = {
      label: inWater ? 'water' : nearShore && currentSurface.label !== 'road' ? 'shore' : currentSurface.label || 'land',
      inWater,
      nearShore: nearShore || currentSurface.nearShore || false,
      onRoad: currentSurface.onRoad || false
    };

    if ((nearShore || inWater) && speed > 7 && elapsed - this.lastSplashAt > 0.08) {
      this.spawnSplashBurst(vehicle, inWater, elapsed);
    }
    if ((nearShore || inWater) && speed > 4.5 && elapsed - this.lastWakeAt > 0.12) {
      this.spawnWheelWake(vehicle, inWater, elapsed);
    }

    if (inWater) {
      const damp = Math.pow(0.82, Math.min(2, dt * 60));
      const angularDamp = Math.pow(0.88, Math.min(2, dt * 60));
      const velocity = vehicle.body.linvel();
      const angular = vehicle.body.angvel();
      vehicle.body.setLinvel({
        x: velocity.x * damp,
        y: Math.min(velocity.y, 1.2),
        z: velocity.z * damp
      }, true);
      vehicle.body.setAngvel({
        x: angular.x * angularDamp,
        y: angular.y * angularDamp,
        z: angular.z * angularDamp
      }, true);
    }

    if (boundaryRatio > WATER_RESPAWN_RATIO || vehiclePosition.y < WATER_Y - 1.2) {
      this.submergeTime += dt;
    } else {
      this.submergeTime = Math.max(0, this.submergeTime - dt * 2.5);
    }

    if (this.submergeTime > 0.9) {
      const pose = this.world.getRespawnPose('landing');
      vehicle.respawn(pose.position, pose.heading);
      vehicle.audio?.impact?.(0.65);
      vehicle.audio?.sweep?.(260, 110, 0.18, 0.025);
      this.submergeTime = 0;
    }
  }

  spawnSplashBurst(vehicle, inWater, elapsed) {
    this.lastSplashAt = elapsed;
    const intensity = inWater ? SPLASH_PROFILE.waterIntensity : SPLASH_PROFILE.shoreIntensity;
    const lifeBase = inWater ? SPLASH_PROFILE.waterLife : SPLASH_PROFILE.shoreLife;
    for (const side of [-0.92, 0.92]) {
      for (let burst = 0; burst < SPLASH_PROFILE.burstsPerWheel; burst += 1) {
        const local = new THREE.Vector3(
          side + (Math.random() - 0.5) * 0.18,
          -0.35,
          1.08 + burst * 0.28
        );
        const position = local.applyQuaternion(vehicle.group.quaternion).add(vehicle.group.position);
        position.y = WATER_Y + 0.25 + Math.random() * 0.16;
        this.writeSplash({
          position,
          baseScale: (SPLASH_PROFILE.baseScale + Math.random() * SPLASH_PROFILE.scaleJitter) * intensity,
          rotationY: Math.random() * Math.PI * 2,
          life: lifeBase + Math.random() * SPLASH_PROFILE.lifeJitter,
          velocity: new THREE.Vector3(
            (Math.random() - 0.5) * SPLASH_PROFILE.lateralSpread,
            SPLASH_PROFILE.verticalMin + Math.random() * (SPLASH_PROFILE.verticalMax - SPLASH_PROFILE.verticalMin),
            (Math.random() - 0.5) * SPLASH_PROFILE.lateralSpread
          )
        });
      }
    }
    if (elapsed - this.lastSplashAudioAt > 0.36) {
      vehicle.audio?.sweep?.(180, 430, 0.12, 0.018);
      this.lastSplashAudioAt = elapsed;
    }
  }

  spawnWheelWake(vehicle, inWater, elapsed) {
    this.lastWakeAt = elapsed;
    const velocity = vehicle.body.linvel();
    const speed = Math.hypot(velocity.x, velocity.z);
    const heading = speed > 0.4 ? Math.atan2(velocity.x, velocity.z) : vehicle.heading;
    const offsets = [-0.82, 0.82];
    for (const side of offsets) {
      const local = new THREE.Vector3(side, -0.42, -1.15);
      const position = local.applyQuaternion(vehicle.group.quaternion).add(vehicle.group.position);
      if (!inWater) {
        const radial = Math.hypot(position.x, position.z) || 1;
        const waterline = getIslandBoundaryRadius(position.x, position.z, ISLAND_RADIUS, 1.002);
        const scale = waterline / radial;
        position.x *= scale;
        position.z *= scale;
      }
      position.y = WATER_Y + 0.16;
      this.writeWake({
        position,
        rotationY: heading,
        baseScale: inWater ? WAKE_PROFILE.waterScale : WAKE_PROFILE.shoreScale,
        stretch: THREE.MathUtils.clamp(
          WAKE_PROFILE.stretchBase + speed * WAKE_PROFILE.stretchSpeed,
          WAKE_PROFILE.stretchBase,
          WAKE_PROFILE.stretchMax
        ),
        life: inWater ? WAKE_PROFILE.waterLife : WAKE_PROFILE.shoreLife
      });
      this.writeFoamStreak({
        position,
        rotationY: heading,
        width: inWater ? FOAM_STREAK_PROFILE.waterWidth : FOAM_STREAK_PROFILE.shoreWidth,
        length: (inWater ? FOAM_STREAK_PROFILE.waterLength : FOAM_STREAK_PROFILE.shoreLength) + speed * FOAM_STREAK_PROFILE.speedStretch,
        life: inWater ? FOAM_STREAK_PROFILE.waterLife : FOAM_STREAK_PROFILE.shoreLife
      });
    }
  }

  writeSplash({ position, baseScale, rotationY, life, velocity }) {
    if (!this.splashMesh || !this.splashes.length) return;
    if (this.getActiveSplashCount() >= this.maxSplashes) {
      this.hideOldestSplash();
    }
    const poolSize = Math.max(1, Math.min(this.maxSplashes, this.splashes.length));
    const index = this.splashCursor % poolSize;
    this.splashCursor = (this.splashCursor + 1) % poolSize;
    const item = this.splashes[index];
    this.splashMesh.visible = true;
    item.active = true;
    item.life = life;
    item.maxLife = life;
    item.position.copy(position);
    item.velocity.copy(velocity);
    item.baseScale = baseScale;
    item.rotationY = rotationY;
    this.writeSplashMatrix(index, item);
    this.splashMesh.instanceMatrix.needsUpdate = true;
  }

  writeWake({ position, rotationY, baseScale, stretch, life }) {
    const activeCount = this.wakes.filter((item) => item.active).length;
    if (activeCount >= this.maxWakes) {
      this.hideOldestWake();
    }
    const poolSize = Math.max(1, Math.min(this.maxWakes, this.wakes.length));
    const index = this.wakeCursor % poolSize;
    this.wakeCursor = (this.wakeCursor + 1) % poolSize;
    const item = this.wakes[index];
    item.active = true;
    item.life = life;
    item.maxLife = life;
    item.position.copy(position);
    item.rotationY = rotationY;
    item.baseScale = baseScale;
    item.stretch = stretch;
    this.writeWakeMatrix(index, item);
    this.wakeMesh.instanceMatrix.needsUpdate = true;
  }

  writeFoamStreak({ position, rotationY, width, length, life }) {
    if (!this.foamStreakMesh || !this.foamStreaks.length) return;
    const activeCount = this.foamStreaks.filter((item) => item.active).length;
    if (activeCount >= this.maxFoamStreaks) {
      this.hideOldestFoamStreak();
    }
    const poolSize = Math.max(1, Math.min(this.maxFoamStreaks, this.foamStreaks.length));
    const index = this.foamStreakCursor % poolSize;
    this.foamStreakCursor = (this.foamStreakCursor + 1) % poolSize;
    const item = this.foamStreaks[index];
    this.foamStreakMesh.visible = true;
    item.active = true;
    item.life = life;
    item.maxLife = life;
    item.position.copy(position);
    item.rotationY = rotationY;
    item.width = width;
    item.length = length;
    this.writeFoamStreakMatrix(index, item);
    this.foamStreakMesh.instanceMatrix.needsUpdate = true;
  }

  writeSplashMatrix(index, item) {
    const progress = 1 - item.life / item.maxLife;
    const fade = THREE.MathUtils.clamp(item.life / item.maxLife, 0.001, 1);
    const scale = item.baseScale * (0.78 + progress * 1.35) * Math.sqrt(fade);
    this.splashDummy.position.copy(item.position);
    this.splashDummy.rotation.set(0, item.rotationY + progress * 0.3, 0);
    this.splashDummy.scale.set(scale, scale * (0.7 + progress * 0.45), scale);
    this.splashDummy.updateMatrix();
    this.splashMesh.setMatrixAt(index, this.splashDummy.matrix);
  }

  updateWakes(dt) {
    if (!this.wakeMesh) return;
    let activeCount = 0;
    for (let index = 0; index < this.wakes.length; index += 1) {
      const item = this.wakes[index];
      if (!item.active) continue;
      item.life -= dt;
      if (item.life <= 0 || activeCount >= this.maxWakes) {
        this.hideWakeInstance(index);
        item.active = false;
        continue;
      }
      item.position.y = WATER_Y + 0.15 + Math.sin(item.life * 9.0 + index) * 0.006;
      this.writeWakeMatrix(index, item);
      activeCount += 1;
    }
    this.wakeMesh.instanceMatrix.needsUpdate = true;
  }

  writeWakeMatrix(index, item) {
    const progress = 1 - item.life / item.maxLife;
    const scale = item.baseScale * (1 + progress * WAKE_PROFILE.expansion);
    const flatten = Math.max(0.001, 1 - progress * 0.5);
    this.wakeDummy.position.copy(item.position);
    this.wakeDummy.rotation.set(0, item.rotationY, 0);
    this.wakeDummy.scale.set(scale * item.stretch, flatten, scale);
    this.wakeDummy.updateMatrix();
    this.wakeMesh.setMatrixAt(index, this.wakeDummy.matrix);
  }

  updateFoamStreaks(dt) {
    if (!this.foamStreakMesh) return;
    let activeCount = 0;
    for (let index = 0; index < this.foamStreaks.length; index += 1) {
      const item = this.foamStreaks[index];
      if (!item.active) continue;
      item.life -= dt;
      if (item.life <= 0 || activeCount >= this.maxFoamStreaks) {
        this.hideFoamStreakInstance(index);
        item.active = false;
        continue;
      }
      item.position.y = WATER_Y + 0.18 + Math.sin(item.life * 8.0 + index) * 0.004;
      this.writeFoamStreakMatrix(index, item);
      activeCount += 1;
    }
    this.foamStreakMesh.visible = activeCount > 0;
    this.foamStreakMesh.instanceMatrix.needsUpdate = true;
  }

  writeFoamStreakMatrix(index, item) {
    const progress = 1 - item.life / item.maxLife;
    const fade = THREE.MathUtils.clamp(item.life / item.maxLife, 0.001, 1);
    this.foamStreakDummy.position.copy(item.position);
    this.foamStreakDummy.rotation.set(0, item.rotationY, 0);
    this.foamStreakDummy.scale.set(
      item.width * (0.9 + progress * FOAM_STREAK_PROFILE.expansion) * Math.sqrt(fade),
      1,
      item.length * (0.78 + progress * 0.42) * fade
    );
    this.foamStreakDummy.updateMatrix();
    this.foamStreakMesh.setMatrixAt(index, this.foamStreakDummy.matrix);
  }

  hideOldestWake() {
    let oldest = -1;
    let lowestLife = Infinity;
    for (let index = 0; index < this.wakes.length; index += 1) {
      const item = this.wakes[index];
      if (item.active && item.life < lowestLife) {
        oldest = index;
        lowestLife = item.life;
      }
    }
    if (oldest >= 0) {
      this.wakes[oldest].active = false;
      this.hideWakeInstance(oldest);
    }
  }

  hideOldestFoamStreak() {
    let oldest = -1;
    let lowestLife = Infinity;
    for (let index = 0; index < this.foamStreaks.length; index += 1) {
      const item = this.foamStreaks[index];
      if (item.active && item.life < lowestLife) {
        oldest = index;
        lowestLife = item.life;
      }
    }
    if (oldest >= 0) {
      this.foamStreaks[oldest].active = false;
      this.hideFoamStreakInstance(oldest);
    }
  }

  hideOldestSplash() {
    let oldest = -1;
    let lowestLife = Infinity;
    for (let index = 0; index < this.splashes.length; index += 1) {
      const item = this.splashes[index];
      if (item.active && item.life < lowestLife) {
        oldest = index;
        lowestLife = item.life;
      }
    }
    if (oldest >= 0) {
      this.splashes[oldest].active = false;
      this.hideSplashInstance(oldest);
    }
  }

  trimSplashPool() {
    let activeCount = 0;
    for (let index = 0; index < this.splashes.length; index += 1) {
      const item = this.splashes[index];
      if (!item.active) continue;
      if (activeCount >= this.maxSplashes) {
        item.active = false;
        this.hideSplashInstance(index);
      } else {
        activeCount += 1;
      }
    }
    if (this.splashMesh) {
      this.splashMesh.visible = activeCount > 0;
      this.splashMesh.instanceMatrix.needsUpdate = true;
    }
  }

  hideSplashInstance(index) {
    if (!this.splashMesh) return;
    this.splashDummy.position.set(0, -1000, 0);
    this.splashDummy.rotation.set(0, 0, 0);
    this.splashDummy.scale.set(0, 0, 0);
    this.splashDummy.updateMatrix();
    this.splashMesh.setMatrixAt(index, this.splashDummy.matrix);
  }

  trimWakePool() {
    let activeCount = 0;
    for (let index = 0; index < this.wakes.length; index += 1) {
      const item = this.wakes[index];
      if (!item.active) continue;
      if (activeCount >= this.maxWakes) {
        item.active = false;
        this.hideWakeInstance(index);
      } else {
        activeCount += 1;
      }
    }
    if (this.wakeMesh) this.wakeMesh.instanceMatrix.needsUpdate = true;
  }

  trimFoamStreakPool() {
    let activeCount = 0;
    for (let index = 0; index < this.foamStreaks.length; index += 1) {
      const item = this.foamStreaks[index];
      if (!item.active) continue;
      if (activeCount >= this.maxFoamStreaks) {
        item.active = false;
        this.hideFoamStreakInstance(index);
      } else {
        activeCount += 1;
      }
    }
    if (this.foamStreakMesh) {
      this.foamStreakMesh.visible = activeCount > 0;
      this.foamStreakMesh.instanceMatrix.needsUpdate = true;
    }
  }

  hideWakeInstance(index) {
    if (!this.wakeMesh) return;
    this.wakeDummy.position.set(0, -1000, 0);
    this.wakeDummy.rotation.set(0, 0, 0);
    this.wakeDummy.scale.set(0, 0, 0);
    this.wakeDummy.updateMatrix();
    this.wakeMesh.setMatrixAt(index, this.wakeDummy.matrix);
  }

  hideFoamStreakInstance(index) {
    if (!this.foamStreakMesh) return;
    this.foamStreakDummy.position.set(0, -1000, 0);
    this.foamStreakDummy.rotation.set(0, 0, 0);
    this.foamStreakDummy.scale.set(0, 0, 0);
    this.foamStreakDummy.updateMatrix();
    this.foamStreakMesh.setMatrixAt(index, this.foamStreakDummy.matrix);
  }

  updateSplashes(dt) {
    if (!this.splashMesh) return;
    let activeCount = 0;
    for (let i = 0; i < this.splashes.length; i += 1) {
      const splash = this.splashes[i];
      if (!splash.active) continue;
      splash.life -= dt;
      if (splash.life <= 0 || activeCount >= this.maxSplashes) {
        this.removeSplash(i);
        continue;
      }
      splash.velocity.y -= dt * 2.1;
      splash.position.addScaledVector(splash.velocity, dt);
      this.writeSplashMatrix(i, splash);
      activeCount += 1;
    }
    this.splashMesh.visible = activeCount > 0;
    this.splashMesh.instanceMatrix.needsUpdate = true;
  }

  removeSplash(index) {
    const splash = this.splashes[index];
    if (!splash) return;
    splash.active = false;
    this.hideSplashInstance(index);
  }

  getActiveSplashCount() {
    return this.splashes.filter((item) => item.active).length;
  }
}

function makeFoamStreakGeometry() {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.36, 0, -0.5,
    0.36, 0, -0.5,
    0.82, 0, 0.5,
    -0.82, 0, 0.5
  ], 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([
    0, 0,
    1, 0,
    1, 1,
    0, 1
  ], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.computeVertexNormals();
  return geometry;
}
