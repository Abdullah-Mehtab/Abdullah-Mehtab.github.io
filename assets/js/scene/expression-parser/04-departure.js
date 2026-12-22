// ABOUTME: Act four's set for the Expression Parser Compiler: the five wagons that left the siding, coupled behind an engine, each
// ABOUTME: given its register as the third program writes its line on the departure board, assembly_code.asm. Then the way is lit.
//
// The instructions are the fixed program's output for a+b*c$, run 2026-10-28: a load for each name into R0, R1 and R2, then MUL R3,
// R1, R2 and ADD R4, R0, R3. They come in the order the wagons left the siding in act three, a, b, c, *, +, so the train reads left to
// right as the file reads top to bottom, with the engine at the front, heading left.
import { THREE, clamp01, ease, glow, nameplate, painted } from "../kit.js";
import { MONO, YARD_TURN, air, board, hex, plan, railLight, railPath, row, track, wagon, COUPLED } from "./01-train.js";

const LINES = ["LI R0, a", "LI R1, b", "LI R2, c", "MUL R3, R1, R2", "ADD R4, R0, R3"];
// Each wagon, the register its line gives it, and the instruction's name.
const CARS = [
  ["name", "a", "identifier", "R0", "LI a"],
  ["name", "b", "identifier", "R1", "LI b"],
  ["name", "c", "identifier", "R2", "LI c"],
  ["operator", "*", "operator", "R3", "MUL"],
  ["operator", "+", "operator", "R4", "ADD"]
];
// How many lines are written by each share of the act.
const PRINTED = [[0, 0], [0.05, 1], [0.1, 2], [0.15, 3], [0.21, 4], [0.28, 5]];
// Large, because the chapter closes on it: at 52 by 24 the closing set filled 14% of the last frame against a floor of 25%.
const BOARD = { w: 60, h: 32, z: -18, lift: 12 };
const TEX_W = 1280;
const TEX_H = Math.round((TEX_W * BOARD.h) / BOARD.w);

export function buildDeparture(palette) {
  const group = new THREE.Group();
  const accent = palette.accents[3];

  // Starting just ahead of the engine and ending just past the last wagon: longer to the left, it ran behind the act's second column
  // of words; longer to the right, it ran 3.8% of the frame's width past the right edge at the chapter's last frame.
  const line = railPath([[-14, 0], [57, 0]]);
  group.add(track([line], palette, accent));
  const engine = wagon("engine", "", "", palette, accent);
  const cars = CARS.map(([kind, text, type]) => wagon(kind, text, type, palette, accent));
  const train = [engine, ...cars];
  // Right of the middle: further left, the engine stood behind the act's second column of words.
  const home = row(train, COUPLED, 22);
  train.forEach((car, i) => {
    car.node.position.copy(plan(home[i], 0));
    car.node.rotation.y = YARD_TURN;
    car.square();
    group.add(car.node);
  });
  // The engine faces left, the way the train leaves.
  engine.node.rotation.y = YARD_TURN + Math.PI;
  const headlamp = glow(accent, 3, 0.9);
  if (palette.lightRoom) headlamp.material.blending = THREE.NormalBlending;
  headlamp.position.set(6.5, 4.6, 0);
  headlamp.userData.ambient = true;
  engine.node.add(headlamp);

  // No signal in this act: at the engine's front its arm reached the second column of words, and behind the train it crossed the
  // board's last line. The lit way ahead says the same thing.
  const ahead = railLight(group, palette, accent);

  // --- the departure board ---
  const texture = painted(TEX_W, TEX_H, () => {});
  const paintBoard = (count) => {
    const g = texture.image.getContext("2d");
    g.fillStyle = hex(palette.face);
    g.fillRect(0, 0, TEX_W, TEX_H);
    g.fillStyle = hex(accent);
    g.fillRect(0, 100, TEX_W, 5);
    g.textBaseline = "middle";
    g.font = `600 54px ${MONO}`;
    g.fillText("assembly_code.asm", 60, 52);
    g.font = `500 72px ${MONO}`;
    LINES.slice(0, count).forEach((text, i) => {
      g.fillStyle = i === count - 1 ? hex(accent) : hex(palette.ink);
      g.fillText(text, 60, 186 + i * 108);
    });
    texture.needsUpdate = true;
  };
  const boardNode = new THREE.Group();
  boardNode.position.copy(plan(home[3], BOARD.z));
  boardNode.rotation.y = YARD_TURN;
  group.add(boardNode);
  boardNode.add(board(BOARD.w, BOARD.h, BOARD.lift, palette, accent));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), new THREE.MeshBasicMaterial({ map: texture, transparent: true }));
  screen.userData.screen = "assembly_code.asm";
  screen.position.set(0, BOARD.lift + BOARD.h / 2, 0.05);
  boardNode.add(screen);

  // --- the words ---
  const trainPlate = nameplate("The train out", "one wagon per instruction", accent, palette.deep, 40, true);
  trainPlate.userData.primary = true;
  // On the ground in front of the train, under its middle.
  trainPlate.position.copy(plan(home[3], 6, -6));
  group.add(trainPlate);

  const dust = air(group, accent, palette, 220, 41);

  group.rotation.y = -0.16;
  group.scale.setScalar(1.08);
  let printed = -1;

  return {
    group,
    contained: true,
    aimFollow: 0.35,
    update(t, p) {
      let count = 0;
      for (const [at, lines] of PRINTED) if (p >= at) count = lines;
      if (count !== printed) {
        printed = count;
        paintBoard(count);
        // Each wagon shows its register and instruction once its line is written, its token until then.
        CARS.forEach(([, text, type, register, op], i) => {
          if (i < count) cars[i].paint(register, op);
          else cars[i].paint(text, type);
        });
      }
      // With every line written the way ahead is lit: a light runs from the engine's front along the line it leaves on. The train
      // stands; pulled away to the left, its engine ran behind the act's second column of words at the end of the chapter.
      const clear = ease(clamp01((p - 0.32) / 0.06));
      dust.rotation.y = t * 0.02;
      ahead.run(t, line, home[0] - 6 + 14, 0, 2.6, clear);
      headlamp.material.opacity = 0.75 + 0.2 * Math.sin(t * 2);
      trainPlate.material.opacity = 0.95;
    },
    mod: (p) => {
      // The closing act comes in on its subject, so the chapter ends on the train and its board.
      const settle = ease(clamp01(p));
      return { dx: -4, dy: 44 - 8 * settle, dz: 84 - 24 * settle, df: 0 };
    }
  };
}
