// ABOUTME: The two sheets that are taped to the program: the data file, on its first page, and what it printed, on the page where the film ends.
// ABOUTME: What is written on them comes from run.js, and is written as the file and the console have it.
import { THREE, clamp01, ease, lerp, painted } from "../kit.js";
import { hex, readyPicture } from "../materials.js";
import { PAGE_H } from "./listing.js";
import { MONO, onPaper } from "./paper.js";
import { DATA_FILE, OUTPUT, THE_98 } from "./run.js";

// Things that lie on a page are pulled towards the camera by the depth test, in this order, or they flicker against it from far off.
const lies = (order) => ({ polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order * 4 });
const DOTS = 26;

// A sheet `w` by `h`, with `picture` on it, that hangs on a page and can go into it, or come out of it, at its foot. Nought is where that is.
//
//   name     what it is, for the site's checks of what is there to be read
//   bits     a bit of tape for each, as how far it is from the middle, from the top edge, and how straight
//   shadow   the soft dark on the page behind: how far it reaches past the sheet across and down, where it lies against the sheet, and how
//            strong it is. It is a picture: `dots` is its size, `box` the part of it that is dark, as shares of it from the left and the top,
//            and `soft` how many dots its edge takes to fade
function taped(name, picture, { w, h }, tones, light, { bits, shadow: { past, at, strength, dots, box: [left, top, wide, tall], soft } }) {
  // Drawn off the picture with only its shadow falling on it, which every browser blurs. Some leave a canvas's blur filter out.
  const dark = painted(...dots, (g, across, down) => {
    g.shadowColor = "#000";
    g.shadowBlur = soft * 2;
    g.shadowOffsetX = across * 2;
    g.fillRect(across * left - across * 2, down * top, across * wide, down * tall);
  });
  const hanging = () => new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0);
  const paper = new THREE.Mesh(hanging(), onPaper(new THREE.MeshBasicMaterial({ map: picture, ...lies(2) }), light));
  paper.userData.screen = name;
  const shadow = new THREE.Mesh(hanging(), new THREE.MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false, ...lies(1) }));
  shadow.userData.emits = true;
  const tape = onPaper(new THREE.MeshBasicMaterial({ color: tones.quiet, transparent: true, depthWrite: false, ...lies(3) }), light);
  const pieces = bits.map(({ turn }) => new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2).rotateZ(turn), tape));
  const group = new THREE.Group();
  group.add(shadow, paper, ...pieces);
  return {
    group,
    // Hangs it with its top edge so high, and so much of the tape on it. What would be under nought is in the page.
    hang(up, held) {
      const out = clamp01(up / h);
      group.visible = up > 0.01;
      paper.position.y = up;
      paper.scale.set(w, Math.max(out * h, 0.001), 1);
      picture.repeat.y = out;
      picture.offset.y = 1 - out;
      shadow.position.set(at[0], up + at[1] * out, -0.12);
      shadow.scale.set(w + past[0], out * (h + past[1]), 1);
      shadow.material.opacity = strength * clamp01(out * 8);
      tape.opacity = 0.55 * held;
      pieces.forEach((piece, i) => piece.position.set(bits[i].across, up - bits[i].down, 0.06));
    }
  };
}

// --- the data file ---

// Every character is in a square of its own, because characters are all the program is given.
export const SQUARE = 3.7;
const EDGE = 0.9;
const HEAD = 4.4;
const STRIP = { w: SQUARE * 4 + EDGE * 2, h: SQUARE * DATA_FILE.length + HEAD + EDGE };
// The first line is the file's size, so the rows begin on the second.
const LINE_98 = THE_98 + 1;
// Where the middle of its foot is on the page, from the page's own middle.
export const FOOT = [1.54, PAGE_H / 2 - 7 - STRIP.h];
// Where the "9" and the "8" are on it, from there.
export const PLACES_98 = [0, 1].map((column) => [EDGE + (column + 0.5) * SQUARE - STRIP.w / 2, STRIP.h - HEAD - (LINE_98 + 0.5) * SQUARE]);

export function dataStrip(palette, tones, light) {
  const picture = readyPicture(painted(Math.round(STRIP.w * DOTS), Math.round(STRIP.h * DOTS), (g) => {
    g.scale(DOTS, DOTS);
    g.fillStyle = hex(tones.note);
    g.fillRect(0, 0, STRIP.w, STRIP.h);
    g.fillStyle = g.strokeStyle = hex(tones.onNote);
    g.lineWidth = 0.08;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `600 2.5px ${MONO}`;
    g.fillText("test.csv", STRIP.w / 2, HEAD / 2 + 0.25);
    g.font = `600 3.3px ${MONO}`;
    DATA_FILE.forEach((line, row) => [...line].forEach((character, column) => {
      const [x, y] = [EDGE + column * SQUARE, HEAD + row * SQUARE];
      g.globalAlpha = 0.22;
      g.strokeRect(x + 0.1, y + 0.1, SQUARE - 0.2, SQUARE - 0.2);
      // The two that come off leave a hole.
      const comesOff = row === LINE_98 && column < 2;
      g.globalAlpha = comesOff ? 0.6 : 1;
      if (comesOff) g.fillRect(x + 0.1, y + 0.1, SQUARE - 0.2, SQUARE - 0.2);
      else g.fillText(character, x + SQUARE / 2, y + SQUARE / 2 + 0.15);
    }));
  }));
  const { group, hang } = taped("test.csv", picture, STRIP, tones, light, {
    bits: [{ across: 0, down: 0, turn: 0.05 }],
    shadow: { past: [5, 5], at: [-0.7, 1.6], strength: palette.lightRoom ? 0.3 : 0.6, dots: [128, 256], box: [0.15, 0.08, 0.7, 0.84], soft: 9 }
  });
  // The slot in the page that its foot is in. It fades beside the words as the print round it does.
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(STRIP.w + 2.4, 0.7), new THREE.MeshBasicMaterial({ color: tones.page.clone().multiplyScalar(0.05), ...lies(4) }));
  slot.position.z = 0.02;
  Object.assign(slot.userData, { emits: true, fadesBehindText: true });
  const whole = new THREE.Group();
  whole.add(slot, group);
  return {
    group: whole,
    // A place on its right edge, on the way to its upper end, in its own measures.
    edge: new THREE.Vector3(STRIP.w / 2, STRIP.h * 0.72, 0.3),
    // Lets it down through the slot, `k` of the way, once the tape has let go. The slot closes behind the last of it.
    takeIn(k) {
      hang(STRIP.h * (1 - k), 1 - clamp01(k * 12));
      slot.scale.y = clamp01((1 - k) * 12);
      slot.visible = k < 1;
    }
  };
}

// --- what it printed ---

const LETTER = 1.4;
const PRINT = { across: LETTER * 0.6, down: LETTER * 1.42, side: 1.8, head: 4.6, foot: 3 };
const spaced = (line) => [...line].reduce((out, c) => out + (c === "\t" ? " ".repeat(8 - (out.length % 8)) : c), "");
const SHEET = {
  w: Math.max(...OUTPUT.map((line) => spaced(line).length)) * PRINT.across + PRINT.side * 2,
  h: OUTPUT.length * PRINT.down + PRINT.head + PRINT.foot
};
// The line that has the 98's two numbers side by side.
const ANSWERED = OUTPUT.findIndex((line) => line.startsWith("Actual: 98"));

export function printOut(palette, tones, light) {
  const picture = readyPicture(painted(Math.round(SHEET.w * DOTS), Math.round(SHEET.h * DOTS), (g) => {
    g.scale(DOTS, DOTS);
    g.fillStyle = hex(tones.note);
    g.fillRect(0, 0, SHEET.w, SHEET.h);
    g.textBaseline = "middle";
    // The tab of MARS that a program prints in is named Run I/O.
    g.fillStyle = hex(tones.onNote);
    g.globalAlpha = 0.62;
    g.font = `400 ${LETTER * 0.92}px ${MONO}`;
    g.fillText("Run I/O", PRINT.side, PRINT.head * 0.52);
    g.globalAlpha = 1;
    OUTPUT.forEach((line, i) => {
      const y = PRINT.head + (i + 0.5) * PRINT.down;
      const text = spaced(line);
      const letters = (from, to, ink, weight) => {
        const [words, x] = [text.slice(from, to), PRINT.side + from * PRINT.across];
        g.fillStyle = g.strokeStyle = hex(ink);
        g.font = `${weight} ${LETTER}px ${MONO}`;
        g.fillText(words, x, y + LETTER * 0.04);
        // A little heavier than the face is, or it goes grey at the size it is read at.
        g.lineWidth = 0.05;
        g.strokeText(words, x, y + LETTER * 0.04);
      };
      if (i !== ANSWERED) letters(0, text.length, tones.onNote, 400);
      // What it really was in the 98's colour, and what the line said in the rod's.
      else for (const [from, to, colour] of [[0, text.indexOf("98") + 2, tones.mark], [text.indexOf("Predicted"), text.length, tones.rod]]) {
        g.fillStyle = hex(colour);
        g.fillRect(PRINT.side + from * PRINT.across - 0.4, y - PRINT.down * 0.5, (to - from) * PRINT.across + 0.8, PRINT.down);
        letters(from, to, tones.onMark, 600);
      }
    });
  }));
  const { group, hang } = taped("Run I/O", picture, SHEET, tones, light, {
    bits: [{ across: -0.36 * SHEET.w, down: 0, turn: 0.06 }, { across: 0.36 * SHEET.w, down: 0, turn: -0.05 }],
    shadow: { past: [4, 3], at: [-0.6, -0.6], strength: palette.lightRoom ? 0.28 : 0.6, dots: [256, 256], box: [0.06, 0.03, 0.88, 0.9], soft: 8 }
  });
  // The middle of its upper edge, in its own measures.
  const edge = new THREE.Vector3(0, 0, 0.3);
  return {
    group, edge,
    // It comes up from the foot of the page as a printer feeds paper, a line at a time, until its top edge is `top` from the ground, and is
    // taped there. `k` is how much of the way it has come. The edge of the paper is out before anything is printed.
    feed(k, top) {
      const lines = k * OUTPUT.length;
      const whole = Math.min(Math.floor(lines), OUTPUT.length);
      edge.y = lerp(PRINT.head, top, (whole + ease(clamp01((lines - whole) * 1.7))) / OUTPUT.length);
      hang(edge.y, clamp01((k - 0.97) / 0.03));
    }
  };
}
