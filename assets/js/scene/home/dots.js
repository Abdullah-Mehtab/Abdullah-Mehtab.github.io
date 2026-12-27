// ABOUTME: His face out of dots. They gather when the page opens, lean away from the pointer, and on the scroll they fall and land in the house.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { breather } from "./warm.js";

const VERTEX = /* glsl */`
attribute vec3 aLand; attribute vec4 aSeed; attribute float aTone;
uniform float uFall; uniform float uGather; uniform float uTime; uniform float uHighAtOne;
uniform vec3 uPointer; uniform float uPush; uniform vec4 uTurn; uniform float uDay; uniform float uCell;
varying float vBright; varying float vSpark; varying float vWide;
float ease(float t) { return t * t * (3.0 - 2.0 * t); }
void main() {
  // The face: turned a little towards the pointer about its own middle, breathing.
  vec3 at = position; vec3 middle = uTurn.xyz;
  vec3 d = at - middle;
  float cy = cos(uTurn.w), sy = sin(uTurn.w); d = vec3(d.x * cy + d.z * sy, d.y, -d.x * sy + d.z * cy);
  at = middle + d; at.y += sin(uTime * 0.7) * 0.035; at.x += sin(uTime * 0.5 + position.y * 0.6) * 0.022;
  at += 0.005 * vec3(sin(uTime * 1.3 + aSeed.x * 40.0), cos(uTime * 1.1 + aSeed.y * 40.0), 0.0);
  // Away from the pointer, a finger's width: the face ripples and stays a face.
  vec2 off = at.xy - uPointer.xy; float reach = length(off); float push = exp(-reach * reach * 0.8) * uPush;
  at.xy += off / max(reach, 0.9) * push * (0.13 + 0.05 * aSeed.z); at.z += push * 0.55;
  // Out of loose dust when the page opens.
  float g = ease(clamp(uGather * 1.7 - aSeed.x * 0.7, 0.0, 1.0));
  vec3 dust = position + vec3((aSeed.y - 0.5) * 15.0, (aSeed.z - 0.5) * 10.0, (aSeed.w - 0.5) * 9.0);
  at = mix(dust, at, g);
  // The fall: the lowest go first, each lets go of the face, drops, and lands on something in the house.
  float t = clamp((uFall * 1.62 - aSeed.w * 0.62), 0.0, 1.0);
  float down = t * t * (1.8 - 0.8 * t), across = ease(clamp(t * 1.15 - 0.1, 0.0, 1.0));
  vec3 way = vec3(mix(at.x, aLand.x, across), mix(at.y, aLand.y, down), mix(at.z, aLand.z, across));
  way.x += sin(t * 3.1416) * (0.5 * sin(aSeed.x * 50.0 + t * 5.0)); way.z += sin(t * 3.1416) * (1.1 + 1.6 * aSeed.y);
  at = mix(at, way, step(0.0001, t));
  vec4 seen = viewMatrix * vec4(at, 1.0); gl_Position = projectionMatrix * seen;
  float landed = smoothstep(0.93, 1.0, t); float flying = smoothstep(0.02, 0.2, t) * (1.0 - landed);
  // By night a dot is light, big where the face is bright. By day it is ink, big where the face is dark.
  float mark = mix(aTone, 1.0 - aTone, uDay); float size = mix(uCell * (0.34 + 0.74 * pow(mark, 0.75)), 0.040, max(flying, landed)); size *= mix(1.0, smoothstep(0.02, 0.22, mark + flying + landed), uDay);
  float gone = smoothstep(0.0, 1.0, clamp((uFall - 0.86) / 0.14, 0.0, 1.0)); size *= 1.0 - gone;
  size *= mix(0.55, 1.0, g);
  // One dot of the screen more all round, for a soft edge.
  vWide = clamp(size * uHighAtOne / max(-seen.z, 0.1), 0.5, 14.0); gl_PointSize = vWide + 2.0;
  vBright = mix(mix(0.55 + 0.45 * pow(mark, 0.7), 0.95, max(flying, landed)), 0.0, gone * 0.6) * mix(0.35, 1.0, g);
  vSpark = max(flying, landed);
}`;

const FRAGMENT = /* glsl */`
uniform vec3 uInk; uniform vec3 uSpark; uniform float uLoud;
varying float vBright; varying float vSpark; varying float vWide;
void main() {
  float a = clamp(vWide * 0.5 - length(gl_PointCoord - 0.5) * (vWide + 2.0) + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(mix(uInk, uSpark, vSpark), a * vBright * uLoud);
}`;

// Steps through the numbers 0 to 1 without ever bunching up, the same on every visit.
const spread = (i, k) => (0.5 + i * [0.7548776662466927, 0.5698402909980532, 0.6180339887498949, 0.4142135623730951][k]) % 1;

// Where the middle of the face is in its picture, from the left (face.py prints it).
const MIDDLE = 0.531;

// Points on the house's own triangles that the visitor can see, more on what is bigger.
async function landings(house, count) {
  const breathe = breather();
  const { attributes, triangles, low, table } = house;
  const place = attributes.position.array, facing = attributes.aFacing.array, what = attributes.aWhat.array;
  const still = table.parts.find((p) => p.name === "house"); const list = [], areas = []; let sum = 0;
  const [a, b, c, e, f] = Array.from({ length: 5 }, () => new THREE.Vector3());
  const at = (v, i) => v.set(place[i * 3], place[i * 3 + 1], place[i * 3 + 2]).multiplyScalar(table.span / 65535).add(low);
  for (let t = still.start; t < still.start + still.count; t += 3) {
    if (!((t / 3) & 2047)) await breathe();
    const [i, j, k] = [triangles.array[t], triangles.array[t + 1], triangles.array[t + 2]]; const room = what[i * 4 + 1];
    if (room === 9 || room === 0 || facing[i * 4 + 2] < -20) continue;
    at(a, i); at(b, j); at(c, k); const area = Math.min(e.subVectors(b, a).cross(f.subVectors(c, a)).length() / 2, 1.2) ** 0.75;
    sum += area; list.push(t); areas.push(sum);
  }
  const out = new Float32Array(count * 3);
  for (let n = 0; n < count; n++) {
    if (!(n & 1023)) await breathe();
    const want = spread(n, 0) * sum; let [lo, hi] = [0, areas.length - 1]; while (lo < hi) { const m = (lo + hi) >> 1; if (areas[m] < want) lo = m + 1; else hi = m; }
    let [u, v] = [spread(n, 1), spread(n, 2)]; if (u + v > 1) [u, v] = [1 - u, 1 - v];
    at(a, triangles.array[list[lo]]); at(b, triangles.array[list[lo] + 1]); at(c, triangles.array[list[lo] + 2]);
    a.addScaledVector(e.subVectors(b, a), u).addScaledVector(f.subVectors(c, b).add(e), v); out.set([a.x, a.y, a.z + 0.02], n * 3);
  }
  return out;
}

// eye: from there every dot lies where it lies in the photo, however far it stands out.
export function faceOfDots(image, { x, y, z, high, deep, eye }, shared) {
  const canvas = document.createElement("canvas"); const [w, h] = [canvas.width, canvas.height] = [image.naturalWidth, image.naturalHeight];
  const pen = canvas.getContext("2d", { willReadFrequently: true }); pen.drawImage(image, 0, 0); const px = pen.getImageData(0, 0, w, h).data;
  const [places, tones, seeds] = [[], [], []]; const cell = high / h;
  for (let row = 0; row < h; row++) for (let col = 0; col < w; col++) {
    const i = (row * w + col) * 4; if (px[i + 2] < 90) continue;
    const n = places.length / 3, across = x + (col - w * MIDDLE + 0.5) * cell, up = y + (h / 2 - row) * cell, out = (px[i + 1] / 255) * deep, k = out / (eye[2] - z); places.push(across + (eye[0] - across) * k, up + (eye[1] - up) * k, z + out);
    tones.push(px[i] / 255);
    seeds.push(spread(n, 0), spread(n, 1), spread(n, 2), Math.min(1, Math.max(0, 1 - row / h + (spread(n, 3) - 0.5) * 0.35)));
  }
  const count = places.length / 3; const geometry = new THREE.BufferGeometry();
  const put = (name, list, size) => geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), size));
  put("position", places, 3); put("aTone", tones, 1); put("aSeed", seeds, 4); put("aLand", places, 3); geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
  const uniforms = { uFall: { value: 0 }, uGather: { value: 0 }, uTime: shared.uTime, uHighAtOne: { value: 1000 }, uPointer: { value: new THREE.Vector3(99, 99, 0) }, uPush: { value: 0 }, uTurn: { value: new THREE.Vector4(x, y, z + deep * 0.3, 0) }, uDay: { value: 0 }, uCell: { value: cell }, uInk: { value: new THREE.Color() }, uSpark: { value: new THREE.Color() }, uLoud: { value: 1 } };
  const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, transparent: true, depthWrite: false, toneMapped: false });
  const points = new THREE.Points(geometry, material); points.frustumCulled = false; points.renderOrder = 5;
  return { points, uniforms, count, async land(house) { geometry.setAttribute("aLand", new THREE.BufferAttribute(await landings(house, count), 3)); } };
}
