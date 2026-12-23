// ABOUTME: Act two's set for the Expression Parser Compiler: the line divides, and the same wagons stand on both roads coupled two ways,
// ABOUTME: 20 on the back road and 14 on the front. The rewritten grammar goes up on a board and closes the back road.
//
// Which wagons are coupled is which pair is worked out first, and the working is on the wagons in the order a reader should take it in:
// the names roll from letters to their values, then the coupled pair's crate rolls to its result, then the other crate to the total, and
// only then are the two readings named. Shown as answers alone, the 20 and the 14 had no visible reason (owner, 2026-10-29).
import { THREE, clamp01, ease, lerp } from "../kit.js";
import { BESIDE, BEYOND, at, goesBehindWords, lightFrom, over, overlook, railLights, rideBeside, road, semaphore, straight, track, yardGround, yardLamps } from "./yard.js";
import { SHOWS, TOKENS, crateColour, depart, seat, shadowsUnder, sinks, standing, wagons } from "./wagons.js";
import { labeller, slatBoard } from "./signs.js";

// This yard's stretch of the line, along it from the yard's middle, and the road beside it.
const FROM = -118;
const TO = 124;
const APART = 24;
const LEAVES = -86;
// How far off the line's middle the back road begins to go dark with the rule, and where it is dark: from the edge of the line's own stones.
const PARTS = [5, 12];
// Where the last wagon's buffers stand on both roads, and the room between two wagons that are not coupled.
const BUFFERS = -38;
const GAP = 7;
// The end mark is not part of either reading: it waits further back, out of the picture.
const END_MARK = -78;
// One train comes along the line with the reader. The one for the other reading backs in along its own road over the last of the ride, from
// this far off, and stops as theirs does.
const BACKS_IN = { from: 88, since: -0.16 };

// The shares of the act at which each thing happens. A reader takes in the values, the first sum on both roads, the second, then the two
// readings by name, and then the rule.
const VALUES = [0.03, 0.09];
const FIRST = [0.14, 0.18];
const SECOND = [0.24, 0.28];
const NAMED = 0.34;
const RULE = [0.38, 0.47];
const CLOSED = [0.45, 0.52];
const through = ([from, to], p) => ease(clamp01((p - from) / (to - from)));

export function buildJunction(palette) {
  const group = new THREE.Group();
  const accent = palette.accents[1];

  const main = straight(FROM, TO);
  const back = road(APART, { leaves: [LEAVES, LEAVES + 60], joins: [62, TO - 4] });
  const lampsFront = [[...at(-72, BESIDE), BEYOND]];
  const lampsBack = [[...at(-26, APART + BESIDE), BEYOND], [...at(34, APART + BESIDE), BEYOND]];
  const lamps = [...lampsFront, ...lampsBack];
  const light = lightFrom(lamps, palette);
  const backLamps = yardLamps(lampsBack, palette, accent);
  const backTrack = track([back], palette, light, { under: 1 });
  // They set off side by side from where the line divides, one along each road, and meet where the two come together again.
  const running = railLights(palette, accent, { most: 8 });
  group.add(running.mesh);
  group.add(track([main], palette, light), backTrack, yardLamps(lampsFront, palette, accent).group, backLamps.group);

  // --- the two trains ---
  const reading = TOKENS.filter(({ kind }) => kind !== "end");
  const kinds = reading.map(({ kind }) => kind);
  // Coupled b*c in front, a+b behind.
  const front = wagons(TOKENS, palette, accent);
  const stands = [...standing(kinds, BUFFERS - FROM, [GAP, GAP, 0, 0]), END_MARK - FROM];
  const twin = wagons(reading, palette, accent);
  const twinStands = standing(kinds, BUFFERS - LEAVES, [0, 0, GAP, GAP]);
  twin.forEach((car, i) => { seat(car, back, twinStands[i]); group.add(car.node); });
  front.forEach((car, i) => { seat(car, main, stands[i]); group.add(car.node); });
  const shadows = shadowsUnder(front, palette);
  const twinShadows = shadowsUnder(twin, palette);
  group.add(shadows.mesh, twinShadows.mesh);
  const sunk = { value: 0 };
  sinks(backTrack, sunk, palette, PARTS);
  for (const thing of [twinShadows.mesh, ...twin.map(({ node }) => node)]) sinks(thing, sunk, palette);

  // --- the signals, one at the front of each train, and the rule ---
  const signals = [5.5, APART + 5.5].map((across) => {
    const signal = semaphore([...at(46, across), BEYOND], palette, accent);
    signal.set(1);
    group.add(signal.node);
    return signal;
  });
  const rule = slatBoard({ width: 21, row: 3.6, legs: 2.6, title: "Levels", lines: [["E", "+  -"], ["T", "*  /"], ["F", "name"]] }, palette, accent);
  rule.node.position.set(-12, 0, 71);
  group.add(rule.node);
  const passing = goesBehindWords(rule.node, ...[...signals, ...front, ...twin].map(({ node }) => node));

  // --- the words ---
  const label = labeller(group, palette, accent);
  const under = over(-24, -20, 2);
  const above = over(-4, APART, 20);
  // A crate's working is named beside it, with a line to the crate that shows it.
  const sum = (words, sub, car, place, y) => label(words, sub, place, { names: new THREE.Vector3(car.node.position.x, y, car.node.position.z) });
  const values = label("a = 2, b = 3, c = 4", "the same on both tracks", under);
  const sums = [
    [sum("3×4 = 12", "worked out first", front[3], over(-32, -14, 2), 2.6), sum("2+3 = 5", "worked out first", twin[1], over(6, APART, 18.5), 9.8)],
    [sum("2+12 = 14", "and then the +", front[1], over(-1, -12, 2), 2.6), sum("5×4 = 20", "and then the ×", twin[3], over(-14, APART, 18.5), 9.8)]
  ];
  const fourteen = label("2+(3×4) = 14", "the other way", under);
  const twenty = label("(2+3)×4 = 20", "one way to read it", above);
  const left = label("2+(3×4) = 14", "the only reading left", under, { primary: true });

  const home = crateColour(accent, palette);
  // Nearer as the working goes on, and nearest for the rule that settles it.
  const view = overlook({ look: [-26, 4, 23], distance: 123, lean: [1.16, 1], pitch: 0.54 });
  const lamp = { at: new THREE.Vector3(), reach: 40, strength: 1, colour: new THREE.Color() };
  const arrival = { stands, lampAt: over(4, 4, 26), lampReach: 40 };
  const overFront = over(0, -8, 22);
  const station = {
    group,
    contained: true,
    aimFollow: 0.35,
    hold: 0.55,
    floor: 0,
    ground: yardGround([[-60, -80], [95, 100]], [main, back], palette, 47),
    lamp,
    lamps,
    main,
    arrival,
    leaves: stands,
    camera: view.camera,
    mod: view.mod,
    update(t, p, camera, past) {
      const flown = clamp01(past);
      const here = past >= 0 && past < 1;
      const closed = through(CLOSED, p);
      passing(past);
      rule.show(past);

      // The blinds. The front train goes back to its letters as it leaves.
      const counted = through(VALUES, p);
      const spelt = 1 - ease(clamp01(flown / 0.14));
      for (const train of [front, twin]) {
        const behind = train === twin;
        for (const car of train) {
          if (car.kind === "end") continue;
          if (car.kind === "name") { car.roll(lerp(SHOWS.letter, SHOWS.value, behind ? counted : counted * spelt)); continue; }
          const first = (car.text === "*") !== behind;
          const done = through(first ? FIRST : SECOND, p);
          car.roll(behind ? lerp(SHOWS.otherLetter, SHOWS.otherValue, done) : lerp(SHOWS.letter, SHOWS.value, done * spelt));
        }
      }

      // The rule goes up slat by slat, the back signal drops, and the back road goes dark with the train on it.
      for (let i = 0; i < 3; i++) {
        const [from, to] = RULE;
        const each = (to - from) / 3;
        rule.turn(i, through([from + i * each * 0.8, from + i * each * 0.8 + each * 1.4], p));
      }
      signals[1].set(1 - through([CLOSED[0], CLOSED[0] + 0.03], p));
      sunk.value = 0.8 * closed;
      backLamps.burn(1 - closed);
      const open = 1 - clamp01(flown / 0.05);
      running.run(t, [
        { line: main, from: LEAVES - FROM, to: LEAVES - FROM + back.length, strength: open },
        { line: back, from: 0, to: back.length, strength: open * (1 - closed) }
      ]);

      lamp.at.lerpVectors(arrival.lampAt, overFront, closed);
      lamp.reach = lerp(arrival.lampReach, 26, closed);
      lamp.colour.copy(accent).multiplyScalar(1 + (palette.lightRoom ? 0 : 0.5 * closed));
      front.forEach((car, i) => {
        car.node.visible = here;
        if (flown > 0) return;
        seat(car, main, stands[i]);
        car.shine(Math.max(light(car.node.position.x, car.node.position.z), palette.lightRoom ? 1 : 1.25 * closed));
        car.tint(home, accent);
      });
      if (flown > 0 && here && station.onward) depart(station, front, stands, flown, palette, accent);
      shadows.follow();
      const off = BACKS_IN.from * clamp01(past / BACKS_IN.since) ** 1.5;
      twin.forEach((car, i) => {
        car.node.visible = past > BACKS_IN.since;
        seat(car, back, twinStands[i] + off);
        car.shine(light(car.node.position.x, car.node.position.z));
      });
      twinShadows.follow();

      const shown = here && flown < 0.02;
      const during = (from, to) => shown && p >= from && p < to;
      values.show(during(VALUES[0], FIRST[0] - 0.01));
      sums.forEach((pair, i) => {
        const [from, to] = [[FIRST[0] + 0.02, SECOND[0] - 0.01], [SECOND[0] + 0.02, NAMED - 0.01]][i];
        pair.forEach((plate) => plate.show(during(from, to)));
      });
      fourteen.show(during(NAMED, CLOSED[0]));
      twenty.show(during(NAMED, CLOSED[0]));
      left.show(during(CLOSED[0] + 0.01, 2));
    }
  };
  // From above, so the stack comes into the picture ahead of the train. Any steeper or further round and its letters are seen edge on.
  return Object.assign(station, rideBeside(station, {
    views: [{ turn: -0.2, pitch: 0.79, distance: 164, inset: [48, -8] }], by: [0.38, 0.67], long: 72
  }));
}
