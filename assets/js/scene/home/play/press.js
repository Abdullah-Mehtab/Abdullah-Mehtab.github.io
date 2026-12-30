// ABOUTME: What Cassie presses with a paw: the lamp of a room or its switch on the wall, the radio on the store's highest shelf, the horns of the motorbike and the rickshaw, the headlamps of the car, and the bell at the courtyard's tree that puts everything back. A click does it when she stands before it and looks at it.
// ABOUTME: A room whose lamp is off is as dark as the sky and the other rooms leave it, and so is she in it: how far each is turned down is worked out here, picture by picture (follow).
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { BEDROOM, GARAGE, HALL, KITCHEN, STAIRS, STUDY, WORKSHOP } from "../plan.js";
import { wrap } from "../way.js";

// does: the word beside it. room: whose lamps it turns off and on; beams: whose headlamps; horn: what it sounds like; lever: the part of it that moves; bell: it rings, and everything goes back to its place.
const BUTTONS = [
  { does: "light", at: [-6.07, 4.09, -2.02], room: STUDY }, { does: "light", at: [6.72, 3.90, -3.46], room: BEDROOM }, { does: "light", at: [5.30, 0.94, -3.54], room: WORKSHOP }, { does: "light", at: [9.60, 0.92, -3.53], room: HALL },
  // In the courtyard it is the lantern on the tea crate; in kitchen and garage the lamps hang too high, and there is a switch on the wall.
  { does: "light", at: [0.74, 0.58, -1.15], room: STAIRS }, { does: "light", at: [-4.92, 1.26, -3.73], room: KITCHEN, lever: "leverKitchen" }, { does: "light", at: [-8.46, 1.25, -2.66], room: GARAGE, lever: "leverGarage" },
  { does: "put everything back", at: [-1.014, 0.563, -2.752], bell: true, lever: "leverBell" },
  { does: "headlights", at: [-10.30, 0.58, 1.06], beams: GARAGE }, { does: "headlights", at: [-11.50, 0.58, 1.06], beams: GARAGE },
  { does: "radio", at: [-3.71, 2.37, 15.96], radio: true }, { does: "horn", at: [-9.36, 0.93, 11.55], horn: "beep" }, { does: "horn", at: [-13.27, 0.97, 3.25], horn: "bulb" }
];
// How near she has to be, how far aside it may be of the way she looks, and how far over her feet, in metres and radians. DARK: what is left of a lamp that is off, its glow; TURNS: how quickly it goes out and comes on.
const [NEAR, ASIDE, LOWEST, HIGHEST] = [0.85, 1.1, -0.12, 0.62], DARK = 0.015, TURNS = 16;
// The bell as it sounds. How far a lever turns when it is switched off, how far the knob of the bell goes down, how fast both go, and for how long the knob stays down (radians, metres, a share a second, seconds).
const DING = { tones: [2093, 4192, 6280, 8372], rings: 1.1, knock: 0.05, loud: 0.5 }, [FLIPS, SINKS, MOVES, HELD] = [-0.98, 0.006, 22, 0.12], AXIS = new THREE.Vector3(1, 0, 0), turned = new THREE.Quaternion();

// parts: those of the house and of the city by name, for what moves; putsBack: what the bell does.
export function presser(sound, street, parts = {}, putsBack = () => {}) {
  const levers = BUTTONS.filter(({ lever }) => parts[lever]).map((one) => ({ one, mesh: parts[one.lever], ...parts[one.lever].userData, much: 0, held: 0, presses() { this.held = HELD; } })); const off = new Set(), dims = new Map(), dim = (key) => { if (!dims.has(key)) dims.set(key, 1); return dims.get(key); };
  function press({ at, room, beams, radio, horn, bell }) {
    if (bell) { sound.knock(DING, 0.9, new THREE.Vector3(...at)); levers.find(({ one }) => one.bell)?.presses(); putsBack(); return; }
    if (horn) { sound.honks(at, horn); return; }
    const key = radio ? "radio" : beams !== undefined ? `beams${beams}` : `room${room}`; if (!off.delete(key)) off.add(key); sound.clicks(at); if (radio) street.turns("radio", !off.has(key));
  }
  return {
    press, get off() { return off; }, buttons: BUTTONS,
    // The one she stands before, or null.
    near(me) { let best = null, least = Infinity; for (const one of BUTTONS) { const [x, y, z] = one.at, dx = x - me.at[0], dz = z - me.at[2], far = Math.hypot(dx, dz), up = y - me.at[1]; if (far > NEAR || up < LOWEST || up > HIGHEST || (one.beams !== undefined && dz > -0.1)) continue;          // a headlamp only from before the car
      const aside = Math.abs(wrap(Math.atan2(-dz, dx) - me.turn)); if (aside > ASIDE) continue; const cost = far + aside * 0.2; if (cost < least) { least = cost; best = one; } } return best; },
    // rooms: how far the page has turned up the lamps and screens of each room; shown: the same as the shaders have it.
    follow(rooms, shown, dt) {
      for (const { room, beams } of BUTTONS) for (const [key, r, part, axis] of [[`room${room}`, room, "lamp", "x"], [`beams${beams}`, beams, "screen", "y"]]) { if (r === undefined || dims.get(key) === undefined && !off.has(key)) continue; const goal = off.has(key) ? DARK : 1, now = dim(key) + (goal - dim(key)) * (1 - Math.exp(-dt * TURNS)); if (goal === 1 && now > 0.998) dims.delete(key); else dims.set(key, now); if (!done.has(key)) { done.add(key); rooms[r][part] *= now; shown[r][axis] *= now; } }
      done.clear();
      for (const l of levers) { const { one, mesh, home, rest } = l; l.held -= dt; const goal = one.bell ? Number(l.held > 0) : Number(off.has(`room${one.room}`)); if (l.much === goal) continue; l.much += (goal - l.much) * (1 - Math.exp(-dt * MOVES)); if (Math.abs(goal - l.much) < 0.004) l.much = goal; if (one.bell) mesh.position.copy(home).setY(home.y - SINKS * l.much); else mesh.quaternion.copy(rest).multiply(turned.setFromAxisAngle(AXIS, FLIPS * l.much)); }
    },
    // Everything as it was at first.
    tidy() { off.clear(); street.turns("radio", true); }
  };
}
const done = new Set();          // two headlamps have one switch
