// ABOUTME: The wagons of a+b*c$, the train this film follows: closed vans, containers on flat wagons, and a brake van at the end.
// ABOUTME: Each carries its text on a roller blind, which rolls from the letter to a value or a register as the program works it out.
//
// Each kind of token is its own kind of wagon, so the kinds read with every word covered: a name is a closed van, an operator is a
// container in the room's colour, and the end mark is the brake van that ends every train.
import { THREE, addToShader, assembled, clamp01, ease, lerp, painted, pasted, seeded } from "../kit.js";
import { hex, materials, readyPicture } from "../materials.js";
import { GAUGE, MONO, RAIL_TOP, at, box, carriedLamp, clearOfFog, laidOver, once, shade, wholeUnderWagons } from "./yard.js";

// The expression, in the order it is read, and what each piece of it is.
export const TOKENS = [
  { text: "a", kind: "name" },
  { text: "+", kind: "operator" },
  { text: "b", kind: "name" },
  { text: "*", kind: "operator" },
  { text: "c", kind: "name" },
  { text: "$", kind: "end" }
];

// What each wagon's blind can show, in the order it is on the roll: the register its value ends up in, its letter, and its value. An
// operator has two values, one for each way of reading the line, so its roll goes on to a second letter that has the other value beside it.
const ROLLS = {
  a: ["R0", "a", "2"], b: ["R1", "b", "3"], c: ["R2", "c", "4"],
  "+": ["R4", "+", "14", "5", "+"],
  "*": ["R3", "*", "12", "20", "*"],
  $: ["$", "$"]
};
export const SHOWS = { register: 0, letter: 1, value: 2, otherValue: 3, otherLetter: 4 };

const FLOOR = 3.6; // of a wagon, over the ground
const LENGTH = { name: 9.6, operator: 9.6, end: 12 };
// From the end of a wagon's frame to the face of its buffers.
const BUFFER = 1;
export const outer = (kind) => LENGTH[kind] + BUFFER * 2;
const AXLE = { name: 2.9, operator: 2.9, end: 3.7 };

// A length of roof: an arc across the wagon.
export const roof = (length, width, rise, thick) => once(`roof ${length} ${width} ${rise}`, () => {
  const radius = (width * width / 4 + rise * rise) / (2 * rise);
  const half = Math.asin(width / 2 / radius);
  const across = new THREE.Shape();
  for (let i = 0; i <= 10; i++) {
    const a = -half + (2 * half * i) / 10;
    across[i ? "lineTo" : "moveTo"](radius * Math.sin(a), radius * Math.cos(a) - radius + rise);
  }
  across.lineTo(width / 2, -thick).lineTo(-width / 2, -thick);
  const shape = new THREE.ExtrudeGeometry(across, { depth: length, bevelEnabled: false });
  shape.translate(0, 0, -length / 2).rotateY(Math.PI / 2);
  return shape;
});
export const wheel = (radius) => once(`wheel ${radius}`, () => new THREE.CylinderGeometry(radius, radius, 0.34, 18).rotateX(Math.PI / 2));
export const hub = (radius) => once(`hub ${radius}`, () => new THREE.CylinderGeometry(radius, radius, 0.5, 10).rotateX(Math.PI / 2));
const stock = () => once("buffer stock", () => new THREE.CylinderGeometry(0.28, 0.34, 0.75, 8).rotateZ(Math.PI / 2));
const head = () => once("buffer head", () => new THREE.CylinderGeometry(0.6, 0.6, 0.16, 14).rotateZ(Math.PI / 2));
// The two buffers and the hook at one end of a frame that ends at x.
export const couplings = (x, side, m) => [
  ...[-1, 1].flatMap((z) => [
    { shape: stock(), at: [x + side * 0.37, 3, z * 1.75], tone: m.under, edge: 0 },
    { shape: head(), at: [x + side * 0.85, 3, z * 1.75], tone: m.steel, edge: 0.6 }
  ]),
  { shape: box(1.3, 0.2, 0.3), at: [x + side * 0.55, 2.9, 0], tone: m.dark, edge: 0.4 }
];

// What every wagon stands on: four wheels under a frame with a floor on it, and a brake lever along each side. The same from either end,
// because a wagon that is backed out of a dead end shows its other side.
function underframe(kind, m) {
  const length = LENGTH[kind];
  const parts = [{ shape: box(length, 0.3, 5.7), at: [0, FLOOR - 0.15, 0], tone: m.under, edge: 0.5 }];
  for (const z of [-1, 1]) {
    parts.push(
      { shape: box(length, 0.85, 0.35), at: [0, 3, z * 2.5], tone: m.under, edge: 0.55 },
      { shape: box(4.4, 0.16, 0.16), at: [z * -1.2, 2.1, z * 2.85], turn: [0, z > 0 ? 0 : Math.PI, 0.16], tone: m.steel, edge: 0 }
    );
  }
  for (const x of [-1, 1]) {
    parts.push({ shape: box(0.35, 0.95, 5.7), at: [x * (length / 2 - 0.15), 3, 0], tone: m.under, edge: 0.55 }, ...couplings((x * length) / 2, x, m));
    for (const z of [-1, 1]) {
      parts.push(
        { shape: wheel(1.1), at: [x * AXLE[kind], RAIL_TOP + 1.1, (z * GAUGE) / 2], tone: m.steel, edge: 0.7 },
        { shape: hub(0.34), at: [x * AXLE[kind], RAIL_TOP + 1.1, z * 2.05], tone: m.dark, edge: 0 },
        { shape: box(1.7, 0.95, 0.28), at: [x * AXLE[kind], 2.5, z * 2.6], tone: m.dark, edge: 0.3 }
      );
    }
  }
  return parts;
}

const VAN = { w: 9.4, h: 4.9, d: 5.6 };
const CRATE = { w: 5.7, h: 4.7, d: 5.1, y: FLOOR + 0.15 };
const CABIN = { w: 7, h: 4.8, d: 5.3 };
const BLIND = { name: [5.6, 4.3], operator: [4.3, 3.7], end: [5.4, 4.2] };

const upper = {
  name: (m) => [
    { shape: box(VAN.w, VAN.h, VAN.d), at: [0, FLOOR + VAN.h / 2, 0], tone: m.body, edge: 0.9 },
    { shape: roof(VAN.w + 0.4, VAN.d + 0.4, 1, 0.16), at: [0, FLOOR + VAN.h, 0], tone: m.roof, edge: 0.7 }
  ],
  // The container itself is its own model, because it takes the room's colour. Here are the chains that hold it.
  operator: (m) => [
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => ({
      shape: box(2.7, 0.13, 0.13), at: [x * 3.72, FLOOR + 1.05, z * 2.62], turn: [0, 0, x * -0.86], tone: m.steel, edge: 0
    }))),
    ...[-1, 1].map((x) => ({ shape: box(0.3, 0.45, 5.5), at: [x * 4.55, FLOOR + 0.2, 0], tone: m.under, edge: 0.4 }))
  ],
  // A cabin with an open platform at either end, under one roof.
  end: (m) => [
    { shape: box(CABIN.w, CABIN.h, CABIN.d), at: [0, FLOOR + CABIN.h / 2, 0], tone: m.body, edge: 0.9 },
    { shape: roof(12, 5.9, 0.95, 0.16), at: [0, FLOOR + CABIN.h, 0], tone: m.roof, edge: 0.7 },
    ...[-1, 1].flatMap((x) => [
      { shape: box(0.2, 0.22, 5.2), at: [x * 5.7, FLOOR + 1.75, 0], tone: m.steel, edge: 0.5 },
      { shape: box(0.2, 0.9, 5.2), at: [x * 5.7, FLOOR + 0.45, 0], tone: m.body, edge: 0.7 },
      ...[-1, 1].map((z) => ({ shape: box(0.26, CABIN.h, 0.26), at: [x * 5.7, FLOOR + CABIN.h / 2, z * 2.55], tone: m.body, edge: 0.6 }))
    ]),
    ...[-1, 1].map((z) => ({ shape: box(11.2, 0.16, 0.75), at: [0, 1.95, z * 3.05], tone: m.under, edge: 0.6 })),
    { shape: once("flue", () => new THREE.CylinderGeometry(0.24, 0.24, 1.3, 8)), at: [0, FLOOR + CABIN.h + 1.5, -1], tone: m.steel, edge: 0.5 },
    ...[-1, 1].map((x) => ({ shape: box(0.5, 0.75, 0.55), at: [x * 5.98, FLOOR + 1.3, x * 1.6], tone: m.steel, edge: 0.7 }))
  ]
};
const container = () => [
  { shape: box(CRATE.w, CRATE.h, CRATE.d), at: [0, CRATE.y + CRATE.h / 2, 0], tone: new THREE.Color(0xffffff), edge: 0.85 },
  { shape: roof(CRATE.w + 0.12, CRATE.d + 0.12, 0.62, 0.1), at: [0, CRATE.y + CRATE.h, 0], tone: new THREE.Color(0xf2f2f2), edge: 0.85 }
];

export function wagonTones(palette) {
  const m = materials(palette);
  const pale = palette.lightRoom;
  return {
    ...m,
    // By day a van is dark against the ground, and its fittings are pale against it.
    body: pale ? m.inked(0.64) : m.lifted(palette.face, 0.07),
    roof: pale ? m.inked(0.46) : m.lifted(palette.face, 0.12),
    under: pale ? m.inked(0.8) : m.lifted(palette.face, 0.012),
    steel: pale ? m.lifted(palette.face, -0.12) : m.lifted(palette.face, 0.13),
    // The cloth of a blind and what is printed on it. Dark in a pale room as well: a window in a wagon is.
    cloth: pale ? m.inked(0.965) : m.lifted(palette.face, -0.04),
    print: pale ? "#ffffff" : hex(palette.ink)
  };
}

// The colour of a crate in a room whose colour is this one. Deeper than the room's own, because the light on it brings it up.
export const crateColour = (accent, palette, out = new THREE.Color()) => out.copy(accent).offsetHSL(0, 0.06, palette.lightRoom ? 0.02 : -0.24);

// --- what is painted on them ---

const DOTS = 36; // a unit

function planks(g, w, h, tone, rows, random) {
  for (let k = 0; k < rows; k++) {
    g.fillStyle = hex(tone.clone().offsetHSL(0, 0, (random() - 0.5) * 0.018));
    g.fillRect(0, (h * k) / rows, w, h / rows + 1);
    g.fillStyle = "rgba(0, 0, 0, 0.32)";
    g.fillRect(0, (h * (k + 1)) / rows - 2.5, w, 2.5);
  }
}
// One line of type as large as `size` and no wider than its place, its own ink centred there: by the line's box a small a would sit low.
function printed(g, text, x, y, size, room, colour) {
  g.fillStyle = colour;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.font = `600 ${size}px ${MONO}`;
  const fits = Math.min(1, room / g.measureText(text).width);
  g.font = `600 ${size * fits}px ${MONO}`;
  const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = g.measureText(text);
  g.fillText(text, x, y + (up - down) / 2);
}
const isSign = (text) => text === "+" || text === "*";

// Each face is painted at its own place in one picture, which every train in the film is cut from.
function paintFaces(palette) {
  const m = wagonTones(palette);
  const random = seeded(11);
  const steel = hex(m.steel);
  const framed = (g, w, h, [bw, bh]) => {
    const [x, y] = [w / 2 - (bw * DOTS) / 2, h / 2 - (bh * DOTS) / 2];
    g.fillStyle = steel;
    g.fillRect(x - 7, y - 7, bw * DOTS + 14, bh * DOTS + 14);
    g.fillStyle = hex(m.cloth);
    g.fillRect(x, y, bw * DOTS, bh * DOTS);
  };
  const faces = {
    vanSide: [VAN.w, VAN.h, (g, w, h) => {
      planks(g, w, h, m.body, 8, random);
      g.strokeStyle = steel;
      g.lineWidth = 6;
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(w / 2 + side * w * 0.475, h * 0.96);
        g.lineTo(w / 2 + side * w * 0.33, h * 0.04);
        g.stroke();
      }
      framed(g, w, h, BLIND.name);
    }],
    vanEnd: [VAN.d, VAN.h, (g, w, h) => {
      planks(g, w, h, m.body, 8, random);
      g.fillStyle = steel;
      for (const k of [0.3, 0.7]) g.fillRect(w * k - 4, 0, 8, h);
    }],
    cabinSide: [CABIN.w, CABIN.h, (g, w, h) => {
      planks(g, w, h, m.body, 8, random);
      framed(g, w, h, BLIND.end);
    }],
    // A door onto the platform.
    cabinEnd: [CABIN.d, CABIN.h, (g, w, h) => {
      planks(g, w, h, m.body, 8, random);
      g.fillStyle = "rgba(0, 0, 0, 0.45)";
      g.fillRect(w * 0.33, h * 0.1, w * 0.34, h * 0.9);
    }],
    // Only what is darker than the crate, or printed on it: the crate under it has the colour.
    crateSide: [CRATE.w, CRATE.h, (g, w, h) => {
      g.strokeStyle = "rgba(0, 0, 0, 0.32)";
      g.lineWidth = 8;
      g.strokeRect(4, 4, w - 8, h - 8);
      framed(g, w, h, BLIND.operator);
    }],
    crateEnd: [CRATE.d, CRATE.h, (g, w, h) => {
      g.strokeStyle = "rgba(0, 0, 0, 0.32)";
      g.lineWidth = 8;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.lineWidth = 5;
      for (const k of [0.25, 0.5, 0.75]) { g.beginPath(); g.moveTo(w * k, 0); g.lineTo(w * k, h); g.stroke(); }
    }]
  };
  for (const { text, kind } of TOKENS) {
    const [bw, bh] = BLIND[kind];
    faces[text] = [bw, bh * ROLLS[text].length, (g, w, h) => {
      const tall = h / ROLLS[text].length;
      g.fillStyle = hex(m.cloth);
      g.fillRect(0, 0, w, h);
      ROLLS[text].forEach((shown, i) => printed(g, shown, w / 2, tall * (i + 0.5), tall * (isSign(shown) ? 1.4 : 1), w * 0.9, m.print));
    }];
  }

  // Shelves of them, tallest first.
  const wide = 1180;
  const from = {};
  let [x, y, tall] = [0, 0, 0];
  const sized = Object.entries(faces).map(([name, [w, h, paint]]) => ({ name, w: Math.round(w * DOTS), h: Math.round(h * DOTS), paint })).sort((one, two) => two.h - one.h);
  for (const face of sized) {
    if (x + face.w > wide) { x = 0; y += tall + 6; tall = 0; }
    from[face.name] = [x, y, face.w, face.h];
    x += face.w + 6;
    tall = Math.max(tall, face.h);
  }
  const picture = readyPicture(painted(wide, y + tall, (g) => {
    for (const { name, w, h, paint } of sized) {
      g.save();
      g.translate(from[name][0], from[name][1]);
      g.beginPath();
      g.rect(0, 0, w, h);
      g.clip();
      paint(g, w, h);
      g.restore();
    }
  }));
  return { picture, from };
}
const facesFor = new WeakMap();
function facesIn(palette) {
  if (!facesFor.has(palette)) facesFor.set(palette, paintFaces(palette));
  return facesFor.get(palette);
}

// A painted face lies a hair off the body it belongs to, and the blind a hair off that. The blind is a screen, lit from behind as a train's
// is, so the drawing's light is not laid over it: under a lamp its cloth went grey and the letter with it.
const OFF = 0.03;
function paintedSides(kind, text, palette) {
  const { picture, from } = facesIn(palette);
  const [bw, bh] = BLIND[kind];
  const turned = [0, Math.PI];
  const facesOf = {
    name: { size: VAN, y: FLOOR + VAN.h / 2, side: "vanSide", end: "vanEnd" },
    operator: { size: CRATE, y: CRATE.y + CRATE.h / 2, side: "crateSide", end: "crateEnd" },
    end: { size: CABIN, y: FLOOR + CABIN.h / 2, side: "cabinSide", end: "cabinEnd" }
  };
  const { size, y, side, end } = facesOf[kind];
  const [left, top, wide, tall] = from[text];
  const frame = tall / ROLLS[text].length;
  const sides = pasted(picture, [
    ...turned.map((turn) => ({ at: [0, y, (turn ? -1 : 1) * (size.d / 2 + OFF)], turn: [0, turn, 0], size: [size.w, size.h], from: from[side] })),
    ...[1, -1].map((x) => ({ at: [x * (size.w / 2 + OFF), y, 0], turn: [0, (x * Math.PI) / 2, 0], size: [size.d, size.h], from: from[end] }))
  ]);
  const blind = pasted(picture, turned.map((turn) => ({
    at: [0, y, (turn ? -1 : 1) * (size.d / 2 + OFF * 2)], turn: [0, turn, 0], size: [bw, bh], from: [left, top, wide, frame]
  })));
  blind.userData.screen = `the ${text} wagon`;
  clearOfFog(laidOver(blind.material), palette);
  const uv = blind.geometry.attributes.uv;
  const still = Array.from({ length: uv.count }, (_, i) => uv.getY(i));
  let shown = 0;
  return {
    sides,
    blind,
    roll(place) {
      if (place === shown) return;
      shown = place;
      still.forEach((v, i) => uv.setY(i, v - (place * frame) / picture.image.height));
      uv.needsUpdate = true;
    }
  };
}

// --- a train ---

// Mixes everything about an object into the ground it stands on, by sunk.value, from 0 to 1: for the road a rule closes and the train on
// it. Rejected: turning its colours down, which on a pale theme makes a train that is ruled out the darkest thing in the yard.
//
// A road that leaves the line does it from `partsFrom[0]` off the middle of the line to `partsFrom[1]`, where it is sunk. The points, where it
// still lies on the line, are the line's own: one of its rails crosses between the line's there, and gone pale it read as a hole in the line.
export function sinks(object, sunk, palette, partsFrom = null) {
  const into = { value: (palette.lightRoom ? palette.face : palette.deep).clone().convertLinearToSRGB() };
  object.traverse(({ material }) => {
    if (!material) return;
    addToShader(material, ["sinks", ...(partsFrom || [])].join(" "), (shader) => {
      Object.assign(shader.uniforms, { uSunk: sunk, uSunkInto: into });
      if (partsFrom) {
        const [offLine, begins, whole] = [at(0, 1).map((k) => k.toFixed(5)), ...partsFrom.map((off) => off.toFixed(1))];
        shader.vertexShader = "varying float vParted;\n" + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
  vParted = smoothstep(${begins}, ${whole}, abs(dot(transformed.xz, vec2(${offLine}))));`);
      }
      shader.fragmentShader = `uniform float uSunk;
uniform vec3 uSunkInto;
${partsFrom ? "varying float vParted;\n" : ""}` + shader.fragmentShader.replace("#include <fog_fragment>", `gl_FragColor.rgb = mix(gl_FragColor.rgb, uSunkInto, uSunk${partsFrom ? " * vParted" : ""});
#include <fog_fragment>`);
    });
  });
}

// The wagons of a train, each its own model. seat() puts one on a way.
//
//   roll(place)   what its blind shows, a place on its roll: see SHOWS
//   shine(k)      how much light there is where it stands
//   tint(crate, own)  the colour of a crate, and the room's own, which the tail lamp has
export function wagons(tokens, palette, accent) {
  const m = wagonTones(palette);
  const shut = palette.lightRoom ? new THREE.Color(0xffffff) : palette.deep;
  return tokens.map(({ text, kind }) => {
    const node = assembled([...underframe(kind, m), ...upper[kind](m)], m.line, 0.8);
    const { sides, blind, roll } = paintedSides(kind, text, palette);
    const lit = [node, sides];
    const car = { node, kind, text, half: AXLE[kind], roll, tint() {}, shine: null };
    const colour = new THREE.Color(0xffffff);
    let bright = 1;
    let load = null;
    if (kind === "operator") {
      load = assembled(container(), shut, 0.9);
      node.add(load);
      // What is painted on a crate is ink on its own colour, not a face.
      Object.assign(sides.material, { transparent: true, depthWrite: false });
      car.tint = (next) => { colour.copy(next); load.material.color.copy(colour).multiplyScalar(bright); };
      car.tint(crateColour(accent, palette));
    }
    node.add(sides, blind);
    node.userData.wagon = text;
    for (const part of [...lit, blind, ...(load ? [load] : [])]) part.userData.tall = 0;
    if (kind === "end") {
      const lamp = carriedLamp(accent, 4.4, palette);
      lamp.position.set(6.5, FLOOR + 1.35, 1.6);
      node.add(lamp);
      car.tint = (next, own) => lamp.material.color.copy(own || next);
    }
    car.shine = (k) => {
      bright = k;
      for (const part of lit) part.material.color.setScalar(k);
      if (load) load.material.color.copy(colour).multiplyScalar(k);
    };
    car.roll(SHOWS.letter);
    return car;
  });
}

const front = new THREE.Vector3();
const rear = new THREE.Vector3();
// Stands a wagon on a way with both axles on the rails. `backing`: it goes along the way rear end first.
export function seat(car, line, s, backing = false) {
  line.on(s + (backing ? -car.half : car.half), front);
  line.on(s + (backing ? car.half : -car.half), rear);
  car.node.position.set((front.x + rear.x) / 2, 0, (front.z + rear.z) / 2);
  car.node.rotation.y = Math.atan2(front.z - rear.z, rear.x - front.x);
}

// Where the middles of a coupled train's wagons stand with its last buffers at `last` and a gap in front of each wagon but the first.
export function standing(kinds, last, gaps = []) {
  const places = [];
  let s = last;
  for (let i = kinds.length - 1; i >= 0; i--) {
    places[i] = s + outer(kinds[i]) / 2;
    s += outer(kinds[i]) + (gaps[i - 1] || 0);
  }
  return places;
}

// The shadow under every wagon of a train, one draw for all of them, moved with them.
export function shadowsUnder(cars, palette) {
  const map = shade(96, 64, [16, 15], 14, palette);
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), wholeUnderWagons(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })), cars.length);
  // `emits` keeps the drawing's light off it: a lamp would otherwise light the shadow. `shadowsOf` says whose they are, for the check that
  // what lies under a wagon goes with it.
  Object.assign(mesh.userData, { ambient: true, emits: true, shadowsOf: cars.map(({ node }) => node) });
  mesh.frustumCulled = false;
  mesh.renderOrder = -0.4;
  const slot = new THREE.Object3D();
  return {
    mesh,
    follow() {
      cars.forEach((car, i) => {
        slot.position.set(car.node.position.x - 0.9, 0.9, car.node.position.z - 1.1);
        slot.rotation.y = car.node.rotation.y;
        slot.scale.set(car.node.visible ? (car.long || LENGTH[car.kind]) + 5.6 : 0, 1, 11);
        slot.updateMatrix();
        mesh.setMatrixAt(i, slot.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

const mixed = new THREE.Color();
const room = new THREE.Color();
const smooth = (k) => ease(clamp01(k));

// Moves a train from where it stands in one yard to where it stands in the next, for how much of the reader's flight is done: it closes up
// as it sets off, runs coupled, and is parted again as the next yard needs it. The room's colour goes with it, on its crates and its lamp.
export function depart(station, cars, parked, flown, palette, accent) {
  const { onward, lamp } = station;
  const gone = station.goes(flown);
  // By the place of its front wagon.
  const from = parked[0];
  const to = onward.shift + onward.stands[0];
  let coupled = 0;
  cars.forEach((car, i) => {
    if (i > 0) coupled -= (outer(car.kind) + outer(cars[i - 1].kind)) / 2;
    const [here, there] = [parked[i] - from, onward.stands[i] - onward.stands[0]];
    const rest = coupled + (here - coupled) * (1 - smooth(flown / 0.3)) + (there - coupled) * smooth((flown - 0.72) / 0.28);
    seat(car, onward.line, from + (to - from) * gone + rest);
    car.shine(onward.light(car.node.position.x, car.node.position.z));
  });
  lamp.at.lerp(onward.lamp.at, gone);
  lamp.reach = lerp(lamp.reach, onward.lamp.reach, flown);
  lamp.colour.lerp(onward.accent, flown);
  room.copy(accent).lerp(onward.accent, flown);
  crateColour(room, palette, mixed);
  for (const car of cars) car.tint(mixed, room);
}
