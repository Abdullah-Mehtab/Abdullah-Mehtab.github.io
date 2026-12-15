// ABOUTME: Loads and animates the protected Sabre Turbo-style car for /play.
// ABOUTME: Adds lights, smoke, skid marks, surface feedback, respawn, and muscle-car tricks.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SUSPENSION_REST_LENGTH, SUSPENSION_TRAVEL, VehicleController, WHEEL_OFFSETS, WHEEL_RADIUS } from '../physics/VehicleController.js';
import { WORLD_HALF_SIZE, zonePresentation } from '../world/worldData.js';
import { mergeStaticMeshesInGroup } from '../world/StaticBatching.js';
import { applyEveningShading, EVENING } from '../world/EveningLight.js';
import sabreTurboModelUrl from '../../assets/models/vehicles/sabre-turbo.glb?url';

// Where the wheels sit in their arches with the car standing still, as a height in the model, and the body offset
// that puts them there. The two always go together: offset = -0.44 - 0.183 - standing, where 0.183 is the length
// the suspension settles at under the car's weight.
const WHEEL_STANCE = { standing: 0.25, bodyOffset: -0.873 };
const UP = new THREE.Vector3(0, 1, 0);
// The car's lamp lenses by material name: their colour, and how many times brighter than white they are when lit.
const LAMP_MATERIALS = {
  warm_round_headlight_glass: { colour: new THREE.Color(0xffe2b0), brightness: 3.6 },
  flush_red_tail_lamp: { colour: new THREE.Color(0xff2412), brightness: 1.8 },
  flush_amber_marker_lamp: { colour: new THREE.Color(0xff8a1c), brightness: 2.2 }
};
// The tail lamps go this much brighter than white while the brakes are on.
const TAIL_LAMP_BRAKING_BRIGHTNESS = 6;
// A lamp that is switched off shows this much of its colour.
const LAMP_OFF_BRIGHTNESS = 0.3;
// The headlight beam is one lamp for both headlights. It sits above the car and points down at the road ahead,
// not out of the lenses: a lamp at lens height meets the ground at so flat an angle that the metre in front of
// the bumper burns white while the road further on stays dark.
const HEADLIGHT_BEAM = { from: [0, 4.6, 1.5], at: [0, -0.9, 17], strength: 200, reach: 48, halfAngle: 0.4, softEdge: 1, fade: 1 };
const START = new THREE.Vector3(...zonePresentation.landing.respawn.position);
// Height of the car model's origin below the centre of its physics body. It sets how low the body sits on its
// wheels when the car stands still.
const VISUAL_Y_OFFSET = WHEEL_STANCE.bodyOffset;
// The band a wheel may be drawn in, as heights in the model, a little above and below where it sits standing.
// The physics suspension moves a wheel 8 cm up and 28 cm down from there, far more than the arch can show. So
// the drawn body rests on its wheels instead: it tilts and sinks or rises until each axle is back inside this
// band with its tyres still on the ground.
const WHEEL_HIGHEST_IN_ARCH = WHEEL_STANCE.standing + 0.03;
const WHEEL_LOWEST_IN_ARCH = WHEEL_STANCE.standing - 0.06;
// The drawn body never tilts further than this from the physics body, in radians.
const BODY_SETTLE_TILT_LIMIT = 0.12;
const BODY_VISUAL_LIFT = 0.08;
const LIGHT_Y_OFFSET = VISUAL_Y_OFFSET + BODY_VISUAL_LIFT;
const VEHICLE_BODY_RENDER_ORDER = 8;
const VEHICLE_GLASS_RENDER_ORDER = 9;
const BALLAST_COLLIDER_LOCAL_Y = -0.58;
const BALLAST_COLLIDER_INTERACTION_GROUPS = 0;
const DEFAULT_SURFACE = { id: 'road', drag: 1, dustColor: 0x6f6250, skidColor: 0x161410, skidMarks: true, roughnessFeedback: 0 };
const SURFACE_IDS = ['road', 'avenue-road', 'plaza-road', 'security-road', 'stunt-road', 'dirt-road', 'bridge-road', 'grass', 'sand', 'shore', 'water'];
const SOFT_SURFACES = new Set(['grass', 'sand', 'shore', 'dirt-road']);
const WHEEL_ROOT_NAMES = new Set(['WheelFrontLeft', 'WheelFrontRight', 'WheelRearLeft', 'WheelRearRight']);
const WHEEL_VISUAL_SPECS = [
  { index: 0, rootName: 'WheelFrontLeft' },
  { index: 1, rootName: 'WheelFrontRight' },
  { index: 2, rootName: 'WheelRearLeft' },
  { index: 3, rootName: 'WheelRearRight' }
];

export class Vehicle {
  constructor({ scene, physics, achievements, audio, world }) {
    this.scene = scene;
    this.physics = physics;
    this.achievements = achievements;
    this.audio = audio;
    this.world = world;
    this.RAPIER = physics.RAPIER;
    this.group = new THREE.Group();
    this.group.name = 'Vehicle';
    this.modelRoot = new THREE.Group();
    this.modelRoot.position.y = VISUAL_Y_OFFSET;
    this.group.add(this.modelRoot);
    this.wheels = [];
    this.frontWheels = [];
    this.wheelVisuals = [];
    this.speed = 0;
    this.lastPosition = START.clone();
    // Where the car was before the last physics step. The physics moves 60 times a second whatever the screen
    // does, so the car is drawn between that pose and the newest one, or it would move in jerks on a faster screen.
    this.poseBeforeStep = { position: new THREE.Vector3(), rotation: new THREE.Quaternion(), known: false };
    this.newestRotation = new THREE.Quaternion();
    this.visualRumbleTime = 0;
    this.surface = DEFAULT_SURFACE;
    this.airborneTime = 0;
    this.wasAirborne = false;
    this.lastAirborneVerticalSpeed = 0;
    this.lastLandingAt = -Infinity;
    this.lastLandingIntensity = 0;
    this.surfaceDustAccumulator = 0;
    this.handbrakeAudioCooldown = 0;
    this.surfaceAudioCooldown = 0;
    this.lastAudioState = {
      boost: false,
      burnout: false,
      wheelie: false,
      handbrake: false,
      surface: DEFAULT_SURFACE.id
    };
    this.surfaceTrailDustCounter = makeSurfaceCounter();
    this.surfaceDragEvents = makeSurfaceCounter();
    this.effectDummy = new THREE.Object3D();
    this.wheelContact = new THREE.Vector3();
    this.lightDummy = new THREE.Object3D();
    this.effectColor = new THREE.Color();
    this.effectPools = {};
    this.lightGlowSpecs = [];
    this.effectTotals = {
      trail: 0,
      smoke: 0,
      boost: 0,
      skid: 0,
      landingDust: 0,
      burnoutSmoke: 0,
      wheelieSmoke: 0,
      surfaceDustSmoke: 0,
      surfaceTrail: makeSurfaceCounter(),
      surfaceSmoke: makeSurfaceCounter(),
      surfaceSkid: makeSurfaceCounter()
    };
    this.trailGeometry = new THREE.SphereGeometry(0.08, 8, 5);
    this.smokeGeometry = new THREE.SphereGeometry(0.16, 10, 6);
    this.skidGeometry = new THREE.BoxGeometry(0.26, 0.012, 2.2);
    this.boostGeometry = new THREE.ConeGeometry(0.18, 0.9, 8);
    this.createBody();
    this.createContactShadow();
    this.createLights();
    this.createEffectPools();
    // Resolves when the car model is in place, and rejects if it cannot be loaded.
    this.ready = this.loadVehicleModel();
    this.scene.add(this.group);
    this.respawn();
  }

  setSurface(surface) {
    this.surface = surface ? { ...DEFAULT_SURFACE, ...surface } : DEFAULT_SURFACE;
    this.controller?.setSurface(this.surface);
  }

  createBody() {
    const bodyDesc = this.RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(START.x, START.y, START.z)
      .setCanSleep(false)
      .setLinearDamping(0.34)
      .setAngularDamping(1.85);
    this.body = this.physics.world.createRigidBody(bodyDesc);
    const main = this.RAPIER.ColliderDesc
      .cuboid(1.12, 0.25, 2.42)
      .setDensity(1.42)
      .setFriction(1.0)
      .setRestitution(0.01);
    main.setTranslation(0, -0.2, -0.02);
    this.physics.world.createCollider(main, this.body);
    const ballast = this.RAPIER.ColliderDesc
      .cuboid(0.96, 0.16, 1.78)
      .setDensity(3.35)
      .setFriction(1.05)
      .setRestitution(0)
      .setCollisionGroups(BALLAST_COLLIDER_INTERACTION_GROUPS)
      .setSolverGroups(BALLAST_COLLIDER_INTERACTION_GROUPS);
    ballast.setTranslation(0, BALLAST_COLLIDER_LOCAL_Y, -0.12);
    this.physics.world.createCollider(ballast, this.body);
    const roof = this.RAPIER.ColliderDesc
      .cuboid(0.64, 0.18, 0.62)
      .setDensity(0.12)
      .setFriction(0.72)
      .setRestitution(0.02);
    roof.setTranslation(0, 0.3, -0.1);
    this.physics.world.createCollider(roof, this.body);
    // The drawn tail hangs 0.7 m past the main box. Without this piece it sinks into rising ground in a wheelie.
    // It weighs next to nothing and slides, so it changes how the car rests on a slope and nothing else.
    const tail = this.RAPIER.ColliderDesc
      .cuboid(0.9, 0.12, 0.36)
      .setDensity(0.01)
      .setFriction(0.1)
      .setRestitution(0);
    tail.setTranslation(0, -0.42, -2.8);
    this.physics.world.createCollider(tail, this.body);
    this.body.setAdditionalMassProperties(
      6.4,
      { x: 0, y: -0.66, z: -0.14 },
      { x: 5.0, y: 4.6, z: 5.9 },
      { x: 0, y: 0, z: 0, w: 1 },
      true
    );
    this.controller = new VehicleController({ physics: this.physics, body: this.body });
  }

  // A soft dark patch on the ground right under the car. The evening sun is low, so the cast shadow falls well
  // to one side; without this the car reads as hovering.
  createContactShadow() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d');
    const gradient = context.createRadialGradient(32, 32, 4, 32, 32, 32);
    // An alpha map is read from the picture's brightness, so the patch is painted white fading to black.
    gradient.addColorStop(0, 'rgb(255, 255, 255)');
    gradient.addColorStop(0.62, 'rgb(215, 215, 215)');
    gradient.addColorStop(1, 'rgb(0, 0, 0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
    const material = new THREE.MeshBasicMaterial({
      color: 0x120a2a,
      alphaMap: new THREE.CanvasTexture(canvas),
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -8,
      polygonOffsetUnits: -8
    });
    this.contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 7.8).rotateX(-Math.PI / 2), material);
    this.groundNormal = new THREE.Vector3();
    this.shadowTurn = new THREE.Quaternion();
    this.contactShadow.name = 'VehicleContactShadow';
    this.contactShadow.renderOrder = 5;
    // In the scene, not on the car: it has to stay flat on the ground when the car pitches, rolls or jumps.
    this.scene.add(this.contactShadow);
  }

  createLights() {
    this.brakeLights = [];
    this.reverseLights = [];
    this.boostLights = [];
    this.headlightsOn = true;
    this.headlightBeam = new THREE.SpotLight(EVENING.lamp, HEADLIGHT_BEAM.strength, HEADLIGHT_BEAM.reach, HEADLIGHT_BEAM.halfAngle, HEADLIGHT_BEAM.softEdge, HEADLIGHT_BEAM.fade);
    this.headlightBeam.position.set(...HEADLIGHT_BEAM.from);
    this.headlightBeam.target.position.set(...HEADLIGHT_BEAM.at);
    this.group.add(this.headlightBeam, this.headlightBeam.target);
    for (const x of [-0.64, 0.64]) {
      const brake = new THREE.PointLight(0xff2b20, 0.35, 7, 2);
      brake.position.set(x, 0.58 + LIGHT_Y_OFFSET, -2.62);
      const reverse = new THREE.PointLight(0xdff7ff, 0.0, 5, 2);
      reverse.position.set(x * 0.72, 0.5 + LIGHT_Y_OFFSET, -2.66);
      const boost = new THREE.PointLight(0xff8c3a, 0.0, 10, 2);
      boost.position.set(x * 0.55, 0.3 + LIGHT_Y_OFFSET, -2.9);
      this.brakeLights.push(brake);
      this.reverseLights.push(reverse);
      this.boostLights.push(boost);
      this.group.add(brake, reverse, boost);
    }
    this.createVisibleLightGlows();
    this.writeVisibleLightGlows({
      braking: false,
      reversing: false,
      boost: false,
      wheelie: false,
      burnout: false
    });
  }

  createVisibleLightGlows() {
    const glowGeometry = new THREE.CircleGeometry(1, 22);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    glowMaterial.forceSinglePass = true;
    this.lightGlowSpecs = [
      { id: 'headlight-left', type: 'headlight', color: 0xfff0c4, position: [-0.56, 0.62 + LIGHT_Y_OFFSET, 2.72], scale: [0.22, 0.12, 1], rotationY: 0 },
      { id: 'headlight-right', type: 'headlight', color: 0xfff0c4, position: [0.56, 0.62 + LIGHT_Y_OFFSET, 2.72], scale: [0.22, 0.12, 1], rotationY: 0 },
      { id: 'brake-left', type: 'brake', color: 0xff2b20, position: [-0.64, 0.57 + LIGHT_Y_OFFSET, -2.62], scale: [0.19, 0.12, 1], rotationY: Math.PI },
      { id: 'brake-right', type: 'brake', color: 0xff2b20, position: [0.64, 0.57 + LIGHT_Y_OFFSET, -2.62], scale: [0.19, 0.12, 1], rotationY: Math.PI },
      { id: 'reverse-left', type: 'reverse', color: 0xdff7ff, position: [-0.38, 0.5 + LIGHT_Y_OFFSET, -2.67], scale: [0.11, 0.075, 1], rotationY: Math.PI },
      { id: 'reverse-right', type: 'reverse', color: 0xdff7ff, position: [0.38, 0.5 + LIGHT_Y_OFFSET, -2.67], scale: [0.11, 0.075, 1], rotationY: Math.PI },
      { id: 'boost-left', type: 'boost', color: 0xff8c3a, position: [-0.42, 0.3 + LIGHT_Y_OFFSET, -2.9], scale: [0.16, 0.16, 1], rotationY: Math.PI },
      { id: 'boost-right', type: 'boost', color: 0xff8c3a, position: [0.42, 0.3 + LIGHT_Y_OFFSET, -2.9], scale: [0.16, 0.16, 1], rotationY: Math.PI }
    ];
    this.lightGlowMesh = new THREE.InstancedMesh(glowGeometry, glowMaterial, this.lightGlowSpecs.length);
    this.lightGlowMesh.name = 'VehicleVisibleLightGlows';
    this.lightGlowMesh.frustumCulled = false;
    this.lightGlowMesh.renderOrder = 13;
    for (let index = 0; index < this.lightGlowSpecs.length; index += 1) {
      this.lightGlowMesh.setColorAt(index, this.effectColor.setHex(this.lightGlowSpecs[index].color));
    }
    if (this.lightGlowMesh.instanceColor) this.lightGlowMesh.instanceColor.needsUpdate = true;
    this.group.add(this.lightGlowMesh);
  }

  createEffectPools() {
    this.effectPools = {
      trail: this.createEffectPool({
        name: 'VehicleFX_TrailParticles',
        geometry: this.trailGeometry,
        capacity: 96,
        opacity: 0.2,
        depthWrite: false
      }),
      smoke: this.createEffectPool({
        name: 'VehicleFX_SmokeParticles',
        geometry: this.smokeGeometry,
        capacity: 120,
        opacity: 0.26,
        depthWrite: false
      }),
      boost: this.createEffectPool({
        name: 'VehicleFX_BoostFlames',
        geometry: this.boostGeometry,
        capacity: 48,
        opacity: 0.52,
        depthWrite: false
      }),
      skid: this.createEffectPool({
        name: 'VehicleFX_SkidMarks',
        geometry: this.skidGeometry,
        capacity: 96,
        opacity: 0.22,
        depthWrite: false
      })
    };
  }

  createEffectPool({ name, geometry, capacity, opacity, depthWrite }) {
    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      opacity,
      depthWrite
    });
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.renderOrder = 9;
    const items = Array.from({ length: capacity }, () => ({
      active: false,
      life: 0,
      maxLife: 1,
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      quaternion: new THREE.Quaternion(),
      scale: 1,
      stretch: new THREE.Vector3(1, 1, 1),
      growth: 0,
      gravity: 0,
      fadeScale: true
    }));
    for (let index = 0; index < capacity; index += 1) {
      this.hideEffectInstance(mesh, index);
      mesh.setColorAt(index, this.effectColor.setHex(0xffffff));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.count = 0;
    this.scene.add(mesh);
    return { mesh, items, cursor: 0, activeCount: 0 };
  }

  async loadVehicleModel() {
    const gltf = await new GLTFLoader().loadAsync(sabreTurboModelUrl);
    this.installVehicleModel(gltf.scene);
  }

  installVehicleModel(model) {
    checkVehicleModelParts(model);
    this.modelRoot.clear();
    this.lampMaterials = {};
    model.name = 'VehicleModel_SabreTurboGLB';
    const materialCache = new Map();
    model.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = false;
        object.material = prepareVehicleMaterial(object.material, materialCache, object.name);
        for (const material of [object.material].flat()) {
          if (material.name in LAMP_MATERIALS) this.lampMaterials[material.name] = material;
          else applyEveningShading(material);
        }
        if (object.material?.transparent) object.renderOrder = 7;
      }
    });
    mergeStaticMeshesInGroup(model, {
      namePrefix: 'VehicleBody_batch',
      shouldSkip: shouldKeepVehicleMeshSeparate
    });
    mergeVehicleWheelAssemblies(model);
    applyBodyStance(model);
    model.traverse((object) => {
      if (object.isMesh && object.name.startsWith('VehicleBody_batch')) {
        object.castShadow = true;
        object.receiveShadow = false;
      }
      if (object.isMesh) {
        object.renderOrder = object.material?.transparent ? VEHICLE_GLASS_RENDER_ORDER : VEHICLE_BODY_RENDER_ORDER;
      }
    });
    this.modelRoot.add(model);
    this.wheels = [];
    this.frontWheels = [];
    this.wheelVisuals = [];
    model.traverse((object) => {
      if (object.name.startsWith('WheelSpin')) {
        this.wheels.push(object);
      }
      if (object.name.startsWith('WheelFront')) {
        this.frontWheels.push(object);
      }
    });
    this.captureWheelVisuals(model);
  }

  update(input, dt) {
    const translation = this.body.translation();
    if (
      translation.y < -12 ||
      Math.abs(translation.x) > WORLD_HALF_SIZE + 18 ||
      Math.abs(translation.z) > WORLD_HALF_SIZE + 18
    ) {
      this.respawn();
      return;
    }

    const turn = this.body.rotation();
    this.poseBeforeStep.position.set(translation.x, translation.y, translation.z);
    this.poseBeforeStep.rotation.set(turn.x, turn.y, turn.z, turn.w);
    this.poseBeforeStep.known = true;

    const state = this.controller.update(input, dt);
    const surface = this.surface || DEFAULT_SURFACE;
    this.speed = this.controller.speed;
    this.updateLandingFeedback(dt, surface);
    this.updateDrivingAudio(state, surface, dt);
    if (state.boost && this.controller.speed > 3) this.achievements.unlock('boost');
    if (input.consume('jump')) {
      if (this.controller.jump()) {
        this.achievements.unlock('jump');
        this.audio.click(760);
      } else if (this.controller.flipRecovery()) {
        this.audio.click(480);
      }
    }
    if (input.consume('respawn')) this.respawn();
    if (input.consume('lights')) this.toggleHeadlights();

    this.applySurfaceDrag(surface, dt);
    this.trackDistance();
    this.syncModel();
    this.updateVehicleLights(input, state);
    this.updateVisualRumble(dt);
    this.updateWheelVisuals(dt);
    this.updateTrails(dt);
    if (state.burnout) this.spawnRearSmoke(true, surface);
    if (state.wheelie && this.controller.speed > 4) this.spawnRearSmoke(false, surface);
    if (state.boost && this.controller.speed > 8) this.spawnBoostFlame();
    // No dust trail in water: the sea draws its own wake and spray there.
    const inWater = getSurfaceEffectId(surface) === 'water';
    if (!inWater && (this.controller.speed > 10 || (state.handbrake && this.controller.speed > 4))) this.spawnTrail(state.boost, state.handbrake, surface);
    this.updateSurfaceDust(dt, surface);
  }

  // sinceStep is how far the clock has run past the last physics step, as a share of one step.
  postPhysics(sinceStep = 1) {
    this.syncModel();
    this.updateVisualRumble(0);
    // The wheels are placed against the newest pose, which is the one their contact points belong to.
    this.updateWheelSuspensionVisuals();
    if (this.poseBeforeStep.known && sinceStep < 1) {
      this.newestRotation.copy(this.group.quaternion);
      this.group.position.lerpVectors(this.poseBeforeStep.position, this.group.position, sinceStep);
      this.group.quaternion.copy(this.poseBeforeStep.rotation).slerp(this.newestRotation, sinceStep);
    }
    this.updateContactShadow();
  }

  // Lays the dark patch on the ground under the car, turned the way the car points, and fades it as the car
  // leaves the ground.
  updateContactShadow() {
    const island = this.world.island;
    const position = this.group.position;
    const ground = island.heightAt(position.x, position.z);
    const standingHeight = -(WHEEL_OFFSETS[0].y - SUSPENSION_REST_LENGTH - WHEEL_RADIUS);
    const lifted = Math.max(0, position.y - ground - standingHeight);
    // The patch lies along the slope of the ground, not level, so it never cuts into a hillside.
    this.groundNormal.set(
      island.heightAt(position.x - 1, position.z) - island.heightAt(position.x + 1, position.z),
      2,
      island.heightAt(position.x, position.z - 1) - island.heightAt(position.x, position.z + 1)
    ).normalize();
    this.contactShadow.quaternion.setFromUnitVectors(UP, this.groundNormal).multiply(this.shadowTurn.setFromAxisAngle(UP, this.heading));
    this.contactShadow.position.set(position.x, ground + 0.01, position.z);
    // No patch on the sea bed: it would show through the water as a dark ring around pale wheels.
    const underwater = island.depthAt(position.x, position.z) > 0.03;
    this.contactShadow.material.opacity = underwater ? 0 : 0.7 * Math.max(0, 1 - lifted / 1.5);
  }

  idleDampen() {
    const v = this.body.linvel();
    this.body.setLinvel({ x: v.x * 0.94, y: v.y, z: v.z * 0.94 }, true);
    this.syncModel();
  }

  trackDistance() {
    const pos = this.position;
    const distance = pos.distanceTo(this.lastPosition);
    if (distance < 6) {
      this.achievements.addDistance(distance);
    }
    this.lastPosition.copy(pos);
  }

  applySurfaceDrag(surface, dt) {
    if (!surface || surface.drag >= 1 || this.controller.groundedWheels < 2) return;
    const damp = Math.pow(surface.drag, Math.min(2, dt * 60));
    const velocity = this.body.linvel();
    const beforeSpeed = Math.hypot(velocity.x, velocity.z);
    this.body.setLinvel({ x: velocity.x * damp, y: velocity.y, z: velocity.z * damp }, true);
    const surfaceId = getSurfaceEffectId(surface);
    this.surfaceDragEvents[surfaceId] = (this.surfaceDragEvents[surfaceId] || 0) + 1;
  }

  updateSurfaceDust(dt, surface) {
    const surfaceId = getSurfaceEffectId(surface);
    const minSpeed = surfaceId === 'shore' ? 5.5 : surfaceId === 'dirt-road' ? 6.4 : 8;
    if (!surface || !SOFT_SURFACES.has(surfaceId) || this.controller.groundedWheels < 1 || this.controller.speed < minSpeed) {
      this.surfaceDustAccumulator = Math.min(this.surfaceDustAccumulator, 0.5);
      return;
    }

    const surfaceRate = surfaceId === 'shore' ? 1.45 : surfaceId === 'sand' ? 1.15 : surfaceId === 'dirt-road' ? 1.25 : 1;
    this.surfaceDustAccumulator += dt * THREE.MathUtils.clamp(this.controller.speed / 8, 0.85, 3.6) * surfaceRate;
    while (this.surfaceDustAccumulator >= 1) {
      this.surfaceDustAccumulator -= 1;
      this.spawnRearSmoke(false, surface, 0.64, 'surface');
    }
  }

  updateDrivingAudio(state, surface, dt) {
    if (!this.audio) return;

    this.handbrakeAudioCooldown = Math.max(0, this.handbrakeAudioCooldown - dt);
    this.surfaceAudioCooldown = Math.max(0, this.surfaceAudioCooldown - dt);
    const currentSurface = normalizeSurface(surface);
    const audioSurface = getSurfaceAudioId(currentSurface);
    const speed = this.controller.speed || 0;
    const slip = state.slip || 0;

    if (state.boost && !this.lastAudioState.boost && speed > 3) {
      this.audio.boostBurst?.(THREE.MathUtils.clamp(speed / 42, 0.55, 1.35));
    }

    if (state.burnout && !this.lastAudioState.burnout) {
      this.audio.burnout?.(THREE.MathUtils.clamp(0.75 + (state.burnoutCharge || 0) * 0.5, 0.75, 1.4));
    }

    if ((state.wheelieLaunch || state.wheelie) && !this.lastAudioState.wheelie) {
      this.audio.wheelie?.(THREE.MathUtils.clamp(0.85 + speed / 58, 0.85, 1.35));
    }

    if (state.handbrake && speed > 6 && (!this.lastAudioState.handbrake || this.handbrakeAudioCooldown <= 0)) {
      this.audio.tireSqueal?.(THREE.MathUtils.clamp(Math.max(slip, speed / 26), 0.45, 1.25));
      this.handbrakeAudioCooldown = 0.38;
    }

    if (
      audioSurface !== this.lastAudioState.surface &&
      speed > 4.5 &&
      this.controller.groundedWheels > 0 &&
      this.surfaceAudioCooldown <= 0
    ) {
      this.audio.surfaceRumble?.(audioSurface, speed);
      this.surfaceAudioCooldown = audioSurface === 'water' || audioSurface === 'shore' ? 0.34 : 0.24;
    }

    this.lastAudioState.boost = Boolean(state.boost);
    this.lastAudioState.burnout = Boolean(state.burnout);
    this.lastAudioState.wheelie = Boolean(state.wheelieLaunch || state.wheelie);
    this.lastAudioState.handbrake = Boolean(state.handbrake);
    this.lastAudioState.surface = audioSurface;
  }

  updateLandingFeedback(dt, surface) {
    const grounded = this.controller.groundedWheels >= 2;
    const velocity = this.body.linvel();
    if (!grounded) {
      this.airborneTime += dt;
      this.wasAirborne = true;
      this.lastAirborneVerticalSpeed = velocity.y;
      return;
    }

    if (this.wasAirborne && this.airborneTime > 0.08) {
      const dropSpeed = Math.abs(Math.min(0, this.lastAirborneVerticalSpeed));
      const intensity = THREE.MathUtils.clamp(this.airborneTime * 1.7 + dropSpeed * 0.14 + this.speed * 0.004, 0.22, 1.35);
      this.lastLandingAt = performance.now() * 0.001;
      this.lastLandingIntensity = intensity;
      this.spawnLandingDust(intensity, surface);
      this.audio?.impact?.(intensity);
    }

    this.airborneTime = 0;
    this.wasAirborne = false;
    this.lastAirborneVerticalSpeed = velocity.y;
  }

  syncModel() {
    const translation = this.body.translation();
    const rotation = this.body.rotation();
    this.group.position.set(translation.x, translation.y, translation.z);
    this.group.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
  }

  updateVisualRumble(dt) {
    this.visualRumbleTime += dt * (1 + Math.min(3.2, this.speed * 0.035));
    const state = this.controller?.driveState || {};
    const surfaceId = getSurfaceEffectId(this.surface);
    const roughness = this.surface?.roughnessFeedback || 0;
    const surfaceRumble = (SOFT_SURFACES.has(surfaceId) || roughness > 0) && this.controller.groundedWheels > 1
      ? Math.min(0.009, this.speed * (0.00012 + roughness * 0.00016))
      : 0;
    const rumble = state.burnout
      ? 0.022
      : state.wheelie
        ? 0.012
        : Math.min(0.008, this.speed * 0.00012);
    const idle = this.speed < 1 ? 0.003 : 0;
    const amount = rumble + idle + surfaceRumble;
    const landingAge = performance.now() * 0.001 - this.lastLandingAt;
    const landingRumble = landingAge < 0.28
      ? (1 - landingAge / 0.28) * this.lastLandingIntensity * 0.012
      : 0;
    const totalAmount = amount + landingRumble;
    this.modelRoot.position.set(0, VISUAL_Y_OFFSET + Math.sin(this.visualRumbleTime * 35) * totalAmount, 0);
    this.modelRoot.rotation.set(
      Math.sin(this.visualRumbleTime * 22) * totalAmount * 0.18,
      0,
      Math.sin(this.visualRumbleTime * 29) * totalAmount * 0.12
    );
  }

  updateWheelVisuals(dt) {
    this.updateWheelSuspensionVisuals();
    for (const wheel of this.wheels) {
      wheel.rotation.x += this.controller.speed * dt * 4.2;
    }
    for (const pivot of this.frontWheels) {
      pivot.rotation.y = this.controller.steering;
    }
  }

  captureWheelVisuals(model) {
    model.updateMatrixWorld(true);
    this.wheelVisuals = WHEEL_VISUAL_SPECS
      .map((spec) => {
        const root = model.getObjectByName(spec.rootName);
        if (!root) return null;
        return {
          ...spec,
          root,
          // Height of the wheel's parent above the model's origin, and of the wheel's lowest point below its own.
          parentY: root.parent.getWorldPosition(new THREE.Vector3()).y - model.getWorldPosition(new THREE.Vector3()).y,
          localBottomY: measureLocalBottomY(root)
        };
      })
      .filter(Boolean);
  }

  // Each wheel is drawn where the physics has it: hanging from the body by its suspension, so its lowest point
  // is the point that touches the ground. The body is never moved to meet the wheels.
  updateWheelSuspensionVisuals() {
    const wheelController = this.controller?.controller;
    if (!wheelController || !this.wheelVisuals.length) return;
    this.group.updateMatrixWorld(true);
    const baseY = this.modelRoot.position.y;
    const wheels = this.wheelVisuals.map((visual) => {
      // Height of the wheel's lowest point below the body's centre. On the ground that is the point the physics
      // says the tyre touches; in the air the wheel hangs at the end of its suspension.
      const contact = wheelController.wheelIsInContact(visual.index) ? wheelController.wheelContactPoint(visual.index) : null;
      const bottom = contact
        ? this.group.worldToLocal(this.wheelContact.set(contact.x, contact.y, contact.z)).y
        : WHEEL_OFFSETS[visual.index].y - (SUSPENSION_REST_LENGTH + SUSPENSION_TRAVEL) - WHEEL_RADIUS;
      return { visual, bottom, grounded: Boolean(contact), z: WHEEL_OFFSETS[visual.index].z, front: WHEEL_OFFSETS[visual.index].front };
    });
    // Where each wheel would be drawn in the model if the body did not move at all.
    const heightOf = (wheel, lift, sinTilt, cosTilt) => (wheel.bottom - baseY - lift + wheel.z * sinTilt) / cosTilt
      - wheel.visual.parentY - wheel.visual.localBottomY;
    // How far each axle's wheels are outside the band, taken over the wheels that are on the ground.
    const outside = (front) => {
      const grounded = wheels.filter((wheel) => wheel.front === front && wheel.grounded);
      if (!grounded.length) return null;
      const height = grounded.reduce((sum, wheel) => sum + heightOf(wheel, 0, 0, 1), 0) / grounded.length;
      return THREE.MathUtils.clamp(height, WHEEL_LOWEST_IN_ARCH, WHEEL_HIGHEST_IN_ARCH) - height;
    };
    const frontOutside = outside(true);
    const rearOutside = outside(false);
    const frontZ = WHEEL_OFFSETS.find((wheel) => wheel.front).z;
    const rearZ = WHEEL_OFFSETS.find((wheel) => !wheel.front).z;
    // Tilt and raise the drawn body so both axles come back inside the band. With one axle in the air the body
    // only rises or sinks; with both in the air it does not move.
    let sinTilt = 0;
    let lift = 0;
    if (frontOutside !== null && rearOutside !== null) {
      sinTilt = THREE.MathUtils.clamp((frontOutside - rearOutside) / (frontZ - rearZ), -BODY_SETTLE_TILT_LIMIT, BODY_SETTLE_TILT_LIMIT);
      lift = (frontZ * sinTilt - frontOutside + rearZ * sinTilt - rearOutside) / 2;
    } else if (frontOutside !== null || rearOutside !== null) {
      lift = -(frontOutside ?? rearOutside);
    }
    const cosTilt = Math.sqrt(1 - sinTilt * sinTilt);
    this.modelRoot.position.y = baseY + lift;
    this.modelRoot.rotation.x += Math.asin(sinTilt);
    for (const wheel of wheels) {
      wheel.visual.root.position.y = THREE.MathUtils.clamp(heightOf(wheel, lift, sinTilt, cosTilt), WHEEL_LOWEST_IN_ARCH, WHEEL_HIGHEST_IN_ARCH);
    }
  }

  updateVehicleLights(input, state) {
    const braking = input.actions.brake || input.actions.handbrake || (input.actions.backward && this.controller.localSpeed > 1);
    const reversing = input.actions.backward && this.controller.localSpeed < -0.5;
    // The tail lamps come on with the headlights, and show the brakes whether or not the headlights are on.
    for (const [name, material] of Object.entries(this.lampMaterials || {})) {
      const lamp = LAMP_MATERIALS[name];
      let brightness = this.headlightsOn ? lamp.brightness : LAMP_OFF_BRIGHTNESS;
      if (name === 'flush_red_tail_lamp' && braking) brightness = TAIL_LAMP_BRAKING_BRIGHTNESS;
      material.color.copy(lamp.colour).multiplyScalar(brightness);
    }
    this.headlightBeam.intensity = this.headlightsOn ? HEADLIGHT_BEAM.strength : 0;
    for (const light of this.brakeLights) {
      light.intensity = braking ? 2.2 : state.burnout ? 1.1 : 0.35;
      light.distance = braking ? 10 : 6;
    }
    for (const light of this.reverseLights) {
      light.intensity = reversing ? 1.4 : 0;
    }
    for (const light of this.boostLights) {
      light.intensity = state.boost ? 2.4 : state.wheelie ? 0.8 : 0;
    }
    this.writeVisibleLightGlows({
      braking,
      reversing,
      boost: state.boost,
      wheelie: state.wheelie,
      burnout: state.burnout
    });
  }

  toggleHeadlights() {
    this.headlightsOn = !this.headlightsOn;
    this.audio?.click?.(this.headlightsOn ? 620 : 420);
    return this.headlightsOn;
  }

  writeVisibleLightGlows({ braking, reversing, boost, wheelie, burnout }) {
    if (!this.lightGlowMesh) return;
    const now = performance.now() * 0.001;
    const pulse = 1 + Math.sin(now * 18) * 0.08;
    const scaleByType = {
      headlight: this.headlightsOn ? 1 : 0,
      brake: braking ? 1 : burnout ? 0.56 : this.headlightsOn ? 0.34 : 0,
      reverse: reversing ? 1 : 0,
      boost: boost ? 1.18 * pulse : wheelie ? 0.62 * pulse : 0
    };

    this.lightGlowSpecs.forEach((spec, index) => {
      this.writeLightInstance(this.lightGlowMesh, index, spec, scaleByType[spec.type] || 0);
    });
    this.lightGlowMesh.instanceMatrix.needsUpdate = true;
  }

  writeLightInstance(mesh, index, spec, amount) {
    const visibleScale = Math.max(0.001, amount);
    const position = spec.position;
    this.lightDummy.position.set(position[0], position[1], position[2]);
    this.lightDummy.rotation.set(spec.rotationX || 0, spec.rotationY || 0, spec.rotationZ || 0);
    this.lightDummy.scale.set(
      spec.scale[0] * visibleScale,
      spec.scale[1] * visibleScale,
      spec.scale[2] * visibleScale
    );
    this.lightDummy.updateMatrix();
    mesh.setMatrixAt(index, this.lightDummy.matrix);
  }

  spawnTrail(boosting, drifting = false, surface = this.surface) {
    const currentSurface = normalizeSurface(surface);
    const rear = new THREE.Vector3(0, 0.2, -2.6).applyQuaternion(this.group.quaternion).add(this.group.position);
    const spawned = this.spawnEffect('trail', {
      position: new THREE.Vector3(
        rear.x + (Math.random() - 0.5) * 0.7,
        Math.max(0.25, rear.y),
        rear.z + (Math.random() - 0.5) * 0.7
      ),
      velocity: new THREE.Vector3((Math.random() - 0.5) * 0.28, 0.16 + Math.random() * 0.18, (Math.random() - 0.5) * 0.28),
      quaternion: this.group.quaternion,
      scale: boosting ? 1.42 : drifting ? 1.18 : 0.94,
      stretch: boosting ? [1.2, 1.2, 1.8] : [1, 1, 1],
      growth: boosting ? 1.2 : 0.9,
      life: boosting ? 0.46 : drifting ? 0.38 : 0.28,
      color: boosting ? 0xff9a4c : drifting ? (currentSurface.skidColor ?? 0xcfd4cf) : (currentSurface.dustColor ?? 0x6f6250)
    });
    if (spawned) {
      this.recordSurfaceEffect('surfaceTrail', currentSurface);
      this.emitSurfaceTrailMist(currentSurface, boosting, drifting);
    }
  }

  emitSurfaceTrailMist(surface, boosting, drifting) {
    const surfaceId = getSurfaceEffectId(surface);
    if (boosting || drifting || !SOFT_SURFACES.has(surfaceId)) return;
    this.surfaceTrailDustCounter[surfaceId] = (this.surfaceTrailDustCounter[surfaceId] || 0) + 1;
    const cadence = surfaceId === 'shore' ? 6 : surfaceId === 'sand' ? 10 : surfaceId === 'dirt-road' ? 8 : 14;
    if (this.surfaceTrailDustCounter[surfaceId] % cadence === 0) {
      this.spawnRearSmoke(false, surface, surfaceId === 'shore' ? 0.52 : 0.48, 'surface');
    }
  }

  spawnRearSmoke(burnout = false, surface = this.surface, intensity = 1, source = burnout ? 'burnout' : 'wheelie') {
    const currentSurface = normalizeSurface(surface);
    const smokeColor = burnout
      ? mixHex(currentSurface.dustColor ?? 0xded8cb, 0xded8cb, 0.58)
      : mixHex(currentSurface.dustColor ?? 0xc9c2b5, 0xc9c2b5, 0.42);
    const rearOffsets = [-0.88, 0.88];
    for (const side of rearOffsets) {
      const local = new THREE.Vector3(side, -0.42, -1.78);
      const position = local.applyQuaternion(this.group.quaternion).add(this.group.position);
      const spawned = this.spawnEffect('smoke', {
        position: new THREE.Vector3(
          position.x + (Math.random() - 0.5) * 0.36,
          Math.max(0.2, position.y),
          position.z + (Math.random() - 0.5) * 0.36
        ),
        velocity: new THREE.Vector3((Math.random() - 0.5) * 0.38, 0.22 + Math.random() * 0.22, (Math.random() - 0.5) * 0.38),
        quaternion: this.group.quaternion,
        scale: (burnout ? 1.25 : 0.92) * intensity,
        stretch: [1, 1, 1],
        growth: burnout ? 1.75 : 1.25,
        gravity: 0.18,
        life: (burnout ? 0.72 : 0.42) * THREE.MathUtils.lerp(0.82, 1, intensity),
        color: smokeColor
      });
      if (spawned) {
        this.recordSurfaceEffect('surfaceSmoke', currentSurface);
        if (burnout || source === 'burnout') {
          this.effectTotals.burnoutSmoke += 1;
        } else if (source === 'surface') {
          this.effectTotals.surfaceDustSmoke += 1;
        } else {
          this.effectTotals.wheelieSmoke += 1;
        }
      }
    }
  }

  spawnBoostFlame() {
    for (const side of [-0.48, 0.48]) {
      const local = new THREE.Vector3(side, -0.35, -2.74);
      const position = local.applyQuaternion(this.group.quaternion).add(this.group.position);
      const quaternion = this.group.quaternion.clone();
      quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
      this.spawnEffect('boost', {
        position,
        velocity: new THREE.Vector3((Math.random() - 0.5) * 0.12, 0.06, (Math.random() - 0.5) * 0.12),
        quaternion,
        scale: 1.0,
        stretch: [1, 1.28, 1],
        growth: 2.3,
        life: 0.18,
        color: 0xff9a4c
      });
    }
  }

  spawnLandingDust(intensity, surface = this.surface) {
    const currentSurface = normalizeSurface(surface);
    const count = Math.min(8, Math.max(3, Math.round(3 + intensity * 4)));
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.25;
      const radius = 0.55 + Math.random() * 1.2;
      const spawned = this.spawnEffect('smoke', {
        position: new THREE.Vector3(
          this.group.position.x + Math.cos(angle) * radius,
          Math.max(0.22, this.group.position.y - 0.72),
          this.group.position.z + Math.sin(angle) * radius
        ),
        velocity: new THREE.Vector3(
          Math.cos(angle) * (0.34 + intensity * 0.24),
          0.18 + Math.random() * 0.22,
          Math.sin(angle) * (0.34 + intensity * 0.24)
        ),
        quaternion: this.group.quaternion,
        scale: 0.8 + intensity * 0.45 + Math.random() * 0.35,
        stretch: [1, 0.75, 1],
        growth: 1.1,
        gravity: 0.12,
        life: 0.34 + intensity * 0.16,
        color: currentSurface.dustColor ?? 0xd4c8b6
      });
      if (spawned) {
        this.effectTotals.landingDust += 1;
        this.recordSurfaceEffect('surfaceSmoke', currentSurface);
      }
    }
  }

  updateTrails(dt) {
    this.updateEffectPools(dt);
  }

  spawnEffect(poolName, options) {
    const pool = this.effectPools[poolName];
    if (!pool) return false;
    const index = pool.cursor;
    pool.cursor = (pool.cursor + 1) % pool.items.length;
    const item = pool.items[index];
    item.active = true;
    item.life = options.life;
    item.maxLife = options.life;
    item.position.copy(options.position);
    item.velocity.copy(options.velocity || new THREE.Vector3());
    if (options.quaternion) {
      item.quaternion.copy(options.quaternion);
    } else {
      item.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), options.rotationY || 0);
    }
    item.scale = options.scale ?? 1;
    item.stretch.set(...(options.stretch || [1, 1, 1]));
    item.growth = options.growth || 0;
    item.gravity = options.gravity || 0;
    item.fadeScale = options.fadeScale !== false;
    pool.mesh.setColorAt(index, this.effectColor.setHex(options.color || 0xffffff));
    if (pool.mesh.instanceColor) pool.mesh.instanceColor.needsUpdate = true;
    this.effectTotals[poolName] += 1;
    return true;
  }

  updateEffectPools(dt) {
    for (const pool of Object.values(this.effectPools)) {
      let activeCount = 0;
      let lastActive = -1;
      for (let index = 0; index < pool.items.length; index += 1) {
        const item = pool.items[index];
        if (!item.active) continue;
        item.life -= dt;
        if (item.life <= 0) {
          item.active = false;
          this.hideEffectInstance(pool.mesh, index);
          continue;
        }

        item.position.addScaledVector(item.velocity, dt);
        if (item.gravity) item.velocity.y -= item.gravity * dt;
        item.scale *= 1 + item.growth * dt;
        const fade = item.fadeScale ? THREE.MathUtils.clamp(item.life / item.maxLife, 0.04, 1) : 1;
        this.effectDummy.position.copy(item.position);
        this.effectDummy.quaternion.copy(item.quaternion);
        this.effectDummy.scale.set(
          item.stretch.x * item.scale * fade,
          item.stretch.y * item.scale * fade,
          item.stretch.z * item.scale * fade
        );
        this.effectDummy.updateMatrix();
        pool.mesh.setMatrixAt(index, this.effectDummy.matrix);
        activeCount += 1;
        lastActive = index;
      }
      pool.activeCount = activeCount;
      // Only the particles up to the last live one are drawn, so an idle pool costs nothing.
      pool.mesh.count = lastActive + 1;
      pool.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  hideEffectInstance(mesh, index) {
    this.effectDummy.position.set(0, -1000, 0);
    this.effectDummy.rotation.set(0, 0, 0);
    this.effectDummy.scale.set(0, 0, 0);
    this.effectDummy.updateMatrix();
    mesh.setMatrixAt(index, this.effectDummy.matrix);
  }

  recordSurfaceEffect(counterName, surface) {
    const id = getSurfaceEffectId(surface);
    this.effectTotals[counterName][id] = (this.effectTotals[counterName][id] || 0) + 1;
  }

  respawn(position, heading) {
    if (!position) {
      const pose = this.world.getRespawnPose('landing');
      position = pose.position;
      heading = pose.heading;
    }
    // A respawn is a jump, not a movement to draw the car along.
    this.poseBeforeStep.known = false;
    this.body.setTranslation({ x: position.x, y: position.y, z: position.z }, true);
    this.body.setRotation(yawQuaternion(heading), true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.controller?.resetTransientState();
    this.speed = 0;
    this.airborneTime = 0;
    this.wasAirborne = false;
    this.lastAirborneVerticalSpeed = 0;
    this.surfaceDustAccumulator = 0;
    this.handbrakeAudioCooldown = 0;
    this.surfaceAudioCooldown = 0;
    this.lastAudioState = {
      boost: false,
      burnout: false,
      wheelie: false,
      handbrake: false,
      surface: DEFAULT_SURFACE.id
    };
    this.surfaceTrailDustCounter = makeSurfaceCounter();
    this.lastLandingIntensity = 0;
    this.lastPosition.copy(position);
    this.syncModel();
  }

  get position() {
    const t = this.body.translation();
    return new THREE.Vector3(t.x, t.y, t.z);
  }

  get heading() {
    const q = this.body.rotation();
    const quaternion = new THREE.Quaternion(q.x, q.y, q.z, q.w);
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(quaternion);
    return Math.atan2(forward.x, forward.z);
  }
}

// Check exact names on the exported model before preparing materials or merging meshes.
// The prefix matches used to animate the wheels can include more objects than the required pivots.
function checkVehicleModelParts(model) {
  const missingPivots = new Set(WHEEL_VISUAL_SPECS.flatMap(({ rootName }) => [rootName, `WheelSpin${rootName}`]));
  const missingLamps = new Set(Object.keys(LAMP_MATERIALS));
  model.traverse((object) => {
    // The scene itself is renamed during installation, so its name cannot identify a wheel pivot.
    if (object !== model) missingPivots.delete(object.name);
    if (!object.isMesh) return;
    for (const material of [object.material].flat()) {
      missingLamps.delete(material?.name);
    }
  });

  const missing = [...missingPivots, ...missingLamps];
  if (missing.length) {
    throw new Error(`The car model sabre-turbo.glb is missing ${missing.join(', ')}. ` +
      'The model must be exported again from play-assets/source/blender/export_sabre_turbo.py with the names Vehicle.js expects.');
  }
}

function makeSurfaceCounter() {
  return Object.fromEntries(SURFACE_IDS.map((id) => [id, 0]));
}

function measureLocalBottomY(root) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const vertex = new THREE.Vector3();
  let minY = Infinity;
  root.traverse((object) => {
    if (!object.isMesh || !object.geometry?.attributes?.position) return;
    const positions = object.geometry.attributes.position;
    object.updateMatrixWorld(true);
    for (let index = 0; index < positions.count; index += 1) {
      vertex
        .set(positions.getX(index), positions.getY(index), positions.getZ(index))
        .applyMatrix4(object.matrixWorld)
        .applyMatrix4(inverse);
      minY = Math.min(minY, vertex.y);
    }
  });
  return Number.isFinite(minY) ? minY : -0.34;
}

function normalizeSurface(surface) {
  return surface ? { ...DEFAULT_SURFACE, ...surface } : DEFAULT_SURFACE;
}

function getSurfaceAudioId(surface) {
  if (!surface) return 'road';
  return surface.audioId || surface.id || 'road';
}

function getSurfaceEffectId(surface) {
  if (!surface) return 'road';
  return surface.effectId || surface.audioId || surface.id || 'road';
}

function mixHex(a, b, t) {
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const mix = (from, to) => Math.round(from + (to - from) * t);
  return (mix(ar, br) << 16) | (mix(ag, bg) << 8) | mix(ab, bb);
}

function yawQuaternion(heading) {
  const quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, heading, 0));
  return { x: quaternion.x, y: quaternion.y, z: quaternion.z, w: quaternion.w };
}

function shouldKeepVehicleMeshSeparate(object) {
  if (objectHasAncestorPrefix(object, 'WheelSpin') || objectHasAncestorPrefix(object, 'WheelFront')) return true;
  const materialName = Array.isArray(object.material)
    ? object.material.map((material) => material?.name || '').join(' ')
    : object.material?.name || '';
  const meshName = object.name || '';
  return isVehicleWindowGlassPane(meshName, materialName);
}

function isVehicleWindowGlassPane(meshName, materialName) {
  return /Glass_Attached(?:RearWindow|SideWindow|Windshield)|attached_.*(?:reflective|smoked|windshield).*glass/i.test(`${meshName} ${materialName}`);
}

function objectHasAncestorPrefix(object, prefix) {
  let current = object;
  while (current) {
    if ((current.name || '').startsWith(prefix)) return true;
    current = current.parent;
  }
  return false;
}

function applyBodyStance(model) {
  for (const child of model.children) {
    if (WHEEL_ROOT_NAMES.has(child.name)) continue;
    child.position.y += BODY_VISUAL_LIFT;
  }
  model.userData.bodyVisualLift = BODY_VISUAL_LIFT;
}

function mergeVehicleWheelAssemblies(model) {
  const wheelRoots = [];
  model.traverse((object) => {
    if ((object.name || '').startsWith('WheelSpin')) wheelRoots.push(object);
  });
  for (const wheelRoot of wheelRoots) {
    mergeStaticMeshesInGroup(wheelRoot, {
      namePrefix: `${wheelRoot.name}_batch`,
      shouldSkip: (object) => object.material?.transparent === true
    });
  }
}

function prepareVehicleMaterial(material, cache, objectName = '') {
  if (Array.isArray(material)) {
    return material.map((item) => prepareVehicleMaterial(item, cache, objectName));
  }
  if (!material) return material;
  const name = material.name || '';
  const isWindshield = objectName.includes('Windshield') && !objectName.includes('Reflection') && !objectName.includes('Wiper');
  const cacheKey = `${name}:${isWindshield ? 'windshield' : 'standard'}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  let next = material;
  if (name in LAMP_MATERIALS) {
    // A lamp is a surface brighter than white, so it glows through the bloom pass and is not dimmed by shade.
    next = new THREE.MeshBasicMaterial({ name, color: LAMP_MATERIALS[name].colour.clone().multiplyScalar(LAMP_MATERIALS[name].brightness) });
  } else if (name.includes('metallic_paint') || name.includes('cabin_paint')) {
    const isCabin = name.includes('cabin');
    next = new THREE.MeshPhysicalMaterial({
      name,
      color: isCabin ? 0xa52912 : 0xbf3514,
      metalness: isCabin ? 0.62 : 0.72,
      roughness: isCabin ? 0.33 : 0.27,
      clearcoat: 0.78,
      clearcoatRoughness: 0.2
    });
    addObjectSpacePaintGrain(next, isCabin);
  } else if (name.includes('reflective_glass') || name.includes('smoked') || name.includes('glass')) {
    next = isWindshield
      ? new THREE.MeshPhysicalMaterial({
          name,
          color: 0x182b31,
          metalness: 0.0,
          roughness: 0.045,
          clearcoat: 0.96,
          clearcoatRoughness: 0.04,
          transparent: false,
          opacity: 1,
          depthWrite: true,
          side: THREE.DoubleSide
        })
      : new THREE.MeshPhysicalMaterial({
          name,
          color: 0x29494f,
          metalness: 0.0,
          roughness: 0.06,
          clearcoat: 0.82,
          clearcoatRoughness: 0.06,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
          side: THREE.DoubleSide
        });
  }

  cache.set(cacheKey, next);
  return next;
}

function addObjectSpacePaintGrain(material, darker = false) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSabrePaintPosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSabrePaintPosition = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vSabrePaintPosition;
float sabreHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float sabreNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = sabreHash(i);
  float b = sabreHash(i + vec2(1.0, 0.0));
  float c = sabreHash(i + vec2(0.0, 1.0));
  float d = sabreHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float sabreFleck = sabreNoise(vSabrePaintPosition.xz * 21.0 + vSabrePaintPosition.yy * 5.0);
float sabreFine = sabreNoise(vSabrePaintPosition.xy * 58.0 + vSabrePaintPosition.zz * 4.0);
float sabreBrush = sin((vSabrePaintPosition.z + vSabrePaintPosition.y * 0.18) * 42.0) * 0.5 + 0.5;
float sabreShade = ${darker ? '0.995' : '1.02'} + sabreFleck * 0.045 + sabreFine * 0.018 + sabreBrush * 0.012;
diffuseColor.rgb *= sabreShade;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.20, 0.055), ${darker ? '0.08' : '0.14'});
diffuseColor.rgb += vec3(0.055, 0.018, 0.004) * sabreFine;`);
  };
  material.customProgramCacheKey = () => `sabre-object-paint-grain-${darker ? 'dark' : 'red'}`;
}
