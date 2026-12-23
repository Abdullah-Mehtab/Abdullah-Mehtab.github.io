// ABOUTME: Where everything in this film stands: along one way over the ground, with the program's folded sheet on the reader's left of it.
// ABOUTME: Places and views are given along that way, so a scene says "beside page five" and never a coordinate of the world.
import { THREE, clamp01, ease, lerp, painted } from "../kit.js";
import { PAGE_W, buildListing, typeset } from "./listing.js";
import { paperLight, paperTones } from "./paper.js";
import { RUNS } from "./run.js";
import { sleeveMaker } from "./slips.js";

const toRadians = (degrees) => (degrees * Math.PI) / 180;
const toDegrees = (radians) => (radians * 180) / Math.PI;

export const mixed = (from, to, k) => Object.fromEntries(Object.keys(from).map((key) => [key, lerp(from[key], to[key], k)]));
export const share = ([from, to], p) => clamp01((p - from) / (to - from));
export const during = ([from, to], p) => p > from && p < to;

// --- the way ---

// How far along it something is, is counted from the program's first page. The way comes straight up to there, and from there bends a little
// to the right, so that the far pages come round into the picture.
const WAY = { from: -260, to: 1240, step: 2, bendsFrom: -40, bend: toRadians(4) / 100 };
const spots = [];
for (let [s, x, z, turn] = [WAY.from, 0, -WAY.from, 0]; s <= WAY.to; s += WAY.step) {
  spots.push({ x, z, turn });
  if (s > WAY.bendsFrom) turn += WAY.bend * WAY.step;
  x += Math.sin(turn) * WAY.step;
  z -= Math.cos(turn) * WAY.step;
}
// The place that is `s` along it and `aside` from it towards the reader, and which way it goes there.
const on = (s, aside = 0) => {
  const step = Math.min(Math.max((s - WAY.from) / WAY.step, 0), spots.length - 1.001);
  const [a, b, k] = [spots[Math.floor(step)], spots[Math.floor(step) + 1], step % 1];
  const turn = lerp(a.turn, b.turn, k);
  return { x: lerp(a.x, b.x, k) + Math.cos(turn) * aside, z: lerp(a.z, b.z, k) + Math.sin(turn) * aside, turn };
};
// How a thing is turned that stands square to the way there, with its front to the reader.
const squareTo = (s) => Math.PI / 2 - on(s).turn;

// --- the folds ---

// The pages that a scene is read in front of, counted from 0: the one whose lines read a row of the file, and the one the line is fitted by.
export const READING = 4;
export const FITTING = 11;
// How far a page is turned from the way: folded shut, open, and open by those two and the pages next to them. There it is pulled flatter,
// because both ways that a page can lean have to be easy to read.
const SHUT = 1.535;
const OPEN = 0.49;
const FLATTER = 0.26;
const leanOf = (page) => {
  const near = Math.max(...[[READING, 2.6], [FITTING, 3.5]].map(([at, reach]) => 1 - Math.abs(page - at) / reach));
  return lerp(OPEN, FLATTER, ease(clamp01(near * 1.6)));
};
// How many seconds the sheet takes to unfold as the film starts, and the share of them that one page takes.
const UNFOLDS = { seconds: 5.2, each: 0.2 };

// --- the reader ---

const FOV = 40;
const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
// With motion off every scene is shown finished, and is looked at from where the reader would have ended.
export const settled = () => lessMotion.matches || document.body.dataset.motion === "off";

// The part of the window that each act's words leave free, in the page's pixels. Measured once for each size of the window, and again when
// the page has narrowed its words to make room for the scene. Up to so wide a window the engine puts the scene above the words.
const NARROW = 820;
const free = { at: "", rooms: [] };
function roomBeside(act) {
  const [w, h] = [window.innerWidth, window.innerHeight];
  const at = `${w}x${h} ${document.body.classList.contains("scene-live")}`;
  if (free.at !== at) {
    const header = document.querySelector(".site-header");
    const top = header ? Math.max(header.getBoundingClientRect().bottom, 0) : 0;
    free.at = at;
    free.rooms = [...document.querySelectorAll("main > .act")].map((section) => {
      if (w <= NARROW) return { left: 0, right: w, top, bottom: h * 0.5 };
      const words = document.createTreeWalker(section.querySelector(".act-pin") || section, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      let ends = 0;
      while (words.nextNode()) {
        if (!words.currentNode.textContent.trim()) continue;
        range.selectNodeContents(words.currentNode);
        for (const box of range.getClientRects()) ends = Math.max(ends, box.right);
      }
      // Clear of the words on one side, and of the marks for the acts on the other.
      return { left: Math.min(ends + 40, w * 0.62), right: w - 56, top: top + 12, bottom: h - 44 };
    });
  }
  return free.rooms[act];
}

// --- the ground ---

// How bright it is at each distance from the sheet, towards the reader: gone into the dark on both sides.
const GROUND = [[-70, 0], [-20, 0.5], [0, 0.8], [26, 0.95], [60, 0.9], [100, 0.7], [150, 0.32], [210, 0]];
function layGround(palette, long) {
  const steps = 90;
  const { r, g, b } = palette.rooms[0].clone().offsetHSL(0, 0, palette.lightRoom ? -0.05 : 0.035);
  const [at, colour, index] = [[], [], []];
  for (let i = 0; i <= steps; i++) {
    const s = -240 + (long * i) / steps;
    const ends = Math.min(clamp01(i / 8), clamp01((steps - i) / 8));
    GROUND.forEach(([aside, bright], k) => {
      const { x, z } = on(s, aside);
      at.push(x, 0, z);
      colour.push(r, g, b, bright * ends);
      if (i === 0 || k === 0) return;
      const here = i * GROUND.length + k;
      const before = here - GROUND.length;
      index.push(before - 1, here - 1, before, before, here - 1, here);
    });
  }
  const shape = new THREE.BufferGeometry()
    .setAttribute("position", new THREE.Float32BufferAttribute(at, 3))
    .setAttribute("color", new THREE.Float32BufferAttribute(colour, 4));
  shape.setIndex(index);
  const ground = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  ground.renderOrder = -1;
  ground.frustumCulled = false;
  return ground;
}

// The light that the reading lamp leaves on the ground. A pale room has none, as the lamp is out there.
function lampPool(palette) {
  const picture = painted(128, 128, (g, w, h) => {
    const spread = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    for (const [at, strong] of [[0, 0.5], [0.35, 0.3], [0.7, 0.08], [1, 0]]) spread.addColorStop(at, `rgba(255, 255, 255, ${strong})`);
    g.fillStyle = spread;
    g.fillRect(0, 0, w, h);
  });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
    map: picture, color: palette.ink.clone().lerp(palette.accents[1], 0.3), transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  pool.position.y = 0.03;
  pool.renderOrder = -0.9;
  pool.frustumCulled = false;
  pool.visible = !palette.lightRoom;
  return pool;
}

// --- the run ---

// A dot in the margin by the line that is being run.
function runningDot(tones) {
  const picture = painted(64, 64, (g, w) => {
    g.fillStyle = "#fff";
    g.arc(w / 2, w / 2, w / 2 - 3, 0, Math.PI * 2);
    g.fill();
  });
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: picture, color: tones.ink }));
}

// --- the stage ---

export function buildStage(source) {
  const text = typeset(source);
  // Where along the way each fold is once the sheet is open.
  const folds = [0];
  for (let page = 0; page < text.pages; page++) folds.push(folds[page] + PAGE_W * Math.cos(leanOf(page)));
  const end = folds[text.pages];
  // What each scene has said of itself. See act().
  const acts = [];

  // Where the reader is, counted in acts: 1.5 is half way from the second to the third. The engine tells a scene nothing of it with motion
  // off, but in every frame it asks the act they are at for its camera first, and only then the next one.
  let [along, heard] = [0, false];
  const hear = (place) => {
    if (!heard) along = place;
    heard = true;
  };

  // How much of the sheet has unfolded, from 0 to 1, and when and where the reader last saw it.
  let opened = 1;
  let last = { time: 0, along: Infinity };
  // The near pages are given more of the time, because they are the ones that can be seen.
  const openAt = (page) => {
    const begins = Math.pow(page / text.pages, 0.62) * (1 - UNFOLDS.each);
    return ease(clamp01((opened - begins) / UNFOLDS.each));
  };
  const standUp = () => stage.listing.stand(on, (page) => lerp(SHUT, leanOf(page), openAt(page)));
  const openedBy = (time) => {
    // A page that is held still, or has its motion off, has its clock at nought.
    if (time === 0) return 1;
    // It unfolds when the page is opened at its top, and again when the film, playing by itself, jumps back to its start.
    if (along < 0.03 && last.along > along + 1) return 0;
    // A reader who is already on their way does not wait for it: the further along they are, the quicker it goes. A clock that was set back
    // folds nothing up.
    const passed = Math.min(Math.max(time - last.time, 0), 0.1);
    return Math.min(1, opened + (passed / UNFOLDS.seconds) * (1 + 14 * clamp01(along * 1.6)));
  };
  // Every scene calls it before it moves anything, because things are taped to the pages. It does its work for the first that does.
  const unfold = (time) => {
    const now = openedBy(time);
    if (time > 0) last = { time, along };
    if (now === opened) return;
    opened = now;
    standUp();
  };

  // The camera for a view, in the measures of the set it is handed to.
  const pose = { position: new THREE.Vector3(), look: new THREE.Vector3(), fov: FOV };
  const poseOf = ({ s, aside, up, turn, pitch }, set) => {
    const { x, z, turn: heading } = on(s, aside);
    const [to, lift] = [heading + toRadians(turn), toRadians(pitch)];
    set.worldToLocal(pose.position.set(x, up, z));
    set.worldToLocal(pose.look.set(x + Math.sin(to) * Math.cos(lift) * 100, up + Math.sin(lift) * 100, z - Math.cos(to) * Math.cos(lift) * 100));
    return pose;
  };

  const stage = {
    text,
    get opened() { return opened; },
    // Makes what the scenes share, in a theme's colours: before they are made, and again when the theme is changed.
    dress(palette) {
      const tones = paperTones(palette);
      const light = paperLight(tones, palette);
      Object.assign(stage, { palette, tones, light, listing: buildListing(text, palette, tones, light), newSleeve: sleeveMaker(text, tones, light) });
    },

    middleOf: (page) => (folds[page] + folds[page + 1]) / 2,
    // A place `s` along the sheet, `aside` from it towards the reader and `up` from the ground.
    at(s, aside, up = 0) {
      const { x, z } = on(s, aside);
      return new THREE.Vector3(x, up, z);
    },
    turnAt: (s) => on(s).turn,
    squareTo,

    // A view is where the reader stands, as `s`, `aside` and `up`, and which way they look, in degrees: `turn` from straight along the way,
    // less than nought to the left, and `pitch` upwards. This is the one that has a place in the middle of what an act's words leave free
    // of the window, with room round it there for `across` by `high`. `eye` is how high the reader is.
    frame(act, { s, aside, up, turn, eye, across, high }) {
      const room = roomBeside(act);
      const [w, h] = [window.innerWidth, window.innerHeight];
      const dots = h / 2 / Math.tan(toRadians(FOV / 2));
      const off = Math.max((across * dots) / (room.right - room.left), (high * dots) / (room.bottom - room.top));
      const right = (off * ((room.left + room.right - w) / 2)) / dots;
      const middle = on(s, aside);
      const to = middle.turn + toRadians(turn);
      const [x, z] = [middle.x - Math.sin(to) * off - Math.cos(to) * right, middle.z + Math.cos(to) * off - Math.sin(to) * right];
      // The same place counted along the way: gone to and corrected, as the way bends.
      let near = s;
      let here = on(near);
      for (let i = 0; i < 5; i++) {
        near += (x - here.x) * Math.sin(here.turn) - (z - here.z) * Math.cos(here.turn);
        here = on(near);
      }
      const lift = Math.atan((up - eye) / off) - Math.atan((h - room.top - room.bottom) / 2 / dots);
      return { s: near, aside: (x - here.x) * Math.cos(here.turn) + (z - here.z) * Math.sin(here.turn), up: eye, turn: toDegrees(to - here.turn), pitch: toDegrees(lift) };
    },

    // The set that the engine wants for an act, out of what its scene says of itself:
    //
    //   inner    what is in it, placed in the world's own measures
    //   faces    where along the way the things in it stand square to, if they do. The first scene's front is the near end of the sheet
    //   hold     the share of the act that the reader stays for, before they ride on to the next
    //   seen(p)  their view of it, `p` of the way through the act
    //   bend     what the middle of that ride adds to the straight way from the one view to the other
    //   lamp(p)  where their reading lamp hangs, `at`, where the light under it falls, `pool`, and its `reach` if it is not the usual one
    //   update(time, p, past, camera)  moves it. `past` is how far the reader is on the ride to the next, from 0 to 1, and less than
    //                                  nought while they are still on the ride to this one
    act(number, { inner, faces, hold, seen, bend = {}, lamp, update }) {
      const group = new THREE.Group();
      group.add(inner);
      if (faces !== undefined) group.rotation.y = squareTo(faces);
      // Set by lay().
      inner.matrixAutoUpdate = false;
      const self = { group, inner, lamp: null, first: () => seen(settled() ? hold : 0) };
      acts[number] = self;
      // The lines of the program that are run while the reader is here, over and over. By the last scene it has run.
      const run = RUNS[number];
      const lines = run ? text.steps.filter((line) => line >= run.from && line <= run.to) : [];
      const dot = runningDot(stage.tones);
      inner.add(dot);
      return {
        group, hold,
        contained: true,
        // Where the engine's own camera would be. It asks for that to set the scenes apart, and takes no picture from there: every view of
        // this film is camera()'s or ride()'s.
        mod: () => ({ dx: 0, dy: 20, dz: 80, df: 0 }),
        camera(held) {
          hear(number);
          return poseOf(seen(settled() ? hold : held * hold), group);
        },
        ride(k) {
          hear(number + k);
          const view = mixed(seen(hold), acts[number + 1].first(), k);
          for (const [key, much] of Object.entries(bend)) view[key] += Math.sin(Math.PI * k) * much;
          return poseOf(view, group);
        },
        update(time, p, camera) {
          unfold(time);
          self.lamp = { reach: 95, ...lamp(p) };
          dot.visible = false;
          if (Math.round(along) === number) {
            // Once the sheet stands open.
            if (run) stage.listing.run(lines[Math.floor(Math.max(0, time - UNFOLDS.seconds - 0.2) * run.pace) % lines.length], dot, camera);
            else stage.listing.rest();
          }
          update(time, p, along - number, camera);
        }
      };
    },

    // What the engine draws between the scenes, which here is the sheet they all stand by, and the ground.
    between() {
      const { palette, light, listing } = stage;
      const group = new THREE.Group();
      const pool = lampPool(palette);
      group.add(listing.group, layGround(palette, end + 420), pool);
      const under = [];
      for (let s = -60; s < end + 120; s += 40) {
        const { x, z } = on(s, 60);
        under.push({ x, y: -0.02, z, from: 0, u: 0, across: 2.2 });
      }
      return {
        group,
        floor: 0,
        lay() {
          // The engine has just moved the sets to where it wants them. What is in them stays where it is in the world.
          for (const { group: set, inner } of acts) {
            set.updateMatrixWorld();
            inner.matrix.copy(set.matrixWorld).invert();
            inner.matrixWorldNeedsUpdate = true;
          }
          standUp();
          return under;
        },
        update() {
          heard = false;
          const act = Math.min(Math.floor(along), acts.length - 1);
          const [here, next, k] = [acts[act].lamp, (acts[act + 1] || acts[act]).lamp, along - act];
          light.uLampAt.value.copy(here.at).lerp(next.at, k);
          light.uLampReach.value = lerp(here.reach, next.reach, k);
          pool.position.x = lerp(here.pool.x, next.pool.x, k);
          pool.position.z = lerp(here.pool.z, next.pool.z, k);
        }
      };
    }
  };
  return stage;
}
