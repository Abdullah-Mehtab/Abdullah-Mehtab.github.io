// ABOUTME: Act one: the whole desk, then the laptop, the three targets on their monitor, Kali on the other, and on to the PC that runs them,
// ABOUTME: where the lights of a town are already on behind the glass.
import { THREE, clamp01, ease } from "../kit.js";
import { KALI_AT, LAPTOP_AT, TARGETS_AT } from "./machines.js";
import { PC } from "./pc.js";
import { says, settled, spotIn, view } from "./views.js";

export function buildOverview(stage) {
  const { palette } = stage;
  const inner = new THREE.Group();
  const [x, , z] = LAPTOP_AT[0].at;
  const wide = view(104, 31, -8, -30, -13, 150, 94, 103, 9);
  const laptop = view(x, 11.5, z, -14, -11, 48, 36);
  const targets = view(TARGETS_AT[0], 29, TARGETS_AT[2], -15, -5, 76, 66);
  const kali = view(KALI_AT[0] - 2, 24, 2, -19, -12, 80, 76);
  // Each name takes over as its thing comes into the picture.
  const over = ([left, , back], dx, high, dz = 0) => [left + dx, high, back + dz];
  const say = says(0, inner, palette, [
    [0, "Home PC", "runs it all", over(PC.at, 4, PC.high + 0.5)],
    [0.202, "Two monitors", "targets left, attacker right", [(TARGETS_AT[0] + KALI_AT[0]) / 2, 38, TARGETS_AT[2]]],
    [0.4, "Windows 10", "also a target", spotIn(laptop, 0.325, 0.36)],
    [0.619, "Metasploitable", "the vulnerable targets", over(TARGETS_AT, 3, 48, 3)],
    [0.821, "Kali", "the attacking machine", over(KALI_AT, 1, 48, 3)]
  ]);
  return stage.act(0, {
    inner, faces: 8, hold: 0.808,
    // At Kali the reader still leans in a little, or nothing in the picture would move once its scan is done.
    views: [[0, wide], [0.095, wide], [0.476, laptop], [0.536, laptop], [0.679, targets], [0.714, targets], [0.881, kali], [1, { ...kali, across: 74, high: 70 }]],
    update(time, p, camera) {
      const here = settled() ? 1 : p;
      say(here, stage.reads(0), time, camera);
      if (stage.at !== 0) return;
      stage.near = 0;
      stage.setTown({ time });
      // Once the reader goes on to Kali, the laptop and the targets are behind them and go to sleep.
      stage.desk.leave(settled() ? 0 : ease(clamp01((here - 0.744) / 0.1)));
    }
  });
}
