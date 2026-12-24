// ABOUTME: The windows of the town in the Home PC, with a room behind each one that is worked out for every dot along the reader's own
// ABOUTME: line of sight, so it has depth when they move. All the windows are one mesh, and what the wet ground gives back of them is another.
import { THREE, addToShader } from "../kit.js";
import { BRIGHT_PURPLE, PURPLE, litBy } from "./light.js";
import { shapeOf } from "./parts.js";

// --- what the ground gives back ---

// The same surfaces once more, upside down under the ground, and drawn at the depth of the ground, so that anything that stands on it
// hides them. `uGround` is how high the ground is, `uBoard` where it ends, as the least x and z and the most, and `uWet` between which z
// the wet road lies.
export const ground = {
  uGround: { value: 0 }, uBoard: { value: new THREE.Vector4() }, uWet: { value: new THREE.Vector2() }, uDepth: { value: new THREE.Vector2() }
};
export const UNDER_AT = "varying vec3 vTrue; varying vec3 vUnder; uniform float uGround;\n";
export const UNDER_PASS = `vTrue = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vUnder = vec3(vTrue.x, 2.0 * uGround - vTrue.y, vTrue.z);
  transformed.y -= 2.0 * (vTrue.y - uGround);`;
export const UNDER = `
uniform float uGround; uniform vec4 uBoard; uniform vec2 uWet; uniform vec2 uDepth; varying vec3 vTrue; varying vec3 vUnder;
float grainAt(vec2 i) { return fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5); }
float grain(vec2 p) {
  vec2 i = floor(p); vec2 f = p - i; f = f * f * (3.0 - 2.0 * f);
  return mix(mix(grainAt(i), grainAt(i + vec2(1.0, 0.0)), f.x), mix(grainAt(i + vec2(0.0, 1.0)), grainAt(i + 1.0), f.x), f.y);
}
// Where the line of sight meets the ground, and how much is given back there: x and z of the place, and the strength.
vec3 onGround() {
  vec3 way = vUnder - cameraPosition;
  if (way.y > -1e-3) discard;
  vec3 hit = cameraPosition + way * ((uGround - cameraPosition.y) / way.y);
  if (hit.x < uBoard.x || hit.z < uBoard.y || hit.x > uBoard.z || hit.z > uBoard.w) discard;
  float z = (viewMatrix * vec4(hit, 1.0)).z + 0.12;
  gl_FragDepth = (uDepth.x * z + uDepth.y) / -z * 0.5 + 0.5;
  float glance = 1.0 - abs(normalize(way).y);
  float wet = mix(0.4, 1.2, smoothstep(uWet.x - 1.0, uWet.x, hit.z) * (1.0 - smoothstep(uWet.y, uWet.y + 1.0, hit.z)));
  return vec3(hit.xz, wet * (0.07 + 0.5 * glance * glance * glance) * exp(-(vTrue.y - uGround) * 0.105));
}
`;
export function givenBack(shape, material) {
  Object.assign(material, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(shape, material);
  mesh.userData.emits = mesh.userData.ambient = true;
  mesh.renderOrder = -1;
  mesh.onBeforeRender = (renderer, scene, camera) => ground.uDepth.value.set(camera.projectionMatrix.elements[10], camera.projectionMatrix.elements[14]);
  return mesh;
}

// --- the rooms ---

// Windows that change together are a group, and each group has its own values below. So many groups there can be.
const GROUPS = 9;
const ROOMS = `
varying vec2 vCell; flat varying vec3 vRight; flat varying vec4 vRoom; flat varying vec3 vPane; flat varying vec3 vBars;
uniform float uTime; uniform float uDay; uniform vec3 uOwned; uniform vec3 uDusk;
uniform float uTaken[${GROUPS}]; uniform float uWake[${GROUPS}]; uniform float uAll[${GROUPS}]; uniform float uFloors[${GROUPS}]; uniform vec3 uHome[${GROUPS}];
float chance(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec4 roomBehind(vec3 at, vec3 eye, vec2 cell) {
  int own = int(vPane.z + 0.5);
  vec2 id = floor(cell); vec2 f = cell - id;
  vec2 soft = max(fwidth(vCell), vec2(1e-4));
  vec2 inside = clamp((vPane.xy * 0.5 - abs(f - 0.5)) / soft + 0.5, 0.0, 1.0);
  float pane = mix(inside.x * inside.y, vPane.x * vPane.y, smoothstep(0.4, 1.0, max(soft.x, soft.y)));
  // the bars that hold the glass, as wide as they are at any size of window
  vec2 bars = (0.5 - abs(fract(f * vBars.xy + 0.5) - 0.5)) / vBars.xy;
  vec2 clear_ = mix(vec2(1.0), clamp((bars - 0.055 / vRoom.zw) / soft + 0.5, 0.0, 1.0), step(1.5, vBars.xy));
  pane *= mix(1.0, clear_.x * clear_.y, 1.0 - smoothstep(0.1, 0.3, max(soft.x, soft.y)));
  float a = chance(id + vRoom.x); float b = chance(id * 1.7 + vRoom.x + 3.1); float c = chance(id * 2.3 + vRoom.x + 7.7);
  float on = smoothstep(0.0, 0.05, vRoom.y + uAll[own] - a - 0.05 * sin(uTime * (0.05 + b * 0.08) + c * 40.0));
  vec3 r = normalize(vRight); vec3 n = cross(r, vec3(0.0, 1.0, 0.0));
  vec3 v = normalize(at - eye);
  vec2 way = vec2(dot(v, r), v.y);
  way = mix(vec2(1e-4), way, step(vec2(1e-4), abs(way)));
  float into = max(-dot(v, n), 0.03);
  // The room is as much bigger than its window as the wall says.
  vec2 room = vRoom.zw * vBars.z;
  vec2 from = (f - 0.5) * vRoom.zw;
  float deep = room.x * 1.25;
  vec2 side = (sign(way) * room * 0.5 - from) / way;
  float back = deep / into;
  float t = min(min(side.x, side.y), back);
  vec3 hit = vec3(from + way * t, into * t);
  float up = hit.y / room.y + 0.5;
  float light;
  if (back <= t + 1e-5) {
    // the wall behind, with something standing against it
    light = 0.5 + 0.4 * up;
    light *= 1.0 - 0.45 * step(abs(hit.x / room.x - (b - 0.5) * 0.7), 0.12 + 0.12 * c) * step(up, 0.3 + 0.3 * a);
  } else if (side.y <= t + 1e-5) light = way.y > 0.0 ? 1.25 - 0.7 * abs(hit.z / deep - 0.45) : 0.34;
  else light = (0.4 + 0.36 * up) * (1.0 - 0.3 * hit.z / deep);
  // Now and then somebody walks through one of the rooms.
  float turn = uTime * 0.11 + b * 9.0;
  if (uTime > 0.0 && chance(id + vRoom.x + floor(turn)) > 0.8) {
    vec2 half_ = from + way * min(deep * 0.5 / into, t);
    float walks = (fract(turn) * 2.4 - 1.2) * room.x * (a > 0.5 ? 1.0 : -1.0);
    float tall = room.y;
    vec2 to = vec2(half_.x - walks, half_.y);
    float someone = min(length(to - vec2(0.0, tall * 0.1)) - tall * 0.075, max(abs(to.x) - tall * (0.12 - 0.05 * smoothstep(-0.12, 0.03, to.y / tall)), to.y - tall * 0.03));
    light *= 1.0 - 0.72 * (1.0 - smoothstep(-0.02, 0.05, someone / tall));
  }
  // Curtains where the room is bigger than its window, and in some of the others a blind let down some of the way.
  float home = step(1.01, vBars.z);
  float side_ = abs(f.x - 0.5);
  light = mix(light, 0.62 + 0.13 * sin(side_ * 95.0), home * smoothstep(0.29, 0.31, side_ + 0.05 * f.y));
  light = mix(light, 0.7, (1.0 - home) * step(0.62, c) * step(0.5 + vPane.y * (0.5 - (c - 0.62) * 1.9), f.y));
  light *= 0.6 + 0.7 * b;
  // The floors that the attacker has, counted from the ground.
  float had = clamp(uTaken[own] * (uFloors[own] + 1.0) - id.y, 0.0, 1.0);
  float glance = pow(1.0 - into, 3.0);
  vec3 dark = uDusk * (0.35 + 1.1 * glance + 0.25 * f.y);
  vec3 lit = mix(uHome[own] * mix(vec3(1.0, 0.86, 0.68), vec3(0.94, 0.98, 1.04), c * c), uOwned, had) * light;
  vec3 night = mix(dark, lit, max(on, had * 0.7) * uWake[own]);
  vec3 day = mix(uDusk * (0.75 + 0.5 * b) + 0.4 * glance, uOwned * (0.6 + 0.5 * light), had);
  return vec4(mix(night, day, uDay), pane);
}
`;
const ROOMS_AT = `attribute vec2 aCell; attribute vec3 aRight; attribute vec4 aRoom; attribute vec3 aPane; attribute vec3 aBars;
varying vec2 vCell; flat varying vec3 vRight; flat varying vec4 vRoom; flat varying vec3 vPane; flat varying vec3 vBars;
`;
const ROOMS_PASS = "vCell = aCell; vRight = mat3(modelMatrix) * aRight; vRoom = aRoom; vPane = aPane; vBars = aBars;";
const ITEMS = { position: 3, aCell: 2, aRight: 3, aRoom: 4, aPane: 3, aBars: 3, color: 3 };
// Which way a wall runs, seen from outside it.
const RIGHT = { front: [1, 0, 0], right: [0, 0, -1], left: [0, 0, 1] };

// All the windows of a place. `group({ home, floors })` starts windows that change together: `home` the colour of their light, `floors`
// how many floors the attacker takes one after another. It gives back
//
//   wall(side, [x, y, z], [w, h], [cols, rows], { lit, pane, bars, room, tone })
//
// with the place as the middle of the wall's foot, `lit` the share of its rooms with a light on, `pane` how much of a room's front is
// glass, `bars` how many parts the glass is in, `room` how much bigger the room is than its front and `tone` the wall round it; and the
// group's `state`: `taken`, `wake` and `all` (every light on), each from 0 to 1.
export function windowsOf(tones, rig, clock) {
  const made = Object.fromEntries(Object.keys(ITEMS).map((name) => [name, []]));
  const index = [];
  const values = (one) => ({ value: Array.from({ length: GROUPS }, one) });
  const uniforms = {
    uTime: clock, uDay: { value: tones.day ? 1 : 0 },
    uOwned: { value: tones.day ? PURPLE.clone() : BRIGHT_PURPLE.clone().multiplyScalar(1.05) },
    uDusk: { value: tones.day ? tones.window.clone() : tones.sky.clone().multiplyScalar(0.1) },
    uTaken: values(() => 0), uWake: values(() => 1), uAll: values(() => 0), uFloors: values(() => 1), uHome: values(() => new THREE.Color())
  };
  let [groups, seed] = [0, 0];
  const group = ({ home = tones.window, strong = 1, floors = 1 } = {}) => {
    const own = groups++;
    if (own >= GROUPS) throw new Error("More groups of windows than there is room for");
    uniforms.uHome.value[own].copy(home).multiplyScalar(strong);
    uniforms.uFloors.value[own] = floors;
    const wall = (side, [x, y, z], [w, h], [cols, rows], { lit, pane, bars = [1, 1], room = 1, tone }) => {
      const way = RIGHT[side];
      const n = made.position.length / 3;
      seed += 17.31;
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        made.position.push(x + way[0] * (u - 0.5) * w, y + v * h, z + way[2] * (u - 0.5) * w);
        made.aCell.push(u * cols, v * rows);
        made.aRight.push(...way);
        made.aRoom.push(seed % 97, lit, w / cols, h / rows);
        made.aPane.push(...pane, own);
        made.aBars.push(...bars, room);
        made.color.push(tone.r, tone.g, tone.b);
      }
      index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    const state = {
      set taken(k) { uniforms.uTaken.value[own] = k; },
      set wake(k) { uniforms.uWake.value[own] = k; },
      set all(k) { uniforms.uAll.value[own] = k; },
      get all() { return uniforms.uAll.value[own]; }
    };
    return { wall, state };
  };
  const build = () => {
    const shape = shapeOf(Object.fromEntries(Object.entries(ITEMS).map(([name, size]) => [name, [made[name], size]])), index);
    const material = litBy(new THREE.MeshBasicMaterial({ vertexColors: true }), rig);
    addToShader(material, "rooms", (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = ROOMS_AT + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n${ROOMS_PASS}`);
      shader.fragmentShader = ROOMS + shader.fragmentShader.replace("outgoingLight *= townLight();", `outgoingLight *= townLight();
  vec4 room_ = roomBehind(vAt, cameraPosition, vCell);
  outgoingLight = mix(outgoingLight, room_.rgb, room_.a);`);
    });
    const meshes = [new THREE.Mesh(shape, material)];
    if (tones.day) return meshes;
    const under = new THREE.MeshBasicMaterial();
    addToShader(under, "roomsUnder", (shader) => {
      Object.assign(shader.uniforms, uniforms, ground);
      shader.vertexShader = ROOMS_AT + UNDER_AT + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
  ${ROOMS_PASS}
  ${UNDER_PASS}`);
      shader.fragmentShader = ROOMS + UNDER + shader.fragmentShader.replace("#include <opaque_fragment>", `vec3 there = onGround();
  vec3 eye = vec3(cameraPosition.x, 2.0 * uGround - cameraPosition.y, cameraPosition.z);
  vec2 shaken = vCell + vec2(grain(there.xy * 2.1) - 0.5, grain(there.xy * 2.1 + 9.0) - 0.5) * 0.03 * (vTrue.y - uGround);
  vec4 room_ = roomBehind(vTrue, eye, shaken);
  outgoingLight = room_.rgb * room_.a * there.z;
#include <opaque_fragment>`);
    });
    meshes.push(givenBack(shape, under));
    return meshes;
  };
  return { group, build };
}
