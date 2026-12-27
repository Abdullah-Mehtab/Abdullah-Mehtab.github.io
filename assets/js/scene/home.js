// ABOUTME: Gives the home page its house where there is room for it and a browser that can draw it. Everybody else keeps the ordinary page and downloads none of it.
// ABOUTME: Who has room is said in one place, the media attribute of the stylesheet that lays the page out around the house (home-house.css in index.html).
const styles = document.getElementById("with-the-house"), room = window.matchMedia(styles.media), canvas = document.querySelector(".home-canvas");
let tour = null, asked = false;

// Without that stylesheet the page is its words, one stop under the other, and it stays that way. Whoever is half way down it already stays with the words they were reading.
function without() {
  const reading = window.scrollY > 0 && [...document.querySelectorAll("[data-stop]")].find((stop) => stop.getBoundingClientRect().bottom > window.innerHeight / 2);
  styles.disabled = true; tour?.end(); if (reading) reading.scrollIntoView({ behavior: "instant" });
}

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
  // The kind of context three.js asks for: a canvas hands out one kind and no other.
  const gl = canvas.getContext("webgl2", { antialias: true, powerPreference: "high-performance" });
  if (!gl || (drawnByTheProcessor(gl) && !/[?&]scene-debug\b/.test(location.search))) { without(); return; }          // whoever checks the page (tour.js) wants the house all the same
  import("./home/tour.js").then(({ startTour }) => { tour = startTour(canvas, without); look(); }).catch((problem) => { without(); console.error("The house could not be started:", problem); });
}

room.addEventListener("change", look);
look();
