// ABOUTME: One of the four other cats as it lives in the game: what cat.js and play.js are for Cassie, without a page and without a player. It walks and jumps by her own sums in a world of its own measure (sized.js), and here its head, its eyes, its ears, its paws and the light on it come together.
// ABOUTME: What it wants is said by minds.js: which way it goes (told), how it sits or lies (seat), what it does there (acts), what it looks at (looks).
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { LEAD, meow, quiet } from "../acts.js";
import { mover } from "../gait.js";
import { headTurns, lids, spring } from "../look.js";
import { lightAlong } from "../lit.js";
import { clamp, mix, soft, wrap } from "../way.js";
import { ballsOf } from "./bodies.js";
import { KIN } from "./kin.js";
import { BOWS, roamer } from "./roam.js";
import { lightAround, roomAt } from "./probes.js";
import { lampOverHer } from "./shadow.js";
import { haste, sizedFor } from "./sized.js";
import { strider } from "./stride.js";
import { swatter } from "./swat.js";

const SIZE = 0.38, MIDDLE = 0.1, FAR = 1.42;          // one measure of Cassie's poses in metres (cat.js); how much higher than the joint the middle of a head is, in that measure; how far a head turns to one side
// SHARE: how many hairs grow on each of them, against Cassie's. FINE: how many of those are drawn from near. GONE: how far off a cat is drawn at all, in metres.
export const SHARE = 0.3; const FINE = 0.4, GONE = 46;
const UP = new THREE.Vector3(0, 1, 0), LYING = new Set(["lies"]), ON_ITS_FEET = new Set(), toward = (now, goal, rate, dt) => now + (goal - now) * (1 - Math.exp(-dt * rate));
const NOTHING = { near: () => null, over: () => ({ turn: 0, far: null }), leaning: () => false, touch() {}, sideOf() {} };

// solid: the world as it is; crowd: the same with all other cats in it (bodies.js). rooms, roomOf: how bright the lamps are where it stands. shade: its place among the shadows (shades.js). says: lets it say something, and tells how long that takes.
export function otherCat(name, coat, { solid, crowd, shared, probes, lamps, night, rooms, roomOf, shade, says }) {
  const { size } = KIN[name], quick = haste(size), world = sizedFor(crowd, size), walker = roamer(world), { me, told, leaps } = walker, { bones, group: mesh, uniforms: own } = coat, { stand } = bones.poses, head = bones.at.head, legLong = stand.root.y / 0.90429, v3 = () => new THREE.Vector3(); leaps.look = () => {};          // it does not look about for something to jump onto
  const legs = strider(coat, SIZE, world, { hips: 0.344 * legLong, shoulders: (stand.world[bones.at.armL].elements[13] + 0.0005) * SIZE, steps: 0.25 + 0.75 * legLong }), move = mover(coat), swat = swatter(walker, NOTHING), seat = { pose: "sit" };
  mesh.scale.setScalar(SIZE * size); mesh.rotation.order = "YZX"; own.uCatSize.value = SIZE * size; mesh.visible = false;
  const spot = v3(), middle = v3(), aim = v3(), local = v3(), faced = v3().copy(UP), into = new THREE.Matrix4(), turns = headTurns(), eyelids = lids(), ears = [spring(), spring()], kept = { own: 0, head: [0, 0, 0], nod: [0, 0, 0], sink: 0, lean: 0, lash: 0, jaw: 0, tongue: 0, shut: 1 }, left = [0, 0, 0], drop = { from: 0, t: 0 }, saying = { t: 9, long: 0 };
  const here = { long: 0, turn: 0, speed: 0, seated: 0, pose: "sit", side: 1, bend: 0, lean: 0, air: 0, airFore: 0, airHind: 0, leap: 1, through: 0, crouch: 0, hang: 0, size: SIZE, world: mesh.matrixWorld, onto: null, place: spot, fresh: true, beat: 0, wag: 0, high: 0, head: [0, 0, 0], ears: [0, 0], fold: 0, paw: 0, raise: 0, aside: 0, hangs: 1, turnedOver: false, play: quiet(), lamp: 1, screen: 1, pupil: 0.8 };
  const light = lightAlong(probes, lightAround(probes), (had) => (roomAt(spot) < 80 ? 0.25 : night ? Math.min(0.24, 0.10 + 1.2 * had) : 0.17), () => faced, ((over) => (dt) => over(spot.x, spot.y + 0.28 * size, spot.z, dt))(lampOverHer(lamps, solid))), lit = Object.create(shared, { uCatKey: { value: { value: shade.key } } });
  let pawShare = 0, pawLast = null, open = 1, leads = "", fresh = true, clock = 0, glance = { until: 0, at: v3(), stays: 0 }, seenFor = 0; const balls = [];

  // What it does where it sits or lies: name, and what acts.js or perches.js say of it after so many seconds (of). Null: nothing.
  let act = null; function acts(name_, of) { if (!of) { act = null; return; } if (act?.name !== name_) act = { name: name_, t: 0, of }; else act.of = of; }

  // To a place in metres, in its own measure.
  const mine = (at) => at.map((v) => v / size);
  function place(at, turn, seated = 0) { walker.place(mine(at), turn, seated); swat.end(); act = null; fresh = true; told.much = 0; told.errand = false; spot.set(...at); }
  // Settles at an exact place, or where it stands (null): one hop there if it is off it or higher up. Tells whether it can.
  function settles(at, turn, pose, exact = true) { seat.pose = pose; told.much = 0; told.errand = false; if (!at) { told.stays = { turn }; return true; } const to = mine(at), flat = Math.hypot(to[0] - me.at[0], to[2] - me.at[2]); if (flat > 0.25 || Math.abs(to[1] - me.at[1]) > 0.1) { if (me.doing !== "walk") return false; leaps.hop(to, turn, exact, leaps.bow(to, BOWS) ?? undefined); } told.stays = exact ? { turn, at: to } : { turn }; return true; }
  // One hop to a place on the floor, down from where it lay.
  function hops(at, turn) { if (me.doing !== "walk") return false; const to = mine(at); leaps.hop(to, turn, false, leaps.bow(to, BOWS) ?? undefined); return true; }
  const rises = () => { if (told.stays) { told.stays = null; told.much = 0.06; told.errand = true; told.way = me.turn; } };
  const angles = (at) => { local.copy(at).sub(middle); return [wrap(Math.atan2(-local.z, local.x) - me.turn - here.faces), Math.atan2(local.y, Math.hypot(local.x, local.z))]; };
  // It says something: long, how long that takes. Its mouth goes with it. answers: see voices.js.
  function speaks(what = "meow", answers = false) { if (saying.t < saying.long + 0.15) return 0; const long = says(name, what, spot, answers); return Object.assign(saying, { t: 0, long }).long; }

  // Left to itself it looks at one thing after another.
  function glances(dt) { if ((glance.until -= dt) < 0) { const a = me.turn + here.faces + (Math.random() - 0.5) * 2.0, up = (Math.random() - 0.55) * 0.6; glance.until = 0.9 + 2.6 * Math.random(); glance.at.set(middle.x + 3 * Math.cos(a), middle.y + up, middle.z - 3 * Math.sin(a)); } return glance.at; }

  // looks: a place, or null. tail: how far its tail is up, 0 to 1. wakes: opens its eyes where it sleeps, and dozes off again after a while.
  const cat = { name, size, quick, walker, me, told, world, legs, swat, seat, coat, mesh, spot, middle, balls, acts, place, settles, hops, rises, speaks, angles, rears: null, looks: null, tail: 0, hurry: 1, shown: false, get act() { return act; }, get saying() { return saying.t < saying.long + LEAD; }, get seated() { return me.seated; }, get pose() { return here.pose; }, get asleep() { return Boolean(here.play.asleep); }, wakes() { if (act && (here.play.asleep || here.play.lids < 0.5)) act.t = 0; }, wink() { eyelids.play("slow"); },
    get ends() { return ballsOf({ me, size, poses: ["lie", "flop", "loaf", "ring", "edge"].includes(here.pose) ? LYING : ON_ITS_FEET }, balls); } };

  // Goes on by so many seconds. draws: whether anybody can see it: otherwise only its way goes on.
  function update(dt, time, draws) {
    const step = dt * quick, { turn } = me; clock += dt; const hand = swat.update(step); walker.move(step); spot.set(me.at[0] * size, me.at[1] * size, me.at[2] * size); if (me.skipped) fresh = true; if (act) act.t += step; saying.t += dt; me.tailUp = toward(me.tailUp ?? 0, me.doing === "walk" ? cat.tail : 0, cat.tail ? 3.2 : 6, step); if (me.seated === 0) here.pose = seat.pose;
    if (!draws) { fresh = true; return; } if (fresh) me.skipped = true;
    const { doing } = me, walking = doing !== "rest" && doing !== "land", turned = wrap(me.turn - turn); Object.assign(here, { turn: me.turn, speed: me.speed, seated: me.seated, turning: dt > 0 && !fresh ? turned / step : 0, fresh }); if (!fresh) turns.shift(-turned); here.faces = (bones.poses[here.pose].faces ?? 0) * soft(here.seated);
    mesh.rotation.set(0, me.turn, 0); mesh.position.copy(spot); mesh.updateMatrixWorld(); middle.setFromMatrixPosition(bones.world[head]).applyMatrix4(mesh.matrixWorld).addScaledVector(UP, MIDDLE * SIZE * size);
    const p = act ? act.of(act.t, step) : quiet(), face = meow(saying.t, saying.long); here.play = p;
    if (me.watches) aim.copy(me.watches).multiplyScalar(size); else if (cat.looks) aim.copy(cat.looks); else if (walking && me.speed > 0.1) aim.set(spot.x + Math.cos(me.turn + me.chestWay * 1.6) * 3, middle.y - 0.25 * size, spot.z - Math.sin(me.turn + me.chestWay * 1.6) * 3); else aim.copy(glances(dt));
    const [yaw, pitch] = angles(aim), want = [clamp(yaw, -FAR, FAR), clamp(pitch, -0.62, 0.72), cat.tilts ?? clamp(yaw * -0.05, -0.05, 0.05)]; if (fresh) turns.jump(want); else turns.update(step, want, { slack: walking ? 0.04 : 0.11, hurry: walking ? 1.5 : cat.hurry });
    // What it was doing with its head, its neck and its back eases out of it by itself, whenever that ends, and one scene takes its head over from the last one where it is.
    if (p.own > 0) { const flip = p.paw && here.paw === 1 ? -1 : 1, to = p.head.map((v, i) => (i === 1 ? v : v * flip)); if (act.name !== leads) { for (const i of [0, 1, 2]) left[i] = kept.own > 0.02 ? kept.head[i] - to[i] : 0; leads = act.name; } kept.head = to.map((v, i) => v + (left[i] *= Math.exp(-step * 9))); } else leads = "";
    const ease = (key, value, rate) => (kept[key] = value > kept[key] && key !== "lean" ? value : toward(kept[key], value, rate, step)), share = ease("own", p.own, 6); here.head = turns.now.map((v, i) => mix(v, kept.head[i], share)); const nod = p.nod.map((v, i) => (kept.nod[i] = toward(kept.nod[i], v + (i === 1 ? face.nod : 0), 40, step))), carried = { sink: ease("sink", p.sink, 5.5), lean: ease("lean", p.lean, 26), lash: ease("lash", p.lash, 4), nod };
    const lag = clamp(turns.swing * 0.10, -0.32, 0.32), run = me.speed > 3 ? 0.30 : 0; here.ears = ears.map((e, i) => e.update(step, p.ears[i] + face.ears + run + (cat.ears ?? 0) + (i ? -lag : lag))); here.fold = toward(here.fold, p.fold, 9, step);
    if (p.paw) { pawLast = p.paw; if (pawShare < 0.02) here.paw = cat.paw ?? 0; Object.assign(drop, { from: (pawShare = p.paw.share), t: 0 }); } else if (pawShare > 0) { drop.t += step; pawShare = drop.from * (1 - soft(drop.t / 0.34)); } here.play = { ...p, ...carried, paw: pawLast && pawShare > 0 ? { ...pawLast, share: pawShare } : null };
    move(Object.assign(here, { time: clock * quick, dt: step, moves: true, pace: doing === "walk" ? here.speed / SIZE : 0, body: (bent) => legs.stride(me, step, bent, { paw: swat.paws ? hand : null, rears: cat.rears?.rears ?? null }) })); coat.mouth(ease("jaw", Math.max(p.jaw, face.jaw), 14), ease("tongue", p.tongue, 22)); own.uUp.value.set(here.paw === 0 ? pawShare : 0, here.paw === 1 ? pawShare : 0); mesh.updateMatrixWorld();
    // Both eyes aim at the same place, as far as their lids let them, and the lids go down with them. A blink of its own comes as rarely as one of Cassie's.
    const fast = fresh ? 1 : 1 - Math.exp(-dt * 40); eyelids.update(dt, 1, saying.t < saying.long + 0.3); kept.shut = toward(kept.shut, face.shut, 24, dt); open = fresh ? p.lids : toward(open, p.lids, 14, step); const lid = [1, 1];
    for (const [i, e] of coat.eyes.entries()) { const u = e.material.uniforms; local.copy(aim).applyMatrix4(into.copy(e.matrixWorld).invert()); const across = Math.atan2(local.z, local.x) + u.uSide.value * 0.3007 * 0.85, up = Math.atan2(local.y, Math.hypot(local.x, local.z)); u.uGaze.value.x += (clamp(Math.sin(clamp(across, -1.2, 1.2)) * 0.86, -0.30, 0.30) - u.uGaze.value.x) * fast; u.uGaze.value.y += (clamp(Math.sin(up) * 0.86, -0.20, 0.17) - u.uGaze.value.y) * fast; lid[i] = Math.max(0, Math.min(open * (1 + Math.min(0, u.uGaze.value.y) * 0.7), eyelids.open[i], kept.shut)); } coat.shut(...lid);
    const room = rooms[roomOf(spot)]; here.lamp = fresh ? room.lamp : toward(here.lamp, room.lamp, 8, dt); here.screen = fresh ? room.screen : toward(here.screen, room.screen, 8, dt); own.uTime.value = time; light(spot, lit, here.lamp, here.screen, dt, own);
    const bright = own.uAir.value[0].y + 0.5 * own.uKeyTint.value[0].g, pupil = clamp(0.95 - bright * 0.42 + (cat.keen ? 0.35 : 0), 0.45, 0.86); here.pupil = fresh ? pupil : toward(here.pupil, pupil, 4, dt); for (const e of coat.eyes) e.material.uniforms.uWideOpen.value = here.pupil; const glint = coat.eyes[0].material.uniforms.uGlint, side = own.uKeyWay.value[0].x < 0 ? -1 : 1; glint.value = fresh ? side : toward(glint.value, side, 5, dt); fresh = false;
  }

  // Whether the camera can see anything of it: it is in the picture, and not wholly behind something. past: nothing counts as being in front of it, because a wall is thinned out just now.
  const LOOKS = [[0, 0.12], [0, 0.55], [0.28, 0.35], [-0.28, 0.35], [0.5, 0.3], [-0.5, 0.3]], eyeAt = v3(); function seen(camera, past) {
    const far = eyeAt.copy(camera.position).distanceTo(spot); if (far > GONE) return false; local.copy(spot).setY(spot.y + 0.25 * size).project(camera); const wide = (1.1 * size) / (Math.max(far, 0.2) * Math.tan((camera.fov * Math.PI) / 360)); if (far > 1.2 && (local.z >= 1 || Math.abs(local.y) > 1 + wide || Math.abs(local.x) > 1 + wide / camera.aspect)) return false; if (past || far < 2.2) return true;
    const dx = (spot.z - eyeAt.z) / far, dz = -(spot.x - eyeAt.x) / far; return LOOKS.some(([aside, up]) => solid.sees(eyeAt.x, eyeAt.y, eyeAt.z, spot.x + dx * aside * size * 1.3, spot.y + up * size, spot.z + dz * aside * size * 1.3));
  }
  // To be told after the camera stands. near: how many dots a metre is that is one metre away; hairs: how many of them this machine draws. Tells whether it is in the picture.
  // While the camera is inside it, as when it runs after Cassie, it is not drawn: one would see its coat from within.
  const inside = ({ position: { x, y, z } }) => cat.ends.some(([bx, by, bz, r]) => Math.hypot(x - bx, y - by, z - bz) < r + 0.06);
  const looksOn = (camera, past, dt) => { seenFor = seen(camera, past) ? 0.3 : seenFor - dt; return seenFor > 0 && !inside(camera); };
  function shows(renderer, camera, near, hairs, on) {
    cat.shown = mesh.visible = on; if (!on) { shade.hides(); return; } const far = Math.max(0.35, camera.position.distanceTo(middle)); faced.copy(camera.position).sub(middle).normalize(); coat.hair.uHighAtOne.value = near; coat.thin(clamp((1.9 * SIZE * size * near) / far / 1000, 0.05, 1) * FINE * Math.max(0.3, hairs));
    const wide = SIZE * size * (here.seated > 0.6 ? 1.5 : 2.1); let low = Infinity; for (const d of [0.26, 0, -0.22]) { const f = world.floor(me.at[0] + Math.cos(me.turn) * d, me.at[1] + 0.2, me.at[2] - Math.sin(me.turn) * d, 9); if (f !== null) low = Math.min(low, f * size); } shade.films(renderer, coat, wide, spot, size, low === Infinity ? spot.y : low); coat.comb(renderer, camera.position);
  }
  return Object.assign(cat, { update, looksOn, shows });
}
