// ABOUTME: The tour of the house. The page's own scroll takes one camera through it; the words are plain page text beside it.
// ABOUTME: Every [data-stop] section of the page is a place to stand. The camera stays while the section's words are there and travels in between.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { FOV, FRONT, FRONTS, GARAGE, OUTSIDE, ROOMS, ROOM_OF, STREET, STUDY, BEDROOM, STAIRS, WORKSHOP, KITCHEN, HALL, MIRROR } from "./plan.js";
import { TAN, clamp, closeness, hides, layOut, lookFrom, mix, onTheWay, opening, shows, soft, stand, where } from "./way.js";
import { fillHouse, planHouse } from "./house.js";
import { faceOfDots } from "./dots.js";
import { nightSky } from "./night.js";
import { fontsForHouse, paintList, pictures, readList } from "./paint.js";
import { bulbs, steam } from "./glow.js";
import { bringToLife } from "./life.js";
import { bringCat } from "./cat.js";
import { knockAway } from "./knock.js";
import { handOver } from "./handover.js";
import { forget, nextFrame, picturesOf, shadersOf, warm } from "./warm.js";
import { LEVELS, keepPace, levelFor } from "./pace.js";

// The face stands in the sky over the courtyard and its tree. eye: the place on the first screen from which it is seen as in the photo.
const FACE = { x: 0, y: 13.9, z: -4.6, high: 8.0, deep: 1.9, eye: [0, 7.45, 21.9] };
// When each room's lamps come on while the dots of the face fall into the house: shares of the fall, from the top of the house down.
const LIT_AT = { [BEDROOM]: 0.56, [STUDY]: 0.6, [STAIRS]: 0.65, [FRONT]: 0.68, [WORKSHOP]: 0.7, [KITCHEN]: 0.75, [HALL]: 0.8, [GARAGE]: 0.85, [STREET]: 0.9 };
// Parts that are seen from more than their own room.
const EVERYWHERE = new Set(["house", "panes", "todoList", "train"]);

// In an upright window the picture is small and a phone's dots are fine: so much sharper than the LEVELS say it is drawn there. And the camera sets off for the next stop when no more than so much is left of the words of this one, in dots of the window.
const [FINER, LEAVES] = [1.6, 200];
const files = new URL("../../../", import.meta.url).href;
// For taking pictures: ?still shows every stop as it is once everything has come to rest.
const still = /[?&]still\b/.test(location.search);

// canvas: one with a WebGL 2 context. giveUp: called when a file of the house does not arrive. get: hands out a file of the house by its name (home.js).
// Hands back how to rest while the window has no room for the house, how to wake again, and how to end it.
export function startTour(canvas, giveUp, get) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false });
  renderer.toneMapping = THREE.AgXToneMapping; renderer.setClearColor(0x000000, 1);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.4, 260), colour = () => ({ value: new THREE.Color() });
  const nothing = Object.assign(new THREE.DataTexture(new Uint8Array(4).fill(255), 1, 1), { needsUpdate: true });     // until the cat is here to throw a shadow
  const shared = { uTime: { value: 0 }, uWindow: { value: new THREE.Vector2(1, 1) }, uSkyHigh: colour(), uSkyLow: colour(), uSkyGlow: colour(), uHorizon: { value: 0 }, uTall: { value: 1 }, uLampTint: colour(), uSkyTint: colour(), uSunTint: colour(), uScreenTint: colour(), uRooms: { value: Array.from({ length: ROOMS }, () => new THREE.Vector4()) },
    uCatShade: { value: nothing }, uCatUnder: { value: nothing }, uCatShadeFrom: { value: new THREE.Matrix4() }, uCatUnderFrom: { value: new THREE.Matrix4() }, uCatSpot: { value: new THREE.Vector4() }, uCatDeep: { value: new THREE.Vector4(1, 1, 1, 1) }, uCatKey: { value: new THREE.Vector2() }, uCatOver: { value: new THREE.Vector4(1, 0, 0, 0) }, uCatPat: { value: new THREE.Vector4(0, -99, 0, -99) }, uGlass: { value: new THREE.Vector4(...MIRROR) } };
  const night = nightSky(shared); scene.add(night.group);
  const rooms = Array.from({ length: ROOMS }, () => ({ level: 0, lamp: 0, screen: 0, gone: 1 }));
  const face = faceOfDots(FACE, shared); let house = null, cat = null, glow = null, vapour = null, life = null, day = false;

  // ---- the theme: the page's own colours make it night or day --------------------------------------------------------------
  function readTheme() {
    const css = getComputedStyle(document.body), token = (name) => new THREE.Color().setStyle(css.getPropertyValue(name).trim() || "#000", THREE.SRGBColorSpace);
    const [bg, deep, text, accent, amber] = ["--bg", "--bg-deep", "--text", "--cyan", "--amber"].map(token);
    day = bg.r * 0.2126 + bg.g * 0.7152 + bg.b * 0.0722 > 0.4;
    const shown = (c) => c.clone().convertLinearToSRGB();     // the sky and the dots are written straight to the screen
    if (day) {
      shared.uSkyHigh.value.copy(shown(bg).lerp(shown(accent), 0.10)); shared.uSkyLow.value.copy(shown(bg)); shared.uSkyGlow.value.setRGB(0.02, 0.015, 0);
      shared.uLampTint.value.setRGB(1, 0.80, 0.55).multiplyScalar(0.75); shared.uSkyTint.value.setRGB(0.86, 0.93, 1).multiplyScalar(1.25); shared.uSunTint.value.setRGB(1, 0.93, 0.82).multiplyScalar(1.15); shared.uScreenTint.value.setRGB(0.5, 0.72, 1).multiplyScalar(0.5);
      night.city.uCity.value.copy(shown(bg).lerp(shown(text), 0.16)); night.stars.uLoud.value = 0; night.lamps.uLoud.value = 0;
    } else {
      const moon = accent.clone().lerp(new THREE.Color(0.35, 0.55, 1), 0.5); moon.multiplyScalar(1 / Math.max(moon.r, moon.g, moon.b)).lerp(new THREE.Color(1, 1, 1), 0.42);
      shared.uSkyHigh.value.copy(shown(deep).lerp(shown(bg), 0.55)); shared.uSkyLow.value.copy(shown(bg).lerp(shown(accent), 0.17)); shared.uSkyGlow.value.copy(shown(amber)).multiplyScalar(0.07);
      shared.uLampTint.value.setRGB(1, 0.70, 0.40).multiplyScalar(2.75); shared.uSkyTint.value.copy(moon).multiplyScalar(0.20); shared.uSunTint.value.copy(moon).multiplyScalar(0.15); shared.uScreenTint.value.setRGB(0.42, 0.7, 1).multiplyScalar(1.6);
      night.city.uCity.value.copy(shown(deep).lerp(shown(bg), 0.25)); night.stars.uLoud.value = 0.7; night.stars.uInk.value.copy(shown(text)); night.lamps.uLoud.value = 0.6; night.lamps.uInk.value.copy(shown(amber).lerp(new THREE.Color(1, 0.9, 0.72), 0.45));
    }
    const dots = face.uniforms; dots.uInk.value.copy(shown(text)); dots.uSpark.value.copy(day ? shown(accent) : shown(amber).lerp(new THREE.Color(1, 0.95, 0.85), 0.35)); dots.uDay.value = day ? 1 : 0; face.points.material.blending = day ? THREE.NormalBlending : THREE.AdditiveBlending;
    if (glow) { glow.uniforms.uLoud.value = day ? 0.16 : 0.55; vapour.uniforms.uInk.value.set(day ? "#ffffff" : "#fff0da"); }
  }

  // ---- the page as stops ------------------------------------------------------------------------------------------------------
  const sections = [...document.querySelectorAll("[data-stop]")], order = Object.fromEntries(sections.map((section, i) => [section.dataset.stop, i]));
  // vw, vh: how large the picture is. upright: it is the upper part of a window that is taller than wide, and the words lie under it (home-house.css says so). deep: how far down it can open there; edge: how far down it reaches now (opening in way.js).
  let vw = 1, vh = 1, deep = 1, edge = 1, stops = [], tall = 0, upright = false, [sharpest, hairs] = LEVELS[0]; const finer = () => (upright ? FINER : 1);
  // How many dots the canvas has to a dot of the window. Setting it makes the canvas anew, and an empty one, so it is only done when it changes and right before something is drawn on it.
  let laidOut = ""; function sharpen() { const ratio = Math.min(window.devicePixelRatio || 1, sharpest * finer()), size = `${vw} ${deep} ${ratio}`; if (size === laidOut) return; laidOut = size; renderer.setPixelRatio(ratio); renderer.setSize(vw, deep, false); renderer.getDrawingBufferSize(shared.uWindow.value); night.stars.uRatio.value = ratio; }
  function measure() {
    names = null; upright = getComputedStyle(canvas).getPropertyValue("--layout").trim() === "upright"; vw = window.innerWidth; vh = upright ? shade.offsetHeight : window.innerHeight; deep = upright ? canvas.clientHeight : vh; const scrolled = window.scrollY, header = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop); camera.aspect = vw / vh; camera.updateProjectionMatrix();
    // Where a link to each stop lands, in dots from the window's top: that is where its words stand once they have arrived. Whose words land higher up take that much of the picture's foot.
    const lands = sections.map((section) => header + parseFloat(getComputedStyle(section).scrollMarginTop)), lowest = Math.max(...lands);
    stops = layOut(sections.map((section, i) => {
      const box = section.getBoundingClientRect(), stop = { name: section.dataset.stop, top: box.top + scrolled, height: box.height, share: Number(section.dataset.share || 0.62) }; if (!upright) return stop;
      const foot = section.firstElementChild.getBoundingClientRect().bottom + scrolled, words = section.querySelector(".home-words").offsetHeight; stop.from = Math.max(0, stop.top - lands[i]); stop.to = Math.max(stop.from, foot - lands[i] - Math.min(words, LEAVES)); stop.cut = lowest - lands[i]; return stop;
    }), vw, vh, upright);
    tall = document.documentElement.scrollHeight; roadAt = road ? road.getBoundingClientRect().top + scrolled : Infinity; if (marks) { const { top, height } = marks.getBoundingClientRect(); marksAt = [top + scrolled, height]; } for (const one of words) one.room = clamp(one.element.getBoundingClientRect().top - one.pin.getBoundingClientRect().top - 60, 24, vh * 0.26);
  }
  let at = null;
  function aim(view, px, py) {
    at = stand(view, px, py, vw, vh, edge); camera.position.set(at.x, at.y, at.z); camera.setViewOffset(vw, vh, -at.right * vw, -at.down * vh, vw, deep); camera.updateMatrixWorld();
    const high = 2 * TAN * (at.z + 30); shared.uTall.value = (high * deep) / vh; shared.uHorizon.value = 1 - ((0.5 + at.down + at.y / high) * vh) / deep;
  }

  // A jump to another part of the page: a room picked from the picture of the house, or the browser's way back. The camera flies there directly instead of rushing through every room in between, and the words there appear when
  // it has nearly arrived.
  let fly = null, view = null, stood = window.scrollY, picked = -1e9; const LANDS = 0.6;
  function looking(w, dt, moves) {
    const to = lookFrom(w); if (fly && moves) { fly.t += dt / fly.long; if (fly.t > LANDS) document.body.classList.remove("home-flying"); if (fly.t < 1) return (view = onTheWay(fly.from, to, fly.t)); } if (fly) { fly = null; document.body.classList.remove("home-flying"); } return (view = to);
  }
  window.addEventListener("popstate", () => { picked = performance.now(); });
  function jumped(target, moves) {
    const far = Math.abs(target - stood); stood = target; if (far < (performance.now() - picked < 400 ? 2 : window.innerHeight * 1.5) || !moves || !view) return false; picked = -1e9; const to = lookFrom(where(stops, target)); fly = { from: { ...view }, t: 0, long: 1 + 0.02 * Math.hypot(to.x - view.x, to.y - view.y, (to.z - view.z) * 0.4) }; document.body.classList.add("home-flying"); return true;
  }

  // ---- the pointer --------------------------------------------------------------------------------------------------------------
  const pointer = { nx: 0, ny: 0, sx: 0, sy: 0, here: false, moved: -1e9, speed: 0 }, ray = new THREE.Vector3(), spot = new THREE.Vector3();
  let lastX = null, touching = false;
  const point = (e) => { pointer.nx = (e.clientX / vw) * 2 - 1; pointer.ny = (e.clientY / deep) * 2 - 1; pointer.here = true; pointer.moved = performance.now(); };
  window.addEventListener("pointermove", point, { passive: true });
  // A click on the cat. What is a link or a field of the page stays one.
  const poke = (e) => { if (!cat || resting || playing || e.target.closest?.("a, button, input, select, textarea, label")) return; point(e); if (cat.under(reach)) cat.call(true); };
  // A finger that only taps the page. Safari on an iPhone tells of no click where there is nothing to click, so the finger is followed by itself, and a click that comes after it is the same tap again. It is gone as soon as it is lifted, or the browser scrolls with it.
  let finger = null; const lifted = () => { if (finger) pointer.here = false; };
  window.addEventListener("pointerdown", (e) => { finger = e.pointerType === "touch" ? { x: e.clientX, y: e.clientY, at: performance.now() } : null; }); window.addEventListener("pointercancel", lifted);
  window.addEventListener("pointerup", (e) => { if (finger && performance.now() - finger.at < 500 && Math.hypot(e.clientX - finger.x, e.clientY - finger.y) < 12) poke(e); lifted(); });
  window.addEventListener("click", (e) => { if (!finger) poke(e); });
  // She slaps the pointer out of the window. While it is gone nobody is there for her. A finger does not fly.
  const slapped = (across, up) => { if (finger) return; knockAway(((pointer.nx + 1) / 2) * vw, ((pointer.ny + 1) / 2) * deep, across, up).then(() => { pointer.here = false; }); };
  document.documentElement.addEventListener("pointerleave", () => { pointer.here = false; });
  // Where the pointer is in the house, z metres deep.
  const reach = (z, out) => { ray.set(pointer.nx, -pointer.ny, 0.5).unproject(camera).sub(camera.position); return out.copy(camera.position).addScaledVector(ray, (z - camera.position.z) / ray.z); };

  // How well a place is hidden from the visitor for the cat, 0.3 m round the middle of her body: where nobody sees her she needs no time between two rooms (travel.js).
  const unseen = ([x, y, z]) => hides(at, [x, y + 0.3, z], 0.3, vw, vh);

  // ---- each room's lamps ----------------------------------------------------------------------------------------------------------
  let hovered = -1, arrived = 0;
  function light(w, fall, dt, moves) {
    // On a long way past other rooms those are half lit, or one would travel along a dark house.
    const passing = w.going ? 0.42 * clamp((Math.abs(w.next.wide.x - w.here.near.x) - 7) / 8) * Math.sin(Math.PI * w.going) ** 2 : 0, t = soft(w.going), quick = moves ? 1 - Math.exp(-dt * 10) : 1; arrived = house ? (moves ? Math.min(1, arrived + dt / 0.9) : 1) : 0;
    for (let r = 0; r < ROOMS; r += 1) {
      let lamp = w.going ? mix(w.here.plan.lamps[r], w.next.plan.lamps[r], t) : w.here.plan.lamps[r];
      lamp = Math.max(lamp, passing);
      // The dots bring the light: until they land the rooms are dark. Then whatever room the visitor points at stands out.
      if (r in LIT_AT && fall < 1) lamp = soft((fall - LIT_AT[r]) / 0.12);
      if (hovered >= 0 && w.here.name === "house" && r in LIT_AT && r !== STREET) lamp *= r === hovered ? 1.35 : r === FRONT ? 0.6 : 0.45;
      const room = rooms[r]; room.level = r === OUTSIDE ? 1 : mix(room.level, lamp, quick); room.lamp = room.level; if (r !== GARAGE) room.screen = room.lamp; room.gone = 1 - soft(arrived); shared.uRooms.value[r].set(room.lamp, room.screen, room.gone, 0);
    }
  }

  // ---- the rooms as links, laid over the whole house ----------------------------------------------------------------------------
  const links = [...document.querySelectorAll("[data-room]")].map((link) => ({ link, room: ROOM_OF[link.dataset.room], front: FRONTS[ROOM_OF[link.dataset.room]] }));
  for (const { link, room } of links) { for (const on of ["pointerenter", "focus"]) link.addEventListener(on, () => { hovered = room; }); for (const off of ["pointerleave", "blur"]) link.addEventListener(off, () => { hovered = -1; });
    link.addEventListener("click", () => { picked = performance.now(); hovered = -1; });
  }
  let laid = "", names = null;          // names: how wide the name of each room is, for as long as the window and its letters stay the same
  function layLinks(w, fall, scrolled) {
    const shown = w.here.name === "house" ? (w.going ? 1 - soft(w.going * 4) : soft((fall - 0.9) / 0.1)) * soft(arrived) * (fly ? soft((fly.t - LANDS) / (1 - LANDS)) : 1) : 0; const slid = upright ? 0 : Math.max(0, scrolled - w.here.to);     // how far the section has already scrolled on; under an upright picture they are laid over the window and not over the section
    const key = shown < 0.02 ? "none" : `${shown.toFixed(2)} ${slid.toFixed(0)} ${at.x.toFixed(3)} ${at.y.toFixed(3)} ${at.z.toFixed(2)} ${at.right.toFixed(4)} ${at.down.toFixed(4)} ${vw} ${vh}`; if (key === laid) return; laid = key;
    const [left, right, , top] = shows(at, 0, vw, vh), across = vw / (right - left); names ??= links.map(({ link }) => link.firstElementChild.offsetWidth);
    for (const [i, { link, front: [x0, x1, y0, y1] }] of links.entries()) {
      // As much of the room as the window shows, but room for its name inside the window in any case. While less than that is to be seen of a room, it has none.
      const from = Math.max(0, (x0 - left) * across), part = Math.min(vw, (x1 - left) * across) - from, there = key !== "none" && part > Math.min((x1 - x0) * across, names[i] + 8) - 1, wide = Math.max(part, names[i] + 4), begins = clamp(from + (part - wide) / 2, 0, vw - wide); link.style.visibility = there ? "visible" : "hidden"; if (!there) continue;
      link.style.opacity = shown.toFixed(2); link.style.transform = `translate(${begins.toFixed(1)}px, ${((top - y1) * across + slid).toFixed(1)}px)`; link.style.width = `${wide.toFixed(1)}px`; link.style.height = `${((y1 - y0) * across).toFixed(1)}px`;
    }
  }

  // Close to a thing, the room runs on under the words. That side of the window goes dark then, as it does away from a lamp: only while there are words, so on the way between two rooms the house is as bright as it is.
  const shade = document.querySelector(".home-shade"), dusk = { left: 0, right: 0, wide: 0 }; let shaded = "";
  function darken(w, dt, moves) {
    const part = ({ plan }, k) => (plan.shade ? mix(plan.shade[0], plan.shade[1], k) : 0), sides = { left: 0, right: 0 }; if (words[w.i].there === "") sides[w.here.plan.words] = part(w.here, closeness(w.hold));
    if (w.going && words[w.i + 1].there === "") sides[w.next.plan.words] = Math.max(sides[w.next.plan.words], part(w.next, 0));
    const reaches = ({ plan }) => plan.wide || 0, wide = w.going ? mix(reaches(w.here), reaches(w.next), soft(w.going)) : reaches(w.here), soon = moves ? 1 - Math.exp(-dt * (fly ? 5 : 9)) : 1; for (const [name, value] of Object.entries({ ...sides, wide })) dusk[name] += (value - dusk[name]) * soon; const values = dusk, key = Object.values(values).map((v) => v.toFixed(2)).join(" "); if (key === shaded || !shade) return; shaded = key; for (const [name, value] of Object.entries(values)) shade.style.setProperty(`--${name}`, value.toFixed(2));
  }

  // In an upright window the picture's lower edge moves: down on the way from one stop to the next, up again for the words, and further up where they need more room (--cut in home-house.css). What lies under it is not drawn.
  // Such values go to the elements that use them: told to the whole page, they have the browser work out every element's style again, 7 ms a frame on a slow phone.
  const tell = (elements, name, value) => { for (const element of elements) if (value === "") element?.style.removeProperty(name); else element?.style.setProperty(name, value); };
  let reaches = ""; function moveEdge() { renderer.setScissorTest(upright); if (upright) renderer.setScissor(0, deep - edge, vw, edge); const now = upright ? `${edge.toFixed(1)}px` : ""; if (now === reaches) return; reaches = now; tell([canvas, shade], "--reaches", now); }
  // And the first words stand on the picture there. They are gone before they get to his face, and nobody taps on what is not to be seen.
  const first = document.querySelector(".home-door .home-words"); let door = ""; function openDoor(scrolled) { const left = upright ? clamp(1 - (scrolled - 6) / (vh * 0.22)).toFixed(2) : ""; if (left === door) return; door = left; tell([first], "--door", left); tell([first], "--door-taps", left && (left > 0.3 ? "auto" : "none")); }

  // Beside the picture the words of a stop are there as long as the camera is. As the page is scrolled on they go, before they get under the page's header (room: how far that is), and the next ones come when the camera has nearly arrived: on the way there is
  // only the house. They are there or they are not, and the page's style fades them, so nobody stops at words that are half gone.
  const words = sections.map((section) => ({ element: section.querySelector(".home-words"), pin: section.firstElementChild, room: 0, there: "" })); let wordsAt = "";
  function fadeWords(scrolled) {
    const { i, here, going } = where(stops, scrolled), leaves = scrolled > here.to;          // after the last stop comes the foot of the page
    for (const [k, one] of words.entries()) { const there = upright || !leaves || k < i || k > i + 1 || (k === i ? scrolled - here.to < one.room * 0.4 : going > 0.84) ? "" : "0"; if (there === one.there) continue; one.there = there; tell([one.element], "--there", there); }
    // "Play as Cassie" is told whose words are there: it steps aside for some of them.
    const stop = leaves && going > 0.84 ? stops[i + 1].name : words[i].there === "" ? here.name : ""; if (stop !== wordsAt) { wordsAt = stop; offer?.standAt(stop); }
  }

  // On a phone the foot of the page, from the truck's road on, is longer than the window and goes by under the header, which hides it then.
  const road = document.querySelector(".loop-wrapper"); let roadAt = Infinity, footed = false; function coverFoot(scrolled) { const now = scrolled > roadAt - 60; if (now === footed) return; footed = now; document.body.classList.toggle("home-foot", now); }

  // After the last stop the foot of the page comes up over the house, and the whole house sinks into the page's own colour meanwhile: covered from below alone, its roofs would hang in the air.
  let sunk = ""; function sink(scrolled) { const last = stops[stops.length - 1], now = upright ? "" : `${(100 * soft((scrolled - last.to) / (vh * 0.42))).toFixed(0)}%`; if (now === sunk) return; sunk = now; tell([shade], "--sunk", now); }

  // The marks on the door frame, one line of the list after another.
  const marks = document.querySelector(".home-marks"); let marksAt = [0, 1], cut = ""; for (const [i, line] of [...document.querySelectorAll(".home-marks li")].entries()) line.style.setProperty("--i", String(i));
  // Beside the picture they all stand there from the beginning, under it they come up one by one, and each is cut as it does.
  function cutMarks(w, scrolled) { const key = (upright ? clamp((scrolled + window.innerHeight * 0.94 - marksAt[0]) / marksAt[1]) : w.here.name === "stairs" ? clamp(w.hold * 2.2) : w.i > order.stairs ? 1 : 0).toFixed(3); if (key === cut || !marks) return; cut = key; marks.style.setProperty("--drawn", key); }

  // ---- the frame --------------------------------------------------------------------------------------------------------------------
  let scroll = window.scrollY, time = 0, last = 0, opened = 0, w = null;
  // A machine that cannot keep up gets a lighter picture instead of a stuttering page, and the ordinary page if that does not help either. Whoever checks the page wants the house however slow it is.
  const lighter = (level) => { [sharpest, hairs] = LEVELS[level]; }, pace = keepPace(lighter, () => { if (!window.homeHouse) giveUp(); });
  // Tells whether anything on the picture moves.
  function draw(now) {
    // While the game is paused its picture stands still. It is only drawn again now and then: the window may have another size, and the graphics card may have put things away.
    if (playing?.paused) { last = now; sharpen(); playing.fits(); renderer.render(scene, camera); return false; }
    sharpen(); const dt = clamp((now - last) / 1000, 0, 0.1), moves = !still && (Boolean(playing) || document.body.dataset.motion !== "off"), before = scroll; last = now; if (moves) time += dt; shared.uTime.value = time;
    const target = window.scrollY; scroll = !jumped(target, moves) && moves && Math.abs(target - scroll) > 0.2 ? scroll + (target - scroll) * (1 - Math.exp(-dt * 9)) : target; w = where(stops, scroll); w.order = order;
    const follow = moves && pointer.here && !playing ? 1 : 0, ease = moves ? 1 - Math.exp(-dt * 4) : 1; pointer.sx += (pointer.nx * follow - pointer.sx) * ease; pointer.sy += (pointer.ny * follow - pointer.sy) * ease;
    if (!playing) { edge = opening(stops, target, vh, deep); aim(looking(w, dt, moves), pointer.sx, pointer.sy); } if (follow) { reach(-1.8, spot); pointer.speed = lastX === null || !dt ? 0 : (spot.x - lastX) / dt; lastX = spot.x; } else { pointer.speed = 0; lastX = null; }

    // The dots let go of the face from the first scroll on and have all landed when the second stop is there.
    const [sky, home] = stops, begins = sky.from + vh * 0.04, fall = playing ? 1 : clamp((scroll - begins) / Math.max(1, home.from + (home.to - home.from) * 0.04 - begins));
    // While she is played the page's words are away and the whole house is lit, as it is where one stands before it. The game has the camera.
    if (playing) { w = { ...where(stops, home.from + 2), going: 0, order, plays: true }; edge = deep; light(w, fall, dt, moves); playing.look(dt, now, moves); moveEdge(); }
    else { light(w, fall, dt, moves); fadeWords(target); darken(w, dt, moves); moveEdge(); openDoor(target); cutMarks(w, target); sink(target); coverFoot(target); layLinks(w, fall, target); }
    const high = (shared.uWindow.value.y * vh) / deep, near = high / (2 * TAN * (playing?.lens ?? 1)); for (const u of [night.lamps, face.uniforms, glow?.uniforms, vapour?.uniforms]) if (u) u.uHighAtOne.value = near;
    const dots = face.uniforms; dots.uGather.value = moves ? clamp((now - opened) / 2300) : 1; dots.uTurn.value.w = pointer.sx * 0.2;
    // Whoever takes over the cat sees the face go out where it is, as fast as the words do (home-play.css).
    if (playing) { dots.uLoud.value = Math.max(0, dots.uLoud.value - dt / 0.26); if (!dots.uLoud.value) face.points.visible = false; } else { dots.uLoud.value = 1; dots.uFall.value = fall; face.points.visible = fall < 1; }
    if (follow && face.points.visible) { reach(FACE.z + FACE.deep * 0.5, spot); const p = dots.uPointer.value, k = p.x > 90 ? 1 : 1 - Math.exp(-dt * 12); p.x += (spot.x - p.x) * k; p.y += (spot.y - p.y) * k; }
    dots.uPush.value += ((follow && now - pointer.moved < 2600 ? 1 : 0) - dots.uPush.value) * (1 - Math.exp(-dt * 5));
    if (house) {
      const [left, right, bottom, top] = shows(at, 0, vw, vh), inside = at.z < 0.6;
      life.update({ dt, now, time, w, moves, pointer, rooms }); house.leaves.update({ dt, moves, pointer, reach }); house.lights.update(dt, moves); shared.uRooms.value[GARAGE].x = rooms[GARAGE].lamp; shared.uRooms.value[GARAGE].y = rooms[GARAGE].screen;
      for (const mesh of house.group.children) { const front = EVERYWHERE.has(mesh.name) ? null : FRONTS[mesh.userData.room]; mesh.visible = !mesh.userData.off && (playing || !front || (inside ? at.x > front[0] && at.x < front[1] && at.y > front[2] && at.y < front[3] : front[1] > left && front[0] < right && front[3] > bottom && front[2] < top)); }
      playing?.follow(); if (cat) { cat.update({ dt, time, now, w, moves, pointer, rooms, reach, watch: life.watch, hairs, unseen, high, roam: playing?.roam ?? null }); const on = Boolean(follow) && cat.under(reach); if (on !== touching) { touching = on; document.body.classList.toggle("home-hand", on); } }
    }
    // At the foot of a page beside the picture nothing is left to be seen of it.
    if (playing || sunk !== "100%") renderer.render(scene, camera); return moves || scroll !== before;
  }

  // ---- somebody takes over the cat ----------------------------------------------------------------------------------------------------
  // The page stands still then and the game has the camera; both are drawn by the frame above. What the game needs of the page, and what it does with it: nothing here is loaded or changed for it before somebody asks for it (handover.js, play/).
  // A machine that is too slow for the game gets the lightest picture of it, and the page's own pace is what it was before.
  let playing = null, played = null, offer = null, rests = false;
  const hands = {
    scene, camera, renderer, shared, night, rooms, day: () => day, view: () => at, get size() { return [vw, vh, deep]; }, get hairs() { return hairs; }, get house() { return house; }, get cat() { return cat; }, get life() { return life; }, get glow() { return glow; }, get vapour() { return vapour; },
    // The page's house only has what one sees from the street, and the roofs behind it are painted. They make way for the ones the game has brought, and come back.
    shows(there) { for (const one of [house.group, house.leaves.mesh, glow.points, vapour.points, ...night.painted]) one.visible = there; },
    begin(game) { playing = game; played = keepPace(lighter, () => false, pace.beat); played.start(pace.level); laid = ""; fly = null; touching = false; document.body.classList.remove("home-flying", "home-hand"); },
    // Somebody goes on after a pause.
    rested() { played?.rested(); last = performance.now(); },
    // stop: the part of the page that goes on.
    end(stop) {
      playing = played = null; lighter(pace.level); laid = shaded = ""; Object.assign(camera, { fov: FOV, near: 0.4, far: 260 }); camera.rotation.set(0, 0, 0); measure(); const s = stops.find(({ name }) => name === stop); if (s) { window.scrollTo({ top: s.from + (s.to - s.from) * 0.35, behavior: "instant" }); stood = scroll = window.scrollY; }
      if (rests) { rests = false; rest(); }
    }
  };
  // blank: the graphics card has lost what it held. It may be for a moment, when a laptop wakes up or another program wants all of it.
  const STILL = 250, LOST = 12000; let running = false, resting = false, blank = false, asked = 0;          // STILL: so many milliseconds between two pictures of a paused game. LOST: so long the page waits for its graphics card. asked: the frame that has been asked for. A hidden tab keeps it, and with a second one beside it everything would be drawn twice from then on
  const frame = (now) => { if (!running) return; asked = requestAnimationFrame(frame); const since = now - last; playing?.asks(); if (blank || (playing?.paused && since < STILL) || !(played || pace).due(since)) return; const moving = draw(now); if (playing?.paused) return;
    // A picture that stands still, with motion off, looks the same however often it is drawn, and so it stays as it is until the page is scrolled.
    if (!house) pace.open(since); else if (played) played.frame(since); else if (moving || !cat) pace.frame(since, (cat?.fur ?? 0) > 0.6);
  };
  const go = () => { if (running || resting || document.hidden) return; running = true; last = performance.now(); cancelAnimationFrame(asked); asked = requestAnimationFrame(frame); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) running = false; else if (opened) { (played || pace).rested(); go(); } });
  // Everything is handed over again before anything is drawn. Otherwise it would happen in the first frame, and the page would stand still for seconds.
  let waiting = 0; const wait = () => { clearTimeout(waiting); waiting = setTimeout(() => { if (blank && document.hidden) wait(); else if (blank && !over) giveUp(); }, LOST); };
  canvas.addEventListener("webglcontextlost", () => { blank = true; playing?.holds(true); wait(); });
  canvas.addEventListener("webglcontextrestored", async () => {
    forget(); const lights = new Set(); scene.traverse(({ material }) => { for (const { value } of Object.values(material?.uniforms || {})) if (value?.isExternalTexture) lights.add(value); });
    try { await Promise.all([shadersOf(renderer, camera, scene, scene), cat?.wakes(), playing?.wakes()]); await picturesOf(renderer, scene); while ([...lights].some((light) => !light.sourceTexture) && !over && !renderer.getContext().isContextLost()) await nextFrame(); } catch (problem) { console.error("The house could not be handed to the graphics card again:", problem); }
    if (over || renderer.getContext().isContextLost()) return; clearTimeout(waiting); blank = false; (played || pace).rested(); last = performance.now(); playing?.holds(false);
  });

  measure(); sharpen(); readTheme(); window.addEventListener("resize", measure); document.fonts.addEventListener("loadingdone", () => { names = null; });
  new MutationObserver(readTheme).observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });
  // The guest book grows when its comments arrive, and moves everything under it.
  new ResizeObserver(() => { if (document.documentElement.scrollHeight !== tall) measure(); }).observe(document.querySelector("main"));

  // ---- first the face, then the house, then the cat -------------------------------------------------------------------------------
  // All their files are on their way already (home.js). What needs none of the large ones is got ready meanwhile: shaders, painted pictures, and on a thread of its own the cat's coat.
  let over = false;
  // The shaders are handed to the driver before anything else, his face and the sky first: it takes a good half second for them and works on several at once.
  scene.add(face.points); const faceDressed = warm(renderer, camera, scene), faceReady = Promise.all([get("face-dots.webp").then((file) => createImageBitmap(file)).then(face.fill), faceDressed]).then(() => { opened = performance.now(); document.body.classList.add("home-live"); measure(); go(); });
  const planned = get("house.json").then((file) => file.text()).then((table) => planHouse(JSON.parse(table), shared)), painted = Promise.all([planned, fontsForHouse()]).then(([{ parts }]) => pictures(parts, renderer));
  const dressed = planned.then(async ({ group, table }) => {
    glow = bulbs([...table.glows, ...table.marks.filter((m) => m.what === "glow").map((m) => [...m.at, m.size, m.room, 0])], shared); vapour = steam(table.marks, shared); readTheme();
    for (const things of [group, glow.points, vapour.points]) await shadersOf(renderer, camera, things, scene); await painted; await picturesOf(renderer, group);
  }), filled = planned.then((house) => fillHouse(house, get, shared, renderer, day)), landed = Promise.all([filled, faceReady]).then(([built]) => face.land(built));
  const housed = Promise.all([filled, painted, dressed, landed]).then(async ([built, art]) => {
    await shadersOf(renderer, camera, built.leaves.mesh, scene); if (over) return; life = bringToLife(built, art, shared, reach);
    const list = built.parts.todoList; readList().then(async (items) => { renderer.initTexture(art.hang(list, await paintList(items, list.userData.length))); }).catch((problem) => { console.error("The list for the fridge could not be read:", problem); });
    built.lights.rest.catch((problem) => { if (!over) console.error("The light of the sky could not be loaded, so it stays even:", problem); });
    scene.add(built.group, built.leaves.mesh, glow.points, vapour.points); house = built; document.body.classList.add("home-built");
    window.addEventListener("keydown", (e) => { if (!resting && life.key(e, w)) cat?.call(); });
    const book = document.querySelector("[data-comments]"); book?.addEventListener("input", () => { const [name, words] = ["author_name", "body"].map((field) => book.querySelector(`[name="${field}"]`)?.value || ""); life.write(name, words); });
    const mail = document.querySelector('.home-street a[href^="mailto:"]'); for (const on of ["pointerenter", "focus"]) mail?.addEventListener(on, () => life.flag(true)); for (const off of ["pointerleave", "blur"]) mail?.addEventListener(off, () => life.flag(false));
  });
  // The page may have gone back to its words while she was on her way, and then nothing may be laid over it any more.
  const catReady = bringCat({ scene, shared, get, sounds: `${files}sounds/cassie/`, renderer, camera, slapped, after: planned, high: () => vh * Math.min(window.devicePixelRatio || 1, LEVELS[0][0] * finer()), redraw: () => { if (!resting) draw(performance.now()); } });
  Promise.all([catReady, housed]).then(([came]) => { if (over) return; cat = came; offer = handOver(hands); offer.standAt(wordsAt); if (resting) offer.hide(true); pace.start(levelFor(cat.needs, vw, vh, window.devicePixelRatio || 1, finer())); }).catch((problem) => { if (over) return; giveUp(); console.error("The house could not be finished:", problem); });

  // A measurement seam, off unless asked for by hand: ?scene-debug hands the scene to the tools that check the page.
  if (/[?&]scene-debug\b/.test(location.search)) window.homeHouse = { scene, camera, renderer, shared, rooms, draw, measure, pace, go, stop: () => { running = false; }, stops: () => stops, at: (s, px = 0, py = 0) => { edge = opening(stops, s, vh, deep); aim(lookFrom(where(stops, s)), px, py); moveEdge(); }, get life() { return life; }, get w() { return w; }, get flying() { return Boolean(fly); }, get house() { return house; }, get face() { return face; }, get cat() { return cat; }, get playing() { return playing; } };

  // The rooms' names go back into their row: only the house had moved them.
  function rest() { if (playing) { rests = true; return; } offer?.hide(true); cat?.hush(); resting = true; running = touching = false; laid = reaches = door = sunk = ""; fly = null; document.body.classList.remove("home-hand", "home-flying", "home-foot"); footed = false; for (const one of words) { one.there = ""; tell([one.element], "--there", ""); } for (const name of ["--reaches", "--sunk", "--door", "--door-taps"]) tell([canvas, shade, first], name, ""); for (const { link } of links) link.removeAttribute("style"); }
  // Whoever plays goes on playing in whatever window that leaves, a phone on its side for one, and the page rests when that is over.
  // end: for good. The graphics card gets back what the house took.
  return { rest, wake() { rests = false; if (!resting) return; resting = false; offer?.hide(false); measure(); if (opened) go(); }, end() { over = true; playing?.close(); offer?.end(); rest(); renderer.dispose(); renderer.forceContextLoss(); } };
}
