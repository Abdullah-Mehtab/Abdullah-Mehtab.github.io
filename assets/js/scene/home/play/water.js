// ABOUTME: Water that moves: the drops that swell at a tap or a pump, let go and leave a ring where they land, and the hand pump in the yard, whose handle goes down and up under her paw until water comes.
// ABOUTME: Two draw calls for all of it. Where a drop is follows from the time alone, so the graphics card works it out; here only what is heard and the handle are looked after, and only while she is near.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { ROOMS } from "../plan.js";
import { along } from "../look.js";

const G = 9.81, DROP = 0.0034;                        // how things fall (m/s2), and half as thick as a drop is that lets go, in metres
const FAR = 14, HEARD = 7;                            // so many metres away nobody sees a drop any more, or hears it
const WIDEST = 0.085, FADES = 0.9;                    // how far a ring gets at the most, in metres, and how long one sees it, in seconds
const REACH = 0.8, OVER = 1.3, NEXT = 1.6;            // how near to the end of the handle she has to be, how high over her feet it may be, and how far from it the mouth of the pump is at the most
const [COMES, POURS, FLOWS, THICK] = [0.18, 2.0, 0.75, 0.012];          // so long after the handle has moved the water comes, how long it runs, how fast it leaves the mouth (m/s), and half as thick as it is there
const DOWN = 0.38, STROKES = [[0, 0], [0.26, 1], [0.58, 0], [0.84, 1], [1.24, 0]];          // how far down the handle goes, in radians, and when: twice down and up again
const SPLASHES = 14, WAVES = 4;
const fallen = (high, first) => (Math.sqrt(first * first + 2 * G * high) - first) / G;          // how long something takes to fall so far, when it goes so fast to begin with

// aFrom: the mouth, and 1 for the pump's. aHow: what it is, every so many seconds, how far down it goes, and where in its time it begins. aLit: how much of the lamps, the sky and the sun arrives there, and whose lamps. uPoured: when the pump began to run.
const SHARED = /* glsl */`
attribute vec4 aFrom; attribute vec4 aHow; attribute vec4 aLit;
uniform vec4 uRooms[ROOMS]; uniform vec3 uLampTint; uniform vec3 uSkyTint; uniform vec3 uSunTint; uniform float uTime; uniform float uPoured;
varying vec3 vLit;
float dice(float n) { return fract(sin(n * 78.233) * 43758.5453); }
float since() { return aFrom.w > 0.5 ? uTime - uPoured - COMES : -1.0; }          // how long water has been running here
float fallen(float high, float first) { return (sqrt(first * first + 2.0 * PULL * high) - first) / PULL; }
vec3 lit() { return aLit.x * uRooms[int(aLit.w + 0.5)].x * uLampTint + aLit.y * uSkyTint + aLit.z * uSunTint; }`;
// One round body for all of it: 0 a drop, 1 what runs out of the pump, 2 a splash of it.
const BODY = /* glsl */`${SHARED}
varying vec3 vOut; varying vec3 vSeen;
void main() {
  vec3 at = aFrom.xyz, p = position, n = normal; float kind = aHow.x, high = aHow.z, t = since(), lands = fallen(high, FLOWS);
  if (kind < 0.5) {
    float u = mod(uTime + aHow.w, aHow.y), falls = fallen(high - DROP, 0.0);
    if (u < falls) { float flat_ = DROP + PULL * u * 0.0045; p *= vec3(DROP * sqrt(DROP / flat_), flat_, DROP * sqrt(DROP / flat_)); at.y -= DROP + 0.5 * PULL * u * u; }          // the faster, the longer the eye sees it
    else { float k = (u - falls) / (aHow.y - falls), r = DROP * pow(k, 0.45); p.xz *= 1.0 - 0.60 * k * smoothstep(-0.1, 1.0, p.y); p *= r * vec3(1.0, 1.0 + 0.35 * k, 1.0); at.y -= r; }
    if (t > 0.0 && t < POURS + lands) p *= 0.0;
  } else if (kind < 1.5) {
    float tail = t > POURS ? FLOWS * (t - POURS) + 0.5 * PULL * (t - POURS) * (t - POURS) : 0.0, head = min(high, FLOWS * t + 0.5 * PULL * t * t), y = mix(head, tail, 0.5 + 0.5 * position.y), round_ = length(position.xz); vec2 way = position.xz / max(round_, 1e-4);
    float thick = THICK * sqrt(FLOWS / sqrt(FLOWS * FLOWS + 2.0 * PULL * y)) * (0.86 + 0.14 * sin(t * 11.0 - y * 9.0)) * (1.0 + 0.13 * sin(y * 58.0 - t * 41.0)) * smoothstep(0.0, 0.05, round_) * (head < high ? sqrt(clamp((head - y) / 0.03, 0.0, 1.0)) : 1.0) * (t > POURS ? sqrt(clamp((y - tail) / 0.03, 0.0, 1.0)) : 1.0);          // where it begins and where it ends it is round
    p = t > 0.0 && tail < high ? vec3(way.x * thick + 0.004 * y / high * sin(y * 24.0 - t * 19.0), -y, way.y * thick) : vec3(0.0); n = vec3(way.x, 0.55 * sin(y * 58.0 - t * 41.0) + 0.35 * sin(y * 27.0 - t * 33.0 + way.x * 3.0), way.y);
  } else {
    float s = t - lands, k = s / 0.30 + aHow.w, one = floor(k) * 7.0 + aHow.w * 91.0, u = fract(k) * 0.30, a = 6.2832 * dice(one), up = 0.55 + 0.65 * dice(one + 1.0), y = up * u - 0.5 * PULL * u * u;
    p *= s > 0.0 && s < POURS && y > 0.0 ? DROP * (0.35 + 0.45 * dice(one + 2.0)) : 0.0; at += vec3(cos(a), 0.0, sin(a)) * (0.010 + (0.18 + 0.26 * dice(one + 3.0)) * u); at.y += y - high;
  }
  vec4 seen = viewMatrix * vec4(at + p, 1.0); vSeen = seen.xyz; vOut = (viewMatrix * vec4(n, 0.0)).xyz; vLit = lit(); gl_Position = projectionMatrix * seen;
}`;
// Clear water shows what is behind it, is brighter towards its edge, and has one small light on it.
const BODY_COLOUR = /* glsl */`
varying vec3 vLit; varying vec3 vOut; varying vec3 vSeen;
void main() {
  vec3 n = normalize(vOut), eye = normalize(-vSeen); float edge = pow(1.0 - clamp(dot(n, eye), 0.0, 1.0), 2.0), glint = pow(max(dot(n, normalize(eye + (viewMatrix * vec4(0.25, 1.0, 0.35, 0.0)).xyz)), 0.0), 30.0);
  gl_FragColor = vec4(vLit * (0.30 + 0.45 * edge + 0.55 * glint), min(1.0, 0.42 + 0.38 * edge + 0.55 * glint));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// The rings: 0 the one that a drop leaves, 1 those round what runs out of the pump. aWide: how far one gets before it meets the side of the bucket.
const RING = /* glsl */`${SHARED}
attribute float aWide; varying vec2 vAt; varying float vLeft;
void main() {
  float high = aHow.z, wide = 0.0, t = since(), lands = fallen(high, FLOWS);
  if (aHow.x < 0.5) { float s = mod(uTime + aHow.w, aHow.y) - fallen(high - DROP, 0.0); vLeft = s > 0.0 && s < FADES && !(t > 0.0 && t < POURS + lands) ? (1.0 - s / FADES) * (1.0 - s / FADES) : 0.0; wide = aWide * (1.0 - exp(-max(s, 0.0) * 0.22 / aWide)); }
  else { float s = t - lands, k = fract(s / 0.50 + aHow.w); vLeft = s > 0.0 && s < POURS ? (1.0 - k) * smoothstep(0.0, 0.15, k) : 0.0; wide = aWide * (0.25 + 0.75 * k); }
  if (vLeft <= 0.0) wide = 0.0;
  vAt = position.xz; vLit = lit(); gl_Position = projectionMatrix * viewMatrix * vec4(aFrom.xyz + vec3(position.x * wide, 0.003 - high, position.z * wide), 1.0);
}`;
const RING_COLOUR = /* glsl */`
varying vec3 vLit; varying vec2 vAt; varying float vLeft;
void main() {
  float r = length(vAt), crest = exp(-pow((r - 0.86) / 0.06, 2.0)) + 0.55 * exp(-pow((r - 0.56) / 0.07, 2.0));
  gl_FragColor = vec4(vLit * 0.62, 0.75 * vLeft * crest);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// all: the house and the city, with the places where water comes out (drips) and the end of the pump's handle (pumps) among their marks. solid: what a ring can meet. around: the light at a place (probes.js). shared: the page's colours of light.
export function waters(all, solid, around, shared, sound) {
  const marks = all.flatMap(({ table }) => table.marks), now = new Float32Array(20), drips = marks.filter(({ what }) => what === "drips").map(({ at, high, every, room }, i) => {
    around({ x: at[0], y: at[1], z: at[2] }, now); let wide = WIDEST; for (let k = 0; k < 16; k += 1) { const a = (k * Math.PI) / 8; wide = Math.min(wide, solid.ray(at[0], at[1] - high + 0.006, at[2], Math.cos(a), 0, Math.sin(a), WIDEST)?.t ?? WIDEST); }
    return { at, high, every, room, wide, begins: (i * 0.37 * every) % every, light: [0.5 * Math.hypot(now[0], now[1], now[2]) + now[3] + 0.05, now[7] + 0.08, 0.5 * now[11] + now[12]], lands: new THREE.Vector3(at[0], at[1] - high, at[2]), falls: fallen(high - DROP, 0), heard: null };
  });
  const end = marks.find(({ what }) => what === "pumps"), off = (d) => Math.hypot(d.at[0] - end.at[0], d.at[2] - end.at[2]), mouth = end ? drips.filter((d) => off(d) < NEXT && Math.abs(d.at[1] - end.at[1]) < 1).sort((a, b) => off(a) - off(b))[0] : null, falls = mouth ? fallen(mouth.high, FLOWS) : 0;
  const uniforms = { uRooms: shared.uRooms, uLampTint: shared.uLampTint, uSkyTint: shared.uSkyTint, uSunTint: shared.uSunTint, uTime: shared.uTime, uPoured: { value: -99 } }, metres = (v) => v.toFixed(4), defines = { ROOMS, PULL: metres(G), DROP: metres(DROP), FADES: metres(FADES), COMES: metres(COMES), POURS: metres(POURS), FLOWS: metres(FLOWS), THICK: metres(THICK) };
  // shape: what is drawn over and over. each: [the place it belongs to, what it is, where in its time it begins].
  function many(shape, each, vertexShader, fragmentShader) {
    const geometry = new THREE.InstancedBufferGeometry(), put = (name, size, of) => geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(each.flatMap(of)), size)); geometry.setIndex(shape.index); for (const name of ["position", "normal"]) geometry.setAttribute(name, shape.attributes[name]);
    put("aFrom", 4, ([d]) => [...d.at, Number(d === mouth)]); put("aHow", 4, ([d, kind, begins]) => [kind, d.every, d.high, begins]); put("aLit", 4, ([d]) => [...d.light, d.room]); put("aWide", 1, ([d]) => [d.wide]);
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms, defines, vertexShader, fragmentShader, transparent: true, depthWrite: false })); mesh.frustumCulled = false; return mesh;
  }
  const group = new THREE.Group(), some = (count, kind) => (mouth ? Array.from({ length: count }, (_, i) => [mouth, kind, i / count]) : []), rings = many(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), [...drips.map((d) => [d, 0, d.begins]), ...some(WAVES, 1)], RING, RING_COLOUR), bodies = many(new THREE.SphereGeometry(1, 12, 22), [...drips.map((d) => [d, 0, d.begins]), ...some(1, 1), ...some(SPLASHES, 2)], BODY, BODY_COLOUR);
  rings.renderOrder = 4; bodies.renderOrder = 5; group.add(rings, bodies);

  // Only the drops, or what runs out of the pump as well.
  const flows = (runs) => { for (const { geometry } of group.children) geometry.instanceCount = runs ? geometry.attributes.aFrom.count : drips.length; }; flows(false);

  // The handle turns about its pin, across the way it points, so that its end goes down.
  const handle = end && all.map(({ parts }) => parts.pumpHandle).find(Boolean), pin = new THREE.Vector3(), turn = new THREE.Quaternion(); if (end && !(handle && mouth)) throw new Error("the pump in the yard lacks its handle, or a mouth that drips"); if (handle) pin.set(end.at[2] - handle.position.z, 0, handle.position.x - end.at[0]).normalize();
  const press = (much) => { handle.quaternion.copy(handle.userData.rest).premultiply(turn.setFromAxisAngle(pin, DOWN * much)); }, water = { gushed: true, still: true };
  return {
    group,
    // Her paw at the pump's handle, as swat.js wants to be told of it (tap): two taps, as near to the handle's end as she gets, and with the first the handle goes. Null where there is none for her, or it is still going.
    pumps(me) {
      if (!handle || !water.still) return null; const [x, y, z] = end.at, far = Math.hypot(x - me.at[0], z - me.at[2]); if (far > REACH || y - me.at[1] > OVER || y < me.at[1]) return null; const way = far > 0.1 ? Math.atan2(me.at[2] - z, x - me.at[0]) : me.turn, out = Math.max(0.30, Math.min(0.42, far));
      return { times: 2, place: () => [me.at[0] + Math.cos(way) * out, Math.min(y, me.at[1] + 0.42), me.at[2] - Math.sin(way) * out], hit(n) { if (n) return; uniforms.uPoured.value = shared.uTime.value; Object.assign(water, { gushed: false, still: false }); flows(true); } };
    },
    update({ at: [x, y, z] }) {
      const time = shared.uTime.value, poured = time - uniforms.uPoured.value, runs = poured < COMES + POURS + falls, wet = runs && poured > COMES; let least = Infinity;
      for (const d of drips) {
        const far = Math.hypot(d.at[0] - x, d.at[1] - y, d.at[2] - z); least = Math.min(least, far); if (far > HEARD) { d.heard = null; continue; }
        const count = Math.floor((time + d.begins - d.falls) / d.every); if (d.heard !== null && count !== d.heard && !(wet && d === mouth)) sound.drip(d.lands); d.heard = count;
      }
      group.visible = least < FAR; if (water.still) return; press(along(poured, STROKES));
      if (!water.gushed && poured > COMES + falls) { water.gushed = true; sound.gush(mouth.lands, POURS); } if (!runs) this.rest();
    },
    // The handle is up and nothing runs: once the pump has run dry, and when she is given back.
    rest() { uniforms.uPoured.value = -99; Object.assign(water, { gushed: true, still: true }); flows(false); for (const d of drips) d.heard = null; if (handle) press(0); }
  };
}
