// ABOUTME: The Home PC, standing on the desk with its glass front and glass right end: the case, the cover over its power supply with the names
// ABOUTME: of the houses printed on it, and the glass. The town stands inside it, on that cover, and is made in street.js and board.js.
import { THREE } from "../kit.js";
import { css, litBy, picture } from "./light.js";
import { builtOf, lightsOf, partList } from "./parts.js";
import { MONO } from "./signs.js";

// Where it stands on the desk, and how big it is, from its own middle: x along its length with the back of the PC on the left, y up from
// the desk, z out towards the reader. `ground` is how high the town's street lies.
export const PC = { at: [114, 0, -8], left: -38, right: 46, high: 74, half: 17, ground: 12 };
// A place in the town, counted from the middle of its ground, in the world's own measures.
export const inTown = (x, y, z) => new THREE.Vector3(PC.at[0] + x, PC.at[1] + PC.ground + y, PC.at[2] + z);
// Where the network cable goes in, on the back of the PC, which is its left end: a tunnel in the town, at the end of its street.
export const SOCKET = { y: 2.1, z: 10.4 };

export function buildCase(palette, tones, room, residents) {
  const day = palette.lightRoom;
  const group = new THREE.Group();
  group.position.set(...PC.at);
  const [long, midX, deep] = [PC.right - PC.left, (PC.left + PC.right) / 2, PC.half * 2];
  const list = partList();
  const shell = list.add(tones.dark.clone().lerp(tones.metal, 0.1), 0.55);
  for (const x of [PC.left + 7, PC.right - 7]) for (const z of [-PC.half + 4, PC.half - 4]) shell(7, 1.1, 5, x, 0.55, z);
  shell(long, 1, deep, midX, 1.5, 0);
  // the cover over the power supply, whose top is the ground of the town
  shell(long, PC.ground - 2.2, 0.6, midX, (PC.ground + 1.8) / 2, PC.half - 0.3);
  shell(0.6, PC.ground - 2.2, deep - 0.6, PC.right - 0.3, (PC.ground + 1.8) / 2, -0.3);
  // the top, and the two sides that are not glass
  shell(long, 1.3, deep, midX, PC.high - 0.65, 0);
  shell(0.8, PC.high - 3.3, deep, PC.left + 0.4, PC.high / 2 + 0.35, 0);
  shell(long - 0.8, PC.high - 3.3, 0.6, midX + 0.4, PC.high / 2 + 0.35, -PC.half + 0.3);
  // the back of the PC, with its sockets, and the one that the network cable goes in at
  const back = PC.left - 0.12;
  shell(0.3, 40, 9, back, PC.ground + 40, -8);
  const hole = list.add(tones.black, 0.7);
  hole(0.3, 3, 3.6, back - 0.05, PC.ground + SOCKET.y, SOCKET.z);
  for (const [y, z, w, h] of [
    [56, -5.6, 2.4, 1], [53, -5.6, 2.4, 1], [50, -5.6, 2.4, 1], [56, -10, 2.4, 1], [53, -10, 2.4, 1],
    [48, -10, 3.4, 1.3], [44, -5.6, 3.4, 1.1], [38, -8, 5, 1.2], [35, -8, 5, 1.2]
  ]) hole(0.3, h, w, back - 0.16, y, z);
  const body = builtOf(list, room, tones.line, day ? 0.5 : 0.66);

  // Where the panes meet each other and the top. Close by, these lines would stand in front of the town, so they are only there from
  // further off.
  const panes = partList();
  const rim = panes.add(tones.metal, 0.5);
  rim(0.12, PC.high - PC.ground - 1.3, 0.12, PC.right - 0.1, (PC.high + PC.ground - 1.3) / 2, PC.half - 0.1);
  const edges = builtOf(panes, room, tones.line, day ? 0.5 : 0.66);
  edges.material.transparent = true;
  group.add(body, edges);

  // Who lives where, printed on the cover right under each house.
  const [wide, high] = [long - 2, PC.ground - 2.4];
  const names = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), litBy(new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, color: tones.caption,
    map: picture(3584, Math.round((3584 * high) / wide), (g, w, h) => {
      const dots = w / wide;
      g.fillStyle = "#fff";
      for (const { x, wide: across, number, role, name, system } of residents) {
        const left = (x - across / 2 - midX + wide / 2) * dots;
        const say = (words, weight, size, dx, y) => { g.font = `${weight} ${size * dots}px ${MONO}`; g.fillText(words, left + dx * dots, y * dots); };
        g.fillRect(left, 0.62 * dots, across * dots, 0.11 * dots);
        say(number, 600, 3.5, -0.12, 3.92);
        say(role, 400, 1.3, 4.9, 3.92);
        say(name, 600, 1.45, 0, 6.35);
        say(system, 400, 1.25, 0, 8.3);
      }
    })
  }), room));
  names.position.set(midX, (PC.ground + 1.4) / 2, PC.half + 0.03);
  group.add(names);

  // A line of light under the top.
  group.add(lightsOf([
    [long - 8, 0.34, [midX, PC.high - 1.5, -PC.half + 2.4]], [deep - 8, 0.34, [PC.left + 1, PC.high - 1.5, 0], [0, Math.PI / 2, 0]]
  ], day ? tones.sky : tones.sky.clone().multiplyScalar(0.5)));

  // The glass, in front and at the right end: nothing but what it reflects.
  const shine = picture(512, 400, (g, w, h) => {
    for (const [from, across, strong] of [[0.06, 0.13, 0.9], [0.24, 0.04, 0.7], [0.66, 0.09, 0.5]]) {
      const band = g.createLinearGradient(w * from, 0, w * (from + across), 0);
      band.addColorStop(0, "rgba(255,255,255,0)"); band.addColorStop(0.2, `rgba(255,255,255,${strong})`); band.addColorStop(1, "rgba(255,255,255,0)");
      g.save();
      g.transform(1, 0, -0.5, 1, w * 0.3, 0);
      g.fillStyle = band;
      g.fillRect(w * from, 0, w * across, h);
      g.restore();
    }
  });
  const glass = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: tones.lamp, opacity: day ? 0.3 : 0.055, map: shine });
  const tall = PC.high - PC.ground - 1.6;
  for (const [w, x, z, turn] of [[long - 1.4, midX + 0.3, PC.half - 0.05, 0], [deep - 1.2, PC.right - 0.05, 0.3, Math.PI / 2]]) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, tall), glass);
    pane.position.set(x, PC.ground + tall / 2, z);
    pane.rotation.y = turn;
    pane.userData.ambient = true;
    group.add(pane);
  }

  return {
    group,
    // `near` is how close the reader stands to the town: 1 is in the middle of it.
    see(near) {
      edges.material.opacity = 1 - near;
      edges.visible = near < 0.99;
      glass.opacity = (day ? 0.3 : 0.055) * (1 - 0.75 * near);
    }
  };
}

// The motherboard's own picture, standing or lying: a dark ground, fine tracks in runs that bend together, the holes that go through it and
// the prints beside its parts. `dots` is how many there are to one of the world's measures.
export function boardOn(g, w, h, dots, tones, random) {
  g.fillStyle = css(tones.board);
  g.fillRect(0, 0, w, h);
  const many = (each) => Math.round((each * w * h) / (dots * dots * 1000));
  g.lineWidth = dots * 0.052;
  for (let i = 0; i < many(21); i++) {
    const [x, y, count] = [random() * w, random() * h, 3 + Math.floor(random() * 7)];
    const [a, b, c] = [(1.2 + random() * 4.4) * dots, (0.5 + random() * 1.8) * dots, (0.9 + random() * 4.7) * dots];
    const [sx, sy] = [random() < 0.5 ? -1 : 1, random() < 0.5 ? -1 : 1];
    g.strokeStyle = css(tones.trace, 0.35 + random() * 0.35);
    const upright = random() < 0.5;
    for (let n = 0; n < count; n++) {
      const o = n * dots * 0.2;
      g.beginPath();
      if (upright) { g.moveTo(x + o, y); g.lineTo(x + o, y + sy * a); g.lineTo(x + o + sx * b, y + sy * (a + b)); g.lineTo(x + o + sx * b, y + sy * (a + b + c)); }
      else { g.moveTo(x, y + o); g.lineTo(x + sx * a, y + o); g.lineTo(x + sx * (a + b), y + o + sy * b); g.lineTo(x + sx * (a + b + c), y + o + sy * b); }
      g.stroke();
    }
  }
  for (let i = 0; i < many(118); i++) {
    const [x, y] = [random() * w, random() * h];
    g.fillStyle = css(tones.trace, 0.9);
    g.beginPath(); g.arc(x, y, dots * 0.1, 0, 7); g.fill();
    g.fillStyle = css(tones.board);
    g.beginPath(); g.arc(x, y, dots * 0.042, 0, 7); g.fill();
  }
  g.strokeStyle = css(tones.print, 0.55);
  for (let i = 0; i < many(26); i++) {
    const [x, y] = [random() * w, random() * h];
    const [a, b] = random() < 0.5 ? [dots * 0.62, dots * 0.31] : [dots * 0.31, dots * 0.62];
    g.strokeRect(x, y, a, b);
    g.fillStyle = css(tones.trace, 0.9);
    if (a > b) { g.fillRect(x + 2, y + 2, a * 0.22, b - 4); g.fillRect(x + a * 0.72, y + 2, a * 0.22, b - 4); }
    else { g.fillRect(x + 2, y + 2, a - 4, b * 0.22); g.fillRect(x + 2, y + b * 0.72, a - 4, b * 0.22); }
  }
}
