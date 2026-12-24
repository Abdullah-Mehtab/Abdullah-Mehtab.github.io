// ABOUTME: Everything the Home Lab's four acts share: one desk, with the PC on it and the town in the PC, their light, and where the reader is.
// ABOUTME: Nothing is built twice. What an act is about is handed to it while the reader is there, and stays where it is in the world.
import { THREE, clamp01, ease, lerp } from "../kit.js";
import { makeRig, setLamp, tonesOf } from "./light.js";
import { LAPTOP_AT, buildDesk } from "./machines.js";
import { PC, buildCase } from "./pc.js";
import { PLOTS, buildTown, townState } from "./street.js";
import { actOf } from "./views.js";
import { pointedAt } from "./visitor.js";

const RESIDENTS = [
  { x: PLOTS.linux, wide: 14.4, number: "23", role: "a target", name: "METASPLOITABLE 3", system: "Ubuntu" },
  { x: PLOTS.server, wide: 19, number: "22", role: "a target", name: "METASPLOITABLE 3", system: "Windows Server 2008" },
  { x: PLOTS.old, wide: 14.4, number: "21", role: "a target", name: "METASPLOITABLE 2", system: "Ubuntu Server" },
  { x: PLOTS.kali, wide: 14.4, number: "10", role: "the attacker", name: "KALI LINUX", system: "" }
];

export function buildStage(models) {
  const acts = [];
  // Where the reader is, counted in acts: 1.5 is half way from the second to the third. In every frame the engine asks the act that they
  // are at for its camera first, and only then the next one.
  let [along, heard] = [0, false];
  const hear = (place) => { if (!heard) along = place; heard = true; };
  let [last, over] = [0, null];

  const stage = {
    get along() { return along; },
    // The act whose things these are, whichever half of a ride the reader is on.
    get at() { return Math.round(along); },
    // Whether an act's names are up: while it is read, at the end of the ride to it and at the start of the ride on.
    reads: (number) => along > number - 0.2 && along < number + 0.12,
    // The clock and the camera, as the engine gave them to that act.
    time: 0, eye: null,
    // How close the reader stands to the town, said by the act: 1 is in the middle of it.
    near: 0,

    // Makes what the acts share, in a theme's colours: before they are made, and again when the theme is changed.
    dress(palette) {
      const tones = tonesOf(palette);
      const rig = makeRig(palette);
      const [town, pc, desk] = [buildTown(palette, tones), buildCase(palette, tones, rig, RESIDENTS), buildDesk(palette, tones, rig, models)];
      const computer = new THREE.Group();
      computer.add(pc.group, town.group);
      Object.assign(stage, { palette, tones, rig, town, pc, desk, computer, setTown: townState(town, tones) });
      stage.setTown();
    },

    act(number, parts) {
      const made = actOf(number, acts, parts);
      const { camera, ride, update } = made;
      made.camera = (held) => { hear(number); return camera(held); };
      made.ride = (k) => { hear(number + k); return ride(k); };
      made.update = (time, p, eye) => {
        if (stage.at === number) Object.assign(stage, { time, eye });
        update(time, p, eye);
      };
      return made;
    },

    // What the engine draws between the acts: the room, and whatever is no act's at the moment.
    between() {
      const { tones, rig, town, pc, desk, computer } = stage;
      const day = tones.day;
      const group = new THREE.Group();
      group.add(desk.room, desk.machines, desk.laptop, desk.router, computer);
      group.traverse((node) => { if (node.isMesh) node.userData.fadesBehindText = true; });
      const owners = [
        [desk.machines, () => (along < 1.5 ? 0 : -1)],
        // In the last act it comes after the reader, and is gone again before the end.
        [desk.laptop, () => (along < 1.5 ? 0 : along >= 2.5 && desk.laptopThere ? 3 : -1)],
        [desk.router, () => (along >= 2.5 ? 3 : -1)],
        [computer, () => (along < 1.5 ? 1 : along < 2.5 ? 2 : 3)]
      ];
      const handOver = () => {
        for (const [thing, owner] of owners) {
          const to = acts[owner()]?.inner ?? group;
          if (thing.parent !== to) to.add(thing);
        }
      };
      const houses = Object.entries(town.houses).map(([name, { w, high, front }]) => [name, new THREE.Box3(
        new THREE.Vector3(PC.at[0] + PLOTS[name] - w / 2, PC.ground, PC.at[2] - front), new THREE.Vector3(PC.at[0] + PLOTS[name] + w / 2, PC.ground + high, PC.at[2] + front)
      )]);
      const levels = [rig.uSky.value, rig.uBounce.value, rig.uKey.value].map((value) => ({ value, full: value.clone() }));
      const above = new THREE.Vector3(PC.at[0], PC.high + 6, PC.at[2] + 30);
      return {
        group,
        floor: -120,
        lay() {
          // The engine has just moved the sets to where it wants them. What is in them stays where it is in the world.
          for (const { group: set, inner } of acts) {
            set.updateMatrixWorld();
            inner.matrix.copy(set.matrixWorld).invert();
            inner.matrixWorldNeedsUpdate = true;
          }
          handOver();
          return [{ x: LAPTOP_AT[0].at[0], y: -0.02, z: 0, from: 0, u: 0, across: 2.2 }];
        },
        update() {
          heard = false;
          handOver();
          const { time, eye, near } = stage;
          const dt = Math.min(Math.max(time - last, 0), 0.1);
          last = time;
          desk.update(time, along, eye);
          town.update(time);
          pc.see(near);
          // A house that the pointer is over has all its lights on.
          over = near > 0.2 ? pointedAt(houses, eye) : null;
          for (const [name, { state }] of Object.entries(town.houses)) state.all += ((over === name ? 1 : 0) - state.all) * (1 - Math.exp(-dt * 5));
          // The room goes darker while the reader is with the town in the PC.
          const away = ease(clamp01((along - 0.45) / 0.45)) * (1 - ease(clamp01((along - 2.3) / 0.5)));
          for (const { value, full } of levels) value.copy(full).multiplyScalar(day ? 1 : lerp(1, 0.55, away));
          setLamp(rig, 5, above, 60, tones.sky, day ? 0.12 : 0.34);
        }
      };
    }
  };
  return stage;
}
