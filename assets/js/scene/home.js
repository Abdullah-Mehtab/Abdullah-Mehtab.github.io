// ABOUTME: Gives the home page its house where there is room for it and a browser that can draw it. Everybody else keeps the ordinary page and downloads none of it.
// ABOUTME: Who has room is said in one place, the media attribute of the stylesheet that lays the page out around the house (home-house.css in index.html).
const styles = document.getElementById("with-the-house"), room = window.matchMedia(styles.media), canvas = document.querySelector(".home-canvas");
let tour = null, asked = false;

// Without that stylesheet the page is its words, one stop under the other.
const without = () => { styles.disabled = true; tour?.rest(); };

function look() {
  if (tour) { if (room.matches && !styles.disabled) tour.wake(); else tour.rest(); return; }
  if (!room.matches || asked) return;
  asked = true;
  // The kind of context three.js asks for: a canvas hands out one kind and no other.
  if (!canvas.getContext("webgl2", { antialias: true, powerPreference: "high-performance" })) { without(); return; }
  import("./home/tour.js").then(({ startTour }) => { tour = startTour(canvas, without); look(); }).catch((problem) => { without(); console.error("The house could not be started:", problem); });
}

room.addEventListener("change", look);
look();
