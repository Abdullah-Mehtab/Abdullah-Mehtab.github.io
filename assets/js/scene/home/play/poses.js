// ABOUTME: The ways Cassie makes herself comfortable while somebody plays her, beyond the four that her shape was drawn in: tucked in like a loaf, curled up in a ring, with her paws over an edge, with her tail round her paws, and down in a pile of tyres with her arms over the rim.
// ABOUTME: Each is one of those four with some of her joints turned further. Worked out once, before the game begins; gait.js moves her into them and out of them like into the others.
import * as THREE from "../../../../vendor/three/three.module.min.js";

const UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(0, 0, 1), AHEAD = new THREE.Vector3(1, 0, 0), RAD = Math.PI / 180;
// from: the pose it is made of. trunk: joints from her hips to her head, each with how far it turns to her left, how far its front goes up, and how far it rolls over, in radians; what hangs on a joint goes along.
// fore, hind: which way each bone of these legs points from there: ahead, up, outwards; null leaves it as it lies. A fourth is how far the toes are turned up. tail: for its joints, how far each points to her right from straight ahead, and how far up, in degrees.
// stands: how far her middle, on which she sits down, is ahead and to the right of the point the pose is drawn round, and how much higher or lower all of her is than that point, in her own measure.
const POSES = {
  loaf: { from: "lie", trunk: { root: [0, 0.07], spine: [0, -0.02], chest: [0, -0.02], neck: [0, 0.46], head: [0, -0.46] }, fore: [[-0.60, -0.70, 0.22], [0.96, -0.10, -0.22], [-0.70, 0.10, -0.72]], hind: [null, null, [0.90, -0.24, -0.34]], tail: [[142, -20], [72, -8], [14, 0], [-6, 0], [-14, 0]], stands: [0.47, 0, 0.020] },
  ring: { from: "flop", trunk: { root: [0.62], spine: [-0.70], chest: [-0.80, 0, 0.15], neck: [-0.62, -0.86], head: [-0.40, 0.40] }, fore: { L: [[-0.45, -0.74, 0.05], [0.92, -0.02, -0.10], [-0.30, 0.04, -0.80]], R: [[-0.62, -0.56, 0.05], [0.95, 0.02, -0.10], [-0.30, 0.06, -0.80]] }, hind: { L: [null, [-0.87, -0.35, -0.07], [0.58, -0.12, 0.78]], R: [] }, tail: [[118, -10], [82, 0], [44, 0], [10, 0], [-24, 0]], stands: [0.38, 0.17, 0.024] },
  edge: { from: "lie", trunk: { neck: [0, -1.14], head: [0, 0.98] }, fore: [[-0.10, -0.80, 0.30], [0.99, -0.02, 0.02], [0.22, -1, 0]], stands: [0.47, 0, 0.034] },
  neat: { from: "sit", tail: [[100, -7], [42, -2], [6, 0], [-2, 0], [-42, 0], [-78, 0]], stands: [-0.02, 0, -0.024] },
  tyre: { from: "sit", trunk: { root: [0, -0.16], spine: [0, -0.02], chest: [0, 0.02], neck: [0, 0.16], head: [0, -0.16] }, fore: [[0.46, -0.80, 0.24], [0.27, 0.96, 0.04], [0.95, -0.16, 0], -1.25], tail: [[95, -4], [60, 0], [15, 0], [-30, 0], [-60, 0], [-85, 0]], stands: [0, 0, -0.925] }
};

// Adds them to those of her skeleton. skin: which of the four shapes is bent into it. faces: how far to her left her head looks in it when she looks straight ahead.
export function addPoses(bones) {
  const { at } = bones, [q, s, now, parent] = Array.from({ length: 4 }, () => new THREE.Quaternion()), [a, b, way, to] = Array.from({ length: 4 }, () => new THREE.Vector3()), turnOf = (i, out) => { bones.world[i].decompose(a, out, b); return out; };
  for (const [name, { from, trunk = {}, tail = [], stands, ...legs }] of Object.entries(POSES)) {
    const base = bones.poses[from], turns = base.turns.map((t) => t.clone()), { sizes } = base, root = base.root.clone(), solve = () => bones.solve(turns, sizes, root), facing = {}; let faces = 0; solve();
    // Turns a joint and all that hangs on it, as seen from outside.
    const turn = (i, by) => { const up = bones.parents[i]; if (up < 0) parent.identity(); else turnOf(up, parent).invert(); turns[i].copy(parent).multiply(by).multiply(turnOf(i, now)); solve(); };
    // Points a bone, the short way from where it points now. facing: which way what it hangs on looks.
    const points = (bone, next, x, y, z, facing) => { way.setFromMatrixPosition(bones.world[at[next]]).sub(a.setFromMatrixPosition(bones.world[at[bone]])).normalize(); turn(at[bone], q.setFromUnitVectors(way, to.set(x, y, z).normalize().applyAxisAngle(UP, facing))); };
    for (const n of ["root", "spine", "chest", "neck", "head"]) {
      const [yaw = 0, pitch = 0, roll = 0] = trunk[n] ?? []; faces += yaw; facing[n] = faces; if (!trunk[n]) continue;
      q.setFromAxisAngle(way.copy(AHEAD).applyAxisAngle(UP, faces), -roll).multiply(s.setFromAxisAngle(way.copy(SIDE).applyAxisAngle(UP, faces), pitch)).multiply(s.setFromAxisAngle(UP, yaw)); turn(at[n], q);
    }
    for (const [pair, bone, joints] of [["fore", "chest", ["arm", "fore", "hand", "toes"]], ["hind", "root", ["thigh", "shank", "foot", "pad"]]]) for (const [side, out] of [["L", 1], ["R", -1]]) (legs[pair]?.[side] ?? legs[pair] ?? []).forEach((one, k) => { if (k === 3) turn(at[joints[k] + side], q.setFromAxisAngle(way.copy(SIDE).applyAxisAngle(UP, facing[bone]), one)); else if (one) points(joints[k] + side, joints[k + 1] + side, one[0], one[1], one[2] * out, facing[bone]); });
    // The last joint of her tail has none after it: it turns as much further as it is told.
    tail.forEach(([aside, up], k) => { if (k === 5) turn(at.tail6, q.setFromAxisAngle(UP, (tail[4][0] - aside) * RAD)); else points(`tail${k + 1}`, `tail${k + 2}`, Math.cos(aside * RAD) * Math.cos(up * RAD), Math.sin(up * RAD), Math.sin(aside * RAD) * Math.cos(up * RAD), facing.root); });
    root.x -= stands[0]; root.z -= stands[1]; root.y += stands[2]; solve(); bones.poses[name] = { turns, sizes, root, world: bones.world.map((m) => m.clone()), skin: from, faces };
  }
}
