// ABOUTME: Gives the browser check control of the driving clock, inputs, car placement and drawing.
// ABOUTME: Supplies readings from the running game without making the trials depend on its internal systems.

const r3 = (value) => Math.round(value * 1000) / 1000;

export class TestControls {
  #game;
  #draw;
  #respawns = 0;

  frame = 0;

  constructor(game) {
    this.#game = game;
  }

  ready() {
    const { world, vehicle, renderer } = this.#game;
    return Boolean(world && vehicle && renderer);
  }

  carModelName() {
    const first = this.#game.vehicle.modelRoot.children[0];
    return first ? first.name || '(an unnamed box)' : false;
  }

  startDriving() {
    this.#game.startDriving();
  }

  freeze() {
    const { renderer, rendererSystem, ticker, physics, vehicle } = this.#game;
    renderer.setAnimationLoop(null);
    this.#draw = rendererSystem.render.bind(rendererSystem);
    rendererSystem.render = () => {};
    ticker.last = 0;
    physics.accumulator = 0;
    this.frame = 0;
    this.startDriving();

    // Count the car's own recoveries as well as respawns requested by the driver.
    this.#respawns = 0;
    const respawn = vehicle.respawn.bind(vehicle);
    vehicle.respawn = (...values) => {
      this.#respawns += 1;
      return respawn(...values);
    };
  }

  step(count, each) {
    const game = this.#game;
    for (let index = 0; index < count; index += 1) {
      this.frame += 1;
      // Rewind before every frame. Counting time upward makes frame lengths differ by rounding,
      // which can put a physics step on a different frame.
      game.ticker.last = 0;
      game.loop(1000 / 60);
      if (each && each(index) === false) return index + 1;
    }
    return count;
  }

  hold(names, { clearPresses = false } = {}) {
    const { input } = this.#game;
    for (const name of Object.keys(input.actions)) input.actions[name] = names.includes(name);
    if (clearPresses) input.pressed.clear();
  }

  press(name) {
    this.#game.input.pressed.add(name);
  }

  // The browser timing trial touches only forward. The keyboard trial reads what the input handlers wrote.
  get forward() {
    return this.#game.input.actions.forward;
  }

  set forward(value) {
    this.#game.input.actions.forward = value;
  }

  respawnCar(position, heading) {
    this.#game.vehicle.respawn(position, heading);
  }

  placeCar({ stop, position, heading }) {
    const game = this.#game;
    if (stop !== undefined) game.respawn(stop);
    else this.respawnCar(position, heading);

    // A respawn stops the body but leaves the steering and throttle where the driver had them.
    game.vehicle.controller.steering = 0;
    game.vehicle.controller.throttle = 0;
    game.physics.accumulator = 0;
  }

  // Steering decisions, slide angles and pad bounds need the full precision of the physics readings.
  get carPosition() {
    return this.#game.vehicle.position;
  }

  get carVelocity() {
    return this.#game.vehicle.body.linvel();
  }

  get heading() {
    return this.#game.vehicle.heading;
  }

  get carGroup() {
    return this.#game.vehicle.group;
  }

  get headlightStrength() {
    return this.#game.vehicle.headlightBeam.intensity;
  }

  carState() {
    const { vehicle } = this.#game;
    const p = vehicle.body.translation();
    const v = vehicle.body.linvel();
    const q = vehicle.body.rotation();
    const drive = vehicle.controller.driveState || {};
    return {
      x: r3(p.x), y: r3(p.y), z: r3(p.z),
      speed: r3(Math.hypot(v.x, v.z)),
      rise: r3(v.y),
      heading: r3(vehicle.heading),
      // The height of the car's forward direction: above zero means the nose is up.
      nose: r3(2 * (q.y * q.z - q.w * q.x)),
      wheels: vehicle.controller.groundedWheels,
      burnout: Boolean(drive.burnout),
      wheelie: Boolean(drive.wheelie),
      boost: Boolean(drive.boost)
    };
  }

  wheelState(index) {
    const wheels = this.#game.vehicle.controller.controller;
    return {
      sideImpulse: wheels.wheelSideImpulse(index),
      contact: wheels.wheelIsInContact(index)
    };
  }

  heightAt(x, z) {
    return this.#game.world.island.heightAt(x, z);
  }

  depthAt(x, z) {
    return this.#game.world.island.depthAt(x, z);
  }

  roadPoseNear(x, z, heading, reach) {
    return this.#game.world.island.roadPoseNear(x, z, heading, reach);
  }

  roadLines() {
    return this.#game.world.island.roads.map(({ points }) => points.slice());
  }

  stopPlaces() {
    const { stops } = this.#game.world;
    return [...stops.places.keys()].map((id) => {
      const { middle, front } = stops.placeOf(id);
      return { id, middle: middle.clone(), front: front.clone() };
    });
  }

  lamps() {
    const { world, vehicle } = this.#game;
    // The foot stays put. Read the post itself at the instant the trial asks, even after it falls.
    return world.lamps.lamps.map((lamp) => ({
      x: lamp.x,
      z: lamp.z,
      get standing() { return lamp.standing; },
      get position() { return lamp.body.translation(); },
      get velocity() { return lamp.body.linvel(); },
      get weightAgainstCar() { return lamp.body.mass() / vehicle.body.mass(); }
    }));
  }

  clearSpray() {
    for (const drop of this.#game.world.wake.drops) drop.life = 0;
  }

  get wakePieces() {
    return this.#game.world.wake.piecesLaid;
  }

  get dropsFlying() {
    return this.#game.world.wake.drops.filter((drop) => drop.life > 0).length;
  }

  setCircuitActive(active) {
    this.#game.world.circuit.active = active;
  }

  startCircuit() {
    this.#respawns = 0;
    this.#game.startCircuit();
    return this.#game.world.checkpoints.map(({ x, z }) => ({ x, z }));
  }

  circuitState() {
    const { finishedCount, checkpoint, lastLap } = this.#game.world.circuit;
    return { finishedCount, checkpoint, lastLap, respawns: this.#respawns };
  }

  get onRoad() {
    return this.#game.world.surfaceState?.onRoad;
  }

  surfaceAt(x, z) {
    const surface = this.#game.world.getSurfaceInfo({ x, z });
    return surface && { ...surface };
  }

  saveSurfaceState() {
    // Looking up a road writes the surface state even if the pad cannot use that road.
    const { world } = this.#game;
    const state = world.surfaceState;
    return () => { world.surfaceState = state; };
  }

  holdSurface(surface, depth) {
    const { world } = this.#game;
    const { island } = world;
    // A lookup can come from the prototype or be an override on this instance. Undo either case
    // without leaving a copy of a prototype method on the instance.
    const surfaceLookup = Object.getOwnPropertyDescriptor(world, 'getSurfaceInfo');
    const depthLookup = Object.getOwnPropertyDescriptor(island, 'depthAt');
    world.getSurfaceInfo = () => surface;
    island.depthAt = () => depth;
    return () => {
      if (surfaceLookup) Object.defineProperty(world, 'getSurfaceInfo', surfaceLookup);
      else delete world.getSurfaceInfo;
      if (depthLookup) Object.defineProperty(island, 'depthAt', depthLookup);
      else delete island.depthAt;
    };
  }

  addGround({ position, halfSize, heading, friction, restitution }) {
    const { world, RAPIER } = this.#game.physics;
    // The temporary box must not enter the island's list of colliders to audit.
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()
      .setTranslation(...position)
      .setRotation({ x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) }));
    const remove = () => world.removeRigidBody(body);
    try {
      world.createCollider(RAPIER.ColliderDesc.cuboid(...halfSize)
        .setFriction(friction).setRestitution(restitution), body);
    } catch (error) {
      remove();
      throw error;
    }
    return remove;
  }

  zones() {
    return this.#game.world.zones.map(({ id, achievement, position, radius }) => ({
      id, achievement, position: { x: position.x, z: position.z }, radius
    }));
  }

  stopForArrival(index) {
    const { world } = this.#game;
    const zone = world.zones[index];
    const { position, heading } = world.getRespawnPose(zone.id);
    return {
      name: zone.name,
      hrefs: (zone.actions || []).map((action) => action.href),
      respawn: { x: position.x, z: position.z, heading }
    };
  }

  get activeStopId() {
    return this.#game.activeZone?.id ?? null;
  }

  openStop(index) {
    const { world, ui } = this.#game;
    ui.openZone(world.zones[index]);
  }

  closePanel() {
    this.#game.ui.closePanel();
  }

  summonPotato() {
    this.#game.summonPotato();
  }

  // The farm as a visitor finds it: where each summoned potato is, what is written on the sign, and a number that
  // changes whenever the sign's picture does.
  potatoFarm() {
    const farm = this.#game.world.potatoFarm;
    const pixels = farm.canvas.getContext('2d').getImageData(0, 0, farm.canvas.width, farm.canvas.height).data;
    let picture = 0;
    for (let index = 0; index < pixels.length; index += 4) picture = (picture * 31 + pixels[index] + pixels[index + 1] * 3 + pixels[index + 2] * 7) >>> 0;
    return {
      potatoes: farm.potatoes.filter((potato) => potato.out).map(({ mesh, body }) => ({ y: body.translation().y, inScene: Boolean(mesh.parent) && mesh.visible })),
      sign: farm.written && { ...farm.written, lines: [...farm.written.lines] },
      picture
    };
  }

  // Stands in for the site's counter, which a test must never reach. Returns the way back.
  holdSharedPotatoCount(count) {
    const farm = this.#game.world.potatoFarm;
    const before = farm.sharedCount;
    farm.sharedCount = count;
    farm.write();
    return () => {
      farm.sharedCount = before;
      farm.write();
    };
  }

  // What the game could not read from the CV and projects pages, in words. Empty when it found everything.
  contentProblems() {
    return [...this.#game.content.problems];
  }

  achievements() {
    const { achievements } = this.#game.ui;
    return {
      defined: achievements.definitions.map((item) => item.id),
      unlocked: [...achievements.unlocked]
    };
  }

  presentationPose(id) {
    const pose = this.#game.world.getPresentationPose(id);
    return { from: pose.position.toArray(), at: pose.target.toArray(), fov: pose.fov };
  }

  colliders() {
    return this.#game.physics.getColliderDebugData();
  }

  get quality() {
    return this.#game.world.landscapeQuality;
  }

  get scene() {
    return this.#game.scene;
  }

  get camera() {
    return this.#game.camera;
  }

  get renderer() {
    return this.#game.renderer;
  }

  get canvas() {
    return this.renderer.domElement;
  }

  aim(pose) {
    const camera = this.camera;
    camera.position.set(pose.from[0], pose.from[1], pose.from[2]);
    camera.fov = pose.fov || 50;
    camera.updateProjectionMatrix();
    camera.lookAt(pose.at[0], pose.at[1], pose.at[2]);
    camera.updateMatrixWorld(true);
  }

  render({ count = false } = {}) {
    if (count) {
      // Bloom draws several passes. Reset once before the whole picture, not before each pass.
      this.renderer.info.autoReset = false;
      this.renderer.info.reset();
    }
    if (this.#draw) this.#draw();
    else this.#game.rendererSystem.render();
  }

  get renderStats() {
    const { calls, triangles } = this.renderer.info.render;
    return { calls, triangles };
  }
}
