// ABOUTME: Act two: the reader comes up to the PC and in through its glass, and goes along the street in it, from the attacker's house to each of
// ABOUTME: the three it is up against. A house has its lights on once the reader has been there.
import { THREE, clamp01, ease, lerp } from "../kit.js";
import { PC, inTown } from "./pc.js";
import { PLOTS } from "./street.js";
import { nameOf, settled, spotIn, view } from "./views.js";

export function buildNetwork(stage) {
  const { palette, town } = stage;
  const inner = new THREE.Group();
  const see = (x, y, z, turn, pitch, across, high) => { const at = inTown(x, y, z); return view(at.x, at.y, at.z, turn, pitch, across, high); };
  const whole = see(4, 24, 0, -33, -10, 98, 84);
  const row = see(3, 9, 2, -34, -11, 80, 44);
  const tower = see(PLOTS.server - 1, 13.6, 4, -27, -5, 31, 53);
  // The houses in the order in which they are come to, when the reader stands before each, and what is said of it. The printed name under it is
  // in the picture too.
  const stops = [
    { name: "kali", stay: [0.185, 0.265], see: see(PLOTS.kali - 3, 6.8, 4, -27, -7, 27, 41), said: ["Kali", "every attack starts here"] },
    { name: "old", stay: [0.345, 0.425], see: see(PLOTS.old - 2, 4, 4, -27, -8, 27, 35), said: ["Metasploitable 2", "old, and full of holes"] },
    { name: "server", stay: [0.5, 0.615], see: tower, said: ["Metasploitable 3", "each door is an open port"], at: spotIn(tower, 0.1, 0.87) },
    { name: "linux", stay: [0.69, 0.77], see: see(PLOTS.linux - 2, 5.4, 4, -27, -7, 27, 38), said: ["Metasploitable 3", "the same, on Ubuntu"] }
  ];
  // Each name hangs over its house. There is less room over the tower, so its name has a place in the picture.
  const names = stops.map(({ name, said, at }) => {
    const top = town.houses[name].high + 2.9;
    return nameOf(inner, palette, ...said, at ?? inTown(PLOTS[name] + 1, top + 3.6, 2), inTown(PLOTS[name], top, 1.5));
  });
  const outside = nameOf(inner, palette, "Home PC", "a virtual machine in each house", spotIn(whole, -0.36, 0.86));
  return stage.act(1, {
    inner, faces: 25, hold: 0.81,
    views: [[0, whole], [0.07, whole], ...stops.flatMap(({ stay: [from, to], see: at }) => [[from, at], [to, at]]), [0.93, row], [1, row]],
    update(time, p) {
      const now = settled() || stage.along > 1 ? 1 : p;
      const here = stage.along === 1 && !settled();
      outside.show(stage.along > 0.7 && now < 0.1);
      names.forEach((plate, i) => { const [from, to] = stops[i].stay; plate.show(here && now > from - 0.03 && now < to + 0.03); });
      if (stage.at !== 1) return;
      stage.near = ease(clamp01((now - 0.07) / 0.12)) * (1 - ease(clamp01((now - 0.86) / 0.07)));
      // On the way in the lights go down, and come on again one house after another.
      const dark = ease(clamp01((now - 0.04) / 0.1));
      const lights = stops.map(({ name, stay: [from] }) => [name, lerp(1, 0.1 + 0.9 * ease(clamp01((now - from + 0.03) / 0.05)), dark)]);
      stage.setTown({ time, awake: Object.fromEntries(lights) });
    }
  });
}
