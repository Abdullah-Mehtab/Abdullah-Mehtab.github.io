// ABOUTME: Controls the /play follow and cinematic cameras around the driving car.
// ABOUTME: Adds speed, drift, boost, wheelie, and landing response to game feel.
import * as THREE from 'three';

// How far above the ground the camera's line of sight to the car must stay, and how high above the ground the
// camera itself is kept, in metres. The closest the camera is pulled in to the car is the occlusion pull's own.
const CAMERA_SIGHT_CLEARANCE = 0.6;
const CAMERA_GROUND_CLEARANCE = 1.5;
const CAMERA_CLOSEST = 3.2;

export class CameraRig {
  constructor(camera, vehicle, input, physics = null) {
    this.camera = camera;
    this.vehicle = vehicle;
    this.input = input;
    this.physics = physics;
    this.smoothedTarget = new THREE.Vector3();
    this.mode = 'follow';
    this.cinematicTarget = null;
    this.cinematicPosition = null;
    this.cinematicFov = null;
    this.baseFov = camera.fov;
    this.occlusionStats = { tests: 0, hits: 0, lastHitDistance: 0, lastResolvedDistance: 0 };
    this.feelStats = { maxFov: camera.fov, maxShake: 0, maxSpeedPull: 0, maxLateralPull: 0 };
  }

  setCinematic(position, target, fov = null) {
    this.mode = 'cinematic';
    this.cinematicPosition = position.clone();
    this.cinematicTarget = target.clone();
    this.cinematicFov = Number.isFinite(fov) ? fov : null;
  }

  clearCinematic() {
    this.mode = 'follow';
    this.cinematicPosition = null;
    this.cinematicTarget = null;
    this.cinematicFov = null;
  }

  update(dt) {
    if (this.mode === 'cinematic' && this.cinematicPosition && this.cinematicTarget) {
      this.camera.position.lerp(this.cinematicPosition, 1 - Math.pow(0.002, dt));
      this.smoothedTarget.lerp(this.cinematicTarget, 1 - Math.pow(0.004, dt));
      if (this.cinematicFov) {
        this.camera.fov += (this.cinematicFov - this.camera.fov) * Math.min(1, dt * 4.5);
        this.camera.updateProjectionMatrix();
      }
      this.camera.lookAt(this.smoothedTarget);
      return;
    }

    // The camera follows the car where it is drawn, which is smoothed between physics steps.
    const vehiclePosition = this.vehicle.group.position.clone();
    const quaternion = this.vehicle.group.quaternion.clone();
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(quaternion).setY(0).normalize();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(quaternion).setY(0).normalize();
    const velocity = this.vehicle.body.linvel();
    const lateralSpeed = new THREE.Vector3(velocity.x, 0, velocity.z).dot(right);
    const lateralPull = THREE.MathUtils.clamp(lateralSpeed / 12, -1.8, 1.8);
    const driveState = this.vehicle.controller?.driveState || {};
    const orbit = this.input.pointer.orbitX;
    const orbitQuaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), orbit);
    const cameraForward = forward.clone().applyQuaternion(orbitQuaternion);
    const speedAmount = THREE.MathUtils.clamp(Math.abs(this.vehicle.speed) / 42, 0, 1);
    const speedPull = THREE.MathUtils.clamp(Math.abs(this.vehicle.speed) * 0.19, 0, 5.8);
    const zoom = this.input.pointer.zoom;
    const pitch = this.input.pointer.orbitY;
    const portrait = this.camera.aspect < 0.72;
    const targetLead = portrait ? 1.1 : 4.6;
    const chaseDistance = portrait ? -27.5 : -12.8;
    const heightBase = portrait ? 11.2 : 6.65;
    const speedHeight = portrait ? 0.22 : 0.32;

    const target = vehiclePosition.clone()
      .add(new THREE.Vector3(0, 1.28 + speedAmount * 0.28, 0))
      .addScaledVector(cameraForward, targetLead + speedAmount * (portrait ? 0.82 : 1.25))
      .addScaledVector(right, lateralPull * (driveState.handbrake ? 0.34 : 0.24));
    const desired = vehiclePosition.clone()
      .addScaledVector(cameraForward, (chaseDistance - speedPull * (portrait ? 0.72 : 1)) * zoom)
      .addScaledVector(right, -lateralPull * (driveState.handbrake ? 1.22 : 0.66))
      .add(new THREE.Vector3(0, heightBase + speedPull * speedHeight + (driveState.wheelie ? 0.55 : 0) + pitch * 4.5, 0));
    const now = performance.now() * 0.001;
    const landingAge = now - (this.vehicle.lastLandingAt ?? -Infinity);
    const landingShake = landingAge < 0.34
      ? (1 - landingAge / 0.34) * (this.vehicle.lastLandingIntensity || 0) * 0.34
      : 0;
    const shake = (driveState.boost ? 0.24 : 0)
      + (driveState.handbrake ? 0.1 : 0)
      + (driveState.burnout ? 0.18 : 0)
      + (driveState.wheelie ? 0.14 : 0)
      + landingShake;
    if (shake > 0) {
      const t = now;
      desired.add(new THREE.Vector3(
        Math.sin(t * 31) * shake,
        Math.sin(t * 43) * shake * 0.42,
        Math.cos(t * 29) * shake
      ));
    }

    const cameraEase = 1 - Math.pow(0.001, dt);
    const targetEase = 1 - Math.pow(0.0005, dt);
    const resolvedDesired = this.keepAboveGround(target, this.resolveCameraOcclusion(target, desired));
    this.camera.position.lerp(resolvedDesired, cameraEase * 0.62);
    this.smoothedTarget.lerp(target, targetEase * 0.7);
    const fovTarget = this.baseFov
      + (portrait ? 8 : 0)
      + Math.min(8.2, Math.abs(this.vehicle.speed) * 0.15)
      + (driveState.boost ? 3.2 : 0)
      + (driveState.handbrake ? 1.45 : 0)
      + (driveState.wheelie ? 1.15 : 0)
      + landingShake * 1.6;
    this.camera.fov += (fovTarget - this.camera.fov) * Math.min(1, dt * 4.8);
    this.feelStats.maxFov = Math.max(this.feelStats.maxFov, this.camera.fov);
    this.feelStats.maxShake = Math.max(this.feelStats.maxShake, shake);
    this.feelStats.maxSpeedPull = Math.max(this.feelStats.maxSpeedPull, speedPull);
    this.feelStats.maxLateralPull = Math.max(this.feelStats.maxLateralPull, Math.abs(lateralPull));
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.smoothedTarget);
  }

  resolveCameraOcclusion(target, desired) {
    if (!this.physics?.world || !this.physics?.RAPIER) return desired;
    const offset = desired.clone().sub(target);
    const distance = offset.length();
    if (distance < 1) return desired;

    const direction = offset.multiplyScalar(1 / distance);
    const hit = this.physics.castStaticCameraRay?.(target, direction, distance) || this.castRapierRay(target, direction, distance);

    this.occlusionStats.tests += 1;
    if (!hit || !Number.isFinite(hit.toi)) return desired;

    const resolvedDistance = Math.max(3.2, hit.toi - 1.05);
    this.occlusionStats.hits += 1;
    this.occlusionStats.lastHitDistance = Number(hit.toi.toFixed(2));
    this.occlusionStats.lastResolvedDistance = Number(resolvedDistance.toFixed(2));
    return target.clone().addScaledVector(direction, resolvedDistance);
  }

  // The occlusion ray above does not see the ground, which is one collision mesh it skips. On level ground the
  // camera is always far above it; where the land rises behind the car, this keeps the camera out of the hill:
  // it is pulled in towards the car where its line of sight would cross the ground, and lifted where it would
  // still sit lower than a person's height above the slope.
  keepAboveGround(target, desired) {
    const island = this.vehicle.world?.island;
    if (!island) return desired;
    const offset = desired.clone().sub(target);
    const distance = offset.length();
    if (distance < 1) return desired;
    const direction = offset.multiplyScalar(1 / distance);
    const probe = new THREE.Vector3();
    let reach = distance;
    for (let along = 1; along <= distance; along += 1) {
      probe.copy(target).addScaledVector(direction, along);
      if (probe.y < island.heightAt(probe.x, probe.z) + CAMERA_SIGHT_CLEARANCE) {
        reach = Math.max(CAMERA_CLOSEST, along - 1);
        break;
      }
    }
    const kept = target.clone().addScaledVector(direction, reach);
    kept.y = Math.max(kept.y, island.heightAt(kept.x, kept.z) + CAMERA_GROUND_CLEARANCE);
    return kept;
  }

  castRapierRay(target, direction, distance) {
    const ray = new this.physics.RAPIER.Ray(
      { x: target.x, y: target.y, z: target.z },
      { x: direction.x, y: direction.y, z: direction.z }
    );
    return this.physics.world.castRay(
      ray,
      distance,
      true,
      undefined,
      undefined,
      undefined,
      this.vehicle?.body || undefined
    );
  }
}
