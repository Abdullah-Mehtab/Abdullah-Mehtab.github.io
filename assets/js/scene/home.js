// ABOUTME: Gives the home page its house where there is room for it and a browser that can draw it. Everybody else keeps the ordinary page and downloads none of it.
// ABOUTME: Who has room is said in one place, the media attribute of the stylesheet that lays the page out around the house (home-house.css in index.html).
const styles = document.getElementById("with-the-house"), room = window.matchMedia(styles.media);
// This script runs as soon as it is here, so that the files of the house are on their way early. The page itself is only asked for anything when all of it is there, its words and its styles.
const complete = document.readyState === "loading" ? new Promise((go) => document.addEventListener("DOMContentLoaded", go, { once: true })) : Promise.resolve();
let canvas = document.querySelector(".home-canvas"), stops = [], tour = null, get = null, asked = false, begun = false, laid = "", reading = null, pause = 0;

// The page has three layouts: the words alone, beside the picture, or under it in an upright window (home-house.css says which of those two).
const layout = () => (styles.disabled || !room.matches ? "words" : getComputedStyle(canvas).getPropertyValue("--layout").trim() || "beside");
// Which stop's words the visitor has before them: the first ones that are not gone yet, under the picture or past the middle of the window. At the very top there is nothing to go back to.
function before() {
  const lid = laid === "upright" ? document.querySelector(".home-shade").offsetHeight + 24 : 0;          // as high as the picture is at a stop: the canvas is higher
  return window.scrollY > 0 ? stops.find((stop) => (lid ? stop.querySelector(".home-words").getBoundingClientRect().bottom > lid : stop.getBoundingClientRect().bottom > window.innerHeight / 2)) : null;
}
// Without that stylesheet the page is its words, one stop under the other, and it stays that way.
function without() { const stop = before(); styles.disabled = true; tour?.end(); laid = layout(); stop?.scrollIntoView({ behavior: "instant" }); }

// A browser without a graphics card has a program draw instead, a few pictures of the house a second. It can be told by its name. Asking the browser for a context without that (failIfMajorPerformanceCaveat) is not enough: Chrome 156 hands out one
// all the same.
function drawnByTheProcessor(gl) {
  let name = String(gl.getParameter(gl.RENDERER)); if (/^webkit/i.test(name)) { const info = gl.getExtension("WEBGL_debug_renderer_info"); if (info) name = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)); }
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

// Every file the house is made of, group after group. A browser finds out about them one after another: each script is only named in the one before it, and the large files in the last of them. Half of the time until the house
// stands would go into waiting for the line like that (measured 2026-12-27), so the scripts are all asked for at once, and a group of files as soon as the one before it is in. tools/check-site.mjs notices when a script is missing here. What only the game needs (home/play/) is not among them.
const SCRIPTS = ["tour", "plan", "way", "house", "dots", "night", "paint", "glow", "life", "cat", "knock", "warm", "pace", "shading", "leaves", "shell", "coat", "grow", "gait", "lit", "walk", "travel", "look", "acts", "voice", "handover"];
const LIBRARY = ["three.module.min.js", "three.core.min.js"], FACE = "face-dots.webp";
const FILES = [[FACE, "house.json"], ["house.bin.gz", "house-leaves.bin.gz", "light-lamps.webp", "light-screens.webp"], ["cat.json", "cat.bin.gz", "cat-light.json"], ["light-sky.webp", "light-sun.webp"]];
// Hands out a file by its name: at once, or in its turn for whoever can wait. Whoever needs one a second time, because the graphics card was lost for a moment, gets it from the browser's own store.
function askForAll() {
  const at = (path) => new URL(path, import.meta.url).href, files = new Map(), turns = new Map(), fetched = async (name) => { const answer = await fetch(at(`../../${name === FACE ? "images" : "models/home"}/${name}`)); if (!answer.ok) throw new Error(`${name}: ${answer.status}`); return answer.blob(); };
  for (const path of [...LIBRARY.map((name) => `../../vendor/three/${name}`), ...SCRIPTS.map((name) => `./home/${name}.js`)]) document.head.append(Object.assign(document.createElement("link"), { rel: "modulepreload", href: at(path) }));
  const ask = (name) => { if (!files.has(name)) { const file = fetched(name); file.catch(() => {}); files.set(name, file); } return files.get(name); };          // what became of it is told to whoever takes it
  let before = Promise.resolve(); for (const group of FILES) { for (const name of group) turns.set(name, before); before = before.then(() => Promise.all(group.map(ask))); } before.catch(() => {});
  return async (name, waits = false) => { if (waits) await turns.get(name); const file = ask(name) ?? fetched(name); files.set(name, undefined); return file; };
}

// Asks for the files of the house as soon as it is known that it can be drawn here. get stays empty where it cannot.
function ask() {
  if (asked || !room.matches || !canvas) return; asked = true;
  // Whoever has told the phone to save data did not mean three megabytes of a house.
  if (navigator.connection?.saveData) return;
  // The kind of context three.js asks for: a canvas hands out one kind and no other.
  const gl = canvas.getContext("webgl2", { antialias: true, powerPreference: "high-performance" });
  if (gl && (!drawnByTheProcessor(gl) || /[?&]scene-debug\b/.test(location.search))) get = askForAll();          // whoever checks the page (tour.js) wants the house all the same
}

function look() {
  if (tour) { if (room.matches && !styles.disabled) tour.wake(); else tour.rest(); return; }
  ask(); if (!asked || begun) return; begun = true; if (!get) { without(); return; }
  import("./home/tour.js").then(({ startTour }) => { tour = startTour(canvas, without, get); look(); }).catch((problem) => { without(); console.error("The house could not be started:", problem); });
}

ask();
complete.then(() => {
  canvas = document.querySelector(".home-canvas"); stops = [...document.querySelectorAll("[data-stop]")]; laid = layout();
  window.addEventListener("scroll", () => { clearTimeout(pause); pause = setTimeout(() => { reading = before(); }, 120); }, { passive: true });
  // Turned on its side, a phone lays the page out anew, and whoever is half way down it stays with the words they were reading.
  window.addEventListener("resize", () => { const now = layout(); if (now === laid) return; laid = now; reading?.scrollIntoView({ behavior: "instant" }); });
  room.addEventListener("change", look); look();
});
