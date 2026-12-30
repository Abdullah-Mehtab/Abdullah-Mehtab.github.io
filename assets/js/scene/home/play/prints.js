// ABOUTME: Wet paws: once Cassie has stepped into a puddle, the gutter or the water under the pump, each paw that was in it leaves prints on the dry ground, fainter with every step, and after a while they have dried up.
// ABOUTME: Where water stands is read from the shapes themselves, once. All prints are one draw call.
import * as THREE from "../../../../vendor/three/three.module.min.js";

const CELL = 0.04, WATER = "waterDark", DEEP = 0.045;          // the water is kept as squares of this size; a paw is in it if it comes down no further over or under its face than that (metres)
const MANY = 72, STEPS = 9, DRIES = 26, HALF = 0.036;           // so many prints at once, so many steps until a paw is dry, seconds until a print is gone, and half as long as one is

// The water of the house and of the city, seen from above: for each square how high its face lies.
function waterOf(all) {
  const squares = new Map(), key = (i, k) => (i + 4096) * 16384 + k + 4096, p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], m = new THREE.Matrix4();
  for (const { table, lists: { place, what, ids } } of all) {
    const mine = table.palette.findIndex(([name]) => name === WATER), scale = table.span / 65535, half = table.span / 2; if (mine < 0) continue;
    for (const { start, count, at, inside } of table.parts) {
      if (inside) continue; const low = at ? [-half, -half, -half] : table.low; if (at) m.fromArray(at); for (let t = start; t < start + count; t += 3) {
        if (what[ids[t] * 4] !== mine) continue; p.forEach((v, c) => { const i = ids[t + c] * 3; v.set(place[i] * scale + low[0], place[i + 1] * scale + low[1], place[i + 2] * scale + low[2]); if (at) v.applyMatrix4(m); }); const [a, b, c] = p, area = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z); if (Math.abs(area) < 1e-7) continue;
        const [i0, i1] = [Math.floor(Math.min(a.x, b.x, c.x) / CELL), Math.floor(Math.max(a.x, b.x, c.x) / CELL)], [k0, k1] = [Math.floor(Math.min(a.z, b.z, c.z) / CELL), Math.floor(Math.max(a.z, b.z, c.z) / CELL)];
        for (let i = i0; i <= i1; i += 1) for (let k = k0; k <= k1; k += 1) { const x = (i + 0.5) * CELL, z = (k + 0.5) * CELL, u = ((x - a.x) * (c.z - a.z) - (c.x - a.x) * (z - a.z)) / area, v = ((b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z)) / area; if (u < -0.02 || v < -0.02 || u + v > 1.02) continue; squares.set(key(i, k), a.y + u * (b.y - a.y) + v * (c.y - a.y)); }
      }
    }
  }
  return { size: squares.size, at(x, z) { return squares.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? null; } };
}

// all: the house and the city, each with its table and its lists.
export function pawPrints(all, shared) {
  const water = waterOf(all), wet = [0, 0, 0, 0], stood = [true, true, true, true], born = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 2), 2), lies = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), size = new THREE.Vector3(HALF, 1, HALF); let next = 0;
  const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); flat.setAttribute("aBorn", born);
  // aBorn: when, and how wet. The pad is broad, the four toes lie round it in a bow.
  const mesh = new THREE.InstancedMesh(flat, new THREE.ShaderMaterial({ uniforms: { uTime: shared.uTime, uDries: { value: DRIES } }, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    vertexShader: "attribute vec2 aBorn; uniform float uTime; uniform float uDries; varying vec2 vAt; varying float vWet; void main() { vAt = vec2(position.x, position.z); float old = uTime - aBorn.x; vWet = aBorn.y * smoothstep(uDries, uDries * 0.35, old) * step(0.0, old); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); if (vWet < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }",
    fragmentShader: "varying vec2 vAt; varying float vWet; float dot_(vec2 at, vec2 wide) { return 1.0 - smoothstep(0.72, 1.0, length((vAt - at) / wide)); } void main() { float a = dot_(vec2(-0.30, 0.0), vec2(0.42, 0.50)); a = max(a, dot_(vec2(0.52, 0.21), vec2(0.27, 0.19))); a = max(a, dot_(vec2(0.52, -0.21), vec2(0.27, 0.19))); a = max(a, dot_(vec2(0.20, 0.60), vec2(0.26, 0.18))); a = max(a, dot_(vec2(0.20, -0.60), vec2(0.26, 0.18))); gl_FragColor = vec4(0.0, 0.0, 0.0, a * vWet); }" }), MANY); mesh.frustumCulled = false; mesh.renderOrder = 4;
  const none = () => { for (let i = 0; i < MANY; i += 1) { born.setXY(i, -1e6, 0); mesh.setMatrixAt(i, lies.makeScale(0, 0, 0)); } born.needsUpdate = mesh.instanceMatrix.needsUpdate = true; wet.fill(0); }; none();
  return {
    mesh, wet, water, dries: none,
    // paws: those of stride.js. Tells whether one of them has just come down in water, and where.
    update(paws) {
      let splash = null; for (const [i, q] of paws.entries()) {
        const stands = q.t >= 1 && !q.free, comes = stands && !stood[i]; stood[i] = stands; if (!comes) continue; const face = water.at(q.at.x, q.at.z); if (face !== null && Math.abs(face - q.at.y) < DEEP) { wet[i] = STEPS; splash = q.at; continue; } if (wet[i] < 1) continue;
        lies.compose(q.at, turn.setFromAxisAngle(up, q.way), size); lies.elements[13] += 0.004; mesh.setMatrixAt(next, lies); born.setXY(next, shared.uTime.value, 0.62 * Math.sqrt(wet[i] / STEPS)); born.needsUpdate = mesh.instanceMatrix.needsUpdate = true; next = (next + 1) % MANY; wet[i] -= 1;
      } return splash;
    }
  };
}
