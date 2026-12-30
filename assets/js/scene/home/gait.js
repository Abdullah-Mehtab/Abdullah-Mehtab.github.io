// ABOUTME: How Cassie moves: every paw is set down and stays where it is while her body goes over it, also when she turns on the spot or lands; her back bends when she runs, her tail sways,
// ABOUTME: her head and eyes follow something, and she sits or lies down out of a standing cat. Plain sums on her bones; coat.js draws the result.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { clamp, mix, soft } from "./way.js";

const UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(0, 0, 1), AHEAD = new THREE.Vector3(1, 0, 0);
// When each paw comes down, in parts of a stride: walking, trotting, running flat out. L is the side of z above zero.
const LEGS = [
  { bones: ["thighL", "shankL", "footL", "padL"], hind: true, when: [0, 0, 0] }, { bones: ["armL", "foreL", "handL", "toesL"], hind: false, when: [0.25, 0.5, 0.52] },
  { bones: ["thighR", "shankR", "footR", "padR"], hind: true, when: [0.5, 0.5, 0.12] }, { bones: ["armR", "foreR", "handR", "toesR"], hind: false, when: [0.75, 1, 0.64] }
];
// Where her paws are in the air, from where they stand under her: share of the jump, ahead, up, how far the wrist and the toes are bent. Up: her hind legs trail behind her and are drawn up over the edge, her forelegs reach for it.
// Down: she reaches for the ground with her forelegs, and her hind legs come after.
const JUMPS = {
  up: { fore: [[0, 0.10, 0.16, -0.6, -0.2], [0.2, 0.14, 0.40, -1.15, -0.3], [0.5, 0.30, 0.44, -0.6, -0.1], [0.8, 0.34, 0.18, 0.05, 0], [1, 0.16, 0, 0.1, 0]], hind: [[0, -0.34, 0, -0.9, -0.2], [0.18, -0.52, 0.30, -1.25, -0.4], [0.42, -0.42, 0.40, -1.2, -0.4], [0.72, 0.10, 0.36, -0.7, -0.2], [1, 0.24, 0.10, -0.2, 0]] },
  down: { fore: [[0, 0.20, 0.03, -0.3, 0], [0.3, 0.30, 0.12, -0.45, -0.1], [0.7, 0.30, 0.06, 0, 0], [1, 0.14, 0, 0.1, 0]], hind: [[0, -0.34, 0, -0.8, -0.2], [0.3, -0.40, 0.12, -0.9, -0.3], [0.7, -0.08, 0.28, -0.8, -0.2], [1, 0.16, 0.16, -0.3, 0]] }
};
// Standing, she takes a step when a paw is so far from where it belongs (metres); one step takes so many seconds and goes so high.
const [ASTRAY, UNTIDY, A_STEP, HIGH] = [0.085, 0.035, 0.17, 0.045], WIDEST = 0.28;          // and so far to the side a leg goes at most, in her own measure
// How far her middle is ahead of the point a pose is drawn around, so that she sits and lies where she stood.
const MIDDLE = { stand: 0.12, sit: -0.02, lie: 0.47, flop: 0.40 };
// What has to be added to each pose so that its soles are on the ground (measured on her body).
const SOLES = { stand: 0.006, sit: -0.026, lie: 0.034, flop: 0.012 };
// How far down each joint points from the edge on that her tail hangs over.
const DROOP = [0.45, 1.5, 4, 9];
const BODY = ["root", "spine", "chest", ...["L", "R"].flatMap((s) => ["thigh", "shank", "foot", "pad", "arm", "fore", "hand", "toes"].map((n) => n + s))];
// What settle() turns.
const SETTLED = ["root", "tail1", "tail2", "tail3", "tail4", "tail5"];
// Which way each joint of her tail points when it hangs down from what she lies on: ahead, up, to the side.
const HANGING = [[-1, -0.25, 0.25], [-0.72, -0.72, 0.32], [-0.22, -1, 0.22], [0, -1, 0.1], [0.14, -1, 0.02], [0.34, -0.9, 0]];

export function mover(coat) {
  const { bones } = coat, at = bones.at, poses = bones.poses, count = bones.count, turns = Array.from({ length: count }, () => new THREE.Quaternion()), sizes = new Array(count).fill(1), root = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const [q, q1, q2, qa, qb, qc, qd, parent] = Array.from({ length: 8 }, () => new THREE.Quaternion()), place = (m, out) => out.set(m.elements[12], m.elements[13], m.elements[14]), roll = (angle, out = q) => out.setFromAxisAngle(SIDE, angle), turnOf = (m, out) => { m.decompose(a, out, b); return out; }, spareA = new THREE.Vector3(), spareB = new THREE.Vector3(), turnOf_ = (m, out) => { m.decompose(spareA, out, spareB); return out; };
  const flat = (from, to) => { const x = to.x - from.x, y = to.y - from.y; return { x, y, long: Math.hypot(x, y), way: Math.atan2(y, x) }; }, wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v));
  const still = poses.stand.world.map((m) => turnOf(m, new THREE.Quaternion())), joint = poses.stand.world.map((m) => place(m, new THREE.Vector3()));
  const legs = LEGS.map((leg) => { const ids = leg.bones.map((n) => at[n]), [h, k, w, d] = ids.map((i) => joint[i]); return { ...leg, ids, from: bones.parents[ids[0]], upper: flat(h, k), lower: flat(k, w), paw: flat(w, d), foot: d }; });
  // Her tail, hanging: found once, bone by bone, from the way each joint should point.
  const hanging = HANGING.map((way, i) => { const id = at[`tail${i + 1}`], next = i < 5 ? at[`tail${i + 2}`] : id, rest = i < 5 ? bones.joints[next].clone().sub(bones.joints[id]) : bones.joints[id].clone().sub(bones.joints[at.tail5]); return new THREE.Quaternion().setFromUnitVectors(rest.normalize(), new THREE.Vector3(...way).normalize()); });

  // Puts a paw to a place, from the paw up: where the wrist is, then the one way two bones reach it, elbows back and knees ahead. A place further out than the paw stands takes the whole leg out to the side.
  function put(leg, hip, { x, y, z, bend, toe }) {
    const c = Math.cos(leg.paw.way + bend), d = Math.sin(leg.paw.way + bend), aside = clamp(z - leg.foot.z, -WIDEST, WIDEST); let vx = x - c * leg.paw.long - hip.x, vy = y - d * leg.paw.long - hip.y; const out = Math.abs(aside) < 1e-4 ? 0 : -Math.atan2(aside, Math.max(-vy, 0.2)); if (out) vy = -Math.hypot(vy, aside);
    const reach = (leg.upper.long + leg.lower.long) * 0.997; let far = Math.hypot(vx, vy); if (far > reach) { vx *= reach / far; vy *= reach / far; far = reach; }
    const open = Math.acos(clamp((leg.upper.long ** 2 + far * far - leg.lower.long ** 2) / (2 * leg.upper.long * Math.max(far, 1e-4)), -1, 1)), first = Math.atan2(vy, vx) + (leg.hind ? open : -open), kx = Math.cos(first) * leg.upper.long, ky = Math.sin(first) * leg.upper.long, second = Math.atan2(vy - ky, vx - kx);
    const [ia, ib, ic, id] = leg.ids; turnOf(bones.world[leg.from], parent); roll(wrap(first - leg.upper.way), qa).multiply(still[ia]); roll(wrap(second - leg.lower.way), qb).multiply(still[ib]); roll(bend, qc).multiply(still[ic]); roll(toe, qd).multiply(still[id]); if (out) { q2.setFromAxisAngle(AHEAD, out); for (const one of [qa, qb, qc, qd]) one.premultiply(q2); }
    turns[ia].copy(parent).invert().multiply(qa); turns[ib].copy(qa).invert().multiply(qb); turns[ic].copy(qb).invert().multiply(qc); turns[id].copy(qc).invert().multiply(qd);
  }
  const keyed = (keys, k, out, leg, ahead) => { let i = 1; while (i < keys.length - 1 && keys[i][0] < k) i += 1; const [a, b] = [keys[i - 1], keys[i]], t = soft((k - a[0]) / (b[0] - a[0])); out.x = leg.foot.x + ahead + mix(a[1], b[1], t); out.y = leg.foot.y + mix(a[2], b[2], t); out.z = leg.foot.z; out.bend = mix(a[3], b[3], t); out.toe = mix(a[4], b[4], t); return out; };
  // The four paws. at: the spot in the house each stands on. While she goes, her stride says when a paw is lifted and it comes down where her body will be by then; while she stands or turns, a paw steps when it has got too far from
  // where it belongs. Either way it stays exactly on its spot in between, so nothing slides. step: how far through the air it is, 1 when it stands. left: seconds until it is down. rise: how much higher its next spot lies. aims: it has just been lifted and has no next spot yet.
  const paws = legs.map(() => ({ at: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), step: 1, left: 0, rise: 0, lifted: false, aims: false, target: { x: 0, y: 0, z: 0, bend: 0, toe: 0 } })), into = new THREE.Matrix4(), body = new THREE.Matrix4(), spot = new THREE.Vector3(), flying = { x: 0, y: 0, z: 0, bend: 0, toe: 0 }; let placed = false, calm = 0;
  // The spot in the house where a paw belongs `later` seconds from now, `ahead` of where it is when she stands still. On the stairs that is the middle of a step rather than its edge.
  function belongs(leg, s, out, later = 0, ahead = 0) {
    if (s.onto) return out.set(leg.foot.x + s.ahead, leg.foot.y, leg.foot.z).applyMatrix4(s.onto); const turn = s.turn + s.turning * later, way = s.turn + s.turning * later * 0.5, far = s.speed * later; body.makeRotationY(turn).scale(spot.set(s.size, s.size, s.size * s.side)).setPosition(s.place.x + far * Math.cos(way), 0, s.place.z - far * Math.sin(way));
    out.set(leg.foot.x + s.ahead + ahead, 0, leg.foot.z).applyMatrix4(body); const [x, y] = s.floorAt(out.x, out.z); return out.set(x, y + leg.foot.y * s.size, out.z);
  }
  // Turned over, her left paws are her right ones.
  const swap = () => { for (const [l, r] of [[0, 2], [1, 3]]) { const keep = paws[l]; paws[l] = paws[r]; paws[r] = keep; } };
  function walkOn(s, hips) {
    if (s.turnedOver) swap(); if (!placed || s.fresh) { legs.forEach((leg, i) => { belongs(leg, s, paws[i].at); paws[i].step = 1; }); placed = true; } into.copy(s.world).invert(); const goes = s.pace > 0.35, swings = (1 - s.duty) / Math.max(s.often, 0.2);
    // Standing: two paws that lie across from each other step at a time, and only when they have to. Not when she pushes off: they belong where she will land by then, and a hind leg on its way there goes up over her back.
    if (!goes && !s.onto && s.airFore + s.airHind < 0.01 && !paws.some((p) => p.step < 1)) { calm = Math.abs(s.turning) < 0.3 ? calm + s.dt : 0; const need = [[0, 3], [2, 1]].map((pair) => [Math.max(...pair.map((i) => { belongs(legs[i], s, spot); return Math.hypot(spot.x - paws[i].at.x, spot.z - paws[i].at.z); })), pair]).sort((a, b) => b[0] - a[0])[0]; if (need[0] > (calm > 0.12 ? UNTIDY : ASTRAY)) for (const i of need[1]) { paws[i].from.copy(paws[i].at); paws[i].step = 0; paws[i].aims = true; } }
    legs.forEach((leg, i) => {
      const p = paws[i], { target } = p, back = leg.hind ? 0.07 : 0.03; let bend = 0, toe = 0, lift = HIGH / s.size;
      if (goes) {
        const phase = mix(mix(leg.when[0], leg.when[1], s.trot), leg.when[2], s.run), q = (((s.beat + phase) % 1) + 1) % 1, t = (q - s.duty) / (1 - s.duty);
        // Lifted, a paw goes through the air to its next spot whatever her stride does meanwhile, so as to be there when her stride wants it on the ground.
        // In a tight turn it may get too far out to her side before that, and is lifted early.
        spot.copy(p.at).applyMatrix4(into); const out = p.step >= 1 && s.airFore + s.airHind < 0.01 && (Math.abs(spot.z - leg.foot.z) > WIDEST * 0.62 || Math.abs(spot.x - leg.foot.x - s.ahead) > 0.78) && paws.filter((q) => q.step < 1).length < 3;
        if (p.step >= 1 && ((t > 0 && t < 0.5 && !p.lifted) || out)) { p.from.copy(p.at); p.step = 0; p.aims = true; p.lifted = t > 0; } if (t < 0) p.lifted = false; p.left = Math.max(t > 0 ? (1 - t) * swings : 0, (1 - p.step) * 0.12);
        if (p.step < 1) { p.step += (s.dt * (1 - p.step)) / Math.max(p.left, s.dt); if (p.step > 0.985) { p.step = 1; p.at.copy(p.to); } } else { const down = clamp(q / s.duty); bend = (-0.66 * soft((down - 0.66) / 0.34) + 0.20 * (1 - soft(down / 0.22))) * s.go; } lift = mix(lift, s.lift * (leg.hind ? 0.85 : 1), s.go);
      } else if (p.step < 1) { p.step = Math.min(1, p.step + s.dt / A_STEP); p.left = (1 - p.step) * A_STEP; p.lifted = false; if (p.step === 1) p.at.copy(p.to); }
      if (p.step < 1) {
        // Which stair it will be is settled as it is lifted, and what is left to correct gets less and less.
        const k = p.step; if (goes) belongs(leg, s, spot, p.left, back * s.go + s.sweep * s.go * 0.5); else belongs(leg, s, spot, p.left + 0.05);
        if (p.aims) { p.to.copy(spot); p.rise = spot.y - p.from.y; p.aims = false; } else if (Math.abs(spot.y - p.to.y) < 0.02 && Math.abs(p.rise) < 0.03) p.to.lerp(spot, 1 - Math.exp(-s.dt * 26 * (1 - k)));
        // Up a step the paw is lifted first and put down after, down a step the other way round, so that it never goes through the edge.
        const high = Math.sin(Math.PI * Math.min(1, k * 1.04)), { rise } = p; p.at.lerpVectors(p.from, p.to, soft(k)); p.at.y = p.from.y + rise * soft(rise > 0 ? k * 1.7 : k * 1.7 - 0.7); spot.copy(p.at).applyMatrix4(into); if (Math.abs(rise) > 0.03) lift += 0.10; const work = goes ? Math.max(0.5, s.go) : 0.5; bend = (-0.66 * (1 - soft(k / 0.35)) - (leg.hind ? 0.55 : 1.05) * high + 0.20 * soft((k - 0.7) / 0.3)) * work; toe = -0.45 * high * work; Object.assign(target, { x: spot.x, y: spot.y + lift * Math.max(0, high), z: spot.z });
      } else { spot.copy(p.at).applyMatrix4(into); Object.assign(target, { x: spot.x, y: spot.y, z: spot.z }); }
      // Flat on the floor, however her body leans.
      target.bend = bend - s.lean; target.toe = toe;
      const air = leg.hind ? s.airHind : s.airFore; if (air > 0) { keyed(JUMPS[s.leap > 0 ? "up" : "down"][leg.hind ? "hind" : "fore"], s.through, flying, leg, s.ahead); for (const n of ["x", "y", "z", "bend", "toe"]) target[n] = mix(target[n], flying[n], air); if (air > 0.5) { belongs(leg, s, p.at); p.step = 1; } }
      put(leg, hips[i], target);
    });
  }
  // Moves the wrist of a foreleg to a place, from however the leg lies now: both bones turn by as much as that takes, and the whole leg leans out to the side as far as the place lies there.
  // Nothing jumps when it starts, because nothing has to move when the wrist is where it is. hand: how the paw is turned then; twist: how far the forearm turns about itself, inwards; under: the
  // place is below her shoulder, so the leg swings out to it from hanging down and not from standing up.
  const hip = new THREE.Vector3(), knee = new THREE.Vector3(), wrist = new THREE.Vector3(), tip = new THREE.Vector3(), Q = Array.from({ length: 4 }, () => new THREE.Quaternion()), goal = new THREE.Vector3(), other = new THREE.Vector3(), hand = new THREE.Quaternion();
  function reach(leg, side, { x, y, z }, hand, toe, twist, under = false) {
    const [ia, ib, ic, id] = leg.ids; place(bones.world[ia], hip); place(bones.world[ib], knee); place(bones.world[ic], wrist); [ia, ib, ic, id].forEach((i, k) => turnOf(bones.world[i], Q[k])); const up = flat(hip, knee), low = flat(knee, wrist);
    const aside = z - wrist.z, high = y - hip.y, out = Math.abs(aside) < 1e-5 ? 0 : under ? -Math.atan2(aside, Math.max(-high, 0.14)) : Math.atan2(aside, Math.max(high, 0.14)); let vx = x - hip.x, vy = high * Math.cos(out) + aside * Math.sin(out), far = Math.hypot(vx, vy);
    const most = (up.long + low.long) * 0.985; if (far > most) { vx *= most / far; vy *= most / far; far = most; } const open = Math.acos(clamp((up.long ** 2 + far * far - low.long ** 2) / (2 * up.long * Math.max(far, 1e-4)), -1, 1)), first = Math.atan2(vy, vx) - open, second = Math.atan2(vy - Math.sin(first) * up.long, vx - Math.cos(first) * up.long);
    turnOf(bones.world[leg.from], parent); q2.setFromAxisAngle(AHEAD, out); qa.copy(q2).multiply(roll(wrap(first - up.way))).multiply(Q[0]); qb.copy(q2).multiply(q1.setFromAxisAngle(a.set(Math.cos(second), Math.sin(second), 0), side * twist)).multiply(roll(wrap(second - low.way))).multiply(Q[1]); qc.copy(hand || Q[2]); qd.copy(qc).multiply(q1.copy(Q[2]).invert()).multiply(roll(toe)).multiply(Q[3]);
    turns[ia].copy(parent).invert().multiply(qa); turns[ib].copy(qa).invert().multiply(qb); turns[ic].copy(qb).invert().multiply(qc); turns[id].copy(qc).invert().multiply(qd);
  }
  // The same for a paw that may go anywhere about her, over her shoulder and out to the side as well (z: sideways from her middle): each bone turns the short way to where it has to point, with her elbow low
  // and a little out. share: how much of it is done, from the way the leg lies now.
  const elbow = new THREE.Vector3(), way = new THREE.Vector3(), was = new THREE.Vector3(), turned = Array.from({ length: 4 }, () => new THREE.Quaternion());
  function swing(leg, side, { x, y, z }, hand, toe, share) {
    const { ids } = leg; place(bones.world[ids[0]], hip); place(bones.world[ids[1]], knee); place(bones.world[ids[2]], wrist); ids.forEach((i, k) => turnOf(bones.world[i], Q[k])); const up = hip.distanceTo(knee), low = knee.distanceTo(wrist);
    way.set(x, y, z).sub(hip); const far = Math.min(way.length(), (up + low) * 0.985); way.normalize(); const along = (up * up + far * far - low * low) / (2 * far), high = Math.sqrt(Math.max(0, up * up - along * along)); elbow.set(-0.20, -0.97, side * 0.12); elbow.addScaledVector(way, -elbow.dot(way)).normalize().multiplyScalar(high).addScaledVector(way, along);
    turned[0].setFromUnitVectors(was.copy(knee).sub(hip).normalize(), b.copy(elbow).normalize()).multiply(Q[0]); turned[1].setFromUnitVectors(was.copy(wrist).sub(knee).normalize(), b.copy(way).multiplyScalar(far).sub(elbow).normalize()).multiply(Q[1]); turned[2].copy(hand); turned[3].copy(hand).multiply(q1.copy(Q[2]).invert()).multiply(roll(toe)).multiply(Q[3]);
    turnOf(bones.world[leg.from], parent); for (let k = 0; k < 4; k += 1) { Q[k].slerp(turned[k], share); turns[ids[k]].copy(parent).invert().multiply(Q[k]); parent.copy(Q[k]); }
  }
  // How a paw is turned that points one way and shows its back another: ahead, up and inwards.
  const grid = new THREE.Matrix4(), [ex, ey, ez] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], [qe, qf, qg] = Array.from({ length: 3 }, () => new THREE.Quaternion());
  const facing = (way, back, side, out) => { ex.set(way[0], way[1], -side * way[2]).normalize(); ey.set(back[0], back[1], -side * back[2]); ez.crossVectors(ex, ey).normalize(); ey.crossVectors(ez, ex); return out.setFromRotationMatrix(grid.makeBasis(ex, ey, ez)); };
  // What a paw does in a scene (acts.js). x, y: where its wrist goes, and out: how far out from her middle, if that is anywhere special. way, back: how the paw is turned. on: a place on the plain cat's head (ahead, up, outwards) that the middle of the paw keeps to
  // however she holds her head, as far as press says, with its own way and back; round: how far out it swings on the way there, so that it goes past her face. free: it goes there with her whole arm (swing). share: how much of all this is done.
  function act(leg, side, p, from) {
    const [, , ic, id] = leg.ids, w = p.share; place(bones.world[ic], wrist); place(bones.world[id], tip); turnOf(bones.world[ic], qg); const dx = tip.x - wrist.x, dy = tip.y - wrist.y, long = Math.hypot(dx, dy, tip.z - wrist.z); facing([dx, dy, 0], [-dy, dx, 0], side, qf).invert(); goal.set(p.x, p.y, p.out === undefined ? from.z : side * p.out); facing(p.way, p.back, side, qe);
    if (p.free) { swing(leg, side, goal, hand.copy(qe.multiply(qf).multiply(qg)), p.toe, w); return; }
    if (p.press > 0) { const world = bones.world[at.head], j = bones.joints[at.head]; turnOf(world, hand); facing(p.on.way, p.on.back, side, q1); q1.premultiply(hand); other.set(p.on.at[0] - j.x, p.on.at[1] - j.y, side * p.on.at[2] - j.z).applyMatrix4(world); other.addScaledVector(a.set(1, 0, 0).applyQuaternion(q1), -long); goal.lerp(other, p.press); const swing = (p.round || 0) * Math.sin(Math.PI * p.press); goal.z += side * swing; goal.x += 0.5 * swing; qe.slerp(q1, p.press); }
    goal.lerpVectors(from, goal, w); goal.y += 0.10 * Math.sin(Math.PI * w); hand.copy(qg).slerp(qe.multiply(qf).multiply(qg), w); reach(leg, side, goal, hand, p.toe * w, (p.twist || 0) * w, p.out !== undefined);
  }
  const stands = [new THREE.Vector3(), new THREE.Vector3()], hipsAt = legs.map(() => new THREE.Vector3()); let lungs = 0, depth = 1;
  const before = SETTLED.map(() => new THREE.Quaternion()), held = new THREE.Vector3();
  // Her tail is not the same on both sides. When she changes sides it goes on from where it was, and over into its other shape in a third of a second.
  // Played, she sits down with it wherever it is just then. Each joint goes the short way to its place, and when that comes to lie on the other side it goes over no faster than a tail does (LASHES, radians a second).
  const TAIL = [1, 2, 3, 4, 5, 6].map((n) => at[`tail${n}`]), shown = TAIL.map(() => new THREE.Quaternion()), other_ = TAIL.map(() => new THREE.Quaternion()), LASHES = 16; let over = 0;
  function tailOver(s, k) { if (s.turnedOver) { over = 1; shown.forEach(({ x, y, z, w }, i) => other_[i].set(-x, -y, z, w)); } if (over > 0) { TAIL.forEach((id, i) => turns[id].slerp(other_[i], soft(over))); over = Math.max(0, over - s.dt / 0.35); } if (s.body && !s.fresh && k > 0 && k < 1) TAIL.forEach((id, i) => { const far = turns[id].angleTo(shown[i]), most = LASHES * s.dt; if (far > most) turns[id].slerp(shown[i], 1 - most / far); }); shown.forEach((t, i) => t.copy(turns[TAIL[i]])); }
  // Half way down or up, her trunk tilts and sinks until all four paws are on the ground again, and her tail stays above it.
  function settle(down, k, hang, root0) {
    const between = (n) => { const [l, r] = [at[`${n}L`], at[`${n}R`]], up = poses.stand.world; return { l, r, y: mix((up[l].elements[13] + up[r].elements[13]) / 2, (down.world[l].elements[13] + down.world[r].elements[13]) / 2, k) }; }, front = between("toes"), hind = between("pad"), middle = (f, i) => (bones.world[f.l].elements[12 + i] + bones.world[f.r].elements[12 + i]) / 2;
    for (let n = 0; n < 3; n += 1) { bones.solve(turns, sizes, root); const tilt = Math.atan2(middle(front, 1) - front.y - middle(hind, 1) + hind.y, middle(front, 0) - middle(hind, 0)); turns[at.root].premultiply(roll(-tilt)); bones.solve(turns, sizes, root); root.y += hind.y - middle(hind, 1); }
    // No joint goes lower on the way than it is at either end of it: a leg that lay out to the side does not come up through what she lies on.
    bones.solve(turns, sizes, root); let sunk = 0; for (const j of BODY) sunk = Math.max(sunk, Math.min(poses.stand.world[at[j]].elements[13], down.world[at[j]].elements[13]) + root0 - bones.world[at[j]].elements[13]); root.y += sunk;
    // A pose that has its tail lower than that, down in something, keeps it there (play/poses.js).
    const lowest = down.skin ? Math.min(0.075, ...[2, 3, 4, 5, 6].map((i) => down.world[at[`tail${i}`]].elements[13])) : 0.075;
    if (hang < 0.5) for (let i = 1; i < 6; i += 1) { bones.solve(turns, sizes, root); const from = bones.world[at[`tail${i}`]].elements, to = bones.world[at[`tail${i + 1}`]].elements, low = lowest - to[13]; if (low <= 0) continue; const long = Math.hypot(to[12] - from[12], to[13] - from[13], to[14] - from[14]), lift = Math.asin(clamp((lowest - from[13]) / long, -1, 1)) - Math.asin(clamp((to[13] - from[13]) / long, -1, 1)); a.set(from[14] - to[14], 0, to[12] - from[12]).normalize(); turnOf(bones.world[at[`tail${i}`]], q1); b.copy(a).applyQuaternion(q2.copy(q1).invert()); turns[at[`tail${i}`]].multiply(q.setFromAxisAngle(b, lift)); }
  }
  // Turns a joint about the cat's own upright line and across it, whatever way the bones before it point.
  function face(id, yaw, pitch) { turnOf(bones.world[id], q1); q2.copy(q1).invert(); a.copy(UP).applyQuaternion(q2); b.copy(SIDE).applyQuaternion(q2); turns[id].multiply(q.setFromAxisAngle(a, yaw)).multiply(q.setFromAxisAngle(b, pitch)); }

  // s: time and dt; beat, how far through a stride she is; pace, how fast the floor goes by in her own measure; seated 0 to 1 and in which pose; airFore, airHind: how far those legs are off the ground in a jump, through: how far through it she is, leap: how many metres up it takes her, onto: how she will stand when she lands; head: yaw, pitch and tilt; ears, fold: how far
  // they are turned back and laid down; raise: how far her tail stands up; aside: how far it comes down along her side; place, turn, speed, turning, lean: how she stands and goes in the house; floorAt: where a paw is put that comes down about there, and how high the floor is; paw: which foreleg acts, 0 or 1; play: the scene she is in (acts.js); hang: her tail hangs down, from its hangs-th joint on.
  move.paws = paws; return move; function move(s) {
    const down = poses[s.pose], up = poses.stand, k = soft(s.seated), life = s.moves ? 1 : 0, t = s.time; const v = s.pace; s.go = clamp(v / 1.1) * (1 - s.air); const slow = s.fresh ? 1 : 1 - Math.exp(-s.dt * 5); s.trot = mix(s.trot ?? 0, soft((v - 3.2) / 1.6), slow); s.run = mix(s.run ?? 0, soft((v - 7.4) / 2.6), slow);
    // Strides as long as a real cat's of her size: 0.5 m at a walk, 0.8 m at a trot, 1.4 m at a run. At a walk a paw is on the ground for six tenths of its stride (Mille et al. 2026), flat out for a quarter.
    s.duty = mix(mix(0.62, 0.44, s.trot), 0.27, s.run); s.sweep = mix(mix(Math.min(0.84, 0.46 + 0.16 * v), 0.90, s.trot), 1.02, s.run); s.lift = mix(mix(0.12, 0.17, s.trot), 0.26, s.run);
    s.often = v > 0.02 ? (v * s.duty) / Math.max(s.sweep * clamp(v / 1.1), 0.05) : 0; s.beat = (s.beat + s.often * s.dt) % 1;
    const f = Math.sin(2 * Math.PI * (s.beat + 0.12)) * s.run * s.go, bob = Math.cos(4 * Math.PI * s.beat);
    for (let i = 0; i < count; i += 1) { turns[i].copy(up.turns[i]); sizes[i] = up.sizes[i]; }
    // Standing and going: the trunk first, then the legs under it.
    // Under somebody's hands all of that comes from stride.js (body), and only what she does with herself is added here.
    if (s.body) root.copy(s.body(turns)); else {
    const bent = Math.max(0, s.crouch); root.copy(up.root); root.x -= MIDDLE.stand; root.y += SOLES.stand - (0.055 + 0.02 * s.trot + 0.03 * s.run) * s.go + 0.012 * bob * s.go * (1 - s.run) + 0.05 * f - 0.14 * s.crouch; s.ahead = -MIDDLE.stand;
    turns[at.root].multiply(roll(-0.20 * f + 0.05 * bent)); turns[at.spine].multiply(roll(0.32 * f - 0.05 * bent + 0.05 * s.air)); turns[at.chest].multiply(roll(0.09 * f)); turns[at.neck].multiply(roll(-0.21 * f - 0.10 * s.go * s.run)); bones.solve(turns, sizes, root);
    if (Math.abs(s.bend) > 0.001) { for (const [n, share] of [["spine", 0.42], ["chest", 0.42], ["neck", 0.3]]) { face(at[n], s.bend * share, 0); bones.solve(turns, sizes, root); } face(at.tail1, s.bend * 0.6, 0); bones.solve(turns, sizes, root); }
    walkOn(s, legs.map((leg, i) => place(bones.world[leg.ids[0]], hipsAt[i])));
    // Her tail: carried high when she strolls, straight out behind when she runs. It sways faster when she goes; how far it has got adds up over time, or it would whip about whenever her pace changes.
    s.wag = (s.wag + s.dt * (1.3 + 2.2 * s.go)) % (2 * Math.PI); const carried = mix((0.62 - 0.55 * s.trot) * s.go - 0.12 * s.air, 1.48, s.raise); s.high += (carried - s.high) * (s.moves ? 1 - Math.exp(-s.dt * 9) : 1);
    for (let i = 1; i <= 6; i += 1) { const id = at[`tail${i}`], sway = life * Math.sin(s.wag - i * 0.62) * (0.05 + 0.022 * i); turns[id].multiply(q.setFromAxisAngle(UP, sway)).multiply(roll(-s.high * (i === 1 ? 0.95 : i < 4 ? 0.24 : -0.12))); }
    for (const [n, side] of [["earL", 1], ["earR", -1]]) turns[at[n]].multiply(q.setFromAxisAngle(UP, side * 0.30 * s.run * s.go));
    }
    // Down into the seat, or up out of it: her hind quarters lead, her forelegs follow.
    if (k > 0) { b.copy(down.root); b.x -= MIDDLE[s.pose] ?? 0; b.y += SOLES[s.pose] ?? 0; root.lerp(b, k); for (let i = 0; i < count; i += 1) { const name = bones.names[i], early = /thigh|shank|foot|pad|root|tail/.test(name) ? soft(clamp(s.seated * 1.18)) : k; turns[i].slerp(down.turns[i], early); sizes[i] = mix(sizes[i], down.sizes[i], k); } }
    // With something close behind her the tail comes down along her side and not backwards.
    if (s.aside > 0.01 && k > 0 && k < 1) { const down_ = down.world[at.tail4].elements[14] > 0 ? 1 : -1; bones.solve(turns, sizes, root); face(at.tail1, -down_ * 1.1 * Math.sin(Math.PI * k) * s.aside, 0); }
    // In the air there is no ground to keep them on: what settle does fades as she takes off. Played, she may stand with one paw on the arm of a chair or a step lower, and it comes in softly, or all of her would jump level in one picture.
    const loose = Math.max(s.air, s.body ? 1 - soft(k / 0.35) : 0);
    if (k > 0.0005 && k < 0.9995 && s.air < 0.999) { SETTLED.forEach((n, i) => before[i].copy(turns[at[n]])); held.copy(root); settle(down, k, s.hang, Math.min(SOLES.stand, SOLES[s.pose] ?? 0)); SETTLED.forEach((n, i) => turns[at[n]].slerp(before[i], loose)); root.lerp(held, loose); }
    if (s.hang > 0.001) { const base = q2.copy(down.turns[at.root]), first = s.hangs - 1; parent.copy(base); for (let i = 0; i < 6; i += 1) { const id = at[`tail${i + 1}`], sway = life * Math.sin(t * 0.9 - i * 0.7) * (0.015 + 0.035 * i);
      if (i < first) { parent.multiply(turns[id]); continue; }          // so far it still lies on something
      if (first === 0) qa.setFromAxisAngle(SIDE, sway).multiply(hanging[i]); else { const j = Math.min(i, 4); place(down.world[at[`tail${j + 2}`]], a).sub(place(down.world[at[`tail${j + 1}`]], b)).normalize(); b.copy(a); b.y -= DROOP[Math.min(i - first, 3)]; b.normalize(); turnOf_(down.world[id], q1); qa.setFromAxisAngle(SIDE, sway * 0.5).multiply(q.setFromUnitVectors(a, b)).multiply(q1); }
       qb.copy(parent).invert().multiply(qa); turns[id].slerp(qb, s.hang * k); parent.copy(qa); } }
    else if (k > 0.5 && life) for (let i = 4; i <= 6; i += 1) { const id = at[`tail${i}`], flick = Math.max(0, Math.sin(t * 0.47 + 1.3)) ** 6 * Math.sin(t * 5.2 - i * 0.8); turns[id].multiply(q.setFromAxisAngle(UP, 0.10 * (i - 3) * flick * k)); }
    // The scene she is playing (acts.js). Her chest goes forward over forelegs that stay where they stand, then one paw does what the scene says.
    const p = s.play, seated = k > 0.99; if (seated && (p.lean > 0.002 || p.paw)) {
      bones.solve(turns, sizes, root); const fore = [legs[1], legs[3]]; fore.forEach((leg, i) => place(bones.world[leg.ids[2]], stands[i]));
      if (p.lean > 0.002) { turns[at.spine].multiply(roll(-0.45 * p.lean)); turns[at.chest].multiply(roll(-0.55 * p.lean)); turns[at.neck].multiply(roll(0.75 * p.lean)); bones.solve(turns, sizes, root); fore.forEach((leg, i) => { reach(leg, i ? -1 : 1, stands[i], null, 0, 0); }); bones.solve(turns, sizes, root); }
    }
    if (Math.abs(p.wiggle) > 0.001) { turns[at.root].premultiply(q.setFromAxisAngle(UP, 0.075 * p.wiggle)).premultiply(q.setFromAxisAngle(AHEAD, 0.035 * p.wiggle)); turns[at.spine].multiply(q.setFromAxisAngle(UP, -0.07 * p.wiggle)); }
    if (p.lash > 0.001) for (let i = 3; i <= 6; i += 1) turns[at[`tail${i}`]].multiply(q.setFromAxisAngle(UP, 0.17 * Math.sin(t * 5.6 - i * 0.9) * p.lash * soft((i - 2) / 3)));
    // Breath, her ears, and the way her head is turned. Asleep she breathes slowly and deeply; stroked, she purrs.
    // 27 breaths a minute awake and 21 asleep, as healthy cats at home have (Rishniw 2014 and later counts). Every breath goes on from the last, whatever scene begins; a purr has 26 beats a second.
    lungs = (lungs + s.dt * (p.asleep ? 0.35 : 0.45)) % 1; depth += (p.breath - depth) * (1 - Math.exp(-s.dt * 1.5)); const deep = life * Math.sin(2 * Math.PI * lungs) * depth, swell = 1 + 0.011 * deep + (p.purr ? 0.0022 * p.purr * Math.sin(t * 163) : 0); sizes[at.spine] *= swell; sizes[at.chest] /= swell; for (const [i, n] of ["earL", "earR"].entries()) { const side = i ? -1 : 1; turns[at[n]].multiply(q.setFromAxisAngle(UP, side * s.ears[i])).multiply(q.setFromAxisAngle(AHEAD, side * s.fold)); }
    const [yaw, pitch, tilt] = s.head; bones.solve(turns, sizes, root); face(at.neck, yaw * 0.36 + p.nod[0] * 0.3, pitch * 0.30 - 1.36 * p.sink + p.nod[1] * 0.3); bones.solve(turns, sizes, root); face(at.head, yaw * 0.64 + p.nod[0] * 0.7, pitch * 0.70 + 1.22 * p.sink + p.nod[1] * 0.7);          // sink: her neck goes down and her face stays level, as when she lays her head down or creeps up on something
    // Her head to one side: about the way her nose points.
    turns[at.neck].multiply(q.setFromAxisAngle(AHEAD, (tilt + p.nod[2]) * 0.3)); turns[at.head].multiply(q.setFromAxisAngle(AHEAD, (tilt + p.nod[2]) * 0.7));
    if (seated && p.paw && p.paw.share > 0.001) { bones.solve(turns, sizes, root); act(legs[s.paw ? 3 : 1], s.paw ? -1 : 1, p.paw, stands[s.paw]); }
    tailOver(s, k);
    const { skin = s.pose } = down; if (k <= 0.0005) coat.pose("stand", "stand", 0, turns, sizes, root); else if (k >= 0.9995) coat.pose(skin, skin, 0, turns, sizes, root); else coat.pose("stand", skin, k, turns, sizes, root);
  }
}
