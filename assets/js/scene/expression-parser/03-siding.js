// ABOUTME: Act three's set for the Expression Parser Compiler: the second program's stack table played as shunting, one Push or Pop
// ABOUTME: per row. Wagons are pushed into a dead end siding and popped back out onto the main line, with the table on a board.
//
// The rows are the fixed program's own for a+b*c$ with a, b, c = 2, 3, 4 (run 2026-10-29, scratchpad epc/fixed2.exe): the stack
// column top first, the input left to read, the action and the values. The siding is the stack; the brake van already at its buffers
// is the $ the stack starts with. A name goes in and straight back out, leaving its value; + and * wait, * on top. The wagons leave
// for the right in the order a, b, c, *, +, which is the order the third program writes their instructions in act four.
import { THREE, clamp01, ease, edged, glow, lerp, nameplate, painted } from "../kit.js";
import { MONO, TOKENS, air, bend, board, hex, plan, railPath, seat, signalBox, track, wagon } from "./01-train.js";

// The act holds on this set longer than the engine's usual share, so each of the table's rows has room to be seen.
const HOLD = 0.6;
const TABLE = [
  ["$", "a+b*c$", "", ""],
  ["a$", "+b*c$", "Push", "2"],
  ["$", "+b*c$", "Pop", "2"],
  ["+$", "b*c$", "Push", "2"],
  ["b+$", "*c$", "Push", "2 3"],
  ["+$", "*c$", "Pop", "2 3"],
  ["*+$", "c$", "Push", "2 3"],
  ["c*+$", "$", "Push", "2 3 4"],
  ["*+$", "$", "Pop", "2 3 4"],
  ["+$", "$", "Pop", "2 12"],
  ["$", "$", "Pop", "14"],
  ["$", "$", "Accepted", ""]
];
// Row r of the table (from 1) is played between these shares of the act.
const FIRST = 0.04, EACH = 0.044;
const windowOf = (r) => [FIRST + (r - 1) * EACH, FIRST + r * EACH];
// The four steps on the page: the first name in and out, everything to the last push and pop of c, the two operators out, accepted.
const STEPS = [[windowOf(1)[0], windowOf(3)[0]], [windowOf(3)[0], windowOf(9)[0]], [windowOf(9)[0], windowOf(11)[0]], [windowOf(11)[0], 1.01]];

// Where the input waits on the main line, left of the junction, a nearest it.
const QUEUE = [-18, -28, -38, -48, -58, -67.5];
// Where each wagon stands once it has left for the right: the first out goes furthest.
// The + is last out, after the last push, so it may stand where the pushes turned.
const OUT = { a: 52, b: 42, c: 32, "*": 22, "+": 12 };
// How far past the junction a wagon runs before it backs into the siding.
const PAST = 12;
// Distance along the siding from the junction to each depth of the stack: 0 is the $ at the buffers.
const SLOT = [60, 50.5, 40.5, 30.5];
// The main line runs from here, so a place on it at x is x - MAIN_FROM along it.
const MAIN_FROM = -74;
// This yard is turned further into the distance than the others: it is the widest, and at their turn its waiting wagons and its
// siding stood behind the page's steps.
const TURN = -1.0;
const SCALE = 0.66;
// The tour's frame: the yard's middle in the set's units, how far the camera stands from it, how steeply it looks down, its field of
// view, and how far right of the frame's middle the yard lands, as a share of half the frame's width.
const VIEW = { at: [10, 4, -8], distance: 190, lean: [1.04, 0.9], pitch: 0.66, fov: 40, across: 0.4 };

export function buildSiding(palette) {
  const group = new THREE.Group();
  const accent = palette.accents[2];

  const main = railPath([[MAIN_FROM, 0], [60, 0]], TURN);
  const sidingPoints = [...bend([0, 0], [-10, 0], [-19, -6.3])];
  const away = new THREE.Vector2(-9, -6.3).normalize();
  sidingPoints.push([-19 + away.x * 46, -6.3 + away.y * 46]);
  const siding = railPath(sidingPoints, TURN);
  group.add(track([main, siding], palette, accent));
  // The buffer stop at the siding's dead end.
  const end = siding.at(siding.length - 0.8);
  const stop = edged(new THREE.BoxGeometry(1.6, 2.6, 6).translate(0, 1.3, 0), palette.face.clone(), accent, 0.8);
  stop.position.copy(end.position);
  stop.rotation.y = end.angle;
  group.add(stop);

  // ——— the wagons and the moves they make ———
  const cars = TOKENS.map((token) => wagon(token.kind, token.text, token.type, palette, accent));
  const byText = Object.fromEntries(TOKENS.map((token, i) => [token.text, cars[i]]));
  cars.forEach((car, i) => {
    car.home = { path: main, s: QUEUE[i] - MAIN_FROM };
    car.moves = [];
    group.add(car.node);
  });
  const stackEnd = wagon("end", "$", "sentinel", palette, accent);
  stackEnd.home = { path: siding, s: SLOT[0] };
  stackEnd.moves = [];
  group.add(stackEnd.node);

  // A push runs right past the junction and backs into the siding to the top of the stack; a pop runs out of the siding and on to
  // the right. Each move is one path from where the wagon stands to where it ends.
  const reversed = [...sidingPoints].reverse();
  const push = (r, text, depth) => {
    const car = byText[text];
    const from = car.home.s + MAIN_FROM;
    const path = railPath([[from, 0], [PAST, 0], ...sidingPoints], TURN);
    car.moves.push({ path, from: 0, to: (PAST - from) + PAST + SLOT[depth], window: windowOf(r) });
    car.depth = depth;
  };
  const pop = (r, text) => {
    const car = byText[text];
    const path = railPath([...reversed, [OUT[text], 0]], TURN);
    car.moves.push({ path, from: siding.length - SLOT[car.depth], to: siding.length + OUT[text], window: windowOf(r) });
  };
  push(1, "a", 1); pop(2, "a");
  push(3, "+", 1);
  push(4, "b", 2); pop(5, "b");
  push(6, "*", 2);
  push(7, "c", 3); pop(8, "c");
  pop(9, "*"); pop(10, "+");
  // Accepted: the input's own $ comes up to the junction, facing the stack's $.
  const inputEnd = cars[5];
  inputEnd.moves.push({ path: main, from: inputEnd.home.s, to: -12 - MAIN_FROM, window: windowOf(11) });
  const moves = [...cars, stackEnd].flatMap((car) => car.moves);

  // Built where they end up, so the engine weighs the set as the reader sees it at the end of the act.
  const place = (car, p) => {
    let at = car.home;
    for (const move of car.moves) {
      const [start, stopAt] = move.window;
      if (p <= start) break;
      at = { path: move.path, s: lerp(move.from, move.to, ease(clamp01((p - start) / (stopAt - start)))) };
      if (p < stopAt) break;
    }
    seat(car, at.path, at.s);
  };
  for (const car of [...cars, stackEnd]) place(car, 1);

  // Traffic, by the clock: while a move is being made, a light runs along the rails of its route, ahead of and under the wagon.
  const bead = glow(accent, 3.4, 0);
  if (palette.lightRoom) bead.material.blending = THREE.NormalBlending;
  group.add(bead);
  const spot = new THREE.Vector3();

  // ——— the stack table ———
  // Right of the siding, in the set's own units, so the yard and its table stack up the frame. Large enough that its rows read: at 46
  // by 25 they were 8 to 9px on screen (critic round 1), against the 12px floor labels keep. On the ground and forward of the
  // siding's end: lifted, or further back, its top rows went under the page's header as the camera closed in.
  const BOARD = { w: 56, h: 31, x: 44, z: -60, lift: 0.5 };
  const TEX_W = 1280, TEX_H = Math.round((TEX_W * BOARD.h) / BOARD.w);
  const texture = painted(TEX_W, TEX_H, () => {});
  const COLUMNS = [56, 340, 640, 930];
  const paintTable = (shown) => {
    const g = texture.image.getContext("2d");
    g.fillStyle = hex(palette.face);
    g.fillRect(0, 0, TEX_W, TEX_H);
    g.fillStyle = hex(accent);
    g.fillRect(0, 100, TEX_W, 5);
    g.textBaseline = "middle";
    g.font = `600 56px ${MONO}`;
    ["Stack", "Input", "Action", "| values"].forEach((head, i) => g.fillText(head, COLUMNS[i], 52));
    g.font = `500 64px ${MONO}`;
    const from = Math.max(0, shown - 5);
    TABLE.slice(from, shown).forEach((cells, i) => {
      g.fillStyle = from + i === shown - 1 ? hex(accent) : hex(palette.ink);
      const values = cells[3] ? "| " + cells[3] : "";
      [cells[0], cells[1], cells[2], values].forEach((cell, c) => g.fillText(cell, COLUMNS[c], 166 + i * 112));
    });
    texture.needsUpdate = true;
  };
  const boardNode = new THREE.Group();
  // Square to the reader, not turned with the track: turned, it was read edge on.
  boardNode.position.set(BOARD.x, 0, BOARD.z);
  group.add(boardNode);
  boardNode.add(board(BOARD.w, BOARD.h, BOARD.lift, palette, accent));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), new THREE.MeshBasicMaterial({ map: texture, transparent: true }));
  screen.userData.screen = "the stack table";
  screen.position.set(0, BOARD.lift + BOARD.h / 2, 0.05);
  boardNode.add(screen);

  // ——— the words ———
  const stepPlates = [
    nameplate("01 Push and pop", "a goes in and out, 2 stays", accent, palette.deep, 44, true),
    nameplate("02 Operators wait", "* waits on top of +", accent, palette.deep, 44, true),
    nameplate("03 Back out", "3*4 is 12, then 2+12 is 14", accent, palette.deep, 44, true),
    nameplate("04 Accepted", "$ against $", accent, palette.deep, 44, true)
  ];
  for (const plate of stepPlates) {
    // Over the junction, between the siding and the board.
    // Right of the main line's middle, under the stack's name and clear of the wagons. Over the siding's entrance it covered the
    // wagons turning in, and placed behind the waiting wagons it was dropped for type under the engine's size floor.
    plate.position.set(40, 6, -6);
    plate.userData.primary = true;
    group.add(plate);
  }
  const stackPlate = nameplate("The stack", "a dead end: last in, first out", accent, palette.deep, 40, true);
  stackPlate.position.set(20, 5, -36);
  group.add(stackPlate);

  const dust = air(group, accent, palette, 240, 37);

  group.rotation.y = -0.2;
  group.scale.setScalar(SCALE);
  let painted_ = -1;

  // The camera looks down on the yard the way a signal box does, so the siding that runs away from the main line shows as a track
  // and not a stub. From the engine's usual height it was seen nearly level.
  const view = signalBox(VIEW, SCALE);

  return {
    group,
    contained: true,
    aimFollow: 0.35,
    hold: HOLD,
    camera: view.camera,
    update(t, p) {
      for (const car of [...cars, stackEnd]) place(car, p);
      dust.rotation.y = t * 0.02;

      let rows = 1;
      TABLE.forEach((_, r) => { if (r > 0 && p >= windowOf(r)[0]) rows = r + 1; });
      if (rows !== painted_) {
        painted_ = rows;
        paintTable(rows);
      }

      const active = moves.find((move) => p > move.window[0] && p < move.window[1]);
      bead.visible = Boolean(active);
      if (active) {
        const k = (t / 1.4) % 1;
        active.path.at(lerp(active.from, active.to, k), spot);
        bead.position.set(spot.x, 0.6, spot.z);
        bead.material.opacity = Math.sin(Math.PI * k) * 0.95;
      }

      stepPlates.forEach((plate, i) => {
        plate.material.opacity = p >= STEPS[i][0] && p < STEPS[i][1] ? 0.95 : 0;
      });
      stackPlate.material.opacity = 0.95;
    },
    mod: view.mod
  };
}
