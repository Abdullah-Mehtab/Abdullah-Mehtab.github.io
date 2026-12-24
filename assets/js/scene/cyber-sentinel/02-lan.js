// ABOUTME: Act II's set: a rack room nobody is watching, and the moment agents start reporting.
// ABOUTME: The seven streams are the seven attack classes Cyber Sentinel's own rules actually name.
//
// The act is about the gap between having machines and having visibility. So the set opens with
// traffic crossing a room that never reacts, and closes with every rack reporting into a manager
// that stops it. Nothing is invented: the seven labels are the detection classes in the
// project's Wazuh and Suricata rules.
//
// The machines are racks rather than monitors. Twelve flat screens floating at eye height read
// as a node diagram of a network; cabinets with rack units in them read as a room, and the room
// is the point: this kind of monitoring is usually assumed to need one.
import { LAYER, THREE, clamp01, ease, edged, glow, motes, nameplate, painted, repeated, seeded } from "../kit.js";
import { fadesFarOff } from "./far-off.js";
import { managerBody, managerFrame } from "./manager.js";

const THREATS = [
  "aggressive scan",
  "DDoS",
  "brute force",
  "SQL injection",
  "Shellshock",
  "Meterpreter",
  "system intrusion"
];

const RACK_W = 21;
const RACK_H = 74;
const RACK_D = 28;
// How high a reporting line runs on its way across the room. Above the top of a cabinet by
// enough that the line, and the bead riding it, clear every cabinet between the one reporting
// and the manager.
const ABOVE_ROW = RACK_H / 2 + 22;
const UNITS = 15;

// The front of a cabinet: fifteen units of different kinds between two rails, painted in tones of the cabinet's own colour. One picture
// on every cabinet, in one draw call. It is only the drawing of a front: how light or dark it is comes from the set's light.
const FRONT_W = RACK_W - 1.4;
const FRONT_H = RACK_H - 1.4;
// How much of the act the camera spends in the room before it flies to the machines. The act's height is in the page's own stylesheet.
const HOLD = 0.669;

function rackFrontTexture(palette) {
  const { face, lightRoom } = palette;
  const tone = (amount) => "#" + face.clone().offsetHSL(0, 0, lightRoom ? -amount : amount).getHexString();
  const texture = painted(320, 1184, (g, w, h) => {
    g.fillStyle = tone(-0.03);
    g.fillRect(0, 0, w, h);
    // The rails either side, with the holes units are screwed to.
    g.fillStyle = tone(0.05);
    g.fillRect(0, 0, 16, h);
    g.fillRect(w - 16, 0, 16, h);
    g.fillStyle = tone(-0.05);
    for (let y = 12; y < h; y += 26) {
      g.fillRect(6, y, 4, 7);
      g.fillRect(w - 10, y, 4, 7);
    }
    const unit = h / UNITS;
    const kinds = ["drives", "vents", "drives", "ports", "blank", "drives", "vents", "drives", "drives", "ports", "vents", "drives", "blank", "drives", "vents"];
    kinds.forEach((kind, u) => {
      const top = u * unit + 3;
      const tall = unit - 6;
      const left = 22;
      const wide = w - 44;
      g.fillStyle = tone(0.045);
      g.fillRect(left, top, wide, tall);
      // Lit along its upper edge and dark under its lower one, so each unit stands a little proud of the next.
      g.fillStyle = tone(0.14);
      g.fillRect(left, top, wide, 2.5);
      g.fillStyle = tone(-0.05);
      g.fillRect(left, top + tall - 2, wide, 5);
      const inner = wide - 46;
      if (kind === "drives") {
        for (let d = 0; d < 8; d++) {
          const x = left + 8 + d * (inner / 8);
          g.fillStyle = tone(0.0);
          g.fillRect(x, top + 10, inner / 8 - 4, tall - 20);
          g.fillStyle = tone(0.17);
          g.fillRect(x + 3, top + tall - 24, inner / 8 - 10, 5);
        }
      } else if (kind === "vents") {
        g.fillStyle = tone(-0.035);
        for (let row = 0; row < 4; row++) for (let c = 0; c < 17; c++) g.fillRect(left + 9 + c * (inner / 17), top + 13 + row * 13, inner / 17 - 4, 6);
      } else if (kind === "ports") {
        for (let row = 0; row < 2; row++) for (let c = 0; c < 12; c++) {
          g.fillStyle = tone(-0.05);
          g.fillRect(left + 9 + c * (inner / 12), top + 13 + row * 26, inner / 12 - 5, 18);
          g.fillStyle = tone(0.12);
          g.fillRect(left + 9 + c * (inner / 12), top + 13 + row * 26, inner / 12 - 5, 2);
        }
      } else {
        g.fillStyle = tone(0.09);
        g.fillRect(left + 10, top + tall / 2 - 3, inner - 10, 5);
      }
    });
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function buildLan(palette) {
  const group = new THREE.Group();
  // Turned toward the camera, which stands about 40 degrees to the left of this room while the act
  // is read. Square to the track, the racks and the manager showed their left sides and read as
  // pointing at the copy. Turned by 0.3 radians, which leaves it seen 19 degrees off its face. At
  // 0.6 the room was docked so far back that the racks lost about a third of their height; at
  // 0.35 the camera's walk into the room at 70% passed square in front of one rack face and the
  // frame carried almost no edges. Owner decision 2026-10-05, for this act alone.
  group.rotation.y = -0.3;
  const accent = palette.accents[1];
  const face = palette.face;
  // What the room itself is drawn in. The accent is kept for what the act is about: the attacks, the manager and what reports to it.
  const metal = palette.ink.clone().lerp(face, 0.42);
  const random = seeded(23);

  // ——— the racks ———
  // Two rows, the back one set deeper and offset, so the room has a floor plan rather than a
  // front elevation.
  //
  // Four to a row, not five in front. The fifth stood at x 86, spanning 75.5 to 96.5, and the
  // manager at 96 reaches 21 units either side of itself: the whole of that cabinet was inside
  // the manager from the moment it finished growing at 45% of the act, and the manager turns, so
  // it swept through the cabinet for the rest of the act. The owner saw it in a frame before any
  // tool did, because nothing here compared two bodies to each other. checkFilmBodyClash does now.
  //
  // The room gave way rather than the manager, and the other three ways were measured first.
  // Moving the manager right to 118 or 120 clears the cabinet and puts the act's own payoff hard
  // against the right frame edge, because dock() places this set by its own mass and a body that
  // size moving right moves the whole room left: measured, 13% of the screen sits dead at the
  // right at 70%, against a ceiling of 12. Moving it
  // forward to z 29 or beyond clears the cabinet in depth and parks it in the seven attack lanes,
  // which run at z 44 down to z 32 and are placed there deliberately to cross in front of its
  // face. Shrinking it enough to fit beside a cabinet at 96 is not possible: it would have to
  // halve.
  //
  // Eight cabinets instead of nine costs no draw call, since they are one instanced mesh, and the
  // reporting bundles size themselves from the row.
  const spots = [];
  for (let row = 0; row < 2; row++) {
    const count = 4;
    for (let i = 0; i < count; i++) spots.push([-18 + i * 26 + row * 13, 0, -6 - row * 46]);
  }
  group.add(repeated(new THREE.BoxGeometry(RACK_W, RACK_H, RACK_D), spots, face, metal, 0.75));

  const fronts = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(FRONT_W, FRONT_H),
    new THREE.MeshBasicMaterial({ map: rackFrontTexture(palette) }),
    spots.length
  );
  const placed = new THREE.Object3D();
  spots.forEach(([x, y, z], i) => {
    placed.position.set(x, y, z + RACK_D / 2 + 0.15);
    placed.updateMatrix();
    fronts.setMatrixAt(i, placed.matrix);
  });
  group.add(fronts);

  // Panel seams down the sides of each cabinet, all of them one line buffer.
  //
  // On the sides because the camera goes down an aisle. With detail on the fronts alone, the instant the
  // camera passed that plane, on its way between two cabinets, every cabinet around it was a
  // bare box and the frame measured 1.1% of its pixels on an edge against a floor of 3. The
  // camera was not inside anything. There was nothing to be inside of.
  //
  // The lines sit inside each cabinet's own footprint, so the room's extents and its mass do
  // not move, and neither does where dock() puts it. That is the whole reason this works where
  // taking a cabinet out or moving one did not.
  const slotPoints = [];
  for (const [x, y, z] of spots) {
    for (let u = 0; u < UNITS; u++) {
      const uy = y - RACK_H / 2 + 4 + u * ((RACK_H - 8) / UNITS);
      for (const side of [-1, 1]) {
        const sx = x + side * (RACK_W / 2 + 0.2);
        slotPoints.push(
          new THREE.Vector3(sx, uy, z - RACK_D / 2 + 2),
          new THREE.Vector3(sx, uy, z + RACK_D / 2 - 2)
        );
      }
    }
    // Uprights on the sides, not only the horizontal runs.
    //
    // A horizontal line on a wall the camera is flying along converges to the vanishing point and
    // stops being a line the moment the wall is edge on, which is exactly the frame this is for:
    // the aisle is 2.5 world units wide and the cabinets beside the lens are at a grazing angle.
    // Uprights stay separated across the frame at any angle, which is what makes a corridor read
    // as a corridor.
    for (const side of [-1, 1]) {
      const sx = x + side * (RACK_W / 2 + 0.2);
      for (let v = 0; v <= 5; v++) {
        const vz = z - RACK_D / 2 + 2 + v * ((RACK_D - 4) / 5);
        slotPoints.push(
          new THREE.Vector3(sx, y - RACK_H / 2 + 2, vz),
          new THREE.Vector3(sx, y + RACK_H / 2 - 2, vz)
        );
      }
    }
  }
  const slots = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(slotPoints),
    new THREE.LineBasicMaterial({ color: metal, transparent: true, opacity: 0.3 })
  );
  group.add(slots);

  // Units pulled forward out of the faces, at the heights they actually sit at, and in two
  // depths: a 1U switch is not a 2U server. More cabinets of the same shape is not more to
  // look at; different things in them is.
  const proud = [];
  const bays = [[8, 1], [-6, 2], [20, 1], [-20, 2], [-2, 1]];
  spots.forEach(([x, y, z], i) => {
    const [dy, units] = bays[i % bays.length];
    proud.push([x, y + dy, z + RACK_D / 2 + 1.4, 0, 0, 0, 1, units, 1]);
  });
  group.add(repeated(new THREE.BoxGeometry(RACK_W - 4, 3.2, 4.4), proud, face, metal, 0.8));
  const proudFront = new THREE.PlaneGeometry(RACK_W - 4.4, 2.9);
  const proudUv = proudFront.attributes.uv;
  for (let v = 0; v < 4; v++) proudUv.setXY(v, 0.07 + proudUv.getX(v) * 0.86, 1 - (1 - proudUv.getY(v)) / UNITS);
  const proudFronts = new THREE.InstancedMesh(proudFront, fronts.material, proud.length);
  proud.forEach(([x, y, z, , , , , units], i) => {
    placed.position.set(x, y, z + 2.3);
    placed.scale.set(1, units, 1);
    placed.updateMatrix();
    proudFronts.setMatrixAt(i, placed.matrix);
  });
  placed.scale.set(1, 1, 1);
  group.add(proudFronts);

  // Cable bundles looping out of the back of the front row and into the floor.
  const loomPoints = [];
  for (const [x, y, z] of spots.slice(0, 5)) {
    for (let c = 0; c < 3; c++) {
      const ox = x - RACK_W / 2 + 4 + c * 5;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(ox, y + 14 - c * 3, z - RACK_D / 2),
        new THREE.Vector3(ox + 6, y - 18, z - RACK_D - 10),
        new THREE.Vector3(ox + 2, y - RACK_H / 2, z - RACK_D - 2)
      );
      const along = curve.getPoints(10);
      for (let i = 0; i < along.length - 1; i++) loomPoints.push(along[i], along[i + 1]);
    }
  }
  const loom = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(loomPoints),
    new THREE.LineBasicMaterial({ color: metal, transparent: true, opacity: 0.28, depthWrite: false })
  );
  loom.renderOrder = LAYER.path;
  group.add(loom);

  // One light for every unit in every cabinet, dark while nothing is watching and up once the agents report: the whole act in one
  // small thing. Rejected: a lit strip the height of the cabinet, which is louder than the manager the act is about.
  const ledOff = face.clone().offsetHSL(0, 0, palette.lightRoom ? -0.12 : 0.1);
  const ledOn = accent.clone().multiplyScalar(palette.lightRoom ? 1 : 1.25);
  const leds = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial(), spots.length * UNITS);
  leds.userData.emits = true;
  const ledsOn = spots.map(() => 0);
  spots.forEach(([x, y, z], i) => {
    for (let u = 0; u < UNITS; u++) {
      placed.position.set(x + FRONT_W / 2 - 2.6, y - FRONT_H / 2 + (u + 0.5) * (FRONT_H / UNITS), z + RACK_D / 2 + 0.3);
      placed.updateMatrix();
      leds.setMatrixAt(i * UNITS + u, placed.matrix);
      leds.setColorAt(i * UNITS + u, ledOff);
    }
  });
  group.add(leds);

  // Where a cabinet's reporting line leaves it: just clear of the top face, not six units down
  // inside it. Inside the body the bead that runs this line spends the start of every journey
  // behind an opaque panel, so it appears out of nothing partway up. That is half of what the
  // owner saw as "some beads go THROUGH the servers, some float in front, inconsistently"; the
  // other half was the attack lanes, which were moved clear of the cabinets for the same reason.
  // No sorting rule can help a bead that is inside a box.
  const endpoints = spots.map(([x, y, z]) => ({ at: new THREE.Vector3(x, y + RACK_H / 2 + 1.5, z) }));

  // The room names itself, for the whole act, beside the manager's plate once that arrives.
  //
  // Without it the reader was looking at unlabelled cabinets with streams crossing them and
  // nothing saying what the place was. Over the middle of the racks rather than their left end:
  // at x 26 the camera's approach carried it into the copy column by half way through the act,
  // where the engine fades plates, and it went just as the reader got close.
  const roomLabel = nameplate("Unwatched LAN", "no agents reporting", accent, palette.deep, 52);
  roomLabel.userData.primary = true;
  roomLabel.position.set(52, 56, 8);
  roomLabel.userData.names = new THREE.Vector3(52, RACK_H / 2 + 0.6, 8);
  group.add(roomLabel);

  // ——— the manager ———
  // It is not there at the start of the act. It arrives, and that arrival is the act.
  // A server in an open frame, not a faceted polyhedron with a cube inside it. The
  // polyhedron is the reference site's own signature device, and the standing ruling on that
  // site is benchmark, never a source.
  const manager = new THREE.Group();
  const managerFront = managerBody(palette, accent);
  manager.add(managerFront, managerFrame(accent));
  const farOff = fadesFarOff(managerFront);
  // The plate hangs beside the manager, not on it.
  //
  // It was a child of the manager group, and that group turns continuously, so the plate turned
  // with it and spent half of every revolution showing the reader its back: the words reversed
  // and tilted. The turn is the manager doing its job, so the plate comes off the turning thing
  // rather than the turn coming off the set.
  // 56 wide, from 42, so its type reaches 12px while the manager is still arriving.
  const managerLabel = nameplate("Wazuh Manager", "", accent, palette.deep, 56);
  managerLabel.userData.primary = true;
  managerLabel.position.set(0, 24, 0);
  group.add(managerLabel);
  // This stays where it is. The room was shortened to make space for it, and the three ways of
  // moving it instead were all measured and are all worse. See the rack row above for why.
  //
  // It reaches 21 units either side of its own centre, so it needs the nearest cabinet's face
  // outside x 75, and the front row now ends at 70.5.
  manager.position.set(96, 8, 10);
  group.add(manager);
  managerLabel.position.set(manager.position.x, manager.position.y + 34, manager.position.z);
  // Its front top edge as the reader sees it, from a little below: a point on top of the box would be drawn inside its front.
  managerLabel.userData.names = new THREE.Vector3(manager.position.x, manager.position.y + 21, manager.position.z + 14);

  // What it stands on: a turntable, since it turns. It is there from the act's first frame, empty: the room has a place for a manager
  // before it has one. Forty sides, so its edges are its rims and not a line down every facet.
  const stand = new THREE.Group();
  const top = manager.position.y - 19.6;
  const bottom = -RACK_H / 2;
  for (const [radius, height, y] of [[17.5, 1.4, top - 0.7], [3.4, top - bottom - 3.2, (top - 1.4 + bottom + 1.8) / 2], [11.5, 1.8, bottom + 0.9]]) {
    const part = edged(new THREE.CylinderGeometry(radius, radius, height, 40), face, metal, 0.7);
    part.position.y = y;
    // Its foot throws the shadow of the whole of what stands on it, which is about as tall as a cabinet.
    part.userData.tall = RACK_H;
    stand.add(part);
  }
  stand.position.set(manager.position.x, 0, manager.position.z);
  // Scenery to the engine, so where it docks the room does not move.
  stand.userData.ambient = true;
  group.add(stand);

  // The room's own light. Dark while nobody is watching, and up with the manager: it reaches the cabinets because the manager does.
  const lamp = { at: new THREE.Vector3(manager.position.x - 16, manager.position.y + 6, manager.position.z + 26), reach: 46, strength: 0 };

  const managerGlow = glow(accent, 78, 0);
  managerGlow.position.copy(manager.position);
  managerGlow.userData.ambient = true;
  group.add(managerGlow);

  // ——— agent reporting lines ———
  // Three bundles, each coming up a beat after the one before, so the room fills in rather
  // than switching on.
  const links = [];
  const bundles = [];
  // Sized from the racks rather than from a three that happened to match nine of them. With a
  // rack added to each row the fixed form reported three full bundles and quietly left the last
  // two cabinets reporting to nothing.
  const perBundle = Math.ceil(endpoints.length / 3);
  for (let b = 0; b < 3; b++) {
    const points = [];
    for (let i = b * perBundle; i < Math.min(b * perBundle + perBundle, endpoints.length); i++) {
      const from = endpoints[i].at.clone();
      // Onto the top of the appliance, not into the middle of it. A line that ends at the centre
      // of a body spends its last stretch inside that body, and so does the bead on it.
      const to = manager.position.clone();
      to.y += 19;
      // Up out of the cabinet, across above the row, then down onto the manager.
      //
      // It was one quadratic with its control point 18 above the straight line, and a quadratic
      // does not pass through its control point: from a cabinet top at 38.5 to the manager at 8
      // the curve sagged to 32 halfway, and the cabinets it crossed are 37 tall. So the line and
      // the bead on it went through two or three cabinets on every journey, which is the rest of
      // what the owner saw. ABOVE_ROW clears the tallest thing in the room, and the two control
      // points hold the run flat over it instead of sagging into it.
      const c1 = new THREE.Vector3(from.x, ABOVE_ROW, from.z);
      const c2 = new THREE.Vector3(to.x, ABOVE_ROW, to.z);
      const curve = new THREE.CubicBezierCurve3(from, c1, c2, to);
      const along = curve.getPoints(20);
      for (let s = 0; s < along.length - 1; s++) points.push(along[s], along[s + 1]);
      const bead = glow(accent, 3.6, 0);
      group.add(bead);
      links.push({ bead, curve, offset: random(), bundle: b });
    }
    const line = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0, depthWrite: false })
    );
    line.renderOrder = LAYER.path;
    group.add(line);
    bundles.push(line);
  }

  // ——— the threats ———
  // Each crosses the room along its own lane. Before the manager exists it goes straight
  // through; after, it dies at the manager, and that difference is the act.
  const trailPoints = [];
  const lanes = THREATS.map((name, i) => {
    const y = 58 - i * 15;
    // Every lane crosses in front of the racks, and in front of the manager's own face.
    //
    // They used to run from z 34 to z -14 while the front row of cabinets spans -20 to 8, so
    // three streams passed in front of the racks and four went straight through them. The
    // owner read that as a depth bug, which is fair: "some beads go THROUGH server, some float
    // in front of them? Whats with the inconsistency?" Nothing was sorting them wrongly. They
    // were put there. Two units apart keeps the lanes separable without any of them reaching
    // the cabinets.
    //
    // From 44 rather than 40, so they also pass clear in front of the turning manager. A stream
    // that is not caught crosses in front of it, and at 40 the lowest lanes ran inside its reach.
    // At 48 the camera's walk into the room at 70% of the act found the lanes too far forward to
    // carry the frame: 3.0% edge against a floor of 3%. At 44, 6.8%.
    const z = 44 - i * 2;
    trailPoints.push(new THREE.Vector3(206, y, z), new THREE.Vector3(-46, y, z));

    const head = glow(accent, 7, 0.9);
    head.position.set(206, y, z);
    group.add(head);

    // Wide enough to read at the depth the act establishes from. At 33 units the plate was a
    // 13 pixel cap height at 0.55 opacity, which is why the streams looked like decoration:
    // the reader could see seven things crossing the room and could not tell what any of them
    // was, and the labels are the only thing that makes them attacks rather than particles.
    const label = nameplate(name, "", accent, palette.deep, 44);
    label.userData.caption = name;
    // Atmosphere, not a name to read. Seven attack classes crossing a room at once is a swarm:
    // a reader is meant to take in that the room is under attack and that these are the kinds
    // of attack, not to read the seventh one. Three of them never reach the 12px floor that
    // every other label on the page has to reach, and the owner ruled on 2026-09-16 that they
    // stay exactly as they are. This marker is what exempts them, so the exemption is a
    // decision the set states rather than a hole in the check.
    label.userData.swarm = true;
    // It enters from off-frame and leaves at the manager: being half on screen is what it is
    // doing, not a composition fault. The frame audit skips these for that reason.
    label.userData.transient = true;
    label.position.set(206, y + 6, z);
    group.add(label);

    // Its own point on the manager's front face, spread down it so seven streams do not land on
    // one spot.
    //
    // 20 in front of the manager's centre, not on its face. The body is 26 square and turns, so
    // its corners reach 18.4 from the centre where its flat face reaches 13. At 16 a corner swept
    // through every landing point on each quarter turn and hid the stream that had just been
    // caught there: checkFilmTrafficPaths measured 3 to 6% of the streams' travel inside the body
    // against a ceiling of 0.5%.
    const target = new THREE.Vector3(manager.position.x + 4, manager.position.y + (3 - i) * 4, manager.position.z + 20);
    return { head, label, y, z, at: random(), target, pass: null, seenAt: null, caught: false };
  });
  // Traffic is the one thing in this chapter with no manufactured shape, so it is the one
  // thing drawn as particles rather than as edges. Hardware has millimetres and gets sharp
  // geometry; an attack in flight has none, and a swarm of dots is what it looks like. Every
  // lane's swarm lives in one buffer, so all seven cost a single draw call.
  const SWARM = 16;
  const swarmPositions = new Float32Array(THREATS.length * SWARM * 3);
  const swarm = motes(Array.from(swarmPositions), accent, 1.5, 0.95);
  swarm.geometry.setAttribute("position", new THREE.BufferAttribute(swarmPositions, 3));
  // Same reason as the flock in kit.js: an exact bounding sphere per frame is a second pass
  // over every point, for a frustum test on something that is always in shot.
  swarm.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 320);
  swarm.frustumCulled = false;
  group.add(swarm);

  const trails = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(trailPoints),
    new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.16, depthWrite: false })
  );
  trails.renderOrder = LAYER.path;
  group.add(trails);

  // ——— the room ———
  // A back row of further racks, dim enough to be depth rather than content. No grid on the
  // floor: a receding grid is what the version before this one drew everywhere, and it is what
  // the owner rejected it for.
  const far = [];
  // Standing on the same floor as the rest, with an aisle through both rows for the cable that leaves this room.
  for (let i = 0; i < 9; i++) far.push([-70 + i * 30 + (i > 4 ? 14 : 0), 34 - RACK_H / 2, -150]);
  for (let i = 0; i < 7; i++) far.push([-54 + i * 34 + (i > 3 ? 14 : 0), 34 - RACK_H / 2, -216]);
  const backRow = repeated(new THREE.BoxGeometry(24, 68, 26), far, face, metal, 0.3);
  backRow.userData.ambient = true;
  group.add(backRow);
  // The same painted front on these. The camera flies toward them as it
  // leaves the room, and as bare boxes they filled act two's frame at 75% with flat navy slabs,
  // which a review read as walls or a render fault. Scenery like the row, so where the engine
  // docks the room does not move.
  const farFronts = new THREE.InstancedMesh(fronts.geometry, fronts.material, far.length);
  far.forEach(([x, y, z], i) => {
    placed.position.set(x, y, z + 13.2);
    placed.scale.set(22.6 / FRONT_W, 66.6 / FRONT_H, 1);
    placed.updateMatrix();
    farFronts.setMatrixAt(i, placed.matrix);
  });
  placed.scale.set(1, 1, 1);
  farFronts.userData.ambient = true;
  group.add(farFronts);

  const dust = [];
  for (let i = 0; i < 560; i++) dust.push((random() - 0.5) * 300, (random() - 0.5) * 160, (random() - 0.5) * 200);
  const air = motes(dust, metal, 0.9, 0.22);
  air.userData.ambient = true;
  group.add(air);

  group.scale.setScalar(0.5);

  // When the manager arrives, as a fraction of the act.
  //
  // From the act's first frame, so its plate is up by about an eighth of the way in while the attack
  // streams are still running. Any later, and the streams the manager is there to watch were ending
  // by the time its plate came up. Owner decision 2026-10-05.
  //
  // Arriving with the end of the hold instead, the object this act is about appeared as the reader
  // was being carried past it and was never seen at size with its own name on it. The act still
  // opens on a room nobody is watching, which is the point of it, and the room keeps its own plate
  // throughout.
  const WATCHED_FROM = 0;
  // How far the manager has to have arrived before a stream setting off is caught.
  const CAUGHT_FROM = 0.5;
  // Over how many units of its run a caught stream curves from its lane onto the manager's face.
  const CATCH_REACH = 70;

  // The cable from the board, along the ground to the foot of the manager's stand, and out again down the aisle.
  const ground = -RACK_H / 2 + 2.4;
  const foot = manager.position;

  return {
    group,
    hold: HOLD,
    floor: -RACK_H / 2,
    run: {
      in: [[foot.x - 10, ground, 170], [foot.x - 5, ground, 108], [foot.x + 1, ground, 54], [foot.x, ground, foot.z + 12.5]].map((p) => new THREE.Vector3(...p)),
      out: [[foot.x + 1, ground, foot.z - 12.5], [foot.x - 2, ground, -34], [foot.x - 20, ground, -96], [72, ground, -150], [72, ground, -230]].map((p) => new THREE.Vector3(...p))
    },
    lamp,
    update(t, p, camera, past) {
      farOff(camera, past);
      const watched = ease(clamp01((p - WATCHED_FROM) / 0.436));

      manager.scale.setScalar(0.02 + watched * 0.98);
      manager.visible = watched > 0.02;
      manager.rotation.y = t * 0.18;
      // Up as soon as the thing it names exists. Tied straight to `watched`, the object that gives
      // this act its subject spent most of the act unnamed. At full size from the start rather than
      // growing with the manager, and at 3.2 rather than 2.2, so the name is up by an eighth of the
      // way in: growing, its type was 4.7px there against a 12px floor, so it was hidden.
      managerLabel.material.opacity = ease(clamp01(watched * 3.2));
      // The room's plate stays up the whole act, beside the manager's. Owner decision 2026-10-05:
      // tied to the manager's arrival it went as the act was being read, which read as a label
      // disappearing rather than as the room being watched.
      roomLabel.material.opacity = 1;
      // It comes down as the camera walks in, or the header would cover it for the second half of the act.
      roomLabel.position.y = 56 - 15 * ease(clamp01((p - 0.495) / 0.223));
      managerGlow.material.opacity = watched * 0.16 * (0.8 + Math.sin(t * 1.7) * 0.2);
      lamp.strength = watched * (0.94 + Math.sin(t * 1.7) * 0.06);

      // A cabinet's lights come up from its foot as its bundle starts reporting.
      for (let i = 0; i < spots.length; i++) {
        const reporting = ease(clamp01((watched - Math.floor(i / perBundle) * 0.16) * 2.4));
        const count = Math.round(reporting * UNITS);
        if (count === ledsOn[i]) continue;
        ledsOn[i] = count;
        for (let u = 0; u < UNITS; u++) leds.setColorAt(i * UNITS + u, u < count ? ledOn : ledOff);
        leds.instanceColor.needsUpdate = true;
      }

      for (let b = 0; b < bundles.length; b++) {
        bundles[b].material.opacity = ease(clamp01((watched - b * 0.16) * 2.4)) * 0.4;
      }
      for (const link of links) {
        const live = ease(clamp01((watched - link.bundle * 0.16) * 2.4));
        link.bead.material.opacity = live * 0.85;
        const along = (t * 0.35 + link.offset) % 1;
        link.bead.position.copy(link.curve.getPoint(along));
        link.bead.scale.setScalar(2.4 + Math.sin(along * Math.PI) * 2.2);
      }

      // A caught stream flies into the manager and flares on its face; an uncaught one crosses
      // the whole room and leaves. Owner decision 2026-10-05. Before this every stream stopped at
      // one x that slid from off the left of the room to beside the manager as it arrived, so
      // streams halted between the racks, or in the air beside the manager, and nothing read as
      // caught.
      //
      // Whether a stream is caught is settled when it sets off, so a stream never changes its
      // path in flight: one launched after the manager is half there is caught. A frozen frame
      // has no flight to protect and settles it on every frame, so it does not depend on how the
      // page was scrolled to.
      for (let i = 0; i < lanes.length; i++) {
        const lane = lanes[i];
        const sweep = t * 0.22 + lane.at;
        const pass = Math.floor(sweep);
        if (lane.pass !== pass || lane.seenAt === t) {
          lane.pass = pass;
          lane.caught = watched >= CAUGHT_FROM;
        }
        lane.seenAt = t;
        const x = 206 - (sweep - pass) * 260;
        const target = lane.target;
        const stopped = lane.caught && x <= target.x;
        const headX = stopped ? target.x : x;
        // Where a stream is at a given x: on its own lane, then curving in to its point on the
        // manager's face over the last CATCH_REACH units.
        const along = (at) => {
          if (!lane.caught) return [lane.y, lane.z];
          const k = ease(clamp01(1 - (at - target.x) / CATCH_REACH));
          return [lane.y + (target.y - lane.y) * k, lane.z + (target.z - lane.z) * k];
        };
        const [headY, headZ] = stopped ? [target.y, target.z] : along(headX);
        lane.head.position.set(headX, headY, headZ);
        const [labelY, labelZ] = along(headX + 26);
        lane.label.position.set(headX + 26, labelY + 6, labelZ);
        lane.label.material.opacity = 0.82 + (stopped ? 0.18 : 0);

        // A caught stream flares and goes out, over the next 40 units of what would have been its
        // run. It used to shrink to a bright dot instead and sit on the manager until its next
        // pass, so the face carried a column of stuck dots.
        const burst = stopped ? clamp01((target.x - x) / 40) : 0;
        lane.head.scale.setScalar(stopped ? 3 + burst * 7 : 4 + Math.sin(t * 6 + i) * 0.6);
        lane.head.material.opacity = stopped ? 0.9 * (1 - burst) : 0.9;

        // The swarm trails its own head along the same path while the stream is running, and
        // scatters outward from the manager's face once the stream is caught there. Outward in
        // depth means toward the reader only: scattered both ways, half the burst went back into
        // the body and was hidden by it.
        for (let s = 0; s < SWARM; s++) {
          const at = (i * SWARM + s) * 3;
          const back = s * 3.4;
          const wobble = Math.sin(t * 3 + s * 1.7 + i) * 2.2;
          if (stopped) {
            const spread = burst * (6 + s * 1.4);
            swarmPositions[at] = headX + Math.cos(s * 2.4 + t) * spread;
            swarmPositions[at + 1] = headY + Math.sin(s * 1.9 + t) * spread;
            swarmPositions[at + 2] = headZ + Math.abs(Math.cos(s * 3.1)) * spread * 0.6;
          } else {
            const [sy, sz] = along(headX + back);
            swarmPositions[at] = headX + back;
            swarmPositions[at + 1] = sy + wobble * (s / SWARM);
            swarmPositions[at + 2] = sz + Math.cos(t * 2 + s) * 1.6 * (s / SWARM);
          }
        }
      }

      swarm.geometry.attributes.position.needsUpdate = true;
      swarm.material.opacity = 0.95 - watched * 0.2;
      trails.material.opacity = 0.12 * (1 - watched * 0.7);
      air.rotation.y = t * 0.015;
    },
    // Track right across the room as the racks come up, ending on the manager. The camera has
    // to travel further right than the set's own offset suggests: the room is 126 units wide
    // and its weight sits at the manager end, so a camera that stops short leaves the manager,
    // which is the thing the act is about, at three quarters of the way to the frame edge.
    // Take in the room, then walk into it. The first third frames the whole rank of racks so
    // the reader knows where they are; the rest moves down the aisle toward the manager as it
    // arrives.
    //
    // It settles 30 units closer, from 14. With the room turned toward the camera its left end
    // stands further off, and at 14 the racks shrank until a quarter of the frame was empty
    // under them by the end of the hold, against a ceiling of a fifth. At 30 it is 15%.
    mod: (p) => {
      const settle = ease(clamp01(p / 0.34));
      const enter = ease(clamp01((p - 0.34) / 0.66));
      return {
        dx: -26 - 4 * settle + 54 * enter,
        dy: 18 - 2 * settle - 18 * enter,
        dz: 104 - 30 * settle - 26 * enter,
        df: 3 - 5 * enter
      };
    }
  };
}
