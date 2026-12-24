// ABOUTME: Act four's set for the Expression Parser Compiler: the five wagons come up to an engine, and each is given its register as the
// ABOUTME: board beside the line turns up the instruction it stands for. Then the engine takes the train away.
//
// The instructions are the program's own output for a+b*c$: a load for each name into R0, R1 and R2, then MUL R3, R1, R2 and ADD R4, R0, R3.
// They come in the order the wagons left the stack in act three, a, b, c, *, +, so the train reads left to right as the file reads top to
// bottom.
import { THREE, clamp01, ease, lerp } from "../kit.js";
import { BESIDE, BEYOND, at, goesBehindWords, lightFrom, over, overlook, railLights, road, track, ways, yardGround, yardLamps } from "./yard.js";
import { SHOWS, TOKENS, crateColour, outer, seat, shadowsUnder, standing, wagons } from "./wagons.js";
import { ENGINE_LENGTH, shunter } from "./shunter.js";
import { labeller, roofsOf, slatBoard } from "./signs.js";

const LINES = [["LI", "R0, a"], ["LI", "R1, b"], ["LI", "R2, c"], ["MUL", "R3, R1, R2"], ["ADD", "R4, R0, R3"]];
const ORDER = ["a", "b", "c", "*", "+"];

// This yard's stretch of the line, along it from the yard's middle, and where the train's last buffers stand on it. Past the yard the line
// bends to the reader's left, from BENDS, and goes on that way: a train that leaves goes by over the page's words and out of the picture.
const FROM = -120;
const BENDS = 90;
const BEND = { radius: 70, turn: 0.83 };
const GOES_ON = 330;
const BUFFERS = -11;
const bent = (turn, on = 0) => at(
  BENDS + BEND.radius * Math.sin(turn) + on * Math.cos(turn),
  BEND.radius * (Math.cos(turn) - 1) - on * Math.sin(turn)
);

// The shares of the act: each line is written over WRITING, the first at FIRST and one every EACH, and with the last one written the train
// leaves. It has to be gone by the end of the act: that is when the page's words let go and scroll up through where it went.
const FIRST = 0.05;
const EACH = 0.11;
const WRITING = 0.064;
const LEAVES = 0.62;
// How far the train goes, which is out of the picture on a wide window too, and the slack in each coupling, taken up one wagon after
// another.
const GOES = 260;
const SLACK = 0.28;
const through = ([from, to], p) => ease(clamp01((p - from) / (to - from)));

export function buildDeparture(palette) {
  const group = new THREE.Group();
  const accent = palette.accents[3];

  const main = ways([at(FROM), at(BENDS), ...Array.from({ length: 14 }, (_, i) => bent((BEND.turn * (i + 1)) / 14)), bent(BEND.turn, GOES_ON)]);
  const beside = road(13, { leaves: [-114, -52], joins: [34, BENDS - 2] });
  // The second one stands far enough along to be clear of the names in the upper right corner of the picture.
  const lamps = [[...at(82, BESIDE), BEYOND], [...at(36, 26), BEYOND]];
  const light = lightFrom(lamps, palette);
  // Shorter than the other yards' lamps: the reader is lower here, and would see the posts go up out of the picture.
  group.add(track([main, beside], palette, light, { used: 1 }), yardLamps(lamps, palette, accent, 16.5).group);

  // --- the train, and the engine waiting where its first wagon will stop ---
  const cars = wagons(ORDER.map((text) => TOKENS.find((token) => token.text === text)), palette, accent);
  const kinds = cars.map(({ kind }) => kind);
  const long = kinds.reduce((sum, kind) => sum + outer(kind), 0);
  const stands = standing(kinds, BUFFERS - FROM);
  cars.forEach((car, i) => { seat(car, main, stands[i]); group.add(car.node); });
  const engine = shunter(palette, accent);
  const waits = BUFFERS + long + ENGINE_LENGTH / 2 - FROM;
  seat(engine, main, waits);
  group.add(engine.node);
  const shadows = shadowsUnder([...cars, engine], palette);
  group.add(shadows.mesh);
  // Under the train and on ahead of it, the way it leaves.
  const running = railLights(palette, accent, { most: 6 });
  group.add(running.mesh);

  // --- the board, on the reader's side of the line ---
  const board = slatBoard({ width: 12.6, row: 1.5, legs: 1.3, title: "assembly_code.asm", lines: LINES }, palette, accent);
  board.node.position.set(-23.5, 0, 43.5);
  group.add(board.node);
  const passing = goesBehindWords(board.node, engine.node, ...cars.map(({ node }) => node));

  // --- the words ---
  const { roofs, follow } = roofsOf(cars);
  // On the wagon that is getting its register, and at last on the board's upper corner.
  const register = new THREE.Vector3();
  const say = labeller(3, group, palette).says([
    [0, "The train out", "one wagon per instruction", roofs[2]],
    [0.22, "Registers", "one for every value", register],
    [LEAVES - 0.02, "The finished program", "five lines of assembly", board.node.position.clone().add(new THREE.Vector3(6.3, 10.4, 0))]
  ]);

  const home = crateColour(accent, palette);
  // Closer and lower than the other yards: this one is about what is written on five wagons. As they leave, the reader comes down to the
  // board, which has the whole program on it by then.
  const view = overlook({ look: [-36, 3, 12], then: [[LEAVES, [-36, 3, 12]], [1, [-35, 3, 28], 52, 0.28]], distance: 74, pitch: 0.34 });
  const lamp = { at: new THREE.Vector3(), reach: 26, strength: 1, colour: new THREE.Color() };
  const arrival = { stands, lampAt: over(34, -6, 20), lampReach: 26 };
  const lampFrom = new THREE.Vector3();
  const lampTo = new THREE.Vector3();
  const overBoard = new THREE.Vector3(board.node.position.x - 1, 20, board.node.position.z + 3);
  // Where the light hangs for one line: over its wagon, or where the train came in under it, before the first.
  const hangsFor = (line, out) => (line < 0 ? out.copy(arrival.lampAt) : out.set(cars[line].node.position.x - 5, 19, cars[line].node.position.z + 5));
  return {
    group,
    aimFollow: 0.35,
    hold: 0.95,
    finished: LEAVES,
    floor: 0,
    ground: yardGround([[-90, -110], [80, 90]], [main, beside], palette, 61),
    lamp,
    lamps,
    main,
    arrival,
    camera: view.camera,
    mod: view.mod,
    update(t, p, camera, past) {
      const here = past >= 0;
      passing(past);
      // The reader never leaves the last yard, so its board stays.
      board.show(Math.min(past, 0));
      // Each line turns up on the board while its wagon's blind rolls from its letter to its register.
      cars.forEach((car, i) => {
        const written = through([FIRST + i * EACH, FIRST + i * EACH + WRITING], p);
        board.turn(i, written);
        car.roll(lerp(SHOWS.letter, SHOWS.register, written));
      });
      // From rest, and faster all the way.
      const leaving = clamp01((p - LEAVES) / (1 - LEAVES));
      const gone = GOES * leaving ** 1.6;
      seat(engine, main, waits + gone);
      engine.run(t, gone, clamp01(leaving / 0.1));
      engine.shine(light(engine.node.position.x, engine.node.position.z));
      cars.forEach((car, i) => {
        seat(car, main, stands[i] + Math.max(0, gone - SLACK * (i + 1)));
        car.node.visible = here;
        car.shine(light(car.node.position.x, car.node.position.z));
        car.tint(home);
      });
      shadows.follow();
      running.run(t, [{ line: main, from: stands[4] - 12, to: waits + GOES }]);

      // The light is on the wagon whose line is being written, and stays with the program when the train has gone.
      const written = clamp01((p - FIRST) / (EACH * LINES.length)) * LINES.length;
      const now = Math.min(LINES.length - 1, Math.floor(written));
      hangsFor(now - 1, lampFrom);
      hangsFor(now, lampTo);
      lamp.at.lerpVectors(lampFrom, lampTo, ease(clamp01((written - now) / 0.4))).lerp(overBoard, ease(clamp01(leaving / 0.6)));
      lamp.reach = arrival.lampReach;
      lamp.colour.copy(accent);

      follow();
      register.lerpVectors(roofs[Math.max(now - 1, 0)], roofs[now], ease(clamp01((written - now) / 0.4)));
      say(p, here, t, camera);
    }
  };
}
