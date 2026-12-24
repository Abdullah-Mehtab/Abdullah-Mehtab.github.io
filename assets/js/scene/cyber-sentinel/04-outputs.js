// ABOUTME: Act IV's set: the two things Cyber Sentinel actually puts in front of a person, at the size of a person.
// ABOUTME: The end of act three's flow, seen from the ground: Logstash, the Kibana dashboard it feeds, and the email it sends.
//
// Every other act is infrastructure. This one is the output, because a monitoring system that
// nobody reads has not detected anything. Both screens are drawn with the 2D canvas API at load
// time, which is the only way to get real charts and real type into a WebGL scene without
// shipping an image, and this site self-hosts everything it renders anyway.
//
// The three machines are the last three of the act before, on the same bases with the same rings, so a reader arrives at something
// they have just seen from above and not at a new place.
import { THREE, assembled, clamp01, ease, motes, nameplate, painted, pasted, roundedShape, seeded } from "../kit.js";
import { hex, materials, readyPicture } from "../materials.js";
import { fadesFarOff } from "./far-off.js";

// Scratch for the screen lighting, which asks every frame how far the camera is.
const screenProbe = new THREE.Vector3();

const ROWS = [
  ["12:04:18", "5710", "Attempt to login using a non-existent user", "5"],
  ["12:07:52", "5712", "SSHD brute force trying to get access", "10"],
  ["12:11:07", "2001219", "Suricata: aggressive scan detected", "8"],
  ["12:18:44", "31103", "SQL injection attempt", "12"],
  ["12:26:30", "31168", "Shellshock attack detected", "12"]
];

const DISPLAY = "600 1px Archivo, 'Segoe UI', sans-serif";
const MONO = "400 1px 'IBM Plex Mono', ui-monospace, monospace";
const MONO_HEAVY = "600 1px 'IBM Plex Mono', ui-monospace, monospace";

// The colours both screens are painted in: the act's accent for what is data, and grey type for everything that only labels it.
function inks(accent, lightRoom) {
  return {
    accent: hex(accent),
    ground: lightRoom ? "#ffffff" : "#0b1018",
    panel: lightRoom ? "#eef1f6" : "#131a25",
    rule: lightRoom ? "#d5dbe5" : "#253044",
    type: lightRoom ? "#141b26" : "#e8eef8",
    quiet: lightRoom ? "#5b6675" : "#93a0b5"
  };
}

const writer = (g) => (words, x, y, size, font, colour, align = "left") => {
  g.font = font.replace("1px", size + "px");
  g.fillStyle = colour;
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillText(words, x, y);
};

function dashboardPicture(ink) {
  return readyPicture(painted(1400, 896, (g, w, h) => {
    const write = writer(g);
    const box = (colour, x, y, wide, tall, round = 0) => { g.fillStyle = colour; g.beginPath(); g.roundRect(x, y, wide, tall, round); g.fill(); };
    box(ink.ground, 0, 0, w, h);
    box(ink.panel, 0, 0, w, 84);
    box(ink.accent, 34, 26, 32, 32, 7);
    write("Kibana", 84, 43, 40, DISPLAY, ink.type);
    write("Cyber Sentinel alerts", 246, 44, 32, DISPLAY, ink.quiet);
    write("last 24 hours", w - 34, 44, 28, MONO, ink.quiet, "right");

    // Alerts over time, the panel anyone actually looks at first.
    box(ink.panel, 28, 108, 880, 372, 12);
    write("Alerts over time", 56, 146, 30, DISPLAY, ink.type);
    for (let i = 0; i < 4; i++) box(ink.rule, 56, 206 + i * 66, 824, 2);
    const bars = [34, 52, 28, 74, 96, 61, 40, 88, 120, 70, 44, 58, 33, 91, 66, 38];
    bars.forEach((tall, i) => {
      g.globalAlpha = 0.42 + (tall / 120) * 0.58;
      box(ink.accent, 62 + i * 51.4, 432 - tall * 1.95, 36, tall * 1.95, 5);
    });
    g.globalAlpha = 1;
    ["00:00", "06:00", "12:00", "18:00"].forEach((hour, i) => write(hour, 62 + i * 206, 456, 22, MONO, ink.quiet));

    // Alerts by level.
    box(ink.panel, 932, 108, 440, 372, 12);
    write("By level", 960, 146, 30, DISPLAY, ink.type);
    let angle = -Math.PI / 2;
    [0.42, 0.28, 0.19, 0.11].forEach((share, i) => {
      g.beginPath();
      g.strokeStyle = ink.accent;
      g.globalAlpha = 1 - i * 0.25;
      g.lineWidth = 40;
      g.arc(1152, 318, 106, angle, angle + share * Math.PI * 2 - 0.05);
      g.stroke();
      angle += share * Math.PI * 2;
    });
    g.globalAlpha = 1;
    write("1,284", 1152, 306, 54, DISPLAY, ink.type, "center");
    write("alerts", 1152, 348, 26, MONO, ink.quiet, "center");

    // The alert table.
    box(ink.panel, 28, 504, w - 56, 366, 12);
    write("time", 56, 540, 24, MONO, ink.quiet);
    write("rule", 236, 540, 24, MONO, ink.quiet);
    write("description", 396, 540, 24, MONO, ink.quiet);
    write("level", w - 56, 540, 24, MONO, ink.quiet, "right");
    ROWS.forEach(([time, rule, words, level], i) => {
      const y = 592 + i * 58;
      box(ink.rule, 56, y - 29, w - 112, 2);
      write(time, 56, y, 29, MONO, ink.quiet);
      write(rule, 236, y, 29, MONO, ink.quiet);
      write(words, 396, y, 31, MONO, ink.type);
      const serious = Number(level) >= 10;
      if (serious) box(ink.accent, w - 132, y - 21, 76, 42, 9);
      write(level, w - 94, y + 1, 29, MONO_HEAVY, serious ? ink.ground : ink.type, "center");
    });
  }));
}

function emailPicture(ink) {
  return readyPicture(painted(960, 1160, (g, w, h) => {
    const write = writer(g);
    const box = (colour, x, y, wide, tall, round = 0) => { g.fillStyle = colour; g.beginPath(); g.roundRect(x, y, wide, tall, round); g.fill(); };
    box(ink.ground, 0, 0, w, h);
    box(ink.accent, 0, 0, w, 140);
    write("Cyber Sentinel alert", 48, 72, 56, DISPLAY, ink.ground);

    write("from", 48, 194, 30, MONO, ink.quiet);
    write("wazuh@cyber-sentinel.local", 168, 194, 32, MONO, ink.type);
    write("to", 48, 242, 30, MONO, ink.quiet);
    write("the person on call", 168, 242, 32, MONO, ink.type);
    box(ink.rule, 48, 286, w - 96, 2);

    write("SSHD brute force", 48, 344, 54, DISPLAY, ink.type);
    write("trying to get access", 48, 406, 54, DISPLAY, ink.type);
    [
      ["level", "10"],
      ["rule", "5712"],
      ["agent", "pi5-sensor-01"],
      ["source", "192.0.2.44"],
      ["time", "2025-04-19 12:07:52"]
    ].forEach(([key, value], i) => {
      const y = 494 + i * 62;
      write(key, 48, y, 31, MONO, ink.quiet);
      if (i === 0) {
        box(ink.accent, 214, y - 26, 92, 52, 10);
        write(value, 260, y + 1, 36, MONO_HEAVY, ink.ground, "center");
      } else write(value, 214, y, 36, MONO, ink.type);
    });

    box(ink.panel, 48, 822, w - 96, 290, 14);
    [
      "sshd[2281]: Failed password for",
      "invalid user admin from",
      "192.0.2.44 port 51188 ssh2"
    ].forEach((words, i) => write(words, 82, 876 + i * 52, 33, MONO, ink.quiet));
    write("8 failed attempts in 42 seconds.", 82, 1056, 35, MONO_HEAVY, ink.type);
  }));
}

// The act three splitter's top, larger: one way in, two ways out.
function forkPicture(metal, mouth) {
  return readyPicture(painted(520, 380, (g, w, h) => {
    g.fillStyle = metal;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = mouth;
    g.lineWidth = 30;
    g.lineJoin = "round";
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(w / 2, h - 34);
      g.lineTo(w / 2, h / 2 + 40);
      g.lineTo(w / 2 + side * 138, 98);
      g.stroke();
      g.beginPath();
      g.moveTo(w / 2 + side * 80, 74);
      g.lineTo(w / 2 + side * 156, 70);
      g.lineTo(w / 2 + side * 160, 144);
      g.stroke();
    }
  }));
}

const CABLE_UP = 2;
const CABLE_THICK = 1.7;
const BASE_TALL = 3;

export function buildOutputs(palette) {
  const group = new THREE.Group();
  const accent = palette.accents[3];
  const { face, lightRoom } = palette;
  const made = materials(palette);
  const { metal, plastic, dark, line, lifted } = made;
  const random = seeded(59);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const rod = (r, h, sides = 32) => new THREE.CylinderGeometry(r, r, h, sides);

  const base = (radius) => ({ shape: new THREE.CylinderGeometry(radius, radius + 1.2, BASE_TALL, 64), at: [0, BASE_TALL / 2, 0], tone: plastic, edge: 0.75 });

  // A screen on a stand, from the ground up: base, post, a thick shell with rounded corners, and the picture sunk into its front.
  // Everything stands on y 0, and the shell leans back a little, as a screen on a stand does.
  const LEAN = -0.07;
  function display(name, picture, { wide, tall, foot, radius }) {
    const unit = new THREE.Group();
    const middle = foot + tall / 2;
    const shell = new THREE.ExtrudeGeometry(roundedShape(wide + 5, tall + 5, 3), { depth: 4.4, bevelEnabled: false, curveSegments: 10 });
    shell.translate(0, 0, -4.4);
    const body = assembled([
      base(radius),
      { shape: rod(3, middle - 6), at: [0, BASE_TALL + (middle - 6) / 2, -8.4], tone: metal, edge: 0.5 },
      { shape: rod(6, 1.6), at: [0, BASE_TALL + 0.8, -8.4], tone: metal, edge: 0.6 },
      { shape: box(20, 14, 3), at: [0, middle, -6], tone: metal, edge: 0.6 },
      { shape: shell, at: [0, middle, 0], turn: [LEAN, 0, 0], tone: plastic }
    ], accent.clone().lerp(line, 0.4), 0.9);
    body.userData.round = true;
    body.userData.tall = 30;
    unit.add(body);
    const glass = pasted(picture, [{
      shape: new THREE.ShapeGeometry(roundedShape(wide, tall, 1.4), 8), at: [0, middle + 0.02, 0.14], turn: [LEAN, 0, 0], from: [0, 0, picture.image.width, picture.image.height]
    }]);
    // Named so the audit tooling can look inside it.
    glass.userData.screen = name;
    unit.add(glass);
    unit.userData.glass = glass;
    group.add(unit);
    return unit;
  }

  const ink = inks(accent, lightRoom);
  const dashboard = display("Kibana dashboard", dashboardPicture(ink), { wide: 100, tall: 64, foot: 63, radius: 26 });
  dashboard.position.set(-10, 0, -26);
  dashboard.rotation.y = 0.06;
  const email = display("alert email", emailPicture(ink), { wide: 46, tall: 55.6, foot: 7.4, radius: 16 });
  email.position.set(46, 0, 25);
  email.rotation.y = -0.05;
  const farOff = fadesFarOff(dashboard.userData.glass, email.userData.glass);

  // Where both of them come from.
  const cableColour = accent.clone().lerp(face, lightRoom ? 0.2 : 0.35);
  const dropFrom = (side) => new THREE.CatmullRomCurve3([[13.1, BASE_TALL + 5.6, -15.3], [15.4, BASE_TALL + 4.6, -18.6], [17.4, 4, -21.6], [18.9, CABLE_UP, -23.8]].map(([x, y, z]) => new THREE.Vector3(side * x, y, z)), false, "centripetal");
  const source = new THREE.Group();
  const sourceBody = assembled([
    base(18),
    { shape: box(26, 15, 19), at: [0, BASE_TALL + 7.5, 0], tone: metal },
    { shape: rod(3, 9).rotateX(Math.PI / 2), at: [0, BASE_TALL + 5.6, 13], tone: plastic, edge: 0.6 },
    ...[-1, 1].map((side) => ({ shape: rod(3, 9).rotateX(Math.PI / 2).rotateY(-side * 0.6), at: [side * 10.6, BASE_TALL + 5.6, -11.6], tone: plastic, edge: 0.6 })),
    ...[0, 1, 2].map((i) => ({ shape: box(1.6, 1.6, 0.5), at: [-9.6 + i * 3.2, BASE_TALL + 12, 9.6], tone: i === 1 ? lifted(face, lightRoom ? -0.2 : 0.12) : accent, edge: 0 })),
    // Each cable's first stretch, out of its socket and down onto the ground. It is part of this machine; what lies on the ground beyond
    // it is a cable of its own.
    ...[-1, 1].map((side) => ({ shape: new THREE.TubeGeometry(dropFrom(side), 14, CABLE_THICK, 9), at: [0, 0, 0], tone: cableColour, edge: 0 }))
  ], line, 0.85);
  sourceBody.userData.round = true;
  sourceBody.userData.tall = 20;
  source.add(sourceBody);
  source.add(pasted(forkPicture(hex(metal), hex(dark)), [{ size: [25, 18.2], at: [0, BASE_TALL + 15.1, 0], turn: [-Math.PI / 2, 0, 0], from: [0, 0, 520, 380] }]));
  source.position.set(-38, 0, 34);
  source.rotation.y = -0.3;
  group.add(source);

  const sourceLabel = nameplate("Logstash", "", accent, palette.deep, 60, true);
  sourceLabel.userData.primary = true;
  sourceLabel.position.set(-38, 40, 34);
  sourceLabel.userData.names = new THREE.Vector3(-38, 19, 34);
  group.add(sourceLabel);

  // The ring let into each base, as in act three.
  const RINGS = [[dashboard, 26], [email, 16], [source, 18]];
  const rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.875, 0.945, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: accent.clone().multiplyScalar(lightRoom ? 1 : 1.2) }), RINGS.length);
  rings.userData.emits = true;
  rings.userData.ambient = true;
  const placed = new THREE.Object3D();
  RINGS.forEach(([unit, radius], i) => {
    placed.position.set(unit.position.x, BASE_TALL + 0.12, unit.position.z);
    placed.scale.set(radius, 1, radius);
    placed.updateMatrix();
    rings.setMatrixAt(i, placed.matrix);
  });
  group.add(rings);

  // The two cables, along the ground from where each one lands to the foot of its screen. A bead rides the whole way, from the socket.
  source.updateMatrix();
  const feeds = [
    [-1, [[-51.5, -4], [-49.5, -15], [-44, -22], [-36.6, -24.5]]],
    [1, [[-4, 11], [8, 11], [20, 17.4], [29.3, 22.6]]]
  ].map(([side, points]) => {
    const drop = dropFrom(side).points.map((p) => p.clone().applyMatrix4(source.matrix));
    const lying = points.map(([x, z]) => new THREE.Vector3(x, CABLE_UP, z));
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([drop[3], ...lying], false, "centripetal"), 32, CABLE_THICK, 9),
      new THREE.MeshBasicMaterial({ color: cableColour })
    );
    cable.userData.tall = 0;
    group.add(cable);
    return new THREE.CatmullRomCurve3([...drop, ...lying], false, "centripetal");
  });
  const BEADS_EACH = 2;
  const beadAt = new Float32Array(feeds.length * BEADS_EACH * 3);
  const beads = motes(Array.from(beadAt), accent, 9, 0.95);
  beads.geometry.setAttribute("position", new THREE.BufferAttribute(beadAt, 3));
  beads.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 160);
  beads.frustumCulled = false;
  if (lightRoom) beads.material.blending = THREE.NormalBlending;
  group.add(beads);

  const dust = [];
  for (let i = 0; i < 380; i++) dust.push((random() - 0.5) * 300, random() * 130, (random() - 0.5) * 220);
  const air = motes(dust, line, 1.1, 0.28);
  air.userData.ambient = true;
  group.add(air);

  group.scale.setScalar(0.465);
  group.rotation.y = -0.2;

  // What the screens throw on the ground and on each other.
  const lamp = { at: new THREE.Vector3(6, 62, 44), reach: 70, strength: 0 };
  const bead = new THREE.Vector3();

  return {
    group,
    floor: 0,
    lamp,
    // The cable from act three's Logstash comes in at this one: the same machine, met on the ground.
    run: {
      in: [[-18, CABLE_UP, 150], [-38, CABLE_UP, 98], [-46.4, CABLE_UP + 1.4, 66], [-45, BASE_TALL + 4.6, 57], [-43.4, BASE_TALL + 5.6, 51.6]].map((p) => new THREE.Vector3(...p))
    },
    // Two screens the reader is meant to read, so they stay whole inside the frame.
    contained: true,
    // How much of this set's offset the camera follows: none, so the set keeps the right of the
    // frame while the copy keeps the left.
    //
    // This is the only act whose copy sits in two columns beside the set rather than above it,
    // so it has the narrowest art lane on the page: on a 1440 wide screen those two columns end
    // at 52% of the width, and everything the set has is what is left.
    //
    // They take more of a narrower window, and the set goes by the window's height: at 1280 wide the ends of their lines ran onto the
    // dashboard. So under 1440 the camera looks a little the other way, which carries the set further to the right.
    get aimFollow() { return -0.22 * clamp01((1440 - window.innerWidth) / 160); },
    update(t, p, camera, past) {
      farOff(camera, past);
      // The screens come on as the reader arrives at them. Read off how close the camera is, not off this act's own progress: a
      // station's progress is zero for the whole of the previous act's flight as well as at its own opening, so a ramp on it lights them
      // either before the reader arrives, across the act before's copy, or after.
      let lit = 1;
      if (camera) {
        dashboard.getWorldPosition(screenProbe);
        lit = ease(clamp01((240 - screenProbe.distanceTo(camera.position)) / 50));
      }
      for (const unit of [dashboard, email]) {
        // Dark glass until then, and never quite black: an unlit screen still has a front.
        unit.userData.glass.material.color.setScalar(lightRoom ? 0.62 + lit * 0.38 : 0.12 + lit * 0.88);
      }
      lamp.strength = lit * (0.95 + Math.sin(t * 1.3) * 0.05);
      sourceLabel.material.opacity = 1;

      feeds.forEach((curve, i) => {
        for (let b = 0; b < BEADS_EACH; b++) {
          curve.getPoint((t * 0.3 + i * 0.35 + b / BEADS_EACH) % 1, bead);
          beadAt.set([bead.x, bead.y + 1.2, bead.z], (i * BEADS_EACH + b) * 3);
        }
      });
      beads.geometry.attributes.position.needsUpdate = true;
      air.rotation.y = -t * 0.012;
    },
    // Both screens in one view throughout: the chapter ends on the whole output rather than on a detail of it.
    //
    // The arrival is downwards. The set fills the lane the copy leaves it, so the engine will not let the camera come any nearer along
    // the track (see keepBack in engine.js), and a wider frame to make room would only draw it smaller. Coming down from the height act
    // three is seen from to the height a person reads a screen at draws it a quarter larger, and turns the map the reader was looking at
    // into a place they are standing in.
    mod: (p) => {
      const settle = ease(clamp01(p / 0.3));
      const enter = ease(clamp01((p - 0.2) / 0.8));
      return {
        dx: -10 - 2 * settle + 8 * enter,
        dy: 84 - 6 * settle - 58 * enter,
        dz: 118,
        df: 0
      };
    }
  };
}
