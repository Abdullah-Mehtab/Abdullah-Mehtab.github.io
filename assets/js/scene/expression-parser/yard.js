// ABOUTME: The railway yard this film is set in: its ground, track, lamps and signals, and the one line that runs through every act.
// ABOUTME: Night on the dark themes, with light only where a lamp stands; day on the pale ones.
//
// The film is a railway yard (owner's choice, 2026-10-29). Dijkstra named his 1961 expression parser the shunting yard algorithm after
// one; that algorithm is not this program's, so the yard pictures this program's stack, which it prints as its table, not Dijkstra's
// method. One train goes through all four yards and the reader rides beside it from each to the next (owner's choice, 2026-12-23).
import { THREE, addToShader, assembled, clamp01, ease, glow, lerp, motes, painted, seeded } from "../kit.js";
import { materials, readyPicture } from "../materials.js";

export const MONO = "'IBM Plex Mono', Consolas, monospace";

export const GAUGE = 3.4;
const SLEEPER_TOP = 0.75;
export const RAIL_TOP = 1.4;

// --- which way things run ---

// Every train in the film runs the same way, to the reader's left and away, so its letters read in order wherever it stands. This is that
// way, and what lies to its right; `at` is the place so far along it and so far to the right of it, and `over` the same with a height.
const TURN = 0.98;
const HEAD = [-Math.cos(TURN), -Math.sin(TURN)];
const RIGHT = [-HEAD[1], HEAD[0]];
export const at = (along, across = 0) => [HEAD[0] * along + RIGHT[0] * across, HEAD[1] * along + RIGHT[1] * across];
export const over = (along, across, height) => { const [x, z] = at(along, across); return new THREE.Vector3(x, height, z); };
// Which way something beside the line leans over it: from beyond the line, back toward the reader, or from the reader's side.
export const BEYOND = Math.atan2(RIGHT[1], -RIGHT[0]);
export const NEARER = Math.atan2(-RIGHT[1], RIGHT[0]);

// --- the ways a wagon can take ---

// Points on the ground, measured along.
function measured(spots) {
  const run = [0];
  for (let i = 1; i < spots.length; i++) run.push(run[i - 1] + spots[i].distanceTo(spots[i - 1]));
  return {
    spots,
    length: run[run.length - 1],
    on(s, out) {
      let low = 1;
      let high = run.length - 1;
      while (low < high) {
        const middle = (low + high) >> 1;
        if (run[middle] < s) low = middle + 1; else high = middle;
      }
      // Past either end it goes on in a straight line, so a wagon standing over the end still has a place for its axle.
      return out.lerpVectors(spots[low - 1], spots[low], (s - run[low - 1]) / (run[low] - run[low - 1]));
    }
  };
}
export const ways = (points) => measured(points.map(([x, z]) => new THREE.Vector3(x, 0, z)));

// A stretch of the line itself, from one place along it to another.
export function straight(from, to, across = 0) {
  const points = [];
  const steps = Math.ceil(Math.abs(to - from) / 4);
  for (let i = 0; i <= steps; i++) points.push(at(lerp(from, to, i / steps), across));
  return ways(points);
}

// A road beside the line, `across` how far off it lies. Where `leaves` or `joins` says so it swings in from another road or over to one, the
// way a set of points takes it: [from, to, other], from and to along the line, and the line itself with no other named. It swings to where
// the other road is at each place and not to a distance, so it ends on that road and runs the way that one runs there, even where the other
// has begun to swing off itself. One that ended beside it showed a square end. `from` and `to` are for an end that meets no other road.
export function road(across, { leaves, joins, from = leaves[0], to = joins[1] }) {
  const swung = (s, away, there, other) => lerp(across, other ? other.across(s) : 0, ease(clamp01((s - away) / (there - away))));
  const lies = (s) => {
    if (joins && s > joins[0]) return swung(s, joins[0], joins[1], joins[2]);
    if (leaves && s < leaves[1]) return swung(s, leaves[1], leaves[0], leaves[2]);
    return across;
  };
  const points = [];
  const steps = Math.ceil((to - from) / 3);
  for (let i = 0; i <= steps; i++) {
    const s = lerp(from, to, i / steps);
    points.push(at(s, lies(s)));
  }
  return { ...ways(points), across: lies };
}

// --- the light in the yard ---

const POST = 23;
// How far a lamp's neck carries it from its post.
const NECK = 3.2;
const lampFoot = ([x, z, turn = 0]) => [x + Math.cos(turn) * NECK, z - Math.sin(turn) * NECK];

// How much light there is at a place on the ground: little between the lamps, most under one. What stands or runs there is brightened by
// it, so a wagon brightens as it comes under a lamp and sinks back as it leaves. By day it is the same everywhere.
const BETWEEN_LAMPS = 0.46;
const UNDER_LAMP = 1.5;
const LAMP_SPREAD = 25;
export function lightFrom(lamps, palette) {
  if (palette.lightRoom) return () => 1;
  const feet = lamps.map(lampFoot);
  return (x, z) => {
    let sum = BETWEEN_LAMPS;
    for (const [lx, lz] of feet) {
      const near = 1 + ((x - lx) ** 2 + (z - lz) ** 2) / LAMP_SPREAD ** 2;
      sum += UNDER_LAMP / (near * near);
    }
    return Math.min(1.9, sum);
  };
}

// Makes a shape the first time it is asked for by its name, and hands the same one back after that.
export const once = (() => {
  const made = new Map();
  return (key, make) => { if (!made.has(key)) made.set(key, make()); return made.get(key); };
})();
export const box = (w, h, d) => once(`${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));

// The picture of the shade a thing leaves on the ground it stands on, `wide` by `tall` dots: dark in the middle, and fading over the last
// `across` dots at either side and the last `along` at either end. For what moves, or is not always there: the floor is painted once.
//
// A picture that does not say which colours it is in is taken by the engine for painted lettering, which on a pale theme is left out of the
// fog (settlePaintedType in engine.js). So a picture for the ground says so: a far-off wagon went pale over a shadow still black.
export const shade = (wide, tall, [across, along], blur, palette) => readyPicture(painted(wide, tall, (g, w, h) => {
  g.fillStyle = "#000";
  g.shadowColor = `rgba(0, 0, 0, ${palette.lightRoom ? 0.5 : 0.95})`;
  g.shadowBlur = blur;
  g.shadowOffsetX = w * 2;
  for (let twice = 0; twice < 2; twice++) g.fillRect(across - w * 2, along, w - across * 2, h - along * 2);
}));

const BEAM_WIDE = 30;
const POOL = 62;
// What a lamp throws, on one picture: its beam seen from the front, and the pool where the beam lands.
const thrown = () => painted(512, 256, (g) => {
  for (let y = 0; y < 256; y++) {
    const down = y / 255;
    const half = 5 + down * 118;
    const strength = 0.5 * (1 - down) ** 1.35 + 0.05 * (1 - down);
    const across = g.createLinearGradient(128 - half, 0, 128 + half, 0);
    for (const [k, share] of [[0, 0], [0.25, 0.32], [0.5, 1], [0.75, 0.32], [1, 0]]) across.addColorStop(k, `rgba(255, 255, 255, ${strength * share})`);
    g.fillStyle = across;
    g.fillRect(128 - half, y, half * 2, 1);
  }
  const pool = g.createRadialGradient(384, 128, 0, 384, 128, 126);
  for (const [k, share] of [[0, 1], [0.16, 0.72], [0.42, 0.26], [0.72, 0.06], [1, 0]]) pool.addColorStop(k, `rgba(255, 255, 255, ${share})`);
  g.fillStyle = pool;
  g.fillRect(256, 0, 256, 256);
});

// Yard lamps: posts with a bent neck, what each throws, and the light itself. `spots` are [x, z, turn]; turn is which way the neck leans.
// `burn` turns them down together, to nothing, and `stand` puts them somewhere else.
export function yardLamps(spots, palette, accent, tall = POST) {
  const m = materials(palette);
  const group = new THREE.Group();
  group.userData.ambient = true;
  const postsAt = (places) => assembled(places.flatMap(([x, z, turn = 0]) => {
    const [cx, cz] = [Math.cos(turn), -Math.sin(turn)];
    return [
      { shape: once(`post ${tall}`, () => new THREE.CylinderGeometry(0.2, 0.34, tall, 8)), at: [x, tall / 2, z], tone: m.metal, edge: 0 },
      { shape: once("post foot", () => new THREE.CylinderGeometry(0.55, 0.6, 1.6, 8)), at: [x, 0.8, z], tone: m.metal, edge: 0.3 },
      { shape: box(NECK, 0.26, 0.26), at: [x + (cx * NECK) / 2, tall, z + (cz * NECK) / 2], turn: [0, turn, 0], tone: m.metal, edge: 0 },
      { shape: once("lamp shade", () => new THREE.CylinderGeometry(0.35, 1.35, 0.85, 12)), at: [x + cx * NECK, tall - 0.5, z + cz * NECK], tone: m.metal, edge: 0.45 }
    ];
  }), m.line, 0.7);
  const posts = postsAt(spots);
  posts.userData.tall = 0;
  group.add(posts);

  const warm = accent.clone().lerp(new THREE.Color(0xffffff), 0.5);
  // One flat sheet for every lamp, cut from the picture of what a lamp throws, `left` of the way across it.
  const sheetsAt = (shape, left, height) => {
    const { position, uv } = shape.toNonIndexed().attributes;
    return (feet) => {
      const at = [];
      const from = [];
      for (const [x, z] of feet) {
        for (let v = 0; v < position.count; v++) {
          at.push(x + position.getX(v), height + position.getY(v), z + position.getZ(v));
          from.push(left + uv.getX(v) * 0.5, uv.getY(v));
        }
      }
      return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setAttribute("uv", new THREE.Float32BufferAttribute(from, 2));
    };
  };
  // By day a lamp is a post.
  const giving = [];
  if (!palette.lightRoom) {
    const picture = thrown();
    const look = () => new THREE.MeshBasicMaterial({ map: picture, color: warm, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const beam = tall - 0.6;
    const poolsAt = sheetsAt(new THREE.PlaneGeometry(POOL, POOL).rotateX(-Math.PI / 2), 0.5, 0.07);
    // A beam is a flat sheet facing the reader. No camera in the film looks more than half a radian off straight down the yard, and from there
    // it is still nine tenths as wide, so it never has to turn.
    const beamsAt = sheetsAt(new THREE.PlaneGeometry(BEAM_WIDE, beam), 0, beam / 2);
    const lightsAt = (feet) => new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(feet.flatMap(([x, z]) => [x, tall - 1.1, z]), 3));
    const feet = spots.map(lampFoot);
    const pools = new THREE.Mesh(poolsAt(feet), look());
    pools.renderOrder = -0.8;
    const beams = new THREE.Mesh(beamsAt(feet), look());
    beams.renderOrder = 3;
    const lights = motes(feet.flat(), warm.clone().lerp(new THREE.Color(0xffffff), 0.35), 11, 1);
    lights.geometry = lightsAt(feet);
    giving.push([pools, poolsAt, 0.36], [beams, beamsAt, 0.5], [lights, lightsAt, 1]);
  }
  for (const [part] of giving) {
    // They give light, so the drawing's own light is not laid over them.
    part.userData.emits = true;
    group.add(part);
  }
  const burn = (k) => {
    for (const [part, , strength] of giving) {
      part.material.opacity = strength * k;
      part.visible = k > 0.01;
    }
  };
  burn(1);
  const reshape = (part, geometry) => {
    part.geometry.dispose();
    part.geometry = geometry;
  };
  return {
    group,
    burn,
    stand(places) {
      const moved = postsAt(places);
      reshape(posts, moved.geometry);
      reshape(posts.children[0], moved.children[0].geometry);
      for (const [part, shapeAt] of giving) reshape(part, shapeAt(places.map(lampFoot)));
    }
  };
}

// What can be seen of a lamp that a train carries, `size` across. By day it is no wider than its glass, and mixed in: a wide one reads as a
// stain on the wagon, and light added to a white yard cannot be seen.
export function carriedLamp(colour, size, palette) {
  const lamp = glow(colour, palette.lightRoom ? size * 0.43 : size, 0.95);
  if (palette.lightRoom) lamp.material.blending = THREE.NormalBlending;
  lamp.userData.ambient = true;
  return lamp;
}

// --- the ground ---

// What a yard's floor is painted with, for the station's `ground`: gravel, darker by night so the lamps have something to light, and the
// worn shade every road lies in.
export function yardGround(reach, roads, palette, seed = 31) {
  const pale = palette.lightRoom;
  return {
    reach,
    // By day the ground is as bright as the air, so it goes on behind the page's words without an edge.
    bright: pale ? 1.55 : 1,
    paint(g, to, dots, [w, h]) {
      const random = seeded(seed);
      // By night it goes down into the dark, so the lamps have something to light.
      if (!pale) {
        g.fillStyle = "rgba(0, 0, 0, 0.42)";
        g.fillRect(0, 0, w, h);
      }
      // Broad patches first, so no part of it is one flat tone, then the gravel.
      for (let i = 0; i < 90; i++) {
        const [x, y, r] = [random() * w, random() * h, (8 + random() * 26) * dots];
        const patch = g.createRadialGradient(x, y, 0, x, y, r);
        const tone = random() < 0.5 ? "255, 255, 255" : "0, 0, 0";
        patch.addColorStop(0, `rgba(${tone}, ${pale ? 0.035 : 0.05})`);
        patch.addColorStop(1, `rgba(${tone}, 0)`);
        g.fillStyle = patch;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < w * h * 0.03; i++) {
        g.fillStyle = random() < 0.5 ? `rgba(255, 255, 255, ${pale ? 0.16 : 0.03})` : `rgba(0, 0, 0, ${pale ? 0.05 : 0.14})`;
        const size = 0.8 + random() * 1.3;
        g.fillRect(random() * w, random() * h, size, size);
      }
      const spot = new THREE.Vector3();
      for (const [wide, strength, blur] of [[15, pale ? 0.05 : 0.16, 5], [10.4, pale ? 0.1 : 0.34, 1.6]]) {
        g.strokeStyle = "#000";
        g.shadowColor = `rgba(0, 0, 0, ${strength})`;
        g.shadowBlur = blur * dots;
        g.shadowOffsetX = w * 2;
        g.lineWidth = wide * dots;
        for (const line of roads) {
          g.beginPath();
          for (let s = 0; s <= line.length; s += 3) {
            const { x, z } = line.on(s, spot);
            // Thrown a little away from the light, as the shadows are.
            const [px, py] = to(x - 0.5, z - 0.7);
            g[s ? "lineTo" : "moveTo"](px - w * 2, py);
          }
          g.stroke();
        }
      }
      g.shadowColor = "transparent";
    }
  };
}

// --- the track ---

const ahead = new THREE.Vector3();
const behind = new THREE.Vector3();
const here = new THREE.Vector3();

// Where a way is at s, and the two directions there: along it, and to its right.
function frameAt(line, s) {
  line.on(s + 0.5, ahead);
  line.on(s - 0.5, behind);
  line.on(s, here);
  const [tx, tz] = [ahead.x - behind.x, ahead.z - behind.z];
  const n = Math.hypot(tx, tz) || 1;
  return { x: here.x, z: here.z, rx: -tz / n, rz: tx / n, tx: tx / n, tz: tz / n };
}

// How much lower a road lies than the one over it: enough to be told apart from across a yard, and too little to see.
const LOWER = 0.06;

const poured = () => ({ at: [], colour: [] });
const pouredShape = ({ at, colour }) => new THREE.BufferGeometry()
  .setAttribute("position", new THREE.Float32BufferAttribute(at, 3))
  .setAttribute("color", new THREE.Float32BufferAttribute(colour, 3));

// Ballast, sleepers and two rails along a way, poured into one buffer. `light` is how bright the ground is at a place, and `under` is how
// many roads it lies under. `used` is whether trains run on it: wheels keep the top of a rail bright, and one that nothing runs on goes dull.
function pourTrack(into, line, palette, { light, under = 0, seed = 5, used = true }) {
  const m = materials(palette);
  const pale = palette.lightRoom;
  const random = seeded(seed);
  // Greyer than the wagons, so the road stays under them.
  const grey = (amount) => palette.face.clone().offsetHSL(0, -0.22, amount);
  const stone = pale ? grey(-0.09) : grey(0.006);
  const sleeper = pale ? m.inked(0.5) : grey(0.065);
  const steel = pale ? m.inked(0.46) : grey(0.09);
  const shine = !used ? steel : pale ? m.inked(0.74) : palette.ink.clone().lerp(palette.face, 0.35);
  const put = (p, c, k) => { into.at.push(p[0], p[1] - under * LOWER, p[2]); into.colour.push(c.r * k, c.g * k, c.b * k); };
  const rail = (side) => ({
    shape: [[-0.24, SLEEPER_TOP], [-0.24, RAIL_TOP], [0.24, RAIL_TOP], [0.24, SLEEPER_TOP]].map(([a, h]) => [a + (side * GAUGE) / 2, h]),
    tones: [steel, shine, steel], uneven: 0
  });
  const profiles = [
    { shape: [[-5, 0], [-3.9, 0.5], [3.9, 0.5], [5, 0]], tones: [stone, stone, stone], uneven: 0.022 },
    rail(-1), rail(1)
  ];
  const place = (f, [across, up]) => [f.x + f.rx * across, up, f.z + f.rz * across];
  const steps = Math.max(1, Math.round(line.length / 2.4));
  let last = frameAt(line, 0);
  let litLast = light(last.x, last.z);
  for (let i = 1; i <= steps; i++) {
    const next = frameAt(line, (line.length * i) / steps);
    const lit = light(next.x, next.z);
    for (const { shape, tones, uneven } of profiles) {
      const shade = uneven ? (random() - 0.5) * uneven : 0;
      for (let k = 0; k < 3; k++) {
        const tone = shade ? tones[k].clone().offsetHSL(0, 0, shade) : tones[k];
        const [a, b, c, d] = [place(last, shape[k]), place(last, shape[k + 1]), place(next, shape[k + 1]), place(next, shape[k])];
        for (const [p, bright] of [[a, litLast], [b, litLast], [c, lit], [a, litLast], [c, lit], [d, lit]]) put(p, tone, bright);
      }
    }
    last = next;
    litLast = lit;
  }
  const slot = new THREE.Object3D();
  const point = new THREE.Vector3();
  const plank = once("sleeper", () => new THREE.BoxGeometry(1.15, 0.4, 7).toNonIndexed()).attributes.position;
  for (let s = 1.2; s < line.length; s += 2.55) {
    const f = frameAt(line, s);
    slot.position.set(f.x, SLEEPER_TOP - 0.2, f.z);
    slot.rotation.set(0, Math.atan2(-f.tz, f.tx) + (random() - 0.5) * 0.03, 0);
    slot.updateMatrix();
    const tone = sleeper.clone().offsetHSL(0, 0, (random() - 0.5) * 0.018);
    const lit = light(f.x, f.z);
    for (let v = 0; v < plank.count; v++) {
      if (v >= 18 && v < 24) continue; // the underside
      point.fromBufferAttribute(plank, v).applyMatrix4(slot.matrix);
      put([point.x, point.y, point.z], tone, lit);
    }
  }
}

// Where every wagon in the film stands, in the world: x, z, how far its ends are from its middle, and how whole it is drawn, from 0 to 1.
const WAGONS_MOST = 32;
const wagonsStand = { value: Array.from({ length: WAGONS_MOST }, () => new THREE.Vector4()) };
// How far past a wagon's ends what lies under it goes on, fading out, before it takes the page's fade as everything else does.
const GOES_ON = 16;

// What lies on the ground fades behind the page's words, and a wagon does not once the reader is beside it. One that stood near them was a
// wagon on bare ground. So a road, and a wagon's shadow, is drawn as whole under a wagon as the wagon is.
export function wholeUnderWagons(material) {
  material.userData.behindText = { value: 1, per: "awayFromWagons()" };
  addToShader(material, "wholeUnderWagons", (shader) => {
    shader.uniforms.uWagonsStand = wagonsStand;
    shader.vertexShader = "varying vec2 vLiesAt;\n" + shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
  vec4 liesAt = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    liesAt = instanceMatrix * liesAt;
  #endif
  vLiesAt = (modelMatrix * liesAt).xz;`);
    shader.fragmentShader = `uniform vec4 uWagonsStand[${WAGONS_MOST}];
varying vec2 vLiesAt;
float awayFromWagons() {
  float whole = 0.0;
  for (int i = 0; i < ${WAGONS_MOST}; i++) {
    vec4 wagon = uWagonsStand[i];
    if (wagon.w <= 0.0) break;
    whole = max(whole, wagon.w * (1.0 - smoothstep(0.0, ${GOES_ON.toFixed(1)}, distance(vLiesAt, wagon.xy) - wagon.z)));
  }
  return 1.0 - whole;
}
` + shader.fragmentShader;
  });
  return material;
}

// It blends, though it is solid, because the page's words may lie over it: a track that fades out behind them has to leave the ground it
// lies on, and a solid one would leave a strip of the room's colour. The mark says where one of its rails is, for the check that follows a
// rail from yard to yard; `track` adds the roads that are in it, for the one that looks at where each of them ends.
function trackModel(shape) {
  const mesh = new THREE.Mesh(shape, wholeUnderWagons(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true })));
  mesh.renderOrder = -0.6;
  mesh.userData.road = { beside: GAUGE / 2, above: RAIL_TOP };
  return mesh;
}

// Several roads as one model. Trains run on the first `used` of them. Where two run together the one named first is on top: at one height
// their sleepers show through each other, and flicker as the reader goes by. `under` is how many roads of another model lie over these.
export function track(lines, palette, light, { used = lines.length, under = 0 } = {}) {
  const into = poured();
  lines.forEach((line, i) => pourTrack(into, line, palette, { light, seed: 5 + i, under: under + i, used: i < used }));
  const mesh = trackModel(pouredShape(into));
  mesh.userData.ambient = true;
  mesh.userData.road.lines = lines;
  return mesh;
}

// Lights that run along a road one behind another: what moves in a yard while the reader does not, and which way a train may go. Each is a
// pool of light on the rails, `wide` across, so a wagon stands over it and never in front of it. `apart` is how far one is from the next,
// and `most` how many there can be at once.
const RUNS = 30; // units of the road a second
// The stretch over which one comes up, and goes.
const COMES_UP = 11;
export function railLights(palette, accent, { most, apart = 62, wide = 13 }) {
  const soft = readyPicture(painted(64, 64, (g) => {
    const spread = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [k, share] of [[0, 1], [0.12, 0.72], [0.38, 0.24], [0.7, 0.05], [1, 0]]) spread.addColorStop(k, `rgba(255, 255, 255, ${share})`);
    g.fillStyle = spread;
    g.fillRect(0, 0, 64, 64);
  }));
  const pale = palette.lightRoom;
  // By day there is no light to spread, and a wide one reads as a stain on the ballast.
  const across = pale ? wide * 0.62 : wide;
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(across, across).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
    map: soft, color: pale ? accent : accent.clone().lerp(new THREE.Color(0xffffff), 0.35), transparent: true, opacity: pale ? 0.85 : 0.75, depthWrite: false,
    blending: pale ? THREE.NormalBlending : THREE.AdditiveBlending
  }), most);
  mesh.renderOrder = -0.35;
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { ambient: true, emits: true });
  const slot = new THREE.Object3D();
  return {
    mesh,
    // Each of `roads` is { line, from, to, strength }: the stretch of a way they run over, and how much of them there is, from 0 to 1. With
    // the clock held there are none.
    run(time, roads) {
      let count = 0;
      for (const { line, from, to, strength = 1 } of time > 0 ? roads : []) {
        for (let s = from + ((time * RUNS) % apart); s < to && count < most; s += apart) {
          const size = strength * clamp01((s - from) / COMES_UP) * clamp01((to - s) / COMES_UP);
          if (size < 0.02) continue;
          line.on(s, slot.position);
          slot.position.y = RAIL_TOP + 0.12;
          slot.scale.set(size, 1, size);
          slot.updateMatrix();
          mesh.setMatrixAt(count++, slot.matrix);
        }
      }
      mesh.count = count;
      mesh.visible = count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

// --- signals ---

// A post with an arm. The arm level means stop; raised, the way is clear. Position and not colour carries it, so the set keeps its one
// accent. `at` is [x, z, turn], turn as a lamp's is: which way the arm reaches.
export function semaphore([x, z, turn], palette, accent) {
  const m = materials(palette);
  const node = new THREE.Group();
  node.position.set(x, 0, z);
  node.rotation.y = turn;
  const post = assembled([
    { shape: once("signal foot", () => new THREE.CylinderGeometry(0.9, 1, 0.9, 8)), at: [0, 0.45, 0], tone: m.metal, edge: 0.4 },
    { shape: once("signal post", () => new THREE.CylinderGeometry(0.24, 0.42, 17, 8)), at: [0, 8.5, 0], tone: m.metal, edge: 0 },
    { shape: once("finial", () => new THREE.ConeGeometry(0.5, 1.5, 8)), at: [0, 17.7, 0], tone: m.metal, edge: 0.5 },
    ...[-0.55, 0.55].map((side) => ({ shape: box(0.1, 13, 0.1), at: [side, 7, -0.65], tone: m.metal, edge: 0 })),
    ...Array.from({ length: 11 }, (_, i) => ({ shape: box(1.1, 0.1, 0.1), at: [0, 1.4 + i * 1.15, -0.65], tone: m.metal, edge: 0 }))
  ], m.line, 0.7);
  post.userData.tall = 9;
  node.add(post);
  const pivot = new THREE.Group();
  pivot.position.set(0, 15.4, 0.5);
  node.add(pivot);
  const blade = palette.lightRoom ? accent.clone() : accent.clone().multiplyScalar(0.62);
  const stripe = palette.lightRoom ? new THREE.Color(0xffffff) : palette.ink;
  pivot.add(assembled([
    { shape: box(6.6, 1.35, 0.22), at: [3.1, 0, 0], tone: blade, edge: 0.7 },
    // The stripe stands off the arm by enough to be told from it across a yard.
    { shape: box(0.75, 1.45, 0.42), at: [5.1, 0, 0], tone: stripe, edge: 0 },
    { shape: once("spectacle", () => new THREE.CylinderGeometry(0.72, 0.72, 0.24, 12).rotateX(Math.PI / 2)), at: [-0.75, -0.2, 0], tone: m.dark, edge: 0.7 }
  ], m.line, 0.8));
  return {
    node,
    // 0 is stop, 1 is clear.
    set(clear) { pivot.rotation.z = clear * 0.78; }
  };
}

// Where a dead end stops: a beam across both rails, held up from behind. `at` is [x, z, turn], turn the way the road runs into it.
export function bufferStop([x, z, turn], palette) {
  const m = materials(palette);
  const stop = assembled([
    { shape: box(0.8, 1.7, 6.8), at: [0, 3.2, 0], tone: m.pale, edge: 0.8 },
    ...[-2.2, 0, 2.2].map((z) => ({ shape: box(1, 1.8, 0.95), at: [0, 3.2, z], tone: m.dark, edge: 0 })),
    ...[-1, 1].flatMap((side) => [
      { shape: box(0.5, 3.4, 0.5), at: [0.65, RAIL_TOP + 1.2, (side * GAUGE) / 2], tone: m.metal, edge: 0.6 },
      { shape: box(5, 0.42, 0.42), at: [2.6, 2.4, (side * GAUGE) / 2], turn: [0, 0, -0.55], tone: m.metal, edge: 0.6 }
    ])
  ], m.line, 0.8);
  stop.position.set(x, 0, z);
  stop.rotation.y = turn;
  Object.assign(stop.userData, { tall: 6, endsRoad: true });
  return stop;
}

// --- from one yard to the next ---

// How far off the middle of the line a lamp's post stands.
export const BESIDE = 9;
const LAMP_EVERY = 58;

// Makes one lamp what another is, all but where it stands.
const asBright = (lamp, { reach, strength, colour }) => {
  lamp.reach = reach;
  lamp.strength = strength;
  lamp.colour.copy(colour);
};

// The line between two yards, and the way a train takes from where it stands in one to where it stands in the next. A yard says which part
// of the line is its own with `main`, which lamps stand on it with `lamps`, and, if a train comes into it, `arrival`: where along `main`
// the wagons come to stand, and where its own lamp hangs then. If a train goes on from it, `leaves` is where along `main` the wagons stand as
// it sets off, front first, and it has to be there from when the yard is built: the ride goes by it, and may be asked for before the yard's
// first `update`. It is handed `onward`, in its own units: `line`, the whole way to the next yard, how far along it that yard's part begins
// (`shift`), where the wagons stand there, the light along it, that yard's lamp and colour, and its first view.
//
// It is the film's `between`: see buildRun in lit.js.
export function lineBetweenYards(palette, accent) {
  const group = new THREE.Group();
  const bed = trackModel(new THREE.BufferGeometry());
  bed.frustumCulled = false;
  group.add(bed);
  // Made here and only moved after, because the engine goes over what a set is made of once, before anything is laid.
  const lamps = yardLamps([[0, 0, 0]], palette, accent);
  group.add(lamps.group);
  let yards = [];
  let rolling = [];
  // Hands on where the wagons that can be seen stand, once the sets have moved them. The list ends at the first that is not drawn at all.
  const placeWagons = () => {
    let count = 0;
    for (const { node, half } of rolling) {
      const { behindText } = node.material.userData;
      const whole = behindText ? 1 - behindText.value : 1;
      let shown = whole > 0;
      for (let up = node; up && shown; up = up.parent) shown = up.visible;
      if (!shown) continue;
      node.getWorldPosition(here);
      wagonsStand.value[count++].set(here.x, here.z, half, whole);
    }
    if (count < WAGONS_MOST) wagonsStand.value[count].w = 0;
  };
  const laid = {
    group,
    floor: undefined,
    lamp: { at: new THREE.Vector3(), reach: 1, strength: 0, colour: new THREE.Color() },
    lay(stations) {
      yards = stations;
      rolling = [];
      for (const station of stations) {
        station.group.traverse((node) => {
          if (!node.userData.wagon) return;
          node.geometry.computeBoundingBox();
          const { min, max } = node.geometry.boundingBox;
          rolling.push({ node, half: (max.x - min.x) / 2 });
        });
      }
      if (rolling.length > WAGONS_MOST) throw new Error(`yard.js: ${rolling.length} wagons and room for ${WAGONS_MOST}, see WAGONS_MOST`);
      const pools = [];
      const into = poured();
      const spots = [];
      const joints = [];
      let ground = 0;
      stations.forEach((station, i) => {
        const next = stations[i + 1];
        if (!station.main || !next || !next.arrival) return;
        station.group.updateMatrixWorld(true);
        next.group.updateMatrixWorld(true);
        const world = station.group.matrixWorld;
        const toHere = world.clone().invert();
        const fromNext = toHere.clone().multiply(next.group.matrixWorld);
        ground = station.group.getWorldPosition(here).y;
        // In this yard's own units, as everything a set moves is.
        const enters = next.main.spots.map((p) => p.clone().applyMatrix4(fromNext));
        const leaves = station.main.spots.slice(-2);
        const out = leaves[1].clone().sub(leaves[0]).normalize();
        const inward = enters[1].clone().sub(enters[0]).normalize();
        const reach = leaves[1].distanceTo(enters[0]) * 0.38;
        const joint = new THREE.CubicBezierCurve3(leaves[1], leaves[1].clone().addScaledVector(out, reach), enters[0].clone().addScaledVector(inward, -reach), enters[0]);
        const joined = joint.getSpacedPoints(Math.max(4, Math.ceil(joint.getLength() / 2)));
        const between = measured(joined);
        const own = [];
        const count = Math.max(1, Math.round(between.length / LAMP_EVERY));
        for (let k = 0; k < count; k++) {
          const f = frameAt(between, (between.length * (k + 0.5)) / count);
          // Beyond the line, leaning back over it, so no post ever stands between the reader and a letter.
          own.push([f.x + f.rx * BESIDE, f.z + f.rz * BESIDE, Math.atan2(f.rz, -f.rx)]);
        }
        const lampsNear = [...station.lamps, ...next.lamps.map(([x, z, turn]) => {
          const p = here.set(x, 0, z).applyMatrix4(fromNext);
          return [p.x, p.z, turn];
        })];
        const light = lightFrom([...lampsNear, ...own], palette);
        const line = measured([...station.main.spots, ...joined.slice(1, -1), ...enters]);
        const view = next.camera(0);
        station.onward = {
          line,
          shift: line.length - next.main.length,
          stands: next.arrival.stands,
          light,
          accent: palette.accents[i + 1],
          lamp: { at: next.arrival.lampAt.clone().applyMatrix4(fromNext), reach: next.arrival.lampReach },
          view: { position: view.position.clone().applyMatrix4(fromNext), look: view.look.clone().applyMatrix4(fromNext), fov: view.fov }
        };
        // A yard's own road knows only its own lamps. The road between begins with their light and has all of it by the first of its own, so it
        // is one road where the two are joined.
        const inYards = lightFrom(lampsNear, palette);
        const [begins, ends] = [joined[0], joined[joined.length - 1]];
        const onRoad = (x, z) => {
          const off = Math.min(Math.hypot(x - begins.x, z - begins.z), Math.hypot(x - ends.x, z - ends.z));
          return lerp(inYards(x, z), light(x, z), ease(clamp01(off / (LAMP_EVERY / 2))));
        };
        joints.push({ between, light: onRoad, world: world.clone(), from: i });
        for (const [x, z, turn] of own) {
          const p = here.set(x, 0, z).applyMatrix4(world);
          spots.push([p.x, p.z, turn]);
        }
      });
      for (const { between, light, world, from } of joints) {
        // Poured where it lies in the world: the light it is given is worked out in the units of the yard it leaves.
        const toHere = world.clone().invert();
        const stood = measured(between.spots.map((p) => p.clone().applyMatrix4(world)));
        const probe = new THREE.Vector3();
        pourTrack(into, stood, palette, { light: (x, z) => { probe.set(x, ground, z).applyMatrix4(toHere); return light(probe.x, probe.z); }, seed: 40 + from });
        const count = Math.round(stood.length / 22);
        for (let k = 0; k <= count; k++) {
          stood.on((stood.length * k) / count, here);
          pools.push({ x: here.x, y: ground + 0.02, z: here.z, from, u: k / count, across: 1.5 });
        }
      }
      bed.position.y = ground;
      bed.geometry.dispose();
      bed.geometry = pouredShape(into);
      laid.floor = ground;
      if (spots.length > 0) lamps.stand(spots);
      lamps.group.position.y = ground;
      return pools;
    },
    // One light goes along the whole line with the reader: the lamp of the yard they are in, or on their way out of. It falls on the road
    // between and in the other yards too, or the road would change its tone where two parts of it are joined. With motion off nothing goes
    // along the line, and each yard has its own.
    update(time, along) {
      placeWagons();
      laid.lamp.strength = 0;
      if (along === null) return;
      const from = yards[Math.min(Math.floor(along), yards.length - 1)];
      asBright(laid.lamp, from.lamp);
      from.group.localToWorld(laid.lamp.at.copy(from.lamp.at));
      for (const yard of yards) {
        if (yard === from) continue;
        asBright(yard.lamp, laid.lamp);
        yard.group.worldToLocal(yard.lamp.at.copy(laid.lamp.at));
      }
    }
  };
  return laid;
}

// What is painted on is pulled towards the reader by the depth test (see `pasted` in kit.js). What lies on top of something painted, `layers`
// up, has to be pulled harder: from across the yard the two are at the same depth as far as the drawing can tell, and the lower one showed
// through the letter on a wagon.
export const laidOver = (material, layers = 1) => Object.assign(material, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 - 3 * layers });

// By day the fog is white, and it greys the dark cloth of a blind or a board long before it hides the wagon or the posts. So on a pale theme
// it leaves what is read alone, as far off as it is read from, and takes it beyond that as it takes everything else.
const READ_FROM = 230;
export function clearOfFog(material, palette) {
  if (!palette.lightRoom) return;
  addToShader(material, "clearOfFog", (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <fog_vertex>", `#include <fog_vertex>
  #ifdef USE_FOG
    vFogDepth = max(0.0, vFogDepth - ${READ_FROM.toFixed(1)}) * 2.0;
  #endif`);
  });
}

// What stands in a yard before the reader is there goes by behind the page's words on the way in, and fades there as the ground does. Once
// the reader has arrived it stands beside the words and is left whole, however narrow the window. With motion off the words are not held
// there: they scroll over the yard, so what they pass over fades behind them all the time. Gives back what to call every frame, with the
// `past` that a set's update is handed.
const ARRIVING = 0.04;
export function goesBehindWords(...things) {
  const share = { value: 0 };
  for (const thing of things) {
    thing.traverse((node) => {
      if (!node.material || node.userData.ambient) return;
      node.userData.fadesBehindText = true;
      node.material.userData.behindText = share;
    });
  }
  return (past) => { share.value = past === null ? 1 : clamp01(-past / ARRIVING); };
}

// --- the reader's view ---

// The camera over a yard: above a point of the ground and in front of it, looking down at it. While the act is read it leans in a little,
// from lean[0] to lean[1] of the distance. Where the story moves along the yard the camera goes with it: `then` is where it looks next, as
// [share of the hold, point] for each place it comes to rest, with a distance and a pitch after them where those are not the first ones.
export function overlook({ look, then = [], distance, pitch, fov = 40, lean = [1, 1] }) {
  const pose = { position: new THREE.Vector3(), look: new THREE.Vector3(), fov };
  return {
    camera(p) {
      let [away, tilt, from] = [distance, pitch, 0];
      pose.look.set(...look);
      for (const [by, point, nextAway = distance, nextTilt = pitch] of then) {
        const k = ease(clamp01((p - from) / (by - from)));
        pose.look.lerp(here.set(...point), k);
        away = lerp(away, nextAway, k);
        tilt = lerp(tilt, nextTilt, k);
        from = by;
      }
      away *= lerp(lean[0], lean[1], ease(clamp01(p)));
      pose.position.copy(pose.look);
      pose.position.y += away * Math.sin(tilt);
      pose.position.z += away * Math.cos(tilt);
      return pose;
    },
    // Where the engine has to rest its own camera for this set to be docked where this view expects it.
    mod: () => ({ dx: 0, dy: 24, dz: look[2] + distance * lean[0] * Math.cos(pitch) - 78, df: 0 })
  };
}

// The share of a ride's scroll in which the reader gets up to speed, and in which they slow down again. Between the two they go at one speed:
// a ride is as fast as a reader can follow, so no part of it may be faster than it has to be.
const GETS_UP = 0.25;
const steadily = (t) => {
  const slowly = (k) => (k * k) / (2 * GETS_UP * (1 - GETS_UP));
  if (t < GETS_UP) return slowly(t);
  return t > 1 - GETS_UP ? 1 - slowly(1 - t) : (t - GETS_UP / 2) / (1 - GETS_UP);
};
// What was handed to `ease` to get k.
const uneased = (k) => 0.5 - Math.sin(Math.asin(1 - 2 * clamp01(k)) / 3);
// On a wider window than this the train stays where it is on this one, near the words.
const WIDEST = 1.9;

// The ride to the next yard, in this yard's units. The camera leaves the view over the one and comes to the view over the other, and on the
// way it goes with the train, in `views` of its own: one it takes up while the page's words are still beside it, and, where there is a
// second, one it has come to when they are gone. Every ride has its own, so no two look alike. A view is { turn, pitch, distance, inset }:
// how far round to the reader's left the train is seen from, how steeply from above and how far off, and where its middle is in the picture,
// [from the right edge, up from the middle] in units there. From the edge, because how much of a window the words leave free depends on its
// shape.
//
// `by` is the shares of the way by which the camera has the first view and the last; from there on it goes over to the next yard's. `long` is
// how long the train is. It sets off after the reader, by up to `lag` of the way, and has made that up by the time they arrive.
//
// Gives back the yard's `ride`, the camera for how much of the flight is done, and `goes`, how far along its own way the train is then.
export function rideBeside(station, { views: [first, last = first], by: [taken, reached], long, lag = 0 }) {
  const pose = { position: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40 };
  const arm = new THREE.Vector3();
  const middle = new THREE.Vector3();
  let aspect = 1.6;
  const follows = (k) => (lag > 0 ? k - lag * (1 - Math.exp(-k / lag)) * (1 - k) : k);
  const smooth = (from, to, k) => ease(clamp01((k - from) / (to - from)));
  const poseAt = (k) => {
    const from = station.camera(1);
    const { view, line, shift, stands } = station.onward;
    pose.look.lerpVectors(from.look, view.look, k);
    pose.fov = lerp(from.fov, view.fov, k);
    // Both yards are seen from straight ahead, so a view of one is how far off it is and how steep.
    arm.subVectors(from.position, from.look);
    let [away, tilt] = [arm.length(), Math.asin(arm.y / arm.length())];
    arm.subVectors(view.position, view.look);
    away = lerp(away, arm.length(), k);
    tilt = lerp(tilt, Math.asin(arm.y / arm.length()), k);

    const own = smooth(0, taken, k) * (1 - smooth(reached, 1, k));
    const into = smooth(taken, reached, k);
    const mine = (key) => lerp(first[key], last[key], into);
    away = lerp(away, mine("distance"), own);
    tilt = lerp(tilt, mine("pitch"), own);
    const round = mine("turn") * own;
    const [cos, sin] = [Math.cos(round), Math.sin(round)];
    const [fromEdge, up] = [0, 1].map((i) => lerp(first.inset[i], last.inset[i], into));
    const across = away * Math.tan(THREE.MathUtils.degToRad(pose.fov / 2)) * aspect - fromEdge;
    line.on(lerp(station.leaves[0], shift + stands[0], follows(k)) - long / 2, middle);
    middle.x -= cos * across + sin * Math.sin(tilt) * up;
    middle.y = 5 - Math.cos(tilt) * up;
    middle.z -= sin * across - cos * Math.sin(tilt) * up;
    pose.look.lerp(middle, own);
    pose.position.set(-sin * Math.cos(tilt), Math.sin(tilt), cos * Math.cos(tilt)).multiplyScalar(away).add(pose.look);
    return pose;
  };

  // The camera's way, measured: how far it has gone by each of STEPS shares of it. Measured again whenever the line is laid again or the
  // window takes another shape.
  const STEPS = 60;
  let measuredFor = null;
  let run = [];
  // The share of the way for how much of the flight is done, which is handed over eased.
  const along = (flown) => {
    if (measuredFor !== station.onward) {
      measuredFor = station.onward;
      run = [0];
      const last = poseAt(0).position.clone();
      for (let i = 1; i <= STEPS; i++) {
        const { position } = poseAt(i / STEPS);
        run.push(run[i - 1] + position.distanceTo(last));
        last.copy(position);
      }
    }
    const far = steadily(uneased(flown)) * run[STEPS];
    let i = 1;
    while (i < STEPS && run[i] < far) i++;
    return (i - 1 + (far - run[i - 1]) / (run[i] - run[i - 1])) / STEPS;
  };
  return {
    ride(flown, windowAspect) {
      const shown = Math.min(windowAspect, WIDEST);
      if (shown !== aspect) {
        aspect = shown;
        measuredFor = null;
      }
      return poseAt(along(flown));
    },
    goes: (flown) => follows(along(flown))
  };
}
