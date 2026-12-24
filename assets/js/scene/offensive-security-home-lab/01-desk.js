// ABOUTME: Act one: the whole desk, then the laptop, the three targets on their monitor, Kali on the other, and on to the PC that runs them,
// ABOUTME: where the lights of a town are already on behind the glass.
import { THREE, clamp01, ease } from "../kit.js";
import { KALI_AT, LAPTOP_AT, TARGETS_AT } from "./machines.js";
import { PC } from "./pc.js";
import { nameOf, settled, spotIn, view } from "./views.js";

export function buildOverview(stage) {
  const { palette } = stage;
  const inner = new THREE.Group();
  const [x, , z] = LAPTOP_AT[0].at;
  const wide = view(104, 31, -8, -30, -13, 150, 94, 103, 9);
  const laptop = view(x, 11.5, z, -14, -11, 48, 36);
  const targets = view(TARGETS_AT[0], 29, TARGETS_AT[2], -15, -5, 76, 66);
  const kali = view(KALI_AT[0] - 2, 24, 2, -19, -12, 80, 76);
  // Each name is up where its thing is what the reader looks at.
  let here = 0;
  const over = ([left, , back], dx, high, dz = 0) => [left + dx, high, back + dz];
  const names = [
    ["Home PC", "runs it all", over(PC.at, 6, PC.high + 10), over(PC.at, 4, PC.high + 0.5), () => here < 0.2],
    ["Windows 10", "also a target", spotIn(laptop, 0.72, 0.62), spotIn(laptop, 0.325, 0.36), () => here > 0.34 && here < 0.58],
    ["Metasploitable", "the vulnerable targets", over(TARGETS_AT, 4, 55, 3), over(TARGETS_AT, 3, 48, 3), () => here > 0.6 && here < 0.8],
    ["Kali", "the attacking machine", over(KALI_AT, 2, 55, 3), over(KALI_AT, 1, 48, 3), () => here > 0.86 && stage.along < 0.12]
  ].map(([words, sub, at, to, shown]) => ({ plate: nameOf(inner, palette, words, sub, at, to), shown }));
  return stage.act(0, {
    inner, faces: 8, hold: 0.79,
    views: [[0, wide], [0.06, wide], [0.48, laptop], [0.55, laptop], [0.68, targets], [0.75, targets], [0.92, kali], [1, kali]],
    update(time, p) {
      here = settled() ? 1 : p;
      for (const { plate, shown } of names) plate.show(shown());
      if (stage.at !== 0) return;
      stage.near = 0;
      stage.setTown({ time });
      // Once the reader goes on to Kali, the laptop and the targets are behind them and go to sleep.
      stage.desk.leave(settled() ? 0 : ease(clamp01((here - 0.78) / 0.1)));
    }
  });
}
