// ABOUTME: The primitives every chapter set is built from: edged solids, halos, motes, painted panels.
// ABOUTME: Unlit throughout, so a set is defined by its silhouette and its edges rather than by a lighting rig.
import * as THREE from "../../vendor/three/three.module.min.js";

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, k) => a + (b - a) * k;
// Smoothstep. Every ease in this engine is this one, so nothing in a set can drift out of
// step with the camera move it is timed against.
export const ease = (k) => k * k * (3 - 2 * k);

// A seeded generator, so a set looks the same on every load and a screenshot taken twice is
// the same screenshot. Math.random would make every perceptual diff meaningless.
export function seeded(seed) {
  let s = (seed * 2654435761) >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Where the light comes from in a set that is drawn lit, in world space: over the reader's right shoulder. The sets are seen from their
// left, so a face turned to the reader is lit, the side it shows beside it is in shade, and a box reads as a box before its lines are
// looked at. Here and not in lit.js, because a set paints some of its own shadows and they have to fall the same way.
export const LIGHT_FROM = new THREE.Vector3(0.42, 0.66, 0.62).normalize();

// One shared soft dot, reused by every halo and every mote field on the page. Built once
// because a 128px canvas per sprite is a texture upload per sprite.
let haloTexture = null;
function halo() {
  if (haloTexture) return haloTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.3, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  haloTexture = new THREE.CanvasTexture(c);
  return haloTexture;
}

// Which layer a piece of transparent matter belongs to.
//
// Three.js draws the transparent pass back to front by distance to the camera, and consults
// renderOrder before distance. Two transparent things at similar depths therefore swap over as
// the camera moves unless something says which is in front, and the owner watched that happen:
// "some beads go THROUGH the servers, some float in front, inconsistently". Distance is the
// camera's opinion. These are the set's.
//
// Bodies are deliberately not in here. A lit wireframe sits on an opaque face that occludes
// what is behind it through the depth test, so its layering is already decided and taking its
// depth writes away would change how every set looks rather than how its traffic sorts.
export const LAYER = {
  path: 1,     // cables, conduit, the line a flow runs along
  traffic: 2,  // beads and swarms, the matter moving along a path
  glow: 3,     // halos, which sit in front of the thing they light
  plate: 4     // nameplates, which are in front of anything
};

// Adds something to a material's shader after whatever is there already: a set may patch its own material, as a keyboard whose key
// edges go down with their keys does, and the engine and the lit drawing add to the same ones. The compiled program is keyed on
// all of them, so none replaces another.
export function addToShader(material, name, add) {
  const earlier = material.userData.ownShader ? material.onBeforeCompile : null;
  const earlierName = earlier ? material.customProgramCacheKey() : "";
  material.onBeforeCompile = (shader, renderer) => {
    if (earlier) earlier.call(material, shader, renderer);
    add(shader);
  };
  material.customProgramCacheKey = () => earlierName + name;
  material.userData.ownShader = true;
  material.needsUpdate = true;
}

export function solid(geometry, color, opacity) {
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color,
    transparent: opacity !== undefined,
    opacity: opacity === undefined ? 1 : opacity
  }));
}

// EdgesGeometry at a 12 degree threshold keeps the outline and the real creases and drops the
// triangulation seams, which is the difference between a drawn object and a mesh of triangles.
export function wire(geometry, color, opacity) {
  return new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, 12),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: opacity === undefined ? 0.9 : opacity })
  );
}

// A dark face with a lit edge. Everything with a body on this page is one of these: it reads
// as a machined object at any distance and costs two draw calls.
export function edged(geometry, faceColor, lineColor, lineOpacity) {
  const mesh = solid(geometry, faceColor);
  mesh.add(wire(geometry, lineColor, lineOpacity));
  return mesh;
}

export function edgedBox(w, h, d, faceColor, lineColor, lineOpacity) {
  return edged(new THREE.BoxGeometry(w, h, d), faceColor, lineColor, lineOpacity);
}

export function glow(color, size, opacity) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: halo(),
    color,
    transparent: true,
    opacity: opacity === undefined ? 0.9 : opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  sprite.scale.set(size, size, 1);
  sprite.renderOrder = LAYER.glow;
  return sprite;
}

export function motes(positions, color, size, opacity) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    color,
    size,
    map: halo(),
    transparent: true,
    opacity: opacity === undefined ? 0.8 : opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  points.renderOrder = LAYER.traffic;
  return points;
}

// Text and diagrams are painted into a canvas at load and uploaded once. It is the only way
// to get real type into a WebGL scene without shipping a font atlas or a mesh per glyph.
export function painted(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

export function panel(texture, worldWidth, worldHeight, opacity) {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(worldWidth, worldHeight),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: opacity === undefined ? 1 : opacity,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
}

// Many copies of one shape as two draw calls instead of two per copy: an InstancedMesh for
// the bodies and a single LineSegments holding every copy's edges, baked into one buffer.
//
// A placement is [x, y, z, rotX, rotY, rotZ, scaleX, scaleY, scaleZ]; everything after the
// position is optional, and a single scale value applies to all three axes.
// Eleven heatsink fins and twelve endpoint machines were sixty-six draw calls between them,
// which was a third of the worst frame on the page.
export function repeated(geometry, placements, faceColor, lineColor, lineOpacity) {
  const group = new THREE.Group();

  const bodies = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ color: faceColor }), placements.length);
  const slot = new THREE.Object3D();
  placements.forEach((at, i) => {
    slot.position.set(at[0], at[1], at[2]);
    slot.rotation.set(at[3] || 0, at[4] || 0, at[5] || 0);
    // Per-copy scale, so one call can carry parts of genuinely different proportions. Seven
    // connector housings of seven sizes were seven meshes and fourteen draw calls before this;
    // they are one shape at seven scales, and the draw calls it frees pay for shapes that are
    // actually different.
    const scale = at[6] === undefined ? 1 : at[6];
    slot.scale.set(scale, at[7] === undefined ? scale : at[7], at[8] === undefined ? scale : at[8]);
    slot.updateMatrix();
    bodies.setMatrixAt(i, slot.matrix);
  });
  bodies.instanceMatrix.needsUpdate = true;
  group.add(bodies);

  const edgeSource = new THREE.EdgesGeometry(geometry, 12).attributes.position;
  const points = new Float32Array(edgeSource.count * 3 * placements.length);
  const vertex = new THREE.Vector3();
  let write = 0;
  placements.forEach((at, i) => {
    bodies.getMatrixAt(i, slot.matrix);
    for (let v = 0; v < edgeSource.count; v++) {
      vertex.fromBufferAttribute(edgeSource, v).applyMatrix4(slot.matrix);
      points[write++] = vertex.x;
      points[write++] = vertex.y;
      points[write++] = vertex.z;
    }
  });
  const lines = new THREE.BufferGeometry();
  lines.setAttribute("position", new THREE.BufferAttribute(points, 3));
  group.add(new THREE.LineSegments(lines, new THREE.LineBasicMaterial({
    color: lineColor,
    transparent: true,
    opacity: lineOpacity === undefined ? 0.9 : lineOpacity
  })));

  return group;
}

// One object made of many parts, as two draw calls however many it has: every part's faces in one mesh and every part's edges in one
// line buffer. For a machine, where `repeated` is for many copies of one shape.
//
//   shape  a geometry, built about its own middle
//   at     [x, y, z] of that middle
//   turn   [x, y, z] in radians, optional
//   tone   the colour of the part's faces
//   edge   how strongly its edges show, from 0, which draws none, to 1, the line colour. Between them the line sinks into the face,
//          which is what keeps a row of fins from being louder than the machine it is on.
export function assembled(parts, lineColour, lineOpacity) {
  const faces = { at: [], colour: [] };
  const lines = { at: [], colour: [] };
  const edgesOf = new Map();
  const slot = new THREE.Object3D();
  const point = new THREE.Vector3();
  const mixed = new THREE.Color();
  const pour = (into, from, colour) => {
    for (let v = 0; v < from.count; v++) {
      point.fromBufferAttribute(from, v).applyMatrix4(slot.matrix);
      into.at.push(point.x, point.y, point.z);
      into.colour.push(colour.r, colour.g, colour.b);
    }
  };
  for (const { shape, at, turn, tone, edge = 1 } of parts) {
    slot.position.set(...at);
    slot.rotation.set(...(turn || [0, 0, 0]));
    slot.updateMatrix();
    pour(faces, (shape.index ? shape.toNonIndexed() : shape).attributes.position, tone);
    if (edge === 0) continue;
    if (!edgesOf.has(shape)) edgesOf.set(shape, new THREE.EdgesGeometry(shape, 12).attributes.position);
    pour(lines, edgesOf.get(shape), mixed.copy(tone).lerp(lineColour, edge));
  }
  const built = ({ at, colour }) => new THREE.BufferGeometry()
    .setAttribute("position", new THREE.Float32BufferAttribute(at, 3))
    .setAttribute("color", new THREE.Float32BufferAttribute(colour, 3));
  const body = new THREE.Mesh(built(faces), new THREE.MeshBasicMaterial({ vertexColors: true }));
  if (lines.at.length > 0) {
    body.add(new THREE.LineSegments(built(lines), new THREE.LineBasicMaterial({
      vertexColors: true, transparent: true, opacity: lineOpacity === undefined ? 0.9 : lineOpacity
    })));
  }
  return body;
}

// Painted faces, as one draw call: each piece is part of one picture, laid a hair off the face it belongs to.
//
//   at, turn  where the middle of the piece goes, and how it is turned. A piece starts out upright and facing +z
//   size      [width, height] of the piece, or `shape`, a flat geometry to cut it from the picture with
//   from      [left, top, width, height] of the piece in the picture, in the picture's own dots
export function pasted(picture, pieces) {
  const { width, height } = picture.image;
  const at = [];
  const uv = [];
  const slot = new THREE.Object3D();
  const point = new THREE.Vector3();
  for (const { at: middle, turn, size, shape, from: [left, top, wide, tall] } of pieces) {
    const piece = shape || new THREE.PlaneGeometry(size[0], size[1]);
    piece.computeBoundingBox();
    const { min, max } = piece.boundingBox;
    slot.position.set(...middle);
    slot.rotation.set(...(turn || [0, 0, 0]));
    slot.updateMatrix();
    const flat = (piece.index ? piece.toNonIndexed() : piece).attributes.position;
    for (let v = 0; v < flat.count; v++) {
      point.fromBufferAttribute(flat, v);
      uv.push((left + ((point.x - min.x) / (max.x - min.x)) * wide) / width, 1 - (top + ((max.y - point.y) / (max.y - min.y)) * tall) / height);
      point.applyMatrix4(slot.matrix);
      at.push(point.x, point.y, point.z);
    }
  }
  const geometry = new THREE.BufferGeometry()
    .setAttribute("position", new THREE.Float32BufferAttribute(at, 3))
    .setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  // Pulled towards the camera by the depth test as well as laid off the face, so a set seen from far off does not flicker between the two.
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: picture, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
}

// A flat plate with rounded corners, lying down: across, thick, deep.
export function roundedPlate(across, thick, deep, radius) {
  const plate = new THREE.ExtrudeGeometry(roundedShape(across, deep, radius), { depth: thick, bevelEnabled: false, curveSegments: 10 });
  plate.rotateX(-Math.PI / 2);
  plate.translate(0, -thick / 2, 0);
  return plate;
}

export function roundedShape(across, tall, radius) {
  const [x, y] = [across / 2, tall / 2];
  return new THREE.Shape()
    .moveTo(-x + radius, -y).lineTo(x - radius, -y).absarc(x - radius, -y + radius, radius, -Math.PI / 2, 0)
    .lineTo(x, y - radius).absarc(x - radius, y - radius, radius, 0, Math.PI / 2)
    .lineTo(-x + radius, y).absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI)
    .lineTo(-x, -y + radius).absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5);
}

// A nameplate: the set's own words, painted into a canvas with a ground behind them.
//
// The ground is the part that matters. A label with no backing is legible against empty space
// and invisible against a dense wireframe, and a reviewer found exactly that: a caption that
// nothing was covering and nobody could read. Painting a soft dark pill behind the type means
// the label carries its own contrast wherever it ends up, instead of depending on what the
// camera happens to have put behind it.
//
// `fit`, optional and off by default: the plate is cut to its own ground instead of a 640 wide canvas, at the same size of type. A
// short label on the full canvas is a small dark ground in a wide transparent plate, and the room shows through around its words.
//
// `subPx`, optional, 30 by default: the size the second line is painted at against the title's 46. At 30 a plate whose title is
// drawn at the 12px floor has a second line of 8px; a page that needs that line readable without making the whole plate larger
// paints it bigger.
//
// `subStrength`, optional, 0.9 by default: how strongly the second line is painted on a dark ground, against the title's 1. A plate
// that is read small and far off can ask for the full 1.
export function nameplate(text, sub, accent, deep, worldWidth, fit, subPx = 30, subStrength = 0.9) {
  const measure = document.createElement("canvas").getContext("2d");
  measure.font = "600 46px Archivo, 'Segoe UI', sans-serif";
  const titleWidth = measure.measureText(text).width;
  measure.font = `400 ${subPx}px 'IBM Plex Mono', ui-monospace, monospace`;
  const subWidth = sub ? measure.measureText(sub).width : 0;
  const width = fit ? Math.min(640, Math.ceil(Math.max(titleWidth, subWidth) + 56)) : 640;
  const height = sub ? 150 : 104;
  const pale = deep.getHSL({ h: 0, s: 0, l: 0 }).l > 0.5;
  const texture = painted(width, height, (g, w, h) => {
    g.clearRect(0, 0, w, h);

    const boxWidth = Math.min(w - 8, Math.max(titleWidth, subWidth) + 48);
    const left = (w - boxWidth) / 2;

    const ground = g.createLinearGradient(left, 0, left + boxWidth, 0);
    // Darker than the page's own ground, not equal to it.
    //
    // Each act lifts its room's clear colour away from the background by up to 5% lightness, so
    // a plate painted in the background colour converges with the room it is standing in on the
    // brighter acts: measured at 3.12:1 for Filebeat and 3.22:1 for DDoS, against 7.76:1 for the
    // same plate style in the darkest act. Taking it below the darkest room puts the ink above
    // the floor everywhere instead of only where the room happens to help.
    const plate = deep.clone();
    plate.offsetHSL(0, 0, pale ? 0.1 : -0.06);
    const shade = "#" + plate.getHexString();
    // Fully opaque through the middle where the words are, so the plate is a ground rather than
    // a tint over whatever geometry the label happens to be in front of. At f0 the six per cent
    // showing through was enough to take a plate sitting on its own node's wireframe to 4.4:1,
    // and darkening the ground did not move that: the fault was what was visible through it,
    // not what colour it was.
    ground.addColorStop(0, shade + "00");
    ground.addColorStop(0.16, shade + "ff");
    ground.addColorStop(0.84, shade + "ff");
    ground.addColorStop(1, shade + "00");
    g.fillStyle = ground;
    g.fillRect(left, 6, boxWidth, h - 12);

    // A rule under the words rather than a box around them: a border would read as a badge.
    g.fillStyle = "#" + accent.getHexString();
    g.globalAlpha = 0.4;
    g.fillRect(left + 18, h - 12, boxWidth - 36, 2);
    g.globalAlpha = 1;

    // The words are ink, not accent. The accent is the hue the whole room is painted in, so a
    // name written in it is the same colour as everything behind it: measured at 2.92:1 for the
    // stream labels and 3.06:1 for the graph's, against plates in act one that reach 6.88:1
    // because their ground happens to be darker. The rule under the words keeps the accent,
    // which is where it reads as a colour rather than as camouflage.
    //
    // Taken from the ground rather than passed in, so it is right on every theme, the light
    // ones included: light ink on a pale plate is the same fault the other way round.
    g.fillStyle = pale ? "#0b0f14" : "#f2f7fb";

    g.textBaseline = "middle";
    g.textAlign = "center";
    g.font = "600 46px Archivo, 'Segoe UI', sans-serif";
    g.fillText(text, w / 2, sub ? 46 : h / 2 - 3);
    // On a pale ground the title is traced in its own ink as well, for the reason the second line is below: a title drawn about
    // 12px tall on screen measured 3.8 to 4.1:1 as filled type alone.
    if (pale) {
      g.lineWidth = 2.6;
      g.strokeStyle = g.fillStyle;
      g.strokeText(text, w / 2, sub ? 46 : h / 2 - 3);
    }
    if (sub) {
      // A little quieter than the title on a dark ground. At 0.78 the home lab's "Home PC" second line read 4.15:1 there. On a pale
      // ground the line is drawn at full strength, because any less and its thin strokes came out grey on screen.
      g.globalAlpha = pale ? 1 : subStrength;
      g.font = `400 ${subPx}px 'IBM Plex Mono', ui-monospace, monospace`;
      g.fillText(sub, w / 2, 81 + subPx / 2);
      // Thin dark strokes on a pale ground are lost when the plate is drawn small: the line measured 3:1 at full strength. Traced
      // in its own ink, the line is heavier without a second weight of the face, which not every page loads.
      if (pale) {
        g.lineWidth = 2.4;
        g.strokeStyle = g.fillStyle;
        g.strokeText(sub, w / 2, 81 + subPx / 2);
      }
      g.globalAlpha = 1;
    }
  });
  // Scaled with the canvas, so a fitted plate's type is the size the full canvas would have given it.
  const plateWidth = (worldWidth * width) / 640;
  const plate = panel(texture, plateWidth, (plateWidth * height) / width, 0);
  plate.renderOrder = LAYER.plate;
  // On the light themes two things greyed the dark ink, each by about the same amount, and the plate opts out of both. A painted
  // texture with no colour space is read as linear and brightened on output, which lifted the ink #0b0f14 to about 59,69,79; and
  // fog mixes toward the room's colour with distance, which on a pale room is toward white. Titles measured 1.9 to 2.8:1 in Light
  // mode (checkFilmLabelContrast, 2026-10-30). The dark themes keep both, because they were tuned by eye under them and pass:
  // setting the colour space on every painted texture took the default theme's "$" plate to 3.63:1.
  if (pale) {
    texture.colorSpace = THREE.SRGBColorSpace;
    plate.material.fog = false;
  }
  plate.userData.caption = text;
  plate.userData.sub = sub;
  // The title is painted at 46px into a canvas this many pixels tall, so the plate's height on
  // screen times this is the size of its type on screen. The engine hides a plate under the floor.
  plate.userData.typeShare = 46 / height;
  // Where the second line is painted, as shares of the plate: its width about the middle, and its top and bottom from the plate's
  // top. checkFilmLabelContrast reads that line on its own, because measured with the title it passes on the title's ink.
  if (sub) plate.userData.subBox = { width: subWidth / width, top: 81 / height, bottom: (81 + subPx) / height };
  return plate;
}

// A flock of small wireframe objects that tumble and drift on their own, in one draw call.
//
// Every set needs matter in the air around it or it reads as a model on a turntable, and the
// obvious way to get it, one mesh per object, costs one draw call each. Instead every object's
// edges are baked into a single buffer and the buffer is rewritten each frame from each
// object's own rotation and bob. Ten objects, one draw call, and they move independently.
//
// The shapes passed in are the point of it: this is where a set says what it is made of. A
// rack room has alert triangles and packets going past, a pipeline has log lines and pipe
// sections, and neither of them has a floating platonic solid in it.
export function drift(geometries, count, color, opacity, seed) {
  const random = seeded(seed || 3);
  const items = [];
  let total = 0;

  for (let i = 0; i < count; i++) {
    const source = new THREE.EdgesGeometry(geometries[i % geometries.length], 12).attributes.position;
    const base = new Float32Array(source.count * 3);
    for (let v = 0; v < source.count; v++) {
      base[v * 3] = source.getX(v);
      base[v * 3 + 1] = source.getY(v);
      base[v * 3 + 2] = source.getZ(v);
    }
    items.push({
      base,
      offset: total,
      // Biased to the set's own side of the frame rather than spread evenly around it.
      //
      // Spread evenly it reached 170 units either way, which on a frame whose left half is the
      // reading column meant a flock of lit quads behind every paragraph. It was the largest
      // remaining thing the scene put inside the words, above the sets themselves, and a
      // review had already called the flock louder than the board it surrounds.
      home: new THREE.Vector3(-34 + random() * 290, (random() - 0.5) * 210, (random() - 0.5) * 280),
      scale: 0.5 + random() * 1.1,
      spin: (random() - 0.5) * 0.5,
      tilt: random() * Math.PI,
      phase: random() * Math.PI * 2,
      sway: 2 + random() * 5
    });
    total += source.count;
  }

  const positions = new Float32Array(total * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const object = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({
    color, transparent: true, opacity: opacity === undefined ? 0.3 : opacity
  }));
  // Fixed once, generously. Recomputing it every frame walks every vertex a second time
  // purely so the frustum test can be exact, and the flock never leaves this radius.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 320);
  object.frustumCulled = false;

  const spot = new THREE.Object3D();
  const vertex = new THREE.Vector3();

  return {
    object,
    update(t) {
      for (const item of items) {
        spot.position.set(
          item.home.x,
          item.home.y + Math.sin(t * 0.3 + item.phase) * item.sway,
          item.home.z
        );
        spot.rotation.set(item.tilt + t * item.spin * 0.7, t * item.spin, item.tilt * 0.5);
        spot.scale.setScalar(item.scale);
        spot.updateMatrix();
        for (let v = 0; v < item.base.length; v += 3) {
          vertex.set(item.base[v], item.base[v + 1], item.base[v + 2]).applyMatrix4(spot.matrix);
          const at = (item.offset + v / 3) * 3;
          positions[at] = vertex.x;
          positions[at + 1] = vertex.y;
          positions[at + 2] = vertex.z;
        }
      }
      geometry.attributes.position.needsUpdate = true;
    }
  };
}

export { THREE };
