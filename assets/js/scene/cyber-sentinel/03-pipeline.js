// ABOUTME: Act III's set: Cyber Sentinel's real data flow, stood out on the ground as machines and seen from above, like a map.
// ABOUTME: Every node and every edge is taken from the project's own repository, including the fork at Logstash.
//
// The flow, verbatim from the project:
//   Agents -> Wazuh Manager -> alerts.json -> Filebeat -> Elasticsearch
//   Suricata -> network alerts -> Wazuh Manager
//   Logstash -> HTML email alerts + Kibana dashboards
//
// So it is drawn as a real graph with a real fork, not as a row of boxes. It runs away from the reader, near to far, and the camera
// leaves over it in the direction the data goes.
//
// Seen from above. From the front it is a tower, nine things one behind another and each hiding the next; from here each stands on its
// own patch of ground, and the cables between them can be followed with a finger.
import { THREE, assembled, clamp01, ease, motes, nameplate, painted, pasted, roundedPlate, seeded } from "../kit.js";
import { managerBody, managerFrame } from "./manager.js";
import { hex, materials, readyPicture } from "../materials.js";

// Where each part stands, across and toward the reader, in set units, and how tall it is above the ground. In flow order, because the
// order is what lights them.
//
// name: where its label stands, from the middle of its base, and up. To one side and not overhead, because seen from above, overhead is
// where the next part is.
const NODES = {
  agents: { at: [-6, 50], tall: 14, label: "Agents", sub: "endpoints", name: [-10, 26, -4] },
  suricata: { at: [46, 52], tall: 24, label: "Suricata", sub: "network alerts", name: [-26, 2, 20] },
  manager: { at: [21, 0], tall: 29, label: "Wazuh Manager", sub: "rules, decoders", name: [34, 8, 10] },
  alerts: { at: [66, -36], tall: 22, label: "alerts.json", sub: "", name: [10, 40, -4] },
  filebeat: { at: [14, -70], tall: 9, label: "Filebeat", sub: "ships events", name: [37, 13, 2] },
  elastic: { at: [-38, -70], tall: 21, label: "Elasticsearch", sub: "index, search", name: [2, 1, 33] },
  logstash: { at: [4, -112], tall: 11, label: "Logstash", sub: "email and dashboards", name: [0, 32, -4] },
  email: { at: [-60, -144], tall: 28, label: "HTML email alerts", sub: "", name: [0, 42, 0] },
  kibana: { at: [64, -144], tall: 26, label: "Kibana dashboards", sub: "", name: [0, 40, 0] }
};

const EDGES = [
  ["agents", "manager"],
  ["suricata", "manager"],
  ["manager", "alerts"],
  ["alerts", "filebeat"],
  ["filebeat", "elastic"],
  ["elastic", "logstash"],
  ["logstash", "email"],
  ["logstash", "kibana"]
];
// How far each cable bows to one side of the straight line between its two ends, as a share of its length.
const BOW = [-0.12, 0.2, 0.16, 0.14, 0.1, 0.12, -0.12, 0.12];

// The round base every part stands on, and the height of a cable's middle when it lies on the ground.
const BASE = 14.5;
const BASE_TALL = 1.6;
const CABLE_UP = 1.1;
// The height a part's own origin sits at. The label pass asks whether anything stands between the camera and that point, so it is the
// middle of the machine and not the ground under it.
const MIDDLE = 10;

// How far into its own arrival a part has to be before the cable that reaches it may be drawn.
const EDGE_JOINS_AT = 0.35;
// How much of the act the camera spends over the machines before it flies to the screens. The act's height is in the page's own stylesheet.
const HOLD = 0.618;
const BEADS_EACH = 2;

// Everything painted in this act, on one picture, in its own dots.
const PICTURE = { width: 2048, height: 1024 };
const CUT = {
  mail: [0, 0, 560, 680],
  board: [580, 0, 900, 610],
  sheet: [1500, 0, 420, 530],
  desktop: [0, 700, 400, 246],
  laptop: [420, 700, 400, 254],
  keys: [840, 700, 380, 236],
  tower: [1240, 700, 140, 324],
  belt: [1400, 700, 600, 180],
  fork: [1400, 890, 180, 132],
  beam: [1600, 890, 400, 80]
};

function flowPicture({ accent, screen, soft, paper, print, mouth, metal, chip }) {
  return readyPicture(painted(PICTURE.width, PICTURE.height, (g) => {
    const inside = ([left, top, wide, tall], draw) => {
      g.save();
      g.beginPath();
      g.rect(left, top, wide, tall);
      g.clip();
      g.translate(left, top);
      draw(wide, tall);
      g.restore();
    };
    const box = (colour, x, y, w, h, strength = 1) => { g.globalAlpha = strength; g.fillStyle = colour; g.fillRect(x, y, w, h); g.globalAlpha = 1; };
    const words = (text, x, y, font, colour, strength = 1) => {
      g.globalAlpha = strength;
      g.fillStyle = colour;
      g.font = font;
      g.fillText(text, x, y);
      g.globalAlpha = 1;
    };
    g.textBaseline = "middle";

    // The two outputs. They are the same two things act four ends on, and they are deliberately simpler here: this act is the map, so
    // a reader has to see that one is a message and the other a board of numbers, and act four is where they are close enough to read.
    inside(CUT.mail, (w, h) => {
      box(screen, 0, 0, w, h);
      box(accent, 0, 0, w, 96);
      words("Alert", 34, 50, "600 56px Archivo, 'Segoe UI', sans-serif", screen);
      words("level 10", 34, 156, "500 44px 'IBM Plex Mono', ui-monospace, monospace", soft);
      words("SSHD brute force", 34, 220, "600 50px Archivo, 'Segoe UI', sans-serif", accent);
      [440, 380, 470, 300].forEach((wide, i) => box(accent, 34, 286 + i * 44, wide, 16, 0.4));
      box(accent, 34, 480, w - 68, 150, 0.16);
      [380, 320, 420].forEach((wide, i) => box(accent, 60, 510 + i * 40, wide, 14, 0.55));
    });
    inside(CUT.board, (w, h) => {
      box(screen, 0, 0, w, h);
      box(accent, 0, 0, w, 74, 0.2);
      words("Kibana", 28, 39, "600 44px Archivo, 'Segoe UI', sans-serif", accent);
      [70, 128, 96, 180, 236, 150, 108, 214, 272, 166, 118, 190].forEach((tall, i) => box(accent, 34 + i * 46, 400 - tall, 32, tall, 0.45 + (tall / 272) * 0.55));
      g.strokeStyle = accent;
      g.lineWidth = 40;
      let from = -Math.PI / 2;
      [0.42, 0.28, 0.19, 0.11].forEach((share, i) => {
        g.globalAlpha = 1 - i * 0.24;
        g.beginPath();
        g.arc(740, 262, 92, from, from + share * Math.PI * 2 - 0.05);
        g.stroke();
        from += share * Math.PI * 2;
      });
      g.globalAlpha = 1;
      for (let row = 0; row < 3; row++) {
        box(accent, 34, 452 + row * 48, 150, 16, 0.5);
        box(accent, 214, 452 + row * 48, 420 - row * 60, 16, 0.5);
        box(accent, w - 92, 446 + row * 48, 58, 28);
      }
    });

    // One alert, as the manager writes it. The same one the email carries.
    inside(CUT.sheet, (w, h) => {
      box(paper, 0, 0, w, h);
      g.fillStyle = mouth;
      g.globalAlpha = 0.28;
      g.beginPath();
      g.moveTo(w - 84, 0);
      g.lineTo(w, 84);
      g.lineTo(w, 0);
      g.fill();
      g.globalAlpha = 1;
      words("{", 30, 78, "600 92px 'IBM Plex Mono', ui-monospace, monospace", print);
      ['"rule": 5712,', '"level": 10,', '"agent": "pi5"'].forEach((entry, i) => words(entry, 66, 176 + i * 82, "600 41px 'IBM Plex Mono', ui-monospace, monospace", print));
      words("}", 30, 452, "600 92px 'IBM Plex Mono', ui-monospace, monospace", print);
    });

    // The three machines that report.
    inside(CUT.desktop, (w, h) => {
      box(screen, 0, 0, w, h);
      box(accent, 0, 0, w, 30, 0.35);
      box(accent, 24, 56, 150, 160, 0.22);
      [130, 170, 110, 150].forEach((wide, i) => box(accent, 200, 66 + i * 38, wide, 14, 0.7));
    });
    inside(CUT.laptop, (w, h) => {
      box(screen, 0, 0, w, h);
      [220, 160, 270, 120, 200].forEach((wide, i) => box(accent, 28, 36 + i * 42, wide, 15, i === 2 ? 1 : 0.6));
    });
    inside(CUT.keys, (w, h) => {
      box(chip, 0, 0, w, h);
      for (let row = 0; row < 4; row++) for (let key = 0; key < 11; key++) box(metal, 14 + key * 32.5, 12 + row * 36, 26, 28, 0.55);
      box(metal, 130, 170, 120, 54, 0.4);
    });
    inside(CUT.tower, (w, h) => {
      box(chip, 0, 0, w, h);
      box(metal, 14, 18, w - 28, 26, 0.7);
      box(metal, 14, 54, w - 28, 26, 0.7);
      for (let y = 130; y < 290; y += 18) box(mouth, 24, y, w - 48, 8);
      box(accent, w / 2 - 12, 98, 24, 10);
    });

    // The belt runs the way its arrows point.
    inside(CUT.belt, (w, h) => {
      box(chip, 0, 0, w, h);
      g.strokeStyle = metal;
      g.lineWidth = 12;
      for (let x = 40; x < w; x += 92) {
        g.beginPath();
        g.moveTo(x + 34, 36);
        g.lineTo(x, h / 2);
        g.lineTo(x + 34, h - 36);
        g.stroke();
      }
    });
    // One way in, two ways out.
    inside(CUT.fork, (w, h) => {
      box(metal, 0, 0, w, h);
      g.strokeStyle = mouth;
      g.lineWidth = 11;
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(w / 2, h - 12);
        g.lineTo(w / 2, h / 2 + 14);
        g.lineTo(w / 2 + side * 48, 34);
        g.stroke();
        g.beginPath();
        g.moveTo(w / 2 + side * 28, 26);
        g.lineTo(w / 2 + side * 54, 24);
        g.lineTo(w / 2 + side * 56, 50);
        g.stroke();
      }
    });
    inside(CUT.beam, (w, h) => {
      box(metal, 0, 0, w, h);
      for (let i = 0; i < 9; i++) box(accent, 32 + i * 38, h / 2 - 9, 22, 18, i % 3 === 1 ? 0.45 : 1);
    });
  }));
}

export function buildPipeline(palette) {
  const group = new THREE.Group();
  const accent = palette.accents[2];
  const { face, lightRoom } = palette;
  const made = materials(palette);
  const { metal, pale, plastic, chip, dark, line, lifted, inked } = made;
  const random = seeded(41);

  const picture = flowPicture({
    accent: hex(accent),
    screen: lightRoom ? "#ffffff" : "#0a1119",
    soft: hex(accent.clone().lerp(face, 0.3)),
    paper: hex(lightRoom ? lifted(face, 0.1) : lifted(face, 0.34)),
    print: hex(lightRoom ? inked(0.9) : lifted(face, -0.03)),
    mouth: hex(lightRoom ? inked(0.9) : lifted(face, -0.05)),
    metal: hex(metal),
    chip: hex(chip)
  });

  // --- the parts ---
  // Each one is a machine that looks like its job, so the flow can be followed with every name covered: computers that report, a gate
  // the traffic goes through, the manager from act two, a page, a belt that ships pages, a drum of discs, a box with one way in and two
  // out, and the two screens a person reads. All of it is built standing on y 0.
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const rod = (r, h, sides = 32) => new THREE.CylinderGeometry(r, r, h, sides);
  const base = { shape: new THREE.CylinderGeometry(BASE, BASE + 0.7, BASE_TALL, 48), at: [0, BASE_TALL / 2, 0], tone: plastic, edge: 0.75 };
  const on = BASE_TALL;
  const LYING = [-Math.PI / 2, 0, 0];
  const BACK = -0.3;
  // Something flat leaning back by BACK, and a face laid on the front of it.
  const leaning = (wide, tall, thick, foot, z) => ({ at: [0, foot + (tall / 2) * Math.cos(BACK), z + (tall / 2) * Math.sin(BACK)], turn: [BACK, 0, 0], shape: box(wide, tall, thick) });
  const laidOn = ({ at: [x, y, z] }, thick, size, from) => ({ at: [x, y - Math.sin(BACK) * (thick / 2 + 0.08), z + Math.cos(BACK) * (thick / 2 + 0.08)], turn: [BACK, 0, 0], size, from });

  const sheet = leaning(16.5, 20.8, 0.5, on + 0.4, 3);
  const mail = leaning(21, 25.4, 1.3, on + 1.6, 4);
  const board = leaning(33, 22.4, 1.3, on + 3, 3);
  const stand = (wide) => [
    { shape: box(wide, 0.7, 9), at: [0, on + 0.35, 0], tone: metal, edge: 0.7 },
    { shape: box(3, 12, 1.4), at: [0, on + 6, -2.6], tone: plastic, edge: 0.5 }
  ];
  const lid = -0.32;
  const forms = {
    agents: {
      parts: [
        { shape: box(5, 11.4, 10), at: [-8, on + 5.7, -2], tone: plastic },
        { shape: box(13.4, 8.6, 0.9), at: [3.2, on + 7.4, -5.4], tone: plastic },
        { shape: box(1.6, 3.4, 1), at: [3.2, on + 1.8, -5.9], tone: metal, edge: 0.4 },
        { shape: box(6.4, 0.6, 4), at: [3.2, on + 0.3, -5.6], tone: metal, edge: 0.6 },
        { shape: box(11, 0.7, 7.2), at: [2.6, on + 0.35, 7], tone: metal },
        { shape: box(11, 7, 0.45), at: [2.6, on + 3.9, 2.3], turn: [lid, 0, 0], tone: metal }
      ],
      faces: [
        { size: [5, 11.4], at: [-8, on + 5.7, 3.06], from: CUT.tower },
        { size: [12.6, 7.8], at: [3.2, on + 7.4, -4.9], from: CUT.desktop },
        { size: [10.3, 6.4], at: [2.6, on + 3.98, 2.6], turn: [lid, 0, 0], from: CUT.laptop },
        { size: [10.2, 6], at: [2.6, on + 0.78, 7.2], turn: LYING, from: CUT.keys }
      ]
    },
    suricata: {
      parts: [
        { shape: box(3, 18, 7), at: [-9.4, on + 9, 0], tone: metal },
        { shape: box(3, 18, 7), at: [9.4, on + 9, 0], tone: metal },
        { shape: box(22.6, 4.4, 7.8), at: [0, on + 20.2, 0], tone: metal }
      ],
      faces: [{ size: [21, 4.2], at: [0, on + 20.2, 3.98], from: CUT.beam }]
    },
    manager: { parts: [], faces: [] },
    alerts: {
      parts: [
        { ...leaning(16.5, 20.8, 0.5, on + 0.4, 1.2), tone: pale, edge: 0.7 },
        { ...leaning(16.5, 20.8, 0.5, on + 0.4, 2.1), tone: pale, edge: 0.7 },
        { ...sheet, tone: pale },
        { shape: box(12, 1.4, 7), at: [0, on + 0.7, 1.4], tone: metal, edge: 0.6 }
      ],
      faces: [laidOn(sheet, 0.5, [16.5, 20.8], CUT.sheet)]
    },
    filebeat: {
      turn: 0.27,
      parts: [
        { shape: roundedPlate(29, 1.5, 9.6, 1.2), at: [0, on + 6.2, 0], tone: plastic },
        { shape: box(29, 1.3, 0.7), at: [0, on + 7, 5], tone: metal },
        { shape: box(29, 1.3, 0.7), at: [0, on + 7, -5], tone: metal },
        ...[-11.5, 11.5].flatMap((x) => [-3.8, 3.8].map((z) => ({ shape: box(1.2, 5.6, 1.2), at: [x, on + 2.8, z], tone: metal, edge: 0.5 }))),
        ...[-13.4, 13.4].map((x) => ({ shape: rod(1, 9.2).rotateX(Math.PI / 2), at: [x, on + 6.2, 0], tone: pale, edge: 0.5 }))
      ],
      faces: [{ size: [28.4, 8.6], at: [0, on + 7.02, 0], turn: LYING, from: CUT.belt }]
    },
    elastic: {
      parts: [0, 1, 2].flatMap((layer) => [
        { shape: rod(10.6, 5.4, 48), at: [0, on + 2.7 + layer * 6.7, 0], tone: metal },
        ...(layer < 2 ? [{ shape: rod(9.4, 1.3, 48), at: [0, on + 6.05 + layer * 6.7, 0], tone: dark, edge: 0 }] : []),
        ...[-0.42, -0.18, 0.06].map((a) => ({ shape: box(1.5, 0.9, 0.5), at: [Math.sin(a) * 10.6, on + 2.7 + layer * 6.7, Math.cos(a) * 10.6], turn: [0, a, 0], tone: accent, edge: 0 }))
      ]),
      faces: []
    },
    logstash: {
      parts: [
        { shape: box(15, 9, 11), at: [0, on + 4.5, 0], tone: metal },
        { shape: rod(1.9, 5).rotateX(Math.PI / 2), at: [0, on + 3.4, 7.6], tone: plastic, edge: 0.6 },
        ...[-1, 1].map((side) => ({ shape: rod(1.9, 6).rotateX(Math.PI / 2).rotateY(-side * 0.6), at: [side * 6.6, on + 3.4, -7], tone: plastic, edge: 0.6 }))
      ],
      faces: [{ size: [14.4, 10.5], at: [0, on + 9.08, 0], turn: LYING, from: CUT.fork }]
    },
    email: { parts: [...stand(12), { ...mail, tone: plastic }], faces: [laidOn(mail, 1.3, [19.8, 24], CUT.mail)], screen: true },
    kibana: { parts: [...stand(16), { ...board, tone: plastic }], faces: [laidOn(board, 1.3, [31.6, 21.4], CUT.board)], screen: true }
  };

  const built = {};
  const order = Object.keys(NODES);
  order.forEach((key, i) => {
    const spec = NODES[key];
    const form = forms[key];
    const node = new THREE.Group();
    node.position.set(spec.at[0], MIDDLE, spec.at[1]);
    const machine = new THREE.Group();
    machine.position.y = -MIDDLE;
    machine.rotation.y = form.turn || 0;
    node.add(machine);

    const body = assembled([base, ...form.parts], form.screen ? accent : line, 0.85);
    body.userData.round = true;
    body.userData.tall = spec.tall;
    machine.add(body);
    if (form.faces.length > 0) {
      const faces = pasted(picture, form.faces);
      // The two outputs are screens: they give off light and take none, and they carry what they are for. Named, so the site check can
      // look at what is on them.
      if (form.screen) {
        faces.userData.screen = spec.label;
        // The camera leaves over them, and takes them behind the page's words on the way.
        faces.userData.fadesBehindText = true;
      }
      machine.add(faces);
    }
    if (key === "manager") {
      const appliance = new THREE.Group();
      appliance.add(managerBody(palette, accent), managerFrame(accent));
      appliance.scale.setScalar(0.68);
      appliance.position.y = BASE_TALL + 19.4 * 0.68;
      machine.add(appliance);
    }

    // Wide in the set's own units, because that is what the far-off rule in lit.js reads: at 40 the two furthest names were taken for too
    // distant to be naming anything, and in a short window a third went with them.
    const label = nameplate(spec.label, spec.sub, accent, palette.deep, 74, true);
    // Three of the nine name the whole flow, and those are the ones a phone keeps.
    label.userData.primary = spec.label === "Wazuh Manager" || spec.label === "Elasticsearch" || spec.label === "Logstash";
    label.position.set(spec.name[0], spec.name[1] - MIDDLE, spec.name[2]);
    label.userData.names = new THREE.Vector3(Math.sign(spec.name[0]) * Math.min(Math.abs(spec.name[0]) * 0.4, 9), Math.min(spec.tall, spec.name[1] - 6) - MIDDLE, 0);
    node.add(label);
    group.add(node);

    const surfaces = [];
    machine.traverse((part) => { if (part.material) surfaces.push(part.material); });
    built[key] = { node, label, surfaces, at: i / order.length };
  });

  // The light curtain in Suricata's gate, which every packet on the network cable goes through.
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(15.8, 17.4), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  curtain.userData.emits = true;
  curtain.position.y = on + 8.8 - MIDDLE;
  built.suricata.node.add(curtain);

  // Pages riding Filebeat's belt.
  const pages = new THREE.InstancedMesh(box(5, 0.3, 6.4), new THREE.MeshBasicMaterial({ color: pale }), 4);
  pages.position.set(NODES.filebeat.at[0], on + 7.4, NODES.filebeat.at[1]);
  pages.rotation.y = forms.filebeat.turn;
  pages.userData.ambient = true;
  group.add(pages);

  // A ring let into every base, which is how a part shows that the flow has reached it.
  const rings = new THREE.InstancedMesh(new THREE.RingGeometry(BASE - 1.9, BASE - 0.9, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(), order.length);
  rings.userData.emits = true;
  rings.userData.ambient = true;
  const placed = new THREE.Object3D();
  order.forEach((key, i) => {
    placed.position.set(NODES[key].at[0], BASE_TALL + 0.08, NODES[key].at[1]);
    placed.updateMatrix();
    rings.setMatrixAt(i, placed.matrix);
    rings.setColorAt(i, face);
  });
  group.add(rings);
  const ringOff = lightRoom ? lifted(face, -0.16) : lifted(face, 0.05);
  const ringOn = accent.clone().multiplyScalar(lightRoom ? 1 : 1.2);
  const ringColour = new THREE.Color();

  // --- the cables ---
  //
  // All eight in one buffer and all their beads in another. EDGES is in flow order and every cable is the same number of points, so the
  // first n cables are the first n * pointsPerEdge points of the buffer and setDrawRange reveals them one at a time: still one draw
  // call, and each cable arrives with the part it reaches.
  const paths = EDGES.map(([fromKey, toKey], i) => {
    const from = new THREE.Vector3(NODES[fromKey].at[0], CABLE_UP, NODES[fromKey].at[1]);
    const to = new THREE.Vector3(NODES[toKey].at[0], CABLE_UP, NODES[toKey].at[1]);
    const along = to.clone().sub(from);
    const length = along.length();
    along.normalize();
    const bow = new THREE.Vector3(-along.z, 0, along.x).multiplyScalar(length * BOW[i]);
    const middle = from.clone().lerp(to, 0.5).add(bow);
    // From the rim of one base to the rim of the next, leaving and arriving the way the bow points.
    const rim = (centre) => centre.clone().add(middle.clone().sub(centre).normalize().multiplyScalar(BASE - 0.4));
    const curve = new THREE.QuadraticBezierCurve3(rim(from), middle, rim(to));
    return { curve, offset: random() };
  });
  const edgePoints = paths.map(({ curve }) => new THREE.TubeGeometry(curve, 26, 1.05, 7).toNonIndexed().attributes.position.array);
  const pointsPerEdge = edgePoints[0].length / 3;
  const run = new Float32Array(edgePoints.length * edgePoints[0].length);
  edgePoints.forEach((points, i) => run.set(points, i * points.length));
  const edges = new THREE.Mesh(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(run, 3)),
    new THREE.MeshBasicMaterial({ color: accent.clone().lerp(face, lightRoom ? 0.2 : 0.35) })
  );
  // This is the wiring the act's heading names, and checkFilmSequenceWiring asks two things of
  // it: that it is drawn at the frame the act opens on, and that nothing drawn here reaches a
  // node that is not drawn. joins says which two nodes each edge runs between, in buffer order.
  edges.userData.tall = 0;
  edges.userData.connective = true;
  edges.userData.stride = pointsPerEdge;
  edges.userData.joins = EDGES.map(([fromKey, toKey]) => [built[fromKey].node, built[toKey].node]);
  group.add(edges);

  const beadAt = new Float32Array(EDGES.length * BEADS_EACH * 3);
  const beads = motes(Array.from(beadAt), accent, 7, 0.95);
  beads.geometry.setAttribute("position", new THREE.BufferAttribute(beadAt, 3));
  // Same reason as the swarm in act two: an exact bounding sphere per frame is a second pass
  // over every point for a frustum test on something that is always in shot.
  beads.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 220);
  beads.frustumCulled = false;
  if (lightRoom) beads.material.blending = THREE.NormalBlending;
  group.add(beads);

  const dust = [];
  for (let i = 0; i < 480; i++) dust.push((random() - 0.5) * 300, random() * 90, 90 - random() * 280);
  const air = motes(dust, line, 1, 0.28);
  air.userData.ambient = true;
  group.add(air);

  group.scale.setScalar(0.73);
  group.rotation.y = -0.28;

  const bead = new THREE.Vector3();
  const powered = {};

  return {
    group,
    hold: HOLD,
    floor: 0,
    // The cable from the rack room goes through Suricata's gate on its way to the machines that report, because that is what Suricata
    // is: something the network's own traffic passes through. The one that leaves goes out from behind Logstash.
    run: {
      in: [[62, CABLE_UP, 170], [52, CABLE_UP, 110], [46.8, CABLE_UP, 76], [46, on + CABLE_UP, 62], [45.6, on + CABLE_UP, 44], [41, CABLE_UP, 30], [28, CABLE_UP, 25], [16, CABLE_UP, 33], [8, CABLE_UP + 0.4, 43]].map((p) => new THREE.Vector3(...p)),
      out: [[4, CABLE_UP, -126], [1, CABLE_UP, -142], [-12, CABLE_UP, -168], [-38, CABLE_UP, -204]].map((p) => new THREE.Vector3(...p))
    },
    // The camera looks straight down the track and does not turn towards the flow, so the two big screens it flies to next come up on
    // the right, clear of this act's four columns while they scroll away.
    aimFollow: 0,
    // This act is a sequence, so a reader has to be able to see most of it at once. Nine nodes
    // strung out over more depth than the frame holds is nine details, not a flow.
    partsTogether: 0.7,
    update(t, p, camera) {
      // The whole flow stands there from the first frame, dark, and lights up in the direction the data goes: a part's ring, its own
      // surfaces and its name come up as the flow reaches it, and the cable to it is drawn as it does. The first four are lit when the
      // act arrives, which is the frame its heading is read beside.
      const drawn = clamp01(p * 1.12 + 0.44);
      order.forEach((key, i) => {
        const item = built[key];
        const k = ease(clamp01((drawn - item.at * 0.8) / 0.18));
        powered[key] = k;
        const shown = lightRoom ? 0.86 + 0.14 * k : 0.34 + 0.66 * k;
        for (const surface of item.surfaces) surface.color.setScalar(shown);
        // A name lets go as the camera comes over the part it names, or its line would hang down past the lens. And it waits until the
        // camera is out of the rack room: a name is drawn over everything, so from in there these would hang in front of the cabinets.
        const ahead = camera ? camera.position.z - item.node.getWorldPosition(bead).z : 100;
        item.label.material.opacity = k * clamp01((ahead - 46) / 14) * clamp01((285 - ahead) / 20);
        rings.setColorAt(i, ringColour.copy(ringOff).lerp(ringOn, k));
      });
      rings.instanceColor.needsUpdate = true;
      curtain.material.opacity = powered.suricata * (0.17 + Math.max(0, Math.sin(t * 2.6)) * 0.13);

      // How much of the wiring may be drawn: up to the first cable whose two ends are not both lit.
      let wired = 0;
      while (wired < EDGES.length
        && powered[EDGES[wired][0]] >= EDGE_JOINS_AT
        && powered[EDGES[wired][1]] >= EDGE_JOINS_AT) wired++;
      edges.geometry.setDrawRange(0, wired * pointsPerEdge);
      edges.visible = wired > 0;
      beads.geometry.setDrawRange(0, wired * BEADS_EACH);
      beads.visible = wired > 0;
      paths.forEach(({ curve, offset }, i) => {
        for (let b = 0; b < BEADS_EACH; b++) {
          curve.getPoint((t * 0.32 + offset + b / BEADS_EACH) % 1, bead);
          beadAt.set([bead.x, bead.y + 0.8, bead.z], (i * BEADS_EACH + b) * 3);
        }
      });
      beads.geometry.attributes.position.needsUpdate = true;

      const belt = powered.filebeat > 0.5 ? t : 0;
      for (let i = 0; i < 4; i++) {
        placed.position.set(12 - ((belt * 5 + i * 6.4) % 25.6), 0, 0);
        placed.updateMatrix();
        pages.setMatrixAt(i, placed.matrix);
      }
      pages.instanceMatrix.needsUpdate = true;
      air.rotation.y = t * 0.01;
    },
    // The whole map for the first third of the hold, then down and in over it.
    mod: (p) => {
      const settle = ease(clamp01(p / 0.34));
      const enter = ease(clamp01((p - 0.34) / 0.66));
      return {
        dx: -8 - 2 * settle + 4 * enter,
        dy: 104 - 4 * settle - 6 * enter,
        dz: 130 - 4 * settle - 5 * enter,
        df: 0
      };
    }
  };
}
