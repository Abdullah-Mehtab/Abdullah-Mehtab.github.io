// ABOUTME: Washing that answers Cassie. A cloth hangs on its line like a pendulum: what she walks into or pats swings away from her, its hem trailing behind, swings back, and hangs still again after a few seconds. Where she stands under one it lies against her.
// ABOUTME: Plain sums on the few balls that her body is made of. The wind stays in the page's shader (house.js); this turns the whole cloth about its line and says how far its hem trails.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { clamp, mix } from "../way.js";
import { HEAD, NOSE, WIDE } from "./roam.js";

const SWINGS = 1.5 * 9.81, STEP = 1 / 120;                                        // what hangs from one edge swings like a rod: this over its length
const [MOST, QUICKEST] = [1.35, 8];                                              // so far out it goes at the most, and so fast it gives way to her (radians, radians a second)
const [TIRES, AIR] = [2.2, 0.55];                                               // what slows it: always, and more the faster it is, because it has the air against it
const [SINKS, TRAILS, BENDS] = [0.045, 0.07, 0.14];                              // so far its hem hangs down beside her back instead of riding on top of it (m); by how many seconds the hem is late, and how much of the length that is at the most
const HARD = 1.0;                                                                // pushed off faster than this it flaps (m/s)
// Her body, as roam.js keeps it out of walls: four balls along her back, one for her head, and her paw.
const BACK = [1, 0.66, 0.33, 0], [HIGH, HEAD_HIGH] = [0.275, 0.395], PAW = 0.032, THICK = [...BACK.map(() => WIDE), HEAD, PAW];

// lists: the parts by name, of the house and of the city.
export function hungWashing(lists, sound) {
  const v3 = () => new THREE.Vector3(), balls = () => THICK.map(v3), now = balls(), was = balls(), from = balls(), to = balls(), at = v3(), turn = new THREE.Quaternion(), ALONG = new THREE.Vector3(1, 0, 0), lows = [], tops = [], cloths = []; let patted = false, known = false;
  for (const parts of lists) for (const [name, mesh] of Object.entries(parts)) {
    if (!/^washing\w*\d$/.test(name)) continue; const { geometry: { index, drawRange, attributes: { position } }, material: { uniforms }, userData: { rest } } = mesh, low = [9, 9, 9], top = [-9, -9, -9];
    for (let t = drawRange.start; t < drawRange.start + drawRange.count; t += 1) for (let k = 0; k < 3; k += 1) { const v = position.getComponent(index.getX(t), k) * uniforms.uSpan.value + uniforms.uLow.value.getComponent(k); low[k] = Math.min(low[k], v); top[k] = Math.max(top[k], v); }
    // here: its place as it hangs still, x along the line. long: from the line to the hem. folds: how far it bulges to either side. lean: how far it has swung to its +z side.
    mesh.quaternion.copy(rest); mesh.updateWorldMatrix(true, false); const here = mesh.matrixWorld.clone(); cloths.push({ mesh, rest, here, into: here.clone().invert(), line: v3().setFromMatrixPosition(here), sways: uniforms.uCloth, left: low[0], right: top[0], long: -low[1], folds: Math.min(0.05, (top[2] - low[2]) / 2), lean: 0, speed: 0, trails: 0, quiet: 0, still: true });
  }

  const notes = () => { for (let i = 0; i < 6; i += 1) was[i].copy(now[i]); };
  function body(me, paw) {
    for (let i = 0; i < 4; i += 1) { const k = BACK[i]; now[i].set(mix(me.hips.at[0], me.chest.at[0], k), mix(me.hips.at[1], me.chest.at[1], k) + HIGH - me.low, mix(me.hips.at[2], me.chest.at[2], k)); } const way = me.turn + me.chestWay; now[4].set(me.chest.at[0] + Math.cos(way) * NOSE, me.chest.at[1] + HEAD_HIGH - me.low * 1.35, me.chest.at[2] - Math.sin(way) * NOSE);
    const pats = Boolean(paw) && paw.share > 0.5; if (pats) now[5].copy(paw.at); if (!known || now[0].distanceTo(was[0]) > 1) notes(); if (!patted) was[5].copy(now[5]); patted = pats; known = true;
  }
  // Where a cloth hangs that would like to lean so far, when she is k of the way through this frame: there, or against her on the side it has been on. A ball in its way takes up some angles, and what several of them take up together is one obstacle.
  function beside(c, goes, k) {
    let n = 0, low = goes, top = goes, grows = true; const long = c.long - SINKS; for (let i = 0; i < (patted ? 6 : 5); i += 1) {
      at.lerpVectors(from[i], to[i], k); const past = Math.max(c.left - at.x, at.x - c.right, 0), r = THICK[i] + c.folds; if (past >= r) continue; const thick = Math.sqrt(r * r - past * past), far = Math.hypot(at.y, at.z); if (far - thick >= long) continue;
      // It lies along the ball, or, where it is too short for that, touches it with its hem.
      const touches = Math.sqrt(Math.max(0, far * far - thick * thick)), half = far <= thick ? Math.PI / 2 : touches <= long ? Math.asin(thick / far) : Math.acos((far * far + long * long - thick * thick) / (2 * far * long)), mid = Math.atan2(at.z, -at.y); lows[n] = mid - half; tops[n] = mid + half; n += 1;
    }
    while (grows) { grows = false; for (let i = 0; i < n; i += 1) if (lows[i] < top + 1e-9 && tops[i] > low - 1e-9 && (lows[i] < low || tops[i] > top)) { low = Math.min(low, lows[i]); top = Math.max(top, tops[i]); grows = true; } } return clamp(c.lean - low < top - c.lean ? low : top, -MOST, MOST);
  }

  // Once a frame, after the page has said where its own cloths hang (whole.follow). paw: what swat.js says of her paw, or null.
  function update(dt, me, paw) {
    body(me, paw); const span = Math.min(dt, 0.05), many = Math.ceil(span / STEP), h = span / many;
    for (const c of cloths) {
      const near = Math.hypot(me.at[0] - c.line.x, me.at[2] - c.line.z) < c.long + c.right - c.left + 0.8; if (!near && c.still) continue; let touched = false; c.quiet -= dt; if (near) for (let i = 0; i < 6; i += 1) { from[i].copy(was[i]).applyMatrix4(c.into); to[i].copy(now[i]).applyMatrix4(c.into); }
      for (let n = 1; n <= many; n += 1) {
        c.speed = (c.speed - (SWINGS / c.long) * Math.sin(c.lean) * h) * Math.exp(-h * (TIRES + AIR * Math.abs(c.speed))); const goes = clamp(c.lean + c.speed * h, -MOST, MOST), lies = near ? beside(c, goes, n / many) : goes, speed = clamp((lies - c.lean) / h, -QUICKEST, QUICKEST);
        if (lies !== goes) { touched = true; if (Math.abs(speed) * c.long > HARD && Math.abs(speed - c.speed) * c.long > HARD * 0.6 && c.quiet <= 0) { c.quiet = 0.7; sound.flaps(c.line); } } c.speed = speed; c.lean += speed * h;
      }
      c.trails += ((touched ? 0 : clamp(-c.speed * TRAILS, -BENDS, BENDS)) - c.trails) * (1 - Math.exp(-dt * 9)); c.still = !touched && Math.abs(c.lean) < 0.0015 && Math.abs(c.speed) < 0.006; if (c.still) hangs(c); else show(c);
    }
    notes();
  }
  // The shader bends the cloth by what uCloth is over 1 times the square of how far down a point hangs.
  function show(c) { c.mesh.quaternion.copy(c.rest).multiply(turn.setFromAxisAngle(ALONG, -c.lean)); c.sways.value = 1 + c.trails / c.long; }
  function hangs(c) { c.lean = c.speed = c.trails = 0; c.still = true; show(c); }

  // The hem before her that her paw gets to where she stands, a little behind the cloth, so that the paw takes it along. Null where there is none.
  function hem(me) {
    for (const c of cloths) {
      at.set(me.chest.at[0], me.chest.at[1], me.chest.at[2]).applyMatrix4(c.into); const deep = c.long * Math.sin(c.lean) - at.z, high = -c.long * Math.cos(c.lean) - at.y; if (Math.abs(deep) < 0.10 || Math.abs(deep) > 0.30 || high < 0.12 || high > 0.41 || at.x < c.left || at.x > c.right) continue;
      at.y += high + 0.03; at.z += deep + Math.sign(deep) * 0.05; at.applyMatrix4(c.here); const off = Math.atan2(me.chest.at[2] - at.z, at.x - me.chest.at[0]) - me.turn; if (Math.cos(off) > 0.4) return at.toArray();
    } return null;
  }
  return { update, hem, rests() { cloths.forEach(hangs); known = false; } };
}
