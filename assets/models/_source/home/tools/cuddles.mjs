// ABOUTME: Where a cat lies when it lies against another one: from the real skins of both in their poses, so that they touch and neither is inside the other. Writes the table of assets/js/scene/home/play/cuddles.js.
// ABOUTME: Usage, from the repository's root: node assets/models/_source/home/tools/cuddles.mjs        prints each pair with how far they touch; WRITE=1 writes the table. After a change of a cat's shape (kin.js) or of a pose (poses.js) it has to be run again.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Matrix4, Vector3 } from '../../../../vendor/three/three.core.min.js';
import { POSES, Skeleton, growCoat } from '../../../../js/scene/home/grow.js';
import { KIN, kinOf } from '../../../../js/scene/home/play/kin.js';
import { addPoses } from '../../../../js/scene/home/play/poses.js';

const SIZE = 0.38, BIN = 0.016, table = JSON.parse(readFileSync('assets/models/home/cat.json', 'utf8')), file = gunzipSync(readFileSync('assets/models/home/cat.bin.gz')), blob = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), v = new Vector3(), m = new Matrix4();
// How far the fur of each stands off where they touch: they may sink into each other by that much (metres, on Cassie's scale).
const FUR = 0.014, MIDDLE = { stand: 0.12, sit: -0.02, lie: 0.47, flop: 0.40 }, SOLES = { stand: 0.006, sit: -0.026, lie: 0.034, flop: 0.012 };          // as gait.js has them: a pose is drawn round the place its middle sits down on
async function bodyOf(name) {
  let made = table; const coat = await growCoat(table, blob.slice(0), 0.001, async () => {}, name === 'cassie' ? null : (...hers) => { const own = kinOf(name)(...hers); made = own.table; return own; }), bones = new Skeleton(made), size = name === 'cassie' ? 1 : KIN[name].size; addPoses(bones);
  // Its corners in a pose, in metres, as it lies there with its middle at nought and its face to x.
  return (pose) => { const { skin = pose, world, root } = bones.poses[pose], from = coat.skins[POSES.indexOf(skin)].at, undo = bones.poses[skin].undo, moved = world.map((w, b) => m.clone().multiplyMatrices(w, undo[b])), own = skin === pose, out = []; for (let i = 0; i < made.corners; i += 2) { let [x, y, z] = [0, 0, 0]; for (let k = 0; k < 4; k += 1) { const s = coat.shareOf[i * 4 + k] / 255; if (!s) continue; v.fromArray(from, i * 3).applyMatrix4(moved[coat.boneOf[i * 4 + k]]); x += v.x * s; y += v.y * s; z += v.z * s; } out.push([(x - (own ? MIDDLE[pose] : 0)) * SIZE * size, (y + (own ? SOLES[pose] : 0)) * SIZE * size, z * SIZE * size]); } void root; return { at: out, size }; };
}
// How far the guest has to be to one side of the host (way: an angle on the ground) until they only just touch, and along how much of them they do.
function touches(host, guest, turn, way) {
  const c = Math.cos(way), s = Math.sin(way), ct = Math.cos(turn), st = Math.sin(turn), most = new Map(), least = new Map(), key = (a, y) => Math.round(a / BIN) * 1000 + Math.round(y / BIN); for (const [x, y, z] of host.at) { const on = x * c - z * s, across = x * s + z * c, k = key(across, y); if (!(most.get(k) >= on)) most.set(k, on); } for (const [x0, y, z0] of guest.at) { const x = x0 * ct + z0 * st, z = -x0 * st + z0 * ct, on = x * c - z * s, across = x * s + z * c, k = key(across, y); if (!(least.get(k) <= on)) least.set(k, on); }
  const needs = []; for (const [k, on] of most) if (least.has(k)) needs.push(on - least.get(k)); if (!needs.length) return null; needs.sort((a, b) => b - a); const far = needs[Math.min(3, needs.length - 1)], sinks = FUR * (host.size + guest.size) / 2; return { far: far - sinks, along: needs.filter((n) => n > far - 0.03).length * BIN * BIN };
}
const bodies = Object.fromEntries(await Promise.all(['cassie', 'ginger', 'tabby', 'gray'].map(async (name) => [name, await bodyOf(name)]))), cache = new Map(), body = (name, pose) => { const k = `${name} ${pose}`; if (!cache.has(k)) cache.set(k, bodies[name](pose)); return cache.get(k); };
// Who lies where, and who comes to it, in which pose. On a narrow bed there is only room before or behind. sides: where about the host (angles from the way it faces); turns: how the guest may face against it.
const PAIRS = [];
for (const [host, poses] of [['ginger', ['flop', 'loaf', 'edge']], ['tabby', ['flop', 'loaf', 'ring', 'neat']]]) for (const pose of poses) PAIRS.push([host, pose, 'cassie', pose === 'ring' || pose === 'flop' ? 'ring' : 'loaf', [1.57, -1.57, 3.14, 0], [0, 3.14, 0.35, -0.35, 2.8, -2.8]]);
for (const pose of ['flop', 'loaf', 'ring', 'neat']) PAIRS.push(['tabby', pose, 'gray', 'ring', [1.9, 1.25, -1.25, -1.9, 2.6, -2.6], [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.14]]);
for (const pose of ['ring', 'loaf', 'flop']) PAIRS.push(['cassie', pose, 'gray', 'ring', [1.9, 1.25, -1.25, -1.9, 2.6, -2.6, 0.5, -0.5], [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.14]]);
PAIRS.push(['gray', 'ring', 'cassie', 'ring', [0, 0.8, 1.57, 2.4, 3.14, -2.4, -1.57, -0.8], [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.14]]);
PAIRS.push(['gray', 'ring', 'gray', 'ring', Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8 - Math.PI), Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8 - Math.PI)]);
const round = (x) => Number(x.toFixed(3)), out = {}; for (const [host, pose, guest, lies, sides, turns] of PAIRS) {
  const found = []; for (const way of sides) { let best = null; for (const turn of turns) { const t = touches(body(host, pose), body(guest, lies), turn, way); if (!t || t.far < 0.03) continue; const cost = t.far - 2.2 * t.along; if (!best || cost < best.cost) best = { ...t, turn, way, cost }; } if (best) found.push(best); }
  found.sort((a, b) => a.cost - b.cost); const key = `${host} ${pose} ${guest} ${lies}`, keep = host === guest ? found.slice(0, 1) : found; out[key] = keep.map(({ far, way, turn }) => [round(far * Math.cos(way)), round(-far * Math.sin(way)), round(turn)]); console.log(key.padEnd(28), keep.map(({ far, way, turn, along }) => `${(far * 100).toFixed(0)} cm at ${way.toFixed(2)}, turned ${turn.toFixed(2)}, touching ${(along * 1e4).toFixed(0)} cm2`).join(' | '));
}
if (process.env.WRITE) { const text = `// ABOUTME: Where a cat lies when it lies against another one: worked out from the skins of both (assets/models/_source/home/tools/cuddles.mjs writes this file), so that they touch and neither is inside the other.\n// ABOUTME: Under who lies there, in which pose, who comes and in which pose: how far ahead of the middle of the one that lies there and how far to its right the other one's middle is, in metres, and how far it is turned against it.\nexport const BESIDE = {\n${Object.entries(out).map(([k, list]) => `  ${JSON.stringify(k)}: ${JSON.stringify(list).replace(/,/g, ', ')}`).join(',\n')}\n};\n`; writeFileSync('assets/js/scene/home/play/cuddles.js', text); console.log('written'); }
