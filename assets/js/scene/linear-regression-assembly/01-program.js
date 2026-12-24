// ABOUTME: Act one's scene: the program on its folded sheet, and taped to its first page the ten rows of data that it is given.
// ABOUTME: The "9" and the "8" of the 98 come off the strip, and lead the reader along the code to the lines that read them.
import { THREE, clamp01, ease, lerp } from "../kit.js";
import { GROWN, buildCharacters } from "./characters.js";
import { PAGE_H } from "./listing.js";
import { says, shadowUnder } from "./paper.js";
import { FOOT, PLACES_98, SQUARE, dataStrip } from "./sheets.js";
import { mixed, settled, share } from "./stage.js";

// The share of the act that the reader stays for, and those from which the data file is named, and then the two characters in it.
const HOLD = 0.701;
const FILE = 0.23;
const PAIR = 0.46;
// The shares in which the two come off, and in which the rest of the strip then goes into the program.
const COME_OFF = [0.402, 0.54];
const GOES_IN = [0.563, 0.632];
// The view that the film opens on, and the one that the reader leaves from, a few steps nearer.
const OPENS = { s: -96, aside: 54, up: 41, turn: -34, pitch: -3.6 };
const LEAVES = { s: -84, aside: 52, up: 39, turn: -34.5, pitch: -4 };
// With motion off the page's words scroll by instead of holding still, and the strip would be behind some of them. There this is in the middle
// of what they leave free.
const CLEAR = { s: 24, aside: 10, up: 36, turn: -34.5, eye: 39, across: 46, high: 70 };

export function buildProgram(stage) {
  const { palette, tones, light, listing } = stage;
  const inner = new THREE.Group();

  const strip = dataStrip(palette, tones, light);
  strip.group.matrixAutoUpdate = false;
  inner.add(strip.group);
  // Not quite straight.
  const taped = new THREE.Matrix4().makeRotationZ(-0.02).setPosition(...FOOT, 0.3);
  const characters = buildCharacters(stage, inner);
  // They are what there is to read on the way to act two, so the site's checks keep them clear of the page's words and in the picture.
  characters.tiles.forEach((tile, i) => { tile.userData.screen = "98"[i]; });
  const shadows = characters.tiles.map(() => shadowUnder(palette, 13));
  inner.add(...shadows.map(({ mesh }) => mesh));

  // Each line ends on the edge of what it names: a page, which moves as the sheet unfolds, the strip, and the two characters.
  const [pageEdge, stripEdge, pairEdge] = Array.from({ length: 3 }, () => new THREE.Vector3());
  const say = says(0, inner, palette, tones, [
    [0, "The program", "1,000 lines of MIPS assembly", pageEdge],
    [FILE, "Its data file", "ten rows of two numbers", stripEdge],
    [PAIR, "\"9\" and \"8\"", "two characters, not yet a number", pairEdge]
  ]);

  const lamp = { at: stage.at(-38, 80, 70), pool: stage.at(4, 50) };
  const [at, turn, size] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];

  return stage.act(0, {
    inner,
    hold: HOLD,
    seen: (p) => (settled() ? stage.frame(0, CLEAR) : mixed(OPENS, LEAVES, ease(p / HOLD))),
    bend: { turn: 8, up: -3 },
    lamp: () => lamp,
    update(time, p, past, camera) {
      const gone = clamp01(past);
      const { matrix } = strip.group;
      matrix.multiplyMatrices(listing.matrixOf(0), taped);
      strip.group.matrixWorldNeedsUpdate = true;
      // It has to be gone early on the way out, where it goes by behind the words and its large characters would show between them. With
      // motion off the act stands finished from its start, so there it goes by how far the reader has left.
      strip.takeIn(ease(settled() ? clamp01(gone * 40) : share(GOES_IN, p)));

      const off = ease(share(COME_OFF, p));
      matrix.decompose(at, turn, size);
      characters.tiles.forEach((tile, i) => {
        // The one on the right goes first, so neither passes in front of the other.
        const k = ease(clamp01(off * 1.16 - (1 - i) * 0.16));
        tile.position.set(...PLACES_98[i], 0.2).applyMatrix4(matrix).lerp(characters.hangsAt(i, gone, time, camera), k);
        characters.face(tile, camera);
        tile.quaternion.slerp(turn, 1 - k);
        tile.scale.setScalar(lerp(1, GROWN, k));
        // With motion off act two stands finished already, and they would come to it a second time.
        tile.visible = past < (settled() ? 0.05 : 1);
        shadows[i].fall({ x: tile.position.x - 1, z: tile.position.z - 3 }, tile.visible ? 0.8 * k : 0);
      });

      pageEdge.set(-12, PAGE_H / 2, 0.3).applyMatrix4(listing.matrixOf(3));
      stripEdge.copy(strip.edge).applyMatrix4(matrix);
      pairEdge.lerpVectors(characters.tiles[0].position, characters.tiles[1].position, 0.5);
      pairEdge.y += (SQUARE / 2) * lerp(1, GROWN, off);
      say(p, gone <= 0.02, time, camera);
    }
  });
}
