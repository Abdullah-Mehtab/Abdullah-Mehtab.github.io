// ABOUTME: Reads the baked house and draws it: one body for everything that stands still, one small body for each thing that moves or is painted.
// ABOUTME: Four lights are baked apart (lamps, sky, sun, screens), so the page can turn each room's lamps up and down and make it day or night.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { HANDOVER, MIDDLE, PATTERNS, ROWS, SKY, SURFACE, UNDER_CASSIE, patternRows } from "./shading.js";
import { ALONG, BETWEEN, EDGE, FACE, GARAGE, KITCHEN, PLACE, ROOMS, STREET, WORKSHOP } from "./plan.js";
import { leavesOf } from "./leaves.js";
import { nextFrame, turn } from "./warm.js";

// What all parts share lies in one block that is written once a frame, instead of being told to each part by itself: how bright each room is, the colours of the house and which pattern each has, and the patterns. One block and not three, because
// three.js remembers for each shader only the last block it was given.
// Two more things are drawn with the same paint while somebody plays the cat (play/): the house from all sides (PLAYED), and with HAZE as well what stands round it, near and far. The page's own house has neither, so nothing of that is in its shaders.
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
#ifdef PLAYED
flat varying float vAiry;          // 1 for what hangs loose and nobody meets: leaves, cloth
// What is built in and has been hit rocks on the edge of its foot (play/answers.js). uRockAt: the middle of its foot, and how far it leans; uRockBox: half as wide as it is, its height, half as deep, and which way it leans. The leaves of a plant (uRockLeaves) go along, further than the pot does the higher they are, and the less the further out they hang.
uniform vec4 uRockAt; uniform vec4 uRockBox; uniform float uRockLeaves;
vec3 rocked(vec3 p) {
  vec3 o = p - uRockAt.xyz; bool inside = abs(o.x) < uRockBox.x && abs(o.z) < uRockBox.z && o.y > 0.0 && o.y < uRockBox.y; float much = inside ? 1.0 : vAiry * uRockLeaves * step(0.0, o.y) * step(o.y, 1.6) * (1.0 - smoothstep(0.30, 0.75, length(o.xz))); if (much == 0.0) return p; if (vAiry * uRockLeaves > 0.5) much *= 1.0 + 1.4 * smoothstep(0.0, 0.45, o.y - uRockBox.y);
  float a = uRockAt.w * much, c = cos(a), s = sin(a); vec2 way = vec2(cos(uRockBox.w), -sin(uRockBox.w)); float edge = sign(a) * dot(abs(way), uRockBox.xz) * 0.9, along = dot(o.xz, way) - edge; return p + vec3(way * (along * c + o.y * s - along), o.y * c - along * s - o.y).xzy;
}
#endif
#ifdef HAZE
flat varying float vFlood; flat varying float vStill;          // 1 for what has floodlights of its own, and for water that lies still
#endif
#ifdef HOLES
attribute vec4 aHole; flat varying vec4 vHole;          // a hole of the mouse (play/holes.js)
#endif
varying vec2 vLight; varying vec2 vPicture; varying vec3 vAt; varying vec3 vFacing; varying vec3 vWorld;
void main() {
  #ifdef HOLES
  vHole = aHole;
  #endif
  // Whole numbers come as shares of 255: plain bytes would make some graphics drivers build the whole shader again on the first frame, and the page would stand still.
  vec4 what = aWhat * 255.0; int colour = int(what.x + 0.5), room = int(what.y + 0.5);
  vColour = uPalette[colour].rgb; vKind = int(uPalette[colour].a + 0.5); vRoom = uRooms[room]; vGlow = what.z; vOutside = room == ${STREET} ? 1 : 0;
  #ifdef PLAYED
  vAiry = what.w > 254.5 ? 1.0 : 0.0;
  #endif
  vLight = aLight; vPicture = aPicture; vFacing = aFacing.xyz;
  vec3 at = position * uSpan + uLow; vAt = at;
  #ifdef HAZE
  vFlood = abs(what.w - 250.0) < 0.5 ? 1.0 : 0.0; vStill = abs(what.w - 249.0) < 0.5 ? 1.0 : 0.0;
  vAt *= length(modelMatrix[0].xyz);          // what is far off is written smaller (pack.py), and its bricks must not grow with it
  #endif
  #ifdef KEYS
  at.y -= uPress[int(what.w + 0.5)] * 0.012;
  #endif
  if (uCloth > 0.0) { float loose = clamp(-at.y * 1.3, 0.0, 1.0); at.z += loose * (sin(uTime * 1.7 + at.x * 5.0 + uSeed) * 0.05 + sin(uTime * 2.9 + at.y * 4.0) * 0.02); at.x += loose * sin(uTime * 1.1 + uSeed) * 0.03; }
  #ifdef PLAYED
  if (uCloth > 0.0) at.z += (uCloth - 1.0) * at.y * at.y;          // its hem trails behind when it swings (play/cloth.js)
  #endif
  vec4 world = modelMatrix * vec4(at, 1.0); vWorld = world.xyz;
  #ifdef PLAYED
  if (uRockAt.w != 0.0) { world.xyz = rocked(world.xyz); vWorld = world.xyz; }
  #endif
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
#ifdef PLAYED
uniform vec4 uBetween; flat varying float vAiry;          // uBetween: the middle of the cat, and what may thin out: from 0 to 1 while a game begins what hangs loose, and from 1 to 2, while something hides her, everything else as well
${HANDOVER}
#endif
#ifdef HAZE
// uHaze: 1 for what has only the sky behind it, it comes out of the haze. uFlood: 1 at night, when the known places far off are lit.
// uGlints: the lamps that still water shows, where they are and how large.
uniform float uHaze; uniform float uFlood; uniform vec4 uGlints[GLINTS]; flat varying float vFlood; flat varying float vStill;
#endif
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
#ifdef PLAYED
// What stands between the camera and her thins out into dots while it hides her, so that whoever plays sees her through it. One dot in eight stays, or it would look like a hole. How much of what is here is in the way: most right before her, less towards the edge of a cone as
// wide as she is, and nothing on the floor she stands on or close about her. What hangs loose right before the camera goes wholly: a cloth fills the picture there, and the dots left of it would lie over everything like a veil.
float inTheWay() {
  vec3 off = vWorld - cameraPosition, to = uBetween.xyz - cameraPosition; float far = length(to), airy = vAiry * (1.0 - smoothstep(0.60, 1.10, length(off))); to /= far; float along = dot(off, to); if (along <= 0.0) return airy;
  vec3 side = normalize(vec3(-to.z, 0.0, to.x) + vec3(1e-5, 0.0, 0.0)); vec2 out_ = vec2(dot(off, side), dot(off, cross(side, to))) / (vec2(0.15, 0.24) * along / far + 0.02);
  return min(uBetween.w, 1.0) * max(airy, max(uBetween.w - 1.0, vAiry) * 0.88 * (1.0 - smoothstep(0.75, 1.25, length(out_))) * smoothstep(0.34, 0.50, far - along) * smoothstep(0.02, 0.07, vWorld.y - uBetween.y + 0.27));
}
#endif
void main() {
  #ifdef PLAYED
  // The road before the house comes with the house, its far half later (play.js), and one goes over softly into the other.
  float one = dotOf(gl_FragCoord.xy), comes = vOutside == 1 && vWorld.y < 0.05 ? mix(uComes.x, uComes.y, smoothstep(${(MIDDLE - 4).toFixed(1)}, ${MIDDLE.toFixed(1)}, vWorld.z)) : uComes.x; if (isAway(one, comes) || (uBetween.w > 0.0 && inTheWay() > one)) discard;
  #endif
  vec3 sky = skyAt(gl_FragCoord.xy);
  vec4 light = baked(vLight), lamps = vOutside == 1 ? spill(vRoom) : vRoom;
  #ifdef PICTURE
  vec4 picture = texture2D(uPicture, vPicture); vec3 colour = picture.rgb;
  #elif defined(PLAIN)
  vec3 colour = vColour;
  #else
  vec3 colour = surface(vColour, vKind, vAt, vFacing);
  #endif
  #ifdef HOLES
  // hollow(): what one sees through a hole of the mouse instead of the wall (play/holes.js puts it in).
  float deep = hollow(colour, 0.5 * (length(dFdx(vWorld)) + length(dFdy(vWorld))));
  #endif
  vec3 cat = underCassie(vWorld);
  #ifdef PLAYED
  cat *= underOthers(vWorld);
  #endif
  if (vWorld.z < uGlass.z + 0.004 && distance(vWorld.xy, uGlass.xy) < uGlass.w + 0.004) cat = vec3(1.0);          // no shadow lies on a mirror
  #ifdef PLAYED
  // By day the lamps burn low, and whoever plays walks from the sun into rooms that the sky hardly reaches. One's eyes get used to that: the less sky, the more the lamps count, or the store would be darker at noon than at night.
  lamps.x *= 1.0 + 1.8 * min(uBetween.w, 1.0) * smoothstep(0.4, 1.0, uSkyTint.g) * (1.0 - smoothstep(0.05, 0.40, light.y + light.z));
  #endif
  vec3 sum = (light.x * uLampTint * lamps.x * cat.x + light.y * uSkyTint + light.z * uSunTint * cat.y + light.w * uScreenTint * lamps.y) * cat.z;
  #ifdef HOLES
  sum *= deep;
  #endif
  #ifdef PLAYED
  // The truck's shadow lies on the road, which looks up, and not on its own wheels.
  vec2 off = abs(vWorld.xz - uTruck.xy) - uTruck.zw; bool wheel = max(off.x, off.y) < 0.15 && normalize(cross(dFdx(vWorld), dFdy(vWorld))).y < 0.3;
  vec3 c = colour * sum * (vOutside == 1 && !wheel ? underTruck(vWorld) : 1.0);
  #else
  vec3 c = colour * sum * (vOutside == 1 ? underTruck(vWorld) : 1.0);
  #endif
  int glow = int(vGlow + 0.5);
  #ifdef HAZE
  // The known places are bright where their floodlights stand and lit a little everywhere else.
  if (vFlood > 0.5) c += colour * uLampTint * vRoom.x * uFlood * (glow == 1 ? 1.5 : 0.35); else if (glow == 1) c += colour * uLampTint * 0.55 * vRoom.x;
  #else
  if (glow == 1) c += colour * uLampTint * 0.55 * vRoom.x;
  #endif
  #ifdef PLAYED
  // From the page one sees a shade only from the front. Here it is brightest where it looks at whoever looks at it, or a ball of glass would be a flat disc from the side.
  if (glow == 2) c += colour * uLampTint * (0.5 + 1.0 * max(dot(normalize(vFacing), normalize(cameraPosition - vWorld)), 0.0)) * vRoom.x;
  #else
  if (glow == 2) c += colour * uLampTint * (0.5 + 1.0 * max(normalize(vFacing).z, 0.0)) * vRoom.x;
  #endif
  if (glow == 3) c += vec3(1.0, 0.86, 0.62) * 5.0 * vRoom.x;
  if (glow == 4) c += colour * 1.9 * vRoom.y;
  #ifdef HAZE
  // Water that lies still is a mirror, the more the flatter one looks at it: it shows the lamps, drawn out towards whoever looks, and further down the sky.
  vec3 back = normalize(vWorld - cameraPosition); back.y = abs(back.y); float shows = 1.0 - back.y; shows = vStill * (0.04 + 0.80 * shows * shows * shows * shows);
  if (vStill > 0.5) {
    vec3 across = normalize(vec3(-back.z, 0.0, back.x) + vec3(1e-5, 0.0, 0.0)); float lit = 0.0;
    for (int i = 0; i < GLINTS; i++) { vec3 to = uGlints[i].xyz - vWorld; float far = length(to), wide = (uGlints[i].w + 0.02) / far; vec3 off = to / far - back; float aside = dot(off, across); lit += exp(-(aside * aside + 0.05 * (dot(off, off) - aside * aside)) / (wide * wide)); }
    c += vec3(1.0, 0.80, 0.52) * lit * shows * 5.0 * lamps.x;
  }
  #endif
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
  #ifdef HAZE
  if (vStill > 0.5) { float up = 55.0 * back.y / max(length(back.xz), 0.02); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uSkyLow, uSkyHigh, smoothstep(-1.0, 17.0, up)) + uSkyGlow * exp(-up * 0.32), shows * 0.7); }
  // The known places keep a little more of themselves than the haze would leave them, or nobody would find them.
  { float far = distance(vWorld, cameraPosition), pale = (1.0 - exp(-max(far - 30.0, 0.0) / 330.0)) * 0.92; if (vFlood > 0.5) pale = min(pale, 0.60); gl_FragColor.rgb = mix(gl_FragColor.rgb, sky, max(pale, uHaze * (1.0 - uComes.x))); }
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
async function lightFrom(name, get, renderer, waits, ends) {
  const light = new THREE.ExternalTexture(), screen = renderer.domElement; let over = false;
  async function send() {
    // Decoded away from the page's own thread.
    const sheet = await createImageBitmap(await get(name, waits), { colorSpaceConversion: "none", premultiplyAlpha: "none" }), gl = renderer.getContext(), { width, height } = sheet, made = gl.createTexture(), kind = gl.TEXTURE_2D, soft = gl.getExtension("EXT_texture_filter_anisotropic"), bind = () => renderer.state.bindTexture(kind, made); if (Math.max(width, height) > renderer.capabilities.maxTextureSize) throw new Error("the picture of the light is too large for this graphics card");
    bind(); gl.texStorage2D(kind, Math.floor(Math.log2(Math.max(width, height))) + 1, gl.R8, width, height); for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(kind, name, value); if (soft) gl.texParameterf(kind, soft.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, renderer.capabilities.getMaxAnisotropy()));
    for (let y = 0; y < height; y += STRIP) {
      await nextFrame(); bind(); for (const [name, value] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_ALIGNMENT, 1], [gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE], [gl.UNPACK_SKIP_ROWS, y]]) gl.pixelStorei(name, value);
      gl.texSubImage2D(kind, 0, 0, y, width, Math.min(STRIP, height - y), gl.RED, gl.UNSIGNED_BYTE, sheet); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    }
    bind(); gl.generateMipmap(kind); sheet.close(); if (over) gl.deleteTexture(made); else light.sourceTexture = made;
  }
  const again = () => { light.sourceTexture = null; send().catch((problem) => { console.error("The light of the house could not be loaded again:", problem); }); };
  screen.addEventListener("webglcontextrestored", again); ends.push(() => { over = true; screen.removeEventListener("webglcontextrestored", again); renderer.state.unbindTexture(); renderer.getContext().deleteTexture(light.sourceTexture); });
  await send(); return light;
}
// By night the lamps and the screens are nearly all the light there is, a third of what there is to load. The house does not wait for the sky and the moon then: they come in softly a moment later.
const LIGHTS = ["Lamps", "Sky", "Sun", "Screens"], AT_NIGHT = new Set(["Lamps", "Screens"]);
export function lightsOf(get, shared, renderer, day) {
  const ends = [], there = shared.uThere.value, came = [0, 0, 0, 0], needed = LIGHTS.map((name) => day || AT_NIGHT.has(name)), coming = LIGHTS.map((name, i) => lightFrom(`light-${name.toLowerCase()}.webp`, get, renderer, !needed[i], ends).then((light) => { shared[`uBy${name}`].value = light; came[i] = 1; }));
  const first = Promise.all(coming.filter((_, i) => needed[i])).then(() => { there.fromArray(came); }), rest = Promise.all(coming); rest.catch(() => {});
  // end: takes all of it from the graphics card again.
  return { first, rest, end() { for (const end of ends) end(); }, update(dt, moves) { if (there.dot(there) === 4) return; const goes = moves ? dt / 0.7 : 1; there.set(...there.toArray().map((v, i) => Math.min(came[i], v + goes))); } };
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
// Writes what belongs to it into shared: its sheets of light, its size. more: what else its shaders are told (PLAYED, HAZE).
export function planHouse(table, shared, more = {}) {
  const kinds = table.palette.map(([, , kind]) => PATTERNS.indexOf(kind)); if (kinds.includes(-1)) throw new Error("a colour of the house names a pattern that the page does not have");
  Object.assign(shared, { ...Object.fromEntries(LIGHTS.map((name) => [`uBy${name}`, { value: null }])), uMost: { value: new THREE.Vector4(...table.light) }, uEven: { value: new THREE.Vector4(...table.even) }, uThere: { value: new THREE.Vector4() }, uSpan: { value: table.span }, uTruck: shared.uTruck || { value: new THREE.Vector4(-999, 0, 2.3, 0.85) }, uPress: shared.uPress || { value: new Float32Array(80) } });
  const { uRooms, ...told } = shared, block = new THREE.UniformsGroup(), rows = patternRows().slice(0, (Math.max(...kinds) + 1) * ROWS), each = (list) => block.add(list.map((row) => new THREE.Uniform(row))); block.setName("House");
  each(uRooms.value); each(table.palette.map(([, colour], i) => { const { r, g, b } = new THREE.Color(colour); return new THREE.Vector4(r, g, b, kinds[i]); })); each(rows.map((row) => new THREE.Vector4(...row)));

  const low = new THREE.Vector3(...table.low), middle = new THREE.Vector3().setScalar(-table.span / 2), group = new THREE.Group(), parts = {}, paints = new Map();
  // What each part is drawn with. Parts that are painted alike share it, because going over from one to the next costs the page's thread more than the part itself.
  function paintFor({ name, at, paint, start }) {
    const cloth = name.startsWith("washing"), kind = `${Boolean(at)} ${paint || (cloth || ["oldKeys", "train", "panes"].includes(name) ? name : "")}`; if (paints.has(kind)) return paints.get(kind);
    // PLAIN: a part without any pattern. The driver has its shader ready in a third of the time.
    const defines = { ...more, COLOURS: table.palette.length, ROOMS, PATTERNS: rows.length, ...(paint ? { PICTURE: 1 } : {}), ...(name === "oldKeys" ? { KEYS: 1, PLAIN: 1 } : {}), ...(name === "train" ? { THROUGH: 1, PLAIN: 1 } : {}), ...(name === "panes" ? { PANES: 1 } : {}), ...(name === "todoList" ? { HUNG: 1 } : {}) };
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

// Gives every part its piece of the lists that unpack has made. They are all the same lists: a part only knows where in them it begins and ends.
export function shapeParts(parts, lists) {
  const attributes = {
    position: new THREE.BufferAttribute(lists.place, 3, true), aLight: new THREE.BufferAttribute(lists.light, 2, true), aPicture: new THREE.BufferAttribute(lists.picture, 2, true),
    aWhat: new THREE.BufferAttribute(lists.what, 4, true), aFacing: new THREE.BufferAttribute(lists.facing, 4, true)
  }, triangles = new THREE.BufferAttribute(lists.ids, 1);
  for (const { geometry } of Object.values(parts)) { for (const [name, attribute] of Object.entries(attributes)) geometry.setAttribute(name, attribute); geometry.setIndex(triangles); }
  return { attributes, triangles };
}

// And its shapes, its leaves and its light. get: hands out a file of the house by its name (home.js). day: whether the page's colours make it day.
export async function fillHouse(house, get, shared, renderer, day) {
  const { table, parts } = house, lights = lightsOf(get, shared, renderer, day), [lists, leaves] = await Promise.all([get("house.bin.gz").then(unpacked).then((blob) => unpack(blob, table.corners, table.triangles, turn)), get("house-leaves.bin.gz").then(unpacked), lights.first]);
  await turn(); const whole = table.parts.find(({ name }) => name === "house"); frontToBack(lists.ids, lists.place, whole.start, whole.count);
  return Object.assign(house, shapeParts(parts, lists), { lights, leaves: leavesOf(leaves, table, shared) });
}
