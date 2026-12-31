// ABOUTME: What stands loose in the house and the city: small things, and larger ones that carry her until she knocks them over (a chair, a stool, a plant in its tin). Each is a real body: it slides when a paw pushes it, tips over, tumbles, bounces, rolls and comes to rest, and sounds of what it is made of.
// ABOUTME: Plain sums on what is solid (solid.js); only the ones that move cost anything. A larger one is solid itself, except while it moves.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { clamp, mix, soft } from "../way.js";

const G = 9.81, UP = new THREE.Vector3(0, 1, 0), STEP = 1 / 240, CLEAR = 0.004;          // CLEAR: so far before a wall its middle stops at the latest
// How much a thing bounces, how hard it is to slide it, how fast its spin tires while it lies on something (a share a second), and what it sounds like: the tones it rings with (Hz), for how long (s), and how much of it is a dull knock.
// uneven: how far its weight lies beside its middle, in metres. An orange never rolls quite straight and rocks a little before it lies still.
export const KINDS = {
  cup: { bounce: 0.32, grips: 0.32, tires: 2.2, tones: [2350, 3620, 5210], rings: 0.16, knock: 0.35, loud: 0.5 }, glass: { bounce: 0.30, grips: 0.28, tires: 2.0, tones: [3150, 4870, 7240], rings: 0.24, knock: 0.18, loud: 0.42 }, jar: { bounce: 0.25, grips: 0.35, tires: 2.2, tones: [1480, 2630, 3900], rings: 0.12, knock: 0.6, loud: 0.5 }, clay: { bounce: 0.15, grips: 0.52, tires: 2.6, tones: [540, 910, 1460], rings: 0.075, knock: 0.8, loud: 0.55 },
  tin: { bounce: 0.36, grips: 0.30, tires: 2.2, tones: [880, 1710, 2590, 3370], rings: 0.30, knock: 0.3, loud: 0.45 }, wood: { bounce: 0.3, grips: 0.42, tires: 2.2, tones: [620, 1130], rings: 0.05, knock: 0.9, loud: 0.5 }, soft: { bounce: 0.18, grips: 0.5, tires: 1.5, tones: [190], rings: 0.05, knock: 0.8, loud: 0.35 }, fruit: { bounce: 0.38, grips: 0.5, tires: 0.9, uneven: 0.0007, tones: [165, 290], rings: 0.04, knock: 0.9, loud: 0.4 },
  ball: { bounce: 0.62, grips: 0.45, tires: 0.7, tones: [420, 760], rings: 0.05, knock: 0.7, loud: 0.45 }, iron: { bounce: 0.10, grips: 0.5, tires: 2.4, tones: [1240, 2870, 4130], rings: 0.16, knock: 0.65, loud: 0.65 }, broom: { bounce: 0.15, grips: 0.45, tires: 1.6, tones: [470, 1060], rings: 0.05, knock: 0.9, loud: 0.45 },
  // The larger ones. middle: how high their weight lies, in metres; eases: how hard they are to turn, for each kilo; rolls: how high the hoops lie on which such a thing rolls when it is on its side; shade: how dark it is under it, if light falls through; then each of its feet has a dark spot of its own.
  chair: { bounce: 0.20, grips: 0.45, tires: 1.6, tones: [310, 690, 1240], rings: 0.07, knock: 0.85, loud: 0.8, middle: 0.38, eases: 0.078, shade: 0.26 }, stool: { bounce: 0.18, grips: 0.55, tires: 0.5, tones: [230, 510], rings: 0.05, knock: 0.95, loud: 0.65, middle: 0.21, eases: 0.034, rolls: [0.022, 0.398] }, pot: { bounce: 0.06, grips: 0.60, tires: 2.6, tones: [390, 910, 1730], rings: 0.10, knock: 0.85, loud: 0.7, middle: 0.145, eases: 0.011 }
};
// The points a broom touches things with, in its own measure: its two ends, its middle and the four corners of the straw. And half its thickness so high over its foot.
const BROOM = [[0, 1.04, 0], [0, 0.60, 0], [0.085, 0.012, 0.042], [0.085, 0.012, -0.042], [-0.085, 0.012, 0.042], [-0.085, 0.012, -0.042]], STRAW = (y) => mix(0.075, 0.022, clamp(y / 0.45));

// lists: the parts by name, of the house and of the city.
export function looseThings(lists, solid, sound) {
  const v3 = () => new THREE.Vector3(), things = [], a = v3(), b = v3(), r = v3(), n = v3(), u = v3(), t_ = v3(), out = v3(), q = new THREE.Quaternion(), ball = [0, 0, 0], way = [0, 0, 0];
  for (const parts of lists) for (const [name, mesh] of Object.entries(parts)) {
    const m = /^(?:loose|stands)\d+_(\w+)_(\d+)_(\d+)$/.exec(name); if (!m) continue; const kind = KINDS[m[1]] || KINDS.wood, high = m[2] / 1000, wide = m[3] / 1000, round = m[1] === "ball" || m[1] === "fruit" || (m[1] === "soft" && Math.abs(high - 2 * wide) < 0.012), large = solid.movers.find((one) => one.name === name) ?? null, mid = round ? wide - (kind.uneven || 0) : kind.middle ?? high / 2;
    // The points it touches things with, each a small ball: one for what is round, a ring at its foot and one at its top for the rest.
    const knob = round ? wide : large ? 0.01 : m[1] === "broom" ? 0.014 : Math.min(wide * 0.45, high * 0.3, 0.02), dots = []; if (round) dots.push(new THREE.Vector3(0, wide - mid, 0)); else if (large || m[1] === "broom") for (const [x, y, z] of large?.corners() ?? BROOM) { const out_ = Math.hypot(x, z) || 1, in_ = large ? 1 - Math.min(out_, knob + (kind.rolls ? 0.002 : 0)) / out_ : 1; dots.push(new THREE.Vector3(x * in_, y - mid - (large ? Math.sign(y - mid) * knob : 0), z * in_)); } else for (const y of [-mid + knob, high - mid - knob]) for (let k = 0; k < 6; k += 1) { const w = (k * Math.PI) / 3 + (y > 0 ? 0.5 : 0); dots.push(new THREE.Vector3((wide - knob) * Math.cos(w), y, (wide - knob) * Math.sin(w))); }
    // It stands on the point its part is hung on. Its middle, about which it turns, is higher.
    mesh.updateMatrixWorld(); const stands = mesh.getWorldPosition(v3()), turn = mesh.getWorldQuaternion(new THREE.Quaternion()); things.push({ mesh, name: m[1], kind, high, wide, mid, round, large, thick: m[1] === "broom" ? STRAW : () => wide, dots, knob, rolls: (kind.rolls ?? []).map((y) => y - mid), eases: round ? 0.4 * wide * wide : kind.eases ?? (wide * wide) / 4 + (high * high) / 12, home: stands.clone(), rest: turn.clone(), at: stands.clone().addScaledVector(UP, mid), turn, v: v3(), w: v3(), asleep: true, still: 0, quiet: 0, leans: 0, kept: null, propped: null, hops: null });
  }
  const rounds = things.filter(({ round }) => round), larger = things.filter(({ large }) => large);
  // tall: how high it is with all that grows out of it, and so how much room it needs to fall over. feet: the lowest corners of what stands on legs; first: where their spots begin.
  let many_ = things.length; for (const t of larger) { t.feet = t.kind.shade ? t.dots.filter(({ y }) => y < 0.02 + t.knob - t.mid).map(({ x, z }) => new THREE.Vector3(x, -t.mid, z)) : []; t.first = many_; many_ += t.feet.length; t.tall = t.high; const { geometry, material } = t.mesh, places = geometry?.attributes?.position, ids = geometry?.index; if (places && ids && material) for (let i = geometry.drawRange.start, end = i + geometry.drawRange.count; i < end; i += 1) t.tall = Math.max(t.tall, places.getY(ids.getX(i)) * material.uniforms.uSpan.value + material.uniforms.uLow.value.y); }
  // How upright it stands: 1 as it was, 0 on its side, -1 on its head. And about how high its lowest point is.
  const upright = (t) => 1 - 2 * (t.turn.x ** 2 + t.turn.z ** 2), foot = (t) => t.at.y - (t.large ? mix(t.wide, t.mid, Math.abs(upright(t))) : t.mid);
  // A soft dark spot under each: the light on floors and tables is painted and knows nothing of what stands loose. The scale upwards, which a flat thing has no use for, says how dark it is.
  const spots = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    vertexShader: "varying vec3 vAt; void main() { vAt = vec3(position.x, instanceMatrix[1][1], position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4((instanceMatrix * vec4(position.x, 0.0, position.z, 1.0)).xyz, 1.0); }",
    fragmentShader: "varying vec3 vAt; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, vAt.y * (1.0 - smoothstep(0.25, 1.0, length(vAt.xz)))); }" }), things.length + larger.reduce((n, { feet }) => n + feet.length, 0)), lies = new THREE.Matrix4(); spots.frustumCulled = false; spots.renderOrder = 4;
  function show(t) {
    // Where it is drawn: the point it once stood on, turned about its middle.
    a.set(0, -t.mid, 0).applyQuaternion(t.turn).add(t.at); const { parent } = t.mesh; if (parent) { t.mesh.position.copy(parent.worldToLocal(b.copy(a))); parent.getWorldQuaternion(q).invert(); t.mesh.quaternion.copy(q).multiply(t.turn); } else { t.mesh.position.copy(a); t.mesh.quaternion.copy(t.turn); } if (t.large) { t.large.lies(a, t.turn); t.large.upset = upright(t) < 0.99; }
    const f = solid.floor(t.at.x, t.at.y + 0.01, t.at.z, 3), up = Math.abs(a.set(0, 1, 0).applyQuaternion(t.turn).y), over = f === null ? 9 : Math.max(0, t.at.y - f - (t.round ? t.wide : t.mid * up + t.wide * (1 - up))), wide = (t.round ? t.wide * 0.9 : Math.max(t.wide, t.high * 0.45 * (1 - up))) * 1.5 + over * 0.25; lies.makeScale(wide, (t.kind.shade ?? 0.6) * clamp(1 - over / 0.8), wide).setPosition(t.at.x, (f ?? -99) + 0.004, t.at.z); spots.setMatrixAt(things.indexOf(t), lies); spots.instanceMatrix.needsUpdate = true;
    if (t.large) t.feet.forEach((foot_, i) => { a.copy(foot_).applyQuaternion(t.turn).add(t.at); const g = solid.floor(a.x, a.y + 0.03, a.z, 0.06), r_ = g === null ? 0 : 0.055; lies.makeScale(r_, 0.5, r_).setPosition(a.x, (g ?? -99) + 0.005, a.z); spots.setMatrixAt(t.first + i, lies); });
  }
  // What is round takes along the round ones that touch it: one of them may lie on it.
  function wake(t) { t.propped = null; if (t.large && t.asleep) { t.large.there = false; for (const o of things) if (o !== t && o.asleep && !o.hops && Math.hypot(o.at.x - t.at.x, o.at.z - t.at.z) < t.wide && o.at.y > t.at.y && o.at.y < t.at.y + t.high) wake(o); } t.asleep = false; t.still = 0; if (t.round) for (const o of rounds) if (o.asleep && o.at.distanceTo(t.at) < o.wide + t.wide + 0.002) wake(o); }

  // Asks something about the world without one of them in it.
  const without = (t, asks) => { if (!t.large) return asks(); const { there } = t.large; t.large.there = false; const said = asks(); t.large.there = there; return said; };
  // The nearest one that she can get her paw to: before her, or close by on any side, for she turns to it; on what she stands on or up to her shoulders.
  function near(me, far = 0.9) { let best = null; for (const t of things) { if (t.hops || (t.large && !t.large.upset)) continue; const dx = t.at.x - me.at[0], dz = t.at.z - me.at[2], dy = foot(t) - me.at[1], d = Math.hypot(dx, dz) - (t.large ? t.wide * 0.7 : 0); if (d > far || dy < -0.14 || dy > 0.46) continue; const off = Math.abs(Math.atan2(Math.sin(Math.atan2(-dz, dx) - me.turn), Math.cos(Math.atan2(-dz, dx) - me.turn))); if (off > 1.6 && d > 0.6) continue; if (!without(t, () => solid.sees(me.at[0], me.at[1] + 0.3, me.at[2], t.at.x, t.at.y + 0.03, t.at.z))) continue; const cost = d + off * 0.3 + (d < 0.25 ? 0.5 : 0); if (!best || cost < best.cost) best = { t, cost }; } return best?.t ?? null; }
  // Which way to push it. Something large that lies there: away from her. A broom that leans on a wall: along the wall, to the side where there is more room. Anything else so that it goes over the nearest edge, as cats like it: no further aside than SIDEWAYS from the way she faces. far: how far that edge is, or null where there is none.
  // What stands in the way is looked for low, where a lip would hold it and the rim of a tray does not. Past the edge there has to be room for all of it: the crack between the top of a wall and the neighbour behind it is no edge.
  const SIDEWAYS = 1.35, HIT = 0.30, leaning = (t) => t.name === "broom" && upright(t) > 0.9; function over(t, aim) {
    if (t.large) return { turn: aim, far: null }; if (leaning(t)) { const free = (turn) => solid.ray(t.at.x, foot(t) + 0.3, t.at.z, Math.cos(turn), 0, -Math.sin(turn), 1.3)?.t ?? 1.3; return { turn: aim + (free(aim + 1.2) > free(aim - 1.2) ? 1.2 : -1.2), far: null }; } const { x, y, z } = t.at, low = y - Math.min(t.mid, t.wide) / 2, high = y + Math.max(0, t.wide - t.mid), ends = (px, pz) => solid.floor(px, y, pz, t.mid + 0.12) === null; let best = null;
    for (let i = -9; i <= 9; i += 1) { const turn = aim + (i / 9) * SIDEWAYS, dx = Math.cos(turn), dz = -Math.sin(turn), open = solid.ray(x, low, z, dx, 0, dz, 0.95)?.t ?? 0.95; for (let d = 0.04; d < open; d += 0.04) { const px = x + dx * d, pz = z + dz * d, ox = px + dx * t.wide, oz = pz + dz * t.wide; if (!ends(px, pz) || !ends(ox, oz) || solid.touches(ox, high, oz, t.wide)) continue; if (solid.floor(px, y, pz, 12) === null) break; const cost = d + Math.abs(i / 9) * 0.3; if (!best || cost < best.cost) best = { turn, far: d, cost }; break; } }
    return best ?? { turn: aim + 0.4 * (Math.random() < 0.5 ? -1 : 1), far: null };
  }

  // Moves its middle so far along a way (backwards if far is less than nothing), but never through anything: whatever pushes it, it stays on this side of a wall.
  function goes(t, along, far) { const s = far < 0 ? -1 : 1, h = solid.ray(t.at.x, t.at.y, t.at.z, along.x * s, along.y * s, along.z * s, far * s + CLEAR); t.at.addScaledVector(along, h ? s * Math.max(0, Math.min(far * s, h.t - CLEAR)) : far); }

  // At a point of it, r from its middle, it has to move this much faster along n: it goes off and begins to turn.
  function pushed(t, r_, n_, need) { const arm = b.copy(r_).cross(n_), push = need / (1 + arm.lengthSq() / t.eases); t.v.addScaledVector(n_, push); t.w.addScaledVector(arm, push / t.eases); }
  // Something round that moves touches it: her paw, a leg, her chest. at, r: where and how thick; v: how fast. The thing gets out of its way at least as fast as it comes. Tells whether it did touch.
  function touch(at, thick, v, only = null) {
    let hit = null; for (const t of only ? [only] : things) {
      if (t.hops || (t.large && !only)) continue; const reach = t.large ? 0.6 : 0.4; if (Math.abs(t.at.x - at.x) > reach || Math.abs(t.at.z - at.z) > reach || Math.abs(t.at.y - at.y) > reach + 0.1) continue; a.copy(at).sub(t.at); q.copy(t.turn).invert(); b.copy(a).applyQuaternion(q); let deep;
      if (t.large) { deep = t.large.deepest(at.x, at.y, at.z, thick, false, 1e-5, way); n.set(...way).negate(); }
      else if (t.round) { const l = b.length() || 1e-6; deep = thick + t.wide - l; n.copy(a).multiplyScalar(-1 / l); }
      else { const flat = Math.hypot(b.x, b.z) || 1e-6, side = flat - t.thick(b.y + t.mid), top = Math.abs(b.y) - (b.y > 0 ? t.high - t.mid : t.mid); if (side > top) { deep = thick - Math.hypot(Math.max(side, 0), Math.max(top, 0)) - Math.min(side, 0); n.set(-b.x / flat, 0, -b.z / flat); } else { deep = thick - top; n.set(0, b.y > 0 ? -1 : 1, 0); if (side > 0) deep -= side; } n.applyQuaternion(t.turn); }
      if (deep <= 0) continue; hit = t; if (t.asleep && v.dot(n) < 0.02) continue; wake(t); goes(t, n, Math.min(deep, 0.02)); if (t.large) r.copy(at).sub(t.at).addScaledVector(n, thick - deep); else r.copy(n).multiplyScalar(-t.wide).setY(clamp(at.y - t.at.y, -t.mid, t.mid)); u.copy(t.w).cross(r).add(t.v); const need = v.dot(n) - u.dot(n); if (need <= 0) continue; pushed(t, r, n, need); if (need > 0.5 && t.quiet <= 0) { sound.knock(t.kind, clamp(need / 5, 0.08, 0.6), t.at); t.quiet = 0.12; }
    } return hit;
  }

  // Both her forepaws lean on something large and push: where they are on it (at) it moves along v as fast as they do. pushFor: how fast that has to be at a height for the thing to go over, and a little more: its middle has to get up over the edge of its foot.
  function leanOn(t, at, v) { const fast = v.length(); if (fast < 1e-4) return; wake(t); n.copy(v).divideScalar(fast); r.copy(at).sub(t.at); u.copy(t.w).cross(r).add(t.v); const need = fast - u.dot(n); if (need > 0) pushed(t, r, n, need); }
  function pushFor(t, turn, high) { const x = Math.cos(turn), z = -Math.sin(turn); let out_ = 0; for (const d of t.dots) { r.copy(d).applyQuaternion(t.turn); if (r.y < -t.mid + 0.05) out_ = Math.max(out_, r.x * x + r.z * z + t.knob); } const far = out_ ** 2 + t.mid ** 2; return 1.3 * high * Math.sqrt((2 * G * (Math.sqrt(far) - t.mid)) / (t.eases + far)); }
  // The surface of something large where a paw meets it that comes along turn, a hand's breadth over its foot, and so far before that: at. Of a broom that leans there, a good deal higher.
  function sideOf(t, turn, before, at) { const x = Math.cos(turn), z = -Math.sin(turn), low = foot(t); if (!t.large) { const high = low + HIT, k = (high - t.at.y) / at.set(0, 1, 0).applyQuaternion(t.turn).y; return at.multiplyScalar(k).add(t.at).setY(high).addScaledVector(out.set(x, 0, z), -(t.thick(HIT) + before)); } for (const high of [0.10, 0.05, 0.15, 0.20, 0.27]) { const h = t.large.ray(false, t.at.x - x * 0.8, low + high, t.at.z - z * 0.8, x, 0, z, 0.8); if (h) return at.set(t.at.x + x * (h.t - 0.8 - before), low + high, t.at.z + z * (h.t - 0.8 - before)); } return at.set(t.at.x - x * (t.wide + before), low + 0.10, t.at.z - z * (t.wide + before)); }

  // She lies down where something stands, and it gets shoved out from under her. balls: where she is and how thick, each a place and a radius; middle: her own.
  function shoves(balls, [x, y, z]) { for (const t of things) { if (t.large) continue; if (Math.hypot(t.at.x - x, t.at.z - z) > 0.7 || Math.abs(t.at.y - y) > 0.6) continue; out.set(t.at.x - x, 0, t.at.z - z); if (out.lengthSq() < 4e-4) out.set(1, 0, 0); out.normalize().multiplyScalar(0.6); for (const [at, thick] of balls) touch(at, thick, out, t); } }

  // Between two legs of a chair there is nothing: a step may reach in there. It is behind a wall only when the look back from that point meets the other side of it, and not the side of a corner.
  const met = { t: 0, nx: 0, ny: 0, nz: 0 }; function through({ t: far, nx, ny, nz }, r_, long) { Object.assign(met, { t: far, nx, ny, nz }); const back = solid.ray(ball[0], ball[1], ball[2], -r_.x / long, -r_.y / long, -r_.z / long, long); return back && back.nx * nx + back.ny * ny + back.nz * nz > -0.6 ? null : met; }
  // What it touches may move as well: slides says how fast that is there.
  const slides_ = v3(), falls = []; function under(t, ball_) { let most = 0; for (const o of falls) { if (o === t) continue; const deep = o.large.deepest(...ball_, t.knob, false, Math.max(most, 1e-5), way); if (!deep) continue; most = deep; n.set(...way); slides_.set(ball_[0], ball_[1], ball_[2]).sub(o.at); u.copy(o.w).cross(slides_).add(o.v); slides_.copy(u); } return most; }
  function step(t, h) {
    t.v.y -= G * h; const fast = t.v.length(); if (fast > 1e-6) goes(t, a.copy(t.v).divideScalar(fast), fast * h); const spin = t.w.length(); if (spin > 1e-4) t.turn.premultiply(q.setFromAxisAngle(a.copy(t.w).divideScalar(spin), spin * h)).normalize(); let held = 0, loudest = 0;
    // A hoop that lies on its side touches the ground with whatever point of it is the lowest just now.
    for (const y of t.rolls) { a.set(0, 1, 0).applyQuaternion(t.turn); const flat = Math.sqrt(Math.max(0, 1 - a.y * a.y)); if (flat > 0.3) { r.copy(a).multiplyScalar(y + (a.y * (t.wide - t.knob)) / flat).y -= (t.wide - t.knob) / flat; meets(); } }
    for (const d of t.dots) { r.copy(d).applyQuaternion(t.turn); meets(); }
    function meets() {
      ball[0] = t.at.x + r.x; ball[1] = t.at.y + r.y; ball[2] = t.at.z + r.z; let deep;
      // A wall may be thinner than a finger. What lies between its middle and this point has the point behind it, and out it comes on this side.
      const long = r.length(); let wall = t.round ? null : solid.ray(t.at.x, t.at.y, t.at.z, r.x / long, r.y / long, r.z / long, long); if (wall && t.large) wall = through(wall, r, long); if (wall) { n.set(wall.nx, wall.ny, wall.nz); deep = (wall.t / long - 1) * r.dot(n) + t.knob; } else { deep = solid.push(ball, t.knob, way); n.set(...way); }
      slides_.set(0, 0, 0); if (deep < 1e-5 && !t.large && falls.length) deep = under(t, ball);
      if (deep < 1e-5) return; held += 1; goes(t, n, t.large ? Math.min(deep * 0.55, 0.012) : deep * (t.round ? 1 : 0.55)); r.addScaledVector(n, -t.knob);
      u.copy(t.w).cross(r).add(t.v).sub(slides_); const into = u.dot(n); if (into >= 0) return; const arm = a.copy(r).cross(n), eased = 1 + arm.lengthSq() / t.eases, j = (-(1 + (into < -0.45 ? t.kind.bounce : 0)) * into) / eased; loudest = Math.max(loudest, -into); t.v.addScaledVector(n, j); t.w.addScaledVector(arm, j / t.eases);
      // It rubs against what it lies on, but never more than stops it there.
      u.copy(t.w).cross(r).add(t.v).sub(slides_); t_.copy(u).addScaledVector(n, -u.dot(n)); const slides = t_.length(); if (slides < 1e-5) return; t_.divideScalar(slides); b.copy(r).cross(t_); const stops = slides / (1 + b.lengthSq() / t.eases), rub = Math.min(t.kind.grips * j, stops); t.v.addScaledVector(t_, -rub); t.w.addScaledVector(b, -rub / t.eases);
    }
    if (loudest > 0.7 && t.quiet <= 0) { sound.knock(t.kind, clamp(loudest / 4.5, 0.1, 1), t.at); t.quiet = 0.07; } if (held) { t.w.multiplyScalar(Math.exp(-h * t.kind.tires)); t.v.multiplyScalar(Math.exp(-h * 0.25)); }
  }
  // A round one that has rolled into another: both give way, and what lay still rolls on with it, unless it was hardly touched. Then it holds the other, or a heap of them would never come to rest. Everything else passes through its neighbours.
  function apart(t) {
    for (const o of rounds) { const deep = t.wide + o.wide - n.copy(t.at).sub(o.at).length(); if (o === t || deep < 2e-4) continue; n.normalize(); const meets = Math.min(0, u.copy(t.v).sub(o.v).dot(n)), holds = o.asleep && meets > -0.1, share = holds ? 1 : 0.5; goes(t, n, deep * share); t.v.addScaledVector(n, -meets * share); if (holds) continue; goes(o, n, -deep / 2); o.v.addScaledVector(n, meets / 2); if (o.asleep) wake(o); }
  }
  // How thick she is, in balls: her chest, her middle, her hips, her head and her legs. What is large and moves goes round her and never through her, and nothing that leans on her comes to rest.
  const BODY = [["chest", 0.03, 0.17, 0.095], ["at", 0, 0.17, 0.09], ["hips", 0, 0.17, 0.095], ["chest", 0.17, 0.27, 0.07], ["chest", 0.04, 0.05, 0.05], ["hips", -0.02, 0.05, 0.05]], body = v3(); const inHer = (me, does) => BODY.some(([part, ahead, high, thick]) => { const [x, y, z] = part === "at" ? me.at : me[part].at; return does(body.set(x + Math.cos(me.turn) * ahead, y + high, z - Math.sin(me.turn) * ahead), thick); });
  function roundHer(t, me, h) { t.leans -= h; if (Math.hypot(me.at[0] - t.at.x, me.at[2] - t.at.z) > t.high + 0.7) return; out.set(Math.cos(me.turn), 0, -Math.sin(me.turn)).multiplyScalar(me.speed ?? 0); inHer(me, (at, thick) => { if (touch(at, thick, out, t)) t.leans = 0.2; return false; }); }
  // Between her and a wall it would be pushed to and fro for ever. If it has stayed in one place for a moment it lies still there until she moves.
  function propped(t, dt, me) { const { kept } = t; if (!kept || kept.at.distanceTo(t.at) > 0.012 || kept.turn.angleTo(t.turn) > 0.05) { t.kept = { at: t.at.clone(), turn: t.turn.clone(), t: 0 }; return; } if ((kept.t += dt) > 0.5) { t.asleep = true; t.v.set(0, 0, 0); t.w.set(0, 0, 0); t.kept = null; t.propped = [...me.at]; } }
  // me: her, where somebody plays her.
  function update(dt, me = null) {
    falls.length = 0; for (const t of larger) if (!t.asleep) { falls.push(t); for (const o of things) if (!o.large && o.asleep && !o.hops && o.at.distanceTo(t.at) < t.high + o.wide && o.dots.some((d) => t.large.touches(...a.copy(d).applyQuaternion(o.turn).add(o.at), o.knob))) wake(o); }
    const span = Math.min(dt, 0.05), many = Math.ceil(span / STEP); for (const t of things) {
      t.quiet -= dt; if (t.hops) { hop(t, dt, me); continue; } if (t.asleep) { if (t.large && !t.large.there) { if (t.propped && me && Math.hypot(...t.propped.map((v, k) => me.at[k] - v)) > 0.03) wake(t); else if (!t.propped) t.large.there = !me || !inHer(me, ({ x, y, z }, thick) => t.large.touches(x, y, z, thick)); } if (t.asleep) continue; } for (let i = 0; i < many; i += 1) { if (t.round) apart(t); step(t, span / many); if (t.large && me) roundHer(t, me, span / many); }
      // What has fallen out of the world goes back to where it stood. What stays slow for a while lies on something: in the air it would be falling.
      if (t.at.y < -6) { home(t); continue; } const quick = t.v.lengthSq() + t.w.lengthSq() * t.wide * t.wide; t.still = quick < 0.0035 && t.leans <= 0 ? t.still + dt : 0; if (t.still > 0.35) { t.asleep = true; t.v.set(0, 0, 0); t.w.set(0, 0, 0); } if (t.leans > 0) propped(t, dt, me); show(t);
    }
  }
  // What is not where it stood hops back there, in a bow and through whatever is between: first what lies nearest to her, the last a second later. Tells how many there were.
  const HOP = 0.6, SPREAD = 1.0, stood = v3(), isAway = (t) => t.at.distanceTo(stood.copy(t.home).addScaledVector(UP, t.mid)) > 0.01 || t.turn.angleTo(t.rest) > 0.03; function hopsHome([x, y, z]) {
    a.set(x, y, z); const away = things.filter(isAway).map((t) => [t.at.distanceTo(a), t]).sort((p, r_) => p[0] - r_[0]); away.forEach(([, t], i) => { t.v.set(0, 0, 0); t.w.set(0, 0, 0); t.asleep = true; t.hops = { from: t.at.clone(), turn: t.turn.clone(), t: (-SPREAD * i) / Math.max(8, away.length) }; }); return away.length;
  }
  // Something large waits with that as long as she is on it, or stands where it belongs.
  function waits(t, me) {
    if (!t.large || !me) return false; if (Math.hypot(me.at[0] - t.at.x, me.at[2] - t.at.z) < t.wide + 0.1 && me.at[1] > foot(t) + 0.15) return true;
    t.large.lies(t.home, t.rest); const inIt = inHer(me, ({ x, y, z }, thick) => t.large.touches(x, y, z, thick)); show(t); return inIt;
  }
  function hop(t, dt, me) {
    if (t.hops.t <= 0 && waits(t, me)) return; const { from, turn } = t.hops, k = clamp((t.hops.t += dt) / HOP), e = soft(k); if (k <= 0) return; if (t.large) t.large.there = false; if (k === 1) { home(t); sound.knock(t.kind, 0.14, t.at); return; }
    stood.copy(t.home).addScaledVector(UP, t.mid); t.at.lerpVectors(from, stood, e); t.at.y += (0.16 + 0.10 * Math.min(4, from.distanceTo(stood))) * Math.sin(Math.PI * k); t.turn.slerpQuaternions(turn, t.rest, e); show(t);
  }
  function home(t) { t.hops = t.propped = t.kept = null; t.at.copy(t.home).addScaledVector(UP, t.mid); t.turn.copy(t.rest); t.v.set(0, 0, 0); t.w.set(0, 0, 0); t.asleep = true; t.still = 0; show(t); }
  things.forEach(show); return { things, larger, spots, near, over, leaning, touch, leanOn, pushFor, sideOf, without, shoves, hopsHome, away: () => things.filter(isAway).length, update, wake, tidy() { things.forEach(home); for (const { large } of larger) large.there = true; } };
}
