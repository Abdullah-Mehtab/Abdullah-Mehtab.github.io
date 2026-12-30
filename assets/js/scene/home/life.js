// ABOUTME: What moves by itself in the house and what answers the visitor: fans, lamps that swing, the plan, the old PC, the robot, the train, the car, the truck.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { BEDROOM, GARAGE, PLACE } from "./plan.js";
import { planChange, startLines } from "./paint.js";
import { answer } from "./shell.js";
import { clamp, mix, robotLine, soft } from "./way.js";

const RAD = Math.PI / 180;
const some = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export function bringToLife(house, art, shared, reach) {
  const p = house.parts, turn = new THREE.Quaternion(), axis = new THREE.Vector3(), spot = new THREE.Vector3(), at = new THREE.Vector3();
  const spin = (mesh, x, y, z, angle) => mesh.quaternion.copy(mesh.userData.rest).multiply(turn.setFromAxisAngle(axis.set(x, y, z), angle));
  const swings = Object.values(p).filter((mesh) => mesh.name.startsWith("swing")).map((mesh) => ({ mesh, home: mesh.userData.home, a: 0, v: 0 }));
  const frames = [1, 2, 3, 4, 5, 6].map((n) => p[`honour${n}`]).filter(Boolean).map((mesh) => ({ mesh, a: 0 }));
  const lights = ["rackLed0", "rackLed1", "rackLed2", "rackLed3", "piLed0", "piLed1"].map((n) => p[n]).filter(Boolean);
  const pressed = new Float32Array(80); const robot = new THREE.Vector3(...robotLine(0.1)), screenAt = p.oldScreen ? new THREE.Vector3(PLACE[BEDROOM][0] - 0.9, PLACE[BEDROOM][1] + 1.08, -3.1) : null;
  const now_ = { drawn: -1, screen: "", blink: true, tick: -1, way: 0.1, truck: 0, truckOn: false, car: 0, garage: false, garageSince: -9, typed: "", said: [], keys: 0, typedAt: -1e9, flag: 1, flagUp: false, pen: 0, writing: 0 };

  // How far the visitor is with a stop: 0 before it, its own share while there, 1 after it.
  const progress = (w, name) => (w.here.name === name ? w.hold : w.order[name] < w.i ? 1 : 0);
  const nearby = (w, name) => w.here.name === name || w.next?.name === name;

  // ---- the keys of the visitor's keyboard are the keys of the old PC; tells whether it has just said meow ----
  function key(e, w) {
    if (!w || w.here.name !== "bedroom" || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(document.activeElement?.tagName || "")) return false; let says = [];
    // The space bar scrolls the page, unless a word has been begun: then it is part of the line.
    if (e.key === "Backspace") now_.typed = now_.typed.slice(0, -1); else if (e.key.length === 1 && (e.key !== " " || now_.typed)) { now_.typed = (now_.typed + e.key).slice(0, 60); if (e.key === " ") e.preventDefault(); } else if (e.key === "Enter") {
      says = answer(now_.typed); now_.said = says ? [...now_.said, { typed: now_.typed }, ...says.map((out) => ({ out }))].slice(-12) : []; now_.typed = "";
    } else return false;
    now_.keys += 1; now_.typedAt = performance.now(); const n = e.key.length === 1 ? e.key.toLowerCase().charCodeAt(0) : 40; pressed[1 + ((n * 7) % 58)] = 1; return Boolean(says?.includes("meow"));
  }
  // The guest book is written while the visitor writes in the page's own form.
  function write(name, words) { art.bookRight?.again({ name, words }); now_.pen = (name + words).length; now_.writing = performance.now(); }

  function update({ dt, now, time, w, moves, pointer, rooms }) {
    const seen = (mesh) => mesh && mesh.visible;
    if (p.fanStudy) spin(p.fanStudy, 0, 1, 0, -time * 2.1); if (p.fanBed) spin(p.fanBed, 0, 1, 0, -time * 1.6 - 0.4);
    if (p.kite) spin(p.kite, 0, 0, 1, Math.sin(time * 0.9) * 0.09 + Math.sin(time * 2.3) * 0.03);
    if (p.lampStudy) spin(p.lampStudy, 0, 1, 0, moves ? pointer.sx * 0.35 : 0);
    if (p.flame) p.flame.scale.set(1, moves ? 1 + 0.16 * Math.sin(time * 17) + 0.1 * Math.sin(time * 31) : 1, 1);
    // The small lights in the workshop. From the street nobody sees them.
    const close = nearby(w, "workshop"); for (const [i, mesh] of lights.entries()) mesh.userData.off = !close || (moves && some(Math.floor(time * (2.1 + i * 0.37)) + i * 13) < 0.3);

    // A lamp that the pointer brushes past swings on its wire until it comes to rest.
    for (const s of swings) {
      if (!moves) { s.a = s.v = 0; spin(s.mesh, 0, 0, 1, 0); continue; }
      let push = 0; if (pointer.here && seen(s.mesh)) { reach(s.home.z, at); push = Math.exp(-(((at.x - s.home.x) / 0.7) ** 2 + ((at.y - s.home.y + 0.6) / 0.6) ** 2)) * clamp(pointer.speed, -9, 9) * 1.1; }
      s.v += (-15.4 * s.a - 0.9 * s.v + push) * dt; s.a = clamp(s.a + s.v * dt, -0.5, 0.5); spin(s.mesh, 0, 0, 1, s.a + Math.sin(time * 0.9 + s.home.x) * 0.006);
    }
    // A frame on the stairs tips away from the pointer.
    for (const f of frames) {
      let tip = 0; if (moves && pointer.here && seen(f.mesh)) { f.mesh.getWorldPosition(spot); reach(spot.z, at); tip = Math.exp(-((at.x - spot.x) ** 2 + (at.y - spot.y) ** 2) * 3) * (at.x > spot.x ? -0.16 : 0.16); }
      f.a = mix(f.a, tip, 1 - Math.exp(-dt * 6)); spin(f.mesh, 0, 0, 1, f.a);
    }

    // The way in is drawn on the plan while the visitor reads how the job goes, and stays as it is for whoever plays the cat.
    const drawn = w.plays ? now_.drawn : Math.round(clamp((progress(w, "study") - 0.12) / 0.55) * 60) / 60; if (drawn !== now_.drawn && art.plan) { art.plan.again({ drawn }, planChange(now_.drawn, drawn)); now_.drawn = drawn; }

    // The old PC starts as the visitor comes in. On the picture of the whole house it is already on.
    const inRoom = nearby(w, "bedroom"); let on = 1; if (w.here.name === "study") on = w.going ? 0.3 * soft((w.going - 0.6) / 0.4) : 0; else if (w.here.name === "bedroom") on = clamp(0.3 + w.hold * 1.5);
    // Until somebody types, it asks itself who is there.
    const self = "whoami", begun = Math.floor(clamp((on - 0.62) / 0.26) * self.length), first = now_.keys ? null : on < 0.95 ? { said: [], typed: self.slice(0, begun) } : { said: [{ typed: self }, { out: "guest" }], typed: "" };
    const blink = !inRoom || !moves || Math.floor(now / 530) % 2 === 0, screen = `${startLines(on)}|${now_.keys}|${begun}|${on < 0.95}`, same = screen === now_.screen;
    if (art.oldScreen && !(same && blink === now_.blink)) { now_.screen = screen; now_.blink = blink; art.oldScreen.again({ on, blink, ...(first || { said: now_.said, typed: now_.typed }) }, same ? art.oldScreen.mark : null); }
    for (let i = 0; i < pressed.length; i += 1) { if (pressed[i] > 0) pressed[i] = Math.max(0, pressed[i] - dt * 6); shared.uPress.value[i] = pressed[i]; }

    // The workshop: the graph of alarms moves on, the robot follows its line, the train goes round through the walls.
    if (seen(p.sentinel) && art.sentinel) { const tick = Math.floor(time * 1.2); if (tick !== now_.tick) { now_.tick = tick; art.sentinel.again({ t: time }); } }
    if (p.robot) { now_.way = (now_.way + (moves ? dt * 0.052 * (p.robot.userData.pace ?? 1) : 0)) % 1; const [x, y, z] = robotLine(now_.way), [ax, , az] = robotLine(now_.way + 0.012); robot.set(x, y, z); p.robot.position.copy(robot); p.robot.rotation.set(0, Math.atan2(-(az - z), ax - x), 0); }
    // Through the kitchen, under the courtyard where nobody sees it, through the workshop, and round again.
    if (p.train) { const run = (time * 0.62 + 10.4) % 13.6; p.train.position.x = !moves ? 6.1 : run < 6.8 ? -9.0 + run : 2.6 + run - 6.8; }

    // The garage: its tubes stutter on when somebody comes in, then the car winks twice. Its lamps shine up when the pointer is near.
    const garage = w.here.name === "garage" || (w.next?.name === "garage" && w.going > 0.72); if (garage !== now_.garage) { now_.garage = garage; now_.garageSince = time; }
    const since = moves ? time - now_.garageSince : 9; let beam = 0; if (garage) {
      rooms[GARAGE].lamp *= since < 0.07 ? 0.9 : since < 0.2 ? 0.06 : since < 0.27 ? 0.7 : since < 0.52 ? 0.04 : 1; const t = since - 0.85; beam = t < 0 ? 0 : t > 0.62 || t < 0.14 || (t > 0.3 && t < 0.46) ? 1 : 0.06;
      if (moves && pointer.here) { reach(0.9, at); beam *= 1 + 0.7 * Math.exp(-((at.x - PLACE[GARAGE][0] + 0.1) ** 2 + (at.y - 0.6) ** 2) * 0.8); }
    } else if (w.here.name === "house" || w.here.name === "street" || w.next?.name === "street") beam = rooms[GARAGE].lamp;
    now_.car = moves ? mix(now_.car, beam, 1 - Math.exp(-dt * 26)) : beam; rooms[GARAGE].screen = now_.car;

    // The truck comes along the road when the visitor is outside again, from beyond the edge of the widest window, and stops by the gate. Whoever plays the cat finds it standing there: it is solid then, and would drive in through her.
    if (p.truck) {
      const outside = w.plays || w.here.name === "street" || (w.next?.name === "street" && w.going > 0.7); if (outside) now_.truckOn = true; else if (w.i < w.order.hall) now_.truckOn = false;
      now_.truck = w.plays ? 1 : moves ? (now_.truckOn ? Math.min(1, now_.truck + dt / 5) : 0) : Number(now_.truckOn); const left = (1 - soft(now_.truck)) * 42;
      p.truck.userData.off = now_.truck <= 0.001; p.truck.position.x = p.truck.userData.home.x - left; shared.uTruck.value.x = p.truck.userData.off ? -999 : p.truck.position.x; shared.uTruck.value.y = p.truck.position.z;
      for (const wheel of [p.truckWheel1, p.truckWheel2]) { wheel.userData.off = p.truck.userData.off; wheel.position.x = wheel.userData.home.x - left; spin(wheel, 0, 0, 1, left / 0.42); }
    }
    // The flag on the letter box goes up while the visitor is about to write.
    if (p.flag) { now_.flag = moves ? mix(now_.flag, now_.flagUp ? 0 : 1, 1 - Math.exp(-dt * 7)) : 1; spin(p.flag, 1, 0, 0, -96 * RAD * now_.flag); }
    // The pen goes along the lines of the guest book with the words, and lies where it lay when there are none. Its rest is the lean of the book.
    if (p.pen) {
      const home = p.pen.userData.home, n = now_.pen, across = n ? -0.081 + (n % 22) * 0.0115 : 0, down = n ? -0.19 + Math.min(9, Math.floor(n / 22)) * 0.033 : 0, lift = moves && now - now_.writing < 260 ? 0.005 * Math.abs(Math.sin(now * 0.03)) : 0;
      spot.set(across, lift, down).applyQuaternion(p.pen.userData.rest).add(home); if (moves) p.pen.position.lerp(spot, 1 - Math.exp(-dt * 12)); else p.pen.position.copy(spot);
    }
  }

  // What Cassie looks at when it is not the visitor's pointer.
  const watch = (name) => (name === "workshop" ? robot : name === "bedroom" && performance.now() - now_.typedAt < 2200 ? screenAt : null);
  return { update, key, write, watch, screen: () => ({ said: now_.said, typed: now_.typed }), flag: (up) => { now_.flagUp = up; } };
}
