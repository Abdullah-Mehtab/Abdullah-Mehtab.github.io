// ABOUTME: Cassie walks ahead of the visitor from room to room, settles where the next words are, and has a life of her own there until somebody pays her attention.
// ABOUTME: The page's scroll only says which seat she should be at. walk.js has her ways, travel.js takes her along them, gait.js moves her bones, look.js her eyes and head, acts.js has her scenes, lit.js her light, voice.js her meow.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { ALONG, BEDROOM, BETWEEN, EDGE, ROOF, STAIRS, STOREY, STREET, STUDY, TOP, YARD } from "./plan.js";
import { TAN, clamp, mix, soft } from "./way.js";
import { SKY } from "./shading.js";
import { unpacked } from "./house.js";
import { buildCoat } from "./coat.js";
import { growCoat } from "./grow.js";
import { mover } from "./gait.js";
import { lightAlong } from "./lit.js";
import { tread, walkway } from "./walk.js";
import { PUSHES, traveller } from "./travel.js";
import { headTurns, lids, spring } from "./look.js";
import { shadersOf, warm } from "./warm.js";
import { LEAD, SAYS, bat, greet, meow, quiet, sleep, smack, stalk, stroked, wash } from "./acts.js";
import { findVoice } from "./voice.js";

const SIZE = 0.38;                      // one measure of her poses, in metres: she sits 0.65 m tall, large for a young cat, so that she is seen from across the street
const MIDDLE = 0.65;                    // how high the middle of her body is when she stands, in that measure
const FAR = 1.42;                       // how far she can turn her head to one side
const ENOUGH = 5, FORGETS = 20;         // so many clicks on her in a row she answers, the next one she slaps away; after so many seconds without one she has forgotten
const LARGEST = 3.9;                     // so near to the camera she comes at most, in metres
const ARM = 0.66;                       // how far her paw gets from her shoulder, in her own measure
const UPWARDS = new THREE.Vector3(0, 1, 0);
// The share of her hairs that can be told apart from so many metres away, in a picture so many dots high.
const seenHairs = (high, distance) => clamp((1.9 * SIZE * high) / (2 * TAN * distance) / 1000, 0.05, 1);
const toward = (now, goal, rate, dt) => now + (goal - now) * (1 - Math.exp(-dt * rate));
const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
// Whose lamps she stands in. Outside, before the front, it is the light that falls out of the room behind her.
export const roomOf = ({ x, y }) => (y > TOP - 0.1 ? ROOF : Math.abs(x) > EDGE ? STREET : Math.abs(x) < YARD + 0.1 ? STAIRS : y > STOREY - 0.1 ? (x < 0 ? STUDY : BEDROOM) : ALONG[BETWEEN.filter((edge) => x > edge).length]);

// Her coat grows on a thread of its own (grow-aside.js), so that the page goes on moving and she is there sooner. The thread is started first and gets her file when that is there. A browser that has no such threads does it on the page's own, in small
// pieces. what: her table, her file and how many of her hairs, once they are known.
async function grown(what) {
  let aside = null, why = "there are no such threads"; try { aside = new Worker(new URL("./grow-aside.js", import.meta.url), { type: "module" }); } catch (problem) { why = problem; }
  const failed = aside && new Promise((tell) => { aside.onerror = (problem) => { problem.preventDefault(); why = problem.message || "the thread could not be started"; tell(null); }; }), answer = aside && new Promise((tell) => { aside.onmessage = ({ data }) => tell(data); });
  try { const { table, blob, share } = await what; aside?.postMessage({ table, blob, share }); const coat = aside && await Promise.race([answer, failed]); if (coat) return coat; console.warn("Cassie's coat grows on the page's own thread:", why); return await growCoat(table, blob, share); } finally { aside?.terminate(); }
}

// get: hands out a file of the house by its name (home.js). after: what the page's thread and the graphics card do before they turn to her. Her files and her coat do not wait for that. high: tells how many dots the picture is high at its sharpest.
export async function bringCat({ scene, shared, get, sounds, renderer, camera, slapped, redraw, after, high }) {
  const read = async (name) => JSON.parse(await (await get(name, true)).text()), named = read("cat.json"), hair = grown(Promise.all([named, get("cat.bin.gz", true).then(unpacked)]).then(([table, blob]) => ({ table, blob, share: seenHairs(high(), LARGEST) }))); hair.catch(() => {});          // whether that went well is asked when it is needed
  const [table, lamps] = await Promise.all([named, read("cat-light.json"), after]);
  const coat = buildCoat(table, { code: SKY, uniforms: Object.fromEntries(["uWindow", "uSkyHigh", "uSkyLow", "uSkyGlow", "uHorizon", "uTall"].map((name) => [name, shared[name]])) });
  await Promise.all([shadersOf(renderer, camera, coat.group, scene), coat.ready(renderer)]); coat.fill(await hair);
  const mesh = coat.group, own = coat.uniforms, move = mover(coat), light = lightAlong(lamps), line = walkway(), { seats } = line, head = coat.bones.at.head;
  mesh.scale.setScalar(SIZE); mesh.rotation.order = "YZX"; own.uCatSize.value = SIZE; mesh.visible = false; await warm(renderer, camera, mesh, scene); await coat.carry(renderer, camera); const needs = await coat.sample(renderer, redraw, high()); scene.add(mesh); const glass = coat.reflection(shared.uGlass);
  // The mirror can wait: she is not in the hall yet when the page opens.
  Promise.all([warm(renderer, camera, glass.group, scene), glass.ready(renderer)]).then(() => scene.add(glass.group)).catch((problem) => console.error("What the mirror shows of the cat could not be made ready:", problem));
  let voice = null; findVoice(sounds).then((found) => { voice = found; }).catch((problem) => console.error("Cassie's meows could not be loaded, so she stays silent:", problem));
  const { me: mine, move: travel, settle: sits } = traveller(line); let me = mine;

  const here = { long: 0, turn: seats.sky.turn, speed: 0, seated: 1, pose: "sit", side: 1, bend: 0, lean: 0, air: 0, airFore: 0, airHind: 0, leap: 1, through: 0, crouch: 0, hang: 0, size: SIZE, world: mesh.matrixWorld, onto: null, place: null, fresh: true, lamp: 1, screen: 1, pupil: 0.8, beat: 0, wag: 0, high: 0, head: [0, 0, 0], ears: [0, 0], fold: 0, paw: 0, raise: 0, aside: 0, hangs: 1, spin: 0, faces: 0, turnedOver: false, play: quiet() };
  const spot = new THREE.Vector3(), onto = new THREE.Matrix4(), middle = new THREE.Vector3(), hand = new THREE.Vector3(), aim = new THREE.Vector3(), pivot = new THREE.Vector3(), local = new THREE.Vector3(), into = new THREE.Matrix4();
  // Where a paw is put that comes down about there, and how high the floor is: the step of the stairs, or the floor she is on.
  const floorAt = (x, z) => (Math.abs(spot.x) < 3.15 && spot.y < STOREY + 0.05 && tread(x, z)) || [x, [0, STOREY, TOP].find((y) => Math.abs(spot.y - y) < 0.15) ?? spot.y];
  const turns = headTurns(), eyelids = lids(), ears = [spring(), spring()];
  // The scene she is in, and what has already happened since she sat down here.
  const scene_ = { name: "", t: 0, wait: 0, times: 1, hit: -1, paw: 0 }, visit = { seat: "", sat: 0, greeted: false, stroked: false }, glance = { until: 0, at: new THREE.Vector3(), you: true }; const kept = { own: 0, head: [0, 0, 0], nod: [0, 0, 0], sink: 0, lean: 0, lash: 0, jaw: 0, tongue: 0, shut: 1 }; const drop = { from: 0, t: 0 }; let side_ = 0, pawShare = 0, pawLast = null, open = 1, leads = ""; const left_ = [0, 0, 0];
  // She sits there already: the first moment, no movement wanted, or nobody saw her come.
  function settle(name) { const seat = seats[name]; Object.assign(here, { pose: seat.pose, side: seat.mirror ? -1 : 1, hangs: seat.hangs || 1, hang: seat.hang, bend: 0, lean: 0 }); }
  // She lies on one side or on the other, and changes over while she stands. Her head, her ears, her legs and her tail are then told the other way round, so that nobody sees it happen.
  function onSide(side) { if (side === here.side) return; here.side = side; turns.mirror(); for (const i of [0, 2]) { kept.head[i] *= -1; kept.nod[i] *= -1; left_[i] *= -1; } ears.reverse(); here.bend *= -1; side_ *= -1; here.paw = 1 - here.paw; here.beat = (here.beat + 0.5) % 1; here.wag += Math.PI; here.turnedOver = true; }
  let first = true, fresh = true, fur = 0;
  const begin = (name, more = {}) => { if (name === "greet") voice?.ready(); return Object.assign(scene_, { name, t: 0, hit: -1, said: false, winked: false, long: 0 }, more); }, finish = (wait) => { scene_.name = ""; scene_.wait = wait; };
  const angles = (at) => { local.copy(at).sub(middle); return [wrap((Math.atan2(-local.z, local.x) - here.turn) * here.side - here.faces), Math.atan2(local.y, Math.hypot(local.x, local.z))]; };

  // What she is saying, which goes on to its end whatever else she does. heard: the rooms where somebody has heard her say hello; there she only winks from then on, or she would be a nuisance.
  const saying = { t: 9, long: 0 }, heard = new Set();
  function say(name) { local.copy(middle).project(camera); const { long, aloud } = voice ? voice.say(LEAD, local.x) : { long: 0.46, aloud: false }; if (aloud) heard.add(name); return Object.assign(saying, { t: 0, long }).long; }
  // Somebody clicks her or writes her name: she answers at once, whatever she is at, and looks up from it unless that hand is playing with her. poked: it was a click.
  const temper = { pokes: 0, last: -99, sulks: -99 };
  function call(poked = false) {
    if (!here.moves || saying.t < saying.long + 0.2 || scene_.name === "smack") return;
    if (poked) { temper.pokes = here.time - temper.last > FORGETS ? 1 : temper.pokes + 1; temper.last = here.time; if (temper.pokes > ENOUGH && here.seated === 1) { begin("smack", { at: null }); return; } }
    const long = say(visit.seat); if (here.seated === 1 && scene_.name !== "stroked" && scene_.name !== "bat") { visit.greeted = true; begin("greet", { t: SAYS, long, said: true }); }
  }
  // Where the pointer is for her paw. How deep in the house it is nobody can say: it is taken a hand's breadth or more in front of her, where one of her paws reaches it best. Out of reach, she gets as near to it as she can.
  const shoulders = [coat.bones.at.armL, coat.bones.at.armR], place = new THREE.Vector3();
  function aimPaw(s, reach) {
    let best = null; for (const [paw, bone] of shoulders.entries()) { if (s.at && paw !== s.paw) continue; place.setFromMatrixPosition(coat.bones.world[bone]); for (let deep = 0.12; deep < 0.5; deep += 0.04) { reach(middle.z + deep, local); mesh.worldToLocal(local); const far = local.distanceTo(place), off = Math.abs(far - 0.52); if (!best || off < best.off) best = { off, far, paw, x: local.x, y: local.y, z: local.z, from: [place.x, place.y, place.z] }; } }
    const side = best.paw ? -1 : 1, near = Math.min(1, ARM / best.far), [sx, sy, sz] = best.from; Object.assign(s, { paw: best.paw, at: { x: sx + (best.x - sx) * near, y: Math.max(0.10, sy + (best.y - sy) * near), out: side * (sz + (best.z - sz) * near) }, from: { x: sx, y: sy, out: side * sz } });
    // She swings from the side of the window where her paw is seen against the room: from her own side when she faces you, from ahead of her nose when she does not. The slap goes the other way, and the pointer with it.
    place.set(1, 0, 0).transformDirection(into.copy(mesh.matrixWorld).invert()); const long = Math.hypot(place.x, place.z) || 1, way = [place.x / long, (side * place.z) / long], turned = way[0] * 0.8 + way[1] < 0 ? -1 : 1; s.wind = way.map((v) => v * turned); s.across = -turned;
  }
  // Whether the pointer is on her: near her head, her chest or her hips, as deep in the house as each of them is.
  const TOUCH = [[head, 0.17], [coat.bones.at.chest, 0.17], [coat.bones.at.root, 0.19]];
  const part = new THREE.Vector3(), finger = new THREE.Vector3(), under = (reach) => mesh.visible && TOUCH.some(([bone, far]) => { part.setFromMatrixPosition(coat.bones.world[bone]).applyMatrix4(mesh.matrixWorld); reach(part.z, finger); return Math.hypot(finger.x - part.x, finger.y - part.y) < far; });

  // What she looks at, as a place in the house: where she walks, the pointer while it moves, what goes on in the room, what her seat is about, or you.
  function choose(name, seat, { time, now, moves, pointer, reach, watch }, walking) {
    // The last steps to where somebody waits for her she has her eyes on them already, as far as her neck lets her. Before a jump she has them on where she will land.
    if (walking && seat.greets && me.doing === "walk" && me.left < 0.9 && Math.abs(angles(camera.position)[0]) < 1.25) { aim.copy(camera.position); return; }
    if (walking) { aim.set(...me.ahead); if (me.doing === "walk" || me.doing === "rise") aim.y += 0.55 * MIDDLE; return; }
    // What pokes her, even behind her back, and where it flies.
    if (scene_.name === "smack" && pointer.here) { reach(middle.z + 0.3, aim); return; }
    if (scene_.name === "greet") { aim.copy(camera.position); return; } if (scene_.name === "bat" && scene_.own) { aim.set(...seat.pats); return; }
    if (moves && pointer.here && now - pointer.moved < 2200 && scene_.name !== "sleep") { reach(middle.z + 0.5, aim); if (Math.abs(angles(aim)[0]) < FAR + 0.2) return; }
    const seen = moves ? watch(name) : null; if (seen) { aim.copy(seen); return; } if (!moves) { aim.copy(seat.sees ? middle.set(...seat.sees) : camera.position); return; }
    // Arrived, she looks at you first. Left alone, her eyes rest on one thing after another, and on you most of the time.
    if (time > glance.until) { glance.you = !glance.you || Math.random() < 0.35; glance.until = time + (glance.you ? 3 + 2.5 * Math.random() : 1.2 + 1.6 * Math.random()); const a = here.turn + (Math.random() - 0.5) * 1.9; glance.at.set(middle.x + 3 * Math.cos(a), middle.y - 0.3 + 0.9 * Math.random(), middle.z - 3 * Math.sin(a)); if (seat.sees && !glance.you) glance.at.set(...seat.sees); }
    aim.copy(glance.you ? camera.position : glance.at);
  }

  // Where her paw goes when it strikes at the pointer: as near to it as her leg reaches, in front of her and on that paw's side.
  function within(s, dt) {
    const side = s.paw ? -1 : 1, up = local.y - 0.98, out = clamp(side * local.z - 0.11, -0.14, 0.9), ahead = Math.max(local.x - 0.14, 0.22, Math.abs(out) * 0.8), far = Math.min(1, 0.70 / Math.hypot(ahead, up, out)); const to = { x: 0.14 + ahead * far, y: clamp(0.98 + up * far, 0.10, 0.92), out: 0.11 + out * far }; for (const n of ["x", "y", "out"]) s.at[n] = toward(s.at[n], to[n], 16, dt);
  }

  // Which scene she plays, and how far it has got. An open hand on her head comes before everything; a pointer that plays in front of her before what she was doing.
  function perform(name, seat, { dt, time, now, moves, pointer, reach, walking }) {
    if (!moves) { scene_.name = ""; return seat.act === "sleep" ? sleep(9, angles(camera.position)[0]) : quiet(); }
    if (here.seated < 1 || walking || visit.seat !== name) { Object.assign(glance, { you: true, until: time + 2.4 }); Object.assign(visit, { seat: name, sat: 0, greeted: false, stroked: false }); finish(0.6); return quiet(); }
    visit.sat += dt; scene_.t += dt; if (!scene_.name) scene_.wait -= dt; const since = pointer.here ? now - pointer.moved : 1e9; let near = 9, before = false;
    // The pointer is as deep in the house as she is; when she faces you it plays on the glass between you, and there it is in front of her on either side.
    if (pointer.here) { reach(middle.z + 0.32 * Math.max(0, -Math.sin(here.turn)), local); mesh.worldToLocal(local); before = local.x > 0.25 && Math.hypot(local.x, local.z) < 1.7 && local.y > -0.1 && local.y < 1.75; reach(middle.z, hand); near = Math.hypot(hand.x - middle.x, hand.y - middle.y); }
    if (scene_.name === "smack") {
      if (!scene_.said) aimPaw(scene_, reach); const p = smack(scene_.t, scene_.at, scene_.from, scene_.wind); if (p.hit && !scene_.said) { scene_.said = true; temper.sulks = time + 4.5; slapped(0.95 * scene_.across, 0.3); }
      if (p.done && !scene_.winked) { scene_.winked = true; eyelids.play("slow"); } if (p.over) { Object.assign(glance, { you: true, until: time + 2 }); finish(1.6); } return p;
    }
    // A hand on her, her head or her back. It has to move to begin with, or she would be stroked by a mouse that lies there while the page is scrolled under it; once she is, it may rest.
    if (pointer.here && time > temper.sulks && since < (scene_.name === "stroked" ? 30000 : 1600) && under(reach)) { if (scene_.name !== "stroked") { begin("stroked", { yaw: here.head[0] }); voice?.willPurr(); } const onHead = near < 0.22 ? 1 : 0; visit.stroked = true; side_ = toward(side_, (hand.x - middle.x) * 3.2 * here.side * onHead, 9, dt); return stroked(scene_.t, { side: side_, up: (hand.y - middle.y) * 3 * onHead }, scene_.yaw); } side_ = 0;
    if (scene_.name === "stroked") { finish(0.9); if (open < 0.1) eyelids.play("after"); visit.greeted = Math.random() < 0.45; }
    // A paw that is still up from what she was doing goes down first.
    const plays = before && since < 900 && here.pose === "sit"; if (plays && scene_.name !== "bat" && pawShare > 0.03) { finish(0); return quiet(); }
    if (plays && scene_.name !== "bat" && (scene_.name || scene_.wait < 0.45)) begin("bat", { times: 1 + Math.floor(Math.random() * 3), at: { x: 0.45, y: 0.4, out: 0.1 }, own: false, paw: local.z > 0 ? 0 : 1 });
    if (scene_.name === "bat") { if (!scene_.own) within(scene_, dt); const p = bat(scene_.t, scene_.at, scene_.times); if (p.hit !== scene_.hit && p.hit >= 0 && scene_.own) shared.uCatPat.value.set(...seat.pats, time); scene_.hit = p.hit; if (p.over) { if (scene_.own) Object.assign(glance, { you: true, until: time + 2.6 }); finish(scene_.own ? 3.4 + 2 * Math.random() : 0.35 + 0.7 * Math.random()); } return p; }
    if (scene_.name === "sleep") { if (since > 500) return sleep(scene_.t, scene_.yaw); finish(0.5); ears[0].set(-0.35); }
    if (since < 1400) { if (scene_.name === "wash" || scene_.name === "stalk") finish(1.6); if (!scene_.name) { scene_.wait = Math.max(scene_.wait, 0.4); return quiet(); } }
    if (!scene_.name && scene_.wait <= 0) {
      if (seat.act === "sleep") begin("sleep", { yaw: angles(camera.position)[0] }); else if (!visit.greeted && seat.greets) { visit.greeted = true; begin("greet", { said: heard.has(name) }); }
      else if (seat.act === "wash") begin("wash"); else if (seat.act === "stalk") begin("stalk"); else if (seat.act === "pat") { local.set(...seat.pats); mesh.worldToLocal(local); begin("bat", { times: 2 + Math.floor(Math.random() * 2), at: { x: local.x, y: local.y + 0.05, out: Math.abs(local.z) }, own: true, paw: local.z > 0 ? 0 : 1 }); } else if (seat.greets && visit.sat > 14) { visit.sat = 0; begin("greet", { said: heard.has(name) }); }
    }
    if (scene_.name === "greet") { if (!scene_.said && scene_.t >= SAYS) Object.assign(scene_, { said: true, long: say(name) }); const p = greet(scene_.t, scene_.long); if (p.wink && !scene_.winked) { scene_.winked = true; eyelids.play("wink", here.side * Math.cos(here.turn) > 0 ? 1 : 2); } if (p.over) finish(1.6); return p; }
    if (scene_.name === "wash") { const p = wash(scene_.t); if (p.over) finish(1.2 + 1.5 * Math.random()); return p; } if (scene_.name === "stalk") return stalk(scene_.t); return quiet();
  }

  // What she does with herself under somebody's hands: a nap, and a wash when she is left alone for long.
  function played(r, { dt, moves, walking }) {
    const own = r.act(); if (own) { if (scene_.name !== "drink") begin("drink"); if (own.purr) voice?.willPurr(); return own; } if (scene_.name === "drink") finish(3);
    if (!moves) return quiet(); scene_.t += dt; if (!scene_.name) scene_.wait -= dt;
    if (scene_.name === "bat") finish(0.4); if (r.naps && here.seated > 0.98) { if (scene_.name !== "sleep") { begin("sleep", { yaw: 0 }); voice?.willPurr(); } const p = sleep(scene_.t, scene_.yaw); p.purr = 0.8 * soft((scene_.t - 1.6) / 1.5); return p; } if (scene_.name === "sleep") { finish(1.2); ears[0].set(-0.35); }
    if (walking || here.seated < 1) { if (scene_.name) finish(3); scene_.wait = Math.max(scene_.wait, 5); return quiet(); } if (!scene_.name && scene_.wait <= 0 && here.pose === "sit") begin("wash"); if (scene_.name === "wash") { const p = wash(scene_.t); if (p.over) finish(9 + 6 * Math.random()); return p; } return quiet();
  }

  // unseen: tells of a place how well it is hidden from the visitor.
  // roam: somebody plays her (play.js). It says where she is, how she goes and how her bones lie, what she looks at and what light falls on her.
  function update({ dt, time, now, w, moves, pointer, reach, rooms, watch, hairs, unseen, high: dots, roam = null }) {
    if (thick) { coat.fill(thick); thick = null; thicker = false; }
    const name = roam ? "roam" : w.going > 0.12 && w.next ? w.next.name : w.here.name, seat = roam ? roam.seat : seats[name]; if (!seat) return; if (me !== (roam ? roam.me : mine)) { me = roam ? roam.me : mine; fresh = true; finish(0.6); } const { turn } = me; if (roam) roam.move(dt); else travel(dt, name, { still: first || !moves, busy: pawShare > 0.02 || kept.lean > 0.01, hidden: unseen }); if (!roam && (first || !moves || (me.skipped && me.seated === 1))) settle(name); fresh = first || fresh || me.skipped; first = false;
    const walking = me.doing !== "rest" && me.doing !== "land", turned = wrap(me.turn - turn), turning = dt > 0 && !fresh ? turned / dt : 0, { doing, jump } = me; Object.assign(here, { long: me.light, turn: me.turn, speed: me.speed, seated: me.seated, crouch: me.crouch, turning, fresh, place: spot }); spot.set(...me.at);
    if (moves && !fresh) turns.shift(-turned * here.side); here.bend = toward(here.bend, clamp(turning * 0.10, -0.5, 0.5) * here.side, 9, dt); const down = !walking && me.seated > 0; if (here.seated === 0) { here.pose = seat.pose; onSide(seat.mirror ? -1 : 1); here.hangs = seat.hangs || 1; } here.faces = (coat.bones.poses[here.pose].faces ?? 0) * soft(here.seated); here.hang = toward(here.hang, seat.hang && down ? 1 : 0, 5, dt);
    // In the air. Her forelegs leave the ground first and are the first to touch it again, her hind legs push her off and come down after them.
    const flies = !roam && doing === "fly", left = flies ? jump.long + PUSHES / 2 - me.t : 0; here.airFore = flies ? soft(me.t / 0.06) * soft(left / 0.07) : 0; here.airHind = flies ? soft((me.t - PUSHES * 0.8) / 0.06) : soft(1 - me.landed / 0.07); here.air = flies ? soft(me.t / 0.10) * soft(left / 0.06) : 0;
    if (roam) here.airHind = 0; if (jump && !roam) { here.leap = jump.rise; here.through = flies ? me.k : 1; onto.makeRotationY(jump.turn).scale(local.set(SIZE, SIZE, SIZE * here.side)).setPosition(...jump.to); } here.onto = !roam && (flies || me.landed < 0.1) ? onto : null;
    // Her nose goes up and down with the stairs and with the arc she flies, and a little before it, when she gathers herself.
    let lean = 0; if (flies) { const up = (jump.rise + 4 * jump.lift * (1 - 2 * me.k)) / jump.long; lean = clamp(Math.atan2(up, Math.max(jump.flat / jump.long, 1.4)) * 0.8, jump.rise > 0 ? -0.28 : -0.62, 1.0); } else if (doing === "gather" && !roam) lean = jump.rise > 0 ? 0.20 * clamp(jump.rise * 1.4) * soft(me.t / 0.2) : -0.24 * soft(me.t / 0.2); else if (doing === "walk" && me.landed > 0.12 && !roam) lean = me.slope * 0.85; here.lean = fresh ? lean : toward(here.lean, lean, flies ? 16 : me.landed < 0.3 ? 20 : 10, dt);
    mesh.scale.z = SIZE * here.side; mesh.rotation.set(0, here.turn, here.lean); pivot.set(0, MIDDLE * SIZE * here.air, 0); mesh.position.copy(spot).add(pivot).sub(pivot.applyEuler(mesh.rotation)); mesh.updateMatrixWorld();

    // The scene, and where she looks meanwhile. The eyes are there first; what they cannot reach the head goes after, in one turn.
    middle.setFromMatrixPosition(coat.bones.world[head]).applyMatrix4(mesh.matrixWorld).addScaledVector(UPWARDS, 0.10 * SIZE); const p = roam ? played(roam, { dt, moves, walking }) : perform(name, seat, { dt, time, now, moves, pointer, reach, walking }); here.play = p; saying.t = moves ? saying.t + dt : 9; const face = meow(saying.t, saying.long); if (voice) { local.copy(middle).project(camera); voice.purr(p.purr || 0, local.x); }
    if (roam) roam.eyes(middle, aim, walking); else choose(name, seat, { time, now, moves, pointer, reach, watch }, walking); const [yaw, pitch] = angles(aim), want = [clamp(yaw, -FAR, FAR), clamp(pitch - here.lean * 0.8, -0.62, 0.72), clamp(yaw * -0.05, -0.05, 0.05)];
    // Something that stops close to her makes her wonder, with her head to one side.
    if (moves && pointer.here && !walking && !scene_.name && now - pointer.moved > 450 && now - pointer.moved < 2200 && hand.distanceTo(middle) < 1.5) want[2] = visit.sat % 9 < 4.5 ? 0.30 : -0.26;
    if (fresh || !moves) turns.jump(want); else turns.update(dt, want, { slack: walking ? 0.04 : 0.11, hurry: walking ? 1.5 : scene_.name === "bat" || scene_.name === "smack" ? 1.7 : 1 });
    // A scene may end anywhere, when a pointer comes near or she has to go. What she was doing with her head, her neck and her back then eases out of it by itself.
    // And one that takes over while her head is still on its way from the last takes it from where it is.
    if (p.own > 0) { const flip = p.paw && here.paw === 1 ? -1 : 1, to = p.head.map((v, i) => (i === 1 ? v : v * flip)); if (scene_.name !== leads) { for (const i of [0, 1, 2]) left_[i] = kept.own > 0.02 ? kept.head[i] - to[i] : 0; leads = scene_.name; } kept.head = to.map((v, i) => v + (left_[i] *= moves ? Math.exp(-dt * 9) : 0)); } else leads = "";
    const ease = (name, value, rate) => { kept[name] = !moves ? value : value > kept[name] && name !== "lean" ? value : toward(kept[name], value, rate, dt); return kept[name]; };
    const share_ = ease("own", p.own, 6); here.head = turns.now.map((v, i) => mix(v, kept.head[i], share_)); const nod = p.nod.map((v, i) => (kept.nod[i] = moves ? toward(kept.nod[i], v + (i === 1 ? face.nod : 0), 40, dt) : v)), carried = { sink: ease("sink", p.sink, 5.5), lean: ease("lean", p.lean, 26), lash: ease("lash", p.lash, 4), nod };
    // Her ears turn a moment after her head, and lie back a little while it moves.
    const lag = clamp(turns.swing * 0.10, -0.32, 0.32), run = here.speed > 3 ? 0.30 : 0; here.ears = ears.map((e, i) => (moves ? e.update(dt, p.ears[i] + face.ears + run + (i ? -lag : lag)) : (e.set(p.ears[i]), p.ears[i]))); here.fold = moves ? toward(here.fold, p.fold, 9, dt) : p.fold;
    // A paw that is called back goes home by the way it came.
    if (p.paw) { pawLast = p.paw; if (pawShare < 0.02) here.paw = scene_.name === "bat" || scene_.name === "smack" ? scene_.paw : Math.cos(here.turn) * here.side > 0 ? 0 : 1; } if (p.paw || !moves) Object.assign(drop, { from: (pawShare = p.paw && moves ? p.paw.share : 0), t: 0 }); else if (pawShare > 0) { drop.t += dt; pawShare = drop.from * (1 - soft(drop.t / 0.34)); } here.play = { ...p, ...carried, paw: pawLast && pawShare > 0 ? { ...pawLast, share: pawShare } : null };
    // Her tail stands straight up when she comes to somebody she knows, and where there is no room for it behind her.
    const known = roam ? roam.proud : ((seat.greets || seat.close) && me.left < 1.6) || (walking && me.gone < 0.5 && (seats[me.seat].greets || seats[me.seat].close)); here.raise = moves ? toward(here.raise, known && here.seated < 0.9 && !flies && doing !== "gather" ? 1 : 0, here.seated > 0 || flies ? 3 : 6, dt) : 0; here.aside = moves ? toward(here.aside, seat.close && down && here.raise > 0.3 ? 1 : 0, 6, dt) : 0;
    move(Object.assign(here, { floorAt, time, dt, moves, pace: doing === "walk" ? here.speed / SIZE : 0, body: roam ? roam.body : null })); coat.mouth(ease("jaw", Math.max(p.jaw, face.jaw), 14), ease("tongue", p.tongue, 22)); own.uUp.value.set(here.paw === 0 ? pawShare : 0, here.paw === 1 ? pawShare : 0);

    // Both eyes aim at the same place, as far as their lids let them.
    mesh.updateMatrixWorld(); const quick = fresh || !moves || here.turnedOver ? 1 : 1 - Math.exp(-dt * 40); here.turnedOver = false; eyelids.update(moves ? dt : 0, 1, scene_.name === "greet" || saying.t < saying.long + 0.3 || (scene_.name === "smack" && !scene_.winked)); kept.shut = moves ? toward(kept.shut, face.shut, 24, dt) : 1;
    // Eyes that are shut when she is called stay shut until she has said it.
    if (!moves || p.lids < open || saying.t > saying.long) open = moves ? toward(open, p.lids, 14, dt) : p.lids;
    const lid = [1, 1]; for (const [i, e] of coat.eyes.entries()) {
      const u = e.material.uniforms; local.copy(aim).applyMatrix4(into.copy(e.matrixWorld).invert()); const across = Math.atan2(local.z, local.x) + u.uSide.value * table.eyeTurn * 0.85, up = Math.atan2(local.y, Math.hypot(local.x, local.z)); u.uGaze.value.x += (clamp(Math.sin(clamp(across, -1.2, 1.2)) * 0.86, -0.30, 0.30) - u.uGaze.value.x) * quick; u.uGaze.value.y += (clamp(Math.sin(up) * 0.86, -0.20, 0.17) - u.uGaze.value.y) * quick;
      // Her upper lid goes down with her eye.
      lid[i] = Math.max(0, Math.min(open * (1 + Math.min(0, u.uGaze.value.y) * 0.7), eyelids.open[i], kept.shut));
    } coat.shut(...lid);

    const room = roomOf(spot); here.lamp = fresh ? rooms[room].lamp : toward(here.lamp, rooms[room].lamp, 8, dt); here.screen = fresh ? rooms[room].screen : toward(here.screen, rooms[room].screen, 8, dt); own.uGone.value = rooms[room].gone; own.uTime.value = time; (roam ? roam.light : light)(roam ? spot : here.long, shared, here.lamp, here.screen, dt, own); fresh = false;
    // Large pupils, larger in the dark and when something is worth it.
    const bright = own.uAir.value[0].y + 0.5 * own.uKeyTint.value[0].g, keen = scene_.name === "stalk" || scene_.name === "bat" ? 0.35 : 0, pupil = clamp(0.95 - bright * 0.42 + keen, 0.45, 1); here.pupil = moves ? toward(here.pupil, pupil, 4, dt) : pupil; for (const e of coat.eyes) e.material.uniforms.uWideOpen.value = here.pupil; const lit = coat.eyes[0].material.uniforms.uGlint, side = own.uKeyWay.value[0].x < 0 ? -1 : 1; lit.value = moves ? toward(lit.value, side, 5, dt) : side;

    // Only what is in the window is drawn, with as many hairs as can be told apart from there.
    const distance = roam ? Math.max(0.6, camera.position.distanceTo(spot)) * roam.lens : Math.max(camera.position.z - spot.z, 0.3), half = TAN * distance, near = dots / (2 * TAN); local.copy(spot).addScaledVector(UPWARDS, SIZE).project(camera); mesh.visible = roam ? roam.shown : own.uGone.value < 0.995 && Math.abs(local.x) < 1 + 0.9 / (half * camera.aspect) && Math.abs(local.y) < 1 + 0.9 / half; shared.uCatSpot.value.w = 0; glass.show(mesh.visible && own.uGone.value < 0.01 && Math.hypot(spot.x - shared.uGlass.value.x, spot.y - shared.uGlass.value.y + 0.6) < 1.7 && spot.z < -1.9); if (!mesh.visible) return;
    coat.hair.uHighAtOne.value = roam ? near / roam.lens : near; fur = Math.min(1, LARGEST / distance); coat.thin(seenHairs(dots, distance) * hairs); const most = seenHairs(high(), roam ? 1.9 : LARGEST); if (!thicker && most * hairs > coat.most * 1.05) thicken(most); deep = roam ? 0.55 : undefined; films();
  }
  // The small pictures she is drawn from, her shade and her hairs as they are combed. They are made anew for every picture of the page, and for a graphics card that has lost them. deep: how far under her the one from below begins.
  let deep; const films = () => { coat.cast(renderer, SIZE * (here.seated > 0.6 ? 1.5 : 2.1), spot, shared, deep); coat.comb(renderer, camera.position); };
  // No more hairs have grown than the window could show when she came, which is less than half of them on most screens. When it can show more now, the others grow too. She puts them on in the next picture in which she moves (update): in a game that is paused she would stand there without any.
  let thicker = false, thick = null; function thicken(share) { thicker = true; grown(get("cat.bin.gz").then(unpacked).then((blob) => ({ table, blob, share }))).then((more) => { thick = more; }).catch((problem) => console.error("Cassie's coat could not get any thicker:", problem)); }
  // needs: how long this machine took for the sample of her coat. fur: how many hairs are drawn, of those there would be if she were as large as she ever gets.
  // hush: for a page that goes to rest. What turns her purr down is told in every picture, and there are none any more. wakes: for a graphics card that has lost her.
  return { wakes: () => Promise.all([coat.ready(renderer), glass.ready(renderer)]).then(() => { if (mesh.visible) films(); }), meows: () => { if (saying.t > saying.long + 0.2) say("roam"); }, voices: () => voice?.ready(), hush: () => voice?.purr(0, 0), sits, get spot() { return spot; }, get middle() { return middle; }, update, call, under, needs, get fur() { return mesh.visible ? fur : 0; }, here, me, paws: move.paws, seats, mesh, own, coat, line, scene: scene_, visit, begin, saying, temper };
}
