// ABOUTME: The light on what Cassie has moved. It was baked where the thing stood, so a tin out of a dark shelf would lie on a bright floor like a hole in it. What has left its place gets a share of its light from where it is now.
// ABOUTME: The paint of house and city can mix what was baked with an even light (uEven, uThere in house.js). A thing that has moved gets values of its own for the two, and gives them back once it is home.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { soft } from "../way.js";
import { lightAround } from "./probes.js";

// SHARE: how much of its light comes from the new place; the rest stays its own, with its shades. LEAVES: from how far away that begins, and where it is all of it (metres).
const SHARE = 0.55, LEAVES = [0.05, 0.45];

// things: those of things.js, probes: the light at the places where she can be (probes.js).
export function relit(things, probes) {
  const around = lightAround(probes), now = new Float32Array(20), here = new THREE.Vector4(), stood = new THREE.Vector3(), moved = new Map();
  // Of each of the four lights as much as falls on something there from all sides, and a third of what comes from one side (lit.js says what the numbers are).
  function lightAt(place) { around(place, now); return here.set(now[3] + 0.3 * Math.hypot(now[0], now[1], now[2]), now[7], now[12] + 0.3 * now[11], now[16]); }
  function ownPaint(t) {
    const { material } = t.mesh, { vertexShader, fragmentShader, side, defines, uniforms, uniformsGroups } = material, own = { even: new THREE.Vector4(), there: new THREE.Vector4(), material, shared: uniforms };
    t.mesh.material = Object.assign(new THREE.ShaderMaterial({ vertexShader, fragmentShader, side, defines, uniforms: { ...uniforms, uEven: { value: own.even }, uThere: { value: own.there } } }), { uniformsGroups }); moved.set(t, own); return own;
  }
  function givesBack(t) { t.mesh.material.dispose(); t.mesh.material = moved.get(t).material; moved.delete(t); }
  function update() {
    for (const t of things) {
      if (t.asleep && !t.hops) { if (moved.has(t) && t.at.distanceTo(stood.copy(t.home).setY(t.home.y + t.mid)) < 0.01) givesBack(t); continue; }
      const share = SHARE * soft((t.at.distanceTo(stood.copy(t.home).setY(t.home.y + t.mid)) - LEAVES[0]) / (LEAVES[1] - LEAVES[0])); if (share < 0.01 && !moved.has(t)) continue;
      const own = moved.get(t) ?? ownPaint(t), there = own.shared.uThere.value, even = own.shared.uEven.value, light = lightAt(t.at); for (const k of ["x", "y", "z", "w"]) { own.there[k] = there[k] * (1 - share); own.even[k] = there[k] * light[k] + (1 - there[k]) * even[k]; }
    }
  }
  return { update, rests() { for (const t of [...moved.keys()]) givesBack(t); } };
}
