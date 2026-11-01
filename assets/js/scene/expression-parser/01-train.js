// ABOUTME: Act one's set for the Expression Parser Compiler, and the yard every act is built from: track, wagons and signals.
// ABOUTME: The expression a+b*c$ stands as one coupled train of six wagons that uncouple, the way the first program cuts the text.
//
// The film is a railway yard (owner's choice, 2026-10-29). Dijkstra named his 1961 expression parser the shunting yard algorithm
// after one; that algorithm is not this program's, so the yard pictures this program's stack, which it prints as its table, not
// Dijkstra's method. Each token is a wagon of its own kind, so the kinds read with every word covered: a name is a closed van, an
// operator is a container on a flat wagon, and the end mark is the brake van that ends every train.
import { THREE, clamp01, ease, edged, glow, lerp, motes, nameplate, painted, repeated, seeded } from "../kit.js";
import { mergeGeometries } from "../../../vendor/three/addons/utils/BufferGeometryUtils.js";

export const MONO = "'IBM Plex Mono', Consolas, monospace";
export const hex = (colour) => "#" + colour.getHexString();

// The expression and what the first program calls each piece of it when it prints its tokens: "int literal found", "Arithmetic
// operator" and "Sentinel". Its "int literal" is a 2024 misnomer for a name, so the wagons say what a reader would call it.
export const TOKENS = [
  { text: "a", kind: "name", type: "identifier" },
  { text: "+", kind: "operator", type: "operator" },
  { text: "b", kind: "name", type: "identifier" },
  { text: "*", kind: "operator", type: "operator" },
  { text: "c", kind: "name", type: "identifier" },
  { text: "$", kind: "end", type: "sentinel" }
];
export const LENGTH = { name: 9, operator: 9, end: 8, engine: 12 };
// The gap between coupled wagons: their coupler stubs, 0.7 long at each end, meet across it.
export const COUPLED = 1;
// Everything a wagon has sits at or above this height; the rails are at 0.55 and the sleepers end at 0.4. The traffic check measures
// a light running along the rails at 0.6 against every solid body, so nothing solid may reach down into that band.
export const WHEEL_FLOOR = 0.7;
const GAUGE = 4.4;
const RAIL_Y = 0.55;

const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const wheel = (x, z) => new THREE.CylinderGeometry(0.75, 0.75, 0.4, 14).rotateX(Math.PI / 2).translate(x, WHEEL_FLOOR + 0.75, z);

// The underframe every wagon stands on: two bogies of four wheels, the frame, and a coupler stub at each end.
function runningGear(length) {
  const parts = [box(length, 0.6, 5.6, 0, 2.4, 0)];
  for (const bx of [-length * 0.31, length * 0.31]) {
    parts.push(box(3.2, 1.0, 4.4, bx, 1.6, 0));
    for (const wx of [-0.9, 0.9]) for (const wz of [-2.4, 2.4]) parts.push(wheel(bx + wx, wz));
  }
  for (const side of [-1, 1]) parts.push(box(0.7, 0.35, 0.35, side * (length / 2 + 0.35), 2.4, 0));
  return parts;
}

// A wagon's lettering, painted once into one canvas: the side at the top, a big character and a small line under it (the token and its
// kind, or later a register and its instruction), and the roof's character alone in a square at the bottom left. One canvas, so the
// side and the roof are one mesh and one draw call: as two, the four sets came to 139 draw calls in the worst frame against 120.
const ROOF_PX = 256;
const letterings = new Map();
function lettering(main, sub, colour, aspect) {
  const key = `${main}|${sub}|${colour}|${aspect.toFixed(2)}`;
  if (!letterings.has(key)) {
    const w = 512, h = Math.round(512 / aspect);
    letterings.set(key, painted(w, h + ROOF_PX, (g) => {
      g.clearRect(0, 0, w, h + ROOF_PX);
      g.fillStyle = colour;
      g.textAlign = "center";
      g.textBaseline = "middle";
      const big = Math.round(h * (main.length > 3 ? 0.4 : main.length > 2 ? 0.5 : 0.56));
      g.font = `600 ${big}px ${MONO}`;
      g.fillText(main, w / 2, sub ? h * 0.38 : h / 2);
      if (sub) {
        // As large as the side allows: a long word is set smaller until it fits.
        let size = Math.round(h * 0.24);
        g.font = `600 ${size}px ${MONO}`;
        while (g.measureText(sub).width > w * 0.94 && size > 10) g.font = `600 ${(size -= 2)}px ${MONO}`;
        g.fillText(sub, w / 2, h * 0.8);
      }
      g.font = `600 ${main.length > 2 ? 104 : 168}px ${MONO}`;
      g.fillText(main, ROOF_PX / 2, h + ROOF_PX / 2 + 8);
    }));
  }
  return letterings.get(key);
}

// Where a wagon's body hangs its name from: the middle of the body, not the foot of the wagon. The engine drops a name whose anchor is
// hidden behind something, and an anchor at rail height sat among the sleepers.
const HUB_Y = 5;

// One wagon as one model: running gear, body and an operator's container in one mesh, their edges in one set of lines, and the side
// and roof lettering in one more. The node is what a set adds as its own child, so the body clash check compares wagon with wagon; hub
// is the point inside the body its name hangs from, and everything the wagon draws hangs inside hub.
export function wagon(kind, main, sub, palette, accent) {
  const node = new THREE.Group();
  const hub = new THREE.Group();
  hub.position.y = HUB_Y;
  node.add(hub);
  const inner = new THREE.Group();
  inner.position.y = -HUB_Y;
  hub.add(inner);
  const length = LENGTH[kind];
  const parts = runningGear(length);
  let label;
  const ink = kind === "operator" ? palette.face : palette.ink;
  if (kind === "name") {
    parts.push(box(length - 0.6, 6, 5.4, 0, 5.7, 0), box(length - 0.2, 0.5, 5.9, 0, 8.95, 0));
    label = { w: length - 1.2, h: 5.4, x: 0, y: 5.7, z: 2.7 };
  } else if (kind === "operator") {
    parts.push(box(length, 0.5, 5.6, 0, 2.95, 0));
    label = { w: 6, h: 5.2, x: 0, y: 6, z: 2.5 };
  } else if (kind === "end") {
    // The brake van: a cabin at one end, an open platform with its rail posts at the other, a roof over both and the lookout on top.
    parts.push(box(5, 5.6, 5.4, -1.3, 5.5, 0), box(length, 0.5, 5.9, 0, 8.55, 0), box(2.4, 1.4, 6.3, -1.6, 9.5, 0));
    for (const pz of [-2.5, 2.5]) parts.push(box(0.35, 5.6, 0.35, 3.6, 5.5, pz));
    label = { w: 4.6, h: 5, x: -1.3, y: 5.5, z: 2.7 };
  } else {
    // The engine: a long bonnet, the cab at the back, and a buffer beam at the front.
    parts.push(box(7.4, 4.6, 4.6, 1.6, 5, 0), box(4, 6.4, 5.4, -4, 5.9, 0), box(4.6, 0.5, 5.9, -4, 9.35, 0));
    label = { w: 6.8, h: 3.8, x: 1.6, y: 5, z: 2.3 };
  }
  const frame = mergeGeometries(parts, false);
  // An operator's container is filled with the room's colour, so the operators carry it as they did on the page's other sets: a
  // second group of the same mesh, with its own material.
  const container = kind === "operator" ? box(6.4, 5.6, 5, 0, 6, 0) : null;
  const geometry = container ? mergeGeometries([frame, container], true) : frame;
  const faces = [new THREE.MeshBasicMaterial({ color: palette.face.clone() })];
  if (container) faces.push(new THREE.MeshBasicMaterial({ color: accent.clone() }));
  const body = new THREE.Mesh(geometry, container ? faces : faces[0]);
  inner.add(body);
  // The edges, lit in the accent on the frame and in ink on the container, in one buffer.
  const edgeParts = [[frame, accent], ...(container ? [[container, palette.ink]] : [])].map(([source, colour]) => {
    const edges = new THREE.EdgesGeometry(source, 12);
    const colours = new Float32Array(edges.attributes.position.count * 3);
    for (let i = 0; i < colours.length; i += 3) colours.set([colour.r, colour.g, colour.b], i);
    edges.setAttribute("color", new THREE.BufferAttribute(colours, 3));
    return edges;
  });
  const lines = new THREE.LineSegments(
    edgeParts.length > 1 ? mergeGeometries(edgeParts, false) : edgeParts[0],
    new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75 })
  );
  inner.add(lines);
  const materials = faces.map((material) => ({ material, base: material.color.clone() }));

  // The lettering: the side's quad, a quarter unit off the side (outside the depth buffer's reach of the face at the reading
  // distance), and the roof's quad lying on the roof. The roof's corners are rewritten by square().
  const aspect = label.w / label.h;
  const sideRows = Math.round(512 / aspect);
  const rows = sideRows + ROOF_PX;
  const roof = { name: [Math.min(length - 1.4, 4.6), 0, 9.2], operator: [4.4, 0, 8.8], end: [3.6, 2, 8.8], engine: [0, 0, 0] }[kind];
  const positions = new Float32Array(8 * 3);
  const sx = [label.x - label.w / 2, label.x + label.w / 2], sy = [label.y - label.h / 2, label.y + label.h / 2], sz = label.z + 0.25;
  positions.set([sx[0], sy[0], sz, sx[1], sy[0], sz, sx[1], sy[1], sz, sx[0], sy[1], sz]);
  const sideBottom = 1 - sideRows / rows, roofTop = ROOF_PX / rows;
  const uvs = new Float32Array([0, sideBottom, 1, sideBottom, 1, 1, 0, 1, 0, 0, 0.5, 0, 0.5, roofTop, 0, roofTop]);
  const letterGeometry = new THREE.BufferGeometry();
  letterGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  letterGeometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  letterGeometry.setIndex(kind === "engine" ? [0, 1, 2, 0, 2, 3] : [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  const letters = new THREE.Mesh(
    letterGeometry,
    new THREE.MeshBasicMaterial({ map: lettering(main, sub, hex(ink), aspect), transparent: true, depthWrite: false })
  );
  inner.add(letters);

  let shown = `${main}|${sub}`;
  const car = {
    node,
    hub,
    length,
    kind,
    paint(nextMain, nextSub) {
      const key = `${nextMain}|${nextSub}`;
      if (key === shown) return;
      shown = key;
      letters.material.map = lettering(nextMain, nextSub, hex(ink), aspect);
    },
    // Lays the roof's character flat and turns it against the wagon's own heading, so its top points away from the reader, the way
    // the camera looks, and it reads upright on a wagon standing at any angle.
    square() {
      const a = -node.rotation.y, r = roof[0] / 2;
      const right = [Math.cos(a) * r, -Math.sin(a) * r], up = [-Math.sin(a) * r, -Math.cos(a) * r];
      const y = roof[2] + 0.25;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j], k) => {
        positions.set([roof[1] + i * right[0] + j * up[0], y, i * right[1] + j * up[1]], (4 + k) * 3);
      });
      letterGeometry.attributes.position.needsUpdate = true;
      letterGeometry.computeBoundingSphere();
    },
    // Ruled out: every colour drawn toward the room's deepest tone, the words left readable.
    dim(k) {
      for (const { material, base } of materials) material.color.copy(base).lerp(palette.deep, k * 0.6);
      lines.material.opacity = 0.75 * (1 - 0.6 * k);
      letters.material.opacity = 1 - 0.35 * k;
    }
  };
  car.square();
  return car;
}

// A camera tour for a yard that has to be seen from above: the camera stands in front of and above a point in the set's own units,
// looking down at view.pitch, and closes in through the hold from view.lean[0] to view.lean[1] times view.distance, so the yard grows
// while it is read and the flight out leaves from close to it rather than from across the room. Held at one distance, the sets were
// watched rather than arrived at, and the flights out of them crossed near empty frames (critic round 1, 2026-10-29). The point looked at sits left of the yard's middle by
// view.across of half the frame's width, so the yard lands in the right of the frame beside the act's words. mod() hands the engine
// the tour's distance less the docking gap, so the set is parked where the tour's first frame sees it, as the home lab's act three
// does.
export function signalBox(view, scale) {
  const pose = { position: new THREE.Vector3(), look: new THREE.Vector3(), fov: view.fov };
  const half = (distance) => distance * Math.tan((view.fov * Math.PI) / 360) * 1.6;
  return {
    camera(p) {
      // Two values close in evenly through the hold; three close in to the middle one by view.leanAt of the hold, then on to the
      // last, so a set can be read at one size and then be arrived at.
      const lean = view.lean || [1.06, 1];
      const at = view.leanAt || 0.7;
      const k = clamp01(p);
      const factor = lean.length > 2
        ? (k < at ? lerp(lean[0], lean[1], ease(k / at)) : lerp(lean[1], lean[2], ease((k - at) / (1 - at))))
        : lerp(lean[0], lean[1], ease(k));
      const distance = view.distance * factor;
      const lookX = view.at[0] - view.across * half(distance);
      pose.look.set(lookX, view.at[1], view.at[2]);
      pose.position.set(lookX, view.at[1] + distance * Math.sin(view.pitch), view.at[2] + distance * Math.cos(view.pitch));
      return pose;
    },
    mod: () => ({ dx: 0, dy: 0, dz: (view.at[2] + view.distance * (view.lean || [1.06])[0] * Math.cos(view.pitch)) * scale - 78, df: 0 })
  };
}

// A light that runs along the rails on the clock, the way a lit route runs on a signal box's diagram: it is the yard's motion while
// the reader is stopped, and each act gives it a meaning. It runs at 0.6, above the sleepers and under every wagon's wheels, so it
// never passes through a solid body (checkFilmTrafficPaths).
export function railLight(group, palette, accent) {
  const bead = glow(accent, 3.4, 0);
  if (palette.lightRoom) bead.material.blending = THREE.NormalBlending;
  group.add(bead);
  const spot = new THREE.Vector3();
  return {
    // Runs from s = from to s = to along the path every period seconds, at the given strength from 0 to 1.
    run(t, path, from, to, period, strength = 1) {
      const k = (t / period) % 1;
      path.at(lerp(from, to, k), spot);
      bead.position.set(spot.x, 0.6, spot.z);
      bead.material.opacity = Math.sin(Math.PI * k) * 0.95 * strength;
      bead.visible = strength > 0.01;
    }
  };
}

// Every yard is laid turned into the distance by this much, its right end toward the reader. Laid square across the frame, a train
// seen from the side is a strip nine times longer than it is tall, and the wagons were too small to read. The turn is applied to the
// track's points and to everything placed by plan(), not to the set's group, so each wagon stays its own child of the set and the
// set itself still faces the reader.
export const YARD_TURN = -0.4;
export function plan(x, z, y = 0, turn = YARD_TURN) {
  return new THREE.Vector3(x * Math.cos(turn) + z * Math.sin(turn), y, -x * Math.sin(turn) + z * Math.cos(turn));
}

// A run of track through a list of [x, z] points, laid on the yard's turn and measured along its length. at(s) places something at s units along it; the
// angle it returns is the track's direction folded to face the reader, so a wagon backing along it still shows its painted side.
export function railPath(points, turn = YARD_TURN) {
  const pts = points.map(([x, z]) => plan(x, z, 0, turn));
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const length = cum[cum.length - 1];
  return {
    points: pts,
    length,
    at(s, out = new THREE.Vector3()) {
      const d = Math.min(Math.max(s, 0), length);
      let i = 1;
      while (i < cum.length - 1 && cum[i] < d) i++;
      const span = cum[i] - cum[i - 1] || 1;
      out.lerpVectors(pts[i - 1], pts[i], (d - cum[i - 1]) / span);
      let angle = Math.atan2(-(pts[i].z - pts[i - 1].z), pts[i].x - pts[i - 1].x);
      if (angle > Math.PI / 2) angle -= Math.PI;
      if (angle <= -Math.PI / 2) angle += Math.PI;
      return { position: out, angle };
    }
  };
}

// A quadratic bend from one point to another, as [x, z] points, for railPath.
export function bend(from, control, to, steps = 16) {
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    const a = (1 - k) * (1 - k), b = 2 * k * (1 - k), c = k * k;
    out.push([a * from[0] + b * control[0] + c * to[0], a * from[1] + b * control[1] + c * to[1]]);
  }
  return out;
}

// Rails and sleepers along every path given. The rails are lines, the sleepers one instanced draw.
export function track(paths, palette, accent) {
  const group = new THREE.Group();
  const rails = [];
  const sleepers = [];
  const spot = new THREE.Vector3();
  for (const path of paths) {
    const step = 1.2;
    let last = null;
    for (let s = 0; s <= path.length + 0.001; s += step) {
      const { position, angle } = path.at(s, spot);
      const nx = Math.sin(angle) * GAUGE / 2, nz = Math.cos(angle) * GAUGE / 2;
      const now = [position.x + nx, position.z + nz, position.x - nx, position.z - nz];
      if (last) rails.push(last[0], RAIL_Y, last[1], now[0], RAIL_Y, now[1], last[2], RAIL_Y, last[3], now[2], RAIL_Y, now[3]);
      last = now;
    }
    for (let s = 1; s < path.length; s += 2.4) {
      const { position, angle } = path.at(s, spot);
      sleepers.push([position.x, 0.2, position.z, 0, angle, 0]);
    }
  }
  const railGeometry = new THREE.BufferGeometry();
  railGeometry.setAttribute("position", new THREE.Float32BufferAttribute(rails, 3));
  group.add(new THREE.LineSegments(railGeometry, new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.85 })));
  group.add(repeated(new THREE.BoxGeometry(1.1, 0.4, 6.4), sleepers, palette.face.clone().lerp(palette.deep, 0.4), palette.ink, 0.18));
  return group;
}

// A semaphore signal: a post with an arm. The arm level means stop; raised means the line is clear. Position, not colour, carries
// it, so the set keeps its one accent.
export function semaphore(palette, accent) {
  const node = new THREE.Group();
  const post = edged(new THREE.BoxGeometry(0.7, 15, 0.7).translate(0, 7.5, 0), palette.face.clone(), accent, 0.6);
  node.add(post);
  const pivot = new THREE.Group();
  pivot.position.set(0.35, 13.6, 0.6);
  node.add(pivot);
  const arm = edged(new THREE.BoxGeometry(6, 1.2, 0.3).translate(3, 0, 0), accent.clone(), palette.ink, 0.6);
  pivot.add(arm);
  return {
    node,
    // 0 is stop, 1 is clear.
    set(clear) { pivot.rotation.z = clear * 0.75; }
  };
}

// A lineside board: a panel w by h on two posts, its face lift above the ground and flush with z = 0, as one mesh and one set of
// edges. The painted face is the set's to add.
export function board(w, h, lift, palette, accent) {
  const parts = [box(w + 1.2, h + 1.2, 2, 0, lift + h / 2, -1.05)];
  for (const px of [-w / 2 + 3, w / 2 - 3]) parts.push(box(0.8, lift, 0.8, px, lift / 2, -1.2));
  return edged(mergeGeometries(parts, false), palette.face.clone(), accent, 0.7);
}

// Places a wagon on a path at s, its centre on the track.
export function seat(car, path, s) {
  const { position, angle } = path.at(s);
  car.node.position.set(position.x, 0, position.z);
  car.node.rotation.y = angle;
  car.square();
}

export function air(group, accent, palette, spread, seed) {
  const random = seeded(seed);
  const dust = [];
  for (let i = 0; i < 380; i++) dust.push((random() - 0.5) * spread, -20 + random() * 90, (random() - 0.5) * 200);
  const points = motes(dust, accent, 1.2, palette.lightRoom ? 0.3 : 0.38);
  points.userData.ambient = true;
  group.add(points);
  // Dust only, no glow behind the yard: a yard is spread out, so the glow filled most of the frame the act lands on and outweighed
  // the wagons in it (audit-landing-weight, 1.4 to 1.8 times against a floor of 2).
  return points;
}

// Lays a row of wagons end to end with the given gap, centred on x = centre: their centres, left to right.
export function row(cars, gap, centre = 0) {
  const total = cars.reduce((sum, car) => sum + car.length, 0) + gap * (cars.length - 1);
  let x = centre - total / 2;
  return cars.map((car) => {
    const at = x + car.length / 2;
    x += car.length + gap;
    return at;
  });
}

// Act one's camera: low enough to read the wagons' sides, closing in while the title is read so the train grows and the lower right
// of the frame fills. At the engine's own resting distance the train was a strip in the middle right (critic round 1).
const TRAIN_SCALE = 1.05;
// Closes in to 0.9 while the title is read (at 0.84 the brake van reached the act rail at the frame's right edge by 30% of the act),
// then, once the opening words are scrolling away, on to 0.68, so the reader arrives at the train before the flight to act two.
// Arriving earlier, at 55% of the act, put the train under the opening paragraph; held at 0.9 to the end, the flight left from across
// the room and the train slid off the frame's edge (audit-set-approach, 2.53 at 72%; critic rounds 1 and 2).
const TRAIN_VIEW = { at: [6, 6, 0], distance: 175, lean: [1, 0.9, 0.68], leanAt: 0.9, pitch: 0.45, fov: 40, across: 0.5 };

export function buildTrain(palette) {
  const group = new THREE.Group();
  const accent = palette.accents[0];

  // Only a little longer than the train: the track's near end, reaching toward the camera, swung out past the frame's right edge as
  // the camera flew on (audit-set-approach, 1.08 of the way to the edge).
  const line = railPath([[-40, 0], [40, 0]]);
  group.add(track([line], palette, accent));
  const cars = TOKENS.map((token) => wagon(token.kind, token.text, token.type, palette, accent));
  // Coupled, the six stand as one train; cut, each stands alone with room between.
  const coupled = row(cars, COUPLED);
  const cut = row(cars, 4);
  cars.forEach((car, i) => {
    // Built where it ends up, so the engine weighs the set as the reader will see it for most of the act.
    seat(car, line, cut[i] + 40);
    group.add(car.node);
  });
  // The brake van's tail lamp.
  const lamp = glow(accent, 3, 0.9);
  if (palette.lightRoom) lamp.material.blending = THREE.NormalBlending;
  lamp.position.set(4.7, -1, 2.6);
  lamp.userData.ambient = true;
  cars[5].hub.add(lamp);

  // ——— the words ———
  const tokenPlate = nameplate("The tokens", "a+b*c$, cut into six", accent, palette.deep, 40, true);
  tokenPlate.userData.primary = true;
  tokenPlate.position.copy(plan(-14, 0, 18));
  group.add(tokenPlate);
  // One line: as "$" over "the end mark", the plate's middle was mostly bare ground around one character, and in Light mode it read
  // 4.1 to 4.3:1.
  const endPlate = nameplate("$, the end mark", "", accent, palette.deep, 34, true);
  // Above the brake van in open air and toward the train, hung from the middle of its body so it moves with what it names. Under it,
  // on the ground, the lit rails and the scan light showed through its ground (4.06:1 against the 4.5:1 floor); straight over it, its
  // right half reached the act rail at the frame's edge (3.86:1); just over the roof, the wagons' lit edges showed through the faded
  // ends of its ground under a long second line (4.34:1).
  endPlate.position.set(-8, 19, 0);
  cars[5].hub.add(endPlate);

  const dust = air(group, accent, palette, 220, 23);
  // The first program reading the line: a light runs along the rails under the train, left to right, over and over.
  const scan = railLight(group, palette, accent);

  group.rotation.y = -0.2;
  group.scale.setScalar(TRAIN_SCALE);
  const view = signalBox(TRAIN_VIEW, TRAIN_SCALE);

  return {
    group,
    // The whole train is the subject: the reader should see every wagon of it.
    contained: true,
    aimFollow: 0.35,
    // Longer than the engine's usual share: the arrival at the train comes after the opening words have begun to leave, and the
    // flight to act two, which crosses open air between the two raised views, is a shorter stretch of the scroll.
    hold: 0.75,
    camera: view.camera,
    update(t, p) {
      scan.run(t, line, 0, line.length, 3.2);
      // The train uncouples while the title is read: one line of text becomes six pieces.
      const k = ease(clamp01((p - 0.04) / 0.26));
      cars.forEach((car, i) => seat(car, line, lerp(coupled[i], cut[i], k) + 40));
      // The end mark's name hangs from the brake van but stays square to the reader, not turned with the track.
      endPlate.rotation.y = -cars[5].node.rotation.y;
      dust.rotation.y = t * 0.02;
      lamp.material.opacity = 0.65 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2.2));
      tokenPlate.material.opacity = 0.95;
      // At full strength: at 0.95 the tail lamp's glow came through its ground and took it to 3.76:1 against the 4.5:1 floor.
      endPlate.material.opacity = ease(clamp01((k - 0.7) * 4)) > 0.99 ? 1 : 0;
    },
    mod: view.mod
  };
}
