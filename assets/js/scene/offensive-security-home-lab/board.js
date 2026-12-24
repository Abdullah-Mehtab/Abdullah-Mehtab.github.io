// ABOUTME: The PC's motherboard, which stands up behind the town like the hills behind a real one: its cooler, memory, graphics card, power
// ABOUTME: cable and fans. People are in there too, and lights drive up its tracks, over the card and down the cable.
import { THREE, addToShader, assembled, pasted, seeded } from "../kit.js";
import { css, litBy, picture, risingLight } from "./light.js";
import { PC, boardOn } from "./pc.js";
import { shapeOf, tube } from "./parts.js";
import { MONO } from "./signs.js";

// Measured as the town is: x along the PC, y up from the street, z out towards the reader.
const BACK = -PC.half + 1.2;
const BOARD = { x: -8.5, y: 30.5, w: 55, h: 57 };
const COOLER = { x: -13, y: 44, r: 9.4 };
const CARD = { from: -36, to: 14, y: 19, high: 6, back: BACK + 0.3, front: -5 };
const MEMORY = { at: [3.4, 6.4, 9.4, 12.4], y: 30, high: 28, deep: 7 };
const FANS = { x: 35.6, at: [10.6, 30.2, 49.8], r: 8.4 };
const PLUG = { x: 19, y: 34, h: 6 };
const CABLE = { from: 22.4, to: 28.4, z: -11.4, wires: 8 };

// A fan's blades about z, for a radius of 1, as [faces, lines].
function bladesOf(tones, count = 9) {
  const parts = [{ shape: tube(0.3, 0.12, 24), at: [0, 0, 0.04], tone: tones.metal, edge: 0.3 }];
  // One blade: swept back, flat, and leaning into the air it pushes.
  const [inner, outer] = [0.26, 0.95];
  const blade = new THREE.ExtrudeGeometry(
    new THREE.Shape().moveTo(inner, -0.12).quadraticCurveTo(0.62, -0.3, outer * 0.96, -0.02)
      .quadraticCurveTo(outer * 1.02, 0.16, outer * 0.86, 0.42).quadraticCurveTo(0.52, 0.2, inner, 0.14).lineTo(inner, -0.12),
    { depth: 0.03, bevelEnabled: false, curveSegments: 8 }
  ).rotateX(-0.5);
  for (let i = 0; i < count; i++) parts.push({ shape: blade, at: [0, 0, 0], turn: [0, 0, (i / count) * Math.PI * 2], tone: tones.metal, edge: 0.5 });
  const mesh = assembled(parts, tones.line, 0.6);
  return [mesh, mesh.children[0]];
}
// All the fans as one mesh: each stands at its own hub, and turns there by itself.
function fansOf(tones, rig, clock, places) {
  const copies = (shape) => {
    const [at, colour] = [shape.attributes.position, shape.attributes.color];
    const [all, tone, hub] = [[], [], []];
    for (const { at: [x, y, z], r, pace } of places) {
      for (let v = 0; v < at.count; v++) {
        all.push(at.getX(v) * r, at.getY(v) * r, at.getZ(v) * r + z);
        tone.push(colour.getX(v), colour.getY(v), colour.getZ(v));
        hub.push(x, y, pace);
      }
    }
    return shapeOf({ position: [all, 3], color: [tone, 3], aHub: [hub, 3] });
  };
  const turning = (material) => {
    addToShader(material, "fans", (shader) => {
      shader.uniforms.uTime = clock;
      shader.vertexShader = "attribute vec3 aHub; uniform float uTime;\n" + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
  float about = -uTime * aHub.z;
  transformed.xy = mat2(cos(about), sin(about), -sin(about), cos(about)) * transformed.xy + aHub.xy;`);
    });
    return material;
  };
  const [faces, lines] = bladesOf(tones);
  faces.material.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(copies(faces.geometry), turning(litBy(faces.material, rig)));
  mesh.add(new THREE.LineSegments(copies(lines.geometry), turning(lines.material)));
  // Where they are is only known in the shader.
  mesh.frustumCulled = mesh.children[0].frustumCulled = false;
  return mesh;
}
// The square frame a fan turns in, `thick` deep, about z.
function fanFrame(r, thick) {
  const side = r * 2 + 1.4;
  const shape = new THREE.Shape().moveTo(-side / 2, -side / 2).lineTo(side / 2, -side / 2).lineTo(side / 2, side / 2).lineTo(-side / 2, side / 2).lineTo(-side / 2, -side / 2);
  shape.holes.push(new THREE.Path().absarc(0, 0, r, 0, Math.PI * 2, true));
  return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 26 }).translate(0, 0, -thick / 2);
}
const ring = (inner, outer, thick) => {
  const shape = new THREE.Shape().absarc(0, 0, outer, 0, Math.PI * 2, false);
  shape.holes.push(new THREE.Path().absarc(0, 0, inner, 0, Math.PI * 2, true));
  return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 48 });
};

// The way the power cable goes: out of its plug to the right, round a quarter of a circle, and down behind the houses into the cover.
// `aside` is which of its wires, from 0 on the inside to 1.
function cableAt(aside) {
  const x = CABLE.from + aside * (CABLE.to - CABLE.from);
  const y = PLUG.y - PLUG.h / 2 + 0.5 + aside * (PLUG.h - 1);
  const r = x - PLUG.x - 1.6;
  const points = [[PLUG.x + 1, y]];
  for (let i = 0; i <= 8; i++) points.push([x - r + r * Math.sin((i / 8) * Math.PI / 2), y - r + r * Math.cos((i / 8) * Math.PI / 2)]);
  points.push([x, -0.4]);
  return points;
}

// Puts what stands on the board into the town's lists, and gives back what is a mesh of its own.
export function buildBoard(town, tones) {
  const { list, windows, rig, clock, roads } = town;
  const day = tones.day;
  const metal = list.add(tones.metal, 0.34);
  const dark = list.add(tones.dark.clone().lerp(tones.metal, 0.16), 0.5);
  const base = list.add(tones.dark.clone().lerp(tones.metal, 0.05), 0.4);
  // the board itself, and the wall it hangs on
  base(BOARD.w + 0.4, BOARD.h + 0.4, 0.5, BOARD.x, BOARD.y, BACK - 0.3);

  // grooved coolers over the power stages
  const sink = (x, y, w, h, deep, across) => {
    metal(w, h, deep * 0.45, x, y, BACK + deep * 0.22);
    const count = Math.floor((across ? h : w) / 1.25);
    for (let i = 0; i < count; i++) {
      const o = ((i + 0.5) / count - 0.5) * (across ? h : w);
      metal(across ? w : 0.56, across ? 0.56 : h, deep * 0.6, x + (across ? 0 : o), y + (across ? o : 0), BACK + deep * 0.7);
    }
  };
  sink(-13, 57, 22, 3.6, 4.6, false);
  sink(-27.6, 43, 4.2, 18, 4.6, true);
  sink(7, 11.4, 9, 8, 2.6, false);
  // the cover over the sockets
  list.add(tones.roof, 0.45)(4.4, 27, 8, -33.6, 45, BACK + 4);
  // coils and capacitors
  for (let i = 0; i < 7; i++) list.add(tones.roof, 0.5)(1.7, 1.7, 1.5, -23.8, 36 + i * 2.2, BACK + 0.75);
  for (let i = 0; i < 8; i++) list.put(tube(0.72, 2.2, 16), [-22 + i * 1.9, 32.2, BACK + 1.1], tones.metal, 0.4);
  for (const [x, y] of [[-2.4, 52], [-2.4, 49.8], [-2.4, 47.6], [15.6, 27.4], [17.6, 27.4], [15.6, 25.2], [1, 6], [3, 6], [15.4, 12.6], [15.4, 10.4]]) {
    list.put(tube(0.82, 1.9, 16), [x, y, BACK + 0.95], tones.metal, 0.4);
  }

  // The cooler over the processor, whose fan looks out through the glass: the town has it for a moon.
  const { x: cx, y: cy, r } = COOLER;
  list.put(tube(r + 0.2, 3, 48), [cx, cy, BACK + 1.6], tones.metal, 0.25);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    metal(0.36, 2, 3.2, cx + Math.sin(a) * (r + 0.1), cy + Math.cos(a) * (r + 0.1), BACK + 1.7, [0, 0, -a]);
  }
  list.put(ring(r, r + 1, 2.6), [cx, cy, BACK + 3.4], tones.roof, 0.6);

  // the memory: four sticks standing in their slots, with chips on them that somebody has a light on in
  const plate = day ? tones.roof : tones.dark;
  const far = windows.group({ home: day ? tones.window : tones.window.clone().multiplyScalar(0.8), strong: 0.62 });
  const middle = MEMORY.y + MEMORY.high / 2;
  MEMORY.at.forEach((x) => {
    dark(1.7, MEMORY.high + 2.6, 1, x, middle, BACK + 0.5);
    dark(1, MEMORY.high, MEMORY.deep - 0.6, x, middle, BACK + MEMORY.deep / 2 + 0.3);
    for (const end of [-1, 1]) list.add(tones.trim, 0.4)(1.7, 0.8, 2.4, x, middle + end * (MEMORY.high / 2 + 0.8), BACK + 1.4);
    metal(1.24, MEMORY.high, 0.5, x, middle, BACK + MEMORY.deep + 0.1);
    for (const [side, out] of [["right", 0.52], ["left", -0.52]]) {
      far.wall(side, [x + out, MEMORY.y + 0.8, BACK + 3.6], [5.6, MEMORY.high - 1.6], [7, 22], { lit: 0.42, pane: [0.6, 0.52], tone: plate });
    }
    far.wall("front", [x, MEMORY.y + 0.8, BACK + MEMORY.deep + 0.37], [1.24, MEMORY.high - 1.6], [2, 22], { lit: 0.5, pane: [0.6, 0.5], tone: plate });
  });

  // the graphics card: a bridge over the back of the town, with a road on it
  const [long, across, deep] = [CARD.to - CARD.from, (CARD.from + CARD.to) / 2, CARD.front - CARD.back];
  dark(long, CARD.high - 0.6, deep, across, CARD.y + CARD.high / 2, (CARD.front + CARD.back) / 2);
  for (const y of [CARD.y + 0.15, CARD.y + CARD.high - 0.15]) list.add(tones.metal, 0.4)(long + 0.4, 0.3, deep + 0.4, across, y, (CARD.front + CARD.back) / 2);
  dark(long - 6, 1.2, 1.6, across + 1, CARD.y - 0.8, BACK + 0.8);
  far.wall("front", [across, CARD.y + 0.7, CARD.front + 0.03], [long - 1, CARD.high - 1.5], [34, 2], { lit: 0.46, pane: [0.68, 0.62], tone: plate });
  far.wall("right", [CARD.to + 0.03, CARD.y + 0.7, (CARD.front + CARD.back) / 2], [deep - 1, CARD.high - 1.5], [7, 2], { lit: 0.46, pane: [0.68, 0.62], tone: plate });
  roads.over([[CARD.from + 0.6, -10.6], [CARD.to - 0.4, -10.6]], 4, 1.1, (x, z) => [x, CARD.y + CARD.high + 0.06, z], { pace: 3.2 });
  // a railing along its edge
  for (let x = CARD.from + 1; x < CARD.to; x += 3.5) list.add(tones.metal, 0.2)(0.12, 0.9, 0.12, x, CARD.y + CARD.high + 0.45, CARD.front - 0.3);
  list.add(tones.metal, 0.2)(long - 1, 0.12, 0.12, across, CARD.y + CARD.high + 0.9, CARD.front - 0.3);

  // the plug of the main power, its cable, and the slot in the cover that it goes down into
  dark(3.4, PLUG.h + 0.8, 4.4, PLUG.x + 0.3, PLUG.y, BACK + 2.2);
  const sleeve = day ? tones.roof : tones.dark.clone().lerp(tones.metal, 0.45);
  for (let i = 0; i < CABLE.wires; i++) {
    const path = new THREE.CurvePath();
    const points = cableAt(i / (CABLE.wires - 1)).map(([x, y]) => new THREE.Vector3(x, y, CABLE.z));
    for (let n = 1; n < points.length; n++) path.add(new THREE.LineCurve3(points[n - 1], points[n]));
    list.put(new THREE.TubeGeometry(path, 26, 0.4, 7), [0, 0, 0], sleeve, 0);
  }
  list.add(tones.black, 0.5)(CABLE.to - CABLE.from + 2, 0.12, 2.6, (CABLE.from + CABLE.to) / 2, 0.07, CABLE.z);
  for (const [i, aside] of [0.21, 0.5, 0.79].entries()) roads.track(cableAt(aside), 0.62, (x, y) => [x, y, CABLE.z + 0.46], { pace: (i === 1 ? -1 : 1) * 2.6 });

  // the tracks of the board that the town's own roads go on into
  const up = (x, y) => [x, y, BACK + 0.06];
  roads.over([[-18, 0.4], [-18, 27], [-20.6, 29.6], [-20.6, 34]], 3, 0.72, up, { pace: 2 });
  roads.over([[5, 0.4], [5, 5.2], [1.4, 8.8], [1.4, 25.4], [6.6, 30.6]], 4, 0.72, up, { pace: 2.2 });
  roads.over([[21.4, 0.4], [21.4, 22], [15.2, 28.2], [15.2, 60]], 3, 0.72, up, { pace: 2 });
  roads.over([[-37, 28.6], [-30, 28.6], [-25.4, 33.2], [-25.4, 59]], 3, 0.72, up, { pace: 1.8 });

  // the fans at the front of the case, turned to the reader, in front of the light that comes in behind them
  for (const y of FANS.at) list.put(fanFrame(FANS.r, 2.4), [FANS.x, y, BACK + 1.2], tones.dark, 0.4);

  const print = picture(1100, 1140, (g, w, h) => {
    const dots = w / BOARD.w;
    boardOn(g, w, h, dots, tones, seeded(12));
    g.fillStyle = css(tones.print);
    g.font = `600 ${1.05 * dots}px ${MONO}`;
    for (const [words, x, y] of [["CPU_FAN", -8, 55.4], ["DDR_A1", 15.4, 45], ["PCIEX16_1", -34, 17], ["M2_1", -9, 13], ["ATX_PWR", 14.8, 39.4]]) {
      g.fillText(words, (x - BOARD.x + BOARD.w / 2) * dots, (BOARD.y + BOARD.h / 2 - y) * dots);
    }
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), litBy(new THREE.MeshBasicMaterial({ map: print }), rig));
  face.position.set(BOARD.x, BOARD.y, BACK);

  const caseFans = FANS.at.map((y) => ({ at: [FANS.x, y, BACK + 1.4], r: FANS.r - 0.15, pace: 0.9 }));
  const meshes = [face, fansOf(tones, rig, clock, [{ at: [cx, cy, BACK + 4.8], r: r - 0.15, pace: 0.5 }, ...caseFans])];
  // the ring of light round the cooler
  const glow = new THREE.Mesh(ring(r + 0.24, r + 0.66, 0.06), new THREE.MeshBasicMaterial({ color: day ? tones.sky : tones.sky.clone().multiplyScalar(0.85) }));
  glow.material.userData.litFace = true;
  glow.position.set(cx, cy, BACK + 6.02);
  glow.userData.emits = true;
  meshes.push(glow);
  if (!day) {
    // The light behind the blades.
    const discs = FANS.at.map((y) => ({ at: [FANS.x, y, BACK + 0.05], size: [FANS.r * 2, FANS.r * 2], from: [0, 0, 128, 128] }));
    const shine = pasted(picture(128, 128, risingLight([[0, 1], [0.45, 0.5], [1, 0.12]])), discs);
    Object.assign(shine.material, { transparent: true, depthWrite: false });
    shine.material.color.copy(tones.sky).multiplyScalar(0.42);
    shine.userData.ambient = shine.userData.emits = true;
    meshes.push(shine);
  }
  return { meshes, moon: [cx, cy, BACK + 8], fans: [FANS.x, FANS.at[1], BACK + 9] };
}
