// ABOUTME: How the mouse holds itself: its back is one bow from the tail to the neck, its paws stand on the floor, its head goes before it, its ears lie back when it runs, and its tail follows. Plain sums; mouse.js draws what comes out.
// ABOUTME: Its gaits are those of real mice on film: a trot, diagonal legs together, up to about a metre a second, and beyond that bounds, both hind legs together and the back opening and closing with them.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { clamp, mix, soft, wrap } from "../way.js";
import { EAR, EARS, EVERY, FORE, HEAD, HIND, HIP, LEGS, MM, NECK, SHOULDER, TAIL, TAILS, TAIL_BONES, TRUNK_BONES } from "./mouse.js";

const { PI } = Math, FINE = 4;                   // FINE: the bow of its back is added up in steps of so many millimetres
// How it holds itself. rises, lies, falls: how steep its back goes up from the tail, lies in the middle, and goes on to the neck (radians); high: how high its hips are over the floor, back: how far behind the point it stands on (mm); head: which way the head points up; plump: how round it makes itself; long: how far it stretches its back (1: as it was drawn);
// paws: 1 with its hands before its chest; fore, hind: where they and its hind paws stand, against that point; ears: how far they lie back.
export const POSES = {
  stands: { rises: 0.42, lies: 0.10, falls: -0.26, high: 24.5, back: 20, head: -0.16, plump: 1.0, long: 0.98, paws: 0, fore: 27, hind: -8, ears: 0.10 },
  sits: { rises: 1.00, lies: 0.50, falls: -0.55, high: 19.4, back: 6, head: -0.16, plump: 1.24, long: 0.82, paws: 0, fore: 21, hind: 6, ears: 0.20 },
  sniffs: { rises: 0.52, lies: 0.02, falls: -0.50, high: 25, back: 20, head: -0.62, plump: 0.98, long: 1.03, paws: 0, fore: 27, hind: -8, ears: 0.02 },
  up: { rises: 0.35, lies: 1.75, falls: 0.95, high: 23, back: 15, head: 0.10, plump: 1.07, long: 0.93, paws: 1, fore: 24, hind: -4, ears: -0.05 },
  pinned: { rises: 0.20, lies: 0.02, falls: -0.16, high: 17.5, back: 18, head: 0.04, plump: 0.95, long: 0.98, paws: 0, fore: 31, hind: -16, ears: 1.05 },
  runs: { rises: 0.10, lies: 0.02, falls: -0.06, high: 25, back: 24, head: -0.04, plump: 0.92, long: 1.02, paws: 0, fore: 26, hind: -9, ears: 0.95 }
};
const ASIDE = [10.5, 6.6], SOLE = [2.6, 1.8], BALLS = [13, 4];            // how far out it puts its hind and its fore paws, how high the ankle is over the sole, and how far before it the ball of the foot is (mm)
const BENDS = Math.cos(0.42);                                               // so far one link of the tail may turn against the one before it (a cosine)
const [NOSE, LEAST] = [34, 3.6];                                            // how far its nose is from where the head turns, and how far over the floor it stays (mm)

export function scurrier({ bones, uniforms }, floorAt = (x, y) => y) {
  const v3 = () => new THREE.Vector3(), now = { ...POSES.sits }, me = { at: v3(), turn: 0, speed: 0, pose: "sits", looks: 0, nods: 0, tilts: 0, bend: 0, slope: 0, step: 0, bounds: 0, phase: 0 };
  const world = new THREE.Matrix4(), local = new THREE.Matrix4(), rest = new THREE.Matrix4(), spin = new THREE.Quaternion(), size = v3(), euler = new THREE.Euler(0, 0, 0, "YZX"), at = Array.from({ length: TRUNK_BONES }, v3), turns = at.map(() => new THREE.Quaternion());
  const [hip, ankle, knee, way, pole, plane, x, y, z, ball, neck, held] = Array.from({ length: 12 }, v3), basis = new THREE.Matrix4(), headSpin = new THREE.Quaternion(), footSpin = new THREE.Quaternion(), headAt = new THREE.Matrix4(), tail = Array.from({ length: TAIL_BONES }, v3), link = (TAIL / (TAIL_BONES - 1)) * MM; let time = 0, begun = false;
  // The bone i is where these three say, in millimetres from the point it stands on; from: which place of the straight mouse that is.
  function set(i, place, turn, from, wide = 1, frame = world, along_ = 1) { local.compose(held.copy(place).multiplyScalar(MM), turn, size.set(along_, wide, wide)).multiply(rest.makeTranslation(-from[0] * MM, -from[1] * MM, -from[2] * MM)); if (frame) local.premultiply(frame); rows(i); }
  function rows(i) { const e = local.elements; for (let r = 0; r < 3; r += 1) bones[i * 3 + r].set(e[r], e[r + 4], e[r + 8], e[r + 12]); }
  // From one place to another, as a turn: x along, y to the front of the leg, z across the leg's own plane.
  function along(from, to, out) { x.subVectors(to, from).normalize(); y.crossVectors(plane, x).normalize(); z.crossVectors(x, y); return out.setFromRotationMatrix(basis.makeBasis(x, y, z)); }

  // From the numbers of the pose to the row of bones in its back.
  let stretch = 1; function back(bounce, opens) {
    stretch = now.long * (1 - 0.05 * opens); const [a, b, c] = [now.rises + 0.68 * opens, now.lies + 0.08 * opens, now.falls - 0.58 * opens], breath = 1 + 0.010 * Math.sin(time * 13); const each = (FINE / 2) * stretch; let px = 0, py = 0, pz = 0, k = 0, hx = 0, hy = 0, hz = 0;
    for (let s = 0; k < TRUNK_BONES; s += FINE / 2) {
      const u = s / ((TRUNK_BONES - 1) * EVERY), t = clamp(u), up = (1 - t) * (1 - t) * a + 2 * t * (1 - t) * b + t * t * c, side = me.bend * (t - 0.35); if (Math.abs(s - k * EVERY) < 1e-6) { at[k].set(px, py, pz); turns[k].setFromEuler(euler.set(0, side, up)); k += 1; } if (Math.abs(s - HIP[0]) < 1e-6) { hx = px; hy = py; hz = pz; }
      px += Math.cos(up) * Math.cos(side) * each; py += Math.sin(up) * each; pz -= Math.cos(up) * Math.sin(side) * each;
    }
    for (const p of at) p.add(held.set(-now.back - hx, now.high + bounce - hy, -hz)); const round = (i) => mix(1, now.plump * breath, Math.sin(PI * clamp((i + 0.35) / TRUNK_BONES))); at.forEach((p, i) => set(i, p, turns[i], [i * EVERY, 0, 0], round(i), world, stretch)); return round;
  }
  // One leg: hip and ankle are given, the knee is where two bones of their length meet, in front of a hind leg and behind a foreleg, a quarter turn from the way the leg points: so it goes round with the leg and never flips over.
  function leg(n, round, foot, pitch) {
    const hind = n < 2, side = n % 2 ? 1 : -1, { upper, lower } = hind ? HIND : FORE, [i, from] = hind ? [2, HIP] : [5, SHOULDER], w = round(i); hip.set((from[0] - i * EVERY) * stretch, from[1] * w, side * from[2] * w).applyQuaternion(turns[i]).add(at[i]);
    footSpin.setFromEuler(euler.set(0, -side * (hind ? 0.22 : 0.10), pitch)); ankle.set(-BALLS[hind ? 0 : 1], SOLE[hind ? 0 : 1], 0).applyQuaternion(footSpin).add(foot); way.subVectors(ankle, hip); const most = (upper + lower) * 0.985, far = clamp(way.length(), Math.abs(upper - lower) + 2, most); way.normalize(); ankle.copy(hip).addScaledVector(way, far);
    pole.set(-way.y, way.x, 0).multiplyScalar(hind ? 1 : -1); pole.z = side * (hind ? 0.42 : 0.30); pole.addScaledVector(way, -pole.dot(way)).normalize(); plane.crossVectors(way, pole).normalize(); const k = (upper * upper - lower * lower + far * far) / (2 * far), h = Math.sqrt(Math.max(0, upper * upper - k * k)); knee.copy(hip).addScaledVector(way, k).addScaledVector(pole, h); if (!hind) plane.negate();
    set(LEGS + n * 3, hip, along(hip, knee, spin), [0, 0, 0]); set(LEGS + n * 3 + 1, knee, along(knee, ankle, spin), [upper, 0, 0]); set(LEGS + n * 3 + 2, ankle, footSpin, [0, 0, 0]);
  }
  // Where a paw is in its step. off: how far it is ahead of the left hind one; gives how far it is before its middle, how high, and how the foot is held.
  const step = { x: 0, y: 0, pitch: 0 }; function steps(off, reach, stays, lift, hind) {
    const u = ((me.phase + off) % 1 + 1) % 1; if (u < stays) { const w = u / stays; step.x = reach * (1 - 2 * w); step.y = 0; step.pitch = -(hind ? 1.05 : 0.7) * soft((w - 0.45) / 0.55); } else { const w = (u - stays) / (1 - stays); step.x = -reach * Math.cos(PI * soft(w)); step.y = lift * Math.sin(PI * w) ** 0.8; step.pitch = mix(hind ? -1.05 : -0.7, 0.22, soft(w * 1.3)); } return step;
  }

  // Turns a way back towards another one until it is no further off than BENDS.
  function bends(x, way) { const c = x.dot(way); if (c >= BENDS) return; y.copy(x).addScaledVector(way, -c); if (y.lengthSq() < 1e-8) y.set(-way.z, 0, way.x); y.normalize(); x.copy(way).multiplyScalar(BENDS).addScaledVector(y, Math.sqrt(1 - BENDS * BENDS)); }
  // The tail: the first link goes the way the back ends, every other one follows the one before it, sinks, and comes to rest on the floor.
  function drags(dt) {
    const steps_ = Math.max(1, Math.round(dt * 120)), h = dt / steps_; ball.set(1, 0, 0).applyQuaternion(turns[0]); if (held_ > 0.01) ball.applyAxisAngle(y.set(0, 1, 0), held_ * 0.85 * Math.sin(time * 13)); ball.transformDirection(world).negate(); neck.copy(at[0]).multiplyScalar(MM).applyMatrix4(world).add(me.at);
    if (!begun) { tail.forEach((p, i) => p.copy(neck).addScaledVector(ball, i * link)); begun = true; }
    for (let q = 0; q < steps_; q += 1) {
      tail[0].copy(neck); way.copy(ball); for (let i = 1; i < TAIL_BONES; i += 1) {
        const p = tail[i], stiff = 1 - Math.exp(-h * 60 * mix(0.62, 0.05, soft((i - 1) / 5))); p.y -= h * 0.32; x.subVectors(p, tail[i - 1]).normalize(); x.lerp(way, stiff).normalize(); bends(x, way); p.copy(tail[i - 1]).addScaledVector(x, link); const low = floorAt(p.x, me.at.y, p.z) + mix(2.6, 1.0, i / TAIL_BONES) * MM; if (p.y < low) { p.y = low; x.subVectors(p, tail[i - 1]).normalize(); p.copy(tail[i - 1]).addScaledVector(x, link); if (p.y < low) p.y = low; } way.copy(x);
      }
    }
    for (let i = 0; i < TAIL_BONES; i += 1) { x.subVectors(tail[Math.max(0, i - 1)], tail[Math.min(TAIL_BONES - 1, i + 1)]).normalize(); z.set(-x.z, 0, x.x).normalize(); y.crossVectors(z, x); spin.setFromRotationMatrix(basis.makeBasis(x, y, z)); local.compose(held.subVectors(tail[i], me.at), spin, size.set(1, 1, 1)).multiply(rest.makeTranslation((i * TAIL * MM) / (TAIL_BONES - 1), 0, 0)); rows(TAILS + i); }
  }

  // What its head does while it stands: small quick turns with a rest between them, never slow ones, the nose always at work, and now and then an ear that flicks. low: it has its nose on the floor and goes over it from side to side.
  const some = (a, b) => a + (b - a) * Math.random(), glance = { yaw: 0, nod: 0, tilt: 0, left: 0, sniffs: 0, flick: [0, 0] }, head = { yaw: 0, nod: 0, tilt: 0 };
  function looksAbout(dt, still) {
    const low = me.pose === "sniffs"; if ((glance.left -= dt) < 0) { glance.left = low ? some(0.14, 0.42) : some(0.30, 1.1); const to = Math.sign(some(-1, 1) - 0.8 * Math.sign(glance.yaw)) || 1; glance.yaw = to * some(0.15, 1) * (low ? 0.42 : me.pose === "up" ? 1.05 : 0.6); glance.nod = low ? some(-0.03, 0.10) : some(-0.14, 0.22); glance.tilt = some(-0.12, 0.12); glance.sniffs = Math.random() < 0.75 ? 1 : 0; if (Math.random() < 0.35) glance.flick[Math.random() < 0.5 ? 0 : 1] = some(0.25, 0.6); }
    const quick = 1 - Math.exp(-dt * (low ? 20 : 30)); for (const key of ["yaw", "nod", "tilt"]) head[key] += (glance[key] * still - head[key]) * quick; for (const n of [0, 1]) glance.flick[n] *= Math.exp(-dt * 7); sniffing += (glance.sniffs * still - sniffing) * (1 - Math.exp(-dt * 8)); uniforms.uWhisk.value = 0.10 + 0.20 * sniffing * Math.sin(time * 58) - 0.35 * (1 - still);
  }
  let sniffing = 0, held_ = 0;          // held_: how much it is held down and struggles

  // me: where it stands (at), which way it goes (turn), how fast (speed), what it does (pose), and where it looks: aside (looks), up (nods), how far it holds its head to one side (tilts).
  const feet = v3(); let last = 0, spun = 0; function update(dt) {
    time += dt; const by = begun ? wrap(me.turn - last) / Math.max(dt, 1e-3) : 0; last = me.turn; spun += (by - spun) * (1 - Math.exp(-dt * 14)); const fast = Math.abs(me.speed), goes = Math.max(fast, Math.min(0.35, Math.abs(spun) * 0.03)), moves = soft(goes / 0.10), wild = soft((fast - 0.9) / 0.7), want = POSES[moves > 0.5 && fast > 0.25 ? "runs" : me.pose], quick = 1 - Math.exp(-dt * 15);
    for (const key of Object.keys(now)) now[key] += (want[key] - now[key]) * quick; held_ += ((me.pose === "pinned" ? 1 : 0) - held_) * quick; const squirms = held_ * soft(0.35 + 0.9 * Math.sin(time * 4.7) + 0.5 * Math.sin(time * 2.9)); me.bend += (clamp(spun * 0.10, -0.9, 0.9) + 0.62 * squirms * Math.sin(time * 21) - me.bend) * quick; me.bounds += (wild - me.bounds) * quick;
    const often = fast < 0.9 ? 3.2 + 6.2 * goes : 8.8 + 1.3 * (fast - 0.9), stays = mix(0.55, 0.30, me.bounds), reach = Math.min(30, ((goes / often) * stays * 0.5) / MM); me.phase += dt * (often * (moves > 0.02 ? 1 : 0) + 6.5 * squirms); const opens = me.bounds * Math.cos(2 * PI * me.phase), bounce = me.bounds * 3.4 * Math.sin(2 * PI * (me.phase - 0.10)) + (1 - me.bounds) * moves * 0.8 * Math.sin(4 * PI * me.phase);
    const rocks = me.bounds * 0.10 * Math.sin(2 * PI * me.phase + 0.6); world.makeRotationFromEuler(euler.set(0, me.turn, me.slope + rocks)); const round = back(bounce, opens);
    // Trotting, the diagonal legs go together; bounding, both hind legs land close after each other and then both forelegs.
    for (let n = 0; n < 4; n += 1) {
      const hind = n < 2, side = n % 2 ? 1 : -1, off = mix([0, 0.5, 0.5, 0][n], [0, 0.07, 0.54, 0.44][n], me.bounds), s = steps(off, reach, stays, hind ? 6.5 : 5.5, hind); const under = hind ? now.hind : now.fore, puts = Math.min(4, 0.4 * Math.abs(under - (hind ? want.hind : want.fore))); feet.set(under + moves * s.x + squirms * 11 * Math.sin(2 * PI * (me.phase + off)), moves * s.y + (1 - moves) * puts + squirms * 4 * Math.max(0, Math.cos(2 * PI * (me.phase + off))), side * mix(ASIDE[hind ? 0 : 1], ASIDE[hind ? 0 : 1] * 0.82, me.bounds)); let pitch = moves * s.pitch - rocks; feet.y -= feet.x * rocks;
      if (!hind && now.paws > 0.001) { const w = soft(now.paws); held.set(at[5].x + 13, at[5].y - 6 + 1.2 * Math.sin(time * 9 + n), side * 4.6); feet.lerp(held, w); pitch = mix(pitch, -0.95, w); } leg(n, round, feet, pitch);
    }
    // The head goes on from the neck and is held by itself: a mouse that runs keeps it level, one that sniffs moves it in small quick jerks.
    neck.set((NECK - (TRUNK_BONES - 1) * EVERY) * stretch, 0, 0).applyQuaternion(turns[TRUNK_BONES - 1]).add(at[TRUNK_BONES - 1]); const lowest = Math.asin(clamp((LEAST + 2.7 - neck.y) / NOSE, -1, 1)); looksAbout(dt, 1 - moves); headSpin.setFromEuler(euler.set(me.tilts + head.tilt, me.looks + head.yaw + me.bend * 0.6, Math.max(lowest, now.head + me.nods + head.nod + 0.030 * sniffing * Math.sin(time * 58) - me.slope))); set(HEAD, neck, headSpin, [NECK, 0, 0]); headAt.copy(local);
    for (const [n, side] of [[0, -1], [1, 1]]) { const lies = clamp(now.ears + glance.flick[n], -0.3, 1.2), q = new THREE.Quaternion().setFromAxisAngle(x.set(0, 0, 1), 0.18 + 0.95 * lies).multiply(spin.setFromAxisAngle(x.set(1, 0, 0), side * (0.42 + 0.25 * lies))).multiply(footSpin.setFromAxisAngle(x.set(0, 1, 0), -side * (0.88 + 0.40 * lies))); local.compose(held.set(EAR[0] * MM, EAR[1] * MM, side * EAR[2] * MM), q, size.set(1, 1, 1)).premultiply(headAt); rows(EARS + n); }
    drags(dt); uniforms.uAt.value.copy(me.at); uniforms.uFloor.value = me.at.y; const c = Math.cos(me.turn), s = Math.sin(me.turn), middle = (at[1].x + neck.x) / 2, long = (neck.x - at[0].x) / 2; uniforms.uUnder.value.set(me.at.x + c * middle * MM, me.at.y, me.at.z - s * middle * MM); uniforms.uLies.value.set((long + 16) * MM, 23 * now.plump * MM, c, s);
  }
  // Puts it somewhere at once, with its tail straight behind it.
  function place(px, py, pz, turn) { me.at.set(px, py, pz); me.turn = last = turn; spun = 0; begun = false; Object.assign(now, POSES[me.pose]); }
  return { me, update, place };
}
