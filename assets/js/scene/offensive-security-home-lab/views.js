// ABOUTME: Where the reader stands in the Home Lab's world: a view is a place that is kept in the middle of what an act's words leave
// ABOUTME: free of the window, with room round it, so every size of window sees the same thing. Also what each act hands to the engine.
import { THREE, clamp01, ease, lerp, nameplate } from "../kit.js";
import { oneAtATime, roomBeside } from "../names.js";

const FOV = 34;
const toRadians = (degrees) => (degrees * Math.PI) / 180;
const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
// With motion off every act is shown finished, and is looked at from where the reader would have ended.
export const settled = () => lessMotion.matches || document.body.dataset.motion === "off";

const mixed = (from, to, k) => Object.fromEntries(Object.keys(from).map((key) => [key, lerp(from[key], to[key], k)]));
export const share = ([from, to], p) => clamp01((p - from) / (to - from));

// How clear of an act's words what is seen beside them is kept, in the page's pixels.
const CLEAR = 36;

const pose = { position: new THREE.Vector3(), look: new THREE.Vector3(), fov: FOV };
const [ahead, right, up] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function facing({ turn, pitch }) {
  const [t, p] = [toRadians(turn), toRadians(pitch)];
  ahead.set(Math.sin(t) * Math.cos(p), Math.sin(p), -Math.cos(t) * Math.cos(p));
  right.set(Math.cos(t), 0, Math.sin(t));
  up.crossVectors(right, ahead);
}
// A place that a view keeps clear: `u` to the right and `v` upwards, each from -1 to 1. What stands there is inside the picture at every
// size of window.
export function spotIn(view, u, v) {
  facing(view);
  return new THREE.Vector3(view.x, view.y, view.z).addScaledVector(right, (u * view.across) / 2).addScaledVector(up, (v * view.high) / 2).toArray();
}
// The camera for a view, in the measures of the set it is handed to. The place `x`, `y`, `z` stands in the middle of the free room, with
// space round it for `across` by `high`. `turn` is which way the reader looks, in degrees from straight back into the picture, less than
// nought to the left; `pitch` is upwards. In a narrow room a wide view would be a small picture with empty room over and under it, so it
// gives up its two sides until it fills this share of the height, or until only its `core` is left, whose middle is `aside` of the view's.
const FILLED = 0.7;
function poseOf(room, view, set) {
  const [w, h] = [window.innerWidth, window.innerHeight];
  const [wide, tall] = [room.right - room.left, room.bottom - room.top];
  const dots = h / 2 / Math.tan(toRadians(FOV / 2));
  const across = Math.min(Math.max((view.high * wide) / tall / FILLED, view.core), view.across);
  const given = view.across > view.core ? (view.across - across) / (view.across - view.core) : 0;
  const off = Math.max((across * dots) / wide, (view.high * dots) / tall);
  facing(view);
  pose.position.set(view.x, view.y, view.z).addScaledVector(ahead, -off).addScaledVector(right, view.aside * given)
    .addScaledVector(right, (-off * ((room.left + room.right) / 2 - w / 2)) / dots)
    .addScaledVector(up, (off * ((room.top + room.bottom) / 2 - h / 2)) / dots);
  pose.look.copy(pose.position).addScaledVector(ahead, 100);
  set.worldToLocal(pose.position);
  set.worldToLocal(pose.look);
  return pose;
}
export const view = (x, y, z, turn, pitch, across, high, core = across, aside = 0) => ({ x, y, z, turn, pitch, across, high, core, aside });

// The two views that the reader is between at `p` of the hold, and how far they are from the first to the second.
function between(views, p) {
  let i = 0;
  while (i < views.length - 2 && p > views[i + 1][0]) i++;
  const [[from, a], [to, b]] = [views[i], views[i + 1]];
  return [a, b, ease(clamp01((p - from) / (to - from)))];
}
// How near the reader is to standing at one of an act's views: 1 is right there.
export function standsAt(views, at, p) {
  const [a, b, k] = between(views, p);
  return (a === at ? 1 - k : 0) + (b === at ? k : 0);
}

// One act as the engine wants it.
//
//   inner    what is the act's own, placed in the world's measures
//   faces    which way the act's things face, in degrees round, if it is not straight out to the front
//   hold     the share of the act that the reader stays for, before they ride on to the next
//   contained  all of it is there from the start, and in the picture. An act whose things come one after another is not
//   views    [at, view], `at` a share of the hold: the reader glides from one to the next
//   update   (time, p, camera), `p` being how much of the hold has gone
export function actOf(number, acts, { inner, faces = 0, hold, contained = true, views, update }) {
  const group = new THREE.Group();
  group.rotation.y = toRadians(faces);
  group.add(inner);
  // Set by the stage, once the engine has put the group where it wants it.
  inner.matrixAutoUpdate = false;
  // The engine measures a set by what stands in it, and an act has nothing of its own before the stage hands it something.
  const middle = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), new THREE.MeshBasicMaterial({ color: 0 }));
  middle.position.copy(views[0][1]);
  inner.add(middle);
  // The engine hides a label behind what is not its own. Here every label of an act belongs to all that stands in it.
  group.userData.plateSolids = [];
  const seen = (p) => mixed(...between(views, p));
  acts[number] = { group, inner, first: () => seen(settled() ? 1 : 0) };
  return {
    group, hold, contained,
    // Where the engine's own camera would be. It asks for that to set the acts apart, and takes no picture from there.
    mod: () => ({ dx: 0, dy: 20, dz: 80, df: 0 }),
    camera: (held) => poseOf(roomBeside(number, CLEAR), seen(settled() ? 1 : held), group),
    // The next act's words leave another part of the window free, so the room is on its way from the one to the other as the view is.
    ride: (k) => poseOf(mixed(roomBeside(number, CLEAR), roomBeside(number + 1, CLEAR), k), mixed(seen(1), acts[number + 1].first(), k), group),
    update: (time, p, camera) => update(time, clamp01(p / hold), camera)
  };
}

// What an act says, one name at a time: [from, name, second line, to], `from` being the share of the hold at which it takes over from the one
// before. They are on cards like the town's own signs, for there are lit windows behind most of them. A long second line is set smaller, for the
// plate can only be so wide.
export const says = (act, group, palette, names) => oneAtATime((words, sub) => nameOf(group, palette, words, sub), names, { act, colour: palette.accents[act] });
function nameOf(group, palette, words, sub) {
  const plate = nameplate(words, sub, palette.accents[0], palette.deep, 44, true, Math.min(40, Math.floor(580 / (sub.length * 0.6))));
  plate.userData.primary = true;
  plate.userData.tag = palette.lightRoom ? { paper: "rgba(255, 255, 255, 0.95)", ink: "#0b0f14" } : { paper: "rgba(7, 8, 11, 0.94)", ink: "#f2f7fb" };
  plate.show = (shown) => { plate.material.opacity = shown ? 1 : 0; };
  group.add(plate);
  return plate;
}
