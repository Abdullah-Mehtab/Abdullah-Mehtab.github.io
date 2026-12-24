// ABOUTME: The names that a film says one at a time. All of them stand at one spot of the window, each until the next one takes over, with a thin
// ABOUTME: line to what it names. A reader who goes by fast is shown none, and has the one for where they are as soon as they slow down.
import { THREE, painted } from "./kit.js";

// The part of the window that an act's words leave free, in the page's pixels, `clear` of the words. Measured once for each size of the window,
// and again when the page has narrowed its words to make room for the scene. Up to so wide a window the engine puts the scene above the words.
const NARROW = 820;
const page = { at: "", ends: [], top: 0 };
function measured() {
  const at = `${window.innerWidth}x${window.innerHeight} ${document.body.classList.contains("scene-live")}`;
  if (page.at === at) return page;
  const header = document.querySelector(".site-header");
  page.at = at;
  page.top = header ? Math.max(header.getBoundingClientRect().bottom, 0) : 0;
  page.ends = [...document.querySelectorAll("main > .act")].map((section) => {
    const words = document.createTreeWalker(section.querySelector(".act-pin") || section, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let ends = 0;
    while (words.nextNode()) {
      if (!words.currentNode.textContent.trim()) continue;
      range.selectNodeContents(words.currentNode);
      for (const box of range.getClientRects()) ends = Math.max(ends, box.right);
    }
    return ends;
  });
  return page;
}
export function roomBeside(act, clear = 40) {
  const { ends, top } = measured();
  const [w, h] = [window.innerWidth, window.innerHeight];
  if (w <= NARROW) return { left: 0, right: w, top, bottom: h * 0.5 };
  // Clear of the words on one side, and of the marks for the acts on the other.
  return { left: Math.min(ends[act] + clear, w * 0.62), right: w - 56, top: top + 12, bottom: h - 44 };
}

// How far a name's middle stands under the upper edge of that room, how wide the widest name is, and how far from the reader it stands, in the
// scene's units. It is drawn at one size at any distance, and over everything, so the distance only has to be one at which the engine does not
// take it for far off.
const INSIDE = 47;
const WIDEST = 264;
const AWAY = 100;
// How clear of the name, of the words and of the window's edge a thing has to be before the line goes to it, in the page's pixels.
const [UNDER, BESIDE] = [48, 14];
const [spot, ahead] = [new THREE.Vector3(), new THREE.Vector3()];
function say({ plate, to }, dot, { act, corner }, camera) {
  // Between what the longest words of any act leave free and the right edge, or up against that edge, so it is one spot in all the acts.
  const rooms = measured().ends.map((_, number) => roomBeside(number, 0));
  const { left, right, top, bottom } = rooms[act];
  const across = corner ? right - WIDEST / 2 : (Math.max(...rooms.map((room) => room.left)) + 40 + right) / 2;
  const down = top + INSIDE;
  // The engine puts a label on a whole dot of the screen. A quarter past one, it is the same dot in every frame.
  const [x, y] = [across, down].map((place) => Math.round(place) + 0.25);
  const [w, h] = [window.innerWidth, window.innerHeight];
  camera.updateMatrixWorld();
  camera.getWorldDirection(ahead);
  spot.set((2 * x) / w - 1, 1 - (2 * y) / h, 0.5).unproject(camera).sub(camera.position);
  spot.multiplyScalar(AWAY / spot.dot(ahead)).add(camera.position);
  plate.parent.updateWorldMatrix(true, false);
  plate.position.copy(plate.parent.worldToLocal(spot));
  if (!to) return plate.userData.names.copy(plate.position);

  // A line to something that is behind the words or out of the picture would only lead out of it.
  plate.parent.localToWorld(spot.copy(to)).project(camera);
  const [toX, toY] = [((spot.x + 1) * w) / 2, ((1 - spot.y) * h) / 2];
  const seen = spot.z < 1 && toX > left + BESIDE && toX < w - BESIDE && toY > down + UNDER && toY < bottom;
  plate.userData.names.copy(seen ? to : plate.position);
  dot.position.copy(to);
  dot.visible = seen;
}
// The end of the line, on the thing itself.
function endOfLine(colour) {
  const picture = painted(32, 32, (g) => {
    g.fillStyle = "#fff";
    g.arc(16, 16, 14, 0, Math.PI * 2);
    g.fill();
  });
  const dot = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3)),
    new THREE.PointsMaterial({ map: picture, color: colour, size: 7, sizeAttenuation: false, transparent: true, depthTest: false, depthWrite: false, fog: false })
  );
  dot.renderOrder = 11;
  dot.frustumCulled = false;
  Object.assign(dot.userData, { ambient: true, emits: true });
  return dot;
}

// How fast the reader goes, in heights of the window a second, over about the last sixth of a second. The clock is the engine's, which hands every
// act the same time in one frame, and nought when it is held still.
const FAST = 0.9;
const going = { time: 0, y: 0, pace: 0 };
function fast(time) {
  if (time === 0) return false;
  const passed = time - going.time;
  if (passed !== 0) {
    const pace = passed > 0 ? Math.abs(window.scrollY - going.y) / window.innerHeight / passed : 0;
    going.pace += (pace - going.pace) * (1 - Math.exp(-Math.abs(passed) / 0.16));
    Object.assign(going, { time, y: window.scrollY });
  }
  return going.pace > FAST;
}

// `names` are `[from, name, second line, to]` in the order in which they take over from each other: `from` in the measure that `p` is handed over
// in, and `to` the place its line goes to, in the units of what the label hangs in, or a vector that the scene moves, or left out for a name
// without a line. `[from, [label, label]]` is said by labels that stay where the scene has put them, for two things that are only understood
// together. `label` makes a label in the film's own look out of a name and its second line. `act` is the number of the act that says them,
// counted from 0, and `corner` has them stand in the upper right corner instead of in the middle.
//
// What comes back is called in every frame, with whether the act is the one that is being read as `here`.
export function oneAtATime(label, names, { act, colour, corner = false }) {
  const all = names.map(([from, words, sub, to]) => {
    if (Array.isArray(words)) return { from, plates: words };
    const plate = label(words, sub);
    // The engine draws a line for a label that has this from the start.
    plate.userData.names = new THREE.Vector3();
    return { from, plates: [plate], plate, to: Array.isArray(to) ? new THREE.Vector3(...to) : to };
  });
  const dot = endOfLine(colour);
  all.find(({ plate }) => plate).plate.parent.add(dot);
  let up = null;
  return (p, here, time, camera) => {
    const due = here ? all.filter(({ from }) => p >= from).pop() ?? null : null;
    const hurried = fast(time);
    if (due !== up) up = hurried ? null : due;
    for (const name of all) for (const plate of name.plates) plate.show(name === up);
    dot.visible = false;
    if (up?.plate) say(up, dot, { act, corner }, camera);
  };
}
