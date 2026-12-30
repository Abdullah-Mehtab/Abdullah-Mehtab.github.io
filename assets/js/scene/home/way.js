// ABOUTME: The camera's way through the house as plain sums. Nothing here draws or touches the page, so it can be checked by itself.
import { EDGE, FOV, FRONTS, PLACE, STOPS, TOP, UPRIGHT, WORKSHOP, YARD } from "./plan.js";

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const soft = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
// An angle, as the same one between minus and plus half a turn.
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const smoother = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
// Half of what the camera sees of a thing one metre away, in metres.
export const TAN = Math.tan((FOV * Math.PI) / 360);
// The page's own header lies over the top of the picture; the same air is not needed at the foot.
const [HEADER, FOOT] = [64, 24];
// How far the road reaches towards the visitor from the front of the house, in metres, and where it begins: at the edge of the pavement.
const ROAD = 17.6, KERB = 2.3;
// The road is empty. It gets no more of the picture's foot than this.
const EMPTY = 0.12;

// Where the camera has to stand so that w by h metres round (x, y), z deep, fit into the part of the window that the words leave free. cut: how much of the picture's foot they take as well, in dots of the window.
function fit(view, words, share, vw, vh, cut = 0) {
  const foot = FOOT + cut, usable = (vh - HEADER - foot) / vh, high = Math.max(view.h / usable, view.w / (share * (vw / vh))), sy = (HEADER - foot) / 2 / vh;
  // Where the words stand in the sky the house does not hang in the middle: its ground lies as far up what is seen of the picture as asked, whatever shape that has,
  // but in a nearly square one never so far that the window shows what is before the road.
  const y = view.ground === undefined ? view.y : high * (0.5 - sy - Math.min(view.ground + cut / vh, (ROAD * 2 * TAN * (0.5 - sy)) / high)), eye = view.eye ?? y;
  return { x: view.x, y: eye, z: view.z + high / (2 * TAN), plane: view.z, sx: ((words === "left" ? 1 : -1) * (1 - share)) / 2, sy: sy + (y - eye) / high };
}

// The page's sections as stops: from which scroll to which the camera stays with each, and its two views. Beside the picture the words are pinned from the section's top on until its foot comes in. upright: the words lie under the picture, which
// is all there is of vw by vh then; from where to where they are there, and how much of its foot they take (cut), the page says itself.
export function layOut(sections, vw, vh, upright = false) {
  return sections.map(({ name, top, height, share, from = top, to = top + Math.max(0, height - vh), cut = 0 }) => {
    if (!STOPS[name]) throw new Error(`the page has a stop that the house does not: ${name}`);
    const plan = upright ? { ...STOPS[name], ...UPRIGHT[name] } : STOPS[name], free = upright ? 1 : share, wide = fit({ z: 0, ...plan }, plan.words, free, vw, vh, cut);
    return { name, plan, from, to, cut, wide, near: plan.near ? fit(plan.near, plan.words, free, vw, vh, cut) : wide };
  });
}

// What a scroll says: which stop, how far through the time with it (hold), and how far on the way to the next one (going). Both 0 to 1.
export function where(stops, s) {
  let i = 0; while (i < stops.length - 1 && s >= stops[i + 1].from - 1) i += 1;          // a link to a stop may land a part of a dot before it
  const here = stops[i], next = stops[i + 1];
  return { i, here, next, hold: here.to > here.from ? clamp((s - here.from) / (here.to - here.from)) : 1, going: next && s > here.to ? clamp((s - here.to) / Math.max(1, next.from - here.to)) : 0 };
}

// The camera goes up to what a stop is about in the last two thirds of its time there.
export const closeness = (hold) => soft((hold - 0.3) / 0.7);
const between = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t), plane: mix(a.plane, b.plane, t), sx: mix(a.sx, b.sx, t), sy: mix(a.sy, b.sy, t) });
// The view so far on the way (0 to 1) from one to the other.
export function onTheWay(from, to, t) {
  const view = between(from, to, smoother(t));
  // Out of the room before it passes a wall: a step back on the way, and further back the further the next room is, so that the house does not rush by.
  view.z += Math.sin(Math.PI * t) ** 2 * (Math.max(0, 9 - Math.min(from.z, to.z)) * 0.55 + Math.max(0, Math.abs(to.x - from.x) - 6) * 0.85 * (from.z < 20 && to.z < 20)); return view;
}
export function lookFrom({ here, next, hold, going }) { const at = between(here.wide, here.near, closeness(hold)); return going ? onTheWay(at, next.wide, going) : at; }

// In an upright window the words of a stop lie under the picture. On the way to the next stop there are none, so the picture opens down to the foot of the window there (deep), and the next words push its lower edge up again as they come.
// How far down the window it reaches at a scroll, in dots. Beside the words it always fills the window (deep is vh then).
export function opening(stops, s, vh, deep) {
  const { here, next, going } = where(stops, s), rest = vh - here.cut; if (!going) return rest; const pushed = vh - next.cut; return Math.max(pushed, Math.min(mix(rest, deep, soft(going / 0.3)), pushed + next.from - s));
}

// The camera looks straight ahead and steps aside with the pointer (px, py: -1 to 1), like somebody in front of a stage. The plane it looks at keeps
// its place in the window, so what stands beside the words does not swim. right and down move the picture, in parts of its width and of its height; foot is how far down it reaches, in parts of its height (edge: the same in dots).
export function stand(view, px, py, vw, vh, edge = vh) {
  const far = view.z - view.plane, high = 2 * TAN * far, wide = high * (vw / vh), dx = px * far * 0.042, dy = -py * far * 0.022, foot = edge / vh, at = { x: view.x + dx, y: view.y + dy, z: view.z, right: view.sx + dx / wide, down: view.sy - dy / high, foot };
  // From far away the road would fill the foot of the picture. The house comes down over it instead, and more of its upper floor and the sky is seen.
  const over = at.z > KERB + 0.1 ? foot * (1 - EMPTY) - (0.5 + at.down + at.y / (2 * TAN * (at.z - KERB))) : 0; if (over > 0) at.down += (over * over) / (over + 0.03); return at;
}
// The part of a plane z metres deep that the picture shows from there: [left, right, bottom, top].
export function shows(at, z, vw, vh) {
  const high = 2 * TAN * (at.z - z), wide = high * (vw / vh);
  return [at.x + (-0.5 - at.right) * wide, at.x + (0.5 - at.right) * wide, at.y - (at.foot - 0.5 - at.down) * high, at.y + (0.5 + at.down) * high];
}

// Whether somebody who stands there sees a place in the house, or anything within `round` metres of it. The rooms and the courtyard are open to the front and to nothing else, so from outside a room is seen through its own front only.
// Whoever walks on a roof walks behind its battlements, and the visitor's eye is never high enough to look over them.
const [ROOM_DEEP, YARD_DEEP, BATTLEMENTS] = [3.8, 9, 0.7];
const framed = (at, x, y, z, round, vw, vh) => { if (z > at.z - 0.5) return false; const [left, right, bottom, top] = shows(at, z, vw, vh); return x > left - round && x < right + round && y > bottom - round && y < top + round; };
export function sees(at, [x, y, z], round, vw, vh) {
  if (!framed(at, x, y, z, round, vw, vh)) return false;
  if (y > TOP - 0.2) return y > TOP + BATTLEMENTS || z > -0.4 || Math.abs(x) > EDGE; if (z > -0.4 || Math.abs(x) > EDGE) return true; if (z < -(Math.abs(x) < YARD ? YARD_DEEP : ROOM_DEEP) - 0.1) return false;
  // Through which front: that of the room it is in, of both when it is in the door between them.
  const k = -z / (at.z - z), across = x + (at.x - x) * k, high = y + (at.y - y) * k, more = round * (1 - k); return Object.values(FRONTS).some(([x0, x1, y0, y1]) => x > x0 - round && x < x1 + round && y > y0 - 0.2 && y < y1 + 0.2 && across > x0 - more && across < x1 + more && high > y0 - more && high < y1 + more);
}

// How well hidden a place is: 0 somebody sees it, 1 the house is in front of it, 2 it is outside the window.
export const hides = (at, [x, y, z], round, vw, vh) => (sees(at, [x, y, z], round, vw, vh) ? 0 : framed(at, x, y, z, round, vw, vh) ? 1 : 2);

// The robot's line on the workshop's floor. workshop.py lays the same one.
export function robotLine(t) {
  const a = 2 * Math.PI * t, [x, y] = PLACE[WORKSHOP]; return [x + 0.62 + 1.32 * Math.cos(a) * (1 + 0.10 * Math.cos(2 * a)), y, -0.92 + 0.44 * Math.sin(a) + 0.11 * Math.sin(2 * a)];
}
