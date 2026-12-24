// ABOUTME: Act two: the reader comes up to the PC and in through its glass, and goes along the street in it, from the attacker's house to each of
// ABOUTME: the three it is up against. A house has its lights on once the reader has been there.
import { THREE, clamp01, ease, lerp } from "../kit.js";
import { PC, inTown } from "./pc.js";
import { PLOTS } from "./street.js";
import { says, settled, view } from "./views.js";

export function buildNetwork(stage) {
  const { palette, town } = stage;
  const inner = new THREE.Group();
  const see = (x, y, z, turn, pitch, across, high) => { const at = inTown(x, y, z); return view(at.x, at.y, at.z, turn, pitch, across, high); };
  const whole = see(4, 24, 0, -33, -10, 98, 84);
  const row = see(3, 9, 2, -34, -11, 80, 44);
  // The houses in the order in which they are come to, from where on each is named, when the reader stands before it, and what is said of it, with
  // the line to its roof if it is not to go to `at`. The printed name under it is in the picture too.
  const stops = [
    { name: "kali", from: 0.148, stay: [0.2, 0.3], see: see(PLOTS.kali - 3, 6.8, 4, -27, -7, 27, 41), said: ["Kali", "every attack starts here"] },
    { name: "old", from: 0.343, stay: [0.38, 0.49], see: see(PLOTS.old - 2, 4, 4, -27, -8, 27, 35), said: ["Metasploitable 2", "old, and full of holes"] },
    { name: "server", from: 0.538, stay: [0.57, 0.695], see: see(PLOTS.server - 1, 13.6, 4, -27, -5, 31, 53), said: ["Metasploitable 3", "each door is an open port"], at: inTown(PLOTS.server + 1.1, 6.2, 4.8) },
    { name: "linux", from: 0.735, stay: [0.775, 0.86], see: see(PLOTS.linux - 2, 5.4, 4, -27, -7, 27, 38), said: ["Metasploitable 3", "the same, on Ubuntu"] }
  ];
  const say = says(1, inner, palette, [
    [0, "Home PC", "a virtual machine in each house", [PC.at[0] + 4, PC.high + 0.5, PC.at[2]]],
    ...stops.map(({ name, from, said, at }) => [from, ...said, at ?? inTown(PLOTS[name], town.houses[name].high + 2.9, 1.5)])
  ]);
  return stage.act(1, {
    inner, faces: 25, hold: 0.81,
    views: [[0, whole], [0.07, whole], ...stops.flatMap(({ stay: [from, to], see: at }) => [[from, at], [to, at]]), [0.95, row], [1, row]],
    update(time, p, camera) {
      const now = settled() || stage.along > 1 ? 1 : p;
      say(now, stage.reads(1) && !settled(), time, camera);
      if (stage.at !== 1) return;
      stage.near = ease(clamp01((now - 0.07) / 0.12)) * (1 - ease(clamp01((now - 0.86) / 0.07)));
      // On the way in the lights go down, and come on again one house after another.
      const dark = ease(clamp01((now - 0.04) / 0.1));
      const lights = stops.map(({ name, stay: [from] }) => [name, lerp(1, 0.1 + 0.9 * ease(clamp01((now - from + 0.03) / 0.05)), dark)]);
      stage.setTown({ time, awake: Object.fromEntries(lights) });
    }
  });
}
