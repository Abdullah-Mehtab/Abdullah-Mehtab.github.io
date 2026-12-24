// ABOUTME: Act I's set: the Raspberry Pi 5 the whole project runs on, lying on a work mat while its cooler comes down onto it.
// ABOUTME: Every part is where the maker's own drawing puts it, one set unit to the millimetre.
//
// The hardware is not decoration here. Cyber Sentinel's own repository says it runs on a
// Raspberry Pi 5 under Kali Linux, and the fact a full SIEM fits on a 85mm board is the
// project's actual claim. So the title act is the board, and the camera looks down on it.
//
// Places and sizes are read off Raspberry Pi's mechanical drawing of the board and its product brief for the Active Cooler, both on
// datasheets.raspberrypi.com. Its logo is left off, being its own.
import { LIGHT_FROM, THREE, assembled, clamp01, ease, glow, motes, nameplate, painted, pasted, roundedPlate, roundedShape, seeded } from "../kit.js";
import { hex, materials, readyPicture } from "../materials.js";

const BOARD_W = 85;
const BOARD_D = 56;
const BOARD_THICK = 1.4;
const BOARD_CORNER = 3;
const MAT = { across: 106, thick: 1.6, deep: 82 };
const STANDOFF = 6;
// The height of the board's top face. Everything standing on it is measured up from here.
const TOP = MAT.thick + STANDOFF + BOARD_THICK;

// The drawing measures across and down from the corner by the pin header. The set measures from the middle of the board.
const at = (across, up, down) => [across - BOARD_W / 2, up, down - BOARD_D / 2];

// How far the board is turned on its mat. Square to the reader, the Ethernet and USB sockets show their blank sides, and those
// sockets are what a stranger knows a Raspberry Pi by. Turned this far, the camera, which stands to the left, sees into them and
// along the edge with the display and power sockets at about the same angle.
const TURN = -1.2;
// How far the set itself is turned to meet the camera, as act two's room is. The board's own turn is on top of it.
const FACING = -0.36;

// Which way a shadow falls on the board and its mat: away from the light, seen from the board's own corner.
const AWAY = [
  -(LIGHT_FROM.x * Math.cos(TURN) - LIGHT_FROM.z * Math.sin(TURN)),
  -(LIGHT_FROM.x * Math.sin(TURN) + LIGHT_FROM.z * Math.cos(TURN))
];

// What stands on the board: across, down, and its width, height and depth, in the drawing's millimetres, then what it is made of.
const STANDING = [
  [12.5, 13.7, 10.4, 2.1, 13.2, "metal"],    // the wireless module's can
  [33.15, 16.95, 14.5, 1.1, 10.1, "chip"],   // memory
  [33.15, 33.2, 17, 2.4, 17, "metal"],       // BCM2712, under its heat spreader
  [58.35, 21.05, 12.1, 1.1, 12.1, "chip"],   // the chip the ports hang from
  [11.2, 40.8, 6, 1, 6, "chip"],             // power management
  [6.6, 33.9, 2, 1.8, 2.6, "plastic"],
  [9.1, 33.9, 2, 1.8, 2.6, "plastic"],
  [13.2, 33.9, 2, 1.8, 2.6, "plastic"],
  [15.7, 33.9, 2, 1.8, 2.6, "plastic"],
  [2.85, 26, 3.3, 2.6, 10.6, "plastic"],     // the PCIe ribbon socket
  [48.75, 47.5, 3.1, 2.6, 15.6, "plastic"],  // the two camera and display ribbon sockets
  [54.95, 47.5, 3.1, 2.6, 15.6, "plastic"],
  [32.35, 52, 5.5, 4, 3.1, "plastic"],
  [18.95, 51.2, 4, 4, 2.9, "plastic"],
  [67.5, 12, 4.4, 4.6, 7.3, "plastic"],      // the fan socket
  [66.6, 4, 3.2, 3, 5.9, "plastic"],
  [61.55, 46.4, 5.3, 2.4, 5, "plastic"],     // the four pins power can come in by over the network cable
  [1.3, 37.6, 3.4, 2.4, 4.6, "metal"],       // the power button
  [32.5, 3.5, 50.65, 2.5, 4.85, "plastic"],  // the base of the pin header
  [11.2, 53.55, 8.9, 3.2, 7.5, "metal"],     // USB-C, which powers it
  [25.8, 53.2, 6.6, 3.4, 8.6, "metal"],      // the two micro-HDMI sockets
  [39.2, 53.2, 6.6, 3.4, 8.6, "metal"],
  [79.5, 9, 17.4, 15.9, 13.3, "metal"],      // USB 2
  [79.5, 26.9, 17.4, 15.9, 13.3, "metal"],   // USB 3
  [77.35, 45.8, 21.3, 13.4, 15.9, "metal"]   // Ethernet
];

// The picture every painted face is cut from. The board's own top face is most of it, at 16 dots to the millimetre, and the mat is the
// rest, at 9.
const DOTS = 16;
const MAT_DOTS = 9;
const PICTURE = { width: 2048, height: 1664 };
const CUT = {
  top: [0, 0, BOARD_W * DOTS, BOARD_D * DOTS],
  mat: [0, 904, MAT.across * MAT_DOTS, MAT.deep * MAT_DOTS],
  usb2: [1376, 0, 264, 288],
  usb3: [1656, 0, 264, 288],
  ethernet: [1376, 304, 286, 241],
  usbc: [1680, 304, 214, 77],
  hdmi: [1680, 400, 158, 82],
  soc: [1376, 560, 340, 340],
  memory: [1730, 560, 232, 162],
  ports: [1730, 740, 194, 194]
};

function boardPicture({ board, metal, mouth, chip, mat, matLine, accent, tongue }) {
  const picture = painted(PICTURE.width, PICTURE.height, (g) => {
    // Runs `draw` with the drawing's own units: millimetres from the corner by the header.
    const inside = ([left, top, wide, tall], dots, draw) => {
      g.save();
      g.beginPath();
      g.rect(left, top, wide, tall);
      g.clip();
      g.translate(left, top);
      g.scale(dots, dots);
      draw(wide / dots, tall / dots);
      g.restore();
    };
    const box = (colour, x, y, w, h) => { g.fillStyle = colour; g.fillRect(x, y, w, h); };
    // A soft shadow and nothing else: what casts it is drawn far off the picture. A canvas measures a shadow in its own dots whatever
    // the scale, which is why this has to be told how many there are to the millimetre.
    const shadow = (dots, x, y, w, h, spread, strength) => {
      const off = PICTURE.width * 2;
      g.shadowColor = `rgba(0, 0, 0, ${strength})`;
      g.shadowBlur = spread * dots;
      g.shadowOffsetX = off;
      g.fillStyle = "#000";
      g.fillRect(x - off / dots, y, w, h);
      g.shadowColor = "transparent";
      g.shadowOffsetX = 0;
    };

    inside(CUT.top, DOTS, (w, h) => {
      box(board(0), 0, 0, w, h);

      // Copper runs, in bundles that stay parallel through every bend: one path stroked from wide to narrow, copper and board by turns.
      const run = (points, pairs, pitch = 0.62, line = 0.2) => {
        g.lineJoin = "miter";
        const stroke = (colour, width) => {
          g.beginPath();
          points.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
          g.strokeStyle = colour;
          g.lineWidth = width;
          g.stroke();
        };
        for (let k = pairs - 1; k >= 0; k--) {
          stroke(board(0.045), (2 * k + 1) * pitch + line);
          stroke(board(0), (2 * k + 1) * pitch - line);
        }
      };
      run([[33, 21], [33, 26]], 10);
      run([[41, 30], [45.5, 30], [51, 24.5], [54, 24.5]], 5);
      run([[41, 36.5], [44, 36.5], [47, 39.5], [47, 41]], 3);
      run([[41, 34.2], [47, 34.2], [53.5, 40.7], [53.5, 42]], 2);
      run([[29.5, 41], [29.5, 44], [26, 47.5], [26, 50]], 3);
      run([[37, 41], [37, 44], [39.4, 46.4], [39.4, 50]], 3);
      run([[63, 18], [66.5, 18], [70, 14.5], [73, 14.5]], 3);
      run([[63, 23.6], [67, 23.6], [69, 25.6], [73, 25.6]], 3);
      run([[60, 26], [60, 28.5], [63, 31.5]], 2);
      run([[65.5, 34], [69, 37.5], [69, 41]], 2);
      run([[56, 16], [56, 12], [52, 8], [22, 8]], 3);
      run([[60.5, 16], [60.5, 11.5], [57, 8], [57, 5]], 2);
      run([[14, 41], [19, 41], [24, 36], [26, 36]], 2, 0.9, 0.42);
      run([[11, 44], [11, 50]], 2, 0.9, 0.42);
      run([[17, 12], [21, 12], [26, 17], [27, 17]], 2);
      run([[4, 26], [18, 26], [22, 30], [26, 30]], 3);

      // Where a run changes sides, and the ground stitched along the edges.
      g.fillStyle = board(0.09);
      const random = seeded(5);
      for (let i = 0; i < 150; i++) {
        g.beginPath();
        g.arc(4 + random() * (w - 20), 7 + random() * (h - 12), 0.24, 0, Math.PI * 2);
        g.fill();
      }
      for (let x = 7; x < w - 18; x += 2.6) box(board(0.06), x, h - 1.1, 0.5, 0.5);

      // The two rows of pads at the foot of every chip, and the small parts around them.
      const feet = (x, y, wide, tall, every = 0.8) => {
        for (let k = -wide / 2 + 0.6; k < wide / 2 - 0.3; k += every) for (const side of [-1, 1]) box(metal(0.1), x + k, y + side * (tall / 2 + 0.55) - 0.35, 0.34, 0.7);
        for (let k = -tall / 2 + 0.6; k < tall / 2 - 0.3; k += every) for (const side of [-1, 1]) box(metal(0.1), x + side * (wide / 2 + 0.55) - 0.35, y + k, 0.7, 0.34);
      };
      feet(11.2, 40.8, 6, 6);
      feet(58.35, 21.05, 12.1, 12.1, 1.1);
      const speck = (x, y, lying) => {
        const [a, b] = lying ? [1.3, 0.7] : [0.7, 1.3];
        box(metal(0.14), x, y, a, b);
        box(chip, x + (lying ? 0.35 : 0), y + (lying ? 0 : 0.35), lying ? 0.6 : 0.7, lying ? 0.7 : 0.6);
      };
      for (let i = 0; i < 7; i++) speck(43.2, 25 + i * 2.1, true);
      for (let i = 0; i < 6; i++) speck(46.4 + i * 2, 29.6, false);
      for (let i = 0; i < 5; i++) speck(20.6, 34 + i * 2, true);
      for (let i = 0; i < 6; i++) speck(24 + i * 3, 43.4, false);
      for (let i = 0; i < 4; i++) speck(5 + i * 2.7, 46.8, false);
      for (let i = 0; i < 5; i++) speck(19.8, 9 + i * 2.2, true);
      for (let i = 0; i < 5; i++) speck(66.4 + (i % 2) * 1.6, 18.6 + i * 1.7, false);

      // The outline each chip is set in, and the printed names a person reads the board by.
      g.strokeStyle = metal(0.3);
      g.lineWidth = 0.22;
      for (const [x, y, wide, tall] of [[33.15, 16.95, 15.8, 11.4], [33.15, 33.2, 18.6, 18.6], [58.35, 21.05, 14.6, 14.6], [11.2, 40.8, 8.6, 8.6]]) g.strokeRect(x - wide / 2, y - tall / 2, wide, tall);
      g.fillStyle = metal(0.34);
      g.textBaseline = "middle";
      const print = (words, x, y, size, turned) => {
        g.save();
        g.translate(x, y);
        if (turned) g.rotate(turned);
        g.font = `600 ${size}px Archivo, 'Segoe UI', sans-serif`;
        g.fillText(words, 0, 0);
        g.restore();
      };
      print("Raspberry Pi 5", 41.6, 8.6, 1.9);
      print("USB-C", 7.4, 48.2, 1.2);
      print("HDMI0", 22.4, 47.4, 1.2);
      print("HDMI1", 41.2, 47.4, 1.2);
      print("PCIe", 5.6, 21.4, 1.2);
      print("CAM/DISP", 51.9, 54.4, 1.2, -Math.PI / 2);
      print("USB 2.0", 69.2, 3.2, 1.1);
      print("USB 3.0", 66.4, 29.2, 1.1);
      print("ETHERNET", 66.2, 36.6, 1.1);

      // The four fixing holes, in their rings.
      for (const [x, y] of [[3.5, 3.5], [61.5, 3.5], [3.5, 52.5], [61.5, 52.5], [61.5, 9.5], [3.5, 46.5]]) {
        g.fillStyle = metal(0.2);
        g.beginPath();
        g.arc(x, y, y === 9.5 || y === 46.5 ? 2 : 2.9, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = mouth;
        g.beginPath();
        g.arc(x, y, 1.4, 0, Math.PI * 2);
        g.fill();
      }

      // What the parts keep the light off: tight where each one meets the board, and longer away from the light.
      for (const [x, y, wide, tall, deep] of STANDING) {
        shadow(DOTS, x - wide / 2 + AWAY[0] * tall * 0.55, y - deep / 2 + AWAY[1] * tall * 0.55, wide, deep, Math.min(6, 1.2 + tall * 0.5), 0.5);
        shadow(DOTS, x - wide / 2, y - deep / 2, wide, deep, 0.9, 0.7);
      }
    });

    inside(CUT.mat, MAT_DOTS, (w, h) => {
      box(mat, 0, 0, w, h);
      g.strokeStyle = matLine;
      g.lineWidth = 0.3;
      g.beginPath();
      g.roundRect(2.4, 2.4, w - 4.8, h - 4.8, 3.4);
      g.stroke();
      const left = (w - BOARD_W) / 2;
      const top = (h - BOARD_D) / 2;
      // The board stands a finger's width off the mat, so its shadow is soft and lies to one side. The sockets stand highest, and
      // throw it furthest.
      shadow(MAT_DOTS, left + AWAY[0] * 4, top + AWAY[1] * 4, BOARD_W, BOARD_D, 9, 0.75);
      shadow(MAT_DOTS, left + 66 + AWAY[0] * 10, top + 2 + AWAY[1] * 10, 22, 52, 11, 0.6);
      shadow(MAT_DOTS, left + 88 + AWAY[0] * 6, top + 40 + AWAY[1] * 6, 19, 11.6, 5, 0.65);
      for (const [x, y] of [[3.5, 3.5], [61.5, 3.5], [3.5, 52.5], [61.5, 52.5]]) shadow(MAT_DOTS, left + x - 2.4, top + y - 2.4, 4.8, 4.8, 2.4, 0.8);

      // A printed rule along the edge a reader sees: the board's own length, marked off in millimetres.
      g.translate(left, top + BOARD_D + 1.2);
      g.fillStyle = metal(0.26);
      for (let mark = 0; mark <= BOARD_W; mark++) g.fillRect(mark - 0.1, 0, 0.2, mark % 10 === 0 || mark === BOARD_W ? 3.2 : mark % 5 === 0 ? 2.3 : 1.3);
      g.font = "500 2.3px 'IBM Plex Mono', ui-monospace, monospace";
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (let mark = 0; mark <= 80; mark += 10) g.fillText(String(mark), mark, 5);
      // The whole length, measured the way a drawing does it: a line between two ticks with its figure in the middle.
      g.fillStyle = accent;
      g.fillRect(0, 8.35, BOARD_W / 2 - 7, 0.32);
      g.fillRect(BOARD_W / 2 + 7, 8.35, BOARD_W / 2 - 7, 0.32);
      g.fillRect(-0.16, 7.1, 0.32, 2.8);
      g.fillRect(BOARD_W - 0.16, 7.1, 0.32, 2.8);
      g.font = "600 3.1px Archivo, 'Segoe UI', sans-serif";
      g.fillText("85 mm", BOARD_W / 2, 8.6);
    });

    // Two sockets one over the other: a dark mouth each, with the tongue that carries its contacts.
    const usb = (cut, colour) => inside(cut, 18, (w, h) => {
      box(metal(0.2), 0, 0, w, h);
      for (const top of [1.5, 8.9]) {
        box(mouth, 1.1, top, w - 2.2, 5.6);
        box(metal(0.3), 1.1, top, w - 2.2, 0.25);
        box(colour, 1.7, top + 0.75, w - 3.4, 1.9);
        for (let k = 0; k < 4; k++) box(metal(0.34), 3 + k * 2.4, top + 2.65, 1.1, 0.45);
      }
    });
    usb(CUT.usb2, metal(0.05));
    usb(CUT.usb3, tongue);
    inside(CUT.ethernet, 18, (w, h) => {
      box(metal(0.2), 0, 0, w, h);
      box(mouth, 1.8, 2.8, w - 3.6, h - 4.2);
      box(mouth, 5, h - 2, w - 10, 1.4);
    });
    inside(CUT.usbc, 24, (w, h) => {
      box(metal(0.2), 0, 0, w, h);
      g.fillStyle = mouth;
      g.beginPath();
      g.roundRect(0.45, 0.42, w - 0.9, h - 0.84, 1.1);
      g.fill();
      box(metal(0.1), 1.5, h / 2 - 0.28, w - 3, 0.56);
    });
    inside(CUT.hdmi, 24, (w, h) => {
      box(metal(0.2), 0, 0, w, h);
      g.fillStyle = mouth;
      g.beginPath();
      g.moveTo(0.5, 0.5);
      g.lineTo(w - 0.5, 0.5);
      g.lineTo(w - 0.5, 1.9);
      g.lineTo(w - 1.2, h - 0.5);
      g.lineTo(1.2, h - 0.5);
      g.lineTo(0.5, 1.9);
      g.fill();
      box(metal(0.1), 1.6, 1.35, w - 3.2, 0.5);
    });

    // The heat spreader: a raised middle between two rolled edges, and the name of the chip under it, which the callout points at.
    inside(CUT.soc, 20, (w, h) => {
      box(metal(0.2), 0, 0, w, h);
      for (const y of [2.7, h - 3]) {
        box(metal(0.3), 0, y - 0.45, w, 0.35);
        box(metal(0.06), 0, y, w, 0.45);
      }
      g.fillStyle = mouth;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = "600 2.9px Archivo, 'Segoe UI', sans-serif";
      g.fillText("BCM2712", w / 2, h / 2 - 0.8);
      g.font = "400 1.3px 'IBM Plex Mono', ui-monospace, monospace";
      g.fillText("Cortex-A76 x4", w / 2, h / 2 + 1.9);
    });
    const chipTop = (cut, name) => inside(cut, 16, (w, h) => {
      box(chip, 0, 0, w, h);
      g.fillStyle = metal(0.16);
      g.beginPath();
      g.arc(1.4, 1.4, 0.45, 0, Math.PI * 2);
      g.fill();
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = "500 1.7px 'IBM Plex Mono', ui-monospace, monospace";
      g.fillText(name, w / 2, h / 2);
    });
    chipTop(CUT.memory, "LPDDR4X");
    chipTop(CUT.ports, "RP1");
  });
  return readyPicture(picture);
}

// The outline of the cooler's plate, across and down.
const COOLER_PLATE = [[6.9, 6.8], [59.4, 6.8], [63.8, 9], [63.8, 35.5], [61.2, 37.9], [46.2, 37.9], [37.6, 46.5], [6.5, 46.9], [4.7, 49.4], [0.8, 48.2], [0.8, 44.7], [6.9, 38.1]];

// The shadow the cooler lays on the board, darker and closer as it comes down.
function coolerShadow() {
  const picture = painted(340, 224, (g, w) => {
    g.shadowColor = "#000";
    g.shadowBlur = 26;
    g.shadowOffsetX = w * 2;
    g.beginPath();
    COOLER_PLATE.forEach(([x, y], i) => (i === 0 ? g.moveTo(x * 4 - w * 2, y * 4) : g.lineTo(x * 4 - w * 2, y * 4)));
    g.fill();
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W, BOARD_D), new THREE.MeshBasicMaterial({ map: picture, transparent: true, opacity: 0, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = TOP + 0.12;
  return mesh;
}

// The cooler, resting at y 0 on its own plate: 63.5mm by 42.5mm, six rows of nine fins, and a blower in a housing beside them.
function buildCooler({ tones, line }) {
  const cooler = new THREE.Group();
  const plate = new THREE.Shape(COOLER_PLATE.map(([across, down]) => new THREE.Vector2(across - BOARD_W / 2, -(down - BOARD_D / 2))));
  const plateShape = new THREE.ExtrudeGeometry(plate, { depth: 1.4, bevelEnabled: false });
  plateShape.rotateX(-Math.PI / 2);

  const housing = roundedShape(30, 30, 1.6);
  housing.holes.push(new THREE.Path().absarc(-0.8, 0.7, 10.6, 0, Math.PI * 2, true));
  const housingShape = new THREE.ExtrudeGeometry(housing, { depth: 6.8, bevelEnabled: false, curveSegments: 18 });
  housingShape.rotateX(-Math.PI / 2);

  const fin = new THREE.BoxGeometry(2.1, 7.8, 3);
  const screw = new THREE.CylinderGeometry(1.7, 1.7, 0.7, 32);
  const spring = new THREE.CylinderGeometry(2.1, 2.1, 6.4, 20);
  const head = new THREE.CylinderGeometry(3.1, 3.1, 2.2, 6);
  const parts = [
    { shape: plateShape, at: [0, 0, 0], tone: tones.cooler },
    { shape: housingShape, at: at(42.4, 1.4, 22.9), tone: tones.housing }
  ];
  for (const across of [8.24, 11.8, 15.2, 18.6, 22, 25.4]) {
    for (let row = 0; row < 9; row++) parts.push({ shape: fin, at: at(across, 5.3, 8.35 + row * 4.65), tone: tones.cooler, edge: 0.4 });
  }
  for (const [across, down] of [[31.4, 9.6], [54.3, 10.3], [54.3, 35.5], [30.6, 35.6]]) parts.push({ shape: screw, at: at(across, 8.5, down), tone: tones.cooler, edge: 0.6 });
  for (const [across, down] of PUSH_PINS) {
    parts.push({ shape: spring, at: at(across, 4.6, down), tone: tones.plastic, edge: 0.3 });
    parts.push({ shape: head, at: at(across, 8.9, down), tone: tones.pale, edge: 0.7 });
  }
  // The blower's own lead, with its plug hanging over the socket it goes down into.
  const lead = new THREE.CatmullRomCurve3([at(55, 7, 12), at(59.5, 10.5, 11), at(64.5, 12, 11.6), at(67.5, 8.5, 12)].map((p) => new THREE.Vector3(...p)));
  parts.push({ shape: new THREE.TubeGeometry(lead, 14, 0.9, 8), at: [0, 0, 0], tone: tones.plastic, edge: 0 });
  parts.push({ shape: new THREE.BoxGeometry(3.4, 3.4, 6), at: at(67.5, 5.4, 12), tone: tones.pale, edge: 0.6 });
  cooler.add(assembled(parts, line, 0.8));

  // The blower: a hub and a ring of blades set at a slant, over the dark of the housing's floor.
  const blade = new THREE.BoxGeometry(3.9, 4.6, 0.7);
  const blades = [
    { shape: new THREE.CylinderGeometry(6, 6, 5.6, 32), at: [0, 0, 0], tone: tones.chip, edge: 0.9 },
    { shape: new THREE.CylinderGeometry(10.5, 10.5, 0.4, 32), at: [0, -2.7, 0], tone: tones.dark, edge: 0 }
  ];
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * Math.PI * 2;
    blades.push({ shape: blade, at: [Math.cos(a) * 8, 0.1, -Math.sin(a) * 8], turn: [0, a + 0.6, 0], tone: tones.blade, edge: 0.5 });
  }
  const rotor = assembled(blades, line, 0.7);
  rotor.position.set(...at(41.6, 4.6, 22.2));
  cooler.add(rotor);
  return { cooler, rotor };
}

// Half the thickness of the network cable, which is how high its middle is when it lies on the ground.
const RUN_UP = 1.2;
// The two spring pins that hold the cooler down, which the board has its own holes for.
const PUSH_PINS = [[3.5, 46.5], [61.5, 9.5]];
// How high over its place the cooler starts, and how high its plate rests: on the heat spreader, over everything lower.
const COOLER_RISE = 19;
const COOLER_REST = TOP + 3;
// How much of the act the camera spends at the board before it flies to the rack room. The act's height is in the page's own stylesheet.
const HOLD = 0.66;

export function buildBoard(palette) {
  const group = new THREE.Group();
  const accent = palette.accents[0];
  const { face, lightRoom } = palette;
  const random = seeded(11);
  const made = materials(palette);
  const { lifted, inked, line } = made;

  // The board itself is the one thing here with a colour of its own, and it is the theme's.
  const boardColour = lightRoom ? lifted(face, -0.3).lerp(accent, 0.3) : lifted(face, -0.012).lerp(accent, 0.13);
  const tones = {
    ...made,
    board: boardColour,
    cooler: lifted(face, lightRoom ? -0.16 : 0.085),
    housing: lightRoom ? inked(0.5) : lifted(face, 0.05),
    blade: lightRoom ? inked(0.3) : lifted(face, 0.1)
  };

  // --- the bench: the mat, the board on its four posts, and everything soldered to it ---
  const bench = new THREE.Group();
  bench.rotation.y = TURN - FACING;
  group.add(bench);
  group.rotation.y = FACING;

  const parts = [
    { shape: roundedPlate(MAT.across, MAT.thick, MAT.deep, 5), at: [0, MAT.thick / 2, 0], tone: tones.mat, edge: 0.7 },
    { shape: roundedPlate(BOARD_W, BOARD_THICK, BOARD_D, BOARD_CORNER), at: [0, TOP - BOARD_THICK / 2, 0], tone: tones.board }
  ];
  const post = new THREE.CylinderGeometry(2.6, 2.6, STANDOFF, 6);
  const screw = new THREE.CylinderGeometry(2.4, 2.4, 1.1, 32);
  for (const [across, down] of [[3.5, 3.5], [61.5, 3.5], [3.5, 52.5], [61.5, 52.5]]) {
    parts.push({ shape: post, at: at(across, MAT.thick + STANDOFF / 2, down), tone: tones.metal, edge: 0.5 });
    parts.push({ shape: screw, at: at(across, TOP + 0.55, down), tone: tones.pale, edge: 0.5 });
  }
  for (const [across, down, wide, tall, deep, material] of STANDING) {
    parts.push({ shape: new THREE.BoxGeometry(wide, tall, deep), at: at(across, TOP + tall / 2, down), tone: tones[material], edge: material === "metal" ? 0.85 : 0.5 });
  }
  parts.push({ shape: new THREE.BoxGeometry(5.8, 0.9, 5.8), at: at(64, TOP + 0.45, 32.4), turn: [0, Math.PI / 4, 0], tone: tones.chip, edge: 0.5 });
  // The lip each USB housing is folded out into, round its two mouths.
  for (const down of [9, 26.9]) parts.push({ shape: new THREE.BoxGeometry(0.9, 16.6, 14.6), at: at(88.1, TOP + 8, down), tone: tones.metal });
  // The pin header: two rows of twenty.
  const pin = new THREE.BoxGeometry(0.64, 8.6, 0.64);
  for (let i = 0; i < 20; i++) {
    for (const side of [-1.27, 1.27]) parts.push({ shape: pin, at: at(32.5 + (i - 9.5) * 2.54, TOP + 4.3, 3.5 + side), tone: tones.pale, edge: 0 });
  }
  for (const across of [-1.27, 1.27]) for (const down of [-1.27, 1.27]) parts.push({ shape: pin, at: at(61.55 + across, TOP + 4.3, 46.4 + down), tone: tones.pale, edge: 0 });
  // The network cable's plug, in the Ethernet socket.
  parts.push({ shape: new THREE.BoxGeometry(11, 8, 11.6), at: at(92.4, TOP + 6.2, 45.8), tone: tones.plastic, edge: 0.8 });
  const boot = new THREE.CylinderGeometry(2.6, 3.3, 9, 20);
  boot.rotateZ(-Math.PI / 2);
  parts.push({ shape: boot, at: at(102.4, TOP + 6.2, 45.8), tone: tones.plastic, edge: 0.4 });
  const machine = assembled(parts, line, 0.8);
  // The mat is what meets the ground, and it is thin.
  machine.userData.tall = 4;
  bench.add(machine);

  const picture = boardPicture({
    // Lighter by so much than the board, and by so much than bare metal in shadow.
    board: (lighter) => hex(lifted(boardColour, lighter)),
    metal: (lighter) => hex(lifted(face, lightRoom ? -0.24 + lighter * 0.6 : lighter)),
    mouth: hex(lightRoom ? inked(0.9) : lifted(face, -0.07)),
    chip: hex(tones.chip), mat: hex(tones.mat), matLine: hex(lifted(tones.mat, lightRoom ? -0.12 : 0.05)),
    accent: hex(accent), tongue: hex(accent.clone().lerp(face, 0.55))
  });
  const LYING = [-Math.PI / 2, 0, 0];
  const FACES_RIGHT = [0, Math.PI / 2, 0];
  bench.add(pasted(picture, [
    { shape: roundedShape(BOARD_W, BOARD_D, BOARD_CORNER), at: [0, TOP + 0.06, 0], turn: LYING, from: CUT.top },
    { shape: roundedShape(MAT.across, MAT.deep, 5), at: [0, MAT.thick + 0.06, 0], turn: LYING, from: CUT.mat },
    { size: [17, 17], at: at(33.15, TOP + 2.46, 33.2), turn: LYING, from: CUT.soc },
    { size: [14.5, 10.1], at: at(33.15, TOP + 1.16, 16.95), turn: LYING, from: CUT.memory },
    { size: [12.1, 12.1], at: at(58.35, TOP + 1.16, 21.05), turn: LYING, from: CUT.ports },
    { size: [14.6, 16.6], at: at(88.61, TOP + 8, 9), turn: FACES_RIGHT, from: CUT.usb2 },
    { size: [14.6, 16.6], at: at(88.61, TOP + 8, 26.9), turn: FACES_RIGHT, from: CUT.usb3 },
    { size: [15.9, 13.4], at: at(88.06, TOP + 6.7, 45.8), turn: FACES_RIGHT, from: CUT.ethernet },
    { size: [8.9, 3.2], at: at(11.2, TOP + 1.6, 57.36), from: CUT.usbc },
    { size: [6.6, 3.4], at: at(25.8, TOP + 1.7, 57.56), from: CUT.hdmi },
    { size: [6.6, 3.4], at: at(39.2, TOP + 1.7, 57.56), from: CUT.hdmi }
  ].map((piece) => (piece.shape ? { ...piece, shape: new THREE.ShapeGeometry(piece.shape, 10) } : piece))));

  // --- the cooler ---
  const { cooler, rotor } = buildCooler({ tones, line });
  bench.add(cooler);
  const shadow = coolerShadow();
  bench.add(shadow);
  // Where it is going, while it is on its way: a line from each pin to its hole.
  const guides = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(PUSH_PINS.length * 6), 3)),
    new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0, depthWrite: false })
  );
  guides.frustumCulled = false;
  bench.add(guides);

  // --- the lights: the power light by the button, and the two on the network socket ---
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 3);
  lamps.userData.emits = true;
  const placed = new THREE.Object3D();
  [[at(1.1, TOP + 0.7, 42.7), [1.6, 1.4, 1.6]], [at(88.1, TOP + 11.9, 40.1), [0.5, 1.6, 2.6]], [at(88.1, TOP + 11.9, 51.5), [0.5, 1.6, 2.6]]].forEach(([where, size], i) => {
    placed.position.set(...where);
    placed.scale.set(...size);
    placed.updateMatrix();
    lamps.setMatrixAt(i, placed.matrix);
    lamps.setColorAt(i, face);
  });
  bench.add(lamps);
  const unlit = lifted(face, lightRoom ? -0.2 : 0.06);
  const lit = accent.clone().multiplyScalar(lightRoom ? 1 : 1.3);
  const lampColour = new THREE.Color();
  const powerGlow = glow(accent, 11, 0);
  powerGlow.position.set(...at(1.1, TOP + 1.4, 42.7));
  bench.add(powerGlow);

  // The camera leaves over the board, and while it does the board passes behind the page's words. It fades there like anything else.
  bench.traverse((node) => { if (node.isMesh) node.userData.fadesBehindText = true; });

  // --- callouts ---
  // Type has to be painted into a canvas to exist in a WebGL scene at all. Three labels, set
  // in the page's own display face, because a scene with no words in it reads as a screensaver.
  bench.updateMatrix();
  const onBench = (across, up, down) => new THREE.Vector3(...at(across, up, down)).applyMatrix4(bench.matrix);
  const callout = (words, sub, where, names) => {
    const mesh = nameplate(words, sub, accent, palette.deep, 44, true);
    mesh.position.set(...where);
    mesh.userData.names = names;
    group.add(mesh);
    return mesh;
  };
  const labels = [
    callout("BCM2712", "quad Arm Cortex-A76", [-2, 58, -43], onBench(33.15, TOP + 2.5, 33.2)),
    callout("2x20 GPIO", "header, 2.54mm pitch", [44, 46, -44], onBench(40, TOP + 8.6, 3.5)),
    callout("Kali Linux", "the whole SIEM, on 85mm", [4, 0, 79], onBench(62, MAT.thick, 65.6))
  ];
  // The one that names the set, kept on a phone where the others are dropped.
  labels[0].userData.primary = true;

  // --- air ---
  const dust = [];
  for (let i = 0; i < 420; i++) dust.push((random() - 0.5) * 280, 4 + random() * 110, (random() - 0.5) * 240);
  const air = motes(dust, line, 0.9, 0.3);
  air.userData.ambient = true;
  group.add(air);

  group.scale.setScalar(0.95);

  return {
    group,
    hold: HOLD,
    // The mat lies on the ground every set of this film stands on.
    floor: 0,
    // The network cable: out of the plug, down onto the ground, round the end of the board and away to the rack room.
    run: {
      out: [[106.9, TOP + 6.2, 45.8], [111, TOP + 5.4, 44.6], [118, 5.5, 38], [122, RUN_UP, 22], [120, RUN_UP, 2], [108, RUN_UP, -18], [84, RUN_UP, -31], [40, RUN_UP, -42]].map((p) => onBench(...p))
    },
    // An object, not a space. The reader is meant to see the whole board, so the frame audit
    // holds it inside the canvas.
    contained: true,
    // The camera turns only a little of the way towards it, which leaves the set in the right of the frame and the copy its left half.
    aimFollow: 0.2,
    update(t, p, camera) {
      // The cooler comes down onto the chip while the title is read, and the board comes on once it has landed: nobody runs a Pi 5
      // this hard without one.
      const seated = ease(clamp01((p - 0.043) / 0.287));
      cooler.position.y = COOLER_REST + (1 - seated) * COOLER_RISE;
      shadow.position.x = AWAY[0] * (1 - seated) * 12;
      shadow.position.z = AWAY[1] * (1 - seated) * 12;
      shadow.material.opacity = 0.3 + seated * 0.45;
      const running = clamp01((p - 0.301) / 0.072);
      rotor.rotation.y = running * t * 7;

      const lines = guides.geometry.attributes.position;
      PUSH_PINS.forEach(([across, down], i) => {
        lines.setXYZ(i * 2, ...at(across, cooler.position.y, down));
        lines.setXYZ(i * 2 + 1, ...at(across, TOP, down));
      });
      lines.needsUpdate = true;
      guides.material.opacity = 0.7 * clamp01((1 - seated) * 6);
      guides.visible = seated < 1;

      // The power light breathes; the network's two flicker, each on its own beat, as traffic does.
      const beats = [0.8 + Math.sin(t * 2.2) * 0.2, Math.sin(t * 9) > -0.4 ? 1 : 0.35, Math.sin(t * 5.3 + 1) > 0.1 ? 1 : 0.3];
      beats.forEach((beat, i) => lamps.setColorAt(i, lampColour.copy(unlit).lerp(lit, running * beat)));
      lamps.instanceColor.needsUpdate = true;
      powerGlow.material.opacity = running * beats[0] * (lightRoom ? 0.35 : 0.7);

      // The names let go as the camera sets off over the board. Read off the camera and not off p, which stands at 1 for a reader who
      // has asked for no motion and is still looking at the board.
      const watching = camera ? clamp01((camera.position.z - group.position.z - 116) / 10) : 1;
      for (const label of labels) label.material.opacity = ease(clamp01(p * 8.4 + 0.2)) * watching;
      air.rotation.y = t * 0.012;
    },
    // The whole board from above for the first third of the hold, then down and in, until the sockets have real size.
    mod: (p) => {
      const settle = ease(clamp01(p / 0.34));
      const enter = ease(clamp01((p - 0.34) / 0.66));
      return {
        dx: -8 - 2 * settle + 6 * enter,
        dy: 90 - 4 * settle - 9 * enter,
        dz: 82 - 3 * settle - 5 * enter,
        df: 0
      };
    }
  };
}
