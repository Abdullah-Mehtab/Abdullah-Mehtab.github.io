// ABOUTME: The camera's way through the house as plain sums. Nothing here draws or touches the page, so it can be checked by itself.
import { FOV, PLACE, STOPS, WORKSHOP } from "./plan.js";

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const soft = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const smoother = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
// Half of what the camera sees of a thing one metre away, in metres.
export const TAN = Math.tan((FOV * Math.PI) / 360);
// The page's own header lies over the top of the picture; the same air is not needed at the foot.
const [HEADER, FOOT] = [64, 24];
// How far the road reaches towards the visitor from the front of the house, in metres.
const ROAD = 17.6;

// Where the camera has to stand so that w by h metres round (x, y), z deep, fit into the part of the window that the words leave free.
function fit(view, words, share, vw, vh) {
  const usable = (vh - HEADER - FOOT) / vh, high = Math.max(view.h / usable, view.w / (share * (vw / vh))), sy = (HEADER - FOOT) / 2 / vh;
  // Where the words stand in the sky the house does not hang in the middle: its ground lies as far up the window as asked, whatever shape that has,
  // but in a nearly square one never so far that the window shows what is before the road.
  const y = view.ground === undefined ? view.y : high * (0.5 - sy - Math.min(view.ground, (ROAD * 2 * TAN * (0.5 - sy)) / high)), eye = view.eye ?? y;
  return { x: view.x, y: eye, z: view.z + high / (2 * TAN), plane: view.z, sx: ((words === "left" ? 1 : -1) * (1 - share)) / 2, sy: sy + (y - eye) / high };
}

// The page's sections as stops: from which scroll to which the camera stays with each (its words are pinned there), and its two views.
export function layOut(sections, vw, vh) {
  return sections.map(({ name, top, height, share }) => {
    const plan = STOPS[name]; if (!plan) throw new Error(`the page has a stop that the house does not: ${name}`);
    const wide = fit({ z: 0, ...plan }, plan.words, share, vw, vh);
    return { name, plan, from: top, to: top + Math.max(0, height - vh), wide, near: plan.near ? fit(plan.near, plan.words, share, vw, vh) : wide };
  });
}

// What a scroll says: which stop, how far through the time with it (hold), and how far on the way to the next one (going). Both 0 to 1.
export function where(stops, s) {
  let i = 0; while (i < stops.length - 1 && s >= stops[i + 1].from) i += 1;
  const here = stops[i], next = stops[i + 1];
  return { i, here, next, hold: here.to > here.from ? clamp((s - here.from) / (here.to - here.from)) : 1, going: next && s > here.to ? clamp((s - here.to) / Math.max(1, next.from - here.to)) : 0 };
}

// The camera goes up to what a stop is about in the last two thirds of its time there.
export const closeness = (hold) => soft((hold - 0.3) / 0.7);
const between = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t), plane: mix(a.plane, b.plane, t), sx: mix(a.sx, b.sx, t), sy: mix(a.sy, b.sy, t) });
export function lookFrom({ here, next, hold, going }) {
  const at = between(here.wide, here.near, closeness(hold)); if (!going) return at;
  const view = between(at, next.wide, smoother(going));
  // Out of the room before it passes a wall: a step back on the way, and further back the further the next room is, so that the house does not rush by.
  view.z += Math.sin(Math.PI * going) ** 2 * (Math.max(0, 9 - Math.min(at.z, next.wide.z)) * 0.55 + Math.max(0, Math.abs(next.wide.x - at.x) - 6) * 0.85 * (at.z < 20 && next.wide.z < 20)); return view;
}

// The camera looks straight ahead and steps aside with the pointer (px, py: -1 to 1), like somebody in front of a stage. The plane it looks at keeps
// its place in the window, so what stands beside the words does not swim. left and up move the picture, in parts of the window.
export function stand(view, px, py, vw, vh) {
  const far = view.z - view.plane, high = 2 * TAN * far, wide = high * (vw / vh), dx = px * far * 0.042, dy = -py * far * 0.022;
  return { x: view.x + dx, y: view.y + dy, z: view.z, right: view.sx + dx / wide, down: view.sy - dy / high };
}
// The part of a plane z metres deep that the window shows from there: [left, right, bottom, top].
export function shows(at, z, vw, vh) {
  const high = 2 * TAN * (at.z - z), wide = high * (vw / vh);
  return [at.x + (-0.5 - at.right) * wide, at.x + (0.5 - at.right) * wide, at.y - (0.5 - at.down) * high, at.y + (0.5 + at.down) * high];
}

// The robot's line on the workshop's floor. workshop.py lays the same one.
export function robotLine(t) {
  const a = 2 * Math.PI * t, [x, y] = PLACE[WORKSHOP]; return [x + 0.62 + 1.32 * Math.cos(a) * (1 + 0.10 * Math.cos(2 * a)), y, -0.92 + 0.44 * Math.sin(a) + 0.11 * Math.sin(2 * a)];
}
