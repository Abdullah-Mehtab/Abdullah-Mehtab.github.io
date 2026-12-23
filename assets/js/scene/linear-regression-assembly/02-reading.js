// ABOUTME: Act two's scene: the "9" and the "8" become an amount, a stack of slips that goes 9, 90, 98, and then all ten rows are counted out.
// ABOUTME: A coin is flipped over every one. The two that it holds back are covered, and the stacks set off along the program.
import { THREE, clamp01, ease } from "../kit.js";
import { GROWN, buildCharacters } from "./characters.js";
import { labeller, shadowUnder } from "./paper.js";
import { buildStacks, rowsOn } from "./row.js";
import { HELD_BACK, LEARNED, LINES, ROWS, THE_98 } from "./run.js";
import { COIN, SLIP, coins, levelOf, slips } from "./slips.js";
import { READING, during, mixed, settled, share } from "./stage.js";

const HOLD = 0.66;
// When each step is taken, as shares of the act: the 9 turns into slips, that many come ten times over, and eight more. Then the reader
// steps back, the other nine rows are counted out, each has its coin, and what the coin holds back is covered.
const NINE = [0.015, 0.07];
const TENS = [0.125, 0.185];
const EIGHT = [0.23, 0.285];
const STEP_BACK = [0.335, 0.42];
const COUNTED = [0.34, 0.44];
const FLIPS = [0.445, 0.55];
const COVERS = [0.56, 0.61];
// What is said of the stack, and when. Each goes as the next step begins, so none is left lying on a stack that has outgrown it.
const SAID = [
  { count: 9, words: "nine slips", when: [0.054, TENS[0]] },
  { count: 90, words: "ten times as many", when: [0.17, EIGHT[0]] },
  { count: 98, words: "and eight more", when: [0.269, 0.365] }
];
// The other row that is held back is never asked about in this film, so it stays where it was read.
const STAYS = HELD_BACK.find((i) => i !== THE_98);

export function buildReading(stage) {
  const { palette, tones, light, listing } = stage;
  const inner = new THREE.Group();
  const row = rowsOn(stage);
  const page = stage.middleOf(READING);
  const middle = row.inFile(4.5).s;

  // The 98, built as it ends: the engine weighs a scene once, as it is made.
  const first = row.stands(row.inFile(THE_98));
  const pile = slips(98, tones, light, first.at);
  for (let i = 0; i < 98; i++) pile.put(i, first.at, levelOf(i), first.turn, tones.answer);
  pile.show(98);
  const under = shadowUnder(palette);
  inner.add(pile.mesh, under.mesh);
  const characters = buildCharacters(stage, inner);

  // The other nine: first act three's eight in its own order, so nothing changes when it takes them over, and then the one that stays.
  const nine = [...LEARNED, STAYS];
  const stacks = buildStacks(nine, first.at, stage, inner);
  const flipped = coins(ROWS.length, tones, light);
  const sleeves = HELD_BACK.map(() => stage.newSleeve());
  // What is out of sight waits by the 98, because the engine and the site's checks measure a scene with all that is in it.
  const waits = (mesh) => mesh.position.copy(first.at);
  for (const mesh of [...flipped, ...sleeves.map((sleeve) => sleeve.mesh)]) waits(mesh);
  inner.add(...flipped, ...sleeves.map(({ mesh }) => mesh));

  const label = labeller(inner, palette, tones);
  const { s, aside } = row.inFile(THE_98);
  const said = SAID.map(({ count, words }) => {
    const plate = label(String(count), words, true);
    plate.position.copy(stage.at(s - 14, aside, count * SLIP.thick + 5));
    plate.userData.names.copy(stage.at(s - 3.4, aside + 2, count * SLIP.thick - 0.4));
    return plate;
  });
  const [tenRows, heldBack] = [["Ten rows", "a coin flip for every one"], ["Held back", "two rows the line never sees"]].map(([title, words]) => {
    const plate = label(title, words);
    plate.position.copy(stage.at(middle, aside, 72));
    return plate;
  });

  // Where row i is once the stacks have gone so much of the way to act three.
  const spotOf = (i, gone) => row.stands(i === STAYS ? row.inFile(i) : row.onWay(i, gone));
  let laid = "";
  const lay = (counted, gone) => {
    if (laid === `${counted} ${gone}`) return;
    laid = `${counted} ${gone}`;
    let slip = 0;
    nine.forEach((i, n) => {
      const [count] = ROWS[i];
      const { at, turn } = spotOf(i, gone);
      // One after the other in the file's order, which the 98 is the second of.
      const grown = clamp01(counted * 1.5 - (i > THE_98 ? i - 1 : i) * 0.055);
      // Each slip comes down onto the ones before it, the last sixteen still in the air.
      for (let k = 0; k < count; k++) {
        const down = ease(clamp01((grown * (count + 16) - k) / 16));
        if (down <= 0) break;
        stacks.put(slip++, at, levelOf(k) + (1 - down) * 11, turn, tones.plain, 0.6 + 0.4 * down);
      }
      stacks.shadows[n].fall(at, clamp01(grown * 3));
    });
    stacks.show(slip);
  };
  lay(1, 0);

  return stage.act(1, {
    inner,
    faces: s,
    hold: HOLD,
    // Beside the one stack, and then far enough back for all ten.
    seen: (p) => mixed(
      { s: page - 42 + 4 * share([0, STEP_BACK[0]], p), aside: 122, up: 40, turn: -88, pitch: -7 },
      stage.frame(1, { s: middle, aside, up: 37, turn: -84, eye: 62, across: 102, high: 84 }),
      ease(share(STEP_BACK, p))
    ),
    bend: { s: 34, turn: 5, up: 14, pitch: -9 },
    lamp(p) {
      const back = ease(share(STEP_BACK, p));
      return { at: stage.at(page + 24 * back, 78 + 30 * back, 70), pool: stage.at(page + 10 + 30 * back, 52) };
    },
    update(time, p, past, camera) {
      // The stacks set off with the reader, a little ahead of them. Once they are there they are act three's to draw. With motion off that
      // act stands finished already, and they stay.
      const leaving = settled() ? 0 : clamp01(past);
      const gone = clamp01(leaving * 1.06);
      const mine = past < 1;
      const [toNine, toNinety, toAll, covered] = [NINE, TENS, EIGHT, COVERS].map((step) => share(step, p));

      // --- 9, 90, 98 ---
      const own = spotOf(THE_98, gone);
      // A corner of it is turned to the reader while they stand close by, by 14 degrees.
      const turn = own.turn + ((1 - ease(share(STEP_BACK, p))) * 14 * Math.PI) / 180;
      let count = 0;
      const put = (up, size = 1) => pile.put(count++, own.at, up, turn, tones.answer, size);
      pile.mesh.visible = mine && toNine > 0 && covered < 1;
      if (pile.mesh.visible) {
        for (let i = 0; i < 9; i++) {
          const k = ease(clamp01(toNine * 1.7 - 0.5 - i * 0.05));
          if (k > 0) put(levelOf(i) + (1 - k) * (24 - i), 0.5 + 0.5 * k);
        }
        // Nine more times nine come up out of the first nine, one on top of the other.
        for (let j = 1; j < 10; j++) {
          const k = ease(clamp01(toNinety * 1.5 - j * 0.05));
          if (k > 0) for (let i = 0; i < 9; i++) put(levelOf(i + 9 * j * k) + Math.sin(k * Math.PI) * j * 0.35);
        }
        for (let i = 0; i < 8; i++) {
          const k = ease(clamp01(toAll * 1.7 - 0.5 - i * 0.05));
          if (k > 0) put(levelOf(90 + i) + (1 - k) * (14 - i), 0.5 + 0.5 * k);
        }
        pile.show(count);
      }
      under.fall(own.at, mine ? clamp01(toNine * 2) : 0);

      characters.tiles.forEach((tile, i) => {
        const spent = clamp01((i === 0 ? toNine : toAll) * 3);
        tile.position.copy(characters.hangsAt(i, 1, time, camera));
        // The 8 waits above the stack while that grows.
        if (i === 1) tile.position.y += ease(toNinety) * 22;
        characters.face(tile, camera);
        tile.scale.setScalar(GROWN * (1 - ease(spent)) + 0.001);
        tile.visible = past >= 0 && spent < 1;
      });

      // --- the other nine, a coin for each of the ten, and a sleeve for what it holds back ---
      const counted = share(COUNTED, p);
      stacks.group.visible = mine && counted > 0;
      if (stacks.group.visible) lay(counted, gone);
      const flips = share(FLIPS, p);
      flipped.forEach((coin, i) => {
        const held = HELD_BACK.includes(i);
        const k = clamp01((flips * (ROWS.length + 3) - i) / 4);
        // They are gone as the stacks set off, and the sleeves come down over two of them.
        const size = (1 - ease(clamp01(leaving * 14))) * (held ? 1 - clamp01(covered * 3) : 1);
        coin.visible = mine && k > 0 && size > 0;
        if (!coin.visible) return waits(coin);
        const { at, turn: turned } = spotOf(i, gone);
        const drop = 1 - k;
        coin.position.set(at.x, ROWS[i][0] * SLIP.thick + COIN * size + 26 * drop * drop + Math.abs(Math.sin(k * Math.PI * 2)) * 2.4 * drop, at.z);
        coin.rotation.set((held ? Math.PI : 0) + (1 - ease(k)) * Math.PI * 6, turned, 0);
        coin.scale.setScalar(size);
      });
      sleeves.forEach(({ mesh, stand }, n) => {
        const k = clamp01(covered * 1.25 - n * 0.25);
        mesh.visible = mine && k > 0;
        if (mesh.visible) stand(spotOf(HELD_BACK[n], gone), 1 - ease(k));
        else waits(mesh);
      });

      // The lines of the program that do it, marked while they are at work.
      const near = 1 - share([STEP_BACK[1] - 0.02, STEP_BACK[1]], p);
      listing.mark(LINES.digit, ease(share([0, 0.04], p)) * near);
      listing.mark(LINES.tenTimes, ease(share([TENS[0], TENS[0] + 0.04], p)) * near);
      listing.mark(LINES.add, ease(share([EIGHT[0], EIGHT[0] + 0.04], p)) * near);
      listing.mark(LINES.coin, ease(share([FLIPS[0], FLIPS[0] + 0.03], p)));

      said.forEach((plate, i) => plate.show(past >= 0 && during(SAID[i].when, p)));
      tenRows.show(past <= 0.01 && during([SAID[2].when[1], 0.585], p));
      heldBack.show(past <= 0.01 && p >= 0.585);
    }
  });
}
