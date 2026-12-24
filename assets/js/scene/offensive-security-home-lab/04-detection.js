// ABOUTME: Act four, back on the desk: one thing at a time. The PC, the Raspberry Pi that watches, the agents on the watched machines, the laptop
// ABOUTME: with the second Kali on it, and then the attack from there, which ends at a door that is not one. Then the lab is quiet, and watched.
import { THREE, addToShader, clamp01, ease, lerp } from "../kit.js";
import { LEFT_BEHIND } from "./03-method.js";
import { CHIP_TOP } from "./houses.js";
import { BRIGHT_PURPLE, PURPLE, beamOf, halo, litBy, setLamp } from "./light.js";
import { LAPTOP_AT, PC_CABLE, PLUGS, ROUTER, comingDown, curveOf } from "./machines.js";
import { builtOf, lightsOf, partList } from "./parts.js";
import { PC, SOCKET, inTown } from "./pc.js";
import { signOf } from "./signs.js";
import { PLOTS, lane } from "./street.js";
import { nameOf, settled, share, spotIn, standsAt, view } from "./views.js";

// When each thing happens, as a share of the hold.
const BEATS = {
  pi: [0.04, 0.115], agents: [0.135, 0.2], laptop: [0.245, 0.325], scan: [0.352, 0.44],
  brute: [0.508, 0.575], cowrie: [0.636, 0.715], trace: [0.77, 0.82], block: [0.836, 0.876], gone: [0.888, 0.94]
};
// The Raspberry Pi: the middle of its board on the desk, its size, and how high its top is.
const PI = { x: 126, z: 38, w: 20, d: 13.4, top: 1.6 };
// How far the decoy is turned from the reader, so that its empty back is seen as well as its front.
const LEAN = 0.5;

// Light that runs in a cable or over the ground: a skin round the line, `from` and `to` as shares of its length.
function lightIn(curve, radius, colour) {
  const long = curve.getLength();
  const material = new THREE.MeshBasicMaterial({ color: colour, transparent: true, depthWrite: false });
  const uniforms = { uFrom: { value: 0 }, uTo: { value: 1 }, uTime: { value: 0 } };
  addToShader(material, "cableLight", (shader) => {
    Object.assign(shader.uniforms, uniforms, { uWaves: { value: long * 0.9 } });
    shader.vertexShader = "varying float vWay;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vWay = uv.x;");
    shader.fragmentShader = "varying float vWay; uniform float uFrom; uniform float uTo; uniform float uTime; uniform float uWaves;\n"
      + shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
  diffuseColor.a *= step(uFrom, vWay) * step(vWay, uTo) * (0.7 + 0.3 * smoothstep(0.3, 1.0, sin(vWay * uWaves - uTime * 6.0)));`);
  });
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 110, radius, 10), material);
  mesh.userData.emits = mesh.userData.ambient = true;
  mesh.renderOrder = 1;
  return { mesh, long, show(from, to, time) { uniforms.uFrom.value = from; uniforms.uTo.value = to; uniforms.uTime.value = time; mesh.visible = to > from; } };
}
// Light that passes through several lines one after another: `a` to `b` of the whole way is lit. A line marked `back` is run from its end.
function passes(lines, a, b, time) {
  const whole = lines.reduce((sum, { line }) => sum + line.long, 0);
  let gone = 0;
  for (const { line, back } of lines) {
    const [from, to] = [clamp01((a * whole - gone) / line.long), clamp01((b * whole - gone) / line.long)];
    if (back) line.show(1 - to, 1 - from, time); else line.show(from, to, time);
    gone += line.long;
  }
}
// A cable that is run out from the router to a machine: only so much of it is there.
function cableOf(curve, tone, rig) {
  const uniforms = { uTo: { value: 0 } };
  const material = litBy(new THREE.MeshBasicMaterial({ color: tone }), rig);
  addToShader(material, "runOut", (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = "varying float vRun;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vRun = uv.x;");
    shader.fragmentShader = "varying float vRun; uniform float uTo;\n"
      + shader.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n if (vRun > uTo) discard;");
  });
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 70, 0.36, 8), material);
  return { mesh, out(k) { uniforms.uTo.value = k; mesh.visible = k > 0; } };
}
// An alarm lamp: a dome on a foot, brightest where it is looked at straight on.
function alarmLamp(tones, rig) {
  const lamp = new THREE.Group();
  const foot = partList();
  foot.put(new THREE.CylinderGeometry(0.72, 0.8, 0.42, 18), [0, -0.42, 0], tones.metal, 0.4);
  const profile = [[0.56, -0.24], [0.56, 0.2], [0.48, 0.46], [0.29, 0.65], [0, 0.73]].map(([x, y]) => new THREE.Vector2(x, y));
  const dome = new THREE.Mesh(new THREE.LatheGeometry(profile, 24), new THREE.MeshBasicMaterial({ color: tones.window }));
  addToShader(dome.material, "alarmDome", (shader) => {
    shader.vertexShader = "varying vec3 vOut; varying vec3 vSeen;\n" + shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
  vOut = normalMatrix * normal; vSeen = mvPosition.xyz;`);
    shader.fragmentShader = "varying vec3 vOut; varying vec3 vSeen;\n" + shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
  diffuseColor.rgb *= 0.5 + 0.7 * pow(abs(dot(normalize(vOut), normalize(vSeen))), 1.6);`);
  });
  dome.material.userData.litFace = true;
  dome.userData.emits = true;
  lamp.add(builtOf(foot, rig, tones.line, 0.5), dome);
  return { lamp, colour: dome.material.color };
}

// The Pi's board with what is built on it: the watch, a tower that looks every way, and the decoy, the front of a house and nothing behind
// it but the struts that hold it up. Places are counted from the middle of the board's top.
function buildPi(tones, rig) {
  const plot = new THREE.Group();
  const list = partList();
  const { w, d, top } = PI;
  list.add(tones.board.clone().lerp(tones.metal, 0.12), 0.7)(w, 0.55, d, 0, -0.28, 0);
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) list.add(tones.metal, 0)(0.9, top - 0.5, 0.9, dx * (w / 2 - 1.2), -(top + 0.5) / 2, dz * (d / 2 - 1.2));
  // the long row of pins, the sockets on the right, and the one on the left where the cable comes in
  list.add(tones.black, 0.3)(13, 0.6, 1.4, -1.8, 0.3, -d / 2 + 1.1);
  for (let i = 0; i < 19; i++) for (const dz of [-0.33, 0.33]) list.add(tones.metal, 0)(0.21, 0.8, 0.21, -8 + i * 0.69, 0.86, -d / 2 + 1.1 + dz);
  for (const dz of [-2.4, 1.6]) list.add(tones.metal, 0.5)(3.6, 2.8, 3, w / 2 - 1.2, 1.4, dz);
  const jack = [-w / 2 - 0.2, 1.3, 3.1];
  list.add(tones.metal, 0.5)(3.4, 2.6, 3, -w / 2 + 1.3, 1.3, jack[2]);

  const watch = { x: -3.4, z: -1.8 };
  list.add(tones.wall, 0.3)(4.6, 7.4, 4.4, watch.x, 3.7, watch.z);
  list.add(tones.trim, 0.25)(5.8, 0.4, 5.6, watch.x, 7.5, watch.z);
  list.add(tones.roof, 0.35)(5.2, 2.5, 5, watch.x, 8.95, watch.z);
  list.put(new THREE.ConeGeometry(4.8, 2.2, 4).rotateY(Math.PI / 4), [watch.x, 11.3, watch.z], tones.roof, 0.4);
  list.add(tones.metal, 0.3)(0.16, 3, 0.16, watch.x, 13.4, watch.z);
  list.add(tones.roof, 0.4)(1.6, 2.9, 0.18, watch.x, 1.45, watch.z + 2.24);
  const lookout = lightsOf([
    ...[-1.6, 0, 1.6].map((dx) => [1.3, 1.6, [watch.x + dx, 9, watch.z + 2.53]]),
    ...[-1.5, 0, 1.5].flatMap((dz) => [-1, 1].map((side) => [1.2, 1.6, [watch.x + side * 2.63, 9, watch.z + dz], [0, (side * Math.PI) / 2, 0]])),
    [1.8, 1.3, [watch.x, 5.4, watch.z + 2.23]]
  ], tones.window);

  const decoy = new THREE.Group();
  decoy.position.set(4.4, 0, 1.2);
  decoy.rotation.y = LEAN;
  const flat = partList();
  const [half, eaves, apex, hole] = [3.5, 5.7, 9.2, { w: 1.9, h: 3.3 }];
  const outline = new THREE.Shape([
    [-half, 0], [-hole.w / 2, 0], [-hole.w / 2, hole.h], [hole.w / 2, hole.h], [hole.w / 2, 0], [half, 0], [half, eaves], [0, apex], [-half, eaves]
  ].map(([x, y]) => new THREE.Vector2(x, y)));
  flat.put(new THREE.ExtrudeGeometry(outline, { depth: 0.3, bevelEnabled: false }), [0, 0, 0], tones.wall, 0.35);
  // its windows are only painted on
  for (const [x, y, size] of [[-2.2, 2.4, 1.1], [2.2, 2.4, 1.1], [0, 6.6, 1.1]]) flat.add(tones.day ? tones.metal : tones.black, 0.3)(size, size * 1.15, 0.06, x, y, 0.33);
  for (const dx of [-2.9, 2.9]) {
    flat.add(tones.trim, 0.4)(0.28, 6.8, 0.28, dx, 2.7, -1.7, [0.52, 0, 0]);
    flat.add(tones.trim, 0.4)(0.28, 0.28, 3.8, dx, 0.16, -1.9);
  }
  flat.add(tones.trim, 0.4)(6, 0.28, 0.28, 0, 2.6, -1.6);
  flat.add(tones.trim, 0.2)(hole.w + 0.5, 0.2, 0.24, 0, hole.h + 0.1, 0.4);
  for (const side of [-1, 1]) flat.add(tones.trim, 0.2)(0.2, hole.h, 0.24, side * (hole.w / 2 + 0.1), hole.h / 2, 0.4);
  const number = signOf("2222", 2.6, tones.sign, { small: "ssh", tall: 0.62 });
  number.position.set(0, hole.h + 1.12, 0.5);
  const doorList = partList();
  doorList.add(tones.roof, 0.5)(hole.w, hole.h, 0.17, hole.w / 2, hole.h / 2, 0);
  doorList.add(tones.trim, 0)(0.16, 0.16, 0.25, hole.w * 0.86, hole.h / 2, 0.17);
  const leaf = builtOf(doorList, rig, tones.line, 0.6);
  leaf.position.set(-hole.w / 2, 0, 0.42);
  decoy.add(builtOf(flat, rig, tones.line, 0.55), number, leaf);

  // the barrier, where the cable comes on to the board, and the lamp on its post
  const post = [-5.4, 0, 5.4];
  list.add(tones.metal, 0.5)(0.95, 3, 0.95, post[0], 1.5, post[2]);
  const arm = new THREE.Group();
  arm.position.set(post[0], 2.9, post[2]);
  const armList = partList();
  for (let i = 0; i < 4; i++) armList.add(i % 2 ? tones.black : tones.trim, 0.25)(0.55, 0.75, 1.15, 0, 0, -0.5 - i * 1.15);
  arm.add(builtOf(armList, rig, tones.line, 0.4));
  const stopped = halo(tones.lamp, 7, 0, tones.day);
  stopped.position.set(post[0], 4, post[2]);
  plot.add(builtOf(list, rig, tones.line, 0.55), lookout, decoy, arm, stopped);
  plot.position.set(PI.x, top, PI.z);
  // Straight in front of the decoy's door, `far` out from it, or behind it below nought.
  const before = (far) => new THREE.Vector3(0, 0, far).applyAxisAngle(new THREE.Vector3(0, 1, 0), LEAN).add(decoy.position).add(plot.position);
  const at = (x, y, z) => new THREE.Vector3(x, y, z).add(plot.position);
  return { plot, lookout, number, leaf, arm, stopped, jack: at(...jack), watch: at(watch.x, 9, watch.z), before, at };
}

export function buildDetection(stage) {
  const { palette, tones, rig, town, desk } = stage;
  const day = tones.day;
  const inner = new THREE.Group();
  const pi = buildPi(tones, rig);
  const { at: lap, turn: lapTurn } = LAPTOP_AT[1];
  // A place on the laptop, counted from its middle.
  const onLaptop = (x, y, z) => [lap[0] + x * Math.cos(lapTurn) + z * Math.sin(lapTurn), y, lap[2] - x * Math.sin(lapTurn) + z * Math.cos(lapTurn)];

  // The cables that come with the two machines, each run out from the router once its machine stands.
  const tone = day ? tones.dark : tones.metal;
  const [left, right, jack, port] = [PLUGS.left, PLUGS.right, pi.jack.toArray(), onLaptop(17.6, 1.1, -5)];
  const ways = {
    pi: curveOf([right, [right[0] + 3.4, 0.5, right[2] + 0.4], [jack[0] - 5, 0.5, jack[2] + 3], [jack[0] - 1.9, 1.8, jack[2] + 0.4], jack]),
    laptop: curveOf([left, [left[0] - 3.2, 0.5, left[2] - 0.6], [port[0] + 6, 0.45, port[2] + 2], [port[0] + 2.4, 0.9, port[2] + 0.4], port])
  };
  const cables = { pi: cableOf(ways.pi, tone, rig), laptop: cableOf(ways.laptop, tone, rig) };
  inner.add(pi.plot, cables.pi.mesh, cables.laptop.mesh, desk.terminal);

  // What runs in them: the attacker's light, and the light of a report on its way to the watch.
  const purple = day ? PURPLE : BRIGHT_PURPLE;
  const calm = day ? tones.dark : tones.lamp;
  const X = PLOTS.linux;
  const front = town.houses.linux.front;
  const flat = (x, z) => pi.at(x, 0.14, z).toArray();
  const inTownWay = curveOf([
    inTown(PC.left - 0.1, SOCKET.y, SOCKET.z), inTown(-35.4, 1.7, 10.4), inTown(-33.4, 0.4, 10.2), inTown(-31, 0.34, lane(1)), inTown(X - 1.4, 0.34, lane(1) - 0.2),
    inTown(X, 0.4, lane(0) - 0.5), inTown(X, 0.98, 6.9), inTown(X, CHIP_TOP + 0.22, 5.9), inTown(X, CHIP_TOP + 0.22, front + 0.2)
  ].map((p) => p.toArray()));
  const overBoard = curveOf([flat(-7, 3.3), flat(-3.6, 4.6), flat(0.6, 5.2), ...[3.4, 1.8, -0.6].map((far) => { const p = pi.before(far); return [p.x, PI.top + 0.14, p.z]; })]);
  const toWatch = curveOf([flat(-7, 3.3), flat(-5.4, 2.6), flat(-3.4, 2.2), flat(-3.4, 0.4)]);
  const light = {
    laptop: lightIn(ways.laptop, 0.46, purple), pi: lightIn(ways.pi, 0.46, purple), pc: lightIn(PC_CABLE, 0.46, purple),
    board: lightIn(overBoard, 0.2, purple), town: lightIn(inTownWay, 0.22, purple)
  };
  const told = { pi: lightIn(ways.pi, 0.44, calm), pc: lightIn(PC_CABLE, 0.44, calm), town: lightIn(inTownWay, 0.22, calm), board: lightIn(toWatch, 0.2, calm) };
  for (const { mesh } of [...Object.values(light), ...Object.values(told)]) inner.add(mesh);
  // from the laptop to the router and on
  const toDecoy = [{ line: light.laptop, back: true }, { line: light.pi }, { line: light.board }];
  const to23 = [{ line: light.laptop, back: true }, { line: light.pc }, { line: light.town }];
  const report = [{ line: told.town, back: true }, { line: told.pc, back: true }, { line: told.pi }, { line: told.board }];

  // the lamps of the machines that are watched: an agent on each
  const roofs = [inTown(X + 3.3, CHIP_TOP + 14.2, -1.5), inTown(PLOTS.server + 2.4, town.houses.server.high + 0.92, 1.8)];
  const agents = roofs.map((p) => {
    const { lamp, colour } = alarmLamp(tones, town.rig);
    lamp.position.copy(p);
    const shine = halo(tones.lamp, 9, 0.9, day);
    shine.position.copy(p);
    inner.add(lamp, shine);
    return { lamp, colour, shine };
  });
  const door22 = signOf("22", 2.4, tones.sign, { small: "ssh", tall: 0.62 });
  door22.position.copy(inTown(X, CHIP_TOP + 4.52, front + 0.24));
  inner.add(door22);

  // the watch's own light, back along the way the attacker came
  const goal = new THREE.Vector3(lap[0] + 2, 12, lap[2] - 4);
  const beam = beamOf(tones.lamp, pi.watch.clone().add(new THREE.Vector3(-2.2, 0, 1.4)), day);
  inner.add(beam);

  const views = {
    alone: view(118, 33, -8, 17, -11, 98, 92), both: view(119, 29.5, 6, 17, -15, 98, 104), three: view(97, 26.5, 10, 8, -16, 130, 104, 117.5, -5.5),
    door: view(...inTown(X + 1.4, 7.6, 4).toArray(), -18, -6, 24, 30), plot: view(PI.x + 0.4, 7.4, PI.z, 22, -13, 27, 25),
    home: view(115, 30, 6, -30, -13, 101, 100)
  };
  const stands = [
    [0, views.alone], [0.012, views.alone], [0.048, views.both], [0.21, views.both], [0.25, views.three], [0.447, views.three],
    [0.513, views.door], [0.578, views.door], [0.642, views.plot], [0.718, views.plot], [0.778, views.three], [0.93, views.three],
    [0.995, views.home], [1, views.home]
  ];
  // One name at a time, each said where its thing is.
  const say = (words, sub, at, to, shown) => ({ plate: nameOf(inner, palette, words, sub, at, to), shown });
  const [atLaptop, onIt] = [[lap[0] + 2, 37, lap[2]], [lap[0] + 1, 26.4, lap[2] - 7]];
  const names = [
    say("Raspberry Pi", "Wazuh Manager", [PI.x + 9, 30, PI.z + 2], pi.at(-3.4, 14.8, -1.8), [0.092, 0.135]),
    say("Wazuh agents", "on the watched machines", [roofs[0].x - 7.5, roofs[0].y + 19, roofs[0].z], roofs[0].clone().setY(roofs[0].y + 0.9), [0.144, 0.216]),
    say("Kali, on the laptop", "the outside attacker", atLaptop, onIt, [0.288, 0.346]),
    say("Nmap scan", "each watched machine notices", spotIn(views.three, -0.02, -0.92), [ROUTER.x, 0.4, ROUTER.z + ROUTER.d / 2], [0.36, 0.456]),
    say("SSH brute force, port 22", "Permission denied", spotIn(views.door, 0.1, 0.84), null, [0.518, 0.59]),
    say("Port 2222 is Cowrie", "refuses logins, keeps each one", spotIn(views.plot, 0.1, 0.9), pi.before(0).setY(PI.top + 9.3), [0.65, 0.724]),
    say("Traced", "attacker's address confirmed", atLaptop, onIt, [0.788, 0.832]),
    say("Blocked", "Connection timed out", spotIn(views.three, 0.42, -0.92), pi.at(-5.4, 2.8, 4.4), [0.85, 0.888])
  ];

  const colour = new THREE.Color();
  return stage.act(3, {
    inner, faces: -14, hold: 0.917, contained: false, views: stands,
    update(time, p) {
      const now = stage.at < 3 ? 0 : settled() ? 1 : stage.along < 3 ? 0 : p;
      const beat = Object.fromEntries(Object.entries(BEATS).map(([name, range]) => [name, share(range, now)]));

      // what has been set down, and the laptop taken away again: its cable first, then it is shut
      const [piDown, piWired] = [clamp01(beat.pi / 0.6), ease(clamp01((beat.pi - 0.6) / 0.4))];
      pi.plot.visible = beat.pi > 0;
      pi.plot.position.y = PI.top + comingDown(piDown);
      cables.pi.out(piWired);
      const [laptopDown, laptopOpen, laptopWired] = [
        [clamp01(beat.laptop / 0.5), clamp01((beat.gone - 0.45) / 0.55)],
        [ease(clamp01((beat.laptop - 0.5) / 0.28)), ease(clamp01((beat.gone - 0.12) / 0.33))],
        [ease(clamp01((beat.laptop - 0.75) / 0.25)), ease(clamp01(beat.gone / 0.22))]
      ].map(([come, gone]) => come * (1 - gone));
      cables.laptop.out(laptopWired);

      // the agents: a lamp on each watched machine, and the first report on its way to the watch
      const lampUp = agents.map((_, i) => ease(clamp01(beat.agents * 3.4 - i * 0.9)));
      const reported = clamp01((beat.agents - 0.45) / 0.55);
      passes(report, clamp01(reported * 1.35 - 0.35), reported < 1 ? clamp01(reported * 1.35) : 0, time);

      // the attack, one way at a time
      const scan = beat.scan < 1 ? ease(beat.scan) : 0;
      const brute = beat.brute > 0 && beat.cowrie === 0 ? ease(clamp01(beat.brute * 1.6)) : 0;
      const tries = beat.cowrie > 0 && beat.block < 1 ? ease(clamp01(beat.cowrie * 1.5)) : 0;
      const cut = clamp01(beat.block * 2 - 0.7);
      for (const line of Object.values(light)) line.show(0, 0, time);
      if (scan > 0) { passes(to23, 0, scan, time); light.pi.show(0, clamp01(scan * 2.4 - 1), time); light.board.show(0, clamp01(scan * 4 - 3), time); }
      if (brute > 0) passes(to23, 0, brute, time);
      if (tries > 0) passes(toDecoy, 0, tries * (1 - cut), time);

      const answered = clamp01(beat.scan * 4 - 3);
      door22.visible = beat.scan > 0;
      door22.material.color.copy(tones.sign).multiplyScalar(0.12 + 0.88 * answered);
      if (brute > 0.7) door22.material.color.copy(BRIGHT_PURPLE);
      pi.number.material.color.copy(tones.sign).multiplyScalar(0.25 + 0.75 * answered);
      if (tries > 0.8 && cut < 0.5) pi.number.material.color.copy(BRIGHT_PURPLE);
      pi.leaf.rotation.y = -1.5 * ease(clamp01(beat.cowrie * 3 - 1.8)) * (1 - ease(beat.block));
      pi.arm.rotation.x = lerp(1.25, 0, ease(clamp01(beat.block * 1.8)));
      pi.stopped.material.opacity = 0.9 * clamp01(beat.block * 4 - 2);
      beam.visible = beat.trace > 0 && beat.block < 0.4;
      if (beam.visible) beam.aim(goal, beam.position.distanceTo(goal) * 1.12 * ease(clamp01(beat.trace * 1.6)), 0.13, day ? 0.4 : 0.7);
      agents.forEach(({ lamp, colour: dome, shine }, i) => {
        const alarm = i === 0 && brute > 0.7;
        const level = lampUp[i] * (alarm && time > 0 ? 0.8 + 0.5 * Math.sin(time * 9) : 0.62);
        lamp.visible = shine.visible = lampUp[i] > 0;
        lamp.scale.setScalar(Math.max(0.01, lampUp[i]));
        dome.copy(day ? tones.window : tones.lamp).multiplyScalar(Math.min(1.1, 0.45 + level));
        shine.material.opacity = 0.95 * clamp01(level);
      });
      const awake = Math.max(ease(clamp01(beat.pi * 3 - 2)) * 0.55, reported >= 1 ? 0.8 : 0, beat.trace > 0 ? 1.15 : 0);
      pi.lookout.material.color.copy(colour.copy(tones.window).multiplyScalar(0.12 + awake));

      const lines = [];
      if (beat.scan > 0) lines.push("$ nmap -p 22,2222 192.0.2.0/24");
      if (beat.scan > 0.75) lines.push("22/tcp    open   ssh", "2222/tcp  open   ssh");
      if (beat.brute > 0) { lines.push("$ ssh root@192.0.2.23"); for (let i = 0; i < Math.floor(beat.brute * 3.6); i++) lines.push("Permission denied"); }
      if (beat.cowrie > 0) { lines.length = 0; lines.push("$ ssh -p 2222 root@raspberrypi"); for (let i = 0; i < Math.floor(beat.cowrie * 4.4); i++) lines.push("Permission denied"); }
      if (beat.block > 0.5) { lines.length = 0; lines.push("$ ssh -p 2222 root@raspberrypi", "!Connection timed out"); }
      // Its screen is on while the reader stands before it. On the way to somewhere else it would go by close behind the words.
      desk.laptopIs(laptopDown, laptopOpen, lines, ease(clamp01(standsAt(stands, views.three, now) * 4 - 3)));
      for (const { plate, shown: [a, b] } of names) plate.show(!settled() && now >= a && now < b);

      if (stage.at !== 3) return;
      stage.near = standsAt(stands, views.door, now);
      stage.setTown({ time, ...LEFT_BEHIND });
      if (brute > 0) setLamp(town.rig, 6, inTown(X, CHIP_TOP + 2, front + 3), 5, PURPLE, (day ? 0.6 : 2) * clamp01(brute * 3 - 2));
      setLamp(rig, 10, pi.at(-0.6, 7.4, 9), 11, tones.lamp, (day ? 0.2 : 0.9 + 0.4 * beat.trace) * piDown);
      setLamp(rig, 1, pi.before(2.6).setY(PI.top + 2.4), 5, PURPLE, (day ? 0.6 : 2) * (tries > 0.8 ? 1 - cut : 0));
    }
  });
}
