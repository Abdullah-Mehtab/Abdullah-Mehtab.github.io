// ABOUTME: Orchestrates terrain, roads, landmarks, interactions, and world updates for /play.
// ABOUTME: Preserves portfolio zone contracts while allowing the island layout to be rebuilt.
import * as THREE from 'three';
import {
  ISLAND_RADIUS,
  circuitCheckpoints,
  roadSegments,
  zonePresentation
} from './worldData.js';
import { Atmosphere } from './Atmosphere.js';
import { CircuitMarkers } from './CircuitMarkers.js';
import { Roads } from './Roads.js';
import { Terrain } from './Terrain.js';
import { Water } from './Water.js';
import { Zones } from './Zones.js';
import { createWorldMaterials, getIslandBoundaryRatio, QUALITY_ORDER, QUALITY_PROFILES, WATER_Y } from './WorldMaterials.js';

const SURFACES = {
  road: { id: 'road', label: 'road', forwardGrip: 1, sideGrip: 1, engineFactor: 1, topSpeedFactor: 1, drag: 1, dustColor: 0x6f6250, skidColor: 0x161410, skidMarks: true },
  grass: { id: 'grass', label: 'grass', forwardGrip: 0.86, sideGrip: 0.72, engineFactor: 0.92, topSpeedFactor: 0.86, drag: 0.988, dustColor: 0x6e8c42, skidColor: 0x26381d, skidMarks: false },
  sand: { id: 'sand', label: 'sand', forwardGrip: 0.72, sideGrip: 0.56, engineFactor: 0.76, topSpeedFactor: 0.68, drag: 0.965, dustColor: 0xd2a56f, skidColor: 0x8d6338, skidMarks: false },
  shore: { id: 'shore', label: 'shore', forwardGrip: 0.68, sideGrip: 0.48, engineFactor: 0.7, topSpeedFactor: 0.58, drag: 0.948, dustColor: 0x9bd6cf, skidColor: 0x6fa1a0, skidMarks: false },
  water: { id: 'water', label: 'water', forwardGrip: 0.38, sideGrip: 0.28, engineFactor: 0.42, topSpeedFactor: 0.36, drag: 1, dustColor: 0xb8fff0, skidColor: 0x7edbd4, skidMarks: false }
};

const ROAD_SURFACES = {
  avenue: { label: 'avenue asphalt', forwardGrip: 1.03, sideGrip: 1.02, engineFactor: 1.02, topSpeedFactor: 1.03, dustColor: 0x756b5a, skidColor: 0x14120f, audioId: 'avenue-road' },
  street: { label: 'street asphalt', forwardGrip: 1, sideGrip: 0.98, engineFactor: 1, topSpeedFactor: 1, dustColor: 0x6f6250, skidColor: 0x161410, audioId: 'road' },
  plaza: { label: 'plaza stone', forwardGrip: 0.94, sideGrip: 1.06, engineFactor: 0.96, topSpeedFactor: 0.9, dustColor: 0xb9a57a, skidColor: 0x5f584d, audioId: 'plaza-road', roughnessFeedback: 0.26 },
  security: { label: 'scanner asphalt', forwardGrip: 1.02, sideGrip: 0.92, engineFactor: 1.03, topSpeedFactor: 1.02, dustColor: 0x3a6b77, skidColor: 0x081014, audioId: 'security-road', roughnessFeedback: 0.18 },
  dirt: { label: 'farm dirt track', forwardGrip: 0.78, sideGrip: 0.58, engineFactor: 0.82, topSpeedFactor: 0.72, drag: 0.975, dustColor: 0xb2763c, skidColor: 0x6b4828, skidMarks: false, audioId: 'dirt-road', effectId: 'dirt-road', roughnessFeedback: 0.62 },
  bridge: { label: 'pier deck', forwardGrip: 0.96, sideGrip: 0.93, engineFactor: 0.96, topSpeedFactor: 0.88, dustColor: 0x7aa9a7, skidColor: 0x2e4d4b, audioId: 'bridge-road', roughnessFeedback: 0.34 }
};

export class World {
  constructor({ scene, physics, environmentAssets }) {
    this.scene = scene;
    this.physics = physics;
    this.environmentAssets = environmentAssets;
    this.materials = createWorldMaterials();
    this.zones = [];
    this.surfaceState = { label: 'land', inWater: false, nearShore: false };
    this.roadSegments = roadSegments;
    this.checkpoints = circuitCheckpoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    this.landscapeQuality = this.readLandscapeQuality();
    this.circuit = {
      active: false,
      startedAt: 0,
      checkpoint: 0,
      checkpointEvents: 0,
      lastCheckpointAt: 0,
      lastCheckpointIndex: 0,
      lastCheckpointTime: 0,
      checkpointPulse: 0,
      finishedCount: 0,
      lastLap: 0,
      summaryUntil: 0,
      best: Number(localStorage.getItem('portfolio-drive-best-lap') || 0)
    };
    this.securityScan = {
      active: false,
      complete: false,
      startedAt: 0
    };

    this.build();
  }

  build() {
    this.terrain = new Terrain(this);
    this.water = new Water(this);
    this.roads = new Roads(this);
    this.zonesSystem = new Zones(this);
    this.circuitMarkers = new CircuitMarkers(this);
    this.atmosphere = new Atmosphere(this);

    this.terrain.build();
    this.water.build();
    this.roads.build();
    this.zonesSystem.build();
    this.circuitMarkers.build();
    this.atmosphere.build();
  }

  cloneEnvironmentAsset(name) {
    return this.environmentAssets?.clone?.(name) || null;
  }

  readLandscapeQuality() {
    const saved = localStorage.getItem('portfolio-drive-landscape-quality');
    const lightLandscape = prefersLightLandscape();
    if (QUALITY_PROFILES[saved]) return saved;
    return lightLandscape ? 'low' : 'medium';
  }

  getQualityProfile() {
    return QUALITY_PROFILES[this.landscapeQuality] || QUALITY_PROFILES.medium;
  }

  setLandscapeQuality(quality) {
    if (!QUALITY_PROFILES[quality]) return this.landscapeQuality;
    this.landscapeQuality = quality;
    localStorage.setItem('portfolio-drive-landscape-quality', quality);
    this.water.applyQuality();
    this.roads.applyQuality();
    this.atmosphere.applyQuality();
    this.onQualityChange?.(quality);
    return this.landscapeQuality;
  }

  cycleLandscapeQuality() {
    const current = QUALITY_ORDER.indexOf(this.landscapeQuality);
    return this.setLandscapeQuality(QUALITY_ORDER[(current + 1) % QUALITY_ORDER.length]);
  }

  nearestZone(position) {
    let best = null;
    for (const zone of this.zones) {
      const distance = position.distanceTo(zone.position);
      if (distance <= zone.radius + 4 && (!best || distance < best.distance)) {
        best = { zone, distance };
      }
    }
    return best;
  }

  getRespawnPose(zoneId = 'landing') {
    const zone = this.zones.find((item) => item.id === zoneId) || this.zones.find((item) => item.id === 'landing');
    if (!zone) {
      return { position: new THREE.Vector3(4, 1.45, 26), heading: 0 };
    }
    const authored = zonePresentation[zone.id]?.respawn;
    if (authored?.position) {
      return {
        position: vectorFromArray(authored.position),
        heading: authored.heading ?? zone.rotation ?? 0
      };
    }
    if (authored?.offset) {
      return {
        position: zone.position.clone().add(vectorFromArray(authored.offset)),
        heading: authored.heading ?? zone.rotation ?? 0
      };
    }
    if (zone.id === 'landing') {
      return { position: zone.position.clone().add(new THREE.Vector3(4, 1.08, -16)), heading: 0.15 };
    }
    const distance = zone.id === 'education' ? 18 : zone.id === 'security' ? 15 : 10;
    const offset = new THREE.Vector3(Math.sin(zone.rotation || 0) * -distance, 1.08, Math.cos(zone.rotation || 0) * -distance);
    return {
      position: zone.position.clone().add(offset),
      heading: zone.rotation || 0
    };
  }

  getPresentationPose(zoneId = 'landing') {
    const zone = this.zones.find((item) => item.id === zoneId) || this.zones.find((item) => item.id === 'landing');
    if (!zone) {
      return {
        position: new THREE.Vector3(7.5, 7.2, 9.5),
        target: new THREE.Vector3(0, 2.4, 0),
        fov: 42
      };
    }
    const authored = zonePresentation[zone.id] || {};
    const position = authored.camera
      ? vectorFromArray(authored.camera)
      : zone.position.clone().add(new THREE.Vector3(7.5, 7.2, 9.5));
    const target = authored.target
      ? vectorFromArray(authored.target)
      : zone.position.clone().add(new THREE.Vector3(0, 2.4, 0));
    return {
      position,
      target,
      fov: authored.fov ?? 42
    };
  }

  getSurfaceInfo(position) {
    if (!position) return SURFACES.road;
    const boundaryRatio = getIslandBoundaryRatio(position.x, position.z, ISLAND_RADIUS);
    const inWater = boundaryRatio > 1.012 || position.y < WATER_Y + 0.24;
    const roadPath = this.roads?.getSurfaceAt(position.x, position.z, 0.9);
    let surface = SURFACES.grass;
    if (inWater) {
      surface = SURFACES.water;
    } else if (roadPath) {
      surface = roadSurfaceForPath(roadPath);
    } else if (boundaryRatio > 0.965) {
      surface = SURFACES.shore;
    } else if (boundaryRatio > 0.88) {
      surface = SURFACES.sand;
    }
    this.surfaceState = {
      label: surface.label,
      inWater: surface.id === 'water',
      nearShore: surface.id === 'shore' || surface.id === 'sand',
      onRoad: Boolean(roadPath),
      roadId: roadPath?.id || null,
      roadHierarchy: roadPath?.hierarchy || null,
      audioId: surface.audioId || surface.id,
      effectId: surface.effectId || surface.id
    };
    return surface;
  }

  startCircuit(now) {
    this.circuit.active = true;
    this.circuit.startedAt = now;
    this.circuit.checkpoint = 0;
    this.circuit.checkpointEvents = 0;
    this.circuit.lastCheckpointAt = 0;
    this.circuit.lastCheckpointIndex = 0;
    this.circuit.lastCheckpointTime = 0;
    this.circuit.checkpointPulse = 0;
    this.circuit.lastLap = 0;
    this.circuit.summaryUntil = 0;
  }

  startSecurityScan(now) {
    if (this.securityScan.active) return false;
    this.securityScan.active = true;
    this.securityScan.startedAt = now;
    return true;
  }

  completeSecurityScan() {
    this.securityScan.active = false;
    this.securityScan.complete = true;
  }

  updateCircuit(position, now) {
    if (!this.circuit.active) return null;
    const target = this.checkpoints[this.circuit.checkpoint + 1];
    if (!target || position.distanceTo(target) > 10) return null;

    this.circuit.checkpoint += 1;
    this.circuit.checkpointEvents += 1;
    this.circuit.lastCheckpointAt = now;
    this.circuit.lastCheckpointIndex = this.circuit.checkpoint;
    this.circuit.lastCheckpointTime = now - this.circuit.startedAt;
    this.circuit.checkpointPulse = 1;
    if (this.circuit.checkpoint >= this.checkpoints.length - 1) {
      const lap = now - this.circuit.startedAt;
      this.circuit.active = false;
      this.circuit.checkpoint = 0;
      this.circuit.finishedCount += 1;
      this.circuit.lastLap = lap;
      this.circuit.summaryUntil = now + 4;
      if (!this.circuit.best || lap < this.circuit.best) {
        this.circuit.best = lap;
        localStorage.setItem('portfolio-drive-best-lap', String(lap));
      }
      return { finished: true, lap };
    }
    return { checkpoint: this.circuit.checkpoint };
  }

  update(dt, elapsed, vehiclePosition, vehicle) {
    this.water.update(dt, elapsed, vehiclePosition, vehicle);
    this.updateCircuitFeedback(dt);
    this.circuitMarkers.update(elapsed);
    this.atmosphere.update(dt, elapsed);
  }

  updateCircuitFeedback(dt) {
    if (this.circuit.checkpointPulse > 0) {
      this.circuit.checkpointPulse = Math.max(0, this.circuit.checkpointPulse - dt * 1.75);
    }
  }

}

function prefersLightLandscape() {
  const narrow = window.innerWidth <= 760;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches === true;
  const touch = navigator.maxTouchPoints > 1;
  return narrow || coarsePointer || touch;
}

function roadSurfaceForPath(path) {
  const profile = ROAD_SURFACES[path.hierarchy] || ROAD_SURFACES.street;
  return {
    ...SURFACES.road,
    ...profile,
    id: 'road',
    roadId: path.id,
    roadName: path.name,
    roadHierarchy: path.hierarchy,
    audioId: profile.audioId || 'road',
    effectId: profile.effectId || profile.audioId || 'road'
  };
}

function vectorFromArray(values) {
  return new THREE.Vector3(values[0], values[1], values[2]);
}
