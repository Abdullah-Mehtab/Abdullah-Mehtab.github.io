// ABOUTME: Wraps Rapier world creation, stepping, debug collider records, and visual syncing.
// ABOUTME: Keeps physics colliders auditable so invisible blockers can be found during verification.
import * as THREE from 'three';

export class PhysicsWorld {
  constructor(RAPIER) {
    this.RAPIER = RAPIER;
    this.world = new this.RAPIER.World({ x: 0, y: -18.5, z: 0 });
    this.accumulator = 0;
    this.fixedStep = 1 / 60;
    // How far the clock has run past the last physics step, as a share of one step. Anything drawn from the
    // physics is placed this far between the step before and the last one.
    this.sinceStep = 0;
    this.dynamicVisuals = [];
    this.staticColliders = [];
  }

  createFixedBox(position, size, options = {}) {
    const bodyDesc = this.RAPIER.RigidBodyDesc.fixed().setTranslation(position[0], position[1], position[2]);
    if (options.rotation) {
      bodyDesc.setRotation(toRapierQuaternion(options.rotation));
    }
    const body = this.world.createRigidBody(bodyDesc);
    const collider = this.RAPIER.ColliderDesc
      .cuboid(size[0] / 2, size[1] / 2, size[2] / 2)
      .setFriction(options.friction ?? 0.85)
      .setRestitution(options.restitution ?? 0.05);
    if (options.sensor) collider.setSensor(true);
    this.world.createCollider(collider, body);
    this.recordStaticCollider('box', position, {
      name: options.debugName || 'FixedBox',
      visualName: options.visualName || null,
      size,
      rotation: options.rotation || [0, 0, 0],
      sensor: Boolean(options.sensor)
    });
    return body;
  }

  // A post with an arm at its top, fixed in the ground until releasePost lets it go. Its origin is the middle of
  // its foot, so whatever is drawn for it can simply copy its position and rotation. The weights are in the same
  // units as the car's, which is about 21.
  createBreakawayPost(foot, yaw, post, arm, options = {}) {
    const bodyDesc = this.RAPIER.RigidBodyDesc.fixed()
      .setTranslation(foot[0], foot[1], foot[2])
      .setRotation(toRapierQuaternion([0, yaw, 0]))
      .setLinearDamping(0.15)
      .setAngularDamping(1.1)
      // A post is thinner than the distance a fast car covers in one step.
      .setCcdEnabled(true);
    const body = this.world.createRigidBody(bodyDesc);
    const shaft = this.RAPIER.ColliderDesc
      .cylinder(post.height / 2, post.radius)
      .setTranslation(0, post.height / 2, 0)
      .setMass(post.weight)
      .setFriction(0.35)
      .setRestitution(0.05);
    this.world.createCollider(shaft, body);
    // The arm stops a fallen post rolling like a pencil.
    const head = this.RAPIER.ColliderDesc
      .cuboid(arm.halfSize[0], arm.halfSize[1], arm.halfSize[2])
      .setTranslation(arm.center[0], arm.center[1], arm.center[2])
      .setMass(arm.weight)
      .setFriction(0.35)
      .setRestitution(0.05);
    this.world.createCollider(head, body);
    this.recordStaticCollider('cylinder', [foot[0], foot[1] + post.height / 2, foot[2]], {
      name: options.debugName || 'BreakawayPost',
      visualName: options.visualName || null,
      halfHeight: post.height / 2,
      radius: post.radius,
      rotation: [0, 0, 0],
      sensor: false,
      loose: true
    });
    return body;
  }

  // A small loose box the car can knock about, drawn by the object given: after every physics step that object is
  // put where the box is. It starts put away, taking no part in the physics until it is brought out.
  createLooseBox(size, object, { weight, friction, restitution }) {
    const body = this.world.createRigidBody(this.RAPIER.RigidBodyDesc.dynamic().setLinearDamping(0.1).setAngularDamping(0.6));
    this.world.createCollider(this.RAPIER.ColliderDesc
      .cuboid(size[0] / 2, size[1] / 2, size[2] / 2)
      .setMass(weight)
      .setFriction(friction)
      .setRestitution(restitution), body);
    body.setEnabled(false);
    this.dynamicVisuals.push({ body, object });
    return body;
  }

  // Lets a standing post go, asleep, so the next thing to hit it knocks it over; or fixes it in the ground again.
  setPostLoose(body, loose) {
    body.setLinvel({ x: 0, y: 0, z: 0 }, false);
    body.setAngvel({ x: 0, y: 0, z: 0 }, false);
    body.setBodyType(loose ? this.RAPIER.RigidBodyType.Dynamic : this.RAPIER.RigidBodyType.Fixed, false);
    if (loose) body.sleep();
  }

  createFixedTrimesh(position, vertices, indices, options = {}) {
    const bodyDesc = this.RAPIER.RigidBodyDesc.fixed().setTranslation(position[0], position[1], position[2]);
    if (options.rotation) {
      bodyDesc.setRotation(toRapierQuaternion(options.rotation));
    }
    const body = this.world.createRigidBody(bodyDesc);
    const collider = this.RAPIER.ColliderDesc
      .trimesh(vertices, indices)
      .setFriction(options.friction ?? 0.85)
      .setRestitution(options.restitution ?? 0.04);
    if (options.sensor) collider.setSensor(true);
    this.world.createCollider(collider, body);
    this.recordStaticCollider('trimesh', position, {
      name: options.debugName || 'FixedTrimesh',
      visualName: options.visualName || null,
      vertices: Float32Array.from(vertices),
      indices: Uint32Array.from(indices),
      rotation: options.rotation || [0, 0, 0],
      sensor: Boolean(options.sensor)
    });
    return body;
  }

  step(dt, beforeStep) {
    this.accumulator += Math.min(dt, 0.05);
    let stepped = false;
    while (this.accumulator >= this.fixedStep) {
      beforeStep?.(this.fixedStep);
      this.world.step();
      this.accumulator -= this.fixedStep;
      stepped = true;
    }
    this.sinceStep = this.accumulator / this.fixedStep;
    if (stepped) this.syncVisuals();
  }

  syncVisuals() {
    for (const item of this.dynamicVisuals) {
      const translation = item.body.translation();
      const rotation = item.body.rotation();
      item.object.position.set(translation.x, translation.y, translation.z);
      item.object.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
    }
  }

  castStaticCameraRay(origin, direction, maxDistance) {
    let nearest = null;
    for (const collider of this.staticColliders) {
      if (collider.sensor || collider.loose || collider.type === 'trimesh') continue;
      const toi = intersectStaticCollider(origin, direction, collider);
      if (!Number.isFinite(toi) || toi < 0 || toi > maxDistance) continue;
      if (!nearest || toi < nearest.toi) {
        nearest = {
          toi,
          name: collider.name,
          type: collider.type,
          visualName: collider.visualName || null
        };
      }
    }
    return nearest;
  }

  recordStaticCollider(type, position, data) {
    this.staticColliders.push({
      type,
      position: [...position],
      ...data
    });
  }

  getColliderDebugData() {
    return this.staticColliders.map((collider) => ({ ...collider }));
  }
}

function toRapierQuaternion(eulerArray) {
  const quaternion = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(eulerArray[0], eulerArray[1], eulerArray[2])
  );
  return { x: quaternion.x, y: quaternion.y, z: quaternion.z, w: quaternion.w };
}

function intersectStaticCollider(origin, direction, collider) {
  if (collider.type === 'ball') {
    return intersectSphere(origin, direction, new THREE.Vector3(...collider.position), collider.radius);
  }

  if (collider.type === 'box') {
    return intersectOrientedBox(
      origin,
      direction,
      new THREE.Vector3(...collider.position),
      new THREE.Vector3(collider.size[0] / 2, collider.size[1] / 2, collider.size[2] / 2),
      collider.rotation || [0, 0, 0]
    );
  }

  if (collider.type === 'cylinder') {
    return intersectOrientedBox(
      origin,
      direction,
      new THREE.Vector3(...collider.position),
      new THREE.Vector3(collider.radius, collider.halfHeight, collider.radius),
      collider.rotation || [0, 0, 0]
    );
  }

  return null;
}

function intersectSphere(origin, direction, center, radius) {
  const offset = origin.clone().sub(center);
  const b = offset.dot(direction);
  const c = offset.dot(offset) - radius * radius;
  const discriminant = b * b - c;
  if (discriminant < 0) return null;
  const root = Math.sqrt(discriminant);
  const near = -b - root;
  const far = -b + root;
  if (near >= 0) return near;
  if (far >= 0) return 0;
  return null;
}

function intersectOrientedBox(origin, direction, center, halfExtents, rotation) {
  const inverse = new THREE.Quaternion()
    .setFromEuler(new THREE.Euler(rotation[0], rotation[1], rotation[2]))
    .invert();
  const localOrigin = origin.clone().sub(center).applyQuaternion(inverse);
  const localDirection = direction.clone().applyQuaternion(inverse);
  return intersectAxisAlignedBox(localOrigin, localDirection, halfExtents);
}

function intersectAxisAlignedBox(origin, direction, halfExtents) {
  let near = 0;
  let far = Infinity;
  for (const axis of ['x', 'y', 'z']) {
    const originValue = origin[axis];
    const directionValue = direction[axis];
    const half = halfExtents[axis];
    if (Math.abs(directionValue) < 0.000001) {
      if (originValue < -half || originValue > half) return null;
      continue;
    }

    let first = (-half - originValue) / directionValue;
    let second = (half - originValue) / directionValue;
    if (first > second) {
      const swap = first;
      first = second;
      second = swap;
    }
    near = Math.max(near, first);
    far = Math.min(far, second);
    if (near > far) return null;
  }
  return near;
}
