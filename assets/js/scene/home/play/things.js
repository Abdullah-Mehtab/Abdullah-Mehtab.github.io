// ABOUTME: The small things that stand loose in the house and the city. Each is a real body: it slides when a paw pushes it, tips over the edge of a table, tumbles, bounces, rolls and comes to rest, and sounds of what it is made of.
// ABOUTME: Plain sums on what is solid (solid.js); only the ones that move cost anything.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { clamp } from "../way.js";

const G = 9.81, UP = new THREE.Vector3(0, 1, 0), STEP = 1 / 240, CLEAR = 0.004;          // CLEAR: so far before a wall its middle stops at the latest
// How much a thing bounces, how hard it is to slide it, how fast its spin tires while it lies on something (a share a second), and what it sounds like: the tones it rings with (Hz), for how long (s), and how much of it is a dull knock.
// uneven: how far its weight lies beside its middle, in metres. An orange never rolls quite straight and rocks a little before it lies still.
const KINDS = {
  cup: { bounce: 0.32, grips: 0.32, tires: 2.2, tones: [2350, 3620, 5210], rings: 0.16, knock: 0.35, loud: 0.5 }, glass: { bounce: 0.30, grips: 0.28, tires: 2.0, tones: [3150, 4870, 7240], rings: 0.24, knock: 0.18, loud: 0.42 }, jar: { bounce: 0.25, grips: 0.35, tires: 2.2, tones: [1480, 2630, 3900], rings: 0.12, knock: 0.6, loud: 0.5 }, clay: { bounce: 0.15, grips: 0.52, tires: 2.6, tones: [540, 910, 1460], rings: 0.075, knock: 0.8, loud: 0.55 },
  tin: { bounce: 0.36, grips: 0.30, tires: 2.2, tones: [880, 1710, 2590, 3370], rings: 0.30, knock: 0.3, loud: 0.45 }, wood: { bounce: 0.3, grips: 0.42, tires: 2.2, tones: [620, 1130], rings: 0.05, knock: 0.9, loud: 0.5 }, soft: { bounce: 0.18, grips: 0.5, tires: 1.5, tones: [190], rings: 0.05, knock: 0.8, loud: 0.35 }, fruit: { bounce: 0.38, grips: 0.5, tires: 0.9, uneven: 0.0007, tones: [165, 290], rings: 0.04, knock: 0.9, loud: 0.4 },
  ball: { bounce: 0.62, grips: 0.45, tires: 0.7, tones: [420, 760], rings: 0.05, knock: 0.7, loud: 0.45 }
};

// lists: the parts by name, of the house and of the city.
export function looseThings(lists, solid, sound) {
  const v3 = () => new THREE.Vector3(), things = [], a = v3(), b = v3(), r = v3(), n = v3(), u = v3(), t_ = v3(), q = new THREE.Quaternion(), ball = [0, 0, 0], way = [0, 0, 0];
  for (const parts of lists) for (const [name, mesh] of Object.entries(parts)) {
    const m = /^loose\d+_(\w+)_(\d+)_(\d+)$/.exec(name); if (!m) continue; const kind = KINDS[m[1]] || KINDS.wood, high = m[2] / 1000, wide = m[3] / 1000, round = m[1] === "ball" || m[1] === "fruit" || (m[1] === "soft" && Math.abs(high - 2 * wide) < 0.012), mid = round ? wide - (kind.uneven || 0) : high / 2;
    // The points it touches things with, each a small ball: one for what is round, a ring at its foot and one at its top for the rest.
    const knob = round ? wide : Math.min(wide * 0.45, high * 0.3, 0.02), dots = []; if (round) dots.push(new THREE.Vector3(0, wide - mid, 0)); else for (const y of [-mid + knob, high - mid - knob]) for (let k = 0; k < 6; k += 1) { const w = (k * Math.PI) / 3 + (y > 0 ? 0.5 : 0); dots.push(new THREE.Vector3((wide - knob) * Math.cos(w), y, (wide - knob) * Math.sin(w))); }
    // It stands on the point its part is hung on. Its middle, about which it turns, is higher.
    mesh.updateMatrixWorld(); const stands = mesh.getWorldPosition(v3()), turn = mesh.getWorldQuaternion(new THREE.Quaternion()); things.push({ mesh, name: m[1], kind, high, wide, mid, round, dots, knob, eases: round ? 0.4 * wide * wide : (wide * wide) / 4 + (high * high) / 12, home: stands.clone(), rest: turn.clone(), at: stands.clone().addScaledVector(UP, mid), turn, v: v3(), w: v3(), asleep: true, still: 0, quiet: 0 });
  }
  const rounds = things.filter(({ round }) => round);
  // A soft dark spot under each: the light on floors and tables is painted and knows nothing of what stands loose. The scale upwards, which a flat thing has no use for, says how dark it is.
  const spots = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    vertexShader: "varying vec3 vAt; void main() { vAt = vec3(position.x, instanceMatrix[1][1], position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4((instanceMatrix * vec4(position.x, 0.0, position.z, 1.0)).xyz, 1.0); }",
    fragmentShader: "varying vec3 vAt; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, vAt.y * (1.0 - smoothstep(0.25, 1.0, length(vAt.xz)))); }" }), things.length), lies = new THREE.Matrix4(); spots.frustumCulled = false; spots.renderOrder = 4;
  function show(t) {
    // Where it is drawn: the point it once stood on, turned about its middle.
    a.set(0, -t.mid, 0).applyQuaternion(t.turn).add(t.at); const { parent } = t.mesh; if (parent) { t.mesh.position.copy(parent.worldToLocal(b.copy(a))); parent.getWorldQuaternion(q).invert(); t.mesh.quaternion.copy(q).multiply(t.turn); } else { t.mesh.position.copy(a); t.mesh.quaternion.copy(t.turn); }
    const f = solid.floor(t.at.x, t.at.y + 0.01, t.at.z, 3), up = Math.abs(a.set(0, 1, 0).applyQuaternion(t.turn).y), over = f === null ? 9 : Math.max(0, t.at.y - f - (t.round ? t.wide : t.mid * up + t.wide * (1 - up))), wide = (t.round ? t.wide * 0.9 : Math.max(t.wide, t.high * 0.45 * (1 - up))) * 1.5 + over * 0.25; lies.makeScale(wide, 0.6 * clamp(1 - over / 0.8), wide).setPosition(t.at.x, (f ?? -99) + 0.004, t.at.z); spots.setMatrixAt(things.indexOf(t), lies); spots.instanceMatrix.needsUpdate = true;
  }
  // What is round takes along the round ones that touch it: one of them may lie on it.
  function wake(t) { t.asleep = false; t.still = 0; if (t.round) for (const o of rounds) if (o.asleep && o.at.distanceTo(t.at) < o.wide + t.wide + 0.002) wake(o); }

  // The nearest one that she can get her paw to: before her, or close by on any side, for she turns to it; on what she stands on or up to her shoulders.
  function near(me, far = 0.9) { let best = null; for (const t of things) { const dx = t.at.x - me.at[0], dz = t.at.z - me.at[2], dy = t.at.y - t.mid - me.at[1], d = Math.hypot(dx, dz); if (d > far || dy < -0.14 || dy > 0.46) continue; const off = Math.abs(Math.atan2(Math.sin(Math.atan2(-dz, dx) - me.turn), Math.cos(Math.atan2(-dz, dx) - me.turn))); if (off > 1.6 && d > 0.6) continue; if (!solid.sees(me.at[0], me.at[1] + 0.3, me.at[2], t.at.x, t.at.y + 0.03, t.at.z)) continue; const cost = d + off * 0.3 + (d < 0.25 ? 0.5 : 0); if (!best || cost < best.cost) best = { t, cost }; } return best?.t ?? null; }
  // Which way to push it so that it goes over the nearest edge, as cats like it: no further aside than SIDEWAYS from the way she faces. far: how far that edge is, or null where there is none.
  // What stands in the way is looked for low, where a lip would hold it and the rim of a tray does not. Past the edge there has to be room for all of it: the crack between the top of a wall and the neighbour behind it is no edge.
  const SIDEWAYS = 1.35; function over(t, aim) {
    const { x, y, z } = t.at, low = y - Math.min(t.mid, t.wide) / 2, high = y + Math.max(0, t.wide - t.mid), ends = (px, pz) => solid.floor(px, y, pz, t.mid + 0.12) === null; let best = null;
    for (let i = -9; i <= 9; i += 1) { const turn = aim + (i / 9) * SIDEWAYS, dx = Math.cos(turn), dz = -Math.sin(turn), open = solid.ray(x, low, z, dx, 0, dz, 0.95)?.t ?? 0.95; for (let d = 0.04; d < open; d += 0.04) { const px = x + dx * d, pz = z + dz * d, ox = px + dx * t.wide, oz = pz + dz * t.wide; if (!ends(px, pz) || !ends(ox, oz) || solid.touches(ox, high, oz, t.wide)) continue; if (solid.floor(px, y, pz, 12) === null) break; const cost = d + Math.abs(i / 9) * 0.3; if (!best || cost < best.cost) best = { turn, far: d, cost }; break; } }
    return best ?? { turn: aim + 0.4 * (Math.random() < 0.5 ? -1 : 1), far: null };
  }

  // Moves its middle so far along a way (backwards if far is less than nothing), but never through anything: whatever pushes it, it stays on this side of a wall.
  function goes(t, along, far) { const s = far < 0 ? -1 : 1, h = solid.ray(t.at.x, t.at.y, t.at.z, along.x * s, along.y * s, along.z * s, far * s + CLEAR); t.at.addScaledVector(along, h ? s * Math.max(0, Math.min(far * s, h.t - CLEAR)) : far); }

  // Something round that moves touches it: her paw, a leg, her chest. at, r: where and how thick; v: how fast. The thing gets out of its way at least as fast as it comes. Tells whether it did touch.
  function touch(at, thick, v, only = null) {
    let hit = null; for (const t of only ? [only] : things) {
      if (Math.abs(t.at.x - at.x) > 0.4 || Math.abs(t.at.z - at.z) > 0.4 || Math.abs(t.at.y - at.y) > 0.5) continue; a.copy(at).sub(t.at); q.copy(t.turn).invert(); b.copy(a).applyQuaternion(q); let deep;
      if (t.round) { const l = b.length() || 1e-6; deep = thick + t.wide - l; n.copy(a).multiplyScalar(-1 / l); }
      else { const flat = Math.hypot(b.x, b.z) || 1e-6, side = flat - t.wide, top = Math.abs(b.y) - (b.y > 0 ? t.high - t.mid : t.mid); if (side > top) { deep = thick - Math.hypot(Math.max(side, 0), Math.max(top, 0)) - Math.min(side, 0); n.set(-b.x / flat, 0, -b.z / flat); } else { deep = thick - top; n.set(0, b.y > 0 ? -1 : 1, 0); if (side > 0) deep -= side; } n.applyQuaternion(t.turn); }
      if (deep <= 0) continue; hit = t; if (t.asleep && v.dot(n) < 0.02) continue; wake(t); goes(t, n, Math.min(deep, 0.02)); r.copy(n).multiplyScalar(-t.wide).setY(clamp(at.y - t.at.y, -t.mid, t.mid)); u.copy(t.w).cross(r).add(t.v); const need = v.dot(n) - u.dot(n); if (need <= 0) continue; const arm = b.copy(r).cross(n), push = need / (1 + arm.lengthSq() / t.eases); t.v.addScaledVector(n, push); t.w.addScaledVector(arm, push / t.eases); if (need > 0.5 && t.quiet <= 0) { sound.knock(t.kind, clamp(need / 5, 0.08, 0.6), t.at); t.quiet = 0.12; }
    } return hit;
  }

  function step(t, h) {
    t.v.y -= G * h; const fast = t.v.length(); if (fast > 1e-6) goes(t, a.copy(t.v).divideScalar(fast), fast * h); const spin = t.w.length(); if (spin > 1e-4) t.turn.premultiply(q.setFromAxisAngle(a.copy(t.w).divideScalar(spin), spin * h)).normalize(); let held = 0, loudest = 0;
    for (const d of t.dots) {
      r.copy(d).applyQuaternion(t.turn); ball[0] = t.at.x + r.x; ball[1] = t.at.y + r.y; ball[2] = t.at.z + r.z; let deep;
      // A wall may be thinner than a finger. What lies between its middle and this point has the point behind it, and out it comes on this side.
      const long = r.length(), wall = t.round ? null : solid.ray(t.at.x, t.at.y, t.at.z, r.x / long, r.y / long, r.z / long, long); if (wall) { n.set(wall.nx, wall.ny, wall.nz); deep = (wall.t / long - 1) * r.dot(n) + t.knob; } else { deep = solid.push(ball, t.knob, way); n.set(...way); }
      if (deep < 1e-5) continue; held += 1; goes(t, n, deep * (t.round ? 1 : 0.55)); r.addScaledVector(n, -t.knob);
      u.copy(t.w).cross(r).add(t.v); const into = u.dot(n); if (into >= 0) continue; const arm = a.copy(r).cross(n), eased = 1 + arm.lengthSq() / t.eases, j = (-(1 + (into < -0.45 ? t.kind.bounce : 0)) * into) / eased; loudest = Math.max(loudest, -into); t.v.addScaledVector(n, j); t.w.addScaledVector(arm, j / t.eases);
      // It rubs against what it lies on, but never more than stops it there.
      u.copy(t.w).cross(r).add(t.v); t_.copy(u).addScaledVector(n, -u.dot(n)); const slides = t_.length(); if (slides < 1e-5) continue; t_.divideScalar(slides); b.copy(r).cross(t_); const stops = slides / (1 + b.lengthSq() / t.eases), rub = Math.min(t.kind.grips * j, stops); t.v.addScaledVector(t_, -rub); t.w.addScaledVector(b, -rub / t.eases);
    }
    if (loudest > 0.7 && t.quiet <= 0) { sound.knock(t.kind, clamp(loudest / 4.5, 0.1, 1), t.at); t.quiet = 0.07; } if (held) { t.w.multiplyScalar(Math.exp(-h * t.kind.tires)); t.v.multiplyScalar(Math.exp(-h * 0.25)); }
  }
  // A round one that has rolled into another: both give way, and what lay still rolls on with it, unless it was hardly touched. Then it holds the other, or a heap of them would never come to rest. Everything else passes through its neighbours.
  function apart(t) {
    for (const o of rounds) { const deep = t.wide + o.wide - n.copy(t.at).sub(o.at).length(); if (o === t || deep < 2e-4) continue; n.normalize(); const meets = Math.min(0, u.copy(t.v).sub(o.v).dot(n)), holds = o.asleep && meets > -0.1, share = holds ? 1 : 0.5; goes(t, n, deep * share); t.v.addScaledVector(n, -meets * share); if (holds) continue; goes(o, n, -deep / 2); o.v.addScaledVector(n, meets / 2); if (o.asleep) wake(o); }
  }
  function update(dt) {
    const span = Math.min(dt, 0.05), many = Math.ceil(span / STEP); for (const t of things) {
      t.quiet -= dt; if (t.asleep) continue; for (let i = 0; i < many; i += 1) { if (t.round) apart(t); step(t, span / many); }
      // What has fallen out of the world goes back to where it stood. What stays slow for a while lies on something: in the air it would be falling.
      if (t.at.y < -6) { home(t); continue; } const quick = t.v.lengthSq() + t.w.lengthSq() * t.wide * t.wide; t.still = quick < 0.0035 ? t.still + dt : 0; if (t.still > 0.35) { t.asleep = true; t.v.set(0, 0, 0); t.w.set(0, 0, 0); } show(t);
    }
  }
  function home(t) { t.at.copy(t.home).addScaledVector(UP, t.mid); t.turn.copy(t.rest); t.v.set(0, 0, 0); t.w.set(0, 0, 0); t.asleep = true; t.still = 0; show(t); }
  things.forEach(show); return { things, spots, near, over, touch, update, wake, tidy: () => things.forEach(home) };
}
