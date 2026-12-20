// ABOUTME: The Potato Farm's moving parts: the loose potatoes a summon throws out, and the number written on its sign.
// ABOUTME: The farm is modelled in Blender; this finds the sign's face and the spout there by the names the model gives.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { applyEveningShading } from './EveningLight.js';

// A summoned potato lasts this long, in seconds, and shrinks away over the last part of it.
const POTATO_LIFE = 6;
const POTATO_FADE = 0.6;
// The farm owns this many potatoes, made once and used in turn. When all are out, the next summon takes back the one
// that has been out longest, so a held key cannot fill the farm or the physics.
const POTATO_POOL = 24;
const POTATO_SIZE = [0.5, 0.36, 0.38];
// A potato weighs little beside the car, which is about 21, so the car scatters them and is not stopped.
const POTATO_WEIGHT = 0.3;
const SIGN_PIXELS = [512, 256];
// Board and ink are kept below white, so the sign reads as paint in the evening light and not as a lamp.
const SIGN_BOARD = '#c9b383';
const SIGN_INK = '#3a2815';

export class PotatoFarm {
  constructor(world) {
    this.world = world;
    // Every potato the farm owns: { mesh, body, out, age }. A potato that is not out is hidden and takes no part in the
    // physics.
    this.potatoes = [];
    this.nextPotato = 0;
    // Summons made on this visit, and everyone's summons ever as the site's counter last gave them. The counter is
    // unknown until it answers, and stays unknown where visits are not counted, such as a copy run on a laptop.
    this.visitCount = 0;
    this.sharedCount = null;
    // What is written on the sign at this moment: set when it is drawn, never before.
    this.written = null;
  }

  build() {
    const face = this.world.stops.markOf('potato', 'counter');
    this.spout = this.world.stops.markOf('potato', 'spout');
    this.group = new THREE.Group();
    this.group.name = 'potato_farm';

    this.canvas = document.createElement('canvas');
    [this.canvas.width, this.canvas.height] = SIGN_PIXELS;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(face.width, face.height), new THREE.MeshBasicMaterial({ name: 'potato_counter', map: this.texture }));
    sign.name = 'potato_counter';
    sign.position.copy(face.position);
    sign.rotation.y = face.turn;
    this.group.add(sign);

    // One potato: a lumpy block with a smaller lump at one end, in the farm's own potato colour. Each is a real loose
    // body, so it bounces off the ground and the fence and the car can knock it about.
    const shape = mergeGeometries([
      new THREE.BoxGeometry(...POTATO_SIZE),
      new THREE.BoxGeometry(0.22, 0.26, 0.3).translate(0.3, -0.03, 0.02),
      new THREE.BoxGeometry(0.3, 0.1, 0.26).translate(-0.05, 0.2, 0)
    ]);
    const material = applyEveningShading(new THREE.MeshLambertMaterial({ name: 'summoned_potato', color: 0xa9743c }));
    for (let index = 0; index < POTATO_POOL; index += 1) {
      const mesh = new THREE.Mesh(shape, material);
      mesh.name = 'summoned_potato';
      mesh.castShadow = true;
      mesh.visible = false;
      this.group.add(mesh);
      const body = this.world.physics.createLooseBox(POTATO_SIZE, mesh, { weight: POTATO_WEIGHT, friction: 0.7, restitution: 0.45 });
      this.potatoes.push({ mesh, body, out: false, age: 0 });
    }

    this.world.scene.add(this.group);
    this.write();
  }

  // The number the sign should show: everyone's, once the site's counter has answered; this visit's until then.
  get count() {
    return Number.isFinite(this.sharedCount) ? this.sharedCount : this.visitCount;
  }

  // Takes the site's counter's answer. The sign never counts down: an answer that is behind what the sign already
  // shows, because a summon was counted here before the site heard of it, is left for a later one to catch up.
  showShared(count) {
    if (!Number.isFinite(count)) return;
    if (Number.isFinite(this.sharedCount) && count < this.sharedCount) return;
    this.sharedCount = count;
    this.write();
  }

  // One summon: a potato out of the top of the big one, and one more on the sign at once, before the site's counter
  // has answered.
  pop() {
    this.visitCount += 1;
    if (Number.isFinite(this.sharedCount)) this.sharedCount += 1;
    this.spawn();
    this.write();
  }

  // Brings out the next potato in turn, the one that has been out longest if all of them are, and throws it up and a
  // little way off in a direction of its own.
  spawn() {
    const potato = this.potatoes[this.nextPotato];
    this.nextPotato = (this.nextPotato + 1) % this.potatoes.length;
    const { body, mesh } = potato;
    const { x, y, z } = this.spout.position;
    body.setEnabled(true);
    body.setTranslation({ x, y, z }, true);
    body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    // The potato is given its speed and spin outright. A push would do nothing here: the physics counts a body that
    // has just been brought out as weightless until its first step, and a push on a weightless body moves nothing.
    const way = Math.random() * Math.PI * 2;
    const along = 1.6 + Math.random() * 2.2;
    body.setLinvel({ x: Math.sin(way) * along, y: 7 + Math.random() * 2.5, z: Math.cos(way) * along }, true);
    body.setAngvel({ x: (Math.random() - 0.5) * 12, y: (Math.random() - 0.5) * 12, z: (Math.random() - 0.5) * 12 }, true);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(1);
    mesh.visible = true;
    potato.out = true;
    potato.age = 0;
  }

  putAway(potato) {
    potato.body.setEnabled(false);
    potato.mesh.visible = false;
    potato.out = false;
  }

  update(dt) {
    for (const potato of this.potatoes) {
      if (!potato.out) continue;
      potato.age += dt;
      if (potato.age >= POTATO_LIFE) this.putAway(potato);
      else potato.mesh.scale.setScalar(Math.min(1, (POTATO_LIFE - potato.age) / POTATO_FADE));
    }
  }

  // Paints the sign. Everything a visitor reads on it is in the returned lines.
  write() {
    const shared = Number.isFinite(this.sharedCount);
    const lines = ['POTATOES GROWN', this.count.toLocaleString('en-US'), shared ? 'by everyone who stopped here' : 'on this visit'];
    const [width, height] = SIGN_PIXELS;
    const pen = this.canvas.getContext('2d');
    const family = getComputedStyle(document.body).fontFamily || 'sans-serif';
    pen.fillStyle = SIGN_BOARD;
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = SIGN_INK;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = `800 34px ${family}`;
    pen.fillText(lines[0], width / 2, 44, width - 40);
    pen.font = `900 118px ${family}`;
    pen.fillText(lines[1], width / 2, 134, width - 40);
    pen.font = `600 26px ${family}`;
    pen.fillText(lines[2], width / 2, 220, width - 40);
    this.texture.needsUpdate = true;
    this.written = { count: this.count, shared, lines };
  }
}
