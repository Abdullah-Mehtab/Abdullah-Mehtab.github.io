// ABOUTME: The leaves of the neem tree and of the bushes behind the garden walls, all in one draw call. Each carries the light that was baked for it, so the crown glows from the courtyard under it.
// ABOUTME: They sway a little in the wind, and rustle where the pointer goes through them.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { ROOMS } from "./plan.js";
import { HANDOVER, SKY } from "./shading.js";

const VERTEX = /* glsl */`
attribute vec3 aAt; attribute vec3 aLong; attribute vec3 aWide; attribute vec3 aTint; attribute vec4 aLit;
uniform vec4 uRooms[ROOMS]; uniform vec3 uLampTint; uniform vec3 uSkyTint; uniform vec3 uSunTint; uniform float uTime; uniform vec4 uHand;
#ifdef PLAYED
uniform vec4 uBetween;     // the middle of the cat, and 1 while somebody plays her (play/)
#endif
varying vec3 vColour; flat varying float vGone;
void main() {
  float seed = fract(dot(aAt, vec3(3.17, 1.73, 2.39))) * 6.283, high = clamp(aAt.y * 0.12, 0.15, 1.0), near = exp(-dot(aAt.xy - uHand.xy, aAt.xy - uHand.xy) * 1.1) * uHand.w;
  #ifdef PLAYED
  near = exp(-dot(aAt - uHand.xyz, aAt - uHand.xyz) * 2.6) * uHand.w;          // here it is the cat herself who goes through them
  #endif
  vec3 at = aAt + 0.045 * high * vec3(sin(uTime * 0.8 + aAt.x * 0.45 + aAt.z * 0.4), 0.4 * sin(uTime * 1.0 + aAt.x * 0.7), 0.6 * sin(uTime * 0.7 + aAt.y * 0.5));
  at += near * 0.055 * vec3(sin(uTime * 15.0 + seed), cos(uTime * 13.0 + seed * 2.0), sin(uTime * 17.0 + seed * 3.0));
  // It turns about its own length, a little by itself, a lot when it is touched.
  float turn = 0.22 * sin(uTime * (1.6 + 0.3 * seed) + seed) + near * 0.8 * sin(uTime * 14.0 + seed * 5.0); vec3 up = normalize(cross(aLong, aWide)) * length(aWide);
  #ifdef PLAYED
  // Whoever walks through a tree with her does not look at leaves the size of a hand: what is close before the camera, or between it and her, folds away. The herbs and bushes at her feet do so only right before the camera, or they would stand there bare.
  float open_ = 1.0; if (uBetween.w > 0.0) { vec3 to = uBetween.xyz - cameraPosition; float k = clamp(dot(aAt - cameraPosition, to) / dot(to, to), 0.0, 0.94); float far = distance(aAt, cameraPosition); open_ = mix(smoothstep(0.25, 0.6, far), smoothstep(0.8, 2.3, far), smoothstep(1.2, 1.9, aAt.y)) * smoothstep(0.14, 0.42, distance(aAt, cameraPosition + to * k)); }
  at += (aLong * position.x + (aWide * cos(turn) + up * sin(turn)) * position.y) * open_;
  #else
  at += aLong * position.x + (aWide * cos(turn) + up * sin(turn)) * position.y;
  #endif
  vec4 room = uRooms[int(aLit.w + 0.5)]; vGone = room.z; vColour = aTint * (aLit.x * uLampTint * room.x + aLit.y * uSkyTint + aLit.z * uSunTint) * (0.92 + 0.16 * position.x);
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`;
const FRAGMENT = /* glsl */`
varying vec3 vColour; flat varying float vGone;
${SKY}
#ifdef PLAYED
${HANDOVER}
#endif
void main() {
  #ifdef PLAYED
  if (isAway(dotOf(gl_FragCoord.xy), uComes.x)) discard;
  #endif
  gl_FragColor = vec4(vColour, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb = mix(gl_FragColor.rgb, skyAt(gl_FragCoord.xy), vGone);
}`;

// Undoes pack.leaves: a column for each number, all leaves of it after one another.
export function leavesOf(blob, table, shared, more = {}) {
  const { count: n, low, span, reach, most } = table.leaves, bytes = new Uint8Array(blob), at = (column, i) => bytes[column * n + i]; if (bytes.length !== n * 18) throw new Error("the file of the leaves does not fit its table");
  const lists = { aAt: 3, aLong: 3, aWide: 3, aTint: 3, aLit: 4 }, made = Object.fromEntries(Object.entries(lists).map(([name, wide]) => [name, new Float32Array(n * wide)])), colours = table.palette.map(([, colour]) => new THREE.Color(colour));
  for (let i = 0; i < n; i += 1) {
    const colour = colours[at(12, i)], shade = 0.62 + (0.76 * at(13, i)) / 255; made.aLit[i * 4 + 3] = at(14, i);
    for (let k = 0; k < 3; k += 1) { made.aAt[i * 3 + k] = low[k] + ((at(k, i) + 256 * at(3 + k, i)) / 65520) * span; made.aLong[i * 3 + k] = ((at(6 + k, i) - 32) / 31) * reach; made.aWide[i * 3 + k] = ((at(9 + k, i) - 32) / 31) * reach; made.aLit[i * 4 + k] = (at(15 + k, i) / 252) ** 2 * most[k]; }
    made.aTint.set([colour.r * shade, colour.g * shade, colour.b * shade], i * 3);
  }
  const geometry = new THREE.InstancedBufferGeometry(); geometry.instanceCount = n; geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 0, 1, 0, 1, 0, 0, 0, -1, 0]), 3)); geometry.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [name, wide] of Object.entries(lists)) geometry.setAttribute(name, new THREE.InstancedBufferAttribute(made[name], wide));
  const uniforms = { ...shared, uHand: { value: new THREE.Vector4(0, -99, 0, 0) } }, mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, defines: { ...more, ROOMS }, side: THREE.DoubleSide })); mesh.frustumCulled = false; mesh.name = "leaves";
  // The pointer goes through the crown: the faster, the more it rustles, and a moment later it is still again.
  const spot = new THREE.Vector3(); return { mesh, hand: uniforms.uHand.value, update({ dt, moves, pointer, reach }) {
    const hand = uniforms.uHand.value; if (!moves) { hand.w = 0; return; } if (pointer.here) { reach(-3.4, spot); hand.x = spot.x; hand.y = spot.y; } hand.w += ((pointer.here ? Math.min(1, Math.abs(pointer.speed) * 0.14) : 0) - hand.w) * (1 - Math.exp(-dt * (Math.abs(pointer.speed) * 0.14 > hand.w ? 14 : 1.8)));
  } };
}
