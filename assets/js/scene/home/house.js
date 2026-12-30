// ABOUTME: Reads the baked house and draws it: one body for everything that stands still, one small body for each thing that moves or is painted.
// ABOUTME: Four lights are baked apart (lamps, sky, sun, screens), so the page can turn each room's lamps up and down and make it day or night.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { PATTERNS, SKY, SURFACE, UNDER_CASSIE, patternRows } from "./shading.js";
import { ALONG, BETWEEN, EDGE, FACE, GARAGE, KITCHEN, PLACE, ROOMS, STREET, WORKSHOP } from "./plan.js";
import { leavesOf } from "./leaves.js";
import { nextFrame, turn } from "./warm.js";

// What all parts share lies in one block that is written once a frame, instead of being told to each part by itself: how bright each room is, the colours of the house and which pattern each has, and the patterns. One block and not three, because
// three.js remembers for each shader only the last block it was given.
const HOUSE = /* glsl */`layout(std140) uniform House { vec4 uRooms[ROOMS]; vec4 uPalette[COLOURS]; vec4 uPattern[PATTERNS]; };`;
const VERTEX = /* glsl */`${HOUSE}
attribute vec2 aLight; attribute vec2 aPicture; attribute vec4 aWhat; attribute vec4 aFacing;
uniform vec3 uLow; uniform float uSpan;
uniform float uTime; uniform float uSeed; uniform float uCloth;          // 1 for what hangs in the wind
#ifdef KEYS
uniform float uPress[80];
#endif
#ifdef HUNG
uniform vec4 uCatPat;     // where Cassie last patted the paper, and when
#endif
flat varying vec3 vColour; flat varying int vKind; flat varying vec4 vRoom; flat varying float vGlow; flat varying int vOutside;
varying vec2 vLight; varying vec2 vPicture; varying vec3 vAt; varying vec3 vFacing; varying vec3 vWorld;
void main() {
  // Whole numbers come as shares of 255: plain bytes would make some graphics drivers build the whole shader again on the first frame, and the page would stand still.
  vec4 what = aWhat * 255.0; int colour = int(what.x + 0.5), room = int(what.y + 0.5);
  vColour = uPalette[colour].rgb; vKind = int(uPalette[colour].a + 0.5); vRoom = uRooms[room]; vGlow = what.z; vOutside = room == ${STREET} ? 1 : 0;
  vLight = aLight; vPicture = aPicture; vFacing = aFacing.xyz;
  vec3 at = position * uSpan + uLow; vAt = at;
  #ifdef KEYS
  at.y -= uPress[int(what.w + 0.5)] * 0.012;
  #endif
  if (uCloth > 0.0) { float loose = clamp(-at.y * 1.3, 0.0, 1.0); at.z += loose * (sin(uTime * 1.7 + at.x * 5.0 + uSeed) * 0.05 + sin(uTime * 2.9 + at.y * 4.0) * 0.02); at.x += loose * sin(uTime * 1.1 + uSeed) * 0.03; }
  vec4 world = modelMatrix * vec4(at, 1.0); vWorld = world.xyz;
  #ifdef HUNG
  float since = uTime - uCatPat.w, away = distance(world.xyz, uCatPat.xyz); if (since >= 0.0 && since < 1.6) world.xyz += normalize(aFacing.xyz) * exp(-away * away * 9.0) * exp(-since * 3.4) * sin(since * 24.0 - away * 15.0) * 0.030;
  vRoom = max(uRooms[${KITCHEN}], uRooms[${GARAGE}]); vRoom.z = uRooms[room].z;     // the list runs from one lit room into another
  #endif
  #ifdef THROUGH
  vRoom = uRooms[world.x < 0.0 ? ${KITCHEN} : ${WORKSHOP}];
  #endif
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const FRAGMENT = /* glsl */`${HOUSE}
uniform vec4 uGlass;
uniform sampler2D uByLamps; uniform sampler2D uBySky; uniform sampler2D uBySun; uniform sampler2D uByScreens; uniform vec4 uMost; uniform vec4 uEven; uniform vec4 uThere;
uniform vec3 uLampTint; uniform vec3 uSkyTint; uniform vec3 uSunTint; uniform vec3 uScreenTint;
#ifdef PICTURE
uniform sampler2D uPicture;
#endif
flat varying vec3 vColour; flat varying int vKind; flat varying vec4 vRoom; flat varying float vGlow; flat varying int vOutside;
varying vec2 vLight; varying vec2 vPicture; varying vec3 vAt; varying vec3 vFacing; varying vec3 vWorld;
${SKY}
#if !defined(PICTURE) && !defined(PLAIN)
${SURFACE}
#endif
${UNDER_CASSIE}
// Light falls out of every room onto the pavement before it, so that is as bright as the room behind it, and one goes over softly into the next.
vec4 spill(vec4 street) {
  float x = vWorld.x; vec4 room = uRooms[${ALONG[0]}];
${ALONG.slice(1).map((next, i) => `  room = mix(room, uRooms[${next}], smoothstep(${(BETWEEN[i] - 1.1).toFixed(2)}, ${(BETWEEN[i] + 1.1).toFixed(2)}, x));`).join("\n")}
  return mix(street, room, (1.0 - smoothstep(${(EDGE - 0.6).toFixed(2)}, ${(EDGE + 1).toFixed(2)}, abs(x))) * smoothstep(${(FACE - 0.05).toFixed(2)}, ${FACE.toFixed(2)}, vWorld.z) * (1.0 - 0.6 * smoothstep(2.5, 6.0, vWorld.z)));
}
// The lamps, the sky, the sun and the screens. One that has not arrived yet (uThere) is as bright everywhere as it is on average.
// The truck keeps the light from the road under it. uTruck: where its middle is, along the road and across, and how far it reaches from there.
uniform vec4 uTruck; float underTruck(vec3 at) { vec2 far = max(abs(at.xz - uTruck.xy) - uTruck.zw, 0.0); return at.y > 0.05 ? 1.0 : 1.0 - 0.8 * exp(-dot(far, far) * 9.0); }
vec4 baked(vec2 p) { vec4 v = vec4(texture2D(uByLamps, p).r, texture2D(uBySky, p).r, texture2D(uBySun, p).r, texture2D(uByScreens, p).r); return mix(uEven, v * v * uMost, uThere); }
void main() {
  vec3 sky = skyAt(gl_FragCoord.xy);
  vec4 light = baked(vLight), lamps = vOutside == 1 ? spill(vRoom) : vRoom;
  #ifdef PICTURE
  vec4 picture = texture2D(uPicture, vPicture); vec3 colour = picture.rgb;
  #elif defined(PLAIN)
  vec3 colour = vColour;
  #else
  vec3 colour = surface(vColour, vKind, vAt, vFacing);
  #endif
  vec3 cat = underCassie(vWorld); if (vWorld.z < uGlass.z + 0.004 && distance(vWorld.xy, uGlass.xy) < uGlass.w + 0.004) cat = vec3(1.0);          // no shadow lies on a mirror
  vec3 sum = (light.x * uLampTint * lamps.x * cat.x + light.y * uSkyTint + light.z * uSunTint * cat.y + light.w * uScreenTint * lamps.y) * cat.z;
  vec3 c = colour * sum * (vOutside == 1 ? underTruck(vWorld) : 1.0);
  int glow = int(vGlow + 0.5);
  if (glow == 1) c += colour * uLampTint * 0.55 * vRoom.x;
  if (glow == 2) c += colour * uLampTint * (0.5 + 1.0 * max(normalize(vFacing).z, 0.0)) * vRoom.x;
  if (glow == 3) c += vec3(1.0, 0.86, 0.62) * 5.0 * vRoom.x;
  if (glow == 4) c += colour * 1.9 * vRoom.y;
  #ifdef THROUGH
  if (abs(abs(vWorld.x) - ${PLACE[WORKSHOP][0].toFixed(2)}) > 2.39) discard;     // it is seen in the kitchen and in the workshop, and goes under the courtyard in between
  #endif
  #ifdef HUNG
  c += colour * uLampTint * 0.05 * vRoom.x;
  #endif
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #ifdef PANES
  // By day the sky in a window is a little deeper than the one outside, or the panes are holes in the wall.
  gl_FragColor.rgb = sky * mix(vec3(1.12), vec3(0.80, 0.895, 0.985), smoothstep(0.4, 1.0, uSkyTint.g)) + vec3(0.012, 0.010, 0.008) * vRoom.x;
  #endif
  gl_FragColor.rgb = mix(gl_FragColor.rgb, sky, vRoom.z);
}`;

// A packed file, unpacked. Some servers unpack a .gz on the way, and then it arrives as it is: the two bytes every packed one begins with tell which.
export async function unpacked(body) {
  const [first, second] = new Uint8Array(await body.slice(0, 2).arrayBuffer());
  return first === 0x1f && second === 0x8b ? new Response(body.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : body.arrayBuffer();
}

// One of the four lights of the whole house, a picture of 4 million dots. It goes to the graphics card in strips, one a frame, because in one piece it holds the page up on a slow machine; after that the memory it took here is given back.
// A graphics card that was taken away for a moment, as when a laptop wakes up, gets it again.
const STRIP = 1024;
async function lightFrom(name, get, renderer, waits) {
  const light = new THREE.ExternalTexture();
  async function send() {
    // Decoded away from the page's own thread.
    const sheet = await createImageBitmap(await get(name, waits), { colorSpaceConversion: "none", premultiplyAlpha: "none" }), gl = renderer.getContext(), { width, height } = sheet, made = gl.createTexture(), kind = gl.TEXTURE_2D, soft = gl.getExtension("EXT_texture_filter_anisotropic"), bind = () => renderer.state.bindTexture(kind, made); if (Math.max(width, height) > renderer.capabilities.maxTextureSize) throw new Error("the picture of the light is too large for this graphics card");
    bind(); gl.texStorage2D(kind, Math.floor(Math.log2(Math.max(width, height))) + 1, gl.R8, width, height); for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(kind, name, value); if (soft) gl.texParameterf(kind, soft.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, renderer.capabilities.getMaxAnisotropy()));
    for (let y = 0; y < height; y += STRIP) {
      await nextFrame(); bind(); for (const [name, value] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_ALIGNMENT, 1], [gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE], [gl.UNPACK_SKIP_ROWS, y]]) gl.pixelStorei(name, value);
      gl.texSubImage2D(kind, 0, 0, y, width, Math.min(STRIP, height - y), gl.RED, gl.UNSIGNED_BYTE, sheet); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    }
    bind(); gl.generateMipmap(kind); sheet.close(); light.sourceTexture = made;
  }
  renderer.domElement.addEventListener("webglcontextrestored", () => { light.sourceTexture = null; send().catch((problem) => { console.error("The light of the house could not be loaded again:", problem); }); });
  await send(); return light;
}
// By night the lamps and the screens are nearly all the light there is, a third of what there is to load. The house does not wait for the sky and the moon then: they come in softly a moment later.
const LIGHTS = ["Lamps", "Sky", "Sun", "Screens"], AT_NIGHT = new Set(["Lamps", "Screens"]);
function lightsOf(get, shared, renderer, day) {
  const there = shared.uThere.value, came = [0, 0, 0, 0], needed = LIGHTS.map((name) => day || AT_NIGHT.has(name)), coming = LIGHTS.map((name, i) => lightFrom(`light-${name.toLowerCase()}.webp`, get, renderer, !needed[i]).then((light) => { shared[`uBy${name}`].value = light; came[i] = 1; }));
  const first = Promise.all(coming.filter((_, i) => needed[i])).then(() => { there.fromArray(came); }), rest = Promise.all(coming); rest.catch(() => {});
  return { first, rest, update(dt, moves) { if (there.dot(there) === 4) return; const goes = moves ? dt / 0.7 : 1; there.set(...there.toArray().map((v, i) => Math.min(came[i], v + goes))); } };
}

// Undoes pack.py. A column holds the steps from one corner to the next, low bytes and high bytes apart; a triangle's corner says how far back it was first used.
export async function unpack(blob, corners, triangles, breathe = async () => {}) {
  const bytes = new Uint8Array(blob), n = corners; let at = 0;
  const wide = async (size) => { const list = new Uint16Array(n * size); for (let k = 0; k < size; k += 1) { await breathe(); let v = 0; for (let i = 0; i < n; i += 1) { v = (v + bytes[at + i] + (bytes[at + n + i] << 8)) & 65535; list[i * size + k] = v; } at += 2 * n; } return list; };
  const narrow = async (Type, columns, size) => { const list = new Type(n * size); for (let k = 0; k < columns; k += 1) { await breathe(); let v = 0; for (let i = 0; i < n; i += 1) { v = (v + bytes[at + i]) & 255; list[i * size + k] = v; } at += n; } return list; };
  const place = await wide(3), light = await wide(2), picture_ = await wide(2), what = await narrow(Uint8Array, 4, 4), facing = await narrow(Int8Array, 3, 4), ids = new Uint32Array(triangles * 3), t = ids.length; let high = 0;
  for (let i = 0; i < t; i += 1) { if (!(i & 32767)) await breathe(); const back = bytes[at + i] | (bytes[at + t + i] << 8) | (bytes[at + 2 * t + i] << 16); ids[i] = high - back; if (!back) high += 1; }
  if (at + 3 * t !== bytes.length || high !== n) throw new Error("the house's file does not fit its table");
  return { place, light, picture: picture_, what, facing, ids };
}

// The house as its table describes it: every part with its paint and its place, and no shape yet. That is enough to get its shaders and its painted pictures ready while the large files are still on their way.
export function planHouse(table, shared) {
  const kinds = table.palette.map(([, , kind]) => PATTERNS.indexOf(kind)); if (kinds.includes(-1)) throw new Error("a colour of the house names a pattern that the page does not have");
  Object.assign(shared, { ...Object.fromEntries(LIGHTS.map((name) => [`uBy${name}`, { value: null }])), uMost: { value: new THREE.Vector4(...table.light) }, uEven: { value: new THREE.Vector4(...table.even) }, uThere: { value: new THREE.Vector4() }, uSpan: { value: table.span }, uTruck: { value: new THREE.Vector4(-999, 0, 2.3, 0.85) }, uPress: { value: new Float32Array(80) } });
  const { uRooms, ...told } = shared, block = new THREE.UniformsGroup(), rows = patternRows(), each = (list) => block.add(list.map((row) => new THREE.Uniform(row))); block.setName("House");
  each(uRooms.value); each(table.palette.map(([, colour], i) => { const { r, g, b } = new THREE.Color(colour); return new THREE.Vector4(r, g, b, kinds[i]); })); each(rows.map((row) => new THREE.Vector4(...row)));

  const low = new THREE.Vector3(...table.low), middle = new THREE.Vector3().setScalar(-table.span / 2), group = new THREE.Group(), parts = {}, paints = new Map();
  // What each part is drawn with. Parts that are painted alike share it, because going over from one to the next costs the page's thread more than the part itself.
  function paintFor({ name, at, paint, start }) {
    const cloth = name.startsWith("washing"), kind = `${Boolean(at)} ${paint || (cloth || ["oldKeys", "train", "panes"].includes(name) ? name : "")}`; if (paints.has(kind)) return paints.get(kind);
    // PLAIN: a part without any pattern. The driver has its shader ready in a third of the time.
    const defines = { COLOURS: table.palette.length, ROOMS, PATTERNS: rows.length, ...(paint ? { PICTURE: 1 } : {}), ...(name === "oldKeys" ? { KEYS: 1, PLAIN: 1 } : {}), ...(name === "train" ? { THROUGH: 1, PLAIN: 1 } : {}), ...(name === "panes" ? { PANES: 1 } : {}), ...(name === "todoList" ? { HUNG: 1 } : {}) };
    const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, defines, uniforms: { ...told, uLow: { value: at ? middle : low }, uSeed: { value: start % 7 }, uCloth: { value: Number(cloth) }, ...(paint ? { uPicture: { value: null } } : {}) } }); material.uniformsGroups = [block]; paints.set(kind, material); return material;
  }
  for (const entry of table.parts) {
    const geometry = new THREE.BufferGeometry(); geometry.setDrawRange(entry.start, entry.count); geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
    const mesh = new THREE.Mesh(geometry, paintFor(entry)); mesh.name = entry.name; mesh.frustumCulled = false;
    if (entry.at) { mesh.matrix.fromArray(entry.at); mesh.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale); }
    mesh.userData = { ...entry, home: mesh.position.clone(), rest: mesh.quaternion.clone(), off: false }; parts[entry.name] = mesh;
  }
  for (const entry of table.parts) (parts[entry.inside] || group).add(parts[entry.name]);
  return { group, parts, table, low };
}

// The triangles of one part, from the front of the house to its back. One always looks straight at the house, so whatever is drawn first hides what comes after it, and the graphics card need not work that out: a quarter to a third less for the whole
// house (measured 2026-12-27). Those that begin equally deep, within four centimetres, stay in their order.
const SLICES = 1024;
function frontToBack(ids, place, start, count) {
  const slice = (t) => SLICES - 1 - (Math.max(place[ids[t] * 3 + 2], place[ids[t + 1] * 3 + 2], place[ids[t + 2] * 3 + 2]) >> 6), next = new Uint32Array(SLICES + 1), was = ids.slice(start, start + count); for (let t = start; t < start + count; t += 3) next[slice(t) + 1] += 3; for (let k = 1; k <= SLICES; k += 1) next[k] += next[k - 1];
  const to = Uint32Array.from({ length: count / 3 }, (_, i) => { const k = slice(start + i * 3), at = next[k]; next[k] += 3; return at; }); to.forEach((at, i) => { for (let k = 0; k < 3; k += 1) ids[start + at + k] = was[i * 3 + k]; });
}

// And its shapes, its leaves and its light. get: hands out a file of the house by its name (home.js). day: whether the page's colours make it day.
export async function fillHouse(house, get, shared, renderer, day) {
  const { table, parts } = house, lights = lightsOf(get, shared, renderer, day), [lists, leaves] = await Promise.all([get("house.bin.gz").then(unpacked).then((blob) => unpack(blob, table.corners, table.triangles, turn)), get("house-leaves.bin.gz").then(unpacked), lights.first]);
  await turn(); const whole = table.parts.find(({ name }) => name === "house"); frontToBack(lists.ids, lists.place, whole.start, whole.count);
  const attributes = {
    position: new THREE.BufferAttribute(lists.place, 3, true), aLight: new THREE.BufferAttribute(lists.light, 2, true), aPicture: new THREE.BufferAttribute(lists.picture, 2, true),
    aWhat: new THREE.BufferAttribute(lists.what, 4, true), aFacing: new THREE.BufferAttribute(lists.facing, 4, true)
  }, triangles = new THREE.BufferAttribute(lists.ids, 1);
  for (const { geometry } of Object.values(parts)) { for (const [name, attribute] of Object.entries(attributes)) geometry.setAttribute(name, attribute); geometry.setIndex(triangles); }
  return Object.assign(house, { attributes, triangles, lights, leaves: leavesOf(leaves, table, shared) });
}
