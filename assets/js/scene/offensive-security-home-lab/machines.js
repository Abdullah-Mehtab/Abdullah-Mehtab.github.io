// ABOUTME: The desk that the whole lab stood on: two monitors, a keyboard, a mouse, the Windows 10 laptop and the home router, lit by what
// ABOUTME: is lit on it. They answer the visitor: the mouse follows theirs, the keys go down with theirs, the laptop wakes under the pointer.
//
// The models were made in Blender for this page (sources in assets/models/_source/offensive-security-home-lab/) and are loaded by the
// wiring file before the engine starts, then cloned here, so a theme change can rebuild the desk without loading anything again.
import { THREE, addToShader, clamp01, ease, glow } from "../kit.js";
import { mergeGeometries } from "../../../vendor/three/addons/utils/BufferGeometryUtils.js";
import {
  KALI_TIMELINE, KEY_DEFS, SAVER_PAUSE, SAVER_RUN, clamp, drawKali, drawLaptop, drawTargets, kaliAt, kaliCanvas, keyByCode, keyByLabel,
  laptopCanvas, legendCanvas, targetsCanvas
} from "./01-desk-paint.js";
import { BRIGHT_PURPLE, PURPLE, litBy, picture, setLamp } from "./light.js";
import { TWO_TRIANGLES, builtOf, partList, shapeOf } from "./parts.js";
import { PC, SOCKET } from "./pc.js";
import { MONO } from "./signs.js";
import { settled } from "./views.js";
import { MOUSE_HOME, listen, now, pointedAt, restMouse, visitor } from "./visitor.js";

const N_KEYS = KEY_DEFS.length;
// The models are in metres.
const SCALE = 111.1;
// The angle between two faces from which their crease is drawn, for each model. They round their edges with two or three small steps, and
// at the engine's usual 12 degrees each step had a line of its own.
const CREASE = { monitor: 30, laptop: 30, keyboard: 35, mouse: 30 };
const MAT_TOP = 0.55;

export const KALI_AT = [34, 0, -16];
export const TARGETS_AT = [-35, 0, -16];
// Where the laptop stands. In the last act it is set down again, beside the PC.
export const LAPTOP_AT = [{ at: [-98, 0, 4], turn: 0.42 }, { at: [53, 0, 39], turn: -0.2 }];
// The home router, and where a cable goes into it: from the left, from the back and from the right.
export const ROUTER = { x: 91, z: 46, w: 13, d: 7.6 };
export const PLUGS = { left: [ROUTER.x - ROUTER.w / 2, 1.3, ROUTER.z], back: [ROUTER.x - 3, 1.4, ROUTER.z - ROUTER.d / 2], right: [ROUTER.x + ROUTER.w / 2, 1.3, ROUTER.z] };
// How high over its place on the desk a thing is that is `k` of the way down to it. It starts above the window, whatever its size.
export const comingDown = (k) => 110 * (1 - k) ** 2;
export const curveOf = (points) => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "centripetal");
// The PC's own cable, from the router round the corner of the PC and up to the socket on its back.
const socket = [PC.at[0] + PC.left - 0.2, PC.at[1] + PC.ground + SOCKET.y, PC.at[2] + SOCKET.z];
export const PC_CABLE = curveOf([
  PLUGS.back, [PLUGS.back[0], 0.6, PLUGS.back[2] - 4], [83.4, 0.45, 31], [76.2, 0.45, 19], [socket[0] - 5.4, 0.5, socket[2] + 3.6],
  [socket[0] - 5.6, 4, socket[2] + 0.6], [socket[0] - 4.6, socket[1] - 3.4, socket[2]], [socket[0] - 2.6, socket[1] - 0.2, socket[2]], socket
]);

// --- the models ---

// The loader keeps the models' compressed numbers as small integers. Merging and moving parts needs plain floats.
function floatGeometry(src) {
  const g = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(src.attributes)) {
    const arr = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) arr[i * a.itemSize + k] = a.getComponent(i, k);
    g.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
  }
  if (src.index) g.setIndex(new THREE.BufferAttribute(Uint32Array.from(src.index.array), 1));
  return g;
}
const relMatrix = (root, o) => new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(o.matrixWorld);
const only = (shape, ...names) => { for (const name of Object.keys(shape.attributes)) if (!names.includes(name)) shape.deleteAttribute(name); return shape; };
const creasesOf = (shape, angle) => new THREE.EdgesGeometry(shape, angle).attributes.position.array;
function linesOf(chunks, colour) {
  const all = new Float32Array(chunks.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.length; }
  return new THREE.LineSegments(shapeOf({ position: [all, 3] }), new THREE.LineBasicMaterial({ color: colour, transparent: true, opacity: 0.9 }));
}
const shining = (colour) => { const material = new THREE.MeshBasicMaterial({ color: colour }); material.userData.litFace = true; return material; };

// What a screen shows.
function screenOf(shape, canvas, name) {
  // Handed over as the plain numbers in the canvas and turned into light by the shader, with the switch that three.js has for videos. Into
  // a texture that does so by itself a browser copies a canvas by way of main memory: over 20 ms for each picture, 15 times a second.
  const map = new THREE.Texture(canvas);
  map.anisotropy = 8; map.flipY = false; map.needsUpdate = true;
  const mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
  mesh.material.defines = { DECODE_VIDEO_TEXTURE: "" };
  mesh.material.userData.litFace = true;
  mesh.userData.emits = true;
  mesh.userData.screen = name;
  return { map, mesh, asleep(k) { mesh.material.opacity = 1 - k; mesh.visible = k < 0.995; } };
}

// A model as the film draws it: its bodies one mesh, its creases one set of lines, its small lights another mesh. Parts whose name `apart`
// matches are left out and handed over by name. The laptop's lid is a piece of its own, so that it can be shut and opened.
function modelOf(gltf, angle, tone, rig, [lineColour, lineStrong], { apart = /^screen$/, glassTone } = {}) {
  const root = gltf.scene.clone(true);
  root.updateMatrixWorld(true);
  const lidOf = root.getObjectByName("laptop_lid");
  const fromLid = lidOf ? relMatrix(root, lidOf).invert() : null;
  const pieces = [0, 1].map(() => ({ bodies: [], soft: [], bright: [], creases: [] }));
  const parts = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.material.name === "Glass_Clear") return;
    let inLid = false;
    if (lidOf) o.traverseAncestors((up) => { inLid ||= up === lidOf; });
    const matrix = relMatrix(root, o);
    if (inLid) matrix.premultiply(fromLid);
    const shape = floatGeometry(o.geometry).applyMatrix4(matrix);
    if (apart.test(o.name)) { parts.set(o.name, shape); return; }
    only(shape, "position");
    const { bodies, soft, bright, creases } = pieces[inLid ? 1 : 0];
    const plain = shape.index ? shape.toNonIndexed() : shape;
    if (/^Glow_Purple_Soft/.test(o.material.name)) soft.push(plain);
    else if (/^Glow_Purple/.test(o.material.name)) bright.push(plain);
    else { bodies.push(plain); creases.push(creasesOf(shape, angle)); }
  });
  const group = new THREE.Group();
  const lid = new THREE.Group();
  if (lidOf) { relMatrix(root, lidOf).decompose(lid.position, lid.quaternion, lid.scale); group.add(lid); }
  const [shut, opened] = [new THREE.Quaternion(), lid.quaternion.clone()];
  const lights = [];
  const line = tone.clone().lerp(lineColour, lineStrong);
  pieces.forEach(({ bodies, soft, bright, creases }, i) => {
    if (!bodies.length) return;
    const into = i ? lid : group;
    into.add(new THREE.Mesh(mergeGeometries(bodies, false), litBy(new THREE.MeshBasicMaterial({ color: tone }), rig)), linesOf(creases, line));
    for (const [list, strong] of [[soft, 0.55], [bright, 1]]) {
      if (!list.length) continue;
      const mesh = new THREE.Mesh(mergeGeometries(list, false), shining(PURPLE));
      mesh.userData.emits = true;
      into.add(mesh);
      lights.push({ colour: mesh.material.color, strong });
    }
  });
  group.scale.setScalar(SCALE);
  return {
    root, group, lid, parts, line,
    open: (k) => lid.quaternion.slerpQuaternions(shut, opened, k),
    // `strong` is how bright its small lights are, in one colour.
    light(colour, strong) { for (const each of lights) each.colour.copy(colour).multiplyScalar(each.strong * strong); },
    // A picture on its screen, over dark glass: the picture goes, the glass stays.
    show(canvas, name) {
      const shape = parts.get("screen");
      const picture = screenOf(shape, canvas, name);
      (lidOf ? lid : group).add(new THREE.Mesh(shape, litBy(new THREE.MeshBasicMaterial({ color: glassTone }), rig)), picture.mesh);
      return picture;
    }
  };
}

// The keyboard. Each of its keys goes down and lights up by itself, for the visitor's fingers or for Kali's own script.
function keyboardOf(gltf, tones, rig, line) {
  const made = modelOf(gltf, CREASE.keyboard, tones.machine, rig, line, { apart: /^key_|^kb_underglow$/ });
  const uniforms = { uPress: { value: new Float32Array(96) }, uHot: { value: new Float32Array(96) }, uDown: { value: new THREE.Vector3() } };
  uniforms.uDown.value.set(0, -1, 0).transformDirection(relMatrix(made.root, made.root.getObjectByName("kb_tilt")));
  const goDown = (material, name, swap, by) => {
    addToShader(material, name, (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = "attribute float aKey; flat varying float vKey; uniform float uPress[96]; uniform vec3 uDown;\n"
        + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vKey = aKey; transformed += uDown * uPress[int(aKey + 0.5)];");
      shader.fragmentShader = "flat varying float vKey; uniform float uHot[96];\n" + shader.fragmentShader.replace(swap, by);
    });
    return material;
  };
  const belongs = (shape, key) => shape.setAttribute("aKey", new THREE.BufferAttribute(new Float32Array(shape.attributes.position.count).fill(key), 1));
  const [caps, creases, owners, middles] = [[], [], [], new Map()];
  for (const [name, shape] of made.parts) {
    const key = keyByCode.get(name.slice(4));
    if (key === undefined || !name.startsWith("key_")) continue;
    shape.computeBoundingBox();
    middles.set(key, shape.boundingBox.getCenter(new THREE.Vector3()));
    const creased = creasesOf(shape, CREASE.keyboard);
    creases.push(creased);
    owners.push(...new Array(creased.length / 3).fill(key));
    caps.push(belongs(only(shape, "position", "uv"), key));
  }
  const legends = new THREE.CanvasTexture(legendCanvas("#c4a2ff"));
  legends.colorSpace = THREE.SRGBColorSpace; legends.anisotropy = 8; legends.flipY = false;
  // The legends shine through their keys, whatever light falls on them.
  const cap = goDown(litBy(new THREE.MeshBasicMaterial({ color: tones.machine, map: legends }), rig), "keyCaps", "outgoingLight *= townLight();",
    "outgoingLight *= townLight();\n outgoingLight += texture2D(map, vMapUv).rgb * (0.42 + uHot[int(vKey + 0.5)] * 4.0);");
  addToShader(cap, "ownLegends", (shader) => { shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", ""); });
  const lines = linesOf(creases, made.line);
  lines.geometry.setAttribute("aKey", new THREE.Float32BufferAttribute(owners, 1));
  const LIT = ["#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb *= 0.62 + uHot[int(vKey + 0.5)] * 5.0;"];
  goDown(lines.material, "keyLines", ...LIT);
  // Each pad of light under the keys belongs to the one that is nearest.
  const under = only(made.parts.get("kb_underglow"), "position");
  const [point, at, nearest] = [new THREE.Vector3(), under.attributes.position, new Float32Array(under.attributes.position.count)];
  for (let i = 0; i < at.count; i++) {
    point.fromBufferAttribute(at, i);
    let far = Infinity;
    for (const [key, middle] of middles) { const d = point.distanceToSquared(middle); if (d < far) { far = d; nearest[i] = key; } }
  }
  under.setAttribute("aKey", new THREE.BufferAttribute(nearest, 1));
  const pads = new THREE.Mesh(under, goDown(shining(PURPLE.clone()), "keyPads", ...LIT));
  pads.userData.emits = true;
  made.group.add(new THREE.Mesh(mergeGeometries(caps, false), cap), lines, pads);

  const TRAVEL = 0.0034;
  const [depth, goal, ripple] = [new Float32Array(N_KEYS), new Float32Array(N_KEYS), new Float32Array(N_KEYS)];
  return {
    ...made,
    // `typed` is the key that Kali's own script has down, and how far.
    update(dt, typed) {
      const clock = now();
      goal.fill(0);
      for (const [code, key] of visitor.keys) { if (key.releaseAt < clock) visitor.keys.delete(code); else goal[key.index] = 1; }
      if (typed) goal[typed.key] = Math.max(goal[typed.key], typed.press);
      // A pressed key gives light to the ones round it, which runs outwards.
      ripple.fill(0);
      for (let r = visitor.ripples.length - 1; r >= 0; r--) {
        const age = clock - visitor.ripples[r].t0;
        if (age > 0.75) { visitor.ripples.splice(r, 1); continue; }
        const from = KEY_DEFS[visitor.ripples[r].index];
        for (let j = 0; j < N_KEYS; j++) {
          const d = Math.hypot(KEY_DEFS[j].x - from.x, KEY_DEFS[j].y - from.y);
          ripple[j] = Math.max(ripple[j], Math.exp(-(((d - age * 5.6) / 0.9) ** 2) - age * 4.2));
        }
      }
      for (let i = 0; i < N_KEYS; i++) {
        depth[i] += (goal[i] - depth[i]) * (1 - Math.exp(-dt * (goal[i] > depth[i] ? 40 : 16)));
        uniforms.uPress.value[i] = depth[i] * TRAVEL;
        uniforms.uHot.value[i] = clamp01(Math.max(depth[i], ripple[i] * 0.85));
      }
    }
  };
}

// --- the desk ---

// The shade under what stands on the desk: [x, z, w, d, turn], as one mesh of soft dark patches.
function shadeOf(places, strong) {
  const map = picture(128, 128, (g, w) => {
    g.shadowColor = "#000"; g.shadowBlur = w * 0.2; g.shadowOffsetX = w * 2;
    g.fillStyle = "#000";
    g.fillRect(w * 0.24 - w * 2, w * 0.24, w * 0.52, w * 0.52);
  });
  const [at, uv] = [[], []];
  for (const [x, z, w, d, turn = 0] of places) {
    for (const [u, v] of TWO_TRIANGLES) {
      const [dx, dz] = [((u - 0.5) * w) / 0.52, ((0.5 - v) * d) / 0.52];
      at.push(x + dx * Math.cos(turn) + dz * Math.sin(turn), 0.04, z - dx * Math.sin(turn) + dz * Math.cos(turn));
      uv.push(u, v);
    }
  }
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, opacity: strong, depthWrite: false });
  const mesh = new THREE.Mesh(shapeOf({ position: [at, 3], uv: [uv, 2] }), material);
  mesh.material.userData.litFace = true;
  mesh.userData.ambient = true;
  return mesh;
}

export function buildDesk(palette, tones, rig, models) {
  listen();
  const day = tones.day;
  const room = new THREE.Group();
  // The wall behind, which takes the light of the screens and of the PC, and is gone before its ends are seen.
  const fade = picture(512, 256, (g, w, h) => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "destination-in";
    const across = g.createLinearGradient(0, 0, w, 0);
    for (const [at, a] of [[0, 0], [0.2, 1], [0.8, 1], [1, 0]]) across.addColorStop(at, `rgba(0,0,0,${a})`);
    g.fillStyle = across; g.fillRect(0, 0, w, h);
    const up = g.createLinearGradient(0, 0, 0, h);
    for (const [at, a] of [[0, 0], [0.45, 0.9], [1, 1]]) up.addColorStop(at, `rgba(0,0,0,${a})`);
    g.fillStyle = up; g.fillRect(0, 0, w, h);
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(540, 170), litBy(new THREE.MeshBasicMaterial({ map: fade, color: tones.room, transparent: true, depthWrite: false }), rig));
  wall.position.set(19, 66, -56);
  wall.renderOrder = -2;
  const list = partList();
  list.add(tones.desk, 0.45)(316, 4.4, 106, 19, -2.2, 3);
  for (const x of [-131, 169]) list.add(tones.desk, 0.3)(5, 60, 92, x, -34, 2);
  // The mat with the keyboard and the mouse on it.
  list.add(tones.dark, 0.35)(98, 0.5, 38, -6, 0.27, 30);
  const slab = builtOf(list, rig, tones.line, 0.5);
  const shade = shadeOf([
    [TARGETS_AT[0], TARGETS_AT[2], 30, 24], [KALI_AT[0], KALI_AT[2], 30, 24], [PC.at[0] + 4, PC.at[2] + 1, 88, 40], [ROUTER.x, ROUTER.z, 15, 10]
  ], day ? 0.32 : 0.55);
  for (const mesh of [wall, slab, shade]) { mesh.userData.ambient = true; room.add(mesh); }

  const machines = new THREE.Group();
  const neutral = [tones.line, day ? 0.6 : 0.42];
  const attacker = [day ? PURPLE : BRIGHT_PURPLE, 0.75];
  // A screen that is asleep. In a white room it is pale too, or it would be a dark slab behind the page's words whenever it goes by.
  const glassTone = day ? tones.metal : tones.machine.clone().multiplyScalar(0.7);
  const monitor = (at, turn, line) => {
    const made = modelOf(models.monitor, CREASE.monitor, tones.machine, rig, line, { glassTone });
    made.group.position.set(...at);
    made.group.rotation.y = turn;
    machines.add(made.group);
    return made;
  };
  const targets = monitor(TARGETS_AT, 0.1, neutral);
  const kali = monitor(KALI_AT, -0.04, attacker);
  const [targetsScreen, kaliScreen] = [targets.show(targetsCanvas, "the three targets"), kali.show(kaliCanvas, "Kali")];
  const keyboard = keyboardOf(models.keyboard, tones, rig, attacker);
  keyboard.group.position.set(-20, MAT_TOP, 29);
  const mouse = modelOf(models.mouse, CREASE.mouse, tones.machine, rig, attacker, { apart: /^wheel$/ });
  mouse.group.position.set(MOUSE_HOME.x, MAT_TOP, MOUSE_HOME.z);
  const wheelShape = only(mouse.parts.get("wheel"), "position");
  const hub = new THREE.Vector3();
  wheelShape.computeBoundingBox();
  wheelShape.boundingBox.getCenter(hub);
  wheelShape.translate(-hub.x, -hub.y, -hub.z);
  const wheel = new THREE.Mesh(wheelShape, shining(tones.machine.clone()));
  wheel.position.copy(hub);
  wheel.add(linesOf([creasesOf(wheelShape, CREASE.mouse)], mouse.line));
  mouse.group.add(wheel);
  machines.add(keyboard.group, mouse.group);

  const laptop = modelOf(models.laptop, CREASE.laptop, tones.metal, rig, neutral, { glassTone });
  const laptopScreen = laptop.show(laptopCanvas, "the laptop");
  // What the second Kali says is the last act's own, and lies over the laptop's screen, wherever that is.
  const terminalCanvas = Object.assign(document.createElement("canvas"), { width: laptopCanvas.width, height: laptopCanvas.height });
  const terminal = screenOf(laptop.parts.get("screen"), terminalCanvas, "the laptop");
  terminal.mesh.matrixAutoUpdate = false;

  // The router, and the cable from the PC to it.
  const router = new THREE.Group();
  const box = partList();
  box.add(tones.machine.clone().lerp(tones.metal, 0.3), 0.55)(ROUTER.w, 2.4, ROUTER.d, ROUTER.x, 1.5, ROUTER.z);
  for (const dx of [-5.4, 5.4]) box.add(tones.machine, 0.5)(0.5, 7, 0.7, ROUTER.x + dx, 5, ROUTER.z - 3.3, [0, 0, dx > 0 ? -0.14 : 0.14]);
  box.put(new THREE.TubeGeometry(PC_CABLE, 90, 0.36, 8), [0, 0, 0], day ? tones.dark : tones.metal, 0);
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.22, 0.1), shining(tones.window), 5);
  for (let i = 0; i < 5; i++) lamps.setMatrixAt(i, new THREE.Matrix4().makeTranslation(ROUTER.x - 2.4 + i * 1.2, 1.7, ROUTER.z + ROUTER.d / 2 + 0.05));
  lamps.userData.emits = lamps.userData.ambient = true;
  router.add(builtOf(box, rig, tones.line, 0.55), lamps);

  // The light in the air round Kali's screen.
  const airStrong = day ? 0.1 : 0.2;
  const air = glow(PURPLE, 120, airStrong);
  if (day) air.material.blending = THREE.NormalBlending;
  air.position.set(KALI_AT[0], 26, KALI_AT[2] - 14);
  air.userData.ambient = true;
  room.add(air);

  // --- what is on the screens ---

  // The second Kali's terminal. Drawn when what it says has changed.
  let [said, wanted] = [null, []];
  const drawTerminal = (lines) => {
    const words = lines.join("\n");
    if (words === said) return;
    said = words;
    const g = terminalCanvas.getContext("2d");
    const [w, h] = [terminalCanvas.width, terminalCanvas.height];
    const back = g.createLinearGradient(0, 0, w, h);
    back.addColorStop(0, "#0c0a18"); back.addColorStop(1, "#1a1032");
    g.fillStyle = back; g.fillRect(0, 0, w, h);
    g.fillStyle = "#241a3d"; g.fillRect(0, 0, w, h * 0.075);
    g.textBaseline = "middle"; g.textAlign = "left";
    g.fillStyle = "#cbb6ff"; g.font = `600 ${h * 0.042}px ${MONO}`; g.fillText("kali, on the laptop", w * 0.03, h * 0.04);
    lines.forEach((line, i) => {
      g.fillStyle = line.startsWith("$") ? "#cbb6ff" : line.startsWith("!") ? "#ffffff" : "#a99fc4";
      g.font = `${line.startsWith("!") ? 600 : 400} ${h * 0.058}px ${MONO}`;
      g.fillText(line.replace(/^!/, ""), w * 0.035, h * (0.16 + i * 0.086));
    });
    terminal.map.needsUpdate = true;
  };
  // Windows 10, before that: a screensaver, and the lock screen while the pointer is over it and for four seconds after.
  const lap = { slot: 0, slotStart: 0, lastHover: -99, lockMix: 0, locked: false };
  const drawLaptopAt = (time, dt, hovered) => {
    const still = time === 0;
    if (hovered) lap.lastHover = time;
    const wants = hovered || (!still && lap.locked && time - lap.lastHover < 4);
    if (!wants && lap.locked) { lap.slot++; lap.slotStart = time; }
    lap.locked = wants;
    lap.lockMix += ((wants ? 1 : 0) - lap.lockMix) * (still ? 1 : 1 - Math.exp(-dt * 10));
    let shown = time - lap.slotStart;
    if (shown >= SAVER_RUN + SAVER_PAUSE) { lap.slot++; lap.slotStart = time; shown = 0; }
    // With the clock held a saver would not have faded in yet, so it is drawn three seconds in.
    drawLaptop(lap.slot, still ? 3 : shown, lap.lockMix);
    laptopScreen.map.needsUpdate = true;
  };

  const spots = LAPTOP_AT.map(({ at, turn }) => ({ at: new THREE.Vector3(...at), turn }));
  const laptopBox = new THREE.Box3(new THREE.Vector3(-22, 0, -16), new THREE.Vector3(22, 27, 16)).translate(spots[0].at);
  const place = new THREE.Vector3();
  const lightHere = (i, x, y, z, reach, colour, strong) => setLamp(rig, i, place.set(x, y, z), reach, colour, strong);
  const wheelWarm = new THREE.Color();
  const state = { set: 0, wide: 0, bright: 0, left: 0, cleared: false, last: { time: 0, draw: -1 }, wheel: 0 };
  return {
    room, machines, laptop: laptop.group, terminal: terminal.mesh, router,
    // For the last act the laptop is set down once more, shut, and opened: how far it is down and how far open, what its screen says, and
    // how bright that is.
    laptopIs(set, wide, lines, bright) { Object.assign(state, { set, wide, bright }); wanted = lines; },
    get laptopThere() { return state.set > 0; },
    // How far the laptop and the targets have gone to sleep, in the first act.
    leave(k) { state.left = k; },
    // Whether the laptop is gone from its first place. Act three says so once the reader stands where that is not in the picture.
    clear(cleared) { state.cleared = cleared; },
    // `along` is where the reader is, counted in acts.
    update(time, along, camera) {
      const held = time === 0;
      const at = held ? KALI_TIMELINE.finishedAt : time;
      const dt = held ? 0 : clamp(time - state.last.time, 0, 0.1);
      state.last.time = time;
      const last = along > 2 || (along === 2 && state.cleared);
      const near = along < 1.6;

      const { at: spot, turn } = spots[last ? 1 : 0];
      laptop.group.position.copy(spot);
      if (last) laptop.group.position.y += comingDown(state.set);
      laptop.group.rotation.y = turn;
      laptop.group.visible = !last || state.set > 0;
      terminal.asleep(last && state.set > 0 ? 1 - state.bright : 1);
      laptop.open(last ? state.wide : 1);
      laptop.light(last ? PURPLE : tones.lamp, 0.8);

      // No screen is lit while the reader goes on from the desk to the PC and it would go by half behind the page's words. Kali's is the last.
      const [rested, asleep] = [Math.max(state.left, ease(clamp01(along / 0.07))), ease(clamp01((along - 0.16) / 0.14))];
      targetsScreen.asleep(rested);
      laptopScreen.asleep(last ? 1 : rested);
      kaliScreen.asleep(asleep);
      const [resting, awake] = [1 - 0.85 * rested, 1 - 0.85 * asleep];
      kali.light(PURPLE, awake);
      targets.light(tones.lamp, resting);
      keyboard.light(PURPLE, 0.75 * awake);
      mouse.light(PURPLE, 0.75 * awake);
      air.material.opacity = airStrong * (1 - asleep);
      air.visible = asleep < 1;

      if (near) {
        const session = kaliAt(at);
        const hovered = pointedAt([["laptop", laptopBox]], camera) === "laptop";
        const draw = held ? (hovered ? "held under the pointer" : "held") : Math.floor(at * 15);
        if (draw !== state.last.draw && asleep < 1) {
          state.last.draw = draw;
          drawKali(at, session);
          drawTargets(at, session.busy ? 1 : 0);
          kaliScreen.map.needsUpdate = targetsScreen.map.needsUpdate = true;
          drawLaptopAt(held ? 0 : at, 1 / 15, hovered);
        }
        const typed = session.keyChar !== null && !held ? keyByLabel.get(session.keyChar.toLowerCase()) : undefined;
        keyboard.update(dt, typed === undefined ? null : { key: typed, press: session.press });
        // The mouse follows the visitor's own, leaning into the way it goes, and its wheel turns and lights while the page is scrolled.
        if (!held) restMouse(dt);
        const hand = mouse.group.position;
        const [before, k] = [hand.x, held ? 1 : 1 - Math.exp(-dt * 16)];
        hand.x += (visitor.mouse.x - hand.x) * k;
        hand.z += (visitor.mouse.z - hand.z) * k;
        mouse.group.rotation.y = 0.05 + clamp((dt > 0 ? (hand.x - before) / dt : 0) * 0.025, -0.3, 0.3);
        const scrolling = !settled() && now() - visitor.scrolledAt < 0.3 ? 1 : 0;
        state.wheel += (scrolling - state.wheel) * (1 - Math.exp(-dt * (scrolling > state.wheel ? 20 : 4)));
        wheel.rotation.x = settled() ? 0 : window.scrollY * 0.02;
        wheel.material.color.copy(tones.machine).lerp(wheelWarm.copy(PURPLE), 0.15 + state.wheel * 0.75);
      } else if (last) {
        drawTerminal(wanted);
        laptop.lid.updateWorldMatrix(true, false);
        terminal.mesh.matrix.copy(laptop.lid.matrixWorld);
        terminal.mesh.matrixWorldNeedsUpdate = true;
        // The laptop stands where the mouse could have been left.
        mouse.group.position.set(MOUSE_HOME.x, MAT_TOP, MOUSE_HOME.z);
      }

      lightHere(9, KALI_AT[0], 24, 14, 34, PURPLE, (day ? 0.4 : 1.9) * awake);
      lightHere(7, 4, 46, -36, 46, tones.sky, (day ? 0.1 : 1.15) * awake);
      // The town's own light on the desk in front of the PC.
      lightHere(6, PC.at[0] - 6, 17, 27, 30, tones.lamp, day ? 0.15 : 0.62);
      lightHere(8, TARGETS_AT[0], 24, 14, 34, tones.sky, (day ? 0.15 : 1.25) * resting);
      if (last) lightHere(11, spot.x + 3, 12, spot.z + 14, 18, PURPLE, (day ? 0.4 : 1.2) * state.wide);
      else lightHere(11, -94, 12, 20, 26, tones.sky, (day ? 0.15 : 1) * resting);
    }
  };
}
