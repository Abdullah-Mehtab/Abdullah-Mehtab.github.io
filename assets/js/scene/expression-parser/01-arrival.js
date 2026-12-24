// ABOUTME: Act one's set for the Expression Parser Compiler: the line of text a+b*c$ comes into the yard as one train of six wagons.
// ABOUTME: While the title is read it is cut, front wagon first, until each piece stands by itself; then it runs on to the next yard.
import { THREE, clamp01, ease, lerp } from "../kit.js";
import { BESIDE, BEYOND, NEARER, at, lightFrom, over, overlook, rideBeside, road, straight, track, yardGround, yardLamps } from "./yard.js";
import { TOKENS, crateColour, depart, seat, shadowsUnder, standing, wagons } from "./wagons.js";
import { labeller, roofsOf } from "./signs.js";

// This yard's stretch of the line, along it from the yard's middle.
const FROM = -130;
const TO = 74;
// Where the last wagon's buffers stop, and the room between two wagons once they are cut.
const BUFFERS = -42;
const GAP = 3;
// How far back the train is when the page opens, and how long it takes to roll in.
const ROLLS_IN = { from: 96, seconds: 4.6 };
// The share of the act that the reader stays for, and the shares of it over which each wagon is drawn off the ones behind it.
const HOLD = 0.723;
const CUT = { from: 0.021, each: 0.0215, takes: 0.0585 };
const cutOf = (i, p) => ease(clamp01((p - CUT.from - i * CUT.each) / CUT.takes));
// Once it is cut, each kind of wagon is named, from this share of the act on, and stands out from the others until the next one is.
const NAMED = { name: 0.185, operator: 0.366, end: 0.547 };
const ENDS = { name: NAMED.operator, operator: NAMED.end, end: 0.7 };
const during = (from, to, p) => ease(clamp01((p - from) / 0.022)) - ease(clamp01((p - to) / 0.022));
// The light that reads the line, wagon by wagon: how long one reading takes.
const READING = 6.5;

export function buildArrival(palette) {
  const group = new THREE.Group();
  const accent = palette.accents[0];

  // The road the train stands on, and beside it the others, which all run together into it on the way out: two beyond it, and one on the
  // reader's side. With a second one there the empty roads took more of the picture than the train.
  const main = straight(FROM, TO);
  const beside = (across, joins) => road(across, { from: FROM, joins });
  const beyond = beside(14, [18, 62]);
  const roads = [main, beyond, beside(28, [-22, 22, beyond]), beside(-14, [30, 74])];
  const lamps = [[...at(-70, 21), BEYOND], [...at(-14, 21), BEYOND], [...at(42, 14 + BESIDE), BEYOND], [...at(-104, -21), NEARER]];
  const light = lightFrom(lamps, palette);
  group.add(track(roads, palette, light, { used: 1 }), yardLamps(lamps, palette, accent).group);

  const cars = wagons(TOKENS, palette, accent);
  const kinds = TOKENS.map(({ kind }) => kind);
  // Measured from where this stretch of the line starts, as everything that stands on it is.
  const coupled = standing(kinds, BUFFERS - FROM);
  const cut = standing(kinds, BUFFERS - FROM, Array(5).fill(GAP));
  cars.forEach((car, i) => { seat(car, main, cut[i]); group.add(car.node); });
  const shadows = shadowsUnder(cars, palette);
  group.add(shadows.mesh);

  // --- the words ---
  const { roofs, follow } = roofsOf(cars);
  const say = labeller(0, group, palette).says([
    [0, "One line of text", "a+b*c$, cut into six tokens", roofs[2]],
    [NAMED.name, "Names", "a, b and c hold values", roofs[4]],
    [NAMED.operator, "Operators", "+ and * say what to do", roofs[3]],
    [NAMED.end, "End mark", "$ closes the line", roofs[5]]
  ]);

  // How brightly a wagon is lit for that: in a dark room the others go darker, and in a pale one paler, which is how each steps back there.
  const [others, named] = palette.lightRoom ? [1.4, 0.85] : [0.55, 1.4];
  const litFor = (kind, p) => lerp(1, lerp(others, named, during(NAMED[kind], ENDS[kind], p)), during(NAMED.name, ENDS.end, p));

  const home = crateColour(accent, palette);
  // The reader comes nearer as the line is cut, and is nearest when each piece stands by itself.
  const view = overlook({ look: [-38, 4, 20], distance: 136, lean: [1.18, 1], pitch: 0.46 });
  const lamp = { at: new THREE.Vector3(), reach: 0, strength: 1, colour: new THREE.Color() };
  let arrived = -ROLLS_IN.seconds;
  let seen = -10;
  const parked = [];
  const station = {
    group,
    contained: true,
    aimFollow: 0.35,
    hold: HOLD,
    floor: 0,
    ground: yardGround([[-70, -80], [95, 110]], roads, palette),
    lamp,
    lamps,
    main,
    leaves: cut,
    camera: view.camera,
    mod: view.mod,
    update(t, p, camera, past) {
      // It rolls in when the page opens at the top, and again when the film comes round to its start. Opened further on, or with the clock
      // held, it is already here.
      if (t - seen > 1.5 && p < 0.05) arrived = t;
      seen = t;
      const slowing = t > 0 ? 1 - clamp01((t - arrived) / ROLLS_IN.seconds) : 0;
      const behind = ROLLS_IN.from * slowing ** 2.4;
      cars.forEach((car, i) => { parked[i] = lerp(coupled[i], cut[i], cutOf(i, p)) - behind; });

      // Low and close to the wagons, on the reader's side of them, from the first to the last and then again.
      const read = t > 0 ? ((t - arrived) / READING) % 1 : 0.35;
      const reading = lerp(cut[0] + 8, cut[5] - 8, clamp01(read * 1.15)) - behind;
      lamp.at.set(...over(reading + FROM, -9, 12).toArray());
      lamp.reach = 15;
      lamp.colour.copy(accent).multiplyScalar(palette.lightRoom ? 1 : 1.6 * ease(clamp01(Math.min(read, 1 - read) * 7)));

      const flown = clamp01(past);
      const here = past < 1;
      cars.forEach((car, i) => {
        car.node.visible = here;
        if (flown > 0) return;
        seat(car, main, parked[i]);
        car.shine(light(car.node.position.x, car.node.position.z) * litFor(car.kind, p));
        car.tint(home, accent);
      });
      if (flown > 0 && here && station.onward) depart(station, cars, parked, flown, palette, accent);
      shadows.follow();

      follow();
      say(p, flown <= 0.02, t, camera);
    }
  };
  // From the reader's side of the train round to where its six letters read as the line of text they are.
  return Object.assign(station, rideBeside(station, {
    views: [{ turn: 0.1, pitch: 0.46, distance: 158, inset: [38, 6] }, { turn: 0.5, pitch: 0.32, distance: 134, inset: [42, 3] }],
    by: [0.24, 0.64], long: 72
  }));
}
