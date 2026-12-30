// ABOUTME: "Play as Cassie": whoever wants to takes over the cat and walks about the house, its yard, its roofs and the street before it with her, knocks things off tables, naps, and opens a page by walking up to what stands for it.
// ABOUTME: Nothing of it is loaded before somebody asks for it (handover.js). The page keeps its place meanwhile and goes on in the room she is in.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { bringCity, fetched, treeOf } from "./city.js";
import { wholeHouse } from "./whole.js";
import { solidOf } from "./solid.js";
import { roamer } from "./roam.js";
import { strider } from "./stride.js";
import { swatter } from "./swat.js";
import { follower, LENS, wider } from "./eye.js";
import { looseThings } from "./things.js";
import { hungWashing } from "./cloth.js";
import { waters } from "./water.js";
import { drinker } from "./drink.js";
import { clatter } from "./clatter.js";
import { passing } from "./passing.js";
import { streetSounds } from "./street-sounds.js";
import { pigeons } from "./birds.js";
import { shadersOf } from "../warm.js";
import { lightAlong } from "../lit.js";
import { SIGNS } from "../voice.js";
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
// The dark spot on the ground under her: soft and close on level ground, and far below while she flies, so that one sees where she will come down.
function groundShade() { const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uDark: { value: 0 } }, vertexShader: "varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform float uDark; varying vec2 vAt; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, uDark * (1.0 - smoothstep(0.1, 1.0, length(vAt)))); }" })); mesh.renderOrder = 4; return mesh; }

// What has arrived stays for the next click when something else has not: the two sets with their light are most of what there is to fetch. clears: what a set that could not be finished has to take back.
const kept = new Map(), once = (name, brings) => { if (!kept.has(name)) { const clears = []; kept.set(name, brings(clears).catch((problem) => { for (const clear of clears) clear(); kept.delete(name); throw problem; })); } return kept.get(name); };
// Handed to the paint of both sets. between: the middle of the cat, and what may thin out before her (uBetween in house.js); comes: how far the game has taken the page's place.
const between = { value: new THREE.Vector4() }, comes = { value: new THREE.Vector2() };

// Everything playing needs and the page does not: the house from all sides, what stands round it (called the city), what is solid in both, the light on her anywhere. hands: what tour.js lets this have of the page.
export async function load(hands) {
  const [whole, city, probes] = await Promise.all([once("house", (clears) => wholeHouse(hands, between, comes, hands.day(), clears)), once("city", (clears) => bringCity(hands, between, comes, hands.day(), clears)), once("probes", async () => JSON.parse(await (await fetched("probes.json")).text()))]);
  city.mirrors([whole, city].flatMap(({ table }) => table.marks));
  const solid = solidOf(await treeOf([whole, city])), sound = clatter(), flock = pigeons(solid, lightAround(probes), hands.shared, sound, hands.day); await shadersOf(hands.renderer, hands.camera, flock.mesh, hands.scene);
  const water = waters([whole, city], solid, lightAround(probes), hands.shared, sound); await shadersOf(hands.renderer, hands.camera, water.group, hands.scene);
  const traffic = passing(); await shadersOf(hands.renderer, hands.camera, traffic.mesh, hands.scene);
  // Made once and kept from game to game, like all of this: a shader that is first asked for while somebody plays holds up a frame.
  const things = looseThings([whole.parts, city.parts], solid, { knock(kind, hard, at) { sound.knock(kind, hard, at); flock.hears(at, kind.loud * hard); } }), ring = landingRing(), shade = groundShade(), washing = hungWashing([whole.parts, city.parts], sound); for (const one of [things.spots, ring, shade]) await shadersOf(hands.renderer, hands.camera, one, hands.scene);
  return { things, ring, shade, washing, whole, city, solid, probes, sound, flock, water, traffic, stars: hands.night.starsAround(), legs: strider(hands.cat.coat, SIZE, solid) };
}

// over: called once she has been given back.
export function play(hands, { things, ring, shade, washing, whole, city, solid, probes, sound, flock, water, traffic, stars, legs }, over) {
  const { scene, camera, shared, cat, life } = hands, walker = roamer(solid), { me, told } = walker, eye = follower(solid), swat = swatter(walker, things), naps = [...NAPS, ...[whole, city].flatMap(({ table }) => table.marks).filter(({ what }) => what === "nap").map(({ at, turn, pose }) => ({ says: "Nap", spot: at, turn, pose: pose ?? "flop", near: 1.3 }))], night = !hands.day(), faced = new THREE.Vector3(0, 0.25, 0.97), light = lightAlong(probes, lightAround(probes), (had) => (roomAt(cat.spot) < 80 ? 0.25 : night ? Math.min(0.24, 0.10 + 1.2 * had) : 0.17), () => faced); city.dusk(night); sound.ready(); cat.voices(); traffic.begins(night); const street = streetSounds(sound, traffic.now, [whole, city].flatMap(({ table }) => table.marks), SOUNDS, night); let heard = 0;
  const drinks = drinker(walker, [whole, city], sound, () => eye.beside(me, 1, -0.24, 1.0));          // the camera goes round to her side, or her own back would hide the water
  const onHer = () => { const { uAir, uKeyWay, uKeyTint, uEdge } = cat.own; return [...uAir.value, ...uKeyWay.value, ...uKeyTint.value, uEdge.value, shared.uCatKey.value]; };          // all that makes the light on her
  const seat = { pose: "sit", mirror: false, hang: 0, hangs: 1, greets: false, close: false }, held = new Set(), stick = { x: 0, y: 0, on: false }, spot = new THREE.Vector3(), aim = new THREE.Vector3(), from = { at: camera.position.clone(), turn: camera.quaternion.clone(), view: { ...hands.view() }, tall: shared.uTall.value, sinks: 0.5 - shared.uHorizon.value, lamps: shared.uRooms.value.map((room) => room.clone()), light: onHer().map((one) => one.clone()), ends: parseFloat(hands.renderer.domElement.style.getPropertyValue("--reaches")) }, turned = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, "YXZ");
  // On an upright window the page's picture ends above the words. From there its lower edge goes down to the foot of the window (home-play.css lifts the page's own cut).
  const opens = (much) => { const { style } = hands.renderer.domElement; if (from.ends && much < 1) style.setProperty("clip-path", `inset(0 0 ${((hands.size[2] - from.ends) * (1 - much)).toFixed(1)}px 0)`, "important"); else style.removeProperty("clip-path"); };
  // asked: the way somebody was pressing when they asked her for something, her paw or a place to lie or to drink. It does not count until they let go of it or press another one, or nobody who walks up to a bed and presses E would ever see her lie down. After her paw she walks on by herself if it is still pressed (paws).
  let asked = null, presses = null; const holds_ = (paws) => { asked = presses === null ? null : { way: presses, paws }; };
  let t = 0, runs = false, here = null, nap = null, ended = false, lens = 1, ringed = 0, since = 0, quiet = 0, seen = false, fast = 0, rustle = 0, passed = 0, changes = true, come = 0, looks = null; const pressed = []; comes.value.set(0, 0); opens(0); whole.page.begins(); scene.add(whole.group, city.group, stars); city.begins();          // changes: while the game takes the page's place, come: how far that is, looks: which way her head was turned on the page
  flock.begins(); camera.far = SEES;

  // She is taken over where she is, sitting or walking through the picture. While she is still on her way there, or in the middle of a jump, it is where she would have sat down there. The camera looks into the house as the page does, so it only has to glide in.
  aim.copy(cat.spot).setY(cat.spot.y + 0.2).project(camera); const goes = cat.me.doing === "rest" || (cat.me.doing !== "fly" && Math.abs(aim.x) < 0.95 && Math.abs(aim.y) < 0.95 && aim.z < 1) ? null : cat.seats[cat.me.goal], start = goes ? spot.set(...goes.p).clone() : cat.spot, faces = goes ? goes.turn : cat.me.turn; let near = null, least = Infinity; for (let far = 0; far < Math.min(2.6, least); far += 0.4) for (let a = 0; a < 6.2; a += far ? 0.785 : 7) { const at = walker.spot(start.x + Math.cos(a) * far, start.y, start.z + Math.sin(a) * far, faces, 0.2); if (!at || Math.abs(at[1] - start.y) > 0.4) continue; const cost = far + 2 * eye.find({ at, turn: faces, low: 0 }, AHEAD); if (cost < least) { least = cost; near = at; } }
  // On the roof, beside the dome, she sets off by herself: along it, down past the pigeons, and on to the edge from where one sees the city. Whoever presses a key has her at once.
  let strolls = start.y > 8, arrives = false; near ??= [1.2, 0, 0.8]; walker.place(near, faces, goes ? 1 : cat.me.seated); seat.pose = goes ? goes.pose : cat.here.pose; if (!goes) looks = [...cat.here.head]; eye.start(me, AHEAD, true);

  // ---- what stands on the window --------------------------------------------------------------------------------------------------------
  const label = make("button", { type: "button", className: "play-label", hidden: true }), hints = make("p", { className: "play-hints" }), end = make("button", { type: "button", className: "play-end", textContent: "Stop playing" }), dip = make("div", { className: "play-dip" }), touch = window.matchMedia("(pointer: coarse)").matches, pads = make("div", { className: "play-pads", hidden: !touch }), thumb = make("div", { className: "play-stick", hidden: true }, make("i")), waits = make("p", { className: "play-waits", textContent: "Click to look around", hidden: true }), tip = make("p", { className: "play-tip", hidden: true });
  if (!touch) end.replaceChildren(make("kbd", { textContent: "Esc" }), " Stop playing");          // a mouse that is held cannot click it
  const hint = (key, does) => make("span", {}, ...keycaps(key), ` ${does}`); if (touch) hints.append("Left thumb: walk. Right thumb: look around."); else hints.append(hint("Mouse", "look"), hint("W A S D or arrows", "walk"), hint("Shift", "run"), hint("Space", "jump, climb"), hint("Click or F", "paw"), hint("M", "meow"), hint("E", "nap, drink, open"));
  const hud = make("section", { className: "play-hud", ariaLabel: "Playing as Cassie", tabIndex: -1 }, label, tip, hints, end, pads, thumb, waits); document.body.append(hud, dip); document.body.classList.add("home-playing"); hud.focus({ preventScroll: true }); const page = [...document.querySelectorAll("main, .site-header, .site-footer, .skip-link")]; for (const part of page) part.inert = true; setTimeout(() => hints.classList.add("is-gone"), touch ? 9000 : 17000);
  for (const [text, does] of [["Jump", () => { told.jumps = true; }], ["Paw", () => paw()], ["Meow", () => cat.meows()]]) { const b = make("button", { type: "button", textContent: text }); b.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); does(); }); b.addEventListener("click", (e) => { if (!e.detail) does(); }); pads.append(b); }          // a click that no finger made comes from Enter
  scene.add(ring, shade, things.spots, flock.mesh, water.group, traffic.mesh);

  // ---- what she does ------------------------------------------------------------------------------------------------------------------------
  // Where her paw meets the shutter of a closed shop or the iron gate, if she stands before one and looks at it.
  const tins = [whole, city].flatMap(({ table }) => table.marks).filter(({ what }) => what === "rattles");
  function tinBefore() {
    const [x, y, z] = me.chest.at, c = Math.cos(me.turn), s = -Math.sin(me.turn);
    for (const { at: [ax, , az], to: [bx, , bz] } of tins) { const k = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)), px = ax + (bx - ax) * k, pz = az + (bz - az) * k, far = Math.hypot(px - x, pz - z); if (far < 0.40 && Math.abs(y) < 0.6 && ((px - x) * c + (pz - z) * s) / far > 0.75) return [px, y + 0.28, pz]; } return null;
  }
  // Her paw: on the pump's handle, on what stands loose before her, on washing that hangs low enough, on tin, or in the air.
  function paw() {
    if (roam.naps || nap) return; strolls = arrives = false; holds_(true); const handle = water.pumps(me); if (handle) { swat.tap(handle); return; }
    if (!things.near(me)) { const hem = washing.hem(me), at = hem ?? tinBefore(); if (at) { swat.tap({ times: 2, place: () => washing.hem(me) ?? at, hit() { if (!hem) sound.rattle(at); } }); return; } } swat.begin(); if (swat.busy && swat.thing) known.push += 1;
  }
  // The key for a jump stands at the ring, and the one for her paw by what she could push, until somebody has used each of them often enough to know it.
  const known = { jump: 0, push: 0 }, OFTEN = 3, worded = { x: 0, y: 0 }; let near_ = null, nearIn = 0;
  function tell(dt, wanted) {
    const { target } = walker; let at = null, key = "", does = ""; nearIn -= dt; if (nearIn < 0) { nearIn = 0.15; near_ = known.push < OFTEN && me.doing === "walk" && !swat.busy ? things.near(me, 0.62) : null; }
    if (!touch && t > 2.6 && wanted && known.jump < OFTEN) { at = aim.set(...target.to); at.y += target.clings ? 0 : 0.10; key = "Space"; does = target.down ? "down" : target.clings ? "climb" : "jump"; } else if (!touch && near_ && !here) { at = aim.copy(near_.at); at.y += 0.16; key = "Click or F"; does = "paw"; }
    if (at) { at.project(camera); if (at.z >= 1 || Math.abs(at.x) > 0.96 || Math.abs(at.y) > 0.96) at = null; } tip.hidden = !at; if (!at) return; if (tip.dataset.for !== key + does) { tip.dataset.for = key + does; tip.replaceChildren(...keycaps(key), ` ${does}`); } const [vw, , deep] = hands.size, px = (at.x * 0.5 + 0.5) * vw, py = (0.5 - at.y * 0.5) * deep - 34; if (!label.hidden && Math.abs(px - worded.x) < 60 + label.offsetWidth / 2 && Math.abs(py - worded.y) < 46) { tip.hidden = true; return; } tip.style.transform = `translate(${((at.x * 0.5 + 0.5) * vw).toFixed(1)}px, ${((0.5 - at.y * 0.5) * deep).toFixed(1)}px) translate(-50%, -130%)`;
  }
  function use() { if (!here || !seen) return; strolls = arrives = false; holds_(false); if (here.spot) { nap = here; const [x, y, z] = here.spot, to = walker.spot(x, y, z, here.turn, 0.6); if (!to) { nap = null; return; } const flat = Math.hypot(to[0] - me.at[0], to[2] - me.at[2]); if (flat > 0.25 || Math.abs(to[1] - me.at[1]) > 0.2) walker.leaps.back(to, here.turn); seat.pose = here.pose; told.stays = { turn: here.turn }; return; } if (here.drinks) { drinks.begin(here); return; } if (here.types) { type(here); return; } finish(here.stop, here.href); }
  // One letter with every stroke of her paw, and the last one is the key that sends it.
  function type({ at, types }) { if (swat.busy) return; document.activeElement?.blur?.(); const where = { here: { name: "bedroom" } }; quiet = 7; eye.towards(1.78, -0.26, 1.15); swat.tap({ times: types.length + 1, place: () => [at[0] + (Math.random() - 0.5) * 0.10, at[1] - 0.10, at[2] + (Math.random() - 0.5) * 0.05], hit(n) { sound.knock(KEY, 0.35, aim.set(...at)); if (life.key({ key: types[n] ?? "Enter", preventDefault() {} }, where)) setTimeout(() => cat.meows(), 420); } }); }

  // href: the page that is opened instead. Whoever comes back from it finds this one at the room she was in.
  const whereabouts = () => STOP_OF[roomAt({ x: me.at[0], y: me.at[1] + 0.1, z: me.at[2] })] || "house"; function finish(stop = whereabouts(), href) {
    if (ended) return; ended = true; dip.classList.add("is-dark"); letGo(); setTimeout(() => { putBack(stop); const lit = () => { dip.classList.remove("is-dark"); setTimeout(() => dip.remove(), 500); }; if (href) { window.addEventListener("pageshow", lit, { once: true }); setTimeout(lit, 6000); location.href = href; } else requestAnimationFrame(lit); }, 240);
  }
  // At once and without a word, for a page that has to give up its house while she is played.
  function close() { if (closed) return; if (!ended) { ended = true; letGo(); } putBack(whereabouts()); dip.remove(); }
  const letGo = () => { for (const off of undo) off(); document.exitPointerLock?.(); };
  // The page is as it was: its own house, its colours, its words, and the cat sits at the stop that goes on.
  let closed = false; function putBack(stop) {
    if (closed) return; closed = true; things.tidy(); washing.rests(); between.value.w = 0; scene.remove(ring, shade, things.spots, whole.group, city.group, stars, flock.mesh, water.group, traffic.mesh); water.rest(); whole.page.ends(); opens(1); for (const { value, from: a } of daylight) value.copy(a); hud.remove(); for (const part of page) part.inert = false; document.body.classList.remove("home-playing"); sound.rest();
    hands.shows(true); hands.end(stop); cat.sits(stop); over();
  }

  // ---- keys, mouse and fingers -----------------------------------------------------------------------------------------------------------------
  const undo = [], on = (target, name, does, how) => { target.addEventListener(name, does, how); undo.push(() => target.removeEventListener(name, does, how)); };
  // A Mac tells nobody of a key that is let go while Cmd is down.
  on(window, "keydown", (e) => { if (e.metaKey) held.clear(); if (e.ctrlKey || e.metaKey || e.altKey) return; const code = codeOf(e); if (code === "Space" && e.target.closest?.(".play-hud button")) return; if (code === "Escape") { finish(); return; } if (!(code in KEYS) && !["Space", "ShiftLeft", "ShiftRight", "KeyE", "KeyM", "KeyF"].includes(code)) return; e.preventDefault(); e.stopPropagation(); if (e.repeat) return; held.add(code); if (code === "Space") { told.jumps = true; if (walker.target) known.jump += 1; } else if (code === "KeyE") use(); else if (code === "KeyM") cat.meows(); else if (code === "KeyF") paw(); }, { capture: true });
  on(document, "visibilitychange", () => { if (document.hidden) sound.pauses(); else sound.ready(); }); on(window, "keyup", (e) => { held.delete(codeOf(e)); }); on(window, "blur", () => { held.clear(); stick.on = false; drag = null; }); on(window, "wheel", (e) => { e.preventDefault(); if (!e.ctrlKey) eye.zoom(clamp(e.deltaY, -120, 120) * 0.0011); }, { passive: false }); on(window, "touchmove", (e) => e.preventDefault(), { passive: false });
  // Esc lets go of the mouse, and that is the end of playing. Another window in front lets go of it too: then she waits until somebody clicks here again.
  on(document, "pointerlockchange", () => { if (document.pointerLockElement) { locked = waits.hidden = true; return; } if (!locked) return; locked = false; held.clear(); setTimeout(() => { if (ended || document.pointerLockElement) return; if (document.hasFocus() && !document.hidden) finish(); else { waits.textContent = "Click to go on"; waits.hidden = false; } }, 150); }); let locked = Boolean(document.pointerLockElement), drag = null; const SPEED = 0.0023;
  // Some browsers only give the mouse away right after a click, and the shapes may have taken longer than that to come.
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) setTimeout(() => { if (!ended && !document.pointerLockElement) waits.hidden = false; }, 700);
  on(window, "mousemove", (e) => { if (document.pointerLockElement) { eye.turn(e.movementX * SPEED, e.movementY * SPEED * 0.8); if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) quietly = 0; } });
  on(window, "pointerdown", (e) => { if (e.target.closest?.(".play-hud button")) return; if (e.pointerType === "mouse") { if (document.pointerLockElement) { if (e.button === 0) paw(); } else { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), far: waits.hidden ? 0 : 99 }; waits.hidden = true; document.body.requestPointerLock?.()?.catch?.(() => {}); } return; } if (e.clientX < window.innerWidth * 0.45) { if (!stick.on) Object.assign(stick, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0, on: true }); } else drag ??= { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), far: 0 }; });
  on(window, "pointermove", (e) => { if (stick.on && e.pointerId === stick.id) { stick.x = clamp((e.clientX - stick.x0) / 52, -1, 1); stick.y = clamp((e.clientY - stick.y0) / 52, -1, 1); } else if (drag?.id === e.pointerId) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.hypot(dx, dy); eye.turn(dx * 0.006, dy * 0.005); drag.x = e.clientX; drag.y = e.clientY; } });
  for (const name of ["pointerup", "pointercancel"]) on(window, name, (e) => { if (stick.id === e.pointerId) Object.assign(stick, { x: 0, y: 0, on: false, id: null }); if (drag?.id === e.pointerId) { if (name === "pointerup" && drag.far < 8 && performance.now() - drag.at < 300) paw(); drag = null; } });
  // A phone makes no click out of a finger while another one is down, so these two listen to the finger itself.
  for (const [button, does] of [[end, () => finish()], [label, use]]) { let tapped = -1e9; button.addEventListener("pointerup", (e) => { if (e.pointerType !== "touch" || !button.contains(document.elementFromPoint(e.clientX, e.clientY))) return; tapped = performance.now(); does(); }); button.addEventListener("click", () => { if (performance.now() - tapped > 700) does(); }); }
  // Browsers do not agree on which of these signs opens a loudspeaker, and the one that began the game is long over when everything has come.
  for (const sign of SIGNS) on(window, sign, () => sound.ready(), { capture: true });

  const daylight = night ? [] : Object.entries(DAYLIGHT).map(([name, to]) => ({ value: shared[name].value, from: shared[name].value.clone(), to: new THREE.Color().setRGB(...to) }));
  let pace = 0, beside = false, quietly = 9, level = false, levelIn = 0, glance = { yaw: 0, pitch: 0, left: 2 }; const roam = {
    me, seat, naps: false, lens: 1, shown: true, proud: false, move() {},
    // The light on her, which goes over from that of the page like everything else.
    light(...all) { light(...all); if (come < 1) onHer().forEach((one, i) => one.lerp(from.light[i], 1 - come)); },
    // How her bones lie: stride.js, and the paw she is using.
    body: (turns) => legs.stride(me, pace, turns, { paw: swat.paws ? hand : null }),
    // What she does with herself just now, for cat.js: she drinks, or nothing of the kind.
    act: () => drinks.act(),
    // Her eyes: on what her paw is after, on where she will come down, over the edge she stands at, on what she could use, and else where whoever plays her looks.
    eyes(middle, out, walking) {
      if (looks) { const [yaw, pitch] = looks, to = me.turn + yaw * cat.here.side; looks = null; out.set(middle.x + Math.cos(to) * Math.cos(pitch) * 3, middle.y + Math.sin(pitch) * 3, middle.z - Math.sin(to) * Math.cos(pitch) * 3); return; }          // from there she turns her head by herself
      if (me.watches) { out.copy(me.watches); return; } if (["hang", "climb"].includes(me.doing)) { out.set(middle.x + Math.cos(me.turn) * 3, middle.y + 0.3, middle.z - Math.sin(me.turn) * 3); return; } if (["gather", "push", "fly"].includes(me.doing)) { out.set(me.ahead[0], me.ahead[1] + 0.1, me.ahead[2]); return; } if (walker.edge > 0.03) { out.set(me.at[0] + Math.cos(me.turn) * 0.75, me.at[1] - 0.8, me.at[2] - Math.sin(me.turn) * 0.75); return; }
      const way = eye.ahead(), off = Math.abs(wrap(Math.atan2(-way[2], way[0]) - me.turn)); if (here && !walking && !here.spot) { out.set(...here.at); return; }
      if (me.doing === "walk" && told.much > 0.05 && Math.abs(wrap(told.way - me.turn)) > 0.3) { const to = me.turn + clamp(wrap(told.way - me.turn), -1.25, 1.25); out.set(middle.x + Math.cos(to) * 3, middle.y - 0.25, middle.z - Math.sin(to) * 3); return; }
      const still = me.speed < 0.1 && told.much < 0.05 && !here, bird = still && flock.near(me); if (bird && Math.abs(wrap(Math.atan2(me.at[2] - bird.z, bird.x - me.at[0]) - me.turn)) < 1.5) { out.copy(bird); return; }
      if (still && off < 1.5) { const a = Math.atan2(-way[2], way[0]) + glance.yaw; out.set(middle.x + Math.cos(a) * 4, middle.y + clamp(way[1] + 0.12 + glance.pitch, -0.7, 0.7) * 4, middle.z - Math.sin(a) * 4); return; }
      if (off < 1.5) out.set(middle.x + way[0] * 4, middle.y + clamp(way[1] + 0.12, -0.6, 0.7) * 4, middle.z + way[2] * 4); else if (walking) out.set(me.at[0] + Math.cos(me.turn) * 3, middle.y - 0.2, me.at[2] - Math.sin(me.turn) * 3); else out.copy(camera.position); if (walking) out.lerp(aim.set(me.at[0] + Math.cos(me.turn + me.chestWay * 1.6) * 3, middle.y - 0.25, me.at[2] - Math.sin(me.turn + me.chestWay * 1.6) * 3), 0.6);
    }
  };
  let hand = null; const chest = new THREE.Vector3(), goes_ = new THREE.Vector3(), flown = ["fly", "land", "hang", "push"];

  function look(dt, now, moves) {
    dt = Math.min(dt, 0.05); quietly += dt; if ((glance.left -= dt) < 0) glance = Math.random() < 0.35 ? { yaw: 0, pitch: 0, left: 1.4 + 2 * Math.random() } : { yaw: (Math.random() - 0.5) * 1.5, pitch: (Math.random() - 0.6) * 0.5, left: 0.7 + 1.6 * Math.random() }; let forth = 0, side = 0; for (const code of held) if (code in KEYS) { forth += KEYS[code][0]; side += KEYS[code][1]; } if (stick.on) { forth = -stick.y; side = stick.x; } runs = held.has("ShiftLeft") || held.has("ShiftRight") || (stick.on && Math.hypot(stick.x, stick.y) > 0.97);
    // A game controller: left stick to walk, right stick to look, A to jump, X for the paw, B or Y to use something, a trigger to run, Back to meow, Start to stop.
    const pad = [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected && p.mapping === "standard"); if (pad) { const [lx, ly, rx, ry] = pad.axes.map((v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84)), down = (i) => pad.buttons[i]?.pressed === true, once = (i, does) => { if (down(i) && !pressed[i]) does(); pressed[i] = down(i); }; if (lx || ly) { forth = -ly; side = lx; } eye.turn(rx * dt * 2.8, ry * dt * 2.0); once(0, () => { told.jumps = true; }); once(2, paw); once(1, use); once(3, use); once(8, () => cat.meows()); once(9, () => finish()); if (ended) return; if (down(7) || down(6) || down(10)) runs = true; } else pressed.length = 0;          // one that is taken away has let go of everything
    presses = forth || side ? Math.atan2(side, forth) : null; if (asked) { if (presses === null || Math.abs(wrap(presses - asked.way)) > 0.6 || (asked.paws && swat.done)) asked = null; else forth = side = 0; }
    const much = Math.min(1, Math.hypot(forth, side)), way = eye.eye.yaw - Math.atan2(side, forth); if (nap && (much > 0.05 || told.jumps)) { nap = null; roam.naps = false; } told.errand = false; told.much = t < 0.55 ? 0 : much; told.way = way; told.forth = much > 0.05 ? forth : null; told.aside = much > 0.05 ? side : null; told.runs = runs; told.holds = held.has("Space") || pressed[0] === true; if (strolls) { const gone = near[2] - me.at[2]; if (much > 0.05 || held.size || told.jumps) strolls = false; else if (gone > 7.73 || t > 9) { strolls = false; arrives = true; } else if (t > 0.5) { told.much = 1; told.way = AHEAD; if (gone > 2.1 && me.at[1] > 8 && me.doing === "walk") walker.leaps.down(AHEAD, true, 3.7); } } if (arrives && (held.size || much > 0.05 || told.jumps || quietly < 0.8)) arrives = false; if (arrives && me.speed < 0.1) { arrives = false; eye.towards(AHEAD - 0.12, -0.05); } hand = swat.update(dt); drinks.update(dt, much > 0.05 || told.jumps || swat.busy || cat.saying.t === 0); if (swat.paws && swat.thing && !beside && quietly > 0.8) { beside = true; eye.beside(me, swat.falls); } else if (!swat.busy) beside = false; pace = dt;
    const air = me.doing === "fly", bounds = me.doing === "climb" ? Math.floor(me.jump.beat * 2) : null; walker.move(dt); if (me.doing === "climb" && Math.floor(me.jump.beat * 2) !== bounds) sound.claws(cat.spot); if (air && me.doing !== "fly") sound.paws(clamp(me.fell / 6, 0.12, 1), cat.spot);
    // Whatever lies in her way is pushed along by her chest.
    if (me.speed > 0.2 && me.doing === "walk") { const c = Math.cos(me.turn), s = Math.sin(me.turn); chest.set(me.chest.at[0] + c * 0.10, me.chest.at[1] + 0.08, me.chest.at[2] - s * 0.10); things.touch(chest, 0.075, goes_.set(c * me.speed * 1.35, 0.12 * me.speed, -s * me.speed * 1.35)); } things.update(dt); flock.update(dt, me); water.update(me); traffic.update(dt); if (now - heard > 90) { street.update(Math.min(1, (now - heard) / 1000), camera.position, me); sound.hears(); heard = now; } if (told.stays && !nap) told.stays = null;
    // On level ground she has a soft dark spot under her, and flying a shadow far below. Not on the top of a wall or on stairs: there it would stick out into the air.
    { const flying = flown.includes(me.doing), c = Math.cos(me.turn), sn = Math.sin(me.turn), even = (y) => [[0.29, 0], [-0.29, 0], [0, 0.18], [0, -0.18]].every(([d, w]) => { const g = solid.floor(me.at[0] + c * d + sn * w, y + 0.06, me.at[2] - sn * d + c * w, 0.09); return g !== null && Math.abs(g - y) < 0.02; }); levelIn -= dt;
      const f = flying ? solid.floor(me.at[0], me.at[1] + 0.15, me.at[2], 9) : me.at[1]; if (levelIn < 0) { levelIn = flying ? 0.03 : 0.08; level = f !== null && me.doing !== "climb" && even(f); } const high = f === null ? 9 : me.at[1] - f, dark = f === null || !level ? 0 : !flying ? 0.36 : 0.36 + 0.06 * soft(high / 0.25) - 0.42 * clamp(high / 7); shade.material.uniforms.uDark.value += (dark - shade.material.uniforms.uDark.value) * (1 - Math.exp(-dt * 14)); shade.visible = shade.material.uniforms.uDark.value > 0.01; if (f !== null) { shade.position.set(me.at[0], f + 0.01, me.at[2]); shade.rotation.y = me.turn; } }
    // The list on the floor moves under her paws.
    rustle -= dt; if (rustle < 0 && me.speed > 0.3 && me.at[1] < 0.12 && me.doing === "walk" && ((Math.abs(me.at[0] - LIST) < 0.32 && me.at[2] > -2.8 && me.at[2] < 1.3) || (me.at[0] < -4 && me.at[0] > -9.6 && me.at[2] > 0.62 && me.at[2] < 1.28))) { rustle = 0.42; shared.uCatPat.value.set(me.at[0] + Math.cos(me.turn) * 0.18, 0.03, me.at[2] - Math.sin(me.turn) * 0.18, shared.uTime.value); sound.paper(cat.spot); } if (nap && me.seated > 0.9) roam.naps = true; if (!nap && me.seated === 0) seat.pose = "sit";
    // Strolling along she carries her tail high.
    passed = me.doing === "walk" && me.speed > 0.4 && me.speed < 2.4 && me.duck < 0.2 ? passed + dt : 0; me.tailUp = (me.tailUp ?? 0) + (soft((passed - 0.9) / 0.8) - (me.tailUp ?? 0)) * (1 - Math.exp(-dt * (passed ? 2.2 : 6)));

    eye.drift(dt, roam.naps);
    // The camera: from where the page had it to behind her, then with her. When she runs flat out it sees a little wider.
    fast += (soft((me.speed - 2.4) / 1.6) * (air ? 0 : 1) - fast) * (1 - Math.exp(-dt * 3.5)); thumb.hidden = !stick.on; if (stick.on) { thumb.style.transform = `translate(${stick.x0}px, ${stick.y0}px)`; thumb.firstElementChild.style.transform = `translate(${(stick.x * 34).toFixed(1)}px, ${(stick.y * 34).toFixed(1)}px)`; }
    t += dt; const k = moves ? soft(t / FLIES) : 1, { at, seen: yaw, tilted: pitch } = eye.update(dt, me, stick.on || !side ? 0 : forth ? 1 : 0.35, walker.atEdge && me.doing === "walk" ? walker.leaps.drop(told.way) ?? 0 : 0), [vw, vh, deep] = hands.size, wide = vw / deep, fov = (wide < 0.9 ? 72 : LENS) + 10 * fast + wider(eye.eye.near), tall = mix(vh, deep, k); euler.set(pitch, yaw - Math.PI / 2, 0); turned.setFromEuler(euler); camera.fov = mix(28, fov, k); camera.near = mix(0.4, 0.05, k); camera.aspect = vw / tall; if (t < 2.5) for (const { value, from: a, to } of daylight) value.lerpColors(a, to, soft(t / 1.6)); whole.lights.update(dt, moves); city.lights.update(dt, moves); city.sees(shared.uWindow.value.y / (2 * Math.tan((camera.fov * Math.PI) / 360))); spot.set(...at); camera.position.lerpVectors(from.at, spot, k); camera.quaternion.slerpQuaternions(from.turn, turned, k); camera.setViewOffset(vw, tall, -from.view.right * vw * (1 - k), -from.view.down * vh * (1 - k), vw, deep); camera.updateMatrixWorld(); city.follows(camera.position);
    // The game comes into the page's picture: first the painted roofs go, then the neighbours come where they were, and one star after the other. The far half of the road waits until the camera passes the edge of it, because until then one would see where it ends.
    if (changes) { changes = moves && t < FLIES; come = changes ? soft(t / 0.9) : 1; if (changes) { comes.value.set(come, Math.min(come, soft((city.edge - camera.position.z) / 4.5))); whole.page.pales(soft(t / 0.3), come); } else { comes.value.set(1, 1); whole.page.ends(); } opens(come); stars.geometry.setDrawRange(0, Math.round(come * stars.geometry.attributes.position.count)); things.spots.visible = !changes; }
    faced.copy(camera.position).sub(cat.middle).normalize();
    lens = Math.tan((camera.fov * Math.PI) / 360) / TAN; api.lens = roam.lens = lens; const up = Math.tan((camera.fov * Math.PI) / 360); euler.setFromQuaternion(camera.quaternion); shared.uTall.value = mix(from.tall, 2 * up * 55, k); shared.uHorizon.value = 0.5 - Math.tan(clamp(euler.x, -1.3, 1.3)) / (2 * up) - (camera.position.y * k) / shared.uTall.value - (1 - k) * from.sinks; roam.shown = camera.position.distanceTo(cat.middle) > 0.2 && (t < FLIES || eye.eye.gap > 0.23);

    between.value.set((me.hips.at[0] + me.chest.at[0]) / 2, (me.hips.at[1] + me.chest.at[1]) / 2 + 0.27, (me.hips.at[2] + me.chest.at[2]) / 2, soft((t - 0.6) / 0.9) * (1 + eye.eye.hides)); whole.rustles(dt, between.value, clamp(me.speed * 0.4 + (me.doing === "climb" ? 0.7 : 0)));
    // What she could do here. The words stand beside the thing itself, or at the edge of the picture where that is a little beyond it: a board on the wall is higher than whoever walks behind a cat looks.
    quiet -= dt; since -= dt; if (since < 0) { since = 0.12; here = null; let best = Infinity; if (!roam.naps && !nap && !drinks.busy && me.doing !== "fly" && t > FLIES) for (const p of [...PLACES, ...naps, ...drinks.places]) { if (p.over && me.at[1] < p.over) continue; if (p.rides) { const { x } = whole.parts[p.rides].position; p.at[0] = x + 0.1; if (Math.abs(x - PLACE[WORKSHOP][0]) > 2) continue; } const [x, y, z] = p.from || p.at || p.spot, dx = x - me.at[0], dz = z - me.at[2], d = Math.hypot(dx, dz); if (d > p.near || Math.abs((p.at || p.spot)[1] - me.at[1] - 0.5) > (p.rides ? 2.2 : 1.6) || roomAt({ x, y, z }) !== roomAt({ x: me.at[0], y: me.at[1] + 0.05, z: me.at[2] }) && z < 0.3 || p.spot && !solid.sees(me.at[0], me.at[1] + 0.35, me.at[2], x, y + 0.30, z)) continue; const cost = d + (p.spot ? (d < 0.3 ? -0.4 : 0.45) : p.rides ? -0.6 : 0) + Math.abs(wrap(Math.atan2(-dz, dx) - me.turn)) * 0.15; if (cost < best) { best = cost; here = p; } } }
    if (here) { const p = here.at || here.spot, off = wrap(Math.atan2(camera.position.z - p[2], p[0] - camera.position.x) - yaw); seen = Math.abs(off) < 1.05; spot.set(p[0], here.spot ? Math.max(p[1] + 0.4, Math.hypot(p[0] - me.at[0], p[2] - me.at[2]) < 0.8 ? me.at[1] + 0.82 : 0) : p[1] + (here.lifts ?? 0.28), p[2]); const above = spot.y > camera.position.y; spot.project(camera); if (spot.z >= 1 || Math.abs(spot.y) > 2) { spot.x = -Math.tan(clamp(off, -1.2, 1.2)) / (up * camera.aspect); spot.y = above ? 1 : -1; } const edge = 1 - Math.min(1, (label.offsetWidth + 24) / vw); spot.x = clamp(spot.x, -edge, edge); // Clear of what stands in the corners: the button that ends it, and on a phone the three for her paws.
      spot.y = clamp(spot.y, -1 + 2 * (touch ? 250 : 90) / deep, 1 - 2 * 92 / deep); label.hidden = !seen || swat.busy || (quiet > 0 && Boolean(here.types)); if (label.dataset.for !== here.says) { label.dataset.for = here.says; label.replaceChildren(...(touch ? [here.says] : [make("kbd", { textContent: "E" }), ` ${here.says}`])); } worded.x = (spot.x * 0.5 + 0.5) * vw; worded.y = (0.5 - spot.y * 0.5) * deep; label.style.transform = `translate(${((spot.x * 0.5 + 0.5) * vw).toFixed(1)}px, ${((0.5 - spot.y * 0.5) * deep).toFixed(1)}px) translate(-50%, -50%)`; } else { label.hidden = true; seen = false; }
    // Where she would land, once there is something to jump on, or down to from high up.
    const { target } = walker, wanted = target && (target.rise >= -0.27 || target.down) && me.doing === "walk" && !swat.busy && !drinks.busy ? 1 : 0; ringed += (wanted - ringed) * (1 - Math.exp(-dt * 10)); if (target && wanted) { ring.position.lerp(spot.set(...target.to).setY(target.to[1] + (target.clings ? 0 : 0.012)), ringed < 0.15 ? 1 : 1 - Math.exp(-dt * 16)); ring.quaternion.setFromUnitVectors(ring.up, goes_.set(target.clings ? -Math.cos(target.way) : 0, target.clings ? 0 : 1, target.clings ? Math.sin(target.way) : 0)); } ring.material.opacity = 0.75 * ringed; ring.visible = ringed > 0.02; ring.scale.setScalar((1 + 0.08 * Math.sin(now / 240)) * clamp(camera.position.distanceTo(ring.position) / 2.2, 1, 3.5)); tell(dt, Boolean(target && wanted));
  }
  const right = new THREE.Vector3(); sound.ear = (at) => { right.setFromMatrixColumn(camera.matrixWorld, 0); spot.copy(at).sub(camera.position); return { far: spot.length(), side: spot.dot(right) / Math.max(0.3, spot.length()) }; };
  const api = { look, follow() { whole.follow(); if (come < 1) shared.uRooms.value.forEach((room, i) => room.lerp(from.lamps[i], 1 - come)); washing.update(pace, me, hand); }, close, roam, lens: 1, solid, walker, eye, things, city, legs, swat, water, drinks, washing, places: PLACES, naps, held, paw, use, finish, get here() { return here; } }; whole.lights.update(1, false); city.lights.update(1, false); hands.begin(api); return api;          // what has come of the light is there at once, the rest comes in softly
}
