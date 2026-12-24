// ABOUTME: What can be read in the yard besides the wagons: the boards that stand in it, and the scenes' own labels.
// ABOUTME: One board turns a slat up for each of its lines; the other is a printed roll that winds up a row at a time.
import { THREE, assembled, clamp01, ease, nameplate, painted, pasted } from "../kit.js";
import { hex, readyPicture } from "../materials.js";
import { oneAtATime } from "../names.js";
import { MONO, box, clearOfFog, laidOver, shade } from "./yard.js";
import { wagonTones } from "./wagons.js";

// The colour that picks a word out on a board. A pale theme's accent is deep, to be seen on paper, and a board is dark in every theme, so
// there it is the same hue, as light as a dark theme's.
function marked(accent, palette) {
  if (!palette.lightRoom) return accent;
  const { h, s } = accent.getHSL({}, THREE.SRGBColorSpace);
  return new THREE.Color().setHSL(h, Math.min(s, 0.85), 0.78, THREE.SRGBColorSpace);
}

// The shadow under a board, which comes up with it. `k` is how large the board's posts are.
function shadowOf(width, k, palette) {
  const DOTS = 6; // a unit
  const edge = 4.2 * k;
  const [long, deep] = [width + 3.3 * k + edge * 2, 2.4 * k + edge * 2];
  const map = shade(Math.round(long * DOTS), Math.round(deep * DOTS), [edge * DOTS, edge * DOTS], edge * DOTS * 0.9, palette);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(long, deep).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  dark.position.set(-0.9 * k, 0.08, -1.1 * k);
  dark.renderOrder = -0.4;
  // `emits` keeps the drawing's light off it: a lamp would otherwise light the shadow.
  Object.assign(dark.userData, { ambient: true, emits: true });
  return dark;
}

// A board's shadow, and its frame: posts, a beam, and the dark strip its heading is on, facing the reader, `width` by `tall` and standing on
// legs. The posts of a small board are thinner, by as much as it is smaller.
const FULL_FRAME = 30;
function boardFrame({ width, tall, head, legs }, m, palette) {
  const k = Math.min(1, width / FULL_FRAME);
  const post = legs + tall + 0.6 * k;
  const beside = width / 2 + 0.55 * k;
  const frame = assembled([
    ...[-1, 1].map((x) => ({ shape: box(0.8 * k, post, k), at: [x * beside, post / 2, 0], tone: m.metal, edge: 0.6 })),
    ...[-1, 1].map((x) => ({ shape: box(2.2 * k, 0.7 * k, 2.4 * k), at: [x * beside, 0.35 * k, 0], tone: m.metal, edge: 0.5 })),
    { shape: box(width + 1.9 * k, 0.5 * k, 1.3 * k), at: [0, post + 0.25 * k, 0], tone: m.metal, edge: 0.6 },
    { shape: box(width + 0.3 * k, head, 0.5 * k), at: [0, legs + tall - head / 2, 0], tone: m.dark, edge: 0.6 },
    { shape: box(width + 0.3 * k, 0.35 * k, 0.7 * k), at: [0, legs - 0.2 * k, 0], tone: m.metal, edge: 0.6 }
  ], m.line, 0.8);
  return [shadowOf(width, k, palette), frame];
}

// Brings a board up out of nothing as the reader arrives and takes it away again as they leave, by the `past` that a set's update is handed.
// On the way in it would go by behind the page's words for a quarter of the ride, with half of it wiped away by their fade, and on the way
// out it would go off the edge of the picture with its words cut through.
const COMES_UP = { from: -0.024, by: -0.001 };
const GONE_BY = 0.012;
function comesAndGoes(node) {
  const looks = [];
  node.traverse(({ material }) => {
    if (!material) return;
    material.transparent = true;
    looks.push([material, material.opacity]);
  });
  return (past) => {
    const k = ease(clamp01((past - COMES_UP.from) / (COMES_UP.by - COMES_UP.from))) * (1 - ease(clamp01(past / GONE_BY)));
    node.visible = k > 0;
    for (const [material, whole] of looks) material.opacity = whole * k;
  };
}

function shows(piece, words, palette) {
  piece.userData.screen = words;
  clearOfFog(piece.material, palette);
  return piece;
}

// A board whose lines are slats: its title, which is always up, and a slat for each line, whose blank side is to the reader until it is due. A
// line is a list of words, the first of them in the room's colour. `turn(i, k)` turns one slat over to its words, k from 0 to 1, and
// `show(past)` has the board there while the reader is. Rejected: slats that lie flat until they are due, which read as empty shelves.
export function slatBoard({ width, row, legs, title, lines }, palette, accent) {
  const DOTS = 32; // a unit
  const m = wagonTones(palette);
  const head = row * 0.72;
  const tall = head + lines.length * row;
  const node = new THREE.Group();
  const face = [hex(m.cloth), hex(marked(accent, palette)), m.print];

  const [w, headTall, rowTall] = [width, head, row].map((size) => Math.round(size * DOTS));
  const picture = readyPicture(painted(w, headTall + rowTall * (lines.length + 1), (g) => {
    g.textBaseline = "middle";
    g.fillStyle = face[0];
    g.fillRect(0, 0, w, headTall + rowTall * lines.length);
    g.fillStyle = face[2];
    g.font = `600 ${Math.round(headTall * 0.56)}px ${MONO}`;
    g.fillText(title, rowTall * 0.32, headTall * 0.54);
    lines.forEach((words, i) => {
      const middle = headTall + rowTall * (i + 0.5);
      let x = rowTall * 0.32;
      g.font = `600 ${Math.round(rowTall * 0.62)}px ${MONO}`;
      words.forEach((word, k) => {
        g.fillStyle = face[k ? 2 : 1];
        g.fillText(word, x, middle);
        x += g.measureText(word).width + rowTall * 0.36;
      });
    });
    // The blank side of a slat: the same cloth, and light on both its edges.
    const from = headTall + rowTall * lines.length;
    g.fillStyle = face[0];
    g.fillRect(0, from, w, rowTall);
    g.fillStyle = "rgba(255, 255, 255, 0.09)";
    for (const k of [0, 0.97]) g.fillRect(0, from + rowTall * k, w, rowTall * 0.03);
  }));

  node.add(...boardFrame({ width, tall, head, legs }, m, palette));
  node.add(shows(pasted(picture, [{ at: [0, legs + tall - head / 2, 0.27], size: [width, head], from: [0, 0, w, headTall] }]), title, palette));

  const slats = lines.map((words, i) => {
    const slat = shows(pasted(picture, [
      { at: [0, 0, 0.13], size: [width, row * 0.94], from: [0, headTall + rowTall * i, w, rowTall] },
      { at: [0, 0, -0.13], turn: [0, Math.PI, 0], size: [width, row * 0.94], from: [0, headTall + rowTall * lines.length, w, rowTall] }
    ]), words.join(" "), palette);
    slat.position.y = legs + tall - head - row * (i + 0.5);
    node.add(slat);
    return slat;
  });
  // For the check that no board has holes in it.
  node.userData.slats = slats;
  const board = {
    node,
    show: comesAndGoes(node),
    turn(i, k) { slats[i].rotation.x = (1 - k) * Math.PI; }
  };
  lines.forEach((_, i) => board.turn(i, 0));
  return board;
}

// A board a table is printed on: the names of the columns, which stay, and under them room for `shown` rows. `print(r)` prints down to row
// r, counted from 0, and between two whole numbers it is part of the way to the next. Once the board is full the rows wind up to make room.
// The last row printed is on a lighter band. `show(past)` is as for the board of slats.
//
// `columns` are [name, where it begins across the board], and a row is a cell for each.
export function rollBoard({ width, row, legs, shown, what, columns, rows }, palette, accent) {
  const DOTS = 18;
  const m = wagonTones(palette);
  const head = row * 0.86;
  const tall = head + shown * row;
  const node = new THREE.Group();
  const [w, headTall, rowTall] = [width, head, row].map((size) => Math.round(size * DOTS));
  // The heading, the rows, and one row's worth of bare cloth.
  const dots = headTall + rowTall * (rows.length + 1);
  const picture = readyPicture(painted(w, dots, (g) => {
    g.textBaseline = "middle";
    g.fillStyle = hex(m.cloth);
    g.fillRect(0, 0, w, dots);
    g.fillStyle = hex(marked(accent, palette));
    g.font = `600 ${Math.round(rowTall * 0.5)}px ${MONO}`;
    for (const [name, across] of columns) g.fillText(name, w * across, headTall * 0.53);
    g.fillStyle = m.print;
    g.font = `600 ${Math.round(rowTall * 0.62)}px ${MONO}`;
    rows.forEach((cells, i) => cells.forEach((cell, c) => g.fillText(cell, w * columns[c][1], headTall + rowTall * (i + 0.53))));
  }));

  node.add(...boardFrame({ width, tall, head, legs }, m, palette));
  node.add(shows(pasted(picture, [
    { at: [0, legs + tall - head / 2, 0.27], size: [width, head], from: [0, 0, w, headTall] },
    { at: [0, legs + (shown * row) / 2, -0.1], size: [width, shown * row], from: [0, headTall + rowTall * (rows.length + 0.1), w, rowTall * 0.8] }
  ]), columns.map(([name]) => name).join(" "), palette));
  const table = shows(pasted(picture, [{ at: [0, 0, 0.02], size: [width, 1], from: [0, 0, w, 1] }]), what, palette);
  node.add(table);
  const band = new THREE.Mesh(new THREE.PlaneGeometry(width, row * 0.94), laidOver(new THREE.MeshBasicMaterial({
    color: marked(accent, palette), transparent: true, opacity: 0.3, depthWrite: false
  }), 2));
  band.position.z = 0.1;
  clearOfFog(band.material, palette);
  band.userData.emits = true;
  node.add(band);

  const { position, uv } = table.geometry.attributes;
  const upper = Array.from({ length: position.count }, (_, i) => position.getY(i) > 0);
  const top = legs + shown * row;
  let printed = -1;
  const board = {
    node,
    show: comesAndGoes(node),
    print(r) {
      if (r === printed) return;
      printed = r;
      const rowsUp = Math.max(0, r + 1 - shown);
      const down = r + 1 - rowsUp;
      upper.forEach((isUpper, i) => {
        position.setY(i, isUpper ? top : top - down * row);
        uv.setY(i, 1 - (headTall + rowTall * (isUpper ? rowsUp : rowsUp + down)) / dots);
      });
      position.needsUpdate = true;
      uv.needsUpdate = true;
      band.position.y = top - (down - 0.5) * row;
    }
  };
  board.print(rows.length - 1);
  table.geometry.computeBoundingBox();
  table.geometry.computeBoundingSphere();
  board.print(0);
  return board;
}

// The labels of one act, each a name and a quieter line under it. `says` has them said one at a time, all in the upper right corner of the
// picture, which the yards leave free; what it is handed is in names.js. A `label` stays at its `place` in the yard, with a thin line to the point
// `names`: that is for two things that are only understood side by side.
export function labeller(act, group, palette) {
  const accent = palette.accents[act];
  const label = (words, sub, place, names) => {
    const plate = nameplate(words, sub, accent, palette.deep, 46, true);
    plate.userData.primary = !place;
    if (place) plate.position.copy(place);
    if (names) plate.userData.names = names;
    plate.show = (shown) => { plate.material.opacity = shown ? 1 : 0; };
    group.add(plate);
    return plate;
  };
  return { label, says: (names) => oneAtATime(label, names, { act, colour: accent, corner: true }) };
}
// Where a line to a wagon ends: on its roof, `y` up, or on a flat wagon's crate. It goes with the wagon once `follow` is called.
export function roofsOf(cars, y = 9.9) {
  const roofs = cars.map(() => new THREE.Vector3());
  return { roofs, follow: () => cars.forEach(({ node }, i) => roofs[i].copy(node.position).setY(y)) };
}
