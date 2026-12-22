// ABOUTME: Act two's set for the Expression Parser Compiler: one junction, two tracks, the same six wagons made up two ways, (a+b)*c
// ABOUTME: = 20 behind and a+(b*c) = 14 in front. The rewritten grammar's levels E, T and F set the back track's signal to stop.
//
// A make up is which wagons are coupled tight: the pair worked out first stands coupled, the rest stand apart. The working is on
// the wagons, in the order a reader should take it in: the names carry their values from the start, then the coupled pair's operator
// shows its result, then the other operator the total, and only then do the two answers' names come up. Shown as answers alone, the
// 20 and the 14 had no visible reason; the values were only in the page's words (owner, 2026-10-29). The course's grammar
// allows both make ups, so both signals start clear; the rewrite allows one, so the back signal drops to stop and its train dims.
// The levels board behind the yard is the rewrite: E holds + and -, T holds * and /, F holds a name. Beside the junction it stood
// against the page's words.
import { THREE, clamp01, ease, nameplate, painted } from "../kit.js";
import { MONO, TOKENS, air, bend, board, hex, plan, railLight, railPath, semaphore, signalBox, track, wagon } from "./01-train.js";

const JUNCTION = [-40, 0];
// Turned further into the distance than act one's single train, and seen from above, so the two tracks stack up the frame: at act
// one's turn and the engine's usual height the back train stood behind the front one and both were small.
const TURN = -0.9;
const SCALE = 0.66;
// Close enough that the numbers on the wagons read: at 245 their working was a few pixels high.
const VIEW = { at: [26, 4, 2], distance: 195, lean: [1.04, 0.84], pitch: 0.66, fov: 40, across: 0.4 };
const BACK_Z = -40;
// Gaps between the six wagons, left to right: tight is a coupled pair, wide is a wagon standing apart.
const MAKE_UP = {
  14: [4, 4, 1, 1],
  20: [1, 1, 4, 4]
};
// The expression's five wagons; the end mark is not part of either reading, and without it the trains are short enough to be seen
// close.
const READING = TOKENS.filter((token) => token.kind !== "end");
// The values the page sets, big on each name, and each make up's working: which operator is worked out first, its result big and
// the sum it comes from under it, then the other.
const VALUES = { a: "a=2", b: "b=3", c: "c=4" };
const WORKING = {
  20: [["+", "5", "2+3"], ["*", "20", "5×4"]],
  14: [["*", "12", "3×4"], ["+", "14", "2+12"]]
};
// The shares of the act at which the first operator's result, the second's, and the answers' names come up, then the rewrite.
const FIRST_RESULT = 0.06, SECOND_RESULT = 0.12, ANSWERS = 0.17, REWRITE = [0.24, 0.36];

function layout(cars, gaps, start) {
  let x = start;
  return cars.map((car, i) => {
    const at = x + car.length / 2;
    x += car.length + (gaps[i] || 0);
    return at;
  });
}

export function buildRoutes(palette) {
  const group = new THREE.Group();
  const accent = palette.accents[1];

  const entry = railPath([[-64, 0], JUNCTION], TURN);
  const front = railPath([JUNCTION, [86, 0]], TURN);
  // The back track from the junction: two bends up to its own level, then straight on.
  const backPoints = [...bend(JUNCTION, [-22, 0], [-14, -20]), ...bend([-14, -20], [-6, BACK_Z], [12, BACK_Z]).slice(1), [86, BACK_Z]];
  const back = railPath(backPoints, TURN);
  group.add(track([entry, front, back], palette, accent));
  // Each make up's route, from the entry through the junction to the end of its own track, lit in turn on the clock. The back route
  // goes dark with its signal at the rewrite.
  const routes = {
    14: railPath([[-64, 0], JUNCTION, [86, 0]], TURN),
    20: railPath([[-64, 0], ...backPoints], TURN)
  };
  const lights = { 14: railLight(group, palette, accent), 20: railLight(group, palette, accent) };

  const trains = {};
  for (const [reading, z] of [[14, 0], [20, BACK_Z]]) {
    const cars = READING.map((token) => wagon(token.kind, token.text, token.type, palette, accent));
    layout(cars, MAKE_UP[reading], 6).forEach((x, i) => {
      cars[i].node.position.copy(plan(x, z, 0, TURN));
      cars[i].node.rotation.y = TURN;
      cars[i].square();
      group.add(cars[i].node);
    });
    trains[reading] = cars;
  }

  // A signal at the start of each track, on the reader's side of it.
  const signals = {};
  for (const [reading, z] of [[14, 0], [20, BACK_Z]]) {
    const signal = semaphore(palette, accent);
    signal.node.position.copy(plan(-6, z + 4.6, 0, TURN));
    signal.node.rotation.y = TURN;
    group.add(signal.node);
    signals[reading] = signal;
  }

  // --- the levels board ---
  const BOARD = { w: 22, h: 20 };
  const boardNode = new THREE.Group();
  // Behind the back track, square to the reader: turned with the track it was read edge on.
  boardNode.position.copy(plan(-30, -58, 0, TURN));
  group.add(boardNode);
  boardNode.add(board(BOARD.w, BOARD.h, 5, palette, accent));
  const levels = new THREE.Mesh(
    new THREE.PlaneGeometry(BOARD.w - 1.4, BOARD.h - 1.4),
    new THREE.MeshBasicMaterial({
      map: painted(512, 480, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.textBaseline = "middle";
        [["E", "+  -"], ["T", "*  /"], ["F", "name"]].forEach(([letter, holds], i) => {
          // Below the board's title: from 0.36 the E ran into it.
          const y = h * (0.44 + i * 0.21);
          g.fillStyle = hex(accent);
          g.font = `600 108px ${MONO}`;
          g.fillText(letter, 40, y);
          g.fillStyle = hex(palette.ink);
          g.font = `600 76px ${MONO}`;
          g.fillText(holds, 190, y);
        });
      }),
      transparent: true,
      opacity: 0,
      depthWrite: false
    })
  );
  levels.position.set(0, 5 + BOARD.h / 2, 0.25);
  boardNode.add(levels);
  // The board's title is up from the start, so before the rewrite it reads as a board waiting for its rule, not a blank screen.
  const title = new THREE.Mesh(
    new THREE.PlaneGeometry(BOARD.w - 1.4, (BOARD.h - 1.4) * 0.2),
    new THREE.MeshBasicMaterial({
      map: painted(512, 96, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = hex(palette.ink);
        g.font = `600 58px ${MONO}`;
        g.textBaseline = "middle";
        g.fillText("Levels", 40, h / 2);
      }),
      transparent: true,
      depthWrite: false
    })
  );
  title.position.set(0, 5 + BOARD.h - 0.7 - (BOARD.h - 1.4) * 0.1, 0.3);
  boardNode.add(title);

  // --- the words ---
  const twentyPlate = nameplate("(2+3)×4 = 20", "by the course's grammar", accent, palette.deep, 48, true, 34);
  // High over the back train: at 17 it stood on the roof of its b.
  twentyPlate.position.copy(plan(36, BACK_Z - 4, 24, TURN));
  group.add(twentyPlate);
  // Wider than the other: its words are fewer, and at 44 the engine dropped it for type under its size floor while the camera stood
  // furthest out, at the start of the act.
  const fourteenPlate = nameplate("2+(3×4) = 14", "the reading left", accent, palette.deep, 56, true, 34);
  fourteenPlate.userData.primary = true;
  fourteenPlate.position.copy(plan(22, 10, -8, TURN));
  group.add(fourteenPlate);

  const dust = air(group, accent, palette, 240, 29);

  group.rotation.y = -0.2;
  group.scale.setScalar(SCALE);
  const view = signalBox(VIEW, SCALE);

  return {
    group,
    contained: true,
    aimFollow: 0.35,
    // Held longer than the engine's usual share: at the usual 0.46 the flight to act three had begun by 70% of the act and swung the
    // yard to the frame's left edge, 4% clear on the left against 37% on the right; at 0.62 the flight crossed a near empty frame at
    // 75% (critic round 1), and the longer hold makes that stretch shorter.
    hold: 0.72,
    camera: view.camera,
    update(t, p) {
      // The working, on the wagons: values from the start, then each operator's result in the order it is worked out.
      for (const reading of [14, 20]) {
        READING.forEach((token, i) => {
          const car = trains[reading][i];
          if (token.kind === "name") car.paint(VALUES[token.text], "");
          else {
            const step = WORKING[reading].findIndex(([op]) => op === token.text);
            const [, result, sum] = WORKING[reading][step];
            if (p >= (step === 0 ? FIRST_RESULT : SECOND_RESULT)) car.paint(result, sum);
            else car.paint(token.text, "");
          }
        });
      }
      // The rewrite: the levels go up on the board, the back signal drops to stop and its train dims, ruled out.
      const rewrite = ease(clamp01((p - REWRITE[0]) / (REWRITE[1] - REWRITE[0])));
      signals[14].set(1);
      signals[20].set(1 - rewrite);
      for (const car of trains[20]) car.dim(rewrite);
      levels.material.opacity = rewrite;
      dust.rotation.y = t * 0.02;
      lights[14].run(t, routes[14], 0, routes[14].length, 4.2);
      lights[20].run(t + 2.1, routes[20], 0, routes[20].length, 4.2, 1 - rewrite);
      twentyPlate.material.opacity = p >= ANSWERS ? 0.95 : 0;
      fourteenPlate.material.opacity = p >= ANSWERS ? 0.95 : 0;
    },
    mod: view.mod
  };
}
