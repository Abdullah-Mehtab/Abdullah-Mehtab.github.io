// ABOUTME: The "9" and the "8" of the 98 as the program is given them: two characters on squares of paper, not yet a number.
// ABOUTME: They come off the data file in act one, lead the reader along the code, and are read in act two.
import { THREE, lerp, painted } from "../kit.js";
import { hex, readyPicture } from "../materials.js";
import { MONO, onPaper } from "./paper.js";
import { rowsOn } from "./row.js";
import { THE_98 } from "./run.js";
import { SQUARE } from "./sheets.js";

// How much larger they are once they are off, and half the room that they take side by side.
export const GROWN = 1.8;
const APART = 3.6;
// Where they hang once they are off, and how high they hang where they are read.
export const OFF = { s: 28, aside: 21, up: 33 };
const READ_AT = 24;

const UP = new THREE.Vector3(0, 1, 0);
const square = new THREE.Quaternion();

export function buildCharacters(stage, inner) {
  const { tones, light } = stage;
  const reads = rowsOn(stage).inFile(THE_98);
  const side = SQUARE - 0.2;
  const shape = new THREE.BoxGeometry(side, side, 0.4);
  shape.clearGroups();
  // Four corners for each side, the fifth of which is the front. The others take the paper's own colour, from a corner of the picture.
  const { uv } = shape.attributes;
  for (let i = 0; i < uv.count; i++) if (Math.floor(i / 4) !== 4) uv.setXY(i, 0.01, 0.01);
  const tiles = ["9", "8"].map((character) => {
    const picture = readyPicture(painted(256, 256, (g, w, h) => {
      g.fillStyle = hex(tones.mark);
      g.fillRect(0, 0, w, h);
      g.fillStyle = hex(tones.onMark);
      g.font = `600 ${h * 0.86}px ${MONO}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(character, w / 2, h * 0.54);
    }));
    return new THREE.Mesh(shape, onPaper(new THREE.MeshBasicMaterial({ map: picture }), light));
  });
  inner.add(...tiles);
  return {
    tiles,
    // Where tile i hangs, `k` of the way along the code from the one place to the other: beside the other tile, as the camera sees the two,
    // and never quite still.
    hangsAt(i, k, time, camera) {
      // Ahead of the reader for most of the way.
      const on = Math.min(1, k + 0.1 * Math.sin(Math.PI * k));
      const place = stage.at(
        lerp(OFF.s, reads.s, on),
        lerp(OFF.aside, reads.aside, on),
        lerp(OFF.up, READ_AT, on) - Math.sin(Math.PI * on) * 6 + Math.sin(time * 1.1 + i * 1.7) * 0.4
      );
      const [dx, dz] = [camera.position.x - place.x, camera.position.z - place.z];
      const out = (i === 0 ? -APART : APART) / (Math.hypot(dx, dz) || 1);
      place.x += dz * out;
      place.z -= dx * out;
      return place;
    },
    // Turns a tile to the reader, most of the way to square with the screen: turned to the reader alone it looks skewed at the side of the
    // picture.
    face(tile, camera) {
      const [dx, dz] = [camera.position.x - tile.position.x, camera.position.z - tile.position.z];
      tile.quaternion.setFromAxisAngle(UP, Math.atan2(dx, dz)).slerp(square.copy(camera.quaternion), 0.65);
    }
  };
}
