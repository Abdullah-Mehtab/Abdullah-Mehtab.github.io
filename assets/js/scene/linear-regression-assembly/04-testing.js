// ABOUTME: Act four's scene: what the rod says for place 9, the sleeve taken off the 98 that waited there, and what the program printed.
// ABOUTME: The print-out comes up line by line beside the stack, and ends as the program ends.
import { THREE, ease, lerp } from "../kit.js";
import { PAGE_H } from "./listing.js";
import { labeller, shadowUnder } from "./paper.js";
import { HELD, rowsOn } from "./row.js";
import { ROWS, SLOPE, START, THE_98 } from "./run.js";
import { printOut } from "./sheets.js";
import { SLIP, levelOf, slips } from "./slips.js";
import { FITTING, during, mixed, share } from "./stage.js";

const HOLD = 0.95;
// When each thing happens, as shares of the act: the sleeve comes off, the reader leans in to see how near it is and then steps back, and
// the print-out comes up.
const UNCOVERED = [0.17, 0.3];
const LEAN_IN = [0.23, 0.36];
const STEP_BACK = [0.49, 0.61];
const PRINTS = [0.57, 0.92];
// The three views, from the stack: on the ride's last step, leaning in, and back far enough for the print-out.
const NEAR = { s: 2.5, aside: 0, up: 38.4, eye: 43, across: 27, high: 16 };
const CLOSE = { s: 1.6, aside: 0, up: 41.6, eye: 43.4, across: 18, high: 12 };
const REST = { s: 25.4, aside: -15, up: 27, eye: 30, across: 58, high: 72 };

const [right, up, back, toPlace] = Array.from({ length: 4 }, () => new THREE.Vector3());
// Moves a place so many of the page's pixels to the right and up, as the reader sees it. A label keeps one size in every window, and what it
// stands beside does not.
function asSeen(place, camera, across, over) {
  camera.matrixWorld.extractBasis(right, up, back);
  const depth = Math.max(1, -back.dot(toPlace.copy(place).sub(camera.position)));
  const dot = (2 * depth * Math.tan((camera.fov * Math.PI) / 360)) / window.innerHeight;
  return place.addScaledVector(right, across * dot).addScaledVector(up, over * dot);
}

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

  const label = labeller(inner, palette, tones);
  const predicted = label(`Predicted ${(START + SLOPE * place).toFixed(2)}`, "by the line", true);
  predicted.userData.names.copy(row.at(9.5, HELD, START + SLOPE * 9.5 - 0.4));
  const actual = label(`Actual ${count}`, "half a slip more", true);
  actual.userData.names.copy(row.at(8.75, SLIP.d / 2, count));

  const viewOf = ({ s, aside, ...how }) => stage.frame(3, { s: own.s + s, aside: own.aside + aside, turn: -90, ...how });
  const lamp = { at: row.at(11.5, 58).setY(70), pool: row.at(9.5, 16), reach: 62 };
  return stage.act(3, {
    inner,
    faces: own.s,
    hold: HOLD,
    seen: (p) => mixed(mixed(viewOf(NEAR), viewOf(CLOSE), ease(share(LEAN_IN, p))), viewOf(REST), ease(share(STEP_BACK, p))),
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

      // Both are over the stack's top and at one height. The one for the line starts further out, clear of the sleeve, and comes nearer as the
      // reader does, or it would run out of the window.
      const out = lerp(70, -14, ease(share(LEAN_IN, p)));
      predicted.position.copy(asSeen(row.at(9.55, HELD, count), camera, out, 92));
      predicted.show(here && during([0.02, STEP_BACK[0]], p));
      actual.position.copy(asSeen(row.at(8.75, HELD, count), camera, -26, 92));
      actual.show(here && p > UNCOVERED[1]);
    }
  });
}
