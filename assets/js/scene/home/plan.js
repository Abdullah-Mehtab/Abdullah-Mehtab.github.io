// ABOUTME: Where the rooms are, in metres, and from where each stop of the page looks at the house. The numbers match the Blender model (plan.py).
export const [OUTSIDE, STUDY, BEDROOM, STAIRS, WORKSHOP, KITCHEN, GARAGE, HALL, ROOF, STREET, FRONT] = Array.from({ length: 11 }, (_, i) => i);          // STAIRS is the whole courtyard, FRONT the brick front with its lanterns
export const ROOMS = 11;
export const [STOREY, TOP] = [3.3, 6.6];                 // the floor upstairs, the roofs of the towers
export const [YARD, TOWER, EDGE] = [3.2, 8.3, 13.4];     // from the middle of the house: to the courtyard's sides, to the outer side of a tower, to the outside of the house
export const FACE = 0.34;                                // how far the brick front stands before the rooms
const [BAY, CLEAR] = [4.8, 2.88];
export const FOV = 28;
// The middle of each room's floor.
export const PLACE = { [STUDY]: [-5.8, STOREY], [BEDROOM]: [5.8, STOREY], [WORKSHOP]: [5.8, 0], [KITCHEN]: [-5.8, 0], [GARAGE]: [-10.8, 0], [HALL]: [10.8, 0] };

// The open front of each room: left, right, bottom, top. The roofs, the street and the brick front have none, they are always there.
export const FRONTS = { [STAIRS]: [-YARD, YARD, 0, TOP], ...Object.fromEntries(Object.entries(PLACE).map(([room, [x, y]]) => [room, [x - BAY / 2, x + BAY / 2, y, y + CLEAR]])) };
export const ROOM_OF = { study: STUDY, bedroom: BEDROOM, stairs: STAIRS, workshop: WORKSHOP, kitchen: KITCHEN, garage: GARAGE, hall: HALL };
// What stands on the ground from the left to the right, and where one ends and the next begins. Light falls out of each onto the pavement before it.
export const ALONG = [GARAGE, KITCHEN, STAIRS, WORKSHOP, HALL];
export const BETWEEN = [-TOWER, -YARD - 0.1, YARD + 0.1, TOWER];

// The mirror in the hall: the middle of its glass, how deep it hangs, and how wide it is from the middle (hall.py).
export const MIRROR = [PLACE[HALL][0] - 0.75, 1.72, -3.786, 0.349];

// How bright each room's lamps are at a stop. The rooms nobody is in are nearly dark, the courtyard and the front half lit; the bulbs on the terraces are low, because words stand before them.
const lit = (rooms, others = 0.08) => Array.from({ length: ROOMS }, (_, i) => ({ [STAIRS]: 0.45, [FRONT]: 0.5, [ROOF]: 0.2, [STREET]: 0.3, ...rooms })[i] ?? others);
const all = (level, rooms = {}) => Array.from({ length: ROOMS }, (_, i) => rooms[i] ?? level);

// x, y: the middle of what is looked at, from the middle of the room's floor. w, h: how much of it has to fit beside the words, in metres. z: how deep it lies.
// near: where the camera has got to when the stop is left. words: the side of the window the words are on. shade: how dark that side is made, on arriving and when near; wide: how much further that reaches for a broad column of words.
const room = (number, { near, ...view }, words, shade) => { const [x, y] = PLACE[number], put = (v) => ({ ...v, x: x + v.x, y: y + v.y }); return { ...put(view), words, shade, near: put(near), lamps: lit({ [number]: 1 }) }; };
const ARRIVING = { x: 0, y: 1.45, w: 5.3, h: 3.35 };
// ground: how far up the window the ground lies, for a view that has the words in the sky over the house and not beside it. eye: from how high one looks, where that is not the middle of the picture:
// on the first screen one stands on the roof and looks up at the face.
export const STOPS = {
  sky: { x: 0, y: 12.55, eye: 7.45, w: 8.4, h: 10.4, z: -1.5, words: "left", shade: [0.55, 0.55], lamps: all(0, { [ROOF]: 1 }) },
  house: { x: 0, w: 28.2, h: 14, ground: 0.115, words: "left", lamps: all(1) },
  study: room(STUDY, { ...ARRIVING, near: { x: 0.35, y: 1.36, w: 3.5, h: 2.4, z: -2.4 } }, "left", [0.92, 1]),
  bedroom: room(BEDROOM, { ...ARRIVING, near: { x: -0.72, y: 1.10, w: 2.0, h: 1.42, z: -3.1 } }, "right", [0.92, 1]),
  stairs: { x: 0, y: 3.15, w: 6.6, h: 6.3, words: "right", shade: [1, 1], wide: 1.8, near: { x: 0.2, y: 2.25, w: 4.6, h: 3.7, z: -5 }, lamps: lit({ [STAIRS]: 1 }) },
  workshop: room(WORKSHOP, { ...ARRIVING, near: { x: -0.5, y: 1.2, w: 4.2, h: 2.6, z: -3.2 } }, "right", [0.9, 1]),
  kitchen: room(KITCHEN, { ...ARRIVING, near: { x: 1.05, y: 0.62, w: 3.1, h: 2.75, z: -1.6 } }, "left", [0.9, 1]),
  garage: room(GARAGE, { ...ARRIVING, near: { x: 0.1, y: 1.05, w: 3.9, h: 2.5, z: 0.4 } }, "left", [0.72, 0.85]),
  hall: room(HALL, { ...ARRIVING, near: { x: 0.16, y: 1.36, w: 4.2, h: 2.6, z: -1.4 }, wide: 0.7 }, "right", [1, 1]),
  street: { x: 4.75, w: 37.3, h: 15, ground: 0.155, words: "right", lamps: all(1) }
};

// The same stops in a window taller than it is wide, a phone held upright: the picture is its upper part and the words lie under it, so nothing stands beside it and less of the house fits across. Along the house the camera goes from its
// right half to its left, where the first room is.
const upright = (number, view, near) => { const [x, y] = PLACE[number], put = (v) => ({ ...v, x: x + v.x, y: y + v.y }); return { ...put({ ...ARRIVING, w: 5, ...view }), near: put(near) }; };
export const UPRIGHT = {
  sky: { x: 0, y: 12.35, w: 7.4, h: 10.2 },
  house: { x: 7.8, w: 11.2, h: 8.4, ground: 0.17, near: { x: -7.8, w: 11.2, h: 8.4, ground: 0.17, z: 0 } },
  study: upright(STUDY, {}, { x: 0.40, y: 1.32, w: 4.1, h: 2.3, z: -2.4 }),
  bedroom: upright(BEDROOM, {}, { x: -0.10, y: 1.34, w: 3.8, h: 1.9, z: -3.1 }),
  stairs: { x: 0, y: 3.25, w: 6.6, h: 6.1, near: { x: 0.25, y: 2.35, w: 4.0, h: 2.9, z: -5 } },
  workshop: upright(WORKSHOP, {}, { x: 0.08, y: 1.2, w: 4.35, h: 2.6, z: -3.2 }),
  kitchen: upright(KITCHEN, {}, { x: 0.28, y: 1.10, w: 4.15, h: 2.5, z: -1.6 }),
  garage: upright(GARAGE, {}, { x: 0.1, y: 1.05, w: 3.9, h: 2.4, z: 0.4 }),
  hall: upright(HALL, {}, { x: 0.06, y: 1.34, w: 4.45, h: 2.4, z: -1.4 }),
  // The end: the truck comes and stops, then the camera goes up to Cassie, who sits by the gate.
  street: { x: 14.9, w: 14.2, h: 6, ground: 0.25, near: { x: 11.7, y: 1.22, w: 6.7, h: 3.6, z: 0.8 } }
};
