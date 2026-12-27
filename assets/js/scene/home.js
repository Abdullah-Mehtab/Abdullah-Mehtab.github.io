// ABOUTME: Gives the home page its house where there is room for it and a browser that can draw it. Everybody else keeps the ordinary page and downloads none of it.
// ABOUTME: Who has room is said in one place, the media attribute of the stylesheet that lays the page out around the house (home-house.css in index.html).
const styles = document.getElementById("with-the-house"), room = window.matchMedia(styles.media), canvas = document.querySelector(".home-canvas"), stops = [...document.querySelectorAll("[data-stop]")];
let tour = null, asked = false;

// The page has three layouts: the words alone, beside the picture, or under it in an upright window (home-house.css says which of those two).
const layout = () => (styles.disabled || !room.matches ? "words" : getComputedStyle(canvas).getPropertyValue("--layout").trim() || "beside");
// Which stop's words the visitor has before them: the first ones that are not gone yet, under the picture or past the middle of the window. At the very top there is nothing to go back to.
function before() {
  const lid = laid === "upright" ? canvas.clientHeight + 24 : 0;
  return window.scrollY > 0 ? stops.find((stop) => (lid ? stop.querySelector(".home-words").getBoundingClientRect().bottom > lid : stop.getBoundingClientRect().bottom > window.innerHeight / 2)) : null;
}
let laid = layout(), reading = null, pause = 0; window.addEventListener("scroll", () => { clearTimeout(pause); pause = setTimeout(() => { reading = before(); }, 120); }, { passive: true });
// Turned on its side, a phone lays the page out anew, and whoever is half way down it stays with the words they were reading.
window.addEventListener("resize", () => { const now = layout(); if (now === laid) return; laid = now; reading?.scrollIntoView({ behavior: "instant" }); });

// Without that stylesheet the page is its words, one stop under the other, and it stays that way.
function without() { const stop = before(); styles.disabled = true; tour?.end(); laid = layout(); stop?.scrollIntoView({ behavior: "instant" }); }

// A browser without a graphics card has a program draw instead, a few pictures of the house a second. It can be told by its name. Asking the browser for a context without that (failIfMajorPerformanceCaveat) is not enough: Chrome 156 hands out one
// all the same.
function drawnByTheProcessor(gl) {
  let name = String(gl.getParameter(gl.RENDERER)); if (/^webkit/i.test(name)) { const info = gl.getExtension("WEBGL_debug_renderer_info"); if (info) name = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)); }
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

function look() {
  if (tour) { if (room.matches && !styles.disabled) tour.wake(); else tour.rest(); return; }
  if (!room.matches || asked) return;
  asked = true;
  // Whoever has told the phone to save data did not mean three megabytes of a house.
  if (navigator.connection?.saveData) { without(); return; }
  // The kind of context three.js asks for: a canvas hands out one kind and no other.
  const gl = canvas.getContext("webgl2", { antialias: true, powerPreference: "high-performance" });
  if (!gl || (drawnByTheProcessor(gl) && !/[?&]scene-debug\b/.test(location.search))) { without(); return; }          // whoever checks the page (tour.js) wants the house all the same
  import("./home/tour.js").then(({ startTour }) => { tour = startTour(canvas, without); look(); }).catch((problem) => { without(); console.error("The house could not be started:", problem); });
}

room.addEventListener("change", look);
look();
