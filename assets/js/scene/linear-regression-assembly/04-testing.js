// ABOUTME: Act four's scene: what the rod says for place 9, the sleeve taken off the 98 that waited there, and what the program printed.
// ABOUTME: The print-out comes up line by line beside the stack, and ends as the program ends.
import { THREE, ease, lerp } from "../kit.js";
import { PAGE_H } from "./listing.js";
import { says, shadowUnder } from "./paper.js";
import { HELD, rowsOn } from "./row.js";
import { ROWS, SLOPE, START, THE_98 } from "./run.js";
import { printOut } from "./sheets.js";
import { SLIP, levelOf, slips } from "./slips.js";
import { FITTING, drifting, mixed, share } from "./stage.js";

const HOLD = 0.95;
// When each thing happens, as shares of the act: the sleeve comes off, the reader leans in to see how near it is and then steps back, and
// the print-out comes up, which is named from before its first line.
const UNCOVERED = [0.17, 0.3];
const LEAN_IN = [0.23, 0.36];
const STEP_BACK = [0.49, 0.61];
const PRINTS = [0.57, 0.92];
const PRINTED = 0.6;
// The three views, from the stack: on the ride's last step, leaning in, and back far enough for the print-out.
const NEAR = { s: 2.5, aside: 0, up: 38.4, eye: 43, across: 27, high: 26 };
const CLOSE = { s: 1.6, aside: 0, up: 41.6, eye: 43.4, across: 18, high: 12 };
const REST = { s: 25.4, aside: -15, up: 27, eye: 30, across: 58, high: 72 };

export function buildTesting(stage) {
  const { palette, tones, light, listing } = stage;
  const inner = new THREE.Group();
  const row = rowsOn(stage);
  const own = row.inRow(THE_98);
  const spot = row.stands(own);
  const [count, place] = ROWS[THE_98];

  // The same 98 slips that act two counted out.
  const pile = slips(count, tones, light, spot.at);
  for (let i = 0; i < count; i++) pile.put(i, spot.at, levelOf(i), spot.turn, tones.answer);
  pile.show(count);
  const under = shadowUnder(palette);
  under.fall(spot.at);
  const sleeve = stage.newSleeve();
  const sheet = printOut(palette, tones, light);
  sheet.group.matrixAutoUpdate = false;
  inner.add(pile.mesh, under.mesh, sleeve.mesh, sheet.group);
  // On the page after the one that the line is fitted by, from its foot up.
  const taped = new THREE.Matrix4().setPosition(0.4, -PAGE_H / 2, 0.35);

  const sheetEdge = new THREE.Vector3();
  const say = says(3, inner, palette, tones, [
    [0, `Predicted ${(START + SLOPE * place).toFixed(2)}`, "by the line", row.at(9.5, HELD, START + SLOPE * 9.5 - 0.4)],
    [UNCOVERED[1], `Actual ${count}`, "half a slip more", row.at(8.75, SLIP.d / 2, count)],
    [PRINTED, "Its print-out", "word for word", sheetEdge]
  ]);

  const viewOf = ({ s, aside, ...how }) => stage.frame(3, { s: own.s + s, aside: own.aside + aside, turn: -90, ...how });
  const lamp = { at: row.at(11.5, 58).setY(70), pool: row.at(9.5, 16), reach: 62 };
  return stage.act(3, {
    inner,
    faces: own.s,
    hold: HOLD,
    seen: (p) => mixed(
      mixed(viewOf(NEAR), viewOf(CLOSE), drifting(LEAN_IN, [0, STEP_BACK[0]], 0.3, p)),
      viewOf(REST),
      drifting(STEP_BACK, [STEP_BACK[0], HOLD], 0.1, p)
    ),
    lamp: () => lamp,
    update(time, p, past, camera) {
      const here = past >= 0;
      const off = share(UNCOVERED, p);
      sleeve.mesh.visible = here && off < 1;
      // Off, it is back on the stack and not seen. The size of a scene is measured with what is hidden in it, and up there it is out of the
      // picture.
      sleeve.stand(spot, off < 1 ? ease(off) : 0);
      pile.mesh.visible = here && off > 0;
      under.mesh.visible = here;
      // Seen from further back the rod's end would run into the print-out.
      if (here) stage.rod.hold({ turned: 1, from: 0.65, to: lerp(9.55, 9.36, ease(share(STEP_BACK, p))), thick: 0.28 });

      sheet.group.matrix.multiplyMatrices(listing.matrixOf(FITTING + 1), taped);
      sheet.group.matrixWorldNeedsUpdate = true;
      sheet.feed(share(PRINTS, p), 53);
      sheet.group.visible = here;

      sheetEdge.copy(sheet.edge).applyMatrix4(sheet.group.matrix);
      say(p, here, time, camera);
    }
  });
}
