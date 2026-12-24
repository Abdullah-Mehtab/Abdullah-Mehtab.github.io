// ABOUTME: The roads of the town in the Home PC, which are the tracks of its motherboard: flat strips of copper, the lights that drive along
// ABOUTME: them, and the line of light that the attacker leaves behind on their way to a door.
import { THREE, addToShader, clamp01 } from "../kit.js";
import { shapeOf } from "./parts.js";

// Every point of a path moved `by` sideways, with the corners kept sharp, so tracks that run side by side stay side by side round a bend.
function beside(points, by) {
  const way = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  return points.map((here, i) => {
    const a = i ? way(points[i - 1], here) : way(here, points[1]);
    const b = i < points.length - 1 ? way(here, points[i + 1]) : a;
    const n = [-(a[1] + b[1]), a[0] + b[0]];
    const l = Math.hypot(...n) || 1;
    const k = by / ((n[0] * -a[1] + n[1] * a[0]) / l);
    return [here[0] + (n[0] / l) * k, here[1] + (n[1] / l) * k];
  });
}
export const bundle = (points, count, gap) => Array.from({ length: count }, (_, i) => beside(points, (i - (count - 1) / 2) * gap));

// Flat strips, as many as wanted in one mesh. A path is given on a surface: `on(a, b)` says where on it a point is. `more` is said of the
// whole strip.
export function strips() {
  const [at, way, extra, index] = [[], [], [], []];
  const add = (points, wide, on, more) => {
    const [left, right] = [beside(points, -wide / 2), beside(points, wide / 2)];
    let gone = 0;
    points.forEach(([a, b], i) => {
      if (i) gone += Math.hypot(a - points[i - 1][0], b - points[i - 1][1]);
      const n = at.length / 3;
      at.push(...on(...left[i]), ...on(...right[i]));
      way.push(gone, -1, gone, 1);
      extra.push(...more, ...more);
      if (i) index.push(n - 2, n - 1, n, n, n - 1, n + 1);
    });
  };
  return { add, shape: (name, size) => shapeOf({ position: [at, 3], aWay: [way, 2], ...(name && { [name]: [extra, size] }) }, index) };
}

// The lights that drive on them, as one mesh. A strip's `aTrack` is how fast its lights go and which way, where they start, how far apart
// they are, and whether the reader sees them from behind.
export function lightsOnRoads(list, tones, clock) {
  const material = new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: tones.day ? THREE.NormalBlending : THREE.AdditiveBlending,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2
  });
  const uniforms = {
    uTime: clock,
    uComing: { value: tones.day ? tones.dark.clone() : tones.lamp.clone().multiplyScalar(1.15) },
    uGoing: { value: tones.day ? tones.dark.clone() : tones.sky.clone().lerp(new THREE.Color(0xffffff), 0.25).multiplyScalar(0.62) }
  };
  addToShader(material, "traffic", (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = "attribute vec2 aWay; attribute vec4 aTrack; varying vec2 vWay; flat varying vec4 vTrack;\n"
      + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vWay = aWay; vTrack = aTrack;");
    shader.fragmentShader = `varying vec2 vWay; flat varying vec4 vTrack; uniform float uTime; uniform vec3 uComing; uniform vec3 uGoing;
float turn(float n) { return fract(sin(n * 91.7) * 4735.3); }
` + shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
  float way = sign(vTrack.x) * vWay.x - abs(vTrack.x) * uTime + vTrack.y;
  float n = floor(way / vTrack.z);
  float here = way - n * vTrack.z;
  float head = vTrack.z * (0.42 + 0.5 * turn(n + vTrack.y));
  float behind = head - here;
  float light = behind > 0.0 ? exp(-behind * 0.34) : exp(behind * 7.0);
  light *= step(turn(n * 1.3 + vTrack.y + 5.0), 0.78);
  float across = abs(vWay.y);
  float wheel = exp(-pow((across - 0.36) / 0.16, 2.0)) + 0.35 * exp(-across * across * 5.0);
  diffuseColor.rgb = mix(uComing, uGoing, vTrack.w);
  diffuseColor.a *= light * wheel;`);
  });
  const mesh = new THREE.Mesh(list.shape("aTrack", 4), material);
  mesh.userData.emits = mesh.userData.ambient = true;
  mesh.renderOrder = 1;
  return mesh;
}

// A line of light along a path of [x, z, y]. `show(from, to)`: how much of it is there, and how much of its tail has gone.
export function trail(points, colour, wide = 1.1) {
  const path = points.map(([x, z, y]) => new THREE.Vector3(x, y, z));
  const [at, along, index] = [[], [], []];
  let gone = 0;
  const lengths = path.map((p, i) => (gone += i ? p.distanceTo(path[i - 1]) : 0));
  path.forEach((p, i) => {
    const ahead = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]);
    // Across a climb the ribbon is laid flat to the front, along the ground flat to the ground.
    const across = new THREE.Vector3(-ahead.z, 0, ahead.x);
    if (across.lengthSq() < 1e-4 || Math.abs(ahead.y) > Math.hypot(ahead.x, ahead.z)) across.set(1, 0, 0);
    across.setLength(wide / 2);
    at.push(p.x - across.x, p.y, p.z - across.z, p.x + across.x, p.y, p.z + across.z);
    along.push(lengths[i], 0, lengths[i], 1);
    if (i) index.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  });
  const material = new THREE.MeshBasicMaterial({ color: colour, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const uniforms = { uFrom: { value: 0 }, uTo: { value: gone }, uTime: { value: 0 } };
  addToShader(material, "trail", (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = "varying vec2 vWay;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vWay = uv;");
    shader.fragmentShader = "varying vec2 vWay; uniform float uFrom; uniform float uTo; uniform float uTime;\n"
      + shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
  float across = 1.0 - abs(vWay.y * 2.0 - 1.0);
  float here = smoothstep(uFrom - 0.02, uFrom + 1.6, vWay.x) * (1.0 - smoothstep(uTo - 0.05, uTo + 0.02, vWay.x));
  float pulse = 0.72 + 0.28 * smoothstep(0.6, 1.0, sin(vWay.x * 1.3 - uTime * 5.0));
  diffuseColor.a *= here * (0.3 * smoothstep(0.0, 0.6, across) + 0.9 * smoothstep(0.5, 0.75, across)) * pulse;`);
  });
  const mesh = new THREE.Mesh(shapeOf({ position: [at, 3], uv: [along, 2] }, index), material);
  mesh.userData.ambient = mesh.userData.emits = true;
  mesh.renderOrder = 2;
  return {
    mesh,
    show(from, to, time = 0) {
      uniforms.uFrom.value = from * gone - (from === 0 ? 1.6 : 0);
      uniforms.uTo.value = to * gone;
      uniforms.uTime.value = time;
      mesh.visible = to > 0 && from < 1;
    },
    at(k, into) {
      const goal = clamp01(k) * gone;
      let i = 1;
      while (i < path.length - 1 && lengths[i] < goal) i++;
      return into.lerpVectors(path[i - 1], path[i], clamp01((goal - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1)));
    }
  };
}

// The lamps give a little back on the ground itself, drawn out towards the reader as on a wet road. `wet` says in the shader how wet it is
// at `vAt`, from nought to one.
export function glossy(material, wet) {
  addToShader(material, "gloss", (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("outgoingLight *= townLight();", `outgoingLight *= townLight();
  vec3 from_ = reflect(normalize(vAt - cameraPosition), vec3(0.0, 1.0, 0.0));
  float wet_ = ${wet};
  for (int i = 0; i < 12; i++) {
    if (dot(uLampGives[i], vec3(1.0)) <= 0.0) continue;
    vec3 to = uLampAt[i].xyz - vAt;
    float far2 = dot(to, to) / (uLampAt[i].w * uLampAt[i].w * 5.0);
    outgoingLight += uLampGives[i] * pow(max(dot(normalize(to), from_), 0.0), 70.0) * 0.18 * wet_ / (1.0 + far2);
  }`);
  });
  return material;
}
