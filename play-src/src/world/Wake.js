// ABOUTME: What the car does to the sea: a band of foam laid on the surface behind it, and drops thrown up by its wheels.
// ABOUTME: The foam is two thin lines that spread apart in a V and fade. The drops are small solid pieces that fly and fall.
import * as THREE from 'three';
import { WHEEL_OFFSETS } from '../physics/VehicleController.js';
import { EVENING } from './EveningLight.js';

// The car makes a wake in water between these depths: enough to cover the tyres' feet, not enough to cover the car.
const SHALLOWEST = 0.08;
const DEEPEST = 1.6;
// A car higher than this above the sea is in the air over it, not in it.
const HIGHEST_ABOVE_SEA = 1.3;

// The wake is a band laid in pieces this long, with a line of foam along each rim. It lasts this many seconds and
// grows from the car's width to the wider one, which is what opens the two lines into a V.
const FOAM_PIECES = 140;
const FOAM_PIECE_LENGTH = 0.6;
const FOAM_LIFE = 3.8;
const FOAM_HALF_WIDTH_NEW = 1.05;
const FOAM_HALF_WIDTH_OLD = 3.6;
const SLOWEST_FOR_FOAM = 1.5;

const DROPS = 520;
const DROP_GRAVITY = 15;
// How many times longer than wide a drop is.
const DROP_LENGTH = 3.2;
// Drops thrown by each wheel in the water, for every metre the car travels.
const DROPS_PER_METRE = 3.4;
// Drops thrown at once when the car drives into the water faster than this.
const ENTRY_SPEED = 7;
const ENTRY_DROPS = 56;

export class Wake {
  constructor(world) {
    this.world = world;
    this.nextPiece = 0;
    this.piecesLaid = 0;
    this.last = null;
    this.drops = [];
    this.nextDrop = 0;
    this.owed = [0, 0, 0, 0];
    this.wasInWater = false;
    this.dummy = new THREE.Object3D();
    this.right = new THREE.Vector3();
    this.forward = new THREE.Vector3();
    this.turn = new THREE.Quaternion();
    this.ahead = new THREE.Vector3();
  }

  build() {
    this.buildFoam();
    this.buildDrops();
  }

  buildFoam() {
    // Every piece has its own four corners, so writing one piece never disturbs its neighbours. A corner holds the
    // middle of the band at that end, which way is across, which edge it is, and when that end was laid.
    const corners = FOAM_PIECES * 4;
    const geometry = new THREE.BufferGeometry();
    this.middle = new THREE.BufferAttribute(new Float32Array(corners * 3), 3);
    this.across = new THREE.BufferAttribute(new Float32Array(corners * 3), 3);
    this.laid = new THREE.BufferAttribute(new Float32Array(corners).fill(-1000), 1);
    for (const attribute of [this.middle, this.across, this.laid]) attribute.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', this.middle);
    geometry.setAttribute('across', this.across);
    geometry.setAttribute('laid', this.laid);
    const index = [];
    for (let piece = 0; piece < FOAM_PIECES; piece += 1) {
      const first = piece * 4;
      index.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
    }
    geometry.setIndex(index);

    this.foamMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: {
        time: { value: 0 },
        life: { value: FOAM_LIFE },
        halfWidthNew: { value: FOAM_HALF_WIDTH_NEW },
        halfWidthOld: { value: FOAM_HALF_WIDTH_OLD },
        foam: { value: EVENING.seaFoam.clone() }
      },
      vertexShader: `
        attribute vec3 across;
        attribute float laid;
        uniform float time;
        uniform float life;
        uniform float halfWidthNew;
        uniform float halfWidthOld;
        varying float vAge;
        varying float vEdge;
        varying float vHalfWidth;
        varying vec2 vPlace;
        void main() {
          vAge = (time - laid) / life;
          vEdge = across.y;
          // The band spreads fast at first and then slows, the way a wake does.
          float halfWidth = mix(halfWidthNew, halfWidthOld, sqrt(clamp(vAge, 0.0, 1.0)));
          vHalfWidth = halfWidth;
          vec3 place = position + vec3(across.x, 0.0, across.z) * across.y * halfWidth;
          vPlace = place.xz;
          gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 foam;
        varying float vAge;
        varying float vEdge;
        varying float vHalfWidth;
        varying vec2 vPlace;

        float hash(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }

        void main() {
          if (vAge > 1.0) discard;
          // How far in from the rim of the band this point is, in metres, so the line of foam along each rim keeps
          // the same thickness while the band widens.
          float fromRim = (1.0 - abs(vEdge)) * vHalfWidth;
          // The line wanders a little more as it ages, like foam drifting, so it is never ruler straight.
          fromRim += (noise(vPlace * 0.55) - 0.5) * 0.9 * smoothstep(0.03, 0.5, vAge);
          float thickness = 0.1 + vAge * 0.16;
          float line = smoothstep(-0.02, 0.06, fromRim) * (1.0 - smoothstep(thickness, thickness + 0.16, fromRim));
          // The line is whole when new and breaks into dashes as it ages. The pattern is fixed to the water, so
          // the foam stays where it was laid.
          float patches = noise(vPlace * 0.9) * 0.6 + noise(vPlace * 3.1) * 0.4;
          line *= smoothstep(vAge * 0.8 - 0.25, vAge * 0.8, patches);
          // The newest stretch fades in, so the lines begin softly behind the car and not as a cut end beside it.
          float amount = line * 0.9 * smoothstep(0.0, 0.07, vAge) * (1.0 - smoothstep(0.35, 1.0, vAge));
          gl_FragColor = vec4(foam, amount);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    this.foamMesh = new THREE.Mesh(geometry, this.foamMaterial);
    this.foamMesh.name = 'sea_wake';
    this.foamMesh.frustumCulled = false;
    this.foamMesh.renderOrder = 3;
    this.world.scene.add(this.foamMesh);
  }

  buildDrops() {
    this.dropMesh = new THREE.InstancedMesh(
      // A thin shard, long along z, so a drop shows which way it is flying.
      new THREE.OctahedronGeometry(1, 0).scale(1, 1, DROP_LENGTH),
      new THREE.MeshBasicMaterial({ color: EVENING.seaFoam.clone().lerp(EVENING.seaShallow, 0.18) }),
      DROPS
    );
    this.dropMesh.name = 'sea_spray';
    this.dropMesh.frustumCulled = false;
    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    for (let index = 0; index < DROPS; index += 1) {
      this.drops.push({ life: 0, span: 1, size: 0, position: new THREE.Vector3(), velocity: new THREE.Vector3() });
      this.dropMesh.setMatrixAt(index, this.dummy.matrix);
    }
    this.dropMesh.count = 0;
    this.world.scene.add(this.dropMesh);
  }

  update(dt, elapsed, vehicle) {
    this.foamMaterial.uniforms.time.value = elapsed;
    if (vehicle?.body) this.follow(dt, elapsed, vehicle);
    this.moveDrops(dt);
  }

  // Lays foam and throws drops for as long as the car is moving through water.
  follow(dt, elapsed, vehicle) {
    const island = this.world.island;
    const surface = island.waterY + 0.1;
    const place = vehicle.body.translation();
    const velocity = vehicle.body.linvel();
    const speed = Math.hypot(velocity.x, velocity.z);
    const depth = island.depthAt(place.x, place.z);
    const inWater = depth > SHALLOWEST && depth < DEEPEST && place.y - island.waterY < HIGHEST_ABOVE_SEA;

    if (!inWater || speed < SLOWEST_FOR_FOAM) {
      this.last = null;
      this.wasInWater = inWater;
      return;
    }

    const rotation = vehicle.body.rotation();
    this.turn.set(rotation.x, rotation.y, rotation.z, rotation.w);
    this.right.set(1, 0, 0).applyQuaternion(this.turn);
    this.forward.set(0, 0, 1).applyQuaternion(this.turn);

    if (!this.wasInWater && speed > ENTRY_SPEED) {
      // Driving in off the beach: one sheet of water thrown forward and out to both sides.
      for (let index = 0; index < ENTRY_DROPS; index += 1) {
        const side = Math.random() * 2 - 1;
        this.throwDrop(
          place.x + this.forward.x * 2.2 + this.right.x * side * 1.1, surface, place.z + this.forward.z * 2.2 + this.right.z * side * 1.1,
          velocity.x * 0.55 + this.right.x * side * speed * 0.22,
          2.5 + Math.random() * Math.min(6, speed * 0.3),
          velocity.z * 0.55 + this.right.z * side * speed * 0.22,
          0.035 + Math.random() * 0.04
        );
      }
    }
    this.wasInWater = true;

    // Foam: one more piece of the band each time the car has moved a piece's length.
    const acrossX = velocity.z / speed;
    const acrossZ = -velocity.x / speed;
    if (!this.last) {
      this.last = { x: place.x, z: place.z, acrossX, acrossZ, at: elapsed };
    } else if (Math.hypot(place.x - this.last.x, place.z - this.last.z) >= FOAM_PIECE_LENGTH) {
      const now = { x: place.x, z: place.z, acrossX, acrossZ, at: elapsed };
      this.layFoam(this.last, now, surface);
      this.last = now;
    }

    // Drops: each wheel standing in water throws them up and outwards, more of them the faster the car goes.
    WHEEL_OFFSETS.forEach((wheel, index) => {
      const x = place.x + this.right.x * wheel.x + this.forward.x * wheel.z;
      const z = place.z + this.right.z * wheel.x + this.forward.z * wheel.z;
      if (island.depthAt(x, z) < 0.04) return;
      this.owed[index] += speed * dt * DROPS_PER_METRE * Math.min(1.5, 0.6 + depth);
      const outwards = Math.sign(wheel.x);
      while (this.owed[index] >= 1) {
        this.owed[index] -= 1;
        // Each drop keeps a different share of the car's speed and goes out sideways at its own rate, so a
        // wheel throws a fan and not a column.
        const carried = 0.15 + Math.random() * 0.45;
        const out = 0.5 + Math.random() * (1 + speed * 0.14);
        const scatter = 0.6 + speed * 0.05;
        this.throwDrop(
          x + (Math.random() - 0.5) * 0.5, surface, z + (Math.random() - 0.5) * 0.5,
          velocity.x * carried + this.right.x * outwards * out + (Math.random() - 0.5) * scatter,
          1 + Math.random() * (1 + speed * 0.2),
          velocity.z * carried + this.right.z * outwards * out + (Math.random() - 0.5) * scatter,
          0.028 + Math.random() * 0.03
        );
      }
    });
  }

  layFoam(from, to, surface) {
    const first = this.nextPiece * 4;
    this.nextPiece = (this.nextPiece + 1) % FOAM_PIECES;
    this.piecesLaid += 1;
    [from, from, to, to].forEach((end, corner) => {
      const edge = corner % 2 === 0 ? -1 : 1;
      this.middle.setXYZ(first + corner, end.x, surface, end.z);
      this.across.setXYZ(first + corner, end.acrossX, edge, end.acrossZ);
      this.laid.setX(first + corner, end.at);
    });
    this.middle.needsUpdate = true;
    this.across.needsUpdate = true;
    this.laid.needsUpdate = true;
  }

  throwDrop(x, y, z, velocityX, velocityY, velocityZ, size) {
    const drop = this.drops[this.nextDrop];
    this.nextDrop = (this.nextDrop + 1) % DROPS;
    drop.position.set(x, y, z);
    drop.velocity.set(velocityX, velocityY, velocityZ);
    drop.size = size;
    // Long enough to rise and fall back to the surface.
    drop.span = (2 * velocityY) / DROP_GRAVITY + 0.05;
    drop.life = drop.span;
  }

  moveDrops(dt) {
    let changed = false;
    let lastFlying = -1;
    this.drops.forEach((drop, index) => {
      if (drop.life <= 0) return;
      drop.life -= dt;
      drop.velocity.y -= DROP_GRAVITY * dt;
      drop.position.addScaledVector(drop.velocity, dt);
      // A drop is whole on the way up and thins out as it falls back.
      const left = Math.max(0, drop.life / drop.span);
      this.dummy.position.copy(drop.position);
      this.dummy.lookAt(this.ahead.copy(drop.position).add(drop.velocity));
      this.dummy.scale.setScalar(drop.life > 0 ? drop.size * Math.min(1, left * 2.2) : 0);
      this.dummy.updateMatrix();
      this.dropMesh.setMatrixAt(index, this.dummy.matrix);
      changed = true;
      if (drop.life > 0) lastFlying = index;
    });
    if (changed) this.dropMesh.instanceMatrix.needsUpdate = true;
    // Only the drops up to the last one in the air are drawn, so a dry car costs nothing.
    this.dropMesh.count = lastFlying + 1;
  }
}
