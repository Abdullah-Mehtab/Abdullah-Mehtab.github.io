// ABOUTME: The town in the Home PC: one street with a house for each machine of the lab, the copper tracks of the board as its roads, and lamps.
// ABOUTME: Measured from the middle of its ground: x as in the PC, y up from the street, z out towards the reader. Also what can change in it.
import { THREE, clamp01, ease, motes, seeded } from "../kit.js";
import { buildBoard } from "./board.js";
import { CHIP_FRONT, CHIP_TOP, kaliHouse, linuxHouse, oldHouse, serverTower } from "./houses.js";
import { BRIGHT_PURPLE, PURPLE, beamOf, css, halo, litBy, makeRig, picture, risingLight, setLamp } from "./light.js";
import { boxOf, builtOf, halosOf, partList } from "./parts.js";
import { PC, SOCKET, boardOn, inTown } from "./pc.js";
import { bundle, glossy, lightsOnRoads, strips, trail } from "./roads.js";
import { ground, windowsOf } from "./rooms.js";
import { MONO, signOf, signsOf } from "./signs.js";

// The middle of each house along the street.
export const PLOTS = { linux: -27, server: -6.5, old: 14, kali: 32 };
const LANES = { from: 8.2, step: 0.9, count: 6 };
export const lane = (i) => LANES.from + i * LANES.step;
const MIDDLE = lane((LANES.count - 1) / 2);
const EDGE = { left: PC.left + 0.8, right: PC.right - 0.5, back: -PC.half + 0.9, front: PC.half - 0.6 };
const [LONG, DEEP] = [EDGE.right - EDGE.left, EDGE.front - EDGE.back];

// --- the roads ---

// Copper with lights on it. `over` lays some tracks side by side along a path, `track` one of them.
function roadsOf() {
  const [copper, lights] = [strips(), strips()];
  const random = seeded(9);
  const lay = (points, wide, on, pace, coming, apart) => {
    copper.add(points, wide * 0.42, on, []);
    lights.add(points, wide * 0.86, on, [pace, random() * 90, apart * (1 + random() * 0.6), coming ? 0 : 1]);
  };
  return {
    copper, lights,
    track: (points, wide, on, { pace, apart = 9 }) => lay(points, wide, on, pace, pace > 0, apart),
    over(points, count, gap, on, { pace, apart = 9 }) {
      bundle(points, count, gap).forEach((track, i) => lay(track, gap, on, (i < count / 2 ? 1 : -1) * pace * (0.8 + random() * 0.5), i < count / 2, apart));
    }
  };
}
const ROADS = [
  // the street, which goes round the corner at its far end and back to the board
  [[[EDGE.left, MIDDLE], [39.4, MIDDLE], [42, MIDDLE - 2.6], [42, EDGE.back]], LANES.count, LANES.step, 4.4, 13],
  // between the houses to the board that stands behind them
  [[[-18, lane(0) - 0.5], [-18, EDGE.back]], 3, 0.72, 2, 9],
  [[[5, lane(0) - 0.5], [5, EDGE.back]], 4, 0.72, 2.2, 9],
  [[[23.35, lane(0) - 0.5], [23.35, -7.6], [25.4, -9.65], [25.4, -11.6]], 4, 0.72, 2.6, 9],
  // and behind them
  [[[-36.4, -9.2], [14.6, -9.2], [17.6, -12.2], [17.6, EDGE.back]], 3, 0.72, 2.4, 11]
];

function groundPicture(tones) {
  const [w, h] = [3072, Math.round((3072 * DEEP) / LONG)];
  const dots = w / LONG;
  const at = (x, z) => [(x - EDGE.left) * dots, (z - EDGE.back) * dots];
  return picture(w, h, (g) => {
    boardOn(g, w, h, dots, tones, seeded(23));
    // the bed of the street, dark, with its two kerbs
    const [, top] = at(0, lane(0) - 0.8);
    const [, low] = at(0, lane(LANES.count - 1) + 0.8);
    g.fillStyle = css(tones.day ? tones.board.clone().lerp(tones.dark, 0.35) : tones.black);
    g.fillRect(0, top, w, low - top);
    g.fillStyle = css(tones.lane, 0.9);
    g.fillRect(0, top - 5, at(EDGE.left + 74.4, 0)[0], 5);
    g.fillRect(0, low, w, 5);
    // the shade under what stands here
    g.save();
    g.shadowColor = "rgba(0,0,0,0.9)";
    g.shadowBlur = 1.5 * dots;
    g.fillStyle = "rgba(0,0,0,0.55)";
    for (const [x, wide] of [[PLOTS.linux, 14], [PLOTS.server, 19], [PLOTS.old, 14], [PLOTS.kali, 12.6]]) {
      g.fillRect(...at(x - wide / 2 - 0.3, -CHIP_FRONT - 0.9), (wide + 0.6) * dots, (CHIP_FRONT * 2 + 1.7) * dots);
    }
    g.restore();
    // what is printed on it, in front of the street
    g.fillStyle = css(tones.print);
    g.textBaseline = "middle";
    g.font = `600 ${1.5 * dots}px ${MONO}`;
    for (const x of [-34, 5.6]) g.fillText("HOME LAN 192.0.2.0/24", ...at(x, 14.95));
  });
}

// --- the town ---

export function buildTown(palette, tones) {
  const day = tones.day;
  // Its one clock, for all that goes on in it by itself, and its own light: it is night in the case, whatever the room is like.
  const clock = { value: 0 };
  const rig = makeRig(palette, { sky: 0.42, bounce: 0.5, key: 0.34 });
  const group = new THREE.Group();
  group.position.set(PC.at[0], PC.at[1] + PC.ground, PC.at[2]);
  const roads = roadsOf();
  const town = {
    clock, rig, roads, attacker: BRIGHT_PURPLE,
    list: partList(), black: partList(), windows: windowsOf(tones, rig, clock), signs: signsOf()
  };
  const { list } = town;

  ground.uGround.value = group.position.y;
  ground.uBoard.value.set(PC.at[0] + EDGE.left, PC.at[2] + EDGE.back, PC.at[0] + EDGE.right, PC.at[2] + EDGE.front);
  ground.uWet.value.set(PC.at[2] + lane(0) - 0.8, PC.at[2] + lane(LANES.count - 1) + 0.8);
  const face = litBy(new THREE.MeshBasicMaterial({ map: groundPicture(tones) }), rig);
  if (!day) {
    // The street is wet, and what lies beside it half dry.
    const [dry, wet, still, over] = [ground.uWet.value.x - 1, ground.uWet.value.x, ground.uWet.value.y, ground.uWet.value.y + 1].map((z) => z.toFixed(2));
    glossy(face, `mix(0.35, 1.0, smoothstep(${dry}, ${wet}, vAt.z) * (1.0 - smoothstep(${still}, ${over}, vAt.z)))`);
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(LONG, DEEP).rotateX(-Math.PI / 2), face);
  floor.position.set((EDGE.left + EDGE.right) / 2, 0, (EDGE.front + EDGE.back) / 2);
  group.add(floor);
  for (const [points, count, gap, pace, apart] of ROADS) roads.over(points, count, gap, (x, z) => [x, 0.06, z], { pace, apart });

  const board = buildBoard(town, tones);
  group.add(...board.meshes);
  const houses = {
    linux: linuxHouse(PLOTS.linux, town, tones),
    server: serverTower(PLOTS.server, town, tones, rig),
    old: oldHouse(PLOTS.old, town, tones),
    kali: kaliHouse(PLOTS.kali, town, tones)
  };
  const { server } = houses;
  group.add(server.leaf, server.behind, server.own, server.ownBehind);

  // the street lamps, each in a gap between two houses
  const lamps = [-35.7, -19.7, 3.4, 21.8, 40].map((x) => [x, 5.9, lane(0) - 1.35]);
  for (const [x, y, z] of lamps) {
    list.add(tones.metal, 0.3)(1, 0.3, 1, x, 0.15, z);
    list.add(tones.metal, 0.3)(0.26, y - 0.4, 0.26, x, y / 2 - 0.2, z);
    list.add(tones.roof, 0.4)(1.36, 0.22, 1.36, x, y + 0.5, z);
    list.add(tones.roof, 0.4)(0.7, 0.24, 0.7, x, y + 0.72, z);
  }
  const lanterns = new THREE.InstancedMesh(boxOf(0.94, 0.8, 0.94), new THREE.MeshBasicMaterial({ color: tones.lamp }), lamps.length);
  lanterns.material.userData.litFace = true;
  lanterns.userData.emits = true;
  lamps.forEach((p, i) => lanterns.setMatrixAt(i, new THREE.Matrix4().makeTranslation(...p)));
  group.add(lanterns);
  if (!day) group.add(halosOf(lamps, tones.lamp, 7.5, 0.5));

  // the end of the network cable: a tunnel that the street comes out of
  const wide = lane(LANES.count - 1) - lane(0) + 1.8;
  list.add(tones.dark.clone().lerp(tones.metal, 0.22), 0.5)(2.2, 5.4, wide + 1.6, EDGE.left + 1.1, 2.7, SOCKET.z);
  const tunnel = new THREE.Mesh(new THREE.PlaneGeometry(wide, 3.2).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({
    transparent: true, color: day ? tones.dark : tones.lamp.clone().multiplyScalar(0.62), map: picture(64, 64, risingLight([[0, 1], [0.35, 0.6], [1, 0.12]]))
  }));
  tunnel.material.userData.litFace = true;
  tunnel.position.set(EDGE.left + 2.24, 1.62, SOCKET.z);
  tunnel.userData.emits = true;
  list.add(tones.black, 0)(0.06, 3.2, wide, EDGE.left + 2.2, 1.62, SOCKET.z);
  group.add(tunnel);

  // The glow over a town at night, which its roofs stand against.
  if (!day) {
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(LONG - 1, 30), new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: tones.sky.clone().multiplyScalar(0.3),
      map: picture(256, 256, (g, w, h) => {
        risingLight([[0, 0.95], [0.4, 0.42], [1, 0]])(g, w, h);
        g.globalCompositeOperation = "destination-in";
        const across = g.createLinearGradient(0, 0, w, 0);
        for (const [at, a] of [[0, 0.1], [0.3, 1], [0.7, 1], [1, 0.1]]) across.addColorStop(at, `rgba(0,0,0,${a})`);
        g.fillStyle = across;
        g.fillRect(0, 0, w, h);
      })
    }));
    glow.position.set((EDGE.left + EDGE.right) / 2, 15, -12.6);
    glow.userData.ambient = glow.userData.emits = true;
    group.add(glow);
  }

  // The light of a car or two, which goes with it over the wet road.
  const random = seeded(31);
  const cars = Array.from({ length: 9 }, (_, i) => {
    const coming = i % 2 === 1;
    return { way: coming ? 1 : -1, lane: (coming ? 0 : 3) + Math.floor(random() * 3), from: random(), pace: 3.6 + random() * 2.4 };
  });
  const shine = motes(cars.flatMap(({ lane: i }) => [0, 0.5, lane(i)]), day ? tones.dark : tones.lamp, 9, day ? 0.25 : 0.4);
  shine.material.userData.litFace = true;
  if (day) shine.material.blending = THREE.NormalBlending;
  shine.frustumCulled = false;
  group.add(shine);
  const [first, last] = [EDGE.left + 3, 38.6];

  const copper = new THREE.Mesh(roads.copper.shape(), litBy(new THREE.MeshBasicMaterial({ color: tones.lane }), rig));
  copper.userData.ambient = true;
  copper.material.side = THREE.DoubleSide;
  group.add(copper, lightsOnRoads(roads.lights, tones, clock));
  group.add(builtOf(list, rig, tones.line, day ? 0.5 : 0.6), builtOf(town.black, rig, day ? new THREE.Color(0) : PURPLE, 0.75));
  group.add(...town.windows.build(), ...town.signs.build(day));

  return Object.assign(town, {
    group, houses,
    update(time) {
      clock.value = time;
      const place = shine.geometry.attributes.position;
      cars.forEach(({ way, from, pace }, i) => {
        const gone = (from + (time * pace) / (last - first)) % 1;
        place.setX(i, way > 0 ? first + gone * (last - first) : last - gone * (last - first));
      });
      place.needsUpdate = true;
      lamps.forEach(([x, y, z], i) => setLamp(rig, i, inTown(x, y - 0.3, z + 0.9), day ? 7 : 10, tones.lamp, day ? 0.12 : 1.55));
      setLamp(rig, 5, inTown(4, PC.high - PC.ground - 4, -4), 34, tones.sky, day ? 0.2 : 0.42);
      setLamp(rig, 9, inTown(...board.moon), 15, tones.sky, day ? 0.1 : 0.6);
      setLamp(rig, 10, inTown(...board.fans), 17, tones.sky, day ? 0.1 : 0.42);
    }
  });
}

// The way over the ground from the attacker's door to a door at `x`, as [x, z, y].
const TOP = CHIP_TOP + 0.09;
function wayTo(x, i = 1) {
  // Up on to a chip, or down from it, by one of its legs.
  const by = (at) => [[at, CHIP_FRONT - 0.1, TOP], [at, CHIP_FRONT + 0.06, 0.86], [at, CHIP_FRONT + 0.7, 0.84], [at, CHIP_FRONT + 0.86, 0.17]];
  return [
    [PLOTS.kali, 4.2, TOP], ...by(PLOTS.kali), [PLOTS.kali, lane(i) - 0.9, 0.17], [PLOTS.kali - 0.9, lane(i), 0.17],
    [x + 0.9, lane(i), 0.17], [x, lane(i) - 0.9, 0.17], ...by(x).reverse(), [x, 4.6, TOP]
  ];
}

// What can change in the town, all of it said at once by the act that the reader is in. Every value left out is as on a quiet evening.
export function townState(town, tones) {
  const { rig, group, houses } = town;
  const day = tones.day;
  const { server, kali } = houses;
  const doorX = server.slots[0];
  const { front } = server;

  // The way in, from No. 10 to door 445.
  const attack = trail(wayTo(doorX), day ? PURPLE : BRIGHT_PURPLE, 1.25);
  const headLight = halo(PURPLE, 8, 0.95, day);
  const headAt = new THREE.Vector3();
  // The searchlight on the wall of No. 10, and what it shows.
  const beamFrom = new THREE.Vector3(PLOTS.kali - kali.w / 2 - 1, CHIP_TOP + 10.4, 2.6);
  const head = partList();
  head.add(tones.metal, 0.4)(0.95, 0.9, 0.95, beamFrom.x + 0.2, beamFrom.y, beamFrom.z);
  head.add(tones.metal, 0.4)(1.1, 0.28, 0.28, beamFrom.x + 0.7, beamFrom.y - 0.6, beamFrom.z);
  const beam = beamOf(PURPLE, beamFrom, day);

  // Door 445: a tag that says what is wrong with its lock.
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.18), new THREE.MeshBasicMaterial({ transparent: true, map: picture(512, 310, (g, w, h) => {
    g.fillStyle = "#f3ead9";
    g.beginPath(); g.moveTo(60, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(60, h); g.lineTo(0, h - 70); g.lineTo(0, 70); g.fill();
    g.fillStyle = "#14101c";
    g.font = `600 92px ${MONO}`;
    g.fillText("MS17-010", 52, 138);
    g.font = `400 58px ${MONO}`;
    g.fillText("not patched", 54, 230);
  }) }));
  tag.material.userData.litFace = true;
  tag.userData.emits = true;
  const lockList = partList();
  lockList.add(tones.trim, 0.5)(0.62, 0.52, 0.2, 0, 0, 0);
  lockList.add(tones.trim, 0.4)(0.11, 0.5, 0.11, -0.21, 0.5, 0);
  lockList.add(tones.trim, 0.4)(0.52, 0.11, 0.11, -0.03, 0.75, 0, [0, 0, 0.3]);
  const lock = builtOf(lockList, rig, tones.line, 0.6);
  const hung = new THREE.Group();
  hung.add(lock, tag);
  lock.position.set(1.62, 1.85, 0.3);
  tag.position.set(1.24, 1.02, 0.36);
  tag.rotation.z = -0.07;
  server.leaf.add(hung);

  // What the highest rights on Windows are called, in the room at the top.
  const system = signOf("SYSTEM", 8, BRIGHT_PURPLE, { tall: 0.27 });
  system.position.set(server.room[0], server.room[1], server.room[2] + 0.16);
  const spill = halo(PURPLE, 9, 0.55, day);
  spill.position.set(doorX, CHIP_TOP + 1.7, front + 1);
  // The cabin of the lift.
  const cabin = halo(BRIGHT_PURPLE, 6.5, 0.9, day);
  group.add(attack.mesh, headLight, builtOf(head, rig, tones.line, 0.5), beam, system, spill, cabin);

  const owned = day ? PURPLE.clone() : BRIGHT_PURPLE.clone();
  const lit = new THREE.Color();
  const written = (k) => lit.copy(tones.sign).lerp(BRIGHT_PURPLE, clamp01(k));
  const goal = new THREE.Vector3();
  const targets = ["old", "server", "linux"];
  // The old house has a bad wire: every few seconds its light goes for a moment.
  const holds = (time) => { const t = time % 9.4; return time > 0 && t > 8.7 && Math.sin(t * 46) > -0.2 ? 0.3 : 1; };

  return ({ time = 0, found = 1, awake = {}, ports = 1, port = -1, sweep = null, bad = 0, open = 0, came = 0, left = 0, climb = 0, taken = 0, spare = 0 } = {}) => {
    // `awake` is how much of each house has its light on, by name. `found` and `ports` are how far along the street and the doors have
    // answered: 1 is all of them.
    for (const [name, house] of Object.entries(houses)) {
      const up = clamp01(awake[name] ?? 1);
      house.state.wake = up * (name === "old" ? holds(time) : 1);
      const seen = name === "kali" ? 1 : 0.14 + 0.86 * clamp01(found * 3 - targets.indexOf(name));
      house.number.copy(name === "kali" ? BRIGHT_PURPLE : tones.sign).multiplyScalar(seen * (0.12 + 0.88 * up));
    }
    const up = clamp01(awake.server ?? 1);
    server.lift.wake = server.top.wake = up;
    kali.prompt.copy(BRIGHT_PURPLE).multiplyScalar(0.12 + 0.88 * clamp01(awake.kali ?? 1));
    if (climb > 0) server.number.copy(written(climb * 2 - 1));
    server.ports.forEach((colour, i) => colour.copy(tones.sign).multiplyScalar((clamp01(ports * 4 - i) * 0.82 + 0.18) * (i === port ? 1.25 : 1) * (0.2 + 0.8 * up)));
    if (came > 0) server.ports[0].copy(written(came * (1 - left)));

    beam.visible = sweep !== null;
    if (sweep) {
      goal.copy(inTown(...sweep.at));
      beam.aim(goal, goal.distanceTo(inTown(beamFrom.x, beamFrom.y, beamFrom.z)) * 1.05, 0.17, (day ? 0.4 : 0.8) * sweep.strong);
      setLamp(rig, 6, inTown(sweep.at[0] + 1, sweep.at[1] + 1, sweep.at[2] + 6), 9, PURPLE, (day ? 0.8 : 3.4) * sweep.strong);
    } else setLamp(rig, 6, inTown(doorX + 0.5, 3, front + 2.2), 4.8, PURPLE, (day ? 0.7 : 2.2) * open);
    setLamp(rig, 7, inTown(server.room[0], server.room[1] + 0.8, front + 2), 6.5, PURPLE, (day ? 0.5 : 1.8) * clamp01(climb * 2 - 1));
    setLamp(rig, 8, inTown(PLOTS.kali - 0.5, 5.8, kali.front + 3), 7, PURPLE, (day ? 0.5 : 2) * clamp01(awake.kali ?? 1));
    // The light of the floors as they are taken, on the wall outside them.
    setLamp(rig, 11, inTown(PLOTS.server + 1, server.foot + server.rise * taken, front + 5), 9, PURPLE, (day ? 0.3 : 1.1) * clamp01(taken * 3));

    hung.visible = bad > 0;
    tag.material.opacity = clamp01(bad * 2);
    server.leaf.rotation.y = -1.9 * open;
    server.behind.material.color.copy(owned).multiplyScalar(day ? 1 : 0.62);
    server.behind.visible = open > 0.01;
    spill.material.opacity = 0.32 * open;
    spill.visible = open > 0;
    attack.show(left, came, time);
    headLight.visible = came > 0 && came < 1;
    if (headLight.visible) { attack.at(came, headAt); headLight.position.copy(headAt).setY(headAt.y + 0.6); }
    // The lift goes up through the floors it has passed, and what is over it stays as it was.
    server.lift.taken = climb;
    cabin.visible = climb > 0.02 && climb < 0.98;
    if (cabin.visible) cabin.position.set(server.shaft, server.foot + server.rise * climb, front + 0.6);
    server.top.taken = clamp01(climb * 6 - 5);
    server.state.taken = taken;
    // The sign comes on as such signs do, not all at once.
    system.visible = climb > 0.86;
    system.material.color.copy(BRIGHT_PURPLE).multiplyScalar(climb > 0.97 || (climb > 0.9 && climb < 0.94) ? 1 : 0.16);
    // The door that is on no list, left on the latch.
    server.own.rotation.y = -0.62 * ease(clamp01(spare));
    server.ownBehind.material.color.copy(owned).multiplyScalar(clamp01(spare * 2));
    server.ownBehind.visible = spare > 0;
  };
}
