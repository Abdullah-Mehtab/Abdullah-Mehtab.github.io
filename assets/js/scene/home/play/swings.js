// ABOUTME: What hangs and swings when Cassie touches it: the net of onions in the store across the road, on a string from the ceiling, and the balance on the counter there. She bats at the net on her hind legs and hits it again when it comes back; a pan of the balance goes down under her paw, and the beam rocks until it is level again.
// ABOUTME: Plain sums on pendulums: a long string swings slowly, a short chain quickly. Whatever of her they meet they go round.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { rearer } from "./upright.js";
import { clamp, mix, soft, wrap } from "../way.js";

const G = 9.81, STEP = 1 / 120;
// How long each hangs down to its middle, how thick it is there and how far up and down that goes, how fast it tires (a share a second), and how far it swings out at the most: metres. over: so high the middle of the net is over the floor.
const NET = { long: 2.03, over: 0.768, thick: 0.115, tall: 0.19, tires: 0.22, most: 0.45 }, PAN = { long: 0.375, thick: 0.092, tall: 0.36, tires: 0.9, most: 0.17 };
// The beam: how fast it rocks, how fast it tires, and how far it goes until a pan touches the counter (radians). PRESSED: how fast it goes under her paw.
const [ROCKS, CALMS, TOUCHES, PRESSED] = [25, 0.75, 0.40, 3.4];
const ONIONS = { tones: [150, 270], rings: 0.04, knock: 0.95, loud: 0.4 }, BRASS = { tones: [2460, 3910, 5630], rings: 0.38, knock: 0.12, loud: 0.3 };
// She bats at the net: how high her shoulders go for it, how far from its string she is before that and meanwhile (metres); how often, and how fast it goes off (m/s). Seconds: she is up; her paw is there, behind it, back again; she has had enough.
const [UP, BEFORE, CLOSE, TIMES, HIT] = [0.23, 0.55, 0.40, 3, 0.95], [RISES, OUT, THROUGH, BACK, ENOUGH, LOOKS] = [0.38, 0.10, 0.07, 0.17, 5.5, 2.2];          // and so long she looks after it
// Her body in balls, for what she walks into: part of her, ahead of it, high, thick.
const BODY = [["chest", 0.02, 0.18, 0.09], ["hips", 0, 0.18, 0.09], ["chest", 0.17, 0.30, 0.065], ["chest", 0.05, 0.06, 0.05]];

// lists: the parts by name, of the house and of the city.
export function swinging(lists, walker, solid, sound, begins) {
  const v3 = () => new THREE.Vector3(), { me } = walker, stand = rearer(walker, solid), parts = Object.assign({}, ...lists), DOWN = new THREE.Vector3(0, -1, 0), ALONG = new THREE.Vector3(0, 0, 1), way = v3(), q = new THREE.Quaternion(), a = v3(), middle = v3(), UPWARDS = new THREE.Vector3(0, 1, 0), seen = v3(); let after = 0;
  const hang = (name, kind) => { const mesh = parts[name], { home, rest } = mesh.userData; return { mesh, ...kind, home, rest, pivot: home.clone(), x: 0, z: 0, vx: 0, vz: 0, twist: 0, spins: 0, still: true }; };
  const net = hang("hungNet", NET), pans = ["hungPanOne", "hungPanTwo"].map((name) => hang(name, PAN)), beam = { mesh: parts.hungBeam, ...parts.hungBeam.userData, a: 0, v: 0, still: true }, ends = pans.map(({ home }) => home.clone().sub(beam.home).applyQuaternion(beam.rest.clone().invert())), hung = [net, ...pans];

  // Where the middle of such a thing is.
  const middleOf = (h, out = middle) => out.set(h.pivot.x + h.x, h.pivot.y - Math.sqrt(h.long * h.long - h.x * h.x - h.z * h.z), h.pivot.z + h.z);
  function shows(h) { middleOf(h, way).sub(h.pivot).divideScalar(h.long); h.mesh.position.copy(h.pivot); h.mesh.quaternion.setFromUnitVectors(DOWN, way).multiply(q.setFromAxisAngle(UPWARDS, h.twist)).multiply(h.rest); }
  function rocks() { q.setFromAxisAngle(ALONG, beam.a); beam.mesh.quaternion.copy(beam.rest).multiply(q); pans.forEach((pan, i) => { pan.pivot.copy(ends[i]).applyQuaternion(beam.mesh.quaternion).add(beam.home); shows(pan); }); }
  function pushed(h, vx, vz, spins = 0) { h.vx += vx; h.vz += vz; h.spins += spins; h.still = false; }

  // One of the balls she is made of: whatever hangs there gives way to it, at least as fast as it comes. up: how far her shoulders are above where they are as she walks.
  function meets(h, [part, ahead, high, thick], up) {
    const [x, y, z] = me[part].at, c = Math.cos(me.turn), s = Math.sin(me.turn), bx = x + c * ahead, by = y + high + (part === "chest" ? up : 0), bz = z - s * ahead, down = (h.pivot.y - by) / h.long; if (Math.abs(down - 1) * h.long > h.tall + thick || down < 0.2) return;
    // The chains of a pan come together at the top.
    const k = Math.min(down, 1), wide = h === net ? h.thick : h.thick * k; let dx = h.pivot.x + h.x * k - bx, dz = h.pivot.z + h.z * k - bz; const far = Math.hypot(dx, dz), deep = wide + thick - far; if (deep <= 0) return; if (far < 1e-4) { dx = c; dz = -s; } else { dx /= far; dz /= far; }
    h.x += (dx * deep) / k; h.z += (dz * deep) / k; const need = Math.max(0, (me.speed * (c * dx - s * dz)) / k) - (h.vx * dx + h.vz * dz); if (need > 0) { h.vx += dx * need; h.vz += dz * need; } h.still = false;
  }
  function swings(h, dt) {
    const w = G / h.long; h.vx += (-w * h.x - h.tires * h.vx) * dt; h.vz += (-w * h.z - h.tires * h.vz) * dt; h.x += h.vx * dt; h.z += h.vz * dt; h.spins += (-3.5 * h.twist - 0.9 * h.spins) * dt; h.twist += h.spins * dt;
    const far = Math.hypot(h.x, h.z); if (far > h.most) { const k = h.most / far, out = (h.vx * h.x + h.vz * h.z) / far; h.x *= k; h.z *= k; if (out > 0) { h.vx -= (out * h.x) / h.most; h.vz -= (out * h.z) / h.most; } }
    if (far + Math.hypot(h.vx, h.vz) + Math.abs(h.twist) * 0.05 + Math.abs(h.spins) * 0.05 < 0.004) Object.assign(h, { x: 0, z: 0, vx: 0, vz: 0, twist: 0, spins: 0, still: true });
  }
  // The beam is stopped by the counter as soon as one of its pans gets there.
  function level(dt) { beam.v += (-ROCKS * beam.a - CALMS * beam.v) * dt; beam.a += beam.v * dt; if (Math.abs(beam.a) > TOUCHES) { beam.a = Math.sign(beam.a) * TOUCHES; if (beam.a * beam.v > 0) { if (Math.abs(beam.v) > 0.4) sound.knock(BRASS, clamp(Math.abs(beam.v) / 5, 0.1, 0.8), middleOf(pans[beam.a * ends[0].x < 0 ? 0 : 1])); beam.v *= -0.35; } } if (Math.abs(beam.a) + Math.abs(beam.v) < 0.004) { beam.a = beam.v = 0; beam.still = true; } }

  // What she can get at from where she is: a pan of the balance, which she only has to touch, or the net, for which she has to stand up. at: where the word stands.
  function near() {
    let best = null; const face = (x, z) => Math.abs(wrap(Math.atan2(me.at[2] - z, x - me.at[0]) - me.turn));
    for (const pan of pans) { const { x, y, z } = middleOf(pan), far = Math.hypot(x - me.at[0], z - me.at[2]), up = y - me.at[1]; if (far > 0.75 || up < -0.05 || up > 0.4 || face(x, z) > 1.6) continue; const cost = far + 0.3 * face(x, z); if (!best || cost < best.cost) best = { cost, pan, does: "swat", at: [x, y + 0.03, z] }; }
    const { x, y, z } = net.home, floor = y - net.long - net.over, dx = x - me.at[0], dz = z - me.at[2], far = Math.hypot(dx, dz); if (far < 1.05 && far > 0.12 && Math.abs(me.at[1] - floor) < 0.12 && face(x, z) < 1.9) { const cost = far + 0.3 * face(x, z); if (!best || cost < best.cost) best = { cost, net: true, does: "swat", at: middleOf(net).toArray() }; } return best;
  }
  // Her paw on a pan: it goes down, and the string of the other one comes up.
  function presses(pan) { const side = Math.sign(ends[pans.indexOf(pan)].x), { x, z } = middleOf(pan), dx = x - me.at[0], dz = z - me.at[2], far = Math.hypot(dx, dz) || 1; beam.v = -side * PRESSED; beam.still = false; pushed(pan, (dx / far) * 0.35, (dz / far) * 0.35, 1.5); sound.knock(BRASS, 0.45, middle); }
  // On her hind legs before the net: she hits it with one paw and then the other, each time as it comes to her.
  function bats() {
    const { home } = net, to = Math.atan2(me.at[2] - home.z, home.x - me.at[0]), c = Math.cos(to), s = -Math.sin(to), y = home.y - net.long - net.over, stands = (d) => { const x = home.x - c * d, z = home.z - s * d; return [x, solid.floor(x, y + 0.3, z, 0.8) ?? y, z]; }, { paws } = stand, rest = [v3(), v3()], goal = v3(); after = LOOKS; let hits = 0, now = -1, one = 0, met = false; if (stands(BEFORE)[1] - y > 0.1) return;
    stand.begin({ way: to, up: UP, rises: RISES, before: stands(BEFORE), close: stands(CLOSE) }, (t, dt) => {
      const [x, high, z] = me.chest.at, up = UP * soft(t / RISES); paws.forEach((paw, i) => { const aside = (i ? -1 : 1) * 0.05; rest[i].set(x + c * 0.13 - s * aside, high + 0.25 + up + 0.015 * Math.sin(t * 7 + i * 2), z + s * 0.13 + c * aside); });
      const { x: nx, y: ny, z: nz } = middleOf(net), along = net.x * c + net.z * s, comes = net.vx * c + net.vz * s; if (now < 0 && t > RISES && hits < TIMES && along + comes * OUT < 0.07 && comes < 0.25) { now = 0; met = false; }
      paws.forEach((paw, i) => {
        paw.share = soft((t - 0.05) / RISES); paw.fold = -0.95; paw.toe = -0.25; paw.steep = 0.6; if (now < 0 || i !== one) { paw.at.copy(rest[i]); return; }
        // The near side of the net, and a hand's breadth further.
        goal.set(nx - c * net.thick, Math.min(ny - 0.05, rest[i].y + 0.22), nz - s * net.thick); if (now < OUT) { const e = soft(now / OUT); paw.at.lerpVectors(rest[i], goal, e); paw.at.y += 0.05 * Math.sin(Math.PI * e); paw.fold = mix(-0.95, -0.15, e); } else if (now < OUT + THROUGH) { paw.at.copy(goal); paw.fold = -0.15; } else { const e = soft((now - OUT - THROUGH) / BACK); paw.at.lerpVectors(goal, rest[i], e); paw.fold = mix(-0.15, -0.95, e); }
      });
      if (now >= 0) { now += dt; if (!met && now >= OUT) { met = true; hits += 1; paws[one].at.copy(goal); const aside = (one ? 1 : -1) * 0.16; pushed(net, c * (HIT - comes) + s * aside, s * (HIT - comes) - c * aside, (one ? 1 : -1) * 1.6); sound.knock(ONIONS, 0.5, middleOf(net)); } if (now > OUT + THROUGH + BACK) { now = -1; one = 1 - one; } }
      return t > ENOUGH || (hits >= TIMES && now < 0);
    }, begins);
  }

  // asked: somebody wants something else of her.
  function update(dt, asked) {
    stand.update(dt, asked); if (after > 0) { if (!stand.busy) after -= dt; if (after > 0 && !(asked && !stand.busy)) me.watches = middleOf(net, seen); else { after = 0; if (me.watches === seen) me.watches = null; } } const up = stand.rears?.up ?? 0; for (const h of hung) { if (Math.hypot(me.at[0] - h.pivot.x, me.at[2] - h.pivot.z) < 1.2) for (const ball of BODY) if (h !== net || !stand.busy) meets(h, ball, up); }
    const span = Math.min(dt, 0.05), many = Math.ceil(span / STEP); if (!beam.still) for (let i = 0; i < many; i += 1) level(span / many); for (const h of hung) if (!h.still) for (let i = 0; i < many; i += 1) swings(h, span / many); if (!beam.still || pans.some(({ still }) => !still)) rocks(); if (!net.still) shows(net);
  }
  function rests() { for (const h of hung) Object.assign(h, { x: 0, z: 0, vx: 0, vz: 0, twist: 0, spins: 0, still: true }); beam.a = beam.v = 0; beam.still = true; rocks(); shows(net); }
  rests(); return { net, pans, beam, near, bats, presses, update, rests, middleOf, meshes: [...hung.map(({ mesh }) => mesh), beam.mesh], get rears() { return stand.rears; }, get busy() { return stand.busy; } };
}
