// ABOUTME: Act two's scene: the "9" and the "8" become an amount, a stack of slips that goes 9, 90, 98, and then all ten rows are counted out.
// ABOUTME: A coin is flipped over every one. The two that it holds back are covered, and the stacks set off along the program.
import { THREE, clamp01, ease } from "../kit.js";
import { GROWN, buildCharacters } from "./characters.js";
import { says, shadowUnder } from "./paper.js";
import { buildStacks, rowsOn } from "./row.js";
import { HELD_BACK, LEARNED, LINES, ROWS, THE_98 } from "./run.js";
import { COIN, SLEEVE, SLIP, coins, levelOf, slips } from "./slips.js";
import { READING, mixed, settled, share } from "./stage.js";

const HOLD = 0.763;
// When each step is taken, as shares of the act: the 9 turns into slips, that many come ten times over, and eight more. Then the reader
// steps back, the other nine rows are counted out, each has its coin, and what the coin holds back is covered.
const NINE = [0.011, 0.055];
const TENS = [0.152, 0.198];
const EIGHT = [0.305, 0.349];
const STEP_BACK = [0.422, 0.486];
const COUNTED = [0.431, 0.505];
const FLIPS = [0.505, 0.587];
const COVERS = [0.606, 0.642];
// When the last two of the act's names take over: all ten rows, and the two that are covered.
const ALL_TEN = 0.457;
const TWO_HELD = 0.609;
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

  const { s, aside } = row.inFile(THE_98);
  // Each line ends on what it names: the "9", and then the top of the stack it turns into as that grows, and the sleeve over it.
  const [onTop, corner] = [new THREE.Vector3(), stage.at(s - 3.4, aside + 2)];
  const say = says(1, inner, palette, tones, [
    [0, "9", "nine slips", onTop],
    [TENS[0], "90", "ten times as many", onTop],
    [EIGHT[0], "98", "and eight more", onTop],
    [ALL_TEN, "Ten rows", "a coin flip for every one"],
    [TWO_HELD, "Held back", "two rows the line never sees", stage.at(s, aside, SLEEVE.h)]
  ]);

  // The 8 waits above the stack while that grows, between it and the name in the flattest window too, and clear of the name's line.
  const waits8 = stage.at(s + 1.6, aside, 19).sub(stage.at(s, aside));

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
    // Beside the one stack, a little lower once it is as high as it gets, and then far enough back for all ten, a little nearer again by the
    // time two of them are covered. Both keep the middle of what is there near the middle of the picture.
    seen(p) {
      const nearer = share([STEP_BACK[0], HOLD], p);
      return mixed(
        { s: page - 42 + 4 * share([0, STEP_BACK[0]], p), aside: 122, up: 40 - 2.5 * ease(share([EIGHT[1], STEP_BACK[0]], p)), turn: -88, pitch: -7 },
        stage.frame(1, { s: middle - 2 + 5 * nearer, aside, up: 33, turn: -84, eye: 62, across: 105 - 5 * nearer, high: 86 - 4 * nearer }),
        ease(share(STEP_BACK, p))
      );
    },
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
        if (i === 1) tile.position.addScaledVector(waits8, ease(toNinety));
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
        // From no higher than this, or in a flat window a coin comes down from behind the name at the top of the picture.
        coin.position.set(at.x, ROWS[i][0] * SLIP.thick + COIN * size + 16 * drop * drop + Math.abs(Math.sin(k * Math.PI * 2)) * 2.4 * drop, at.z);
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

      onTop.copy(corner).setY((9 + 81 * ease(toNinety) + 8 * ease(toAll)) * SLIP.thick - 0.4).lerp(characters.tiles[0].position, 1 - ease(toNine));
      say(p, past >= 0 && past <= 0.01, time, camera);
    }
  });
}
