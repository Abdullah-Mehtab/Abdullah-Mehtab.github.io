// ABOUTME: The soft light round every lit bulb, and the steam over the tea, both as points: one draw call each.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { ROOMS } from "./plan.js";

export function bulbs(list, shared) {
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(list.flatMap(([x, y, z, r]) => [x, y, z + r + 0.05])), 3)); geometry.setAttribute("aBulb", new THREE.BufferAttribute(new Float32Array(list.flatMap(([, , , r, room, screens]) => [r, room, screens])), 3));
  const uniforms = { uRooms: shared.uRooms, uHighAtOne: { value: 1000 }, uTint: { value: new THREE.Color(1, 0.72, 0.42) }, uLoud: { value: 0.5 } };
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({ uniforms, defines: { ROOMS }, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
    vertexShader: "attribute vec3 aBulb; uniform vec4 uRooms[ROOMS]; uniform float uHighAtOne; varying float vA; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; vec4 room = uRooms[int(aBulb.y + 0.5)]; gl_PointSize = min((0.30 + aBulb.x * 7.0) * uHighAtOne / -p.z, 420.0); vA = mix(room.x, room.y, aBulb.z) * (1.0 - room.z); }",
    fragmentShader: "uniform vec3 uTint; uniform float uLoud; varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(1.0 - r, 0.0), 2.6); gl_FragColor = vec4(uTint * a * vA * uLoud, 1.0); }" }));
  points.frustumCulled = false; points.renderOrder = 6; return { points, uniforms };
}

// Each dot of steam leaves its cup, drifts up and thins out, for ever. The things it rises from say where, how high, how wide and how many (kit.mark).
export function steam(marks, shared) {
  const place = [], seed = []; for (const { at, high, wide, count, room } of marks.filter((m) => m.what === "steam")) for (let i = 0; i < count; i++) { place.push(...at); seed.push(i / count, high, wide, room); }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(place), 3)); geometry.setAttribute("aSeed", new THREE.BufferAttribute(new Float32Array(seed), 4));
  const uniforms = { uRooms: shared.uRooms, uTime: shared.uTime, uHighAtOne: { value: 1000 }, uInk: { value: new THREE.Color("#fff3e0") } };
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({ uniforms, defines: { ROOMS }, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: "attribute vec4 aSeed; uniform vec4 uRooms[ROOMS]; uniform float uTime; uniform float uHighAtOne; varying float vA; void main() { float t = fract(aSeed.x + uTime * 0.16); float s = aSeed.x * 91.7; vec3 at = position; at.y += t * aSeed.y; at.x += aSeed.z * (sin(s) * 0.4 + sin(t * 7.0 + s * 3.0) * t * 0.9); at.z += aSeed.z * cos(s * 1.7) * 0.4; vec4 p = modelViewMatrix * vec4(at, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = clamp((0.012 + 0.016 * t) * uHighAtOne / -p.z, 1.0, 7.0); vec4 room = uRooms[int(aSeed.w + 0.5)]; vA = smoothstep(0.0, 0.12, t) * (1.0 - t) * 0.55 * room.x * (1.0 - room.z); }",
    fragmentShader: "uniform vec3 uInk; varying float vA; void main() { float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(uInk, (1.0 - smoothstep(0.25, 0.5, r)) * vA); }" }));
  points.frustumCulled = false; points.renderOrder = 7; return { points, uniforms };
}
