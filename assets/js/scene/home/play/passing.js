// ABOUTME: The rickshaw that goes by on the main road behind the iron gate, every minute or so: where it is just now (street-sounds.js makes it heard), and by night its lamps and the light they throw through the end of the street.
// ABOUTME: All of it is one draw call, and none while nothing passes.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { soft } from "../way.js";

// Where it can be seen, as place.py has it: the main road and its middle, the end of the street that opens onto it between two rows of houses, the iron gate, how high the asphalt lies. It comes and goes behind the houses, from FROM to TO.
const MIDDLE = -45, MOUTH = -40, NORTH = -0.3, SOUTH = 12.3, BARS = -18.6, ROAD = -0.10, FROM = -30, TO = 40;
const EVERY = [40, 90], SPEED = [5.4, 8.2], LANE = 2;          // from the start of one to the start of the next, in seconds; how fast (m/s); how far it keeps to its left from the middle
const LAMP = [1.0, 0.80, 0.56], TAIL = [0.85, 0.07, 0.03], HOODS = [[0.20, 0.62, 0.30], [0.80, 0.42, 0.12]];          // many a driver has a small coloured light under his hood
const some = (a, b) => a + (b - a) * Math.random();

const VERTEX = /* glsl */`
attribute vec3 aKind;          // which of the three lamps it is, or 3 for what they light; then the corner of a lamp's glow, or which way the lit face looks
uniform vec3 uAt; uniform float uWay; uniform vec3 uTint[3];
varying vec3 vAt; varying vec3 vTint; varying vec2 vCorner; flat varying int vKind;
void main() {
  vAt = position; vTint = vec3(0.0); vCorner = aKind.yz; vKind = int(aKind.x + 0.5);
  if (vKind == 3) { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); return; }
  // A lamp, as many metres behind the first one as its place says. One that looks this way is brighter than one seen from the side.
  vec3 at = uAt + vec3(position.x, position.y, position.z * uWay), sees = normalize(cameraPosition - at); float looks = vKind == 0 ? uWay : vKind == 1 ? -uWay : 0.0;
  vTint = uTint[vKind] * (0.45 + 0.75 * max(sees.z * looks, 0.0)); vec4 p = viewMatrix * vec4(at, 1.0); p.xy += vCorner * (vKind == 0 ? 1.7 : 0.75); gl_Position = projectionMatrix * p;
}`;
const FRAGMENT = /* glsl */`
uniform vec3 uAt; uniform float uWay; uniform float uLoud; uniform vec3 uTint[3];
varying vec3 vAt; varying vec3 vTint; varying vec2 vCorner; flat varying int vKind;
void main() {
  if (vKind < 3) { float r = length(vCorner), a = max(1.0 - r, 0.0); gl_FragColor = vec4(vTint * uLoud * (0.45 * a * a * a + 0.95 * (1.0 - smoothstep(0.04, 0.12, r))), 1.0); return; }
  // Only what the lamp sees past the corners of the last houses: where its light crosses the end of the street, and how blurred the edge of the shadow is so far behind it.
  vec3 to = vAt - uAt; float far = length(to), through = vAt.x > ${MOUTH.toFixed(1)} ? mix(vAt.z, uAt.z, (vAt.x - ${MOUTH.toFixed(1)}) / (vAt.x - uAt.x)) : 6.0, blur = 0.25 + 0.03 * far;
  float sees = smoothstep(${NORTH.toFixed(1)}, ${NORTH.toFixed(1)} + blur, through) * (1.0 - smoothstep(${SOUTH.toFixed(1)} - blur, ${SOUTH.toFixed(1)}, through));
  float ahead = to.z * uWay / far, beam = 0.16 + 0.84 * smoothstep(0.15, 0.95, ahead), high = exp(-max(vAt.y - 0.8, 0.0) * 0.75), falls = 1.0 / (1.0 + far * far * 0.005), behind = 1.0 - smoothstep(${(BARS - 3).toFixed(1)}, ${(BARS - 0.2).toFixed(1)}, vAt.x);
  float facing = 0.35 + 0.65 * clamp(-dot(to / far, vec3(0.0, vCorner)), 0.0, 1.0);
  // The edges of the faces themselves are never seen, whatever stands there.
  behind *= smoothstep(${(MIDDLE - 5).toFixed(1)}, ${(MIDDLE - 3.5).toFixed(1)}, vAt.x); gl_FragColor = vec4(uTint[0] * uLoud * 0.72 * sees * beam * high * falls * facing * behind, 1.0);
}`;

// Three glows, the main road, the end of the street with the houses on both its sides.
function shape() {
  const at = [], kind = [], ids = [], CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]], face = () => { const n = at.length / 3 - 4; ids.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (const [k, place] of [[0, 0, 0], [0, -0.08, -2.7], [-0.1, 0.85, -1.0]].entries()) { for (const c of CORNERS) { at.push(...place); kind.push(k, ...c); } face(); }
  const lit = (looks, ...corners) => { for (const c of corners) { at.push(...c); kind.push(3, ...looks); } face(); }, y = ROAD + 0.03, top = 5, [a, b] = [MIDDLE - 5, MOUTH];
  lit([1, 0], [a, y, 21], [b, y, 21], [b, y, -9], [a, y, -9]); lit([1, 0], [b, y, SOUTH], [BARS, y, SOUTH], [BARS, y, NORTH], [b, y, NORTH]);
  lit([0, 1], [b, y, NORTH + 0.03], [BARS, y, NORTH + 0.03], [BARS, top, NORTH + 0.03], [b, top, NORTH + 0.03]); lit([0, -1], [BARS, y, SOUTH - 0.03], [b, y, SOUTH - 0.03], [b, top, SOUTH - 0.03], [BARS, top, SOUTH - 0.03]);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(at), 3)); g.setAttribute("aKind", new THREE.BufferAttribute(new Float32Array(kind), 3)); g.setIndex(ids);
  // Lamps go where the shader puts them, so it is told in how much room any of it can be seen: past the corners of the houses that is a piece of the main road and no more.
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3((a + BARS) / 2, 2, 6), 22); return g;
}

export function passing() {
  const uniforms = { uAt: { value: new THREE.Vector3() }, uWay: { value: 1 }, uLoud: { value: 0 }, uTint: { value: [LAMP, TAIL, HOODS[0]].map((c) => new THREE.Color().setRGB(...c)) } };
  const mesh = new THREE.Mesh(shape(), new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); mesh.visible = false; mesh.renderOrder = 6;
  // on: whether something passes; at: its lamp; open: how free the way is from there to the street, 0 behind the houses to 1 before the end of it; runs: how fast its motor turns against others.
  const now = { on: false, at: uniforms.uAt.value, open: 0, runs: 1 }; let dark = false, next = 0, way = 1, speed = 0, t = 0, tide = 0;
  function sets() {
    next = some(...EVERY); way = Math.random() < 0.5 ? 1 : -1; speed = some(...SPEED); t = 0; tide = some(0, 6.283); now.on = true; now.runs = some(0.88, 1.14); now.at.set(MIDDLE + way * LANE + some(-0.4, 0.4), some(0.66, 0.76), way > 0 ? FROM : TO); uniforms.uWay.value = way;
    const { value: [lamp, , hood] } = uniforms.uTint, dim = some(0.7, 1); lamp.setRGB(LAMP[0] * dim, LAMP[1] * dim * some(0.94, 1.06), LAMP[2] * dim * some(0.8, 1.25)); if (Math.random() < 0.5) hood.setRGB(...HOODS[Math.random() < 0.6 ? 0 : 1]); else hood.setRGB(0, 0, 0);
  }
  return {
    mesh, now,
    // The first one comes soon enough that somebody who plays for a minute has met it.
    begins(night) { dark = night; now.on = mesh.visible = false; next = some(12, 35); },
    update(dt) {
      next -= dt; if (!now.on) { if (next > 0) return; sets(); } t += dt; const { at } = now; at.z += way * speed * (1 + 0.06 * Math.sin(t * 0.9 + tide)) * dt; const gone = way > 0 ? at.z - FROM : TO - at.z, left = TO - FROM - gone; if (left <= 0) { now.on = mesh.visible = false; return; }
      now.open = soft(1 - Math.max(0, NORTH - at.z, at.z - SOUTH) / 24); mesh.visible = dark; uniforms.uLoud.value = soft(gone / 6) * soft(left / 6);
    }
  };
}
