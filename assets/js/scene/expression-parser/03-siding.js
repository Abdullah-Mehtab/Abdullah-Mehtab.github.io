// ABOUTME: Act three's set for the Expression Parser Compiler: the program's stack table played as shunting, one push or pop for each row.
// ABOUTME: The wagons go off the line into a dead end, which is the stack, and come out of it on the other side.
//
// The rows are the program's own for a+b*c$ with a, b and c set to 2, 3 and 4. The stack column is written top first, and so is the stack:
// its top is the wagon nearest the line. A name goes in and straight back out, leaving its value; + and * wait, * on top. The wagons leave
// in the order a, b, c, *, +, which is the order the third program writes their instructions in act four.
//
// Every row of wagons reads the way the table does, left to right: the line of text still to come, the stack, and what has left.
import { THREE, clamp01, ease, lerp } from "../kit.js";
import { BESIDE, BEYOND, NEARER, at, bufferStop, goesBehindWords, lightFrom, over, overlook, railLights, rideBeside, semaphore, straight, track, ways, yardGround, yardLamps } from "./yard.js";
import { TOKENS, crateColour, depart, outer, seat, shadowsUnder, wagons } from "./wagons.js";
import { labeller, rollBoard } from "./signs.js";

const TABLE = [
  ["$", "a+b*c$", "", ""],
  ["a$", "+b*c$", "Push", "| 2"],
  ["$", "+b*c$", "Pop", "| 2"],
  ["+$", "b*c$", "Push", "| 2"],
  ["b+$", "*c$", "Push", "| 2 3"],
  ["+$", "*c$", "Pop", "| 2 3"],
  ["*+$", "c$", "Push", "| 2 3"],
  ["c*+$", "$", "Push", "| 2 3 4"],
  ["*+$", "$", "Pop", "| 2 3 4"],
  ["+$", "$", "Pop", "| 2 12"],
  ["$", "$", "Pop", "| 14"],
  ["$", "$", "Accepted", ""]
];
// The wagon each row after the first moves. It goes in the first time it is named and comes out the second.
const MOVES = ["a", "a", "+", "b", "b", "*", "c", "c", "*", "+"];

// When each row is played, as shares of the act: the first begins at FIRST, and each has EACH to itself, of which the wagon moves for all
// but the last part, so there is a moment to read the row before the next.
const FIRST = 0.0286;
const EACH = 0.0543;
const MOVING = 0.86;
const startOf = (row) => FIRST + (row - 1) * EACH;
const goesIn = (text) => startOf(MOVES.indexOf(text) + 1);
const comesOut = (text) => startOf(MOVES.lastIndexOf(text) + 1);
const CLOSES = startOf(MOVES.length + 1);
// The page's own words stay up until 0.77 of the act, so the reader has them for every row. What is left is the ride, which is the longest
// of the three and needs the most scroll to go no faster than the others.
const HOLD = 0.675;
// The four steps on the page, each under its own name while it is played, from the moves it tells of: a caption never says that a wagon waits
// before it does. The second is in two parts, because nothing waits on top of + until * goes in.
const STEPS = [
  ["01 Push and pop", "a goes in and out, 2 stays", 0.012, goesIn("+")],
  ["02 Operators wait", "+ stays on the stack", goesIn("+"), goesIn("*")],
  ["02 Operators wait", "* waits on top of +", goesIn("*"), comesOut("*")],
  ["03 Back out", "3*4 is 12, then 2+12 is 14", comesOut("*"), CLOSES],
  ["04 Accepted", "$ against $", CLOSES, HOLD - 0.03]
];

// This yard's stretch of the line, along it from where the dead end leaves it.
const FROM = -120;
const TO = 112;
// The dead end turns off the line at this radius on both sides, and ends this far from it.
const RADIUS = 14;
const DEAD_END = 68;
// The light that walks the way of the move being played, there and back: how wide it is, how high it hangs, and how long it takes.
const WALKS = { reach: 24, high: 13, seconds: 6 };
// From the middle of the three ways to the nearest buffers of the wagons standing on each, and the room between two on the stack.
const NEAR = 15.7;
const APART = 0.6;

const quarter = (place) => Array.from({ length: 13 }, (_, i) => at(...place((i / 12) * (Math.PI / 2))));

export function buildSiding(palette) {
  const group = new THREE.Group();
  const accent = palette.accents[2];

  // --- the roads ---
  const main = straight(FROM, TO);
  const turnsIn = quarter((a) => [RADIUS * (Math.sin(a) - 1), RADIUS * (1 - Math.cos(a))]);
  const turnsOut = quarter((a) => [RADIUS * (1 - Math.cos(a)), RADIUS * (1 - Math.sin(a))]);
  const deadEnd = Array.from({ length: 14 }, (_, i) => at(0, lerp(RADIUS, DEAD_END, (i + 1) / 14)));
  const lamps = [[...at(76, BESIDE), BEYOND], [...at(-68, 15), BEYOND], [...at(-4, DEAD_END + 10), BEYOND]];
  const light = lightFrom(lamps, palette);
  const roads = [main, ways([...turnsIn, ...deadEnd]), ways(turnsOut)];
  const stop = bufferStop([...at(0, DEAD_END), NEARER], palette);
  group.add(track(roads, palette, light), yardLamps(lamps, palette, accent).group, stop);
  // The way in, from far enough back to hold the wagon that is next, and the way out.
  const [BACK, OFF] = [-50, 50];
  const wayIn = ways([at(BACK), ...turnsIn, ...deadEnd]);
  const wayOut = ways([...[...deadEnd].reverse(), ...turnsOut, at(OFF)]);

  // --- the wagons, and where each stands after every row ---
  const train = wagons(TOKENS, palette, accent);
  const [stackEnd] = wagons([{ text: "$", kind: "end" }], palette, accent);
  const cars = [...train, stackEnd];
  for (const { node } of cars) group.add(node);
  const shadows = shadowsUnder(cars, palette);
  group.add(shadows.mesh);

  // The distances from the middle of the three ways of wagons standing on one of them, the nearest first.
  const lined = (row, gap) => {
    let edge = NEAR;
    return row.map((car) => {
      const middle = edge + outer(car.kind) / 2;
      edge += outer(car.kind) + gap;
      return middle;
    });
  };
  const placesOf = (rows) => new Map(Object.entries(rows).flatMap(([on, row]) => lined(row, on === "stack" ? APART : 0).map((far, i) => [row[i], { on, far }])));
  let rows = { line: train, stack: [stackEnd], left: [] };
  const after = [placesOf(rows)];
  for (const text of MOVES) {
    const car = train.find((one) => one.text === text);
    rows = rows.line.includes(car)
      ? { ...rows, line: rows.line.slice(1), stack: [car, ...rows.stack] }
      : { ...rows, stack: rows.stack.slice(1), left: [car, ...rows.left] };
    after.push(placesOf(rows));
  }
  const leaving = [...rows.left].reverse();

  const stand = (car, { on, far }) => {
    if (on === "line") seat(car, main, -far - FROM);
    else if (on === "left") seat(car, main, far - FROM);
    else seat(car, wayIn, wayIn.length - (DEAD_END - far));
  };
  // The way each row's wagon takes, and from where to where along it. It comes out rear end first: a wagon is the same from both ends, so it
  // can stand either way round once it is out.
  const taken = MOVES.map((text, row) => {
    const car = train.find((one) => one.text === text);
    const [here, there] = [after[row].get(car), after[row + 1].get(car)];
    return there.on === "stack"
      ? { car, line: wayIn, from: -here.far - BACK, to: wayIn.length - (DEAD_END - there.far), backing: false }
      : { car, line: wayOut, from: DEAD_END - here.far, to: wayOut.length - (OFF - there.far), backing: true };
  });
  // One row's move, k of the way through it. The wagons behind the one that goes close up as it leaves, and the ones it comes to make room
  // as it arrives.
  const play = (row, k) => {
    const [was, is] = [after[row], after[Math.min(row + 1, MOVES.length)]];
    for (const car of cars) {
      const [here, there] = [was.get(car), is.get(car)];
      if (here.on === there.on) {
        const share = there.far < here.far ? k / 0.6 : (k - 0.4) / 0.6;
        stand(car, { on: here.on, far: lerp(here.far, there.far, ease(clamp01(share))) });
      } else if (k >= 1) {
        stand(car, there);
      } else {
        const { line, from, to, backing } = taken[row];
        seat(car, line, lerp(from, to, ease(k)), backing);
      }
    }
  };

  // As the act opens, which is how the engine weighs the set when it decides where to put it.
  play(0, 0);

  // --- the board, and the signal that lets the train go ---
  const board = rollBoard({
    width: 74, row: 5.8, legs: 5, shown: 5, what: "the stack table",
    columns: [["Stack", 0.035], ["Input", 0.245], ["Action", 0.475], ["| values", 0.76]], rows: TABLE
  }, palette, accent);
  board.node.position.set(8, 0, -54);
  group.add(board.node);
  const signal = semaphore([...at(94, 5.5), BEYOND], palette, accent);
  group.add(signal.node);
  const passing = goesBehindWords(board.node, signal.node, stop, ...cars.map(({ node }) => node));
  // They run the way this row's wagon takes, under it and on to where it stops; between two moves, the way of the next; and with the table
  // done, the way the train will go.
  const running = railLights(palette, accent, { most: 5, apart: 36, wide: 17 });
  group.add(running.mesh);

  // --- the words ---
  const label = labeller(group, palette, accent);
  // The step being played is one caption whose words change. It goes along with the reader, so it keeps its place in the picture, below the
  // wagons and clear of the page's own steps, and comes up as the wagons on the way in run out. Its place is given from the point the
  // reader looks at.
  const CAPTION = { from: [30, 39], to: [47, 20] };
  const steps = STEPS.map(([words, sub, from, to]) => ({ from, to, plate: label(words, sub, new THREE.Vector3(), { primary: true }) }));
  const stack = label("The stack", "a dead end: last in, first out", over(-26, 34, 2));

  const home = crateColour(accent, palette);
  // The reader goes along with the story, from the line of text still to come to the wagons that have left, and rises on the way: the yard
  // empties from its near end, and seen from one height what is left of it would slide up the picture. It starts where both end marks are
  // in the picture and comes to rest as the table's last row is printed.
  const ALONG = 0.93;
  const view = overlook({ look: [-14, 10, 14], then: [[ALONG, [-55, 25, 6]]], distance: 150, lean: [1, 0.97], pitch: 0.44 });
  const lamp = { at: new THREE.Vector3(), reach: 34, strength: 1, colour: new THREE.Color() };
  const arrival = { stands: train.map((car) => -after[0].get(car).far - FROM), lampAt: over(-30, -4, 24), lampReach: 34 };
  const parked = leaving.map((car) => after[MOVES.length].get(car).far - FROM);
  // After the last move it walks the train that has left, from its end to its front.
  const walked = [...taken, { line: main, from: parked[parked.length - 1], to: parked[0] }];
  const walks = new THREE.Vector3();
  const walksNext = new THREE.Vector3();
  const station = {
    group,
    contained: true,
    aimFollow: 0.35,
    hold: HOLD,
    floor: 0,
    ground: yardGround([[-70, -95], [95, 100]], roads, palette, 53),
    lamp,
    lamps,
    main,
    arrival,
    leaves: parked,
    camera: view.camera,
    mod: view.mod,
    update(t, p, camera, past) {
      const flown = clamp01(past);
      const here = past >= 0 && past < 1;
      const played = clamp01((p - FIRST) / (EACH * MOVES.length)) * MOVES.length;
      const row = Math.min(MOVES.length, Math.floor(played));
      const k = clamp01((played - row) / MOVING);
      play(row, k);
      passing(past);
      board.show(past);

      // The board prints a row as its wagon sets off.
      const accepted = clamp01((p - CLOSES) / (EACH * MOVING));
      board.print(row + ease(clamp01(k / 0.55)) + ease(clamp01(accepted / 0.55)));
      const signalClear = ease(clamp01((accepted - 0.4) / 0.6));
      signal.set(signalClear);

      const way = k < 1 ? taken[row] : taken[row + 1];
      const lights = k < 1 ? 1 - ease(clamp01((k - 0.9) / 0.1)) : ease(clamp01((played - row - MOVING) / (1 - MOVING)));
      const open = 1 - clamp01(flown / 0.05);
      running.run(t, [way ? { ...way, strength: lights * open } : { line: main, from: -NEAR - FROM, to: main.length, strength: signalClear * open }]);

      // The light walks the way of this row's move, and goes over to the next one's in the moment there is between two.
      const there = t > 0 ? 0.5 - 0.5 * Math.cos((t / WALKS.seconds) * Math.PI * 2) : 0.5;
      const walk = ({ line, from, to }, out) => line.on(lerp(from, to, there), out);
      walk(walked[row], walks);
      if (k === 1 && row < MOVES.length) walks.lerp(walk(walked[row + 1], walksNext), ease(clamp01((played - row - MOVING) / (1 - MOVING))));
      walks.y = WALKS.high;
      const begun = ease(clamp01(p / FIRST));
      lamp.at.lerpVectors(arrival.lampAt, walks, begun);
      lamp.reach = lerp(arrival.lampReach, WALKS.reach, begun);
      lamp.colour.copy(accent).multiplyScalar(palette.lightRoom ? 1 : 1 + begun);

      cars.forEach((car) => {
        car.node.visible = car === stackEnd || (past >= 0 && (car.kind === "end" || here));
        car.shine(light(car.node.position.x, car.node.position.z));
        car.tint(home, accent);
      });
      if (flown > 0 && here && station.onward) depart(station, leaving, parked, flown, palette, accent);
      shadows.follow();

      const shown = here && flown < 0.02;
      const held = clamp01(p / HOLD);
      const { look } = view.camera(held);
      const [x, z] = CAPTION.from.map((from, i) => lerp(from, CAPTION.to[i], ease(clamp01(held / ALONG))));
      for (const { from, to, plate } of steps) {
        plate.position.set(look.x + x, 2, look.z + z);
        plate.show(shown && p >= from && p < to);
      }
      stack.show(shown && p < startOf(5));
    }
  };
  // Down beside the wheels, with the engine ahead.
  return Object.assign(station, rideBeside(station, {
    views: [{ turn: 0.12, pitch: 0.24, distance: 136, inset: [26, -8] }, { turn: 0.18, pitch: 0.12, distance: 88, inset: [35, 0] }],
    by: [0.38, 0.77], long: 58, lag: 0.05
  }));
}
