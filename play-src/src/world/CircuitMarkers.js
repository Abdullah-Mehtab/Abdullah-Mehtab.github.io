// ABOUTME: Draws the ring, beam and arrow that mark each checkpoint of the island time trial.
// ABOUTME: The next checkpoint grows and turns yellow; passed ones turn green.
import * as THREE from 'three';
import { circuitCheckpoints } from './worldData.js';

export class CircuitMarkers {
  constructor(world) {
    this.world = world;
    this.circuitDummy = new THREE.Object3D();
    this.circuitMarkerColor = new THREE.Color();
  }

  build() {
    const targetCount = circuitCheckpoints.length - 1;
    const ringGeometry = new THREE.RingGeometry(0.82, 1.05, 24);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.circuitRingMesh = new THREE.InstancedMesh(ringGeometry, ringMaterial, targetCount);
    this.circuitRingMesh.name = 'CIRCUIT_Target_Rings';
    this.circuitRingMesh.renderOrder = 37;
    this.circuitRingMesh.frustumCulled = false;
    this.world.scene.add(this.circuitRingMesh);

    const arrowGeometry = createCircuitArrowGeometry();
    const arrowMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.circuitArrowMesh = new THREE.InstancedMesh(arrowGeometry, arrowMaterial, targetCount);
    this.circuitArrowMesh.name = 'CIRCUIT_Target_Arrows';
    this.circuitArrowMesh.renderOrder = 38;
    this.circuitArrowMesh.frustumCulled = false;
    this.world.scene.add(this.circuitArrowMesh);

    const beaconMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.38,
      depthWrite: false
    });
    this.circuitBeaconMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.28, 0.28, 1, 18, 1, true),
      beaconMaterial,
      targetCount
    );
    this.circuitBeaconMesh.name = 'CIRCUIT_Target_Beacons';
    this.circuitBeaconMesh.renderOrder = 36;
    this.circuitBeaconMesh.frustumCulled = false;
    this.world.scene.add(this.circuitBeaconMesh);

    this.update(0);
  }

  update(elapsed = 0) {
    // The markers belong to the time trial, so they are shown only while a lap is running.
    const running = Boolean(this.world.circuit?.active);
    this.circuitRingMesh.visible = running;
    this.circuitArrowMesh.visible = running;
    this.circuitBeaconMesh.visible = running;
    if (!running) return;
    const circuit = this.world.circuit || {};
    const activeTarget = circuit.active ? circuit.checkpoint + 1 : 0;
    const targetCount = circuitCheckpoints.length - 1;

    for (let index = 0; index < targetCount; index += 1) {
      const targetIndex = index + 1;
      const [x, , z] = circuitCheckpoints[targetIndex];
      const rotation = circuitHeading(targetIndex);
      const isActive = circuit.active && targetIndex === activeTarget;
      const passed = circuit.active && targetIndex <= circuit.checkpoint;
      const checkpointPulse = circuit.lastCheckpointIndex === targetIndex ? circuit.checkpointPulse || 0 : 0;
      const pulse = Math.sin(elapsed * 4.6 + index * 0.5) * 0.5 + 0.5;
      const ringScale = isActive ? 3.25 + pulse * 0.18 : passed ? 0.72 + checkpointPulse * 0.72 : 0.58 + checkpointPulse * 0.66;
      const arrowScale = isActive ? 1.12 + pulse * 0.08 : passed ? 0.42 + checkpointPulse * 0.56 : 0.34 + checkpointPulse * 0.48;
      const color = isActive ? 0xfff0a0 : (passed || checkpointPulse > 0.01) ? 0x79ffc5 : 0xff9b6d;

      this.circuitDummy.position.set(x, isActive ? 3.65 + pulse * 0.12 : 2.42 + checkpointPulse * 0.18, z);
      this.circuitDummy.rotation.set(0, rotation, 0);
      this.circuitDummy.scale.setScalar(ringScale);
      this.circuitDummy.updateMatrix();
      this.circuitRingMesh.setMatrixAt(index, this.circuitDummy.matrix);
      this.circuitRingMesh.setColorAt(index, this.circuitMarkerColor.setHex(color));

      const beaconHeight = isActive ? 5.8 + pulse * 0.36 : passed ? 1.8 + checkpointPulse * 1.2 : 1.25 + checkpointPulse * 1.05;
      const beaconWidth = isActive ? 0.46 + pulse * 0.05 : passed ? 0.42 + checkpointPulse * 0.28 : 0.34 + checkpointPulse * 0.24;
      this.circuitDummy.position.set(x, 0.32 + beaconHeight / 2, z);
      this.circuitDummy.rotation.set(0, 0, 0);
      this.circuitDummy.scale.set(beaconWidth, beaconHeight, beaconWidth);
      this.circuitDummy.updateMatrix();
      this.circuitBeaconMesh.setMatrixAt(index, this.circuitDummy.matrix);
      this.circuitBeaconMesh.setColorAt(index, this.circuitMarkerColor.setHex(color));

      const arrowDistance = isActive ? 3.45 + pulse * 0.32 : 3.1 + checkpointPulse * 0.45;
      this.circuitDummy.position.set(
        x + Math.sin(rotation) * arrowDistance,
        0.5 + (isActive ? pulse * 0.12 : 0) + checkpointPulse * 0.24,
        z + Math.cos(rotation) * arrowDistance
      );
      this.circuitDummy.rotation.set(-Math.PI / 2, 0, rotation);
      this.circuitDummy.scale.setScalar(arrowScale);
      this.circuitDummy.updateMatrix();
      this.circuitArrowMesh.setMatrixAt(index, this.circuitDummy.matrix);
      this.circuitArrowMesh.setColorAt(index, this.circuitMarkerColor.setHex(color));
    }

    this.circuitRingMesh.instanceMatrix.needsUpdate = true;
    this.circuitArrowMesh.instanceMatrix.needsUpdate = true;
    this.circuitBeaconMesh.instanceMatrix.needsUpdate = true;
    if (this.circuitRingMesh.instanceColor) this.circuitRingMesh.instanceColor.needsUpdate = true;
    if (this.circuitArrowMesh.instanceColor) this.circuitArrowMesh.instanceColor.needsUpdate = true;
    if (this.circuitBeaconMesh.instanceColor) this.circuitBeaconMesh.instanceColor.needsUpdate = true;
  }
}

function createCircuitArrowGeometry() {
  const vertices = new Float32Array([
    0, 0, 2.1,
    -1.2, 0, -0.8,
    -0.34, 0, -0.34,
    0.34, 0, -0.34,
    1.2, 0, -0.8
  ]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array([
    1, 1, 1,
    1, 1, 1,
    1, 1, 1,
    1, 1, 1,
    1, 1, 1
  ]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4]);
  geometry.computeVertexNormals();
  return geometry;
}

function circuitHeading(index) {
  const current = circuitCheckpoints[index];
  const next = circuitCheckpoints[Math.min(circuitCheckpoints.length - 1, index + 1)];
  const previous = circuitCheckpoints[Math.max(0, index - 1)];
  const from = index < circuitCheckpoints.length - 1 ? current : previous;
  const to = index < circuitCheckpoints.length - 1 ? next : current;
  return Math.atan2(to[0] - from[0], to[2] - from[2]);
}
