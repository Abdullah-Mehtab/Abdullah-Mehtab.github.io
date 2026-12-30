// ABOUTME: Which lamp throws Cassie's shadow while she is played: the one that lights the ground at her feet most and that she can see. She walks past it and her shadow goes round her; when another one takes over, the shadow goes out, comes round, and is back.
// ABOUTME: The light sheets and probes.js only know how much light there is and from where on the whole. Between two lamps that is from nowhere, or from below, and a shadow made from it swung about or was gone.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { clamp, soft } from "../way.js";

// LOOKS: so often it is asked which lamp it is. FEW: so many of the strongest are asked whether something stands before them. MORE: another one has to be so much stronger to take over. LOW: a lamp that stands lower over her than this (a sine) throws no shadow worth the name.
const [LOOKS, FEW, MORE, LOW] = [0.12, 9, 1.35, 0.22];
// How quickly her shadow comes round to its lamp, and how far off it may be and still be seen, as an angle.
const [TURNS, SEEN] = [5, 0.16];

// lamps: rows of lamps.json. solid: what stands between (solid.js).
export function lampOverHer(lamps, solid) {
  const all = lamps.map(([x, y, z, power, ax, ay, az, half]) => ({ x, y, z, power, points: half === undefined ? null : [ax, ay, az, half] })), at = { x: 0, y: 0, z: 0 }, goal = new THREE.Vector3(), way = new THREE.Vector3(0, 1, 0); let mine = null, share = 0, wait = 0, loud = 0, begun = false;
  // How much light of a lamp falls on level ground there, in watts to a square metre and up to a number that is the same for all.
  function falls(lamp) {
    const dx = lamp.x - at.x, dy = lamp.y - at.y, dz = lamp.z - at.z, far = Math.hypot(dx, dy, dz); if (dy < LOW * far) return 0; let much = (lamp.power * dy) / (far * Math.max(far * far, 0.04));
    if (lamp.points) { const [ax, ay, az, half] = lamp.points, ahead = -(dx * ax + dy * ay + dz * az) / far; much *= half ? clamp((half - Math.acos(clamp(ahead, -1, 1))) / (half * 0.45)) : Math.max(0, ahead); } return much;
  }
  // Up to a hand's breadth before the lamp: its own glass and shade do not count.
  function sees(lamp) { const dx = lamp.x - at.x, dy = lamp.y - at.y, dz = lamp.z - at.z, k = Math.max(0, 1 - 0.28 / Math.hypot(dx, dy, dz)); return solid.sees(at.x, at.y, at.z, at.x + dx * k, at.y + dy * k, at.z + dz * k); }
  function choose() {
    const strong = all.map((lamp) => [falls(lamp), lamp]).filter(([much]) => much > 0.02).sort((a, b) => b[0] - a[0]).slice(0, FEW).filter(([, lamp]) => sees(lamp)); if (!strong.length) { share = 0; return; }
    const own = strong.find(([, lamp]) => lamp === mine), [best, first] = strong[0]; if (!own || best > own[0] * MORE) mine = first; share = (own && mine === own[1] ? own[0] : best) / strong.reduce((sum, [much]) => sum + much, 0);
  }
  // x, y, z: the middle of her back. Gives the way to her lamp, and how dark her shadow is from 0 to 1.
  return function update(x, y, z, dt) {
    Object.assign(at, { x, y, z }); if ((wait -= dt) <= 0) { wait = LOOKS; choose(); } if (!mine) return { way, loud: 0 };
    goal.set(mine.x - x, mine.y - y, mine.z - z).normalize(); if (!begun) { begun = true; way.copy(goal); } const off = way.angleTo(goal), stays = off < SEEN || off < TURNS * dt * 1.5;
    // Two of the same strength each take away half of the light, so her shadow is as dark as the share of its lamp.
    loud += clamp((stays ? soft(share / 0.75) : 0) - loud, -dt * 5, dt * 4); if (off > 1e-4) way.lerp(goal, stays ? 1 - Math.exp(-dt * 14) : loud > 0.02 ? 0 : Math.min(1, (TURNS * dt) / off)).normalize(); return { way, loud };
  };
}
