// ABOUTME: Reads the baked house and draws it: one body for everything that stands still, one small body for each thing that moves or is painted.
// ABOUTME: Four lights are baked apart (lamps, sky, sun, screens), so the page can turn each room's lamps up and down and make it day or night.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { PATTERNS, SKY, SURFACE, UNDER_CASSIE } from "./shading.js";
import { ALONG, BETWEEN, EDGE, FACE, GARAGE, KITCHEN, PLACE, ROOMS, STREET, WORKSHOP } from "./plan.js";
import { leavesOf } from "./leaves.js";
import { breather, nextFrame } from "./warm.js";

const VERTEX = /* glsl */`
attribute vec2 aLight; attribute vec2 aPicture; attribute vec4 aWhat; attribute vec4 aFacing;
uniform vec3 uLow; uniform float uSpan;
uniform vec3 uPalette[COLOURS]; uniform float uKind[COLOURS];
uniform vec4 uRooms[ROOMS];
uniform float uPress[80]; uniform float uTime; uniform float uSeed;
#ifdef HUNG
uniform vec4 uCatPat;     // where Cassie last patted the paper, and when
#endif
flat varying vec3 vColour; flat varying int vKind; flat varying vec4 vRoom; flat varying float vGlow; flat varying int vOutside;
varying vec2 vLight; varying vec2 vPicture; varying vec3 vAt; varying vec3 vFacing; varying vec3 vWorld;
void main() {
  // Whole numbers come as shares of 255: plain bytes would make some graphics drivers build the whole shader again on the first frame, and the page would stand still.
  vec4 what = aWhat * 255.0; int colour = int(what.x + 0.5), room = int(what.y + 0.5);
  vColour = uPalette[colour]; vKind = int(uKind[colour] + 0.5); vRoom = uRooms[room]; vGlow = what.z; vOutside = room == ${STREET} ? 1 : 0;
  vLight = aLight; vPicture = aPicture; vFacing = aFacing.xyz;
  vec3 at = position * uSpan + uLow; vAt = at;
  #ifdef KEYS
  at.y -= uPress[int(what.w + 0.5)] * 0.012;
  #endif
  #ifdef CLOTH
  float loose = clamp(-at.y * 1.3, 0.0, 1.0); at.z += loose * (sin(uTime * 1.7 + at.x * 5.0 + uSeed) * 0.05 + sin(uTime * 2.9 + at.y * 4.0) * 0.02); at.x += loose * sin(uTime * 1.1 + uSeed) * 0.03;
  #endif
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

const FRAGMENT = /* glsl */`
uniform vec4 uGlass;
uniform sampler2D uLight; uniform vec4 uMost;
uniform vec3 uLampTint; uniform vec3 uSkyTint; uniform vec3 uSunTint; uniform vec3 uScreenTint;
#ifdef PICTURE
uniform sampler2D uPicture;
#endif
uniform vec4 uRooms[ROOMS];
flat varying vec3 vColour; flat varying int vKind; flat varying vec4 vRoom; flat varying float vGlow; flat varying int vOutside;
varying vec2 vLight; varying vec2 vPicture; varying vec3 vAt; varying vec3 vFacing; varying vec3 vWorld;
${SKY}
${SURFACE}
${UNDER_CASSIE}
// Light falls out of every room onto the pavement before it, so that is as bright as the room behind it, and one goes over softly into the next.
vec4 spill(vec4 street) {
  float x = vWorld.x; vec4 room = uRooms[${ALONG[0]}];
${ALONG.slice(1).map((next, i) => `  room = mix(room, uRooms[${next}], smoothstep(${(BETWEEN[i] - 1.1).toFixed(2)}, ${(BETWEEN[i] + 1.1).toFixed(2)}, x));`).join("\n")}
  return mix(street, room, (1.0 - smoothstep(${(EDGE - 0.6).toFixed(2)}, ${(EDGE + 1).toFixed(2)}, abs(x))) * smoothstep(${(FACE - 0.05).toFixed(2)}, ${FACE.toFixed(2)}, vWorld.z) * (1.0 - 0.6 * smoothstep(2.5, 6.0, vWorld.z)));
}
vec4 baked(vec2 p) {
  p *= 0.5;
  vec4 v = vec4(texture2D(uLight, p).r, texture2D(uLight, p + vec2(0.5, 0.0)).r, texture2D(uLight, p + vec2(0.0, 0.5)).r, texture2D(uLight, p + vec2(0.5)).r);
  return v * v * uMost;
}
void main() {
  vec3 sky = skyAt(gl_FragCoord.xy);
  vec4 light = baked(vLight), lamps = vOutside == 1 ? spill(vRoom) : vRoom;
  #ifdef PICTURE
  vec4 picture = texture2D(uPicture, vPicture); vec3 colour = picture.rgb;
  #else
  vec3 colour = surface(vColour, vKind, vAt, vFacing);
  #endif
  vec3 cat = underCassie(vWorld); if (vWorld.z < uGlass.z + 0.004 && distance(vWorld.xy, uGlass.xy) < uGlass.w + 0.004) cat = vec3(1.0);          // no shadow lies on a mirror
  vec3 sum = (light.x * uLampTint * lamps.x * cat.x + light.y * uSkyTint + light.z * uSunTint * cat.y + light.w * uScreenTint * lamps.y) * cat.z;
  vec3 c = colour * sum;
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
  gl_FragColor.rgb = sky * 1.12 + vec3(0.012, 0.010, 0.008) * vRoom.x;
  #endif
  gl_FragColor.rgb = mix(gl_FragColor.rgb, sky, vRoom.z);
}`;

export async function fetched(url) { const answer = await fetch(url); if (!answer.ok) throw new Error(`${url}: ${answer.status}`); return answer; }
// A packed file, unpacked. Some servers unpack a .gz on the way, and then it arrives as it is: the two bytes every packed one begins with tell which.
export async function unpacked(url) {
  const body = await (await fetched(url)).blob(), [first, second] = new Uint8Array(await body.slice(0, 2).arrayBuffer());
  return first === 0x1f && second === 0x8b ? new Response(body.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : body.arrayBuffer();
}
// Decoded away from the page's own thread: the picture of the light is 16 million dots.
const picture = async (url) => createImageBitmap(await (await fetched(url)).blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });

// The light of the whole house, one picture. It goes to the graphics card in strips, one a frame, because in one piece it holds the page up for a tenth of a second on a slow machine; after that the memory it took here is given back.
// A graphics card that was taken away for a moment, as when a laptop wakes up, gets it again.
const STRIP = 512;
async function sheetOfLight(url, renderer) {
  const light = new THREE.ExternalTexture();
  async function send() {
    const sheet = await picture(url), gl = renderer.getContext(), { width, height } = sheet, made = gl.createTexture(), kind = gl.TEXTURE_2D, soft = gl.getExtension("EXT_texture_filter_anisotropic"), bind = () => renderer.state.bindTexture(kind, made); if (Math.max(width, height) > renderer.capabilities.maxTextureSize) throw new Error("the picture of the light is too large for this graphics card");
    bind(); gl.texStorage2D(kind, Math.floor(Math.log2(Math.max(width, height))) + 1, gl.R8, width, height); for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(kind, name, value); if (soft) gl.texParameterf(kind, soft.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, renderer.capabilities.getMaxAnisotropy()));
    for (let y = 0; y < height; y += STRIP) {
      await nextFrame(); bind(); for (const [name, value] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_ALIGNMENT, 1], [gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE], [gl.UNPACK_SKIP_ROWS, y]]) gl.pixelStorei(name, value);
      gl.texSubImage2D(kind, 0, 0, y, width, Math.min(STRIP, height - y), gl.RED, gl.UNSIGNED_BYTE, sheet); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    }
    await nextFrame(); bind(); gl.generateMipmap(kind); sheet.close(); light.sourceTexture = made;
  }
  renderer.domElement.addEventListener("webglcontextrestored", () => { light.sourceTexture = null; send().catch((problem) => { console.error("The light of the house could not be loaded again:", problem); }); });
  await send(); return light;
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

export async function loadHouse(folder, shared, renderer) {
  const [table, blob, light, foliage] = await Promise.all([fetched(`${folder}house.json`).then((r) => r.json()), unpacked(`${folder}house.bin.gz`), sheetOfLight(`${folder}light.webp`, renderer), unpacked(`${folder}house-leaves.bin.gz`)]);
  const breathe = breather(), lists = await unpack(blob, table.corners, table.triangles, breathe), attributes = {
    position: new THREE.BufferAttribute(lists.place, 3, true), aLight: new THREE.BufferAttribute(lists.light, 2, true), aPicture: new THREE.BufferAttribute(lists.picture, 2, true),
    aWhat: new THREE.BufferAttribute(lists.what, 4, true), aFacing: new THREE.BufferAttribute(lists.facing, 4, true)
  }, triangles = new THREE.BufferAttribute(lists.ids, 1);

  const kinds = table.palette.map(([, , kind]) => PATTERNS.indexOf(kind)); if (kinds.includes(-1)) throw new Error("a colour of the house names a pattern that the page does not have");
  Object.assign(shared, { uLight: { value: light }, uMost: { value: new THREE.Vector4(...table.light) }, uSpan: { value: table.span }, uPress: { value: new Float32Array(80) }, uPalette: { value: table.palette.map(([, colour]) => new THREE.Color(colour)) }, uKind: { value: kinds } });

  const low = new THREE.Vector3(...table.low), middle = new THREE.Vector3().setScalar(-table.span / 2), group = new THREE.Group(), parts = {};
  for (const entry of table.parts) {
    const geometry = new THREE.BufferGeometry(); for (const [name, attribute] of Object.entries(attributes)) geometry.setAttribute(name, attribute);
    geometry.setIndex(triangles); geometry.setDrawRange(entry.start, entry.count); geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
    const uniforms = { ...shared, uLow: { value: entry.at ? middle : low }, uSeed: { value: entry.start % 7 }, ...(entry.paint ? { uPicture: { value: null } } : {}) };
    const defines = { COLOURS: table.palette.length, ROOMS, ...(entry.paint ? { PICTURE: 1 } : {}), ...(entry.name === "oldKeys" ? { KEYS: 1 } : {}), ...(entry.name.startsWith("washing") ? { CLOTH: 1 } : {}), ...(entry.name === "train" ? { THROUGH: 1 } : {}), ...(entry.name === "panes" ? { PANES: 1 } : {}), ...(entry.name === "todoList" ? { HUNG: 1 } : {}) };
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, defines })); mesh.name = entry.name; mesh.frustumCulled = false;
    if (entry.at) { mesh.matrix.fromArray(entry.at); mesh.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale); }
    mesh.userData = { ...entry, home: mesh.position.clone(), rest: mesh.quaternion.clone(), off: false }; parts[entry.name] = mesh;
  }
  for (const entry of table.parts) (parts[entry.inside] || group).add(parts[entry.name]); await breathe();
  return { group, parts, table, attributes, triangles, low, leaves: leavesOf(foliage, table, shared) };
}
