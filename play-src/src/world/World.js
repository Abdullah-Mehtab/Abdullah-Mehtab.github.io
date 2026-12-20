// ABOUTME: Orchestrates terrain, roads, landmarks, interactions, and world updates for /play.
// ABOUTME: Preserves portfolio zone contracts while allowing the island layout to be rebuilt.
import * as THREE from 'three';
import { circuitCheckpoints, zonePresentation } from './worldData.js';
import { Atmosphere } from './Atmosphere.js';
import { PotatoFarm } from './PotatoFarm.js';
import { CircuitMarkers } from './CircuitMarkers.js';
import { Grass } from './Grass.js';
import { Island } from './Island.js';
import { Lamps } from './Lamps.js';
import { QUALITY_ORDER, QUALITY_PROFILES } from './quality.js';
import { Scenery } from './Scenery.js';
import { Sea } from './Sea.js';
import { Stops } from './Stops.js';
import { Wake } from './Wake.js';
import { Zones } from './Zones.js';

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
  constructor({ scene, physics, environmentAssets, islandModel }) {
    this.scene = scene;
    this.physics = physics;
    this.environmentAssets = environmentAssets;
    this.islandModel = islandModel;
    this.zones = [];
    this.surfaceState = { label: 'land', inWater: false, nearShore: false };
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

    this.build();
  }

  build() {
    this.island = new Island(this, this.islandModel);
    this.sea = new Sea(this);
    this.wake = new Wake(this);
    this.grass = new Grass(this);
    this.lamps = new Lamps(this);
    this.stops = new Stops(this);
    this.scenery = new Scenery(this);
    this.zonesSystem = new Zones(this);
    this.circuitMarkers = new CircuitMarkers(this);
    this.atmosphere = new Atmosphere(this);
    this.potatoFarm = new PotatoFarm(this);

    this.island.build();
    this.sea.build();
    this.wake.build();
    this.grass.build();
    this.lamps.build();
    this.stops.build();
    this.scenery.build();
    this.zonesSystem.build();
    this.circuitMarkers.build();
    this.atmosphere.build();
    this.potatoFarm.build();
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
    this.atmosphere.applyQuality();
    this.grass.applyQuality();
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

  // Where the car is put for a stop: the place written for it, moved onto the nearest road and turned to face
  // along that road, so the car never arrives across a lane or pointing at a field.
  getRespawnPose(zoneId = 'landing') {
    const pose = this.getWrittenRespawnPose(zoneId);
    const onRoad = this.island.roadPoseNear(pose.position.x, pose.position.z, pose.heading);
    if (!onRoad) return pose;
    return { position: new THREE.Vector3(onRoad.x, this.island.heightAt(onRoad.x, onRoad.z) + 1.05, onRoad.z), heading: onRoad.heading };
  }

  // A built stop is arrived at on the road in front of it, with the stop on the car's right: for the stops
  // inside the loop that is the way a lap of the circuit runs. The start has its pose written.
  getWrittenRespawnPose(zoneId) {
    const zone = this.zones.find((item) => item.id === zoneId) || this.zones.find((item) => item.id === 'landing');
    if (!zone) throw new Error('The world has no start to put the car at.');
    const place = this.stops.placeOf(zone.id);
    if (place) {
      return {
        position: new THREE.Vector3(place.middle.x + place.front.x * 14, place.middle.y + 1.08, place.middle.z + place.front.z * 14),
        heading: Math.atan2(-place.right.x, -place.right.z)
      };
    }
    const authored = zonePresentation[zone.id]?.respawn;
    if (!authored) throw new Error(`The place "${zone.id}" is not built and has no pose written for the car.`);
    return { position: vectorFromArray(authored.position), heading: authored.heading };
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
    // A built stop is shown from its own front; only an unbuilt place needs a camera written for it.
    const built = this.stops?.viewOf(zone.id);
    if (built) return built;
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
    const depth = this.island.depthAt(position.x, position.z);
    const road = this.island.roadAt(position.x, position.z);
    const court = road ? null : this.stops.groundAt(position.x, position.z);
    let surface = SURFACES.grass;
    if (depth > 0.12) {
      surface = SURFACES.water;
    } else if (road) {
      surface = roadSurfaceForPath(road);
    } else if (court) {
      // A stop's own ground: its paving drives like a street, so the car keeps its speed turning in off the road,
      // and its bare earth like the farm track.
      surface = roadSurfaceForPath({ id: 'forecourt', name: 'forecourt', hierarchy: court === 'dirt' ? 'dirt' : 'street' });
    } else if (depth > -0.3) {
      // The strip of beach the sea reaches.
      surface = SURFACES.shore;
    } else if (this.island.sandAt(position.x, position.z) > 0.5) {
      surface = SURFACES.sand;
    }
    this.surfaceState = {
      label: surface.label,
      inWater: surface.id === 'water',
      nearShore: surface.id === 'shore' || surface.id === 'sand',
      onRoad: Boolean(road),
      roadId: road?.id || null,
      roadHierarchy: road?.hierarchy || null,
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
    this.sea.update(dt, elapsed, vehicle);
    this.wake.update(dt, elapsed, vehicle);
    this.grass.update(elapsed, vehiclePosition);
    this.lamps.update(vehicle);
    this.updateCircuitFeedback(dt);
    this.circuitMarkers.update(elapsed);
    this.atmosphere.update(dt, elapsed);
    this.potatoFarm.update(dt);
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
