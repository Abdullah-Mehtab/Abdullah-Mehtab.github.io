// ABOUTME: The light Cassie stands in. It was baked at every step of her way for each of the four lights apart (cat-light.json, made by blender/probes.py),
// ABOUTME: so she gets darker between two lamps, bright beside one, and lit from the side the lamp really is on, in every theme.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { clamp } from "./way.js";

const WIDE = 20;                       // numbers to a step: the lamps' direction and strength (3), their rest (4), the sky (4), the sun's strength and rest (5), the screens (4)
const ENOUGH = 0.27;                    // as much light as her face should have at least, in the house's own measure
const TO_US = { x: 0, y: 0.25, z: 0.97 };          // from the page she is always seen from the front of the house
const bright = (c) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;

// The rest is for whoever plays her (play/) and sees her from anywhere. around: writes the light at a place into the numbers (probes.js), where it is not read along a way. enough: how much of it there is at least on the side one sees, told how much falls there. seen: which way that side looks. lampOf: the way to the one lamp that throws her shadow, and how dark that is (play/shadow.js).
export function lightAlong(table, around = null, enough = () => ENOUGH, seen = () => TO_US, lampOf = null) {
  const now = new Float32Array(WIDE), sun = new THREE.Vector3(...table.sun), lampWay = new THREE.Vector3(), lamp = new THREE.Color(), daylight = new THREE.Color(), hue = new THREE.Color(); let sunFirst = null, loud = 1;
  if (!around && table.light.length !== table.steps * WIDE) throw new Error("the light along Cassie's way does not fit its table");
  function read(d, dt) { if (around) { around(d, now, dt); return; } const s = clamp(d / table.every, 0, table.steps - 1.001), i = Math.floor(s), k = s - i; for (let n = 0; n < WIDE; n += 1) now[n] = ((table.light[i * WIDE + n] * (1 - k) + table.light[(i + 1) * WIDE + n] * k) / 999) * table.most[n]; }
  // d: how far along her way. level and screen: how far the lamps and screens of her room are turned up. Writes the values that coat.js draws with.
  return function light(d, shared, level, screen, dt, uniforms) {
    read(d, dt); const { uAir, uKeyWay, uKeyTint, uShadeLoud } = uniforms, [lampTint, skyTint, sunTint, screenTint] = [shared.uLampTint.value, shared.uSkyTint.value, shared.uSunTint.value, shared.uScreenTint.value];
    for (let k = 0; k < 4; k += 1) { const [a, b, c, e] = [now[3 + k] * level, now[7 + k], now[12 + k], now[16 + k] * screen]; uAir.value[k].set(lampTint.r * a + skyTint.r * b + sunTint.r * c + screenTint.r * e, lampTint.g * a + skyTint.g * b + sunTint.g * c + screenTint.g * e, lampTint.b * a + skyTint.b * b + sunTint.b * c + screenTint.b * e); }
    lampWay.set(now[0], now[1], now[2]); const strong = lampWay.length(); lampWay.multiplyScalar(1 / Math.max(strong, 1e-5)); const real = lampOf?.(dt); if (real) lampWay.copy(real.way); lamp.copy(lampTint).multiplyScalar(strong * level); daylight.copy(sunTint).multiplyScalar(now[11]);
    // Only the first of the two throws her shadow. When the other gets stronger the shadow fades, they change places, and it comes back.
    const other = sunFirst ? bright(lamp) > bright(daylight) * 1.4 : bright(daylight) > bright(lamp) * 1.4; if (sunFirst === null) { sunFirst = bright(daylight) > bright(lamp); loud = 1; } else { loud = clamp(loud + (other ? -dt : dt) * 5); if (other && loud === 0) sunFirst = !sunFirst; }
    // Where hardly any light reaches the side she shows us, a little more light in the colour of the room comes from where we stand, as a cameraman would do it. across, along: how much of that side looks along the house and how much out of its front.
    const [even, aside, above, front] = uAir.value, us = seen(), across = us.x / TO_US.z, along = us.z / TO_US.z, facing = (way) => Math.max(0, us.x * way.x + us.y * way.y + us.z * way.z), part = (c) => even[c] + 0.2 * above[c] + 0.9 * (across * aside[c] + along * front[c]), had = bright({ r: part("x"), g: part("y"), b: part("z") }) + 0.6 * (bright(lamp) * facing(lampWay) + bright(daylight) * facing(sun)), more = Math.max(0, enough(had) - had);
    if (more > 0) { const room = 0.08 * level; hue.setRGB(even.x + 0.4 * (lamp.r + daylight.r) + room * lampTint.r, even.y + 0.4 * (lamp.g + daylight.g) + room * lampTint.g, even.z + 0.4 * (lamp.b + daylight.b) + room * lampTint.b); hue.multiplyScalar(1 / Math.max(bright(hue), 1e-4)); for (const [to, share] of [[even, 0.55], [aside, 0.35 * across], [front, 0.35 * along], [above, 0.12]]) { to.x += more * share * (0.28 + 0.72 * hue.r); to.y += more * share * (0.27 + 0.72 * hue.g); to.z += more * share * (0.25 + 0.72 * hue.b); } }
    uniforms.uEdge.value.copy(skyTint).multiplyScalar(0.7 + 1.5 / (1 + 6 * bright(skyTint))).lerp(hue.copy(lamp).multiplyScalar(0.25), 0.25);
    const [first, second] = sunFirst ? [0, 1] : [1, 0]; uKeyWay.value[first].copy(sun); uKeyTint.value[first].copy(daylight); uKeyWay.value[second].copy(real || strong > 1e-4 ? lampWay : sun); uKeyTint.value[second].copy(lamp); uShadeLoud.value = loud;
    shared.uCatKey.value.set(sunFirst ? 0 : loud * (real?.loud ?? 1), sunFirst ? loud : 0);
  };
}
