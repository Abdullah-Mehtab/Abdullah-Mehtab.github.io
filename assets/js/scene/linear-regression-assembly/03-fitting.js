// ABOUTME: Act three's scene: the eight stacks made level for the average, a rod that each of them pulls on, and the slope it comes to rest at.
// ABOUTME: The way out of it runs along the row, after the rod, to the place that it has not been asked about yet.
import { THREE, clamp01, ease, lerp } from "../kit.js";
import { says, shadowUnder } from "./paper.js";
import { HELD, buildCards, buildRod, buildStacks, movesToLevel, rowsOn } from "./row.js";
import { LEARNED, LINES, MEAN, ROWS, SLOPE, START, THE_98 } from "./run.js";
import { levelOf } from "./slips.js";
import { settled, share } from "./stage.js";

const HOLD = 0.675;
// When each step is taken, as shares of the act: level, and back again; every stack takes hold of the rod; the rod turns, and they let go.
const LEVEL = [0.04, 0.133];
const BACK = [0.191, 0.239];
const PULL = [0.247, 0.305];
const TURN = [0.361, 0.451];
const LETS_GO = [0.451, 0.478];
// Where the rod begins and ends while the line is being fitted, and how thick it is.
const ROD = { from: 0.65, to: 8.55, thick: 0.9 };

export function buildFitting(stage) {
  const { palette, tones, listing } = stage;
  const inner = new THREE.Group();
  const row = rowsOn(stage);

  const stacks = buildStacks(LEARNED, row.at(5), stage, inner);
  const spots = LEARNED.map((i) => row.stands(row.inRow(i)));
  const moveOf = movesToLevel();
  const [place, goal] = [new THREE.Vector3(), new THREE.Vector3()];
  let laid = -1;
  const lay = (level) => {
    if (level === laid) return;
    laid = level;
    let slip = 0;
    LEARNED.forEach((i, n) => {
      const { at, turn } = spots[n];
      for (let k = 0; k < ROWS[i][0]; k++) {
        place.copy(at).setY(levelOf(k));
        const move = level > 0 && moveOf(n, k);
        if (move) {
          const [stack, height] = move.to;
          const part = ease(clamp01(level * 1.6 - move.after * 0.6));
          place.lerp(goal.copy(spots[stack].at).setY(levelOf(height)), part);
          place.y += Math.sin(part * Math.PI) * 9;
        }
        stacks.put(slip++, place, place.y, turn, tones.plain);
      }
      stacks.shadows[n].fall(at);
    });
    stacks.show(slip);
  };
  lay(0);

  const cards = buildCards(stage, inner);
  // Act four goes on holding it. Built as this act ends, because the engine weighs a scene once, as it is made.
  const rod = stage.rod = buildRod(stage, inner);
  rod.pull(1, 1);
  rod.hold({ turned: 1, ...ROD });
  // The 98 waits under its sleeve.
  const waiting = new THREE.Group();
  const [sleeve, under] = [stage.newSleeve(), shadowUnder(palette)];
  sleeve.stand(row.stands(row.inRow(THE_98)));
  under.fall(row.at(9));
  waiting.add(sleeve.mesh, under.mesh);
  inner.add(waiting);

  // The lines end on the rod, over the third place, and before it is there on the top of that place's stack.
  const [onRod, third] = [new THREE.Vector3(), ROWS.find(([, place]) => place === 3)[0]];
  const say = says(2, inner, palette, tones, [
    [0, "The average", `${MEAN.slips}, when they share evenly`, onRod],
    [0.226, "The pull", "every stack pulls the rod its way", onRod],
    [TURN[1], "The line", `${START.toFixed(2)}, plus ${SLOPE.toFixed(2)} a place`, onRod]
  ]);

  const lamp = { at: row.at(4.4, 66).setY(78), pool: row.at(5, 16) };
  return stage.act(2, {
    inner,
    faces: row.here,
    hold: HOLD,
    seen(p) {
      const view = stage.frame(2, { s: row.here - 10.5, aside: 30, up: 34, turn: -83, eye: 76, across: 98, high: 60 });
      view.s += (p / HOLD) * 3;
      return view;
    },
    lamp: () => lamp,
    update(time, p, past, camera) {
      // Until the reader is here the stacks are act two's to draw: it brings them. With motion off it does not, and these stand ready.
      const ready = past >= 0 || settled();
      stacks.group.visible = ready;
      waiting.visible = ready && past < 1;
      const level = ease(share(LEVEL, p)) * (1 - ease(share(BACK, p)));
      lay(level);

      // The light leaves the eight as the reader comes to the last place.
      const dark = ease(share([0.55, 1], past));
      stacks.shade(dark);
      cards.shade(dark);

      const turned = ease(share(TURN, p));
      rod.pivot.visible = p > LEVEL[1] - 0.03;
      rod.pull(ease(share(PULL, p)) * (1 - ease(share(LETS_GO, p))), turned);
      // Once it has come to rest, lights run along it to the place that it has not been asked about yet.
      rod.shine(settled() ? 0 : 0.8 * ease(share(LETS_GO, p)), time * 0.35);
      // It is drawn thinner as the reader comes up to it, so half a slip can be told from a whole one, and goes on over the last place.
      const near = ease(clamp01(past));
      if (past < 1) rod.hold({ turned, from: ROD.from, to: lerp(ROD.to, 9.55, near), thick: lerp(ROD.thick, 0.28, near) });

      // The lines that make an average: every row of a column added up, and the sum divided by how many there are.
      const averaging = p < BACK[1] ? 1 : 0;
      listing.mark(LINES.sum, ease(share([0.02, 0.05], p)) * averaging);
      listing.mark(LINES.average, ease(share([0.1, 0.13], p)) * averaging);
      onRod.copy(row.at(3, HELD, rod.pivot.visible ? rod.heightAt(3, turned) + 1 : lerp(third, MEAN.slips, level)));
      say(p, ready && past <= 0.01, time, camera);
    }
  });
}
