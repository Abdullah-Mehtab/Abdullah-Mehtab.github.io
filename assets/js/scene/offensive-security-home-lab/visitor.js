// ABOUTME: What the visitor does with their own mouse, keys and scroll wheel, read once for the page however often the film is rebuilt.
// ABOUTME: Of a key only its place on the keyboard is looked at, to press the same one on the desk. What is typed is never kept or sent.
import { THREE } from "../kit.js";
import { KEY_DEFS, clamp, keyByCode } from "./01-desk-paint.js";
import { settled } from "./views.js";

// Where the mouse on the desk rests, and how far it can go: it stays on the mat, clear of the keyboard.
export const MOUSE_HOME = { x: 22, z: 28 };
const MOUSE_BOX = { x0: 10, x1: 35, z0: 18, z1: 38.4 };
const UNITS_PER_PIXEL = 0.05;
const MOUSE_IDLE_RETURN = 4;
export const now = () => performance.now() / 1000;

export const visitor = { x: 0, y: 0, inside: false, last: null, moved: -99, mouse: { ...MOUSE_HOME }, keys: new Map(), ripples: [], scrolledAt: -99 };
const isTypingTarget = (el) => el instanceof Element && !!el.closest("input, textarea, select, [contenteditable]");
let listening = false;
export function listen() {
  if (listening) return;
  listening = true;
  window.addEventListener("pointermove", (e) => {
    visitor.x = e.clientX; visitor.y = e.clientY; visitor.inside = true;
    if (e.pointerType !== "mouse" || settled()) { visitor.last = null; return; }
    // The change since the last event is worked out from the pointer's own position: browsers give their movement values in different units.
    if (visitor.last) {
      visitor.mouse.x = clamp(visitor.mouse.x + (e.clientX - visitor.last.x) * UNITS_PER_PIXEL, MOUSE_BOX.x0, MOUSE_BOX.x1);
      visitor.mouse.z = clamp(visitor.mouse.z + (e.clientY - visitor.last.y) * UNITS_PER_PIXEL, MOUSE_BOX.z0, MOUSE_BOX.z1);
      visitor.moved = now();
    }
    visitor.last = { x: e.clientX, y: e.clientY };
  }, { passive: true });
  document.addEventListener("pointerleave", () => { visitor.inside = false; visitor.last = null; });
  window.addEventListener("keydown", (e) => {
    if (e.repeat || isTypingTarget(e.target) || settled()) return;
    // A key that the small keyboard does not have presses any of its own.
    const index = keyByCode.get(e.code) ?? Math.floor(Math.random() * KEY_DEFS.length);
    visitor.keys.set(e.code, { index, releaseAt: Infinity });
    visitor.ripples.push({ index, t0: now() });
  });
  window.addEventListener("keyup", (e) => { const key = visitor.keys.get(e.code); if (key) key.releaseAt = now() + 0.09; });
  window.addEventListener("blur", () => { for (const key of visitor.keys.values()) key.releaseAt = now() + 0.05; });
  window.addEventListener("scroll", () => { visitor.scrolledAt = now(); }, { passive: true });
}
// After a while without being moved the mouse goes back to where it rests.
export function restMouse(dt) {
  if (now() - visitor.moved < MOUSE_IDLE_RETURN) return;
  const k = 1 - Math.exp(-dt * 0.9);
  visitor.mouse.x += (MOUSE_HOME.x - visitor.mouse.x) * k;
  visitor.mouse.z += (MOUSE_HOME.z - visitor.mouse.z) * k;
}

// Which of some boxes the pointer is over, the nearest first: [name, box] in the world's measures. Nothing with motion off, for then
// nothing would answer.
const ray = new THREE.Raycaster();
const spot = new THREE.Vector2();
const hit = new THREE.Vector3();
export function pointedAt(boxes, camera) {
  if (!camera || !visitor.inside || settled()) return null;
  ray.setFromCamera(spot.set((visitor.x / window.innerWidth) * 2 - 1, 1 - (visitor.y / window.innerHeight) * 2), camera);
  let [best, far] = [null, Infinity];
  for (const [name, box] of boxes) {
    if (!ray.ray.intersectBox(box, hit)) continue;
    const away = hit.distanceTo(ray.ray.origin);
    if (away < far) [best, far] = [name, away];
  }
  return best;
}
