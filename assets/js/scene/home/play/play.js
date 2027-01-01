// ABOUTME: "Play as Cassie": whoever wants to takes over the cat and walks about the house, its yard, its roofs and the street before it with her, knocks things off tables, naps, and opens a page by walking up to what stands for it.
// ABOUTME: Nothing of it is loaded before somebody asks for it (handover.js). The page keeps its place meanwhile and goes on in the room she is in.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { bringCity, fetched, treeOf } from "./city.js";
import { wholeHouse } from "./whole.js";
import { solidOf } from "./solid.js";
import { JUMPS, looksDown } from "./leap.js";
import { BOWS, roamer } from "./roam.js";
import { strider } from "./stride.js";
import { swatter } from "./swat.js";
import { follower, LENS, wider } from "./eye.js";
import { looseThings } from "./things.js";
import { answering } from "./answers.js";
import { hungWashing } from "./cloth.js";
import { waters } from "./water.js";
import { drinker } from "./drink.js";
import { presser } from "./press.js";
import { reacher } from "./reach.js";
import { pawPrints } from "./prints.js";
import { chalkPaws } from "./chalk.js";
import { scratcher } from "./scratch.js";
import { swinging } from "./swings.js";
import { relit } from "./relit.js";
import { spilledEarth, spilledSugar } from "./spills.js";
import { toppler } from "./topple.js";
import { addPoses } from "./poses.js";
import { PERCHES, carried, lolls, looking, ridden } from "./perches.js";
import { lampOverHer } from "./shadow.js";
import { clatter } from "./clatter.js";
import { passing } from "./passing.js";
import { streetSounds } from "./street-sounds.js";
import { pigeons } from "./birds.js";
import { holesIn } from "./holes.js";
import { buildMouse } from "./mouse.js";
import { hunter } from "./hunt.js";
import { shadersOf } from "../warm.js";
import { lightAlong } from "../lit.js";
import { SIGNS } from "../voice.js";
import { roomOf } from "../cat.js";
import { KEPT } from "../handover.js";
import { lightAround, roomAt } from "./probes.js";
import { PLACE, BEDROOM, GARAGE, HALL, KITCHEN, STUDY, WORKSHOP } from "../plan.js";
import { TAN, clamp, mix, soft, wrap } from "../way.js";

const FLIES = 1.5, AHEAD = Math.PI / 2, SIZE = 0.38, SEES = 1200;          // the camera needs so many seconds to her; the way the page looks, as an angle; one measure of her poses, in metres (cat.js); how far one sees
// Out of doors the sky takes up half the picture. By day it is bluer there than behind the page's words, and the air over the roofs is warm; the first three are written to the screen as they are.
const DAYLIGHT = { uSkyHigh: [0.42, 0.62, 0.88], uSkyLow: [0.95, 0.89, 0.80], uSkyGlow: [0.05, 0.03, 0], uSunTint: [1.52, 1.30, 1.02] };
const put = (room, x, y, z) => [PLACE[room][0] + x, PLACE[room][1] + y, z];
// What she can do and where. at: what the words stand on. from: the place she has to be near, if that is another one; near: so close, in metres. href: the page it opens. stop: the part of this page it leads to. spot: where she lies down, turn: the way she faces there.
const PLACES = [
  // On the desk beside the old PC. Its screen answers whoever writes.
  { says: "Type something", at: put(BEDROOM, -0.74, 0.80, -3.06), from: put(BEDROOM, -0.45, 0.8, -3.2), near: 0.6, over: PLACE[BEDROOM][1] + 0.6, types: "cat", lifts: 0.66 },
  { says: "Read my CV", at: put(STUDY, 1.12, 1.88, -3.72), from: put(STUDY, 0.7, 0, -2.4), near: 1.7, href: "cv.html" }, { says: "Open the Kali Box", at: put(BEDROOM, -0.92, 1.05, -2.9), near: 1.35, href: "kali/", lifts: 0.40 },
  { says: "See my projects", at: put(WORKSHOP, -1.62, 1.30, -3.4), near: 1.25, href: "projects.html" }, { says: "Read the list", at: put(KITCHEN, 1.62, 1.15, -3.0), near: 1.7, href: "todo.html" },
  { says: "Start driving", at: put(GARAGE, -0.1, 0.62, 1.2), near: 1.5, href: "play/", lifts: 0.12 }, { says: "Sign the guest book", at: put(HALL, 0.05, 1.12, -1.5), near: 1.25, stop: "hall" }, { says: "Write to me", at: put(HALL, 3.35, 1.35, 0.35), near: 1.3, stop: "street" },
  // In the workshop there is something from each of the films: the little computer, the rack, the sheet with the line through its points, and the train that goes round under the ceiling.
  { says: "Cyber Sentinel", at: put(WORKSHOP, -1.05, 1.14, -3.24), near: 1.2, href: "chapters/cyber-sentinel.html" }, { says: "Offensive Security Home Lab", at: put(WORKSHOP, 1.92, 1.15, -3.1), near: 1.25, href: "chapters/offensive-security-home-lab.html" },
  { says: "Linear Regression in Assembly", at: put(WORKSHOP, 1.02, 1.78, -3.75), from: put(WORKSHOP, 0.95, 0, -3.0), near: 1.3, href: "chapters/linear-regression.html" }, { says: "Expression Parser", at: put(WORKSHOP, 0, 2.25, -3.6), rides: "train", near: 2.1, href: "chapters/expression-parser.html" }
];
const NAPS = [
  { says: "Nap", spot: put(BEDROOM, 1.55, 0.56, -1.9), turn: 2.2, pose: "flop", near: 1.5 }, { says: "Nap", spot: [1.75, 0.42, -1.3], turn: 0.4, pose: "flop", near: 1.4 }, { says: "Nap", spot: put(GARAGE, 0.10, 0.72, 0.05), turn: 0.3, pose: "flop", near: 1.1 }, { says: "Nap", spot: put(BEDROOM, -0.92, 1.27, -3.25), turn: 0.2, pose: "lie", near: 0.7 }          // the beds out of doors are marked where they stand (pieces.py, nap)
];
// Which part of the page goes on when she is given back, by the room she is in.
const STOP_OF = { 1: "garage", 2: "kitchen", 3: "stairs", 4: "workshop", 5: "hall", 12: "study", 13: "stairs", 14: "bedroom", 19: "stairs", 80: "house", 90: "street", 91: "street", 95: "street" };
// Where something sounds that has no mark in the shapes: crickets in two corners of the yard, and roofs on all sides for the sparrows.
const SOUNDS = { cricket: [[11.4, 0.1, -16.6], [-1.0, 0.3, -16.5]], sparrow: [[-14.5, 10.6, 12.6], [5, 10.6, 12.6], [-14, 10.1, -8], [2, 6.5, -17.6], [20.4, 10.1, -5]] };
const KEY = { tones: [2100], rings: 0.03, knock: 0.9, loud: 0.35 }, LIST = -4.18;          // a key of the old PC as it sounds; where the paper that hangs from the fridge has its middle, from left to right
// The three letters that do something go by what is written on the key, those for walking by where it is: on a French keyboard M lies beside L.
const SAYS = { e: "KeyE", f: "KeyF", m: "KeyM" }, codeOf = ({ key, code }) => (code in KEYS ? code : SAYS[key?.toLowerCase()] ?? code);
const KEYS = { KeyW: [1, 0], ArrowUp: [1, 0], KeyS: [-1, 0], ArrowDown: [-1, 0], KeyD: [0, 1], ArrowRight: [0, 1], KeyA: [0, -1], ArrowLeft: [0, -1] };
const make = (what, props = {}, ...inside) => { const e = Object.assign(document.createElement(what), props); e.append(...inside); return e; };
// "Click or F" as the caps of two keys.
const keycaps = (keys) => keys.split(" or ").flatMap((key, i) => [...(i ? [" or "] : []), make("kbd", { textContent: key })]);

// Where she would land.
function landingRing() { const mesh = new THREE.Mesh(new THREE.RingGeometry(0.060, 0.082, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffd59a", transparent: true, opacity: 0, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); mesh.renderOrder = 5; return mesh; }

// What has arrived stays for the next click when something else has not: the two sets with their light are most of what there is to fetch. clears: what a set that could not be finished has to take back.
const kept = new Map(), once = (name, brings) => { if (!kept.has(name)) { const clears = []; kept.set(name, brings(clears).catch((problem) => { for (const clear of clears) clear(); kept.delete(name); throw problem; })); } return kept.get(name); };
// Handed to the paint of both sets. between: the middle of the cat, and what may thin out before her (uBetween in house.js); comes: how far the game has taken the page's place.
const between = { value: new THREE.Vector4() }, comes = { value: new THREE.Vector2() };

// Everything playing needs and the page does not: the house from all sides, what stands round it (called the city), what is solid in both, the light on her anywhere. hands: what tour.js lets this have of the page.
export async function load(hands) {
  const [whole, city, probes, lamps, trails] = await Promise.all([once("house", (clears) => wholeHouse(hands, between, comes, hands.day(), clears)), once("city", (clears) => bringCity(hands, between, comes, hands.day(), clears)), once("probes", async () => JSON.parse(await (await fetched("probes.json")).text())), ...["lamps", "trails"].map((name) => once(name, async () => JSON.parse(await (await fetched(`${name}.json`)).text())))]);
  city.mirrors([whole, city].flatMap(({ table }) => table.marks));
  const solid = solidOf(await treeOf([whole, city])), sound = clatter(), flock = pigeons(solid, lightAround(probes), hands.shared, sound, hands.day); await shadersOf(hands.renderer, hands.camera, flock.mesh, hands.scene);
  const water = waters([whole, city], solid, lightAround(probes), hands.shared, sound); await shadersOf(hands.renderer, hands.camera, water.group, hands.scene);
  const prints = pawPrints([whole, city], hands.shared); await shadersOf(hands.renderer, hands.camera, prints.mesh, hands.scene);
  const chalk = chalkPaws(hands.shared); await shadersOf(hands.renderer, hands.camera, chalk.mesh, hands.scene);
  const traffic = passing(); await shadersOf(hands.renderer, hands.camera, traffic.mesh, hands.scene);
  const prey = buildMouse(); await shadersOf(hands.renderer, hands.camera, prey.group, hands.scene); for (const house of [whole, city]) { house.holes = holesIn(house, trails.holes); house.group.add(house.holes); await shadersOf(hands.renderer, hands.camera, house.holes, hands.scene); }
  // Made once and kept from game to game, like all of this: a shader that is first asked for while somebody plays holds up a frame.
  const knocks = { knock(kind, hard, at) { sound.knock(kind, hard, at); flock.hears(at, kind.loud * hard); prey.heard?.(at, kind.loud * hard); } }, things = looseThings([whole.parts, city.parts], solid, knocks), ring = landingRing(), washing = hungWashing([whole.parts, city.parts], sound), earth = spilledEarth(things.larger, solid), sugar = spilledSugar(city.parts, things.things, solid); for (const one of [things.spots, ring, earth.mesh]) await shadersOf(hands.renderer, hands.camera, one, hands.scene);
  addPoses(hands.cat.coat.bones); return { things, knocks, ring, washing, earth, sugar, whole, city, solid, probes, lamps, sound, flock, water, prints, chalk, traffic, prey, trails, stars: hands.night.starsAround(), legs: strider(hands.cat.coat, SIZE, solid) };
}

// over: called once she has been given back.
// left: where she was, if the browser has thrown the page away while somebody played (handover.js).
export function play(hands, { things, knocks, ring, washing, earth, sugar, whole, city, solid, probes, lamps, sound, flock, water, prints, chalk, traffic, prey, trails, stars, legs }, over, left = null) {
  const { scene, camera, shared, cat, life } = hands, walker = roamer(solid), { me, told } = walker, eye = follower(solid), swat = swatter(walker, things), answers = answering(walker, solid, knocks), lends = relit(things.things, probes), naps = [...NAPS, ...[whole, city].flatMap(({ table }) => table.marks).filter(({ what }) => what === "nap").map(({ at, turn, pose }) => ({ says: "Nap", spot: at, turn, pose: pose ?? "flop", near: 1.3 })), ...PERCHES], robot = ridden(hands.house.parts.robot), looksThere = looking(), night = !hands.day(), faced = new THREE.Vector3(0, 0.25, 0.97), hers = lampOverHer(lamps, solid), light = lightAlong(probes, lightAround(probes), (had) => (roomAt(cat.spot) < 80 ? 0.25 : night ? Math.min(0.24, 0.10 + 1.2 * had) : 0.17), () => faced, (dt) => hers(me.at[0], me.at[1] + 0.28, me.at[2], dt)); city.dusk(night); sound.ready(); cat.voices(); traffic.begins(night); const street = streetSounds(sound, traffic.now, [whole, city].flatMap(({ table }) => table.marks), SOUNDS, night); let heard = 0;
  const buttons = presser(sound, street, { ...whole.parts, ...city.parts }, () => putsBack()), drinks = drinker(walker, [whole, city], sound, () => eye.beside(me, 1, -0.24, 1.0));          // the camera goes round to her side, or her own back would hide the water
  const scratch = scratcher(walker, solid, sound, () => eye.beside(me, 1, -0.12, 1.25)), topple = toppler(walker, things, solid, ({ at }) => { eye.beside(me, 1, -0.14, 1.45); eye.minds(at, 3.4, camera.aspect); }), carries = carried(things.larger), swings = swinging([whole.parts, city.parts], walker, solid, sound, () => eye.beside(me, 1, -0.05, 1.45)), reach = reacher(walker, solid), hunt = hunter({ walker, solid, table: trails, mouse: prey, shared, probes, around: lightAround(probes), night, lampOf: (at) => { const over_ = lampOverHer(lamps, solid); return (dt) => over_(at().x, at().y + 0.05, at().z, dt); }, ahead: () => eye.ahead(), holds: (has) => { if (has) holds_(false); else asked = null; }, squeaks: (at, many) => sound.squeaks(at, many), lampsAt: (at) => hands.rooms[roomOf(at)] }), stands_ = [scratch, topple, swings, reach, hunt], upright = () => stands_.some(({ busy }) => busy);          // stands_: for what she stands up on her hind legs, or has both forepaws on
  naps.push(robot.place); robot.update(false); prey.heard = hunt.hears;
  const onHer = () => { const { uAir, uKeyWay, uKeyTint, uEdge } = cat.own; return [...uAir.value, ...uKeyWay.value, ...uKeyTint.value, uEdge.value, shared.uCatKey.value]; };          // all that makes the light on her
  const seat = { pose: "sit", mirror: false, hang: 0, hangs: 1, greets: false, close: false }, held = new Set(), stick = { x: 0, y: 0, on: false }, spot = new THREE.Vector3(), aim = new THREE.Vector3(), from = { at: camera.position.clone(), turn: camera.quaternion.clone(), view: { ...hands.view() }, tall: shared.uTall.value, sinks: 0.5 - shared.uHorizon.value, lamps: shared.uRooms.value.map((room) => room.clone()), light: onHer().map((one) => one.clone()), ends: parseFloat(hands.renderer.domElement.style.getPropertyValue("--reaches")) }, turned = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, "YXZ");
  // On an upright window the page's picture ends above the words. From there its lower edge goes down to the foot of the window (home-play.css lifts the page's own cut).
  const opens = (much) => { const { style } = hands.renderer.domElement; if (from.ends && much < 1) style.setProperty("clip-path", `inset(0 0 ${((hands.size[2] - from.ends) * (1 - much)).toFixed(1)}px 0)`, "important"); else style.removeProperty("clip-path"); };
  // asked: the way somebody was pressing when they asked her for something, her paw or a place to lie or to drink. It does not count until they let go of it or press another one, or nobody who walks up to a bed and presses E would ever see her lie down. After her paw she walks on by herself if it is still pressed (paws).
  let asked = null, presses = null; const holds_ = (paws) => { asked = presses === null ? null : { way: presses, paws }; };
  let t = 0, runs = false, here = null, nap = null, ended = false, lens = 1, ringed = 0, since = 0, quiet = 0, seen = false, fast = 0, rustle = 0, passed = 0, changes = true, come = 0, looks = null; const pressed = []; comes.value.set(0, 0); shared.uCatOver.value.w = 0; opens(0); whole.page.begins(); scene.add(whole.group, city.group, stars); city.begins();          // changes: while the game takes the page's place, come: how far that is, looks: which way her head was turned on the page
  flock.begins(); camera.far = SEES;

  // She is taken over where she is, sitting or walking through the picture. While she is still on her way there, or in the middle of a jump, it is where she would have sat down there. The camera looks into the house as the page does, so it only has to glide in.
  aim.copy(cat.spot).setY(cat.spot.y + 0.2).project(camera); const goes = cat.me.doing === "rest" || (cat.me.doing !== "fly" && Math.abs(aim.x) < 0.95 && Math.abs(aim.y) < 0.95 && aim.z < 1) ? null : cat.seats[cat.me.goal], start = goes ? spot.set(...goes.p).clone() : cat.spot, faces = goes ? goes.turn : cat.me.turn; let near = null, least = Infinity; for (let far = 0; far < Math.min(2.6, least); far += 0.4) for (let a = 0; a < 6.2; a += far ? 0.785 : 7) { const at = walker.spot(start.x + Math.cos(a) * far, start.y, start.z + Math.sin(a) * far, faces, 0.2); if (!at || Math.abs(at[1] - start.y) > 0.4) continue; const cost = far + 2 * eye.find({ at, turn: faces, low: 0 }, AHEAD); if (cost < least) { least = cost; near = at; } }
  // On the roof, beside the dome, she sets off by herself: along it, down past the pigeons, and on to the edge from where one sees the city. Whoever presses a key has her at once.
  let strolls = start.y > 8, arrives = false; near ??= [1.2, 0, 0.8]; walker.place(near, faces, goes ? 1 : cat.me.seated); seat.pose = goes ? goes.pose : cat.here.pose; if (!goes) looks = [...cat.here.head]; const back = left && walker.spot(...left.at, left.turn, 0.8); if (back) { strolls = false; looks = null; walker.place(back, left.turn); t = FLIES; eye.start(me); } else eye.start(me, AHEAD, true);

  // ---- what stands on the window --------------------------------------------------------------------------------------------------------
  const label = make("button", { type: "button", className: "play-label", hidden: true }), hints = make("p", { className: "play-hints" }), end = make("button", { type: "button", className: "play-end", textContent: "Stop playing" }), dip = make("div", { className: "play-dip" }), touch = window.matchMedia("(pointer: coarse)").matches, pads = make("div", { className: "play-pads", hidden: !touch }), thumb = make("div", { className: "play-stick", hidden: true }, make("i")), waits = make("p", { className: "play-waits", textContent: "Click to look around", hidden: true }), tip = make("p", { className: "play-tip", hidden: true });
  const onwards = make("button", { type: "button", textContent: "Go on" }), tidies = make("button", { type: "button", textContent: "Put everything back" }), leaves = make("button", { type: "button", textContent: "Back to the page" }), note = make("p", { className: "play-hints play-note is-gone", role: "status" }), stands = make("p", { textContent: "Paused" }), card = make("div", { className: "play-pause", hidden: true }, stands, onwards, tidies, leaves);
  if (!touch) end.replaceChildren(make("kbd", { textContent: "Esc" }), " Pause");          // a mouse that is held cannot click it
  const hint = (key, does) => make("span", {}, ...keycaps(key), ` ${does}`); if (touch) hints.append("Left thumb: walk. Right thumb: look around."); else hints.append(hint("Mouse", "look"), hint("W A S D or arrows", "walk"), hint("Shift", "run"), hint("Space", "jump, climb"), hint("Click or F", "paw"), hint("M", "meow"), hint("E", "sit, scratch, drink, open"));
  const hud = make("section", { className: "play-hud", ariaLabel: "Playing as Cassie", tabIndex: -1 }, label, tip, hints, note, end, pads, thumb, waits, card); document.body.append(hud, dip); document.body.classList.add("home-playing"); hud.focus({ preventScroll: true }); const page = [...document.querySelectorAll("main, .site-header, .site-footer, .skip-link")]; for (const part of page) part.inert = true; setTimeout(() => hints.classList.add("is-gone"), touch ? 9000 : 17000);
  for (const [text, does] of [["Jump", () => { told.jumps = true; }], ["Paw", () => paw()], ["Meow", () => meows()]]) { const b = make("button", { type: "button", textContent: text }); b.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); does(); }); b.addEventListener("click", (e) => { if (!e.detail) does(); }); pads.append(b); }          // a click that no finger made comes from Enter
  scene.add(ring, things.spots, earth.mesh, flock.mesh, water.group, prints.mesh, chalk.mesh, traffic.mesh, prey.group); chalk.begins(night, left?.caught);

  const meows = () => { cat.meows(); hunt.hears(cat.spot, 0.7); };          // the mouse hears it as well

  // ---- what she does ------------------------------------------------------------------------------------------------------------------------
  // Where her paw meets the shutter of a closed shop or the iron gate, if she stands before one and looks at it.
  const tins = [whole, city].flatMap(({ table }) => table.marks).filter(({ what }) => what === "rattles");
  function tinBefore() {
    const [x, y, z] = me.chest.at, c = Math.cos(me.turn), s = -Math.sin(me.turn);
    for (const { at: [ax, , az], to: [bx, , bz] } of tins) { const k = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)), px = ax + (bx - ax) * k, pz = az + (bz - az) * k, far = Math.hypot(px - x, pz - z); if (far < 0.40 && Math.abs(y) < 0.6 && ((px - x) * c + (pz - z) * s) / far > 0.75) return [px, y + 0.28, pz]; } return null;
  }
  // What she presses is right before her, and seen from behind her own back would hide it. So the camera goes to her side, unless a hand is turning it just now.
  const seesPaw = (near = 1.2) => { if (quietly > 0.8) eye.beside(me, 1, -0.12, near); };
  // How far something is, seen from where she looks: aside: what a turn of one radian counts in metres.
  const cost = ({ x, z }, aside = 0.3) => Math.hypot(x - me.at[0], z - me.at[2]) + aside * Math.abs(wrap(Math.atan2(me.at[2] - z, x - me.at[0]) - me.turn));
  // What she would press with her paw. Not the lantern when she looks at the cup beside it.
  const pressable = () => { const button = buttons.near(me), small = button && things.near(me), [x, , z] = button?.at ?? []; return small && cost(small.at, 0.5) + 0.05 < cost({ x, z }, 0.5) ? null : button; };
  // Her paw: on the pump's handle, on what stands loose before her, on washing that hangs low enough, on tin, or in the air. A click that comes while she is still busy with one is remembered for a moment (again, seconds) and counts once her paws are down.
  // Whether the floor goes on before her as high as it is: she neither walks over an edge to reach something nor climbs into the shelf it stands on.
  const levelAhead = () => { const c = Math.cos(me.turn), s = Math.sin(me.turn), [x, y, z] = me.chest.at; return [0.06, 0.16].every((far) => Math.abs((solid.floor(x + c * far, y + 0.2, z - s * far, 0.45) ?? 99) - me.at[1]) < 0.06); };
  // Her paw on something that stays where it is: from where she stands, or on her hind legs if it is higher. Tells whether she gets there.
  function presses_(at, times, hit) {
    if (reach.needs(at)) { const up = reach.place(at); if (up) reach.begin(up, at, hit, () => seesPaw(1.35)); return Boolean(up); }
    seesPaw(); swat.tap({ times, comes: levelAhead, place: () => at, hit }); return true;
  }
  // The nearest thing in a shelf beside which she can stand up, to hook it out.
  function onShelf() { for (const one of things.shelved(me)) { const stands = reach.beside(one.t, one.out); if (stands) return { ...one, stands }; } return null; }
  const AGAIN = 1.2, PASSES = 0.65, HURRIES = 1.5; let again = 0; function paw() {          // PASSES: how much she still goes meanwhile. HURRIES: as fast as this, in metres a second, she runs
    if (roam.naps || nap) return; if (hunt.apart.d < 1.3) hunt.hears(cat.spot, 1); if (!swat.done || upright()) { again = AGAIN; return; } again = 0; strolls = arrives = false; holds_(true); swat.end(); const handle = water.pumps(me); if (handle) { swat.tap(handle); return; }
    const button = pressable(); if (button && presses_(button.at, 1, () => buttons.press(button))) return;
    // Whatever is the nearest to where she looks, and what is small before what it stands on: the glass before the stool.
    const small = things.near(me), large = topple.near(), hung = swings.near(), shelf = me.speed < HURRIES ? onShelf() : null, first = Math.min(small ? cost(small.at) : Infinity, shelf ? shelf.cost : Infinity);
    if (hung && hung.cost < Math.min(first, large ? cost(large.thing.at) : Infinity)) { if (hung.net) swings.bats(); else { seesPaw(1.3); swat.tap({ times: 1, place: () => swings.middleOf(hung.pan).toArray(), hit() { swings.presses(hung.pan); } }); } return; }
    if (large && cost(large.thing.at) + 0.12 < first) { known.over += 1; topple.begin(large); return; }
    if (!small && !shelf) { const hem = washing.hem(me), at = hem ?? tinBefore(); if (at) { swat.tap({ times: 2, place: () => washing.hem(me) ?? at, hit() { if (!hem) sound.rattle(at); } }); return; } }
    // What is built in gives way to what is loose beside it. Whoever runs past it does not stop for it.
    const fixed = me.speed < HURRIES ? answers.near() : null; if (fixed && fixed.cost + 0.12 < first && presses_(fixed.at, 2, () => answers.hits(fixed.one))) return;
    if (shelf && shelf.cost <= first) { const { t: tin, stands } = shelf; known.push += 1; reach.hooks(stands, tin.at, (at, v) => things.leanOn(tin, at, v), () => { if (quietly > 0.8) eye.beside(me, Math.sign(stands.aside), -0.12, 1.35); }); return; } swat.begin(presses !== null); if (swat.busy && swat.thing) known.push += 1;
  }
  // The key for a jump stands at the ring, and the one for her paw by what she could push or knock over, until somebody has used each of them often enough to know it.
  const known = { jump: 0, push: 0, over: 0 }, OFTEN = 3, worded = { x: 0, y: 0 }; let near_ = null, large_ = null, before = null, nearIn = 0;
  function tell(dt, wanted) {
    const { target } = walker; let at = null, key = "", does = ""; nearIn -= dt; if (nearIn < 0) { nearIn = 0.15; const free = me.doing === "walk" && !swat.busy && !drinks.busy && !upright(); before = free ? pressable() : null; if (before && reach.needs(before.at) && !reach.place(before.at)) before = null; if (free) before ??= swings.near(); near_ = known.push < OFTEN && free ? things.near(me, 0.62) ?? onShelf()?.t ?? null : null; large_ = known.over < OFTEN && free ? topple.near()?.thing ?? null : null; }
    if (before && t > 2.6) { at = aim.set(...before.at); at.y += 0.12; key = touch ? "Paw" : "Click or F"; does = before.does; } else if (!touch && t > 2.6 && large_) { at = aim.copy(large_.at); at.y += large_.high * 0.35; key = "Click or F"; does = "knock over"; } else if (!touch && t > 2.6 && wanted && known.jump < OFTEN) { at = aim.set(...target.to); at.y += target.clings ? 0 : 0.10; key = "Space"; does = target.down ? "down" : target.clings ? "climb" : "jump"; } else if (!touch && near_ && !here) { at = aim.copy(near_.at); at.y += 0.16; key = "Click or F"; does = "paw"; }
    if (at) { at.project(camera); if (at.z >= 1 || Math.abs(at.x) > 0.96 || Math.abs(at.y) > 0.96) at = null; } tip.hidden = !at; if (!at) return; if (tip.dataset.for !== key + does) { tip.dataset.for = key + does; tip.replaceChildren(...keycaps(key), ` ${does}`); } const [vw, , deep] = hands.size, px = (at.x * 0.5 + 0.5) * vw; let py = (0.5 - at.y * 0.5) * deep;
    // Two words at one place: that of a thing she can press goes under the other one, any other is left out.
    if (!label.hidden && Math.abs(px - worded.x) < 60 + label.offsetWidth / 2 && Math.abs(py - 34 - worded.y) < 46) { if (does !== before?.does && does !== "knock over") { tip.hidden = true; return; } py = worded.y + 84; } tip.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -130%)`;
  }
  // How high the hop to an exact place has to be, or null: from right behind the back of a chair there is none, and then nothing is said about sitting on it.
  const hopTo = (place) => walker.leaps.bow(place.spot, BOWS);
  function use(what = seen ? here : null) { if (!what || drinks.busy || upright()) return; if (what.spot && JUMPS.includes(me.doing)) return; strolls = arrives = false; if (!what.types) swat.end(); holds_(false); if (what.spot) { nap = what; const [x, y, z] = what.spot, to = what.exact ? what.spot : walker.spot(x, y, z, what.turn, 0.6); if (!to) { nap = null; return; } const flat = Math.hypot(to[0] - me.at[0], to[2] - me.at[2]); if (flat > 0.25 || Math.abs(to[1] - me.at[1]) > (what.exact ? 0.1 : 0.2)) walker.leaps.hop(to, what.turn, what.exact, what.exact ? hopTo(what) ?? undefined : undefined); seat.pose = what.pose; settled = 0; told.stays = what.exact ? { turn: what.turn, at: to } : { turn: what.turn }; return; } if (what.drinks) { drinks.begin(what); return; } if (what.scratches) { scratch.begin(what); return; } if (what.types) { type(what); return; } finish(what.stop, what.href); }
  // E in the middle of a jump is remembered as long as a click is, and counts for what is there once she is down.
  let wishes = 0; function asksFor() { if (JUMPS.includes(me.doing)) wishes = AGAIN; else { wishes = 0; use(); } }
  // One letter with every stroke of her paw, and the last one is the key that sends it.
  function type({ at, types }) { if (swat.busy) return; document.activeElement?.blur?.(); const where = { here: { name: "bedroom" } }; quiet = 7; eye.towards(1.78, -0.26, 1.15); swat.tap({ times: types.length + 1, place: () => [at[0] + (Math.random() - 0.5) * 0.10, at[1] - 0.10, at[2] + (Math.random() - 0.5) * 0.05], hit(n) { sound.knock(KEY, 0.35, aim.set(...at)); if (life.key({ key: types[n] ?? "Enter", preventDefault() {} }, where)) setTimeout(() => cat.meows(), 420); } }); }

  // href: the page that is opened instead. Whoever comes back from it finds this one at the room she was in.
  const whereabouts = () => STOP_OF[roomAt({ x: me.at[0], y: me.at[1] + 0.1, z: me.at[2] })] || "house"; function finish(stop = whereabouts(), href) {
    if (ended) return; ended = true; forgets(); dip.classList.add("is-dark"); letGo(); setTimeout(() => { putBack(stop); const lit = () => { dip.classList.remove("is-dark"); setTimeout(() => dip.remove(), 500); }; if (href) { window.addEventListener("pageshow", lit, { once: true }); setTimeout(lit, 6000); location.href = href; } else requestAnimationFrame(lit); }, 240);
  }
  // At once and without a word, for a page that has to give up its house while she is played.
  function close() { if (closed) return; if (!ended) { ended = true; forgets(); letGo(); } putBack(whereabouts()); dip.remove(); }
  const letGo = () => { for (const off of undo) off(); document.exitPointerLock?.(); };
  // The page is as it was: its own house, its colours, its words, and the cat sits at the stop that goes on.
  let closed = false; function putBack(stop) {
    if (closed) return; closed = true; things.tidy(); lends.rests(); answers.rests(); earth.rests(); sugar.rests(); buttons.tidy(); washing.rests(); swings.rests(); between.value.w = 0; scene.remove(ring, things.spots, earth.mesh, whole.group, city.group, stars, flock.mesh, water.group, prints.mesh, chalk.mesh, traffic.mesh, prey.group); hunt.rests(); water.rest(); prints.dries(); whole.page.ends(); opens(1); for (const { value, from: a } of daylight) value.copy(a); hud.remove(); for (const part of page) part.inert = false; document.body.classList.remove("home-playing"); sound.rest();
    hands.shows(true); hands.end(stop); cat.sits(stop); over();
  }

  // ---- away and back ------------------------------------------------------------------------------------------------------------------------
  // The mouse comes free when another tab or another window is in front, and when somebody presses Esc, and a browser does not say which of them it was. A busy one says it late, when everybody is back. So none of it ends the game: she stays where she is, nothing moves or
  // sounds, and the picture stands still until somebody goes on or goes back to the page.
  const mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches; let drag = null, blank = false;
  function pause() {
    if (ended || api.paused) return; api.paused = true; held.clear(); Object.assign(stick, { x: 0, y: 0, on: false, id: null }); drag = null; thumb.hidden = waits.hidden = true; sound.pauses(); cat.hush(); document.exitPointerLock?.(); card.hidden = false; onwards.focus({ preventScroll: true });
  }
  function goOn() { if (ended || blank || !api.paused) return; api.paused = false; card.hidden = true; forgets(); sound.ready(); hands.rested(); hud.focus({ preventScroll: true }); if (mouse) grab(); }
  // Whatever she has knocked over, turned off or walked water over is as it was at first. The game goes on for it, or nobody would see the things hop.
  let noted = 0; function putsBack() { if (ended || blank) return; goOn(); swat.end(); things.hopsHome(me.at); buttons.tidy(); swings.rests(); prints.dries(); water.rest(); told_ = true; says("Everything goes back to its place", 2600); }
  // Whoever has made a mess hears once where the bell is.
  const MESS = 6; let told_ = false; function says(words, long) { hints.classList.add("is-gone"); note.textContent = words; note.classList.remove("is-gone"); clearTimeout(noted); noted = setTimeout(() => note.classList.add("is-gone"), long); }
  // Right after Esc a browser does not give the mouse away again for about a second, whatever is clicked.
  const grab = () => document.body.requestPointerLock?.()?.catch?.(() => { setTimeout(() => { if (!ended && !api.paused && !document.pointerLockElement) document.body.requestPointerLock?.()?.catch?.(() => { waits.hidden = false; }); }, 1300); });
  // A browser that needs memory throws away a page nobody looks at, without a word, and loads it anew when somebody comes back. Where she was is kept for that (handover.js).
  const keeps = () => { try { sessionStorage.setItem(KEPT, JSON.stringify({ at: [...me.at], turn: me.turn, caught: chalk.mesh.count })); } catch { /* a browser that keeps nothing */ } }, forgets = () => { try { sessionStorage.removeItem(KEPT); } catch { /* see above */ } };

  // ---- keys, mouse and fingers -----------------------------------------------------------------------------------------------------------------
  const undo = [], on = (target, name, does, how) => { target.addEventListener(name, does, how); undo.push(() => target.removeEventListener(name, does, how)); };
  // A Mac tells nobody of a key that is let go while Cmd is down.
  on(window, "keydown", (e) => { if (e.metaKey) held.clear(); if (e.ctrlKey || e.metaKey || e.altKey) return; const code = codeOf(e); if (code === "Escape") { if (!e.repeat) { if (api.paused) finish(); else pause(); } return; } if (api.paused) { if ((code === "Enter" || code === "Space") && !e.repeat && !e.target.closest?.("button")) goOn(); return; } if (code === "Space" && e.target.closest?.(".play-hud button")) return; if (!(code in KEYS) && !["Space", "ShiftLeft", "ShiftRight", "KeyE", "KeyM", "KeyF"].includes(code)) return; e.preventDefault(); e.stopPropagation(); if (e.repeat) return; held.add(code); if (code === "Space") { told.jumps = true; if (walker.target) known.jump += 1; } else if (code === "KeyE") asksFor(); else if (code === "KeyM") meows(); else if (code === "KeyF") paw(); }, { capture: true });
  on(document, "visibilitychange", () => { if (document.hidden) { pause(); keeps(); } }); on(window, "keyup", (e) => { held.delete(codeOf(e)); }); on(window, "blur", () => { if (!touch) pause(); }); on(window, "wheel", (e) => { e.preventDefault(); if (!e.ctrlKey && !api.paused) eye.zoom(clamp(e.deltaY, -120, 120) * 0.0011); }, { passive: false }); on(window, "touchmove", (e) => e.preventDefault(), { passive: false });
  on(document, "pointerlockchange", () => { if (document.pointerLockElement) { locked = waits.hidden = true; return; } if (!locked) return; locked = false; pause(); }); let locked = Boolean(document.pointerLockElement); const SPEED = 0.0023;
  // Some browsers only give the mouse away right after a click, and the shapes may have taken longer than that to come.
  if (mouse) setTimeout(() => { if (!ended && !api.paused && !document.pointerLockElement) waits.hidden = false; }, 700);
  on(window, "mousemove", (e) => { if (document.pointerLockElement) { eye.turn(e.movementX * SPEED, e.movementY * SPEED * 0.8); if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) quietly = 0; } });
  on(window, "pointerdown", (e) => { if (e.target.closest?.(".play-hud button")) return; if (api.paused) { goOn(); return; } if (e.pointerType === "mouse") { if (document.pointerLockElement) { if (e.button === 0) paw(); } else { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), far: waits.hidden ? 0 : 99 }; waits.hidden = true; document.body.requestPointerLock?.()?.catch?.(() => {}); } return; } if (e.clientX < window.innerWidth * 0.45) { if (!stick.on) Object.assign(stick, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0, on: true }); } else drag ??= { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), far: 0 }; });
  on(window, "pointermove", (e) => { if (stick.on && e.pointerId === stick.id) { stick.x = clamp((e.clientX - stick.x0) / 52, -1, 1); stick.y = clamp((e.clientY - stick.y0) / 52, -1, 1); } else if (drag?.id === e.pointerId) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.hypot(dx, dy); eye.turn(dx * 0.006, dy * 0.005); drag.x = e.clientX; drag.y = e.clientY; } });
  for (const name of ["pointerup", "pointercancel"]) on(window, name, (e) => { if (stick.id === e.pointerId) Object.assign(stick, { x: 0, y: 0, on: false, id: null }); if (drag?.id === e.pointerId) { if (name === "pointerup" && drag.far < 8 && performance.now() - drag.at < 300) paw(); drag = null; } });
  // A phone makes no click out of a finger while another one is down, so these two listen to the finger itself.
  for (const [button, does] of [[end, () => { if (touch) finish(); else pause(); }], [onwards, goOn], [tidies, putsBack], [leaves, () => finish()], [label, asksFor]]) { let tapped = -1e9; button.addEventListener("pointerup", (e) => { if (e.pointerType !== "touch" || !button.contains(document.elementFromPoint(e.clientX, e.clientY))) return; tapped = performance.now(); does(); }); button.addEventListener("click", () => { if (performance.now() - tapped > 700) does(); }); }
  // Browsers do not agree on which of these signs opens a loudspeaker, and the one that began the game is long over when everything has come.
  for (const sign of SIGNS) on(window, sign, () => { if (!api.paused) sound.ready(); }, { capture: true });

  const daylight = night ? [] : Object.entries(DAYLIGHT).map(([name, to]) => ({ value: shared[name].value, from: shared[name].value.clone(), to: new THREE.Color().setRGB(...to) }));
  const padNow = () => [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected && p.mapping === "standard"), once = (pad, i, does) => { const down = pad.buttons[i]?.pressed === true; if (down && !pressed[i]) does(); pressed[i] = down; };
  let pace = 0, beside = false, shows = false, quietly = 9, glance = { yaw: 0, pitch: 0, left: 2 }; const roam = {
    me, seat, naps: false, lens: 1, shown: true, proud: false, move() {},
    // The light on her, which goes over from that of the page like everything else.
    light(...all) { light(...all); if (come < 1) onHer().forEach((one, i) => one.lerp(from.light[i], 1 - come)); },
    // How her bones lie: stride.js, and the paw she is using.
    body: (turns) => legs.stride(me, pace, turns, { paw: swat.paws ? hand : null, rears: stands_.find(({ rears }) => rears)?.rears ?? null }),
    // What she does with herself just now, for cat.js: she drinks, has her eyes on the mouse, or nothing of the kind.
    act: () => drinks.act() ?? (nap?.exact && me.seated > 0.98 ? lolls(settled, nap.pose) : hunt.act()),
    // Her eyes: on what her paw is after, on where she will come down, over the edge she stands at, on what she could use, and else where whoever plays her looks.
    eyes(middle, out, walking) {
      if (looks) { const [yaw, pitch] = looks, to = me.turn + yaw * cat.here.side; looks = null; out.set(middle.x + Math.cos(to) * Math.cos(pitch) * 3, middle.y + Math.sin(pitch) * 3, middle.z - Math.sin(to) * Math.cos(pitch) * 3); return; }          // from there she turns her head by herself
      if (nap?.exact && me.seated > 0.4) { looksThere(t, middle, faceOf(nap), nap.pose === "edge", camera.position, out); return; } if (me.watches) { out.copy(me.watches); return; } if (["hang", "climb"].includes(me.doing)) { out.set(middle.x + Math.cos(me.turn) * 3, middle.y + 0.3, middle.z - Math.sin(me.turn) * 3); return; } if (JUMPS.includes(me.doing)) { const [to, down] = looksDown(me); out.set(middle.x + Math.cos(to) * Math.cos(down) * 3, middle.y + Math.sin(down) * 3, middle.z - Math.sin(to) * Math.cos(down) * 3); return; } if (walker.edge > 0.03) { out.set(me.at[0] + Math.cos(me.turn) * 0.75, me.at[1] - 0.8, me.at[2] - Math.sin(me.turn) * 0.75); return; } const quarry = hunt.prey(walking); if (quarry) { out.copy(quarry); return; }
      const way = eye.ahead(), off = Math.abs(wrap(Math.atan2(-way[2], way[0]) - me.turn)); if (here && !walking && !here.spot) { out.set(...here.at); return; }
      if (me.doing === "walk" && told.much > 0.05 && Math.abs(wrap(told.way - me.turn)) > 0.3) { const to = me.turn + clamp(wrap(told.way - me.turn), -1.25, 1.25); out.set(middle.x + Math.cos(to) * 3, middle.y - 0.25, middle.z - Math.sin(to) * 3); return; }
      const still = me.speed < 0.1 && told.much < 0.05 && !here, bird = still && flock.near(me); if (bird && Math.abs(wrap(Math.atan2(me.at[2] - bird.z, bird.x - me.at[0]) - me.turn)) < 1.5) { out.copy(bird); return; }
      if (still && off < 1.5) { const a = Math.atan2(-way[2], way[0]) + glance.yaw; out.set(middle.x + Math.cos(a) * 4, middle.y + clamp(way[1] + 0.12 + glance.pitch, -0.7, 0.7) * 4, middle.z - Math.sin(a) * 4); return; }
      if (off < 1.5) out.set(middle.x + way[0] * 4, middle.y + clamp(way[1] + 0.12, -0.6, 0.7) * 4, middle.z + way[2] * 4); else if (walking) out.set(me.at[0] + Math.cos(me.turn) * 3, middle.y - 0.2, me.at[2] - Math.sin(me.turn) * 3); else out.copy(camera.position); if (walking) out.lerp(aim.set(me.at[0] + Math.cos(me.turn + me.chestWay * 1.6) * 3, middle.y - 0.25, me.at[2] - Math.sin(me.turn + me.chestWay * 1.6) * 3), 0.6);
    }
  };
  // Which way she looks in the pose she has there, and where in the house some of her joints are by then.
  const faceOf = ({ pose }) => me.turn + (cat.coat.bones.poses[pose].faces ?? 0), partsOf = ({ pose, spot: [x, y, z], turn }, names = ["head", "earL", "earR", "chest", "root", "shankL", "shankR"]) => names.map((n) => { const [a, b, c] = cat.coat.bones.poses[pose].world[cat.coat.bones.at[n]].elements.slice(12, 15).map((v) => v * SIZE); return [x + a * Math.cos(turn) + c * Math.sin(turn), y + b, z - a * Math.sin(turn) + c * Math.cos(turn)]; });
  // How thick she is round some of her joints, in metres, for what stands where she lies down.
  const THICK = [["root", 0.085], ["spine", 0.085], ["chest", 0.085], ["head", 0.075], ["shankL", 0.05], ["shankR", 0.05], ["padL", 0.03], ["padR", 0.03], ["handL", 0.03], ["handR", 0.03], ["tail2", 0.028], ["tail4", 0.028], ["tail5", 0.028], ["tail6", 0.028]];
  let hand = null, settled = 0; const chest = new THREE.Vector3(), goes_ = new THREE.Vector3();

  // Creeping up on the mouse she has it straight before her, and her own ears would hide it: the camera goes a little up or to a side, to where it sees the mouse past her and past what stands about, and stays there for as long as it does. Not in a chase: there it would sway, and see the mouse hardly more often (measured 2026-12-31). Tells how much further it looks down then.
  const [SHOULDER, RISES, NODS] = [0.36, 0.30, 0.12], ASIDE = [[1, 1], [-1, 1], [0, 1], [1, 0.4], [-1, 0.4], [1, 0], [-1, 0], [0, 0]], leans = { side: 0, up: 0, to: [0, 0], wait: 0 }; function past(dt, yaw) {
    const { x, y, z } = spot, goal = hunt.busy ? 0 : hunt.creeps; if (goal < 0.02 && Math.abs(leans.side) + leans.up < 0.01) return 0; const place = (side, up) => [x + Math.sin(yaw) * SHOULDER * side, y + RISES * up, z + Math.cos(yaw) * SHOULDER * side], fits = (p, ball = 0.15) => solid.sees(x, y, z, ...p) && !solid.touches(...p, ball);
    if (goal > 0.3 && (leans.wait -= dt) < 0) {
      leans.wait = 0.12; const { at } = hunt.it, head = chest.setFromMatrixPosition(cat.coat.bones.world[cat.coat.bones.at.head]).applyMatrix4(cat.mesh.matrixWorld).toArray(); let least = Infinity, best = null;
      for (const to of ASIDE) { const p = place(...to); if (!fits(p)) continue; const line = [at.x - p[0], at.y + 0.05 - p[1], at.z - p[2]], long = Math.hypot(...line), along = line.reduce((sum, v, i) => sum + (v / long) * (head[i] + (i === 1 ? 0.03 : 0) - p[i]), 0), clear = Math.hypot(...line.map((v, i) => p[i] + (v / long) * along - head[i] - (i === 1 ? 0.03 : 0))) - 0.11, cost = (solid.sees(...p, at.x, at.y + 0.06, at.z) ? 0 : 1) + 0.9 * (1 - clamp(clear / 0.08)) + 0.05 * (Math.abs(to[0]) + to[1]) + 0.12 * Math.hypot(to[0] - leans.to[0], to[1] - leans.to[1]); if (cost < least) { least = cost; best = to; } } if (best) leans.to = best;
    }
    // Where it is narrow it comes back softly, and at once only out of something.
    const [side, up] = leans.to.map((v) => v * goal), most = [1, 0.75, 0.5, 0.25, 0].find((k) => !k || fits(place(side * k, up * k))); for (const [k, to] of [["side", side * most], ["up", up * most]]) leans[k] += (to - leans[k]) * (1 - Math.exp(-dt * (Math.abs(to) < Math.abs(leans[k]) ? 5 : 3))); for (let n = 0; n < 6 && !fits(place(leans.side, leans.up), 0.07); n += 1) { leans.side *= 0.8; leans.up *= 0.8; } spot.set(...place(leans.side, leans.up)); return NODS * leans.up;
  }
  function look(dt, now, moves) {
    dt = Math.min(dt, 0.05); quietly += dt; if ((glance.left -= dt) < 0) glance = Math.random() < 0.35 ? { yaw: 0, pitch: 0, left: 1.4 + 2 * Math.random() } : { yaw: (Math.random() - 0.5) * 1.5, pitch: (Math.random() - 0.6) * 0.5, left: 0.7 + 1.6 * Math.random() }; let forth = 0, side = 0; for (const code of held) if (code in KEYS) { forth += KEYS[code][0]; side += KEYS[code][1]; } if (stick.on) { forth = -stick.y; side = stick.x; } runs = held.has("ShiftLeft") || held.has("ShiftRight") || (stick.on && Math.hypot(stick.x, stick.y) > 0.97);
    // A game controller: left stick to walk, right stick to look, A to jump, X for the paw, B or Y to use something, a trigger to run, Back to meow, Start for a pause.
    const pad = padNow(); if (pad) { const [lx, ly, rx, ry] = pad.axes.map((v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84)), down = (i) => pad.buttons[i]?.pressed === true; if (lx || ly) { forth = -ly; side = lx; } eye.turn(rx * dt * 2.8, ry * dt * 2.0); once(pad, 0, () => { told.jumps = true; }); once(pad, 2, paw); once(pad, 1, asksFor); once(pad, 3, asksFor); once(pad, 8, meows); once(pad, 9, pause); if (ended || api.paused) return; if (down(7) || down(6) || down(10)) runs = true; } else pressed.length = 0;          // one that is taken away has let go of everything
    presses = forth || side ? Math.atan2(side, forth) : null; if (asked) { if (presses === null || Math.abs(wrap(presses - asked.way)) > 0.6 || (asked.paws && swat.done)) asked = null; else if (!swat.passes) forth = side = 0; }
    // A swipe in passing slows her down and no more: out of a run to a trot, out of a trot to a walk.
    const passes = swat.passes, much = Math.min(passes && !runs ? PASSES : 1, Math.hypot(forth, side)), way = eye.eye.yaw - Math.atan2(side, forth); if (nap && (much > 0.05 || told.jumps)) { nap = null; roam.naps = false; eye.loosens(); } told.errand = false; told.much = t < 0.55 ? 0 : much; told.way = way; told.forth = much > 0.05 ? forth : null; told.aside = much > 0.05 ? side : null; told.runs = runs && !passes; told.holds = held.has("Space") || pressed[0] === true; if (told.jumps && hunt.leapsAt()) told.jumps = false; if (strolls) { const gone = near[2] - me.at[2]; if (much > 0.05 || held.size || told.jumps) strolls = false; else if (gone > 7.73 || t > 9) { strolls = false; arrives = true; } else if (t > 0.5) { told.much = 1; told.way = AHEAD; if (gone > 2.1 && me.at[1] > 8 && me.doing === "walk") walker.leaps.down(AHEAD, true, 3.7); } } if (arrives && (held.size || much > 0.05 || told.jumps || quietly < 0.8)) arrives = false; if (arrives && me.speed < 0.1) { arrives = false; eye.towards(AHEAD - 0.12, -0.05); } hand = swat.update(dt); if (again > 0 && (again -= dt) > 0 && swat.done && !upright()) paw(); if (wishes > 0 && (wishes -= dt) > 0 && seen && here && !JUMPS.includes(me.doing)) { wishes = 0; use(); } { const other = much > 0.05 || told.jumps || swat.busy; drinks.update(dt, other || cat.saying.t === 0); for (const one of stands_) one.update(dt, other); } if (swat.paws && swat.thing && !beside && quietly > 0.8) { beside = true; eye.beside(me, swat.falls); } else if (!swat.busy) beside = false; if (!hunt.busy) shows = false; else if (!shows && quietly > 0.12 && me.speed < 0.2) { shows = true; eye.beside(me, 1, -0.20, 1.15, [hunt.it.at.x, hunt.it.at.y + 0.07, hunt.it.at.z]); } pace = dt;          // the mouse under her paws: her own back would hide it. Once she stands: on her way it stays behind her
    const air = me.doing === "fly", bounds = me.doing === "climb" ? Math.floor(me.jump.beat * 2) : null; walker.move(dt); if (me.doing === "climb" && Math.floor(me.jump.beat * 2) !== bounds) sound.claws(cat.spot); if (air && me.doing !== "fly") sound.paws(clamp(me.fell / 6, 0.12, 1), cat.spot);
    robot.update(nap === robot.place && me.doing === "rest"); if (nap === robot.place && told.stays) told.stays.turn = robot.place.turn;
    // Whatever lies in her way is pushed along by her chest.
    if (me.speed > 0.2 && me.doing === "walk") { const c = Math.cos(me.turn), s = Math.sin(me.turn); chest.set(me.chest.at[0] + c * 0.10, me.chest.at[1] + 0.08, me.chest.at[2] - s * 0.10); things.touch(chest, 0.075, goes_.set(c * me.speed * 1.35, 0.12 * me.speed, -s * me.speed * 1.35)); } things.update(dt, me, swat.thing); lends.update(); answers.update(dt); earth.update(dt); sugar.update(dt); carries.update(); flock.update(dt, me); water.update(me); { const wet = prints.update(legs.paws); if (wet) sound.splash(wet); } chalk.shows((left?.caught ?? 0) + hunt.caught); traffic.update(dt); if (now - heard > 90) { street.update(Math.min(1, (now - heard) / 1000), camera.position, me); sound.hears(); heard = now; if (!told_ && !things.larger.some((o) => !o.asleep) && things.away() >= MESS) { told_ = true; says("The bell by the courtyard tree puts everything back", 5200); } } if (told.stays && !nap && !upright()) told.stays = null;
    // What is under her keeps less light, on whatever she stands and wherever she flies (underCassie in shading.js). Over an edge that goes down to the floor below; it gets there in a moment, or it would jump out of the dark. Whoever climbs is upright, and there is less of her over the ground.
    { const c = Math.cos(me.turn), n = Math.sin(me.turn), upright = ["climb", "hang"].includes(me.doing); let low = Infinity; for (const d of [0.26, 0, -0.22]) { const f = solid.floor(me.at[0] + c * d, me.at[1] + 0.20, me.at[2] - n * d, 9); if (f !== null) low = Math.min(low, f); } if (low === Infinity) low = me.at[1] - 9; const { value } = shared.uCatOver; value.x = c; value.y = n; value.z = t < 0.1 ? low : value.z + (low - value.z) * (1 - Math.exp(-dt * 13)); value.w += ((upright ? 0.30 : 0.60) - value.w) * (1 - Math.exp(-dt * 6)); }
    // The list on the floor moves under her paws.
    rustle -= dt; if (rustle < 0 && me.speed > 0.3 && me.at[1] < 0.12 && me.doing === "walk" && ((Math.abs(me.at[0] - LIST) < 0.32 && me.at[2] > -2.8 && me.at[2] < 1.3) || (me.at[0] < -4 && me.at[0] > -9.6 && me.at[2] > 0.62 && me.at[2] < 1.28))) { rustle = 0.42; shared.uCatPat.value.set(me.at[0] + Math.cos(me.turn) * 0.18, 0.03, me.at[2] - Math.sin(me.turn) * 0.18, shared.uTime.value); sound.paper(cat.spot); } if (nap?.exact && me.seated > 0.15) { if (!settled) eye.toFace(me, faceOf(nap), partsOf(nap), partsOf(nap, ["tail5"])[0]); settled += dt; if (settled < 1.2) things.shoves(THICK.map(([n, r]) => [chest.clone().setFromMatrixPosition(cat.coat.bones.world[cat.coat.bones.at[n]]).applyMatrix4(cat.mesh.matrixWorld), r]), me.at); } else if (nap && me.seated > 0.9) roam.naps = true; if (!nap && me.seated === 0) seat.pose = "sit";
    // Strolling along she carries her tail high.
    passed = me.doing === "walk" && me.speed > 0.4 && me.speed < 2.4 && me.duck < 0.2 ? passed + dt : 0; me.tailUp = (me.tailUp ?? 0) + (soft((passed - 0.9) / 0.8) - (me.tailUp ?? 0)) * (1 - Math.exp(-dt * (passed ? 2.2 : 6)));

    eye.drift(dt, roam.naps);
    // The camera: from where the page had it to behind her, then with her. When she runs flat out it sees a little wider.
    fast += (soft((me.speed - 2.4) / 1.6) - fast) * (1 - Math.exp(-dt * 3.5)); thumb.hidden = !stick.on; if (stick.on) { thumb.style.transform = `translate(${stick.x0}px, ${stick.y0}px)`; thumb.firstElementChild.style.transform = `translate(${(stick.x * 34).toFixed(1)}px, ${(stick.y * 34).toFixed(1)}px)`; }
    t += dt; const k = moves ? soft(t / FLIES) : 1, { at, seen: yaw, tilted: pitch } = eye.update(dt, me, stick.on || !side ? 0 : forth ? 1 : 0.35, walker.atEdge && me.doing === "walk" ? walker.leaps.drop(told.way) ?? 0 : 0), [vw, vh, deep] = hands.size, wide = vw / deep, fov = (wide < 0.9 ? 72 : LENS) + 10 * fast + wider(eye.eye.near), tall = mix(vh, deep, k); spot.set(...at); euler.set(pitch - past(dt, yaw), yaw - Math.PI / 2, 0); turned.setFromEuler(euler); camera.fov = mix(28, fov, k); camera.near = mix(0.4, 0.05, k); camera.aspect = vw / tall; if (t < 2.5) for (const { value, from: a, to } of daylight) value.lerpColors(a, to, soft(t / 1.6)); whole.lights.update(dt, moves); city.lights.update(dt, moves); city.sees(shared.uWindow.value.y / (2 * Math.tan((camera.fov * Math.PI) / 360))); camera.position.lerpVectors(from.at, spot, k); camera.quaternion.slerpQuaternions(from.turn, turned, k); camera.setViewOffset(vw, tall, -from.view.right * vw * (1 - k), -from.view.down * vh * (1 - k), vw, deep); camera.updateMatrixWorld(); city.follows(camera.position); hunt.shows(dt, camera, shared.uWindow.value.y / (2 * Math.tan((camera.fov * Math.PI) / 360)));
    // The game comes into the page's picture: first the painted roofs go, then the neighbours come where they were, and one star after the other. The far half of the road waits until the camera passes the edge of it, because until then one would see where it ends.
    if (changes) { changes = moves && t < FLIES; come = changes ? soft(t / 0.9) : 1; if (changes) { comes.value.set(come, Math.min(come, soft((city.edge - camera.position.z) / 4.5))); whole.page.pales(soft(t / 0.3), come); } else { comes.value.set(1, 1); whole.page.ends(); } opens(come); stars.geometry.setDrawRange(0, Math.round(come * stars.geometry.attributes.position.count)); things.spots.visible = city.holes.visible = !changes; }          // those across the road would hang in the air until it is there
    faced.copy(camera.position).sub(cat.middle).normalize();
    lens = Math.tan((camera.fov * Math.PI) / 360) / TAN; api.lens = roam.lens = lens; const up = Math.tan((camera.fov * Math.PI) / 360); euler.setFromQuaternion(camera.quaternion); shared.uTall.value = mix(from.tall, 2 * up * 55, k); shared.uHorizon.value = 0.5 - Math.tan(clamp(euler.x, -1.3, 1.3)) / (2 * up) - (camera.position.y * k) / shared.uTall.value - (1 - k) * from.sinks; roam.shown = camera.position.distanceTo(cat.middle) > 0.2 && (t < FLIES || eye.eye.gap > 0.23);

    between.value.set((me.hips.at[0] + me.chest.at[0]) / 2, (me.hips.at[1] + me.chest.at[1]) / 2 + 0.27, (me.hips.at[2] + me.chest.at[2]) / 2, soft((t - 0.6) / 0.9) * (1 + eye.eye.hides)); whole.rustles(dt, between.value, clamp(me.speed * 0.4 + (me.doing === "climb" ? 0.7 : 0)));
    // What she could do here. The words stand beside the thing itself, or at the edge of the picture where that is a little beyond it: a board on the wall is higher than whoever walks behind a cat looks.
    quiet -= dt; since -= dt; if (since < 0) { since = 0.12; here = null; let best = Infinity; if (!roam.naps && !nap && !drinks.busy && !upright() && me.doing !== "fly" && t > FLIES) for (const p of [...PLACES, ...naps, ...drinks.places, ...scratch.places]) { if (p.gone || (p.over && me.at[1] < p.over)) continue; if (p.rides) { const { x } = whole.parts[p.rides].position; p.at[0] = x + 0.1; if (Math.abs(x - PLACE[WORKSHOP][0]) > 2) continue; } const [x, y, z] = p.from || p.at || p.spot, dx = x - me.at[0], dz = z - me.at[2], d = Math.hypot(dx, dz); if (d > p.near || Math.abs((p.at || p.spot)[1] - me.at[1] - 0.5) > (p.rides ? 2.2 : 1.6) || roomAt({ x, y, z }) !== roomAt({ x: me.at[0], y: me.at[1] + 0.05, z: me.at[2] }) && z < 0.3 || (p.spot || p.scratches) && !solid.sees(me.at[0], me.at[1] + 0.35, me.at[2], x, y + 0.30, z) || (p.exact && hopTo(p) === null)) continue; const cost = d + (p.spot ? (d < 0.3 ? -0.4 : 0.45) : p.rides ? -0.6 : 0) + Math.abs(wrap(Math.atan2(-dz, dx) - me.turn)) * 0.15; if (cost < best) { best = cost; here = p; } } }
    if (here) { const p = here.at || here.spot, off = wrap(Math.atan2(camera.position.z - p[2], p[0] - camera.position.x) - yaw); seen = Math.abs(off) < 1.05; spot.set(p[0], here.spot ? Math.max(p[1] + 0.4, Math.hypot(p[0] - me.at[0], p[2] - me.at[2]) < 0.8 ? me.at[1] + 0.82 : 0) : p[1] + (here.lifts ?? 0.28), p[2]); const above = spot.y > camera.position.y; spot.project(camera); if (spot.z >= 1 || Math.abs(spot.y) > 2) { spot.x = -Math.tan(clamp(off, -1.2, 1.2)) / (up * camera.aspect); spot.y = above ? 1 : -1; } const edge = 1 - Math.min(1, (label.offsetWidth + 24) / vw); spot.x = clamp(spot.x, -edge, edge); // Clear of what stands in the corners: the button that ends it, and on a phone the three for her paws.
      spot.y = clamp(spot.y, -1 + 2 * (touch ? 250 : 90) / deep, 1 - 2 * 92 / deep); label.hidden = !seen || swat.busy || (quiet > 0 && Boolean(here.types)); if (label.dataset.for !== here.says) { label.dataset.for = here.says; label.replaceChildren(...(touch ? [here.says] : [make("kbd", { textContent: "E" }), ` ${here.says}`])); } worded.x = (spot.x * 0.5 + 0.5) * vw; worded.y = (0.5 - spot.y * 0.5) * deep; label.style.transform = `translate(${((spot.x * 0.5 + 0.5) * vw).toFixed(1)}px, ${((0.5 - spot.y * 0.5) * deep).toFixed(1)}px) translate(-50%, -50%)`; } else { label.hidden = true; seen = false; }
    // Where she would land, once there is something to jump on, or down to from high up. Not with the mouse before her: then she leaps at that.
    const { target } = walker, wanted = target && (target.rise >= -0.27 || target.down) && me.doing === "walk" && !swat.busy && !drinks.busy && !upright() && !hunt.would ? 1 : 0; ringed += (wanted - ringed) * (1 - Math.exp(-dt * 10)); if (target && wanted) { ring.position.lerp(spot.set(...target.to).setY(target.to[1] + (target.clings ? 0 : 0.012)), ringed < 0.15 ? 1 : 1 - Math.exp(-dt * 16)); ring.quaternion.setFromUnitVectors(ring.up, goes_.set(target.clings ? -Math.cos(target.way) : 0, target.clings ? 0 : 1, target.clings ? Math.sin(target.way) : 0)); } ring.material.opacity = 0.75 * ringed; ring.visible = ringed > 0.02; ring.scale.setScalar((1 + 0.08 * Math.sin(now / 240)) * clamp(camera.position.distanceTo(ring.position) / 2.2, 1, 3.5)); tell(dt, Boolean(target && wanted));
  }
  // While it is paused: a controller goes on with A or Start and leaves with B, and the picture fits a window that has got another size.
  const asks = () => { const pad = api.paused && padNow(); if (!pad) return; once(pad, 9, goOn); once(pad, 0, goOn); once(pad, 3, putsBack); once(pad, 1, () => finish()); }, fits = () => { const [vw, , deep] = hands.size, { view } = camera; if (view?.width === vw && view.height === deep) return; camera.aspect = vw / deep; camera.setViewOffset(vw, deep, 0, 0, vw, deep); };
  // The graphics card has lost everything (true), or has it again.
  const holds = (lost) => { if (ended) return; if (lost) pause(); blank = lost; stands.textContent = lost ? "One moment" : "Paused"; onwards.hidden = tidies.hidden = lost; if (!lost && api.paused) onwards.focus({ preventScroll: true }); };
  const right = new THREE.Vector3(); sound.ear = (at) => { right.setFromMatrixColumn(camera.matrixWorld, 0); spot.copy(at).sub(camera.position); return { far: spot.length(), side: spot.dot(right) / Math.max(0.3, spot.length()) }; };
  const api = { paused: false, pause, goOn, asks, fits, holds, look, follow() { whole.follow(); if (come < 1) shared.uRooms.value.forEach((room, i) => room.lerp(from.lamps[i], 1 - come)); buttons.follow(hands.rooms, shared.uRooms.value, pace); washing.update(pace, me, hand); }, close, roam, lens: 1, solid, walker, eye, things, city, legs, swat, water, drinks, washing, earth, sugar, scratch, topple, swings, reach, answers, hunt, buttons, prints, chalk, places: PLACES, naps, held, paw, use, finish, putsBack, get here() { return here; } }; whole.lights.update(1, false); city.lights.update(1, false); hands.begin(api); return api;          // what has come of the light is there at once, the rest comes in softly
}
