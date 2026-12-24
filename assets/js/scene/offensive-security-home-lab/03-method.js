// ABOUTME: Act three: the seven steps of the method, played on No. 22, the Windows server. The attacker is the one purple light in the town, and
// ABOUTME: takes the tower floor by floor.
import { THREE, clamp01, ease, lerp } from "../kit.js";
import { CHIP_TOP } from "./houses.js";
import { inTown } from "./pc.js";
import { HOLD, STANDS, STEPS, stepNames } from "./steps.js";
import { PLOTS, lane } from "./street.js";
import { settled, share, view } from "./views.js";

// What the attacker leaves behind: the small door is not quite shut again.
export const LEFT_BEHIND = { spare: 0.45 };

export function buildMethod(stage) {
  const { palette, town: { houses: { server } } } = stage;
  const inner = new THREE.Group();
  const see = (x, y, z, turn, pitch, across, high) => { const at = inTown(x, y, z); return view(at.x, at.y, at.z, turn, pitch, across, high); };
  const S = PLOTS.server;
  const door = server.slots[0];
  const street = see(6, 10, 2, -42, -9, 74, 42);
  const doors = see(S - 0.4, 5.6, 4.6, -23, -5, 19.5, 23);
  const lock = see(door + 0.2, 4.2, 4.6, -20, -4, 11.4, 11);
  const way = see(8, 4, 8, -70, -21, 24, 30);
  const up = see(S, 13, 3, -20, -2, 25, 54);
  const small = see(server.ownX + 1.6, 3.8, 4.6, -18, -5, 11, 10.4);
  const tower = see(S, 12, 3, -26, -4, 25, 52);
  // What the line from the name of each step goes to.
  const names = stepNames(inner, palette, [
    inTown(PLOTS.kali - 5, 12.6, 2.6), inTown(S + 1.1, 6.2, 4.8), inTown(door - 1.3, 5.9, 4.8), inTown(1, 0.4, lane(1)), inTown(S + 4.1, 27.6, 3.4),
    inTown(server.ownX, CHIP_TOP + 2.6, 4.8), inTown(door - 1.3, 5.8, 4.8)
  ]);
  return stage.act(2, {
    inner, faces: 12, hold: HOLD,
    views: [street, street, doors, doors, lock, lock, way, way, up, up, small, small, tower, tower].map((at, i) => [STANDS[i], at]),
    update(time, p, camera) {
      names(p, stage.reads(2), time, camera);
      if (stage.at !== 2) return;
      const now = settled() || stage.along > 2 ? 1 : p;
      stage.near = ease(share([STANDS[1], STANDS[2]], now)) * (1 - clamp01((stage.along - 2) * 4));
      const step = STEPS.map((range) => ease(share(range, now)));
      // The three targets go dark first, and are found one after another.
      const unseen = ease(clamp01(now / 0.02));
      const looking = unseen * (1 - ease(clamp01((now - STEPS[0][1]) / 0.03)));
      const gone = ease(clamp01(step[6] * 1.5));
      stage.desk.clear(step[1] > 0.5);
      stage.setTown({
        time,
        found: lerp(1, step[0], unseen),
        sweep: looking > 0 ? { at: [lerp(PLOTS.old + 4, PLOTS.linux - 1, step[0]), 6.4, 4.4], strong: looking } : null,
        ports: lerp(1, step[1], unseen), port: step[1] > 0 && step[1] < 1 ? Math.min(3, Math.floor(step[1] * 4)) : -1,
        bad: now > STEPS[4][0] ? 0 : clamp01(step[2] * 1.6),
        came: step[3], left: clamp01(step[6] * 1.6),
        open: ease(clamp01(step[3] * 3 - 2)) * (1 - ease(clamp01(step[5] * 1.6))),
        climb: clamp01(step[4] * 2) * (1 - gone),
        // The floors follow the lift, one after another.
        taken: clamp01(step[4] * 2 - 1) * (1 - gone),
        spare: lerp(clamp01(step[5] * 2), LEFT_BEHIND.spare * clamp01(step[5] * 2), gone)
      });
    }
  });
}
