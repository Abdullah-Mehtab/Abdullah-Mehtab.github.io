// ABOUTME: The engine that takes the finished train away: a small yard shunter, its bonnet leading and its cab next to the wagons.
// ABOUTME: Its side rods turn with the ground it covers, its cab is lit, and its headlamp lights the rails in front of it.
import { THREE, assembled, clamp01, motes, painted, seeded } from "../kit.js";
import { GAUGE, RAIL_TOP, box, carriedLamp } from "./yard.js";
import { couplings, hub, roof, wagonTones, wheel } from "./wagons.js";

// Over its buffers, and half the distance between the axles it is seated by.
export const ENGINE_LENGTH = 18;
const HALF_BASE = 4.3;
const FRAME = ENGINE_LENGTH - 2;
const DECK = 3.9;
const WHEEL = 1.75;
const CRANK = 0.85;
// The bonnet leads, so the front of the engine is at the end of it. x runs from the front to the back, as on a wagon.
const BONNET = { from: -7.5, to: 2.4, tall: 4.1, deep: 4.3 };
const CAB = { from: 2.4, to: 7.6, tall: 6, deep: 5.9 };
const middleOf = ({ from, to }) => (from + to) / 2;
const longOf = ({ from, to }) => to - from;

const BEAM_AHEAD = { long: 54, wide: 26 };

export function shunter(palette, accent) {
  const m = wagonTones(palette);
  const pale = palette.lightRoom;
  const node = new THREE.Group();
  const [bonnet, cab] = [middleOf(BONNET), middleOf(CAB)];

  const louvres = [-1, 1].flatMap((side) => Array.from({ length: 5 }, (_, i) => (
    { shape: box(1.5, 2.5, 0.1), at: [BONNET.from + 1.35 + i * 1.8, DECK + 1.95, (side * BONNET.deep) / 2 + side * 0.03], tone: m.under, edge: 0.55 }
  )));
  const body = assembled([
    { shape: box(FRAME, 1.1, 5.2), at: [0, 3.1, 0], tone: m.under, edge: 0.6 },
    { shape: box(FRAME, 0.3, 6.2), at: [0, DECK - 0.15, 0], tone: m.steel, edge: 0.6 },
    { shape: box(longOf(BONNET), BONNET.tall, BONNET.deep), at: [bonnet, DECK + BONNET.tall / 2, 0], tone: m.body, edge: 0.9 },
    { shape: roof(longOf(BONNET), BONNET.deep, 0.75, 0.1), at: [bonnet, DECK + BONNET.tall, 0], tone: m.roof, edge: 0.7 },
    { shape: box(longOf(CAB), CAB.tall, CAB.deep), at: [cab, DECK + CAB.tall / 2, 0], tone: m.body, edge: 0.9 },
    { shape: roof(longOf(CAB) + 0.7, CAB.deep + 0.5, 0.95, 0.18), at: [cab, DECK + CAB.tall, 0], tone: m.roof, edge: 0.8 },
    ...louvres,
    // The grille at the front, and the exhaust.
    { shape: box(0.12, 2.9, 3.1), at: [BONNET.from - 0.05, DECK + 2, 0], tone: m.dark, edge: 0.7 },
    ...[-1, 0, 1].map((i) => ({ shape: box(0.16, 2.9, 0.12), at: [BONNET.from - 0.12, DECK + 2, i * 0.78], tone: m.steel, edge: 0 })),
    { shape: hub(0.42), at: [-0.4, DECK + BONNET.tall + 1.1, 0], turn: [Math.PI / 2, 0, 0], tone: m.dark, edge: 0.5 },
    { shape: box(0.7, 1.2, 0.7), at: [-0.4, DECK + BONNET.tall + 0.95, 0], tone: m.dark, edge: 0.6 },
    // Steps up to the cab, and a rail along the deck.
    ...[-1, 1].flatMap((side) => [
      { shape: box(1.5, 0.16, 0.8), at: [6.6, 1.9, side * 3], tone: m.steel, edge: 0.5 },
      { shape: box(9.6, 0.14, 0.14), at: [-2.6, DECK + 1.9, side * 2.95], tone: m.steel, edge: 0 },
      ...[-7.2, -4, -0.8, 2].map((x) => ({ shape: box(0.14, 1.9, 0.14), at: [x, DECK + 0.95, side * 2.95], tone: m.steel, edge: 0 }))
    ]),
    // The beam across each end, striped, with the buffers on it.
    ...[-1, 1].flatMap((end) => [
      { shape: box(0.4, 1.7, 6.3), at: [end * (FRAME / 2 - 0.1), 3, 0], tone: m.dark, edge: 0.8 },
      ...[-2.4, -0.8, 0.8, 2.4].map((z) => ({ shape: box(0.44, 1.7, 0.8), at: [end * (FRAME / 2 - 0.1), 3, z], tone: pale ? new THREE.Color(0xffffff) : m.pale, edge: 0 })),
      ...couplings((end * FRAME) / 2, end, m)
    ]),
    ...[-HALF_BASE, 0, HALF_BASE].flatMap((x) => [-1, 1].flatMap((side) => [
      { shape: wheel(WHEEL), at: [x, RAIL_TOP + WHEEL, (side * GAUGE) / 2], tone: m.steel, edge: 0.8 },
      { shape: hub(0.5), at: [x, RAIL_TOP + WHEEL, side * 2.05], tone: m.dark, edge: 0.4 }
    ]))
  ], m.line, 0.85);
  body.userData.wagon = "engine";
  body.userData.tall = 0;
  node.add(body);

  // One rod a side, joining its three wheels. They are a quarter turn apart, as on any engine that has to start from rest.
  const rods = [1, -1].map((side) => {
    const rod = assembled([
      { shape: box(HALF_BASE * 2 + 1, 0.5, 0.26), at: [0, 0, 0], tone: m.pale, edge: 0.7 },
      ...[-HALF_BASE, 0, HALF_BASE].map((x) => ({ shape: hub(0.42), at: [x, 0, 0], tone: m.steel, edge: 0.6 }))
    ], m.line, 0.8);
    rod.userData.tall = 0;
    node.add(rod);
    return { rod, side, ahead: side > 0 ? 0.6 : 0.6 + Math.PI / 2 };
  });

  // What gives light: the cab's windows, on both sides and over the bonnet, and the headlamp.
  const warm = accent.clone().lerp(new THREE.Color(0xffffff), pale ? 0.1 : 0.55);
  const glass = pale ? m.inked(0.8) : warm;
  const windows = assembled([
    ...[-1, 1].flatMap((side) => [-1.25, 1.25].map((x) => ({ shape: box(1.75, 1.9, 0.06), at: [cab + x, DECK + 4.15, side * (CAB.deep / 2 + 0.04)], tone: glass, edge: 0 }))),
    ...[-1, 1].map((z) => ({ shape: box(0.06, 1, 1.9), at: [CAB.from - 0.04, DECK + 5.2, z * 1.45], tone: glass, edge: 0 }))
  ], m.line, 0.8);
  windows.userData.emits = true;
  windows.userData.tall = 0;
  node.add(windows);
  const headlamp = carriedLamp(warm, 5.4, palette);
  headlamp.position.set(BONNET.from - 0.4, DECK + BONNET.tall + 0.35, 0);
  node.add(headlamp);

  // The headlamp's light on the rails. By day there is none to see.
  let ahead = null;
  if (!pale) {
    const { long, wide } = BEAM_AHEAD;
    ahead = new THREE.Mesh(new THREE.PlaneGeometry(long, wide).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
      color: warm, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      map: painted(256, 128, (g, w, h) => {
        for (let x = 0; x < w; x++) {
          // From the engine, at the picture's right, out to the left.
          const out = 1 - x / (w - 1);
          const half = 9 + out * 52;
          const strength = 0.75 * (1 - out) ** 1.7 * clamp01(out * 14);
          const across = g.createLinearGradient(0, h / 2 - half, 0, h / 2 + half);
          for (const [k, share] of [[0, 0], [0.3, 0.4], [0.5, 1], [0.7, 0.4], [1, 0]]) across.addColorStop(k, `rgba(255, 255, 255, ${strength * share})`);
          g.fillStyle = across;
          g.fillRect(x, h / 2 - half, 1, half * 2);
        }
      })
    }));
    ahead.position.set(-FRAME / 2 - long / 2, RAIL_TOP + 0.12, 0);
    ahead.renderOrder = -0.3;
    Object.assign(ahead.userData, { ambient: true, emits: true });
    node.add(ahead);
  }

  // A little exhaust, going up all the time and more of it when the engine pulls. It rises with the clock, and with the ground covered.
  // Rejected: a faster clock while it pulls, which shifts every puff at once, and further the longer the page has been open.
  const PUFFS = 9;
  const RISES = 9;
  const GROUND_A_RISE = 60;
  const smoke = motes(new Array(PUFFS * 3).fill(0), pale ? m.inked(0.45) : palette.ink, 5.5, 0);
  smoke.material.blending = THREE.NormalBlending;
  smoke.userData.emits = true;
  smoke.frustumCulled = false;
  node.add(smoke);
  const random = seeded(23);
  const drifts = Array.from({ length: PUFFS }, () => [random() - 0.5, random() - 0.5]);

  const engine = {
    node,
    half: HALF_BASE,
    long: FRAME,
    // `gone` is how far it has come, in units of the ground; `pull` how hard it is working, from 0 to 1.
    run(time, gone, pull) {
      for (const { rod, side, ahead: lead } of rods) {
        const turned = gone / WHEEL + lead;
        rod.position.set(-Math.cos(turned) * CRANK, RAIL_TOP + WHEEL + Math.sin(turned) * CRANK, side * 2.42);
      }
      const at = smoke.geometry.attributes.position;
      drifts.forEach(([x, z], i) => {
        const up = (time * 0.16 + gone / GROUND_A_RISE + i / PUFFS) % 1;
        at.setXYZ(i, -0.4 + x * up * 3 + up * up * (1.5 + 5 * pull), DECK + BONNET.tall + 1.9 + up * RISES, z * up * 3);
      });
      at.needsUpdate = true;
      smoke.material.opacity = (pale ? 0.16 : 0.1) + 0.1 * pull;
    },
    // How much light there is where it stands.
    shine(k) { for (const part of [body, ...rods.map(({ rod }) => rod)]) part.material.color.setScalar(k); }
  };
  engine.run(0, 0, 0);
  return engine;
}
