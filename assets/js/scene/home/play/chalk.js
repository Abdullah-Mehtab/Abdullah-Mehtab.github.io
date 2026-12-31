// ABOUTME: Chalk on the yellow wall of the yard: one small paw for every mouse Cassie has caught in this game, drawn by hand over the flower bed, one beside the other.
// ABOUTME: They stay when the bell puts everything back, and are gone with the game. All of them are one draw call.
import * as THREE from "../../../../vendor/three/three.module.min.js";

const WALL = -17.047, ROWS = [[0.99, 2.06, 14], [0.83, 2.12, 14], [0.67, 2.07, 8]], EVERY = 0.155;          // where the plaster is, in metres; how high each row is, where its first paw is and how many it has; how far one paw is from the next
const HALF = 0.056, DRAWN = 0.9;                                                                                  // half as high as one is, and how long it takes to draw it (s)
const LIGHTER = { day: [0.17, 0.40, 1.15], night: [0.48, 0.67, 1.60] };                                             // by how much of itself the plaster gets lighter under chalk, red, green and blue: in the light of lamps it has hardly any blue
const MANY = ROWS.reduce((sum, [, , n]) => sum + n, 0), some = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };          // the same for the same paw in every game

export function chalkPaws(shared) {
  const born = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 2), 2), plane = new THREE.PlaneGeometry(2, 2), at = new THREE.Matrix4(), turn = new THREE.Quaternion(), out = new THREE.Vector3(0, 0, 1); plane.setAttribute("aBorn", born);
  // aBorn: when, and which one it is. It makes the plaster under it lighter and brings no light of its own, so it is as bright as the wall is there, by day and at night. The chalk leaves out the small holes of the wall, and one sees the strokes it was drawn with; from further off both run together.
  const mesh = new THREE.InstancedMesh(plane, new THREE.ShaderMaterial({ uniforms: { uTime: shared.uTime, uLighter: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: "attribute vec2 aBorn; uniform float uTime; varying vec2 vAt; varying float vSeed; varying float vDrawn; void main() { vAt = position.xy; vSeed = aBorn.y; vDrawn = (uTime - aBorn.x) / " + DRAWN.toFixed(2) + "; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 uLighter; varying vec2 vAt; varying float vSeed; varying float vDrawn;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      float blob(vec2 at, vec2 middle, vec2 wide, float rough) { return 1.0 - smoothstep(0.80, 1.02, length((at - middle) / wide) + rough); }
      void main() {
        float far = clamp(fwidth(vAt.x) * 13.0, 0.0, 1.0), grain = noise(vAt * 21.0 + vSeed * 17.0); vec2 at = vAt + 0.07 * (vec2(noise(vAt * 1.7 + vSeed * 31.0), noise(vAt * 1.7 + 9.0 + vSeed * 31.0)) - 0.5); float rough = 0.34 * (grain - 0.5) * (1.0 - far);
        float a = blob(at, vec2(0.0, -0.36), vec2(0.50, 0.42), rough); a = max(a, blob(at, vec2(-0.60, 0.10), vec2(0.17, 0.25), rough)); a = max(a, blob(at, vec2(-0.22, 0.44), vec2(0.18, 0.27), rough)); a = max(a, blob(at, vec2(0.22, 0.44), vec2(0.18, 0.27), rough)); a = max(a, blob(at, vec2(0.60, 0.10), vec2(0.17, 0.25), rough));
        float strokes = smoothstep(-0.9, 0.5, sin((vAt.x * 0.55 + vAt.y) * 30.0 + 5.0 * noise(vAt * 3.0 + vSeed))) * smoothstep(0.12, 0.55, grain); a *= mix(0.30 + 0.70 * strokes, 0.72, far) * smoothstep(0.0, 0.25, vDrawn - 0.75 * (vAt.y * 0.5 + 0.5)); if (a < 0.004) discard;
        gl_FragColor = vec4(uLighter * a, 1.0);
      }` }), MANY); mesh.renderOrder = 4; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(3.2, 0.83, WALL), 1.5);
  function draws(when) {
    const i = mesh.count; if (i >= MANY) return; let [row, k] = [0, i]; while (k >= ROWS[row][2]) { k -= ROWS[row][2]; row += 1; } const [y, x] = ROWS[row], size = HALF * (0.93 + 0.16 * some(i, 3));
    at.compose(new THREE.Vector3(x + k * EVERY + 0.022 * (some(i, 0) - 0.5), y + 0.034 * (some(i, 1) - 0.5), WALL + 0.004), turn.setFromAxisAngle(out, 0.5 * (some(i, 2) - 0.5)), new THREE.Vector3(size, size, 1)); mesh.setMatrixAt(i, at); born.setXY(i, when, some(i, 4)); mesh.count = i + 1; mesh.visible = true; mesh.instanceMatrix.needsUpdate = born.needsUpdate = true;
  }
  return {
    mesh,
    // A new game: none, or as many as there were when the browser threw the page away.
    begins(night, many = 0) { mesh.material.uniforms.uLighter.value.set(...LIGHTER[night ? "night" : "day"]); mesh.count = 0; mesh.visible = false; for (let i = 0; i < many; i += 1) draws(-1e3); },
    // So many she has caught in it by now.
    shows(many) { while (mesh.count < Math.min(many, MANY)) draws(shared.uTime.value); }
  };
}
