// ABOUTME: The four other cats of the game, all together: their coats grow on threads of their own while somebody is playing already, then they are there, each where it likes to be. Here they are moved, looked at and drawn once a picture; what each of them wants is in minds.js.
// ABOUTME: One that nobody can see only goes its way: its bones, its hairs and its shadow wait until the camera finds it.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { buildCoat } from "../coat.js";
import { roomOf } from "../cat.js";
import { growCoat } from "../grow.js";
import { unpacked } from "../house.js";
import { SKY } from "../shading.js";
import { nextFrame, shadersOf } from "../warm.js";
import { ballsOf, withCats } from "./bodies.js";
import { BESIDE } from "./cuddles.js";
import { KIN, kinOf } from "./kin.js";
import { addPoses } from "./poses.js";
import { drinker } from "./drink.js";
import { mindsOf } from "./minds.js";
import { scratcher } from "./scratch.js";
import { SHARE, otherCat } from "./other.js";
import { shadesOfOthers } from "./shades.js";
import { voicesOf } from "./voices.js";

const HERS = new URL("../../../../models/home/", import.meta.url).href, NAMES = ["ginger", "tabby", "gray", "white"];
const fetchedHers = async (name) => { const answer = await fetch(`${HERS}${name}`); if (!answer.ok) throw new Error(`${name}: ${answer.status}`); return answer.blob(); };
// One coat, grown aside. Where there are no such threads it grows on the page's own in small pieces.
function grown(name, table, blob) {
  return new Promise((tell, fail) => {
    const here = () => { let made = null; const remakes = kinOf(name); growCoat(table, blob.slice(0), SHARE, undefined, (...hers) => (made = remakes(...hers))).then((coat) => tell({ table: made.table, coat }), fail); };
    try { const aside = new Worker(new URL("./kin-aside.js", import.meta.url), { type: "module" }); aside.onmessage = ({ data }) => { aside.terminate(); tell(data); }; aside.onerror = (problem) => { problem.preventDefault(); aside.terminate(); here(); }; aside.postMessage({ table, blob, share: SHARE, name }); } catch { here(); }
  });
}

// Everything that is made once and kept from game to game. sound: clatter.js. One after another: whoever plays already needs the machine as well.
export async function bringCompany({ renderer, camera, scene, shared }, sound) {
  const [table, blob] = await Promise.all([fetchedHers("cat.json").then((file) => file.text()).then(JSON.parse), fetchedHers("cat.bin.gz").then(unpacked)]), sky = { code: SKY, uniforms: Object.fromEntries(["uWindow", "uSkyHigh", "uSkyLow", "uSkyGlow", "uHorizon", "uTall"].map((name) => [name, shared[name]])) }, coats = {};
  for (const name of NAMES) { const { table: its, coat: hairs } = await grown(name, table, blob), coat = buildCoat(its, sky, KIN[name].looks); await shadersOf(renderer, camera, coat.group, scene); await coat.ready(renderer); await nextFrame(); coat.fill(hairs); await coat.carry(renderer, camera); addPoses(coat.bones); coats[name] = coat; }
  return { coats, shades: shadesOfOthers(), voices: voicesOf(sound) };
}

const NOSE = [110, 4, 0], TAIL_TIP = [-34, -6, 0];          // where the tip of a nose is from the joint of its head, and the tip of a tail from its last joint, in the units of Cassie's body
// her: Cassie's walker; cassie: cat.js. all: the house and the city, for the places where there is water. world: what minds.js asks for besides (play.js).
export function keepCompany({ coats, shades, voices }, { scene, renderer, camera, solid, shared, probes, lamps, night, rooms, her, cassie, all: sets, sound, world }) {
  const { me } = her;
  const cats = [], hers = [], crowdOf = (one) => { const list = []; return () => { list.length = 0; for (const cat of cats) if (cat !== one && cat.here) list.push(cat.ends); if (one) list.push(ballsOf({ me: her.me, size: 1, poses: new Set() }, hers)); return list; }; };
  for (const [n, name] of NAMES.entries()) { let self = null; const list = crowdOf; const cat = otherCat(name, coats[name], { solid, crowd: withCats(solid, () => (self ? self.others() : []), KIN[name].size), shared, probes, lamps, night, rooms, roomOf, shade: shades.of(n), says: voices.says }); cat.others = list(cat); cat.here = true; self = cat; cats.push(cat); scene.add(cat.mesh); const metres = new THREE.Vector3(), theirs = Object.fromEntries(["lap", "scratches"].map((what) => [what, (at, ...more) => sound[what](metres.copy(at).multiplyScalar(cat.size), ...more)])); cat.drinks = drinker(cat.walker, sets, theirs, () => {}, cat.size); cat.scratch = scratcher(cat.walker, cat.world, theirs, () => {}, cat.size); }
  const all = Object.fromEntries(cats.map((cat) => [cat.name, cat])), around = crowdOf(null), screen = new THREE.Vector3(), spots = [0, 1, 2, 3, 4].map(() => new THREE.Vector3());
  // Where a place on a bone is in the house. cat: one of them, or null for Cassie. The bones of one that nobody sees stand still, so there it is guessed: so far ahead of its middle and so high, for a cat of Cassie's size.
  const onBone = (cat, bone, [x, y, z], out, [ahead, up] = []) => { if (cat && !cat.shown) { const { me: its, spot, size } = cat; return out.set(spot.x + Math.cos(its.turn) * ahead * size, spot.y + up * size, spot.z - Math.sin(its.turn) * ahead * size); } const { coat, mesh } = cat ?? cassie, { bones } = coat; return out.set(x, y, z).applyMatrix4(bones.world[bones.at[bone]]).applyMatrix4(mesh.matrixWorld); };
  // A place of which nobody would see anything: out of the picture, or behind a wall.
  const unseen = ([x, y, z]) => { const { x: cx, y: cy, z: cz } = camera.position, far = Math.hypot(x - cx, y - cy, z - cz); if (far < 2) return false; screen.set(x, y + 0.2, z).project(camera); if (screen.z >= 1 || Math.abs(screen.x) > 1.15 || Math.abs(screen.y) > 1.3) return true; return [0.1, 0.45].every((up) => !solid.sees(cx, cy, cz, x, y + up, z)); };
  // Where a cat can lie against one that lies there (host; null: Cassie), from the table of cuddles.js: only where there is a floor as high as under that one, and room, and nobody lies there already. guest: "small", a kitten, or "cassie".
  function against(host, guest) {
    const pose = host ? host.seat.pose : cassie.here.pose, turn = host ? host.me.turn : me.turn, [x, y, z] = host ? host.spot.toArray() : me.at, c = Math.cos(turn), s = Math.sin(turn), size = guest === "cassie" ? 1 : KIN.gray.size, list = [], lying = cats.filter((cat) => cat !== host && cat.me.seated > 0.5 && !(guest === "small" && cat.size < 0.7)).map((cat) => cat.ends); if (host && guest === "small" && me.seated > 0.5) lying.push(ballsOf({ me, size: 1, poses: new Set(["lies"]) }, [])); for (const lies of ["ring", "loaf"]) for (const [ahead, aside, by] of BESIDE[`${host?.name ?? "cassie"} ${pose} ${guest === "cassie" ? "cassie" : "gray"} ${lies}`] ?? []) {
      const at = [x + c * ahead + s * aside, y, z - s * ahead + c * aside], faces = turn + by, room = [0, 0.16, -0.16].every((d) => { const px = at[0] + Math.cos(faces) * d * size, pz = at[2] - Math.sin(faces) * d * size, f = solid.floor(px, y + 0.12, pz, 0.24); return f !== null && Math.abs(f - y) < 0.05 && !solid.touches(px, y + 0.17 * size + 0.02, pz, 0.10 * size) && lying.every((balls) => balls.every(([bx, , bz, r]) => Math.hypot(bx - px, bz - pz) > r + 0.10 * size)); }); if (room) list.push({ at, turn: faces, pose: lies });
    } return list;
  }
  // The same for both kittens at once: two places that do not lie in each other. Null where there is no room for two.
  const forTwo = (host) => { const list = against(host, "small"); for (const a of list) for (const b of list) if (a !== b && Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]) > 0.24) return [a, b]; return null; };
  const minds = mindsOf(all, { against: forTwo, ...world, solid, her, unseen, camera: () => camera.position, head: cassie.middle, nose: (cat) => onBone(cat, "head", NOSE, cat ? spots[0] : spots[1], [0.42, 0.36]), tail: (cat) => onBone(cat, "tail6", TAIL_TIP, spots[2], [-0.46, 0.04]), point: (x, y, z) => new THREE.Vector3(x, y, z) });
  const calls = [], hersHead = new THREE.Vector3(), drawn = { near: 1000, hairs: 1 }; let beside = null;
  // The one right before Cassie that her paw would meet, or null.
  function before() { const [x, y, z] = me.chest.at, c = Math.cos(me.turn), s = Math.sin(me.turn); let best = null, least = 0.60; for (const cat of cats) for (const [bx, by, bz, r] of cat.ends) { const dx = bx - x, dz = bz - z, far = Math.hypot(dx, dz) - r; if (Math.abs(by - y - 0.2) > 0.34 || far > least || (dx * c - dz * s) / (Math.hypot(dx, dz) || 1) < 0.62) continue; least = far; best = { cat, at: [bx - (dx / (far + r || 1)) * r * 0.8, by + r * 0.3, bz - (dz / (far + r || 1)) * r * 0.8] }; } return best; }
  return {
    cats: all, minds, around, before, voices,
    // Where Cassie could lie down with somebody, as play.js has its places. The kittens are always two: the white one lies round the gray one.
    beds() { const list = []; for (const m of [minds.minds.tabby, minds.minds.ginger, minds.minds.gray]) { if (!m.lies || m.cat.me.seated < 0.98) continue; const [x, y, z] = m.cat.spot.toArray(); if (Math.hypot(x - me.at[0], z - me.at[2]) > 2.2 || Math.abs(y - me.at[1]) > 1.1) continue; for (const { at, turn, pose } of against(m.cat, "cassie")) list.push({ says: "Lie down together", spot: at, turn, pose, near: 1.5, exact: true, with: m }); } return list; },
    // Whether somebody has the place where Cassie would like to lie down.
    taken: ([x, y, z]) => cats.some(({ me: its, spot }) => its.seated > 0.3 && Math.hypot(spot.x - x, spot.z - z) < 0.5 && Math.abs(spot.y - y) < 0.35),
    // with_: the one Cassie lies with just now, or null.
    liesDown(with_) { if (with_ === beside) return; beside = with_; minds.liesDown(with_); },
    called() { minds.called((m, after) => calls.push({ m, after })); },
    // What Cassie has her eyes on when she stands before one of them.
    watches(walking) { let best = null, least = walking ? 1.2 : 2.4; for (const cat of cats) { const dx = cat.spot.x - me.at[0], dz = cat.spot.z - me.at[2], far = Math.hypot(dx, dz), off = Math.abs(Math.atan2(Math.sin(Math.atan2(-dz, dx) - me.turn), Math.cos(Math.atan2(-dz, dx) - me.turn))); if (cat.shown && far < least && off < 1.1 && Math.abs(cat.spot.y - me.at[1]) < 0.9) { least = far; best = cat; } } return best ? hersHead.copy(best.middle) : null; },
    // near: dots of the picture to a metre that is one metre away; hairs: the share of them that this machine draws; past: something is thinned out before the camera.
    update(dt, time, { near, hairs, past }) { Object.assign(drawn, { near, hairs }); for (let i = calls.length - 1; i >= 0; i -= 1) if ((calls[i].after -= dt) < 0) { const { m } = calls.splice(i, 1)[0]; m.cat.wakes(); m.cat.speaks(m.kitten ? "mew" : Math.random() < 0.3 ? "trill" : "meow", true); } minds.update(dt); for (const cat of cats) voices.purrs(cat, beside && cat.me.seated > 0.9 && (cat === beside.cat || cat.size < 0.7 && (beside.kitten || minds.stories.kittens.what === "with her")) ? 0.8 : 0); for (const cat of cats) { const on = cat.looksOn(camera, past, dt); cat.update(dt, time, on); cat.shows(renderer, camera, near, hairs, on); } },
    // For a graphics card that has lost them: whoever is in the picture is filmed and combed again before anything is drawn.
    wakes: () => Promise.all(cats.map(({ coat }) => coat.ready(renderer))).then(() => { for (const cat of cats) if (cat.mesh.visible) cat.shows(renderer, camera, drawn.near, drawn.hairs, true); }),
    rests() { voices.rests(); shades.none(); for (const cat of cats) { cat.mesh.visible = false; scene.remove(cat.mesh); } minds.rests?.(); }
  };
}
