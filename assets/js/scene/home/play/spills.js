// ABOUTME: What spills when Cassie knocks something over, and stays where it is until everything is put back. Out of a plant's tin earth: a dark heap before its mouth with crumbs round it, which only darkens the ground, so it is lit like that by day and by night.
// ABOUTME: Out of the cup at the tea stall sugar: a heap that is one of the shapes of the city (spillSugar, teastall.py) and hidden until then, because nothing that is laid over brown paving gets white.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { soft } from "../way.js";

// How long and how wide a heap is, in metres; in how many seconds it runs out and is gone again; how far a tin has to lean for that, and how slowly it has to go (radians, metres a second).
const [LONG, WIDE, RUNS, GOES, LEANS, SLOW] = [0.44, 0.44, 0.55, 0.35, 1.05, 2.0];
const VERTEX = "attribute vec2 aHeap; varying vec2 vAt; varying vec2 vHeap; void main() { vAt = position.xz; vHeap = aHeap; gl_Position = projectionMatrix * modelViewMatrix * vec4((instanceMatrix * vec4(position, 1.0)).xyz, 1.0); }";
// vAt: x from its mouth outwards, z across, both from -1 to 1. vHeap: how much of it is there, and a number of its own, so that no two look alike.
const FRAGMENT = `varying vec2 vAt; varying vec2 vHeap;
float chance(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + vHeap.y * 7.3) * 43758.5453); }
float cloud(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(chance(i), chance(i + vec2(1.0, 0.0)), f.x), mix(chance(i + vec2(0.0, 1.0)), chance(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  float grain = cloud(vAt * 13.0), edge = length(vec2(vAt.x * 0.95 + 0.42, vAt.y * mix(1.35, 0.95, vAt.x * 0.5 + 0.5))) + (cloud(vAt * 3.2) - 0.5) * 0.42 + (grain - 0.5) * 0.12, reach = 0.98 * vHeap.x;
  float heap = 1.0 - smoothstep(reach - 0.10, reach, edge);
  // Single crumbs beyond it, one in every fifth field of a net at the most.
  vec2 field = vAt * 11.0, middle = floor(field) + 0.5 + (vec2(chance(floor(field)), chance(floor(field) + 9.0)) - 0.5) * 0.5; float crumb = step(chance(floor(field) + 3.0), 0.30 - 0.42 * max(edge - 0.8, 0.0)) * (1.0 - smoothstep(0.13, 0.24, length(field - middle))) * step(edge, 1.35 * vHeap.x) * step(max(abs(vAt.x), abs(vAt.y)), 0.94);
  float much = max(heap, crumb * 0.9); if (much < 0.01) discard;
  gl_FragColor = vec4(mix(vec3(1.0), vec3(0.42, 0.34, 0.28) * (0.80 + 0.40 * grain), much), 1.0);
}`;

// parts: those of the city. things: those of things.js, among them the one it runs out of. The heap is drawn with whatever that one is drawn with (relit.js), so that both are equally bright wherever they lie.
export function spilledSugar({ spillSugar: heap }, things, solid) {
  const cup = things.find(({ name }) => name === "sugar"), up = new THREE.Vector3(), MOUTH = 0.05, BEFORE = 0.10; let much = 0, there = false; heap.visible = false;
  function rests() { much = 0; there = heap.visible = false; heap.material = cup.mesh.material; }
  function update(dt) {
    if (cup.hops) there = false; else if (!there && !cup.asleep) {
      up.set(0, 1, 0).applyQuaternion(cup.turn); const flat = Math.hypot(up.x, up.z); if (up.y < Math.cos(LEANS) && cup.v.length() < SLOW && flat > 0.3) {
        const x = cup.at.x + up.x * MOUTH + (up.x / flat) * BEFORE, z = cup.at.z + up.z * MOUTH + (up.z / flat) * BEFORE, floor = solid.floor(x, cup.at.y + 0.05, z, 0.2); if (floor !== null) { heap.parent.worldToLocal(heap.position.set(x, floor + 0.001, z)); heap.rotation.set(0, Math.atan2(-up.z, up.x), 0); there = true; }
      }
    } much = there ? Math.min(1, much + dt / RUNS) : Math.max(0, much - dt / GOES); heap.visible = much > 0; if (heap.visible) { heap.material = cup.mesh.material; heap.scale.setScalar(Math.max(0.05, soft(much))); }
  }
  return { heap, update, rests };
}

// larger: the things of things.js that carry her until they fall; those with earth in them are pots.
export function spilledEarth(larger, solid) {
  const pots = larger.filter(({ name }) => name === "pot").map((t) => ({ t, much: 0, there: false })), geometry = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), heaps = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, pots.length) * 2).map((_, i) => (i % 2 ? (i * 0.37) % 1 : 0)), 2); geometry.setAttribute("aHeap", heaps);
  const mesh = new THREE.InstancedMesh(geometry, new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), Math.max(1, pots.length)), up = new THREE.Vector3(), at = new THREE.Vector3(), lies = new THREE.Matrix4(), side = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.visible = false; pots.forEach((_, i) => mesh.setMatrixAt(i, lies.makeScale(0, 0, 0)));
  function update(dt) {
    for (const [i, pot] of pots.entries()) {
      const { t } = pot; if (!pot.there && !t.hops && !t.asleep) {
        up.set(0, 1, 0).applyQuaternion(t.turn); if (up.y < Math.cos(LEANS) && t.v.length() < SLOW) {
          at.copy(t.at).addScaledVector(up, t.high - t.mid - 0.02); const floor = solid.floor(at.x, at.y + 0.05, at.z, 0.6), flat = Math.hypot(up.x, up.z); if (floor !== null && flat > 0.3) { up.set(up.x / flat, 0, up.z / flat); side.crossVectors(UP, up); at.addScaledVector(up, LONG * 0.36).setY(floor + 0.005); lies.makeBasis(up.clone().multiplyScalar(LONG / 2), UP, side.multiplyScalar(-WIDE / 2)).setPosition(at); mesh.setMatrixAt(i, lies); mesh.instanceMatrix.needsUpdate = true; pot.there = true; }
        }
      } if (t.hops || (t.asleep && !t.large.upset)) pot.there = false;
      const goal = Number(pot.there); if (pot.much !== goal) { pot.much = goal ? Math.min(1, pot.much + dt / RUNS) : Math.max(0, pot.much - dt / GOES); heaps.setX(i, soft(pot.much)); heaps.needsUpdate = true; }
    } mesh.visible = pots.some(({ much }) => much > 0);
  }
  return { mesh, pots, update, rests() { for (const [i, pot] of pots.entries()) { pot.much = 0; pot.there = false; heaps.setX(i, 0); } heaps.needsUpdate = true; mesh.visible = false; } };
}
