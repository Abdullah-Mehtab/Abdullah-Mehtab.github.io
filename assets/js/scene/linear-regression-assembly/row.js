// ABOUTME: The ten rows of the data file as ten stacks of slips: where each stands when it is read, where it stands when the line is fitted, and the way between.
// ABOUTME: Also what the eight that the line learns from have by them: the numbers of their places, the rod, and the springs they pull it by.
import { THREE, addToShader, clamp01, painted } from "../kit.js";
import { hex, readyPicture } from "../materials.js";
import { MONO, joined, onPaper, shadowUnder } from "./paper.js";
import { LEARNED, MEAN, ROWS, SLOPE, THE_98 } from "./run.js";
import { SLIP, slips } from "./slips.js";
import { FITTING, READING } from "./stage.js";

// How far apart the places are, how many there are, and how far from the program the row stands.
const PLACE = 9.6;
const PLACES = 9;
const ROW = 30;
// Two rows of the file share place 5. The second of them, counted from nought, stands behind the first.
const BEHIND = 3;
// How far from the program the stacks go by on their way to the row, and how much of that way each corner is rounded over.
const AISLE = 56;
const ROUND = 14;
// How far in front of the stacks the rod is held.
export const HELD = SLIP.d / 2 + 1.3;

export function rowsOn(stage) {
  const reads = stage.middleOf(READING) + 6;
  const here = stage.middleOf(FITTING) - 30;
  const inFile = (i) => ({ s: reads + (i - THE_98) * PLACE, aside: 24 });
  const inRow = (i) => ({ s: here + (ROWS[i][1] - 5) * PLACE, aside: i === BEHIND ? ROW - SLIP.d - 1.2 : ROW });
  // Where a stack is that has gone so far from a to b: out to the aisle, along it, and in again.
  const walked = (a, b, far) => {
    const out = AISLE - a.aside;
    const along = b.s - a.s;
    if (far <= 0) return [a.s, a.aside];
    if (far < out) return [a.s, a.aside + far];
    if (far < out + along) return [a.s + far - out, AISLE];
    return [b.s, Math.max(AISLE - (far - out - along), b.aside)];
  };
  const longest = Math.max(...[THE_98, ...LEARNED].map((i) => 2 * AISLE - inFile(i).aside - inRow(i).aside + inRow(i).s - inFile(i).s));
  return {
    here, inFile, inRow,
    // Where row i is, `k` of the way from the file's order to its own place. They all go at one pace, so those that turn in first are out of
    // the way of the ones behind.
    onWay(i, k) {
      const [a, b] = [inFile(i), inRow(i)];
      let [s, aside] = [0, 0];
      for (let n = 0; n < 5; n++) {
        const [nearS, nearAside] = walked(a, b, k * (longest + ROUND) - (ROUND * n) / 4);
        s += nearS / 5;
        aside += nearAside / 5;
      }
      return { s, aside };
    },
    // How a stack stands somewhere: its middle on the ground, and which way it is turned. Its short side is along the row, so there is air
    // between one place and the next.
    stands: ({ s, aside }) => ({ at: stage.at(s, aside), turn: stage.squareTo(s) }),
    // The middle of a place in the row, `aside` further towards the reader than the stacks, at a height counted in slips.
    at: (place, aside = 0, count = 0) => stage.at(here + (place - 5) * PLACE, ROW + aside, count * SLIP.thick)
  };
}

// Stacks of plain slips for some of the rows, drawn as one, with the dark under each.
export function buildStacks(which, home, stage, inner) {
  const pile = slips(which.reduce((sum, i) => sum + ROWS[i][0], 0), stage.tones, stage.light, home, 11, 0.32);
  pile.mesh.userData.fadesBehindText = true;
  const shadows = which.map(() => shadowUnder(stage.palette));
  const group = new THREE.Group();
  group.add(pile.mesh, ...shadows.map(({ mesh }) => mesh));
  inner.add(group);
  return { ...pile, group, shadows };
}

// The numbers of the places, on cards that lean against the foot of each.
const CARD = { w: 4.6, h: 5 };
export function buildCards(stage, inner) {
  const { tones, light } = stage;
  const row = rowsOn(stage);
  const { turn } = row.stands({ s: row.here, aside: 0 });
  const digits = readyPicture(painted(128 * PLACES, 140, (g, w, h) => {
    g.fillStyle = hex(tones.onNote);
    g.fillRect(0, 0, w, h);
    g.fillStyle = hex(tones.note);
    g.font = `600 112px ${MONO}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let i = 0; i < PLACES; i++) g.fillText(String(i + 1), i * 128 + 64, h * 0.54);
  }));
  const standing = (place) => {
    const card = new THREE.PlaneGeometry(CARD.w, CARD.h);
    const { uv } = card.attributes;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + place - 1) / PLACES);
    const foot = row.at(place, SLIP.d / 2 + 2.1);
    return card.translate(0, CARD.h / 2, 0).rotateX(-0.2).rotateY(turn).translate(foot.x, 0.05, foot.z);
  };
  const add = (shape) => {
    const mesh = new THREE.Mesh(shape, onPaper(new THREE.MeshBasicMaterial({ map: digits, side: THREE.DoubleSide, transparent: true }), light));
    mesh.userData.fadesBehindText = true;
    inner.add(mesh);
    return mesh.material;
  };
  const learned = add(joined(Array.from({ length: PLACES - 1 }, (_, i) => standing(i + 1))));
  add(standing(PLACES));
  // Those of the eight go into the shade with their stacks. The one by the 98 does not.
  return { shade(much) { learned.opacity = 1 - 0.72 * much; } };
}

// A spring that is one long, from the rod to the top of a stack: how far to the side each of its bends is, and how far up.
const SPRING = [[0, 0], [0.5, 0.18], [-1, 0.34], [1, 0.5], [-1, 0.66], [1, 0.82], [0.5, 0.98], [0, 1]];

// The rod, held at the middle of the eight, and the springs between it and the top of each stack.
export function buildRod(stage, inner) {
  const { tones, light } = stage;
  const row = rowsOn(stage);
  // Three soft lights that run along the rod: how strong they are, and how far they have come, counted in the way from one to the next.
  const [strong, far] = [{ value: 0 }, { value: 0 }];
  const wood = new THREE.MeshBasicMaterial({ color: tones.rod });
  addToShader(wood, "rod", (shader) => {
    Object.assign(shader.uniforms, { uStrong: strong, uFar: far, uGlint: { value: tones.glint } });
    shader.vertexShader = "varying float vAlong;\n" + shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvAlong = 0.5 - position.z;");
    shader.fragmentShader = "uniform float uStrong;\nuniform float uFar;\nuniform vec3 uGlint;\nvarying float vAlong;\n" + shader.fragmentShader.replace("#include <opaque_fragment>", `
  outgoingLight = mix(outgoingLight, uGlint, uStrong * (1.0 - smoothstep(0.0, 0.12, abs(fract(vAlong * 3.0 - uFar) - 0.5))));
#include <opaque_fragment>`);
  });
  const rod = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), onPaper(wood, light));
  rod.userData.fadesBehindText = true;
  const pivot = new THREE.Group();
  pivot.add(rod);
  pivot.position.copy(row.at(MEAN.place, HELD, MEAN.slips));
  // How high it is over a place, in slips, when it has turned so much of the way from level to the line.
  const heightAt = (place, turned) => MEAN.slips + (place - MEAN.place) * SLOPE * turned;

  // Every piece of a spring is four corners of its own, set again each time one is stretched.
  const pieces = SPRING.length - 1;
  const corners = new THREE.BufferAttribute(new Float32Array(LEARNED.length * pieces * 4 * 3), 3);
  const shape = new THREE.BufferGeometry().setAttribute("position", corners);
  shape.setIndex(Array.from({ length: LEARNED.length * pieces }, (_, i) => [0, 1, 2, 2, 1, 3].map((corner) => i * 4 + corner)).flat());
  const springs = new THREE.Mesh(shape, onPaper(new THREE.MeshBasicMaterial({ color: tones.rod, side: THREE.DoubleSide }), light));
  springs.frustumCulled = false;
  springs.userData.fadesBehindText = true;
  inner.add(pivot, springs);

  const ahead = row.at(MEAN.place + 1).sub(row.at(MEAN.place)).normalize();
  return {
    pivot, heightAt,
    // Turns the rod, and draws it from one place to another, so thick.
    hold({ turned, from, to, thick }) {
      pivot.rotation.set(Math.atan((SLOPE * turned * SLIP.thick) / PLACE), -stage.turnAt(row.here), 0, "YXZ");
      const stretch = PLACE / Math.cos(pivot.rotation.x);
      rod.scale.set(thick, thick, (to - from) * stretch);
      rod.position.z = -((from + to) / 2 - MEAN.place) * stretch;
    },
    shine(much, on) { [strong.value, far.value] = [much, on % 1]; },
    // Stretches the springs: `much` of the way from the rod to the top of each stack.
    pull(much, turned) {
      springs.visible = much > 0.01;
      if (!springs.visible) return;
      let n = 0;
      for (const i of LEARNED) {
        const [count, place] = ROWS[i];
        const foot = row.at(place, HELD - 0.35, heightAt(place, turned));
        const long = (count * SLIP.thick - foot.y) * much;
        // A short one is narrow and thin with it, or its bends would run together.
        const size = clamp01(Math.abs(long) / 4.5);
        const half = 0.3 * (0.45 + 0.55 * size);
        const bends = SPRING.map(([side, up]) => [side * 1.9 * size, foot.y + up * long]);
        for (let k = 0; k < pieces; k++) {
          const [[ax, ay], [bx, by]] = [bends[k], bends[k + 1]];
          const far = Math.hypot(bx - ax, by - ay) || 1;
          // Half the thickness to either side of the piece, square to it.
          const [ox, oy] = [(-(by - ay) / far) * half, ((bx - ax) / far) * half];
          for (const [x, y] of [[ax + ox, ay + oy], [ax - ox, ay - oy], [bx + ox, by + oy], [bx - ox, by - oy]]) {
            corners.setXYZ(n++, foot.x + ahead.x * x, y, foot.z + ahead.z * x);
          }
        }
      }
      corners.needsUpdate = true;
    }
  };
}

// Which slips move for the eight stacks to come level: from the top of each tall one to the top of each short one, in turn. For slip k of
// stack n it gives the stack and the height that the slip goes to and when, or nothing for one that stays.
export function movesToLevel() {
  const [over, missing] = [[], []];
  LEARNED.forEach((i, n) => {
    const [count] = ROWS[i];
    for (let k = MEAN.slips; k < count; k++) over.push([n, k]);
    for (let k = count; k < MEAN.slips; k++) missing.push([n, k]);
  });
  over.sort((a, b) => b[1] - a[1]);
  missing.sort((a, b) => a[1] - b[1]);
  const moves = new Map(over.map((from, turn) => [from.join(), { to: missing[turn], after: turn / over.length }]));
  return (n, k) => moves.get([n, k].join());
}
