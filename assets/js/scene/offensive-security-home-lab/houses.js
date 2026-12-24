// ABOUTME: The four machines of the lab as four houses on one street, each on a chip of its own: an attacker, two old targets and a tall one.
// ABOUTME: Every house puts its parts, its windows and its signs into the town's own lists, and gives back what can change on it.
import { THREE } from "../kit.js";
import { PURPLE } from "./light.js";
import { builtOf, lightsOf, partList } from "./parts.js";

// How high the top of a chip is over the ground. Everything on it is counted from there.
export const CHIP_TOP = 1.2;
const Y = CHIP_TOP;
export const CHIP_FRONT = 6.2;

function chip({ add }, tones, x, w) {
  add(tones.chip, 0.34)(w, 0.9, CHIP_FRONT * 2, x, 0.75, 0);
  const pin = add(tones.metal, 0);
  const count = Math.round(w / 1.2);
  for (let i = 0; i < count; i++) {
    for (const side of [-1, 1]) {
      const px = x + (i - (count - 1) / 2) * 1.2;
      pin(0.42, 0.2, 0.86, px, 0.62, side * (CHIP_FRONT + 0.25));
      pin(0.42, 0.62, 0.18, px, 0.32, side * (CHIP_FRONT + 0.62));
    }
  }
}

// --- the parts of a house ---

// A window in a wall that faces the reader or the reader's right, with its middle at the place: a frame, a sill, and the room behind it.
function windowIn({ add }, rooms, tones, { x, y, z, w, h, side = "front", bars = [2, 2], sill = true }) {
  const frame = add(tones.trim, 0.12);
  const out = (dx, dy, dz) => (side === "front" ? [x + dx, y + dy, z + dz] : [x + dz, y + dy, z - dx]);
  const piece = (pw, ph, pd, dx, dy, dz) => frame(side === "front" ? pw : pd, ph, side === "front" ? pd : pw, ...out(dx, dy, dz));
  const t = 0.17;
  piece(w + t * 2, t, 0.2, 0, h / 2 + t / 2, 0.06);
  piece(t, h, 0.2, -w / 2 - t / 2, 0, 0.06);
  piece(t, h, 0.2, w / 2 + t / 2, 0, 0.06);
  piece(w + 0.62, 0.2, sill ? 0.46 : 0.2, 0, -h / 2 - 0.1, 0.12);
  rooms.wall(side, out(0, -h / 2, 0.04), [w, h], [1, 1], { lit: 1, pane: [1, 1], bars, room: 1.9, tone: tones.black });
}

// Two slopes of boards lying over each other from the ridge down, the ridge running away from the reader. `gone` leaves boards out.
function gableRoof({ add }, tones, { x, w, d, eaves, apex, over = 0.7, boards = 5, gone = [], tone = tones.roof }) {
  const slope = Math.atan((apex - eaves) / (w / 2));
  const step = (w / 2 + over) / Math.cos(slope) / boards;
  const board = add(tone, 0.3);
  for (const way of [-1, 1]) {
    for (let i = 0; i < boards; i++) {
      if (gone.some(([side, n]) => side === way && n === i)) continue;
      const s = (i + 0.5) * step;
      board(step + 0.2, 0.2, d + over * 2, x + way * Math.cos(slope) * s, apex - Math.sin(slope) * s + 0.16, 0, [0, 0, -way * (slope - 0.06)]);
    }
  }
  add(tones.trim, 0.2)(0.52, 0.25, d + over * 2 + 0.12, x, apex + 0.3, 0);
}
const wedge = (w, rise, d) => {
  const shape = new THREE.Shape().moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(0, rise).lineTo(-w / 2, 0);
  return new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
};

// A door with two panels and a handle, turned about its left side.
function door({ add }, tones, { x, y, z, w, h, tone, turn = 0 }) {
  const at = (dx, dy, dz) => {
    const r = dx + w / 2;
    return [x - w / 2 + r * Math.cos(turn) + dz * Math.sin(turn), y + dy, z - r * Math.sin(turn) + dz * Math.cos(turn)];
  };
  add(tone, 0.4)(w, h, 0.17, ...at(0, h / 2, 0), [0, turn, 0]);
  for (const part of [0.27, 0.7]) add(tone, 0.4)(w * 0.62, h * 0.3, 0.08, ...at(0, h * part, 0.12), [0, turn, 0]);
  add(tones.trim, 0)(0.15, 0.15, 0.25, ...at(w * 0.36, h * 0.48, 0.17), [0, turn, 0]);
}
function doorway({ add }, tones, { x, z, w, h }) {
  const frame = add(tones.trim, 0.15);
  frame(w + 0.44, 0.22, 0.3, x, Y + h + 0.11, z + 0.08);
  for (const side of [-1, 1]) frame(0.22, h, 0.3, x + side * (w / 2 + 0.11), Y + h / 2, z + 0.08);
  add(tones.metal, 0.2)(w + 0.9, 0.2, 0.9, x, Y + 0.1, z + 0.45);
}

// The house's number, on two posts over its roof.
function number({ list, signs }, tones, words, x, high, z = 0, wide = 3.7) {
  for (const side of [-1, 1]) list.add(tones.metal, 0.3)(0.12, 1.1, 0.12, x + side * wide * 0.28, high + 0.4, z - 0.12);
  list.add(tones.black, 0.4)(wide + 0.16, wide / 2 + 0.16, 0.16, x, high + 0.9 + wide / 4, z - 0.1);
  return signs.add(words, [x, high + 0.9 + wide / 4, z], wide);
}

// --- the houses ---

// Kali: tall, narrow and dark, with its own light behind every window.
export function kaliHouse(x, town, tones) {
  const { black: list, windows, signs } = town;
  const own = windows.group({ home: tones.day ? PURPLE : town.attacker, strong: 0.95 });
  const [w, d, eaves, apex] = [7.75, 8, 10.6, 16];
  const front = d / 2;
  const coat = tones.day ? tones.black.clone().lerp(PURPLE, 0.42) : tones.dark.clone().lerp(PURPLE, 0.05);
  const frames = { ...tones, trim: tones.day ? tones.dark : tones.roof };
  chip(town.list, tones, x, 12.6);
  list.add(coat, 0.5)(w, eaves, d, x, Y + eaves / 2, 0);
  list.put(wedge(w, apex - eaves, d), [x, Y + eaves, 0], coat, 0.5);
  gableRoof(list, { ...tones, trim: tones.black }, { x, w, d, eaves: Y + eaves, apex: Y + apex, boards: 6, tone: tones.day ? tones.black.clone().lerp(tones.wall, 0.12) : tones.black });
  for (const dx of [-2, 2]) windowIn(list, own, frames, { x: x + dx, y: Y + 7.9, z: front, w: 1.3, h: 3.2, bars: [2, 3] });
  windowIn(list, own, frames, { x, y: Y + 12.4, z: front, w: 1.7, h: 1.7, sill: false });
  for (const dz of [-1.7, 1.8]) windowIn(list, own, frames, { x: x + w / 2, y: Y + 7.9, z: dz, w: 1.3, h: 3.2, bars: [2, 3], side: "right" });
  doorway(list, frames, { x, z: front, w: 2.1, h: 3.5 });
  door(list, frames, { x, y: Y, z: front + 0.03, w: 2.1, h: 3.5, tone: coat });
  return {
    state: own.state, front, high: Y + apex, w,
    prompt: signs.add(">_", [x, Y + 4.82, front + 0.16], 2.7),
    number: number({ list, signs }, frames, "10", x, Y + apex)
  };
}

// Metasploitable 2: old and never kept up. A board is off the roof, a window is nailed over and the door does not shut.
export function oldHouse(x, town, tones) {
  const { list, windows } = town;
  const own = windows.group({ strong: 0.92 });
  const [w, d, eaves, apex] = [9.5, 7.75, 5.5, 9.8];
  const front = d / 2;
  chip(list, tones, x, 14);
  const boards = 7;
  for (let i = 0; i < boards; i++) list.add(tones.wall.clone().multiplyScalar(i % 2 ? 0.9 : 1), 0.28)(w, eaves / boards + 0.02, d, x, Y + ((i + 0.5) * eaves) / boards, 0);
  list.put(wedge(w, apex - eaves, d), [x, Y + eaves, 0], tones.wall, 0.28);
  gableRoof(list, tones, { x, w, d, eaves: Y + eaves, apex: Y + apex, gone: [[1, 2]] });
  list.add(tones.wall, 0.3)(1.4, 3.8, 1.4, x - 2.9, Y + 8.7, -1, [0, 0, 0.09]);
  windowIn(list, own, tones, { x: x - 2.95, y: Y + 2.95, z: front, w: 1.75, h: 2 });
  windowIn(list, own, tones, { x: x + w / 2, y: Y + 2.95, z: 0.2, w: 1.75, h: 2, side: "right" });
  windowIn(list, own, tones, { x, y: Y + 7.1, z: front, w: 1.25, h: 1.25, sill: false });
  // The one that is nailed over.
  for (const turn of [0.42, -0.36]) list.add(tones.trim, 0.35)(3.1, 0.52, 0.15, x + 3.05, Y + 2.95 + turn * 0.6, front + 0.15, [0, 0, turn]);
  list.add(tones.black, 0)(1.9, 2.1, 0.06, x + 3.05, Y + 2.95, front + 0.01);
  doorway(list, tones, { x: x + 0.2, z: front, w: 2.1, h: 3.5 });
  door(list, tones, { x: x + 0.2, y: Y, z: front + 0.1, w: 2.1, h: 3.5, tone: tones.roof, turn: -0.75 });
  own.wall("front", [x + 0.2, Y, front + 0.03], [2.1, 3.5], [1, 1], { lit: 1, pane: [1, 1], room: 1.6, tone: tones.black });
  return { state: own.state, front, high: Y + apex, w, number: number(town, tones, "21", x, Y + apex + 0.3) };
}

// Metasploitable 3, the Ubuntu build: a plain house, looked after.
export function linuxHouse(x, town, tones) {
  const { list, windows } = town;
  const own = windows.group({ strong: 0.92 });
  const [w, d, eaves, apex] = [9.25, 8, 8.1, 13];
  const front = d / 2;
  chip(list, tones, x, 14);
  list.add(tones.wall, 0.3)(w, eaves, d, x, Y + eaves / 2, 0);
  // the plinth, which leaves the doorway free
  const [out, gap] = [(w + 0.38) / 2, 1.22];
  for (const side of [-1, 1]) list.add(tones.trim, 0.2)(out - gap, 1, d + 0.38, x + (side * (out + gap)) / 2, Y + 0.5, 0);
  list.put(wedge(w, apex - eaves, d), [x, Y + eaves, 0], tones.wall, 0.3);
  gableRoof(list, tones, { x, w, d, eaves: Y + eaves, apex: Y + apex });
  list.add(tones.wall, 0.3)(1.5, 5.2, 1.5, x + 3.3, Y + 10.95, -1.5);
  for (const dx of [-2.75, 0, 2.75]) windowIn(list, own, tones, { x: x + dx, y: Y + 6.4, z: front, w: 1.55, h: 1.95 });
  for (const dx of [-2.9, 2.9]) windowIn(list, own, tones, { x: x + dx, y: Y + 3.1, z: front, w: 1.65, h: 2.05 });
  windowIn(list, own, tones, { x, y: Y + 10, z: front, w: 1.35, h: 1.35, sill: false });
  for (const dz of [-1.9, 1.8]) windowIn(list, own, tones, { x: x + w / 2, y: Y + 5.8, z: dz, w: 1.65, h: 2.15, side: "right" });
  doorway(list, tones, { x, z: front, w: 2, h: 3.4 });
  door(list, tones, { x, y: Y, z: front + 0.03, w: 2, h: 3.4, tone: tones.roof });
  return { state: own.state, front, high: Y + apex, w, number: number(town, tones, "23", x, Y + apex) };
}

// Metasploitable 3, the Windows build: the tall one, with a door on the street for each port that is open.
const PORTS = [["445", "smb"], ["80", "http"], ["3389", "rdp"], ["22", "ssh"]];
const DOORS = [-3.4, -0.4, 2.6, 5.6];
// The small door that has no number and is on no list.
const OWN_DOOR = -6.45;
const FLOORS = { count: 9, high: 2.05 };
export function serverTower(x, town, tones, rig) {
  const { list, windows, signs } = town;
  const wall = tones.day ? tones.wall : tones.roof.clone().lerp(tones.metal, 0.3);
  const base = { w: 16, h: 5.7, front: 4.5 };
  const rise = FLOORS.count * FLOORS.high;
  const [offices, lift, top] = [windows.group({ floors: FLOORS.count }), windows.group({ floors: rise / 0.95, strong: 0.85 }), windows.group()];
  chip(list, tones, x, 19);
  // the ground floor, with the doors in it
  list.add(tones.wall, 0.3)(base.w, base.h, base.front * 2, x, Y + base.h / 2, 0);
  for (const [side, way] of [["right", 1], ["left", -1]]) {
    offices.wall(side, [x + way * (base.w / 2 + 0.02), Y + 1.3, 0], [8, 3], [4, 1], { lit: 0.9, pane: [0.72, 0.84], bars: [1, 2], tone: tones.wall });
  }
  list.add(tones.trim, 0.25)(base.w + 0.6, 0.32, base.front * 2 + 0.6, x, Y + base.h + 0.16, 0);
  // the floors over it, with a glass lift that goes up over the first door
  const foot = Y + base.h + 0.32;
  const [w, d] = [13.6, 8];
  list.add(wall, 0.45)(w - 0.05, rise, d - 0.05, x, foot + rise / 2, 0);
  offices.wall("front", [x, foot, d / 2], [w, rise], [10, FLOORS.count], { lit: 0.66, pane: [0.78, 0.7], tone: wall });
  offices.wall("right", [x + w / 2, foot, 0], [d, rise], [6, FLOORS.count], { lit: 0.6, pane: [0.78, 0.7], tone: wall });
  offices.wall("left", [x - w / 2, foot, 0], [d, rise], [6, FLOORS.count], { lit: 0.6, pane: [0.78, 0.7], tone: wall });
  for (let i = 0; i <= 5; i++) list.add(tones.trim, 0.2)(0.17, rise, 0.28, x - w / 2 + (i * w) / 5, foot + rise / 2, d / 2 + 0.1);
  const shaft = x + DOORS[0];
  list.add(tones.trim, 0.25)(2.5, rise + 0.4, 0.62, shaft, foot + rise / 2, d / 2 + 0.16);
  lift.wall("front", [shaft, foot, d / 2 + 0.5], [1.95, rise], [1, Math.round(rise / 0.95)], { lit: 1, pane: [0.94, 0.9], tone: tones.black });
  // the top: set back, one wide room
  list.add(tones.trim, 0.25)(w + 0.5, 0.32, d + 0.5, x, foot + rise + 0.16, 0);
  const under = foot + rise + 0.32;
  list.add(wall, 0.4)(10.75, 2.9, 6.15, x, under + 1.45, 0);
  top.wall("front", [x, under, 3.1], [10.8, 2.9], [5, 1], { lit: 1, pane: [0.94, 0.78], tone: wall });
  top.wall("right", [x + 5.4, under, 0], [6.2, 2.9], [3, 1], { lit: 1, pane: [0.94, 0.78], tone: wall });
  top.wall("left", [x - 5.4, under, 0], [6.2, 2.9], [3, 1], { lit: 1, pane: [0.94, 0.78], tone: wall });
  const roof = under + 2.9;
  list.add(tones.trim, 0.3)(11.3, 0.3, 6.7, x, roof + 0.15, 0);
  list.add(tones.metal, 0.4)(2.1, 0.9, 1.9, x + 3.6, roof + 0.75, -1);

  const slots = DOORS.map((dx) => x + dx);
  const front = base.front;
  slots.forEach((slot, i) => {
    doorway(list, tones, { x: slot, z: front, w: 1.95, h: 3.4 });
    // The first one is hung apart from the walls, because it is the one that opens.
    if (i > 0) door(list, tones, { x: slot, y: Y, z: front + 0.03, w: 1.95, h: 3.4, tone: tones.roof });
  });
  const ownX = x + OWN_DOOR;
  list.add(tones.trim, 0.2)(1.5, 0.16, 0.24, ownX, Y + 2.5, front + 0.08);
  for (const side of [-1, 1]) list.add(tones.trim, 0.2)(0.14, 2.42, 0.24, ownX + side * 0.68, Y + 1.21, front + 0.08);

  // `at` is the left side of a door, about which it turns.
  const hung = (wide, high, at) => {
    const parts = partList();
    door(parts, tones, { x: wide / 2, y: 0, z: 0, w: wide, h: high, tone: tones.roof });
    const leaf = builtOf(parts, rig, tones.line, 0.6);
    leaf.position.set(...at);
    return leaf;
  };
  return {
    state: offices.state, lift: lift.state, top: top.state, foot, rise, high: roof, front, slots, shaft, w,
    // The first door and what is seen behind it, and the same for the small one.
    leaf: hung(1.95, 3.4, [slots[0] - 0.975, Y, front + 0.05]), behind: lightsOf([[1.95, 3.4, [slots[0], Y + 1.7, front + 0.02]]], PURPLE),
    own: hung(1.22, 2.4, [ownX - 0.61, Y, front + 0.05]), ownBehind: lightsOf([[1.22, 2.4, [ownX, Y + 1.2, front + 0.02]]], PURPLE), ownX,
    room: [x, under + 1.5, 3.12],
    ports: PORTS.map(([port, service], i) => signs.add(port, [slots[i], Y + 4.55, front + 0.2], 2.5, { small: service, tall: 0.62 })),
    number: number(town, tones, "22", x - 1.6, roof + 0.2, 1.4, 4.4)
  };
}
