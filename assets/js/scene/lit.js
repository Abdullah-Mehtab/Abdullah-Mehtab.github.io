// ABOUTME: The lit drawing: a light from one side, heavier lines, a floor with shadows, and labels as plain words on a thin line.
// ABOUTME: The engine uses it only for a film that passes the stage option `lit`. No other film's sets reach this file.
//
// It stays a drawing. Nothing here is a lighting rig: every material is still unlit, and what a face gains is a tone worked out from
// the way it points. Rejected: three.js lights and standard materials, because a realistic desk was tried in October 2026 and the
// owner turned it down, and because sixteen set files would have had to change every material they make.
import * as THREE from "../../vendor/three/three.module.min.js";
import { LIGHT_FROM, clamp01, motes, painted } from "./kit.js";

// How much of its own colour a face keeps when it is turned away from the light, and when it faces it.
const TONE_DARK_ROOM = new THREE.Vector2(0.26, 2.7);
const TONE_PALE_ROOM = new THREE.Vector2(0.74, 1.03);
// How much of the theme's hue a body keeps. The rest goes to grey, so the accent is left for what the act is about.
const BODY_COLOUR = 0.5;
// How much of the light from the side a room with a lamp of its own has before that lamp is up.
const BEFORE_THE_LAMP = 0.42;

const FACE_DECLARATIONS = `
uniform vec3 uLitFrom;
uniform vec2 uLitTone;
uniform float uLitFloor;
uniform float uLitRise;
uniform vec4 uLitLamp;
uniform vec3 uLitLampColour;
uniform float uLitLampReach;
uniform float uLitKey;
varying vec3 vLitAt;
vec3 litFace(vec3 colour) {
  // The way the face points, from how its place in the world changes across the screen. No normals needed, so it works on a model
  // whose normals were stripped, and a curved part comes out in flat facets, which is how the rest of the drawing treats it.
  vec3 out_ = normalize(cross(dFdx(vLitAt), dFdy(vLitAt)));
  float turned = dot(out_, uLitFrom) * 0.5 + 0.5;
  float tone = mix(uLitTone.x, uLitTone.y, turned * turned) * uLitKey;
  // Darker toward the floor, where less light reaches.
  tone *= mix(0.62, 1.0, smoothstep(0.0, uLitRise, vLitAt.y - uLitFloor));
  vec3 toLamp = uLitLamp.xyz - vLitAt;
  float away = length(toLamp);
  float lamp = uLitLamp.w * max(dot(out_, toLamp / away), 0.0) / (1.0 + (away * away) / (uLitLampReach * uLitLampReach));
  colour = mix(vec3(dot(colour, vec3(0.299, 0.587, 0.114))), colour, BODY_COLOUR);
  return colour * tone + uLitLampColour * lamp;
}
`;

function shadeFaces(shader, uniforms) {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = "varying vec3 vLitAt;\n" + shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
  vec4 litAt = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    litAt = instanceMatrix * litAt;
  #endif
  vLitAt = (modelMatrix * litAt).xyz;`);
  shader.fragmentShader = FACE_DECLARATIONS.replaceAll("BODY_COLOUR", BODY_COLOUR.toFixed(2)) + shader.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight = litFace(outgoingLight);\n#include <opaque_fragment>");
}

// A WebGL line is one pixel wide whatever is asked for. This draws it five times, once in place and once a little to each side, in one
// draw call: the line keeps its geometry and its material, so a set that moves its points or fades it goes on doing so. Rejected:
// three.js's fat lines, which are meshes with a buffer of their own that every moving line in the sets would have to be rewritten for.
const LINE_COPIES = 5;
const LINE_SPREAD = 0.62;

function spreadLines(shader, uniforms) {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = "uniform vec2 uLinePixel;\nuniform float uLineRatio;\n" + shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
  vec2 lineSide = gl_InstanceID == 0 ? vec2(0.0) : gl_InstanceID == 1 ? vec2(1.0, 0.0) : gl_InstanceID == 2 ? vec2(-1.0, 0.0) : gl_InstanceID == 3 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
  // Heavier near the reader and hairline in the distance, the way a pen is used to draw depth.
  gl_Position.xy += lineSide * uLinePixel * uLineRatio * ${LINE_SPREAD} * clamp(120.0 / gl_Position.w, 0.35, 1.7) * gl_Position.w;`);
  // The copies lie over each other along the middle of the line, so each is drawn weaker by about as much as they add up to.
  shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", "#include <opaque_fragment>\ngl_FragColor.a = 1.0 - pow(1.0 - min(gl_FragColor.a, 0.999), 0.42);");
}

// The label's words without the dark plate behind them. The plate was there because words over a wireframe could not be read, so the
// words bring their own quiet: a soft dark edge that follows the letters.
//
// Painted at exactly the size it is shown at, one dot of the picture to one dot of the screen, and stood on whole dots by seatLabel.
// Any other size is a picture of words being shrunk, which is what made the old labels softer than the page's own type.
//
// A film whose scenes are full of words already gives its labels `userData.tag`, the colours `paper` and `ink`, and they are written on a
// tag of that paper instead.
function paintWords(plate, pale, pixelRatio) {
  const { caption, sub } = plate.userData;
  const { width, height } = plate.material.map.image;
  const crisp = (titlePx(plate) * pixelRatio) / 46;
  const texture = painted(Math.ceil(width * crisp), Math.ceil(height * crisp), (g) => {
    g.scale(crisp, crisp);
    g.textAlign = "center";
    g.textBaseline = "middle";
    const { tag } = plate.userData;
    const write = () => {
      g.font = "600 46px Archivo, 'Segoe UI', sans-serif";
      g.fillText(caption, width / 2, sub ? 46 : height / 2 - 3);
      if (!sub) return;
      const size = (plate.userData.subBox.bottom - plate.userData.subBox.top) * height;
      g.font = `400 ${size}px 'IBM Plex Mono', ui-monospace, monospace`;
      g.fillText(sub, width / 2, 81 + size / 2);
      // Thin dark strokes are lost on a pale room, and on a tag in any room, so there the second line is traced in its own ink, as
      // nameplate does.
      if (!pale && !tag) return;
      g.lineWidth = 1.6;
      g.strokeStyle = g.fillStyle;
      g.strokeText(sub, width / 2, 81 + size / 2);
    };
    if (tag) {
      g.shadowColor = "rgba(0, 0, 0, 0.45)";
      g.shadowBlur = 9 * crisp;
      g.shadowOffsetY = 3 * crisp;
      g.fillStyle = tag.paper;
      g.fillRect(12, 8, width - 24, height - 24);
      g.shadowColor = "transparent";
      g.fillStyle = tag.ink;
      write();
      return;
    }
    g.fillStyle = pale ? "#f4f7fa" : "#04070c";
    g.shadowColor = g.fillStyle;
    for (const blur of [34, 34, 22, 14, 8, 5]) {
      g.shadowBlur = blur * crisp;
      write();
    }
    g.shadowBlur = 0;
    g.shadowColor = "transparent";
    g.fillStyle = pale ? "#0b0f14" : "#f2f7fb";
    write();
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  plate.material.map.dispose();
  plate.material.map = texture;
  plate.material.fog = false;
  plate.material.needsUpdate = true;
}

// How tall a label's title is drawn, in CSS pixels, whatever its distance: a name the reader is meant to read, and one of a swarm.
const TITLE_PX = 19;
const SWARM_PX = 14;
const titlePx = (plate) => (plate.userData.swarm ? SWARM_PX : TITLE_PX);
// A label keeps its size, so it has to be told when its set is too far off to be naming anything. This is how tall its title would be
// there if it shrank with distance like the thing it names, below which it is not drawn.
const FAR_OFF_PX = 7.5;

// Moves a label by less than a dot, so its middle stands on a whole one and its letters are not smeared over two.
function seatLabel(shader, uniforms) {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = "uniform vec2 uLinePixel;\n" + shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
  vec4 middle = projectionMatrix * modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vec2 dots = (middle.xy / middle.w) / uLinePixel;
  gl_Position.xy += (floor(dots) - dots) * uLinePixel * gl_Position.w;`);
}

// The floor under a set, painted once: its own surface fading out into the room, and on it the shadow of everything that stands there.
// What stands there is read off the set itself, so a set says only how high its floor is. One whose ground is more than a floor says so
// as `ground`: `reach`, places [x, z] the floor has to cover; `paint`, which draws on the surface before any shadow falls on it and is
// handed the picture, a function from a place to the picture's dots, how many dots a unit is, and the picture's size; and `bright`, how
// much brighter than any other face the ground is drawn, for one that has to match the air it runs out into.
const FLOOR_MARGIN = 95;
const FLOOR_PX = 3;
// How far a shadow spreads and is thrown, by how tall the thing is that casts it. Past this height it grows no further: a cabinet's
// shadow in full would reach across the room.
const FULL_SHADOW = 60;

// The foot of every solid thing on the floor: its four corners, turned as it is turned, whether it is round, and how tall it is. A part
// that is low where it meets the floor and tall further in says so as `userData.tall`, which is 0 for one that throws no shadow, and one
// made of many shapes on a round base says so as `userData.round`.
function standing(group, floorY) {
  const feet = [];
  const toGroup = new THREE.Matrix4();
  const copy = new THREE.Matrix4();
  group.updateWorldMatrix(true, true);
  const inverse = group.matrixWorld.clone().invert();
  group.traverse((node) => {
    if (!node.isMesh || node.userData.caption || node.userData.tall === 0 || !node.geometry || node.material.transparent) return;
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
    const { min, max } = node.geometry.boundingBox;
    toGroup.multiplyMatrices(inverse, node.matrixWorld);
    for (let i = 0; i < (node.isInstancedMesh ? node.count : 1); i++) {
      if (node.isInstancedMesh) node.getMatrixAt(i, copy);
      else copy.identity();
      copy.premultiply(toGroup);
      const box = node.geometry.boundingBox.clone().applyMatrix4(copy);
      if (Math.abs(box.min.y - floorY) >= 2) continue;
      feet.push({
        corners: [[min.x, min.z], [max.x, min.z], [max.x, max.z], [min.x, max.z]].map(([x, z]) => new THREE.Vector3(x, min.y, z).applyMatrix4(copy)),
        round: Boolean(node.userData.round) || node.geometry.type === "CylinderGeometry",
        tall: node.userData.tall === undefined ? box.max.y - box.min.y : node.userData.tall
      });
    }
  });
  return feet;
}

function buildFloor(station, palette) {
  const { ground } = station;
  const feet = standing(station.group, station.floor);
  if (feet.length === 0 && !ground) return null;
  const all = new THREE.Box3().setFromPoints([
    ...feet.flatMap(({ corners }) => corners),
    ...(ground ? ground.reach.map(([x, z]) => new THREE.Vector3(x, station.floor, z)) : [])
  ]);
  const left = all.min.x - FLOOR_MARGIN;
  const back = all.min.z - FLOOR_MARGIN;
  const wide = all.max.x - all.min.x + FLOOR_MARGIN * 2;
  const deep = all.max.z - all.min.z + FLOOR_MARGIN * 2;
  const pale = palette.lightRoom;
  const surface = palette.face.clone().offsetHSL(0, 0, pale ? 0 : 0.012);
  const texture = painted(Math.round(wide * FLOOR_PX), Math.round(deep * FLOOR_PX), (g, w, h) => {
    g.fillStyle = "#" + surface.getHexString();
    g.fillRect(0, 0, w, h);
    if (ground) ground.paint(g, (x, z) => [(x - left) * FLOOR_PX, (z - back) * FLOOR_PX], FLOOR_PX, [w, h]);
    // Each foot more than once: a tight dark edge where it meets the floor, and a long soft one thrown away from the light. Drawn off
    // the canvas with only its shadow falling on it, which every browser blurs; a blur filter on a canvas is newer than some of them.
    for (const [spread, strength, thrown] of [[46, pale ? 0.3 : 0.8, 14], [20, pale ? 0.35 : 0.9, 0], [6, pale ? 0.4 : 1, 0]]) {
      for (const { corners, round, tall } of feet) {
        const full = Math.min(1, tall / FULL_SHADOW);
        g.shadowColor = `rgba(0, 0, 0, ${strength})`;
        g.shadowBlur = Math.max(4, spread * full) * FLOOR_PX;
        g.shadowOffsetX = w * 2;
        g.fillStyle = "#000";
        const spots = corners.map(({ x, z }) => [
          (x - left - LIGHT_FROM.x * thrown * full) * FLOOR_PX - w * 2,
          (z - back - LIGHT_FROM.z * thrown * full) * FLOOR_PX
        ]);
        g.beginPath();
        if (round) {
          const [cx, cy] = [0, 1].map((k) => spots.reduce((sum, spot) => sum + spot[k], 0) / 4);
          g.arc(cx, cy, Math.hypot(spots[1][0] - spots[0][0], spots[1][1] - spots[0][1]) / 2, 0, Math.PI * 2);
        } else spots.forEach((spot, i) => (i === 0 ? g.moveTo(...spot) : g.lineTo(...spot)));
        g.fill();
      }
    }
    g.shadowColor = "transparent";
    // The surface dissolves well before its edge, so no edge is ever seen.
    g.globalCompositeOperation = "destination-in";
    g.setTransform(w / 2, 0, 0, h / 2, w / 2, h / 2);
    const fade = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    fade.addColorStop(0, "rgba(0,0,0,0.95)");
    fade.addColorStop(0.45, "rgba(0,0,0,0.75)");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = fade;
    g.fillRect(-1, -1, 2, 2);
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(wide, deep), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
  if (ground && ground.bright) floor.material.color.setScalar(ground.bright);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(left + wide / 2, station.floor, back + deep / 2);
  floor.renderOrder = -1;
  return floor;
}

// The thin line from a label to the part it names. A set gives the point as `userData.names`, in the same units as the label's place.
function buildLeaders(group, colour) {
  const plates = [];
  group.traverse((node) => { if (node.userData.caption && node.userData.names) plates.push(node); });
  if (plates.length === 0) return null;
  const at = new Float32Array(plates.length * 6);
  const lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: colour, transparent: true, opacity: 0.75, depthTest: false }));
  lines.geometry.setAttribute("position", new THREE.BufferAttribute(at, 3));
  lines.frustumCulled = false;
  lines.renderOrder = 11;
  return { lines, plates, at };
}

const eyeTurn = new THREE.Quaternion();
const parentTurn = new THREE.Quaternion();
const parentScale = new THREE.Vector3();
const spot = new THREE.Vector3();
const eyeUp = new THREE.Vector3();
const eyeRight = new THREE.Vector3();
const eyeTo = new THREE.Vector3();
const ahead = new THREE.Vector3();
const named = new THREE.Vector3();

// How much of a lamp's colour it leaves on a face right beside it.
const lampShare = (palette) => (palette.lightRoom ? 0.12 : 0.27);
// Up to how far above its floor a face is darker for being near it.
const RISE = 60;

// What a face is shaded by when nothing about its set changes it: the light, and no floor or lamp near.
const faceUniforms = (palette, accent) => ({
  uLitFrom: { value: LIGHT_FROM },
  uLitTone: { value: palette.lightRoom ? TONE_PALE_ROOM : TONE_DARK_ROOM },
  uLitFloor: { value: -1e6 },
  uLitRise: { value: 1 },
  uLitLamp: { value: new THREE.Vector4(0, 0, 0, 0) },
  uLitLampColour: { value: accent.clone().multiplyScalar(lampShare(palette)) },
  uLitLampReach: { value: 1 },
  uLitKey: { value: 1 }
});

// Puts a lamp's light on every face that shares these uniforms. `at` is where it stands in the world.
function lightBy(uniforms, lamp, at, scale, palette) {
  uniforms.uLitLamp.value.set(at.x, at.y, at.z, clamp01(lamp.strength));
  uniforms.uLitLampReach.value = lamp.reach * scale;
  if (lamp.colour) uniforms.uLitLampColour.value.copy(lamp.colour).multiplyScalar(lampShare(palette));
}

// What a lit film has on the ground between its sets, which is what a flight follows: a cable, unless the film brings something else as
// the stage option `between`, a function that makes it from the palette and the act's accent:
//
//   group         what is drawn. Every solid mesh in it takes the light
//   lay(stations) lays it through the sets where the engine has just put them, and gives back where there has to be ground under it:
//                 { x, y, z, from, u, across }, from the set it leaves and u how far on from it to the next, which give it its colour, and
//                 across how wide it is
//   update(time, along)  optional, called once the sets have moved, with how far the camera has come through them, counted in sets, or
//                 null with motion off, when nothing travels
//   floor         optional, how high the ground is, for faces that darken towards it as a set's do
//   lamp          optional, a light that falls on it: what a set's `lamp` is, but standing in the world
//
// The ground is a row of soft pools that run into each other, because between two sets there is none. Rejected: one broad ribbon along
// the way, which folds over itself wherever the way bends tighter than the ribbon is wide.
const POOL_ACROSS = 92;

export function buildRun(palette, accent, add, between) {
  const group = new THREE.Group();
  const pale = palette.lightRoom;
  const pool = painted(128, 128, (g, w, h) => {
    const spread = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    for (const [at, strength] of [[0, 0.34], [0.4, 0.2], [1, 0]]) spread.addColorStop(at, `rgba(255, 255, 255, ${strength})`);
    g.fillStyle = spread;
    g.fillRect(0, 0, w, h);
  });
  const poolShape = new THREE.PlaneGeometry(POOL_ACROSS, POOL_ACROSS).rotateX(-Math.PI / 2);
  const poolLook = new THREE.MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false });
  const poolSpot = new THREE.Object3D();
  const poolColour = new THREE.Color();
  const uniforms = faceUniforms(palette, accent);
  const way = (between || layCable)(palette, accent);
  group.add(way.group);
  let ground = null;

  return {
    group,
    // The pools are made again each time the way is laid, so the look they share is handed over by itself.
    fades: poolLook,
    // Handed to the engine's walk over the materials, as a set's own light is.
    light: {
      // A shadow, a pool of light or a beam is not a face. Those are the ones that write no depth.
      body(node, materials) {
        for (const material of materials) {
          if (!material.depthWrite || material.userData.litFace) continue;
          material.userData.litFace = true;
          add(material, "litFace", (shader) => shadeFaces(shader, uniforms));
        }
      },
      line() {},
      label() {}
    },
    lay(stations) {
      const pools = way.lay(stations);
      if (way.floor !== undefined) {
        uniforms.uLitFloor.value = way.floor;
        uniforms.uLitRise.value = RISE;
      }
      if (ground) {
        group.remove(ground);
        ground.dispose();
      }
      ground = new THREE.InstancedMesh(poolShape, poolLook, Math.max(1, pools.length));
      ground.renderOrder = -2;
      ground.frustumCulled = false;
      pools.forEach(({ x, y, z, from, u, across = 1 }, i) => {
        poolSpot.position.set(x, y, z);
        poolSpot.scale.set(across, 1, across);
        poolSpot.updateMatrix();
        ground.setMatrixAt(i, poolSpot.matrix);
        ground.setColorAt(i, poolColour.copy(palette.rooms[from]).lerp(palette.rooms[from + 1], u).offsetHSL(0, 0, pale ? -0.1 : 0.03));
      });
      ground.count = pools.length;
      group.add(ground);
      group.visible = pools.length > 0;
    },
    update(time, along) {
      if (way.update) way.update(time, along);
      if (way.lamp) lightBy(uniforms, way.lamp, way.lamp.at, 1, palette);
    }
  };
}

// The cable that runs from one lit set to the next. A set gives its two ends in its own units, as `run`: `out`, from the socket the cable
// leaves by to where it sets off, and `in`, from where it arrives to the socket it goes into. Two sets in a row that give both have a
// cable between them. It brings its own shadow, because a line drawn over a dark room is a line, and a line with a shadow beside it is
// lying on something.
const RUN_THICK = 1.15;
const RUN_STEP = 3;
const RUN_SIDES = 10;
const POOL_EVERY = 17;
const RUN_SHADOW = 7;
const PACKET_EVERY = 46;
const PACKET_SPEED = 40; // world units a second

function layCable(palette, accent) {
  const group = new THREE.Group();
  const pale = palette.lightRoom;
  // A band across the cable's shadow: full in the middle, nothing at either side.
  const band = painted(128, 4, (g, w, h) => {
    const across = g.createLinearGradient(0, 0, w, 0);
    for (const [at, share] of [[0, 0], [0.3, 0.35], [0.5, 1], [0.7, 0.35], [1, 0]]) across.addColorStop(at, `rgba(0, 0, 0, ${share * (pale ? 0.4 : 0.9)})`);
    g.fillStyle = across;
    g.fillRect(0, 0, w, h);
  });
  const shadow = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: band, vertexColors: true, transparent: true, depthWrite: false }));
  shadow.renderOrder = -0.5;
  const body = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: palette.face.clone().offsetHSL(0, 0, pale ? -0.22 : 0.11) }));
  const packets = motes([0, 0, 0], accent, 6.5, 0.95);
  if (pale) packets.material.blending = THREE.NormalBlending;
  for (const part of [shadow, body, packets]) {
    part.frustumCulled = false;
    group.add(part);
  }
  let legs = [];

  return {
    group,
    lay(stations) {
      legs = [];
      const strip = { at: [], uv: [], colour: [], index: [] };
      const pools = [];
      const tube = { at: [], index: [] };
      const flat = new THREE.Vector3();
      const side = new THREE.Vector3();
      const up = new THREE.Vector3();
      const along = new THREE.Vector3();
      const spotAt = new THREE.Vector3();
      stations.forEach((station, i) => {
        const next = stations[i + 1];
        if (!station.run || !station.run.out || !next || !next.run || !next.run.in) return;
        station.group.updateMatrixWorld(true);
        next.group.updateMatrixWorld(true);
        const points = [
          ...station.run.out.map((p) => p.clone().applyMatrix4(station.group.matrixWorld)),
          ...next.run.in.map((p) => p.clone().applyMatrix4(next.group.matrixWorld))
        ];
        const floors = [station, next].map((set) => set.group.localToWorld(flat.set(0, set.floor, 0)).y);
        const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
        const length = curve.getLength();
        const steps = Math.ceil(length / RUN_STEP);
        const spots = curve.getSpacedPoints(steps);
        legs.push({ spots, length });
        side.set(1, 0, 0);
        spots.forEach((point, s) => {
          along.copy(spots[Math.min(s + 1, steps)]).sub(spots[Math.max(s - 1, 0)]).normalize();
          flat.set(along.z, 0, -along.x);
          if (flat.lengthSq() > 1e-4) side.copy(flat).normalize();
          up.crossVectors(along, side).normalize();
          const first = tube.at.length / 3;
          for (let k = 0; k < RUN_SIDES; k++) {
            const a = (k / RUN_SIDES) * Math.PI * 2;
            spotAt.copy(point).addScaledVector(side, Math.cos(a) * RUN_THICK).addScaledVector(up, Math.sin(a) * RUN_THICK);
            tube.at.push(spotAt.x, spotAt.y, spotAt.z);
            if (s === 0) continue;
            const [here, beside] = [first + k, first + ((k + 1) % RUN_SIDES)];
            tube.index.push(here - RUN_SIDES, here, beside - RUN_SIDES, beside - RUN_SIDES, here, beside);
          }
          const u = s / steps;
          const floor = floors[0] + (floors[1] - floors[0]) * u;
          const off = Math.max(0, point.y - floor - RUN_THICK);
          // The shadow thins and spreads as the cable lifts off the ground.
          const half = RUN_SHADOW * 0.5 + off * 0.3;
          const n = strip.at.length / 3;
          for (const way of [-1, 1]) {
            strip.at.push(point.x - LIGHT_FROM.x * (1.2 + off * 0.7) + side.x * half * way, floor + 0.05, point.z - LIGHT_FROM.z * (1.2 + off * 0.7) + side.z * half * way);
            strip.uv.push(way < 0 ? 0 : 1, 0.5);
            strip.colour.push(1, 1, 1, clamp01(1 - off / 16));
          }
          if (s > 0) strip.index.push(n - 2, n - 1, n, n, n - 1, n + 1);
        });
        // The pools stop where each set's own floor begins, and take their colour from the room they are in.
        const count = Math.round(length / POOL_EVERY);
        for (let k = 3; k <= count - 3; k++) {
          const u = k / count;
          curve.getPointAt(u, spotAt);
          pools.push({ x: spotAt.x, y: floors[0] + (floors[1] - floors[0]) * u + 0.02, z: spotAt.z, from: i, u });
        }
      });
      const fill = (mesh, { at, uv, colour, index }) => {
        mesh.geometry.dispose();
        mesh.geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
        if (uv) mesh.geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)).setAttribute("color", new THREE.Float32BufferAttribute(colour, 4));
        mesh.geometry.setIndex(index);
      };
      fill(shadow, strip);
      fill(body, tube);
      const count = legs.reduce((sum, leg) => sum + Math.round(leg.length / PACKET_EVERY), 0);
      packets.geometry.dispose();
      packets.geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      return pools;
    },
    update(time) {
      const at = packets.geometry.attributes.position;
      let n = 0;
      for (const { spots, length } of legs) {
        const count = Math.round(length / PACKET_EVERY);
        for (let i = 0; i < count; i++) {
          const place = ((i / count + (time * PACKET_SPEED) / length) % 1) * (spots.length - 1);
          const from = Math.floor(place);
          spot.lerpVectors(spots[from], spots[from + 1], place - from);
          at.setXYZ(n++, spot.x, spot.y + RUN_THICK * 0.6, spot.z);
        }
      }
      at.needsUpdate = true;
    }
  };
}

// Everything a lit set needs, made once when the world is built. `add` is the engine's addToShader.
//
// A set may declare, each in its own units:
//   floor  how high the ground it stands on is
//   lamp   { at, reach, strength, colour }: a light of its own, where it stands, how far it carries, how strong it is this frame, and its
//          colour, which is the act's unless the set says otherwise
//   ground what its floor is painted with, and how far it reaches: see buildFloor
export function lightSet(station, palette, accent, pixelRatio, add) {
  const uniforms = faceUniforms(palette, accent);
  // The same light without the lamp, for the part that is the lamp: it would otherwise light its own front.
  const lampBody = { ...uniforms, uLitLamp: { value: new THREE.Vector4(0, 0, 0, 0) } };
  // One dot of the screen in clip space, and how many dots the page's own pixel is.
  const linePixel = { uLinePixel: { value: new THREE.Vector2(1, 1) }, uLineRatio: { value: pixelRatio } };

  const floor = station.floor === undefined ? null : buildFloor(station, palette);
  if (floor) {
    floor.userData.ambient = true;
    station.group.add(floor);
  }
  const leaders = buildLeaders(station.group, accent);
  if (leaders) {
    leaders.lines.userData.ambient = true;
    station.group.add(leaders.lines);
  }

  const labels = [];
  return {
    // What gives off light takes none: a part the set marks `emits`, and a screen, unless the set says it is only painted (`shaded`).
    body(node, materials) {
      if (node.userData.emits || (node.userData.screen && !node.userData.shaded)) return;
      for (const material of materials) {
        if (material.userData.litFace) continue;
        material.userData.litFace = true;
        add(material, "litFace", (shader) => shadeFaces(shader, node.userData.shaded ? lampBody : uniforms));
      }
    },
    line(node) {
      node.geometry.isInstancedBufferGeometry = true;
      node.geometry.instanceCount = LINE_COPIES;
      if (node.material.userData.spread) return;
      node.material.userData.spread = true;
      add(node.material, "spreadLines", (shader) => spreadLines(shader, linePixel));
    },
    label(plate) {
      labels.push(plate);
      paintWords(plate, palette.lightRoom, pixelRatio);
      add(plate.material, "seatLabel", (shader) => seatLabel(shader, linePixel));
    },
    // Before the labels are measured: each faces the reader and is drawn at one size, like the page's own words.
    standLabel(plate, camera, height) {
      plate.getWorldPosition(spot);
      camera.getWorldDirection(ahead);
      const depth = Math.max(1, spot.sub(camera.position).dot(ahead));
      const worldPerPixel = (2 * depth * Math.tan((camera.fov * Math.PI) / 360)) / height;
      plate.parent.getWorldScale(parentScale);
      const own = plate.geometry.parameters.height * parentScale.x;
      if ((own / worldPerPixel) * plate.userData.typeShare < FAR_OFF_PX) plate.material.opacity = 0;
      plate.scale.setScalar(((plate.material.map.image.height / pixelRatio) * worldPerPixel) / own);
      plate.parent.getWorldQuaternion(parentTurn).invert();
      plate.quaternion.copy(parentTurn).multiply(camera.getWorldQuaternion(eyeTurn));
    },
    update(camera, width, height) {
      const scale = station.group.getWorldScale(parentScale).x;
      linePixel.uLinePixel.value.set(2 / (width * pixelRatio), 2 / (height * pixelRatio));
      if (station.floor !== undefined) {
        uniforms.uLitFloor.value = station.group.localToWorld(spot.set(0, station.floor, 0)).y;
        uniforms.uLitRise.value = RISE * scale;
      }
      if (station.lamp) {
        lightBy(uniforms, station.lamp, station.group.localToWorld(spot.copy(station.lamp.at)), scale, palette);
        uniforms.uLitKey.value = BEFORE_THE_LAMP + (1 - BEFORE_THE_LAMP) * clamp01(station.lamp.strength);
      }
      // One that is not shown is not drawn at all: at nought opacity it still costs a draw call, and three sets can be in reach at once.
      for (const plate of labels) plate.visible = plate.material.opacity > 0.02;
      if (!leaders) return;
      camera.matrixWorld.extractBasis(eyeRight, eyeUp, spot);
      leaders.plates.forEach((plate, i) => {
        const shown = plate.visible && plate.material.opacity > 0.5;
        plate.getWorldPosition(spot);
        const grown = plate.getWorldScale(parentScale).y;
        const [reach, rise] = [0.5, plate.userData.sub ? 0.42 : 0.3];
        const { image } = plate.material.map;
        // From the side of the words that faces the part on the screen: under them, over them, or one end. Compared in dots and not in
        // the scene, where the label and the part are at different depths. A label that is hidden draws a line of no length.
        const to = plate.parent.localToWorld(named.copy(plate.userData.names));
        ahead.copy(to).project(camera).sub(eyeTo.copy(spot).project(camera));
        const [aside, upward] = [ahead.x * width * pixelRatio, ahead.y * height * pixelRatio];
        if (Math.abs(aside) / (image.width * reach) > Math.abs(upward) / (image.height * rise)) spot.addScaledVector(eyeRight, Math.sign(aside) * plate.geometry.parameters.width * grown * reach);
        else spot.addScaledVector(eyeUp, Math.sign(upward) * plate.geometry.parameters.height * grown * rise);
        station.group.worldToLocal(spot);
        station.group.worldToLocal(to);
        leaders.at.set(shown ? [spot.x, spot.y, spot.z, to.x, to.y, to.z] : [to.x, to.y, to.z, to.x, to.y, to.z], i * 6);
      });
      leaders.lines.geometry.attributes.position.needsUpdate = true;
    }
  };
}
