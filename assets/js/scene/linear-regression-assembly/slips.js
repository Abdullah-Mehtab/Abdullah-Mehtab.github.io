// ABOUTME: What this film counts with: slips of paper, one for each one, so that an amount is a stack of as many.
// ABOUTME: Also what is done to a stack of them: the coin that is flipped over it, and the sleeve that covers one that is held back.
import { THREE, addToShader, painted, seeded } from "../kit.js";
import { hex, readyPicture } from "../materials.js";
import { DOWN, EM } from "./listing.js";
import { MONO, joined, onPaper, veilOf } from "./paper.js";
import { LINES } from "./run.js";

export const SLIP = { w: 6.8, thick: 0.43, d: 9.6 };
// How high the middle of a slip is that has so many under it.
export const levelOf = (under) => (under + 0.5) * SLIP.thick;

// Slips to put down round a place, `home`, `most` of them in one draw call. Stacks that stand side by side keep the light off each other's
// sides: `sides` is how much of it still gets there.
export function slips(most, tones, light, home, seed = 7, sides = 1) {
  const material = new THREE.MeshBasicMaterial();
  addToShader(material, "slips", (shader) => {
    shader.uniforms.uSides = { value: sides };
    shader.vertexShader = "uniform float uSides;\nvarying vec2 vRim;\nvarying float vSides;\n" + shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
  vRim = vec2(abs(normal.y) < 0.5 ? 1.0 : 0.0, uv.y);
  vSides = abs(normal.x) > 0.5 ? uSides : 1.0;`);
    // A line under every slip, so a stack can be counted, and a lit edge once it is near enough to be seen.
    shader.fragmentShader = "varying vec2 vRim;\nvarying float vSides;\n" + shader.fragmentShader.replace("#include <opaque_fragment>", `
  float rimDots = 1.0 / max(fwidth(vRim.y), 1e-4);
  float wide = mix(1.0, 0.62, smoothstep(6.0, 16.0, rimDots));
  float gap = (1.0 - smoothstep(0.16 * wide, 0.36 * wide, vRim.y)) * smoothstep(1.2, 3.2, rimDots) * 0.62 + 0.18 * (1.0 - smoothstep(1.2, 3.2, rimDots));
  float lip = vRim.x * smoothstep(0.78, 0.92, vRim.y) * smoothstep(6.0, 14.0, rimDots);
  outgoingLight *= (1.0 - vRim.x * gap) * (1.0 + 0.16 * lip) * vSides;
#include <opaque_fragment>`);
  });
  const veil = veilOf(tones);
  onPaper(material, light, veil);
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(SLIP.w, SLIP.thick, SLIP.d), material, most);
  mesh.frustumCulled = false;
  mesh.position.copy(home);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3);
  mesh.count = 0;
  // Each lies a little askew and is a little lighter or darker than the next, as slips put down by hand are.
  const random = seeded(seed);
  const askew = Array.from({ length: most }, () => [(random() - 0.5) * 0.5, (random() - 0.5) * 0.42, (random() - 0.5) * 0.036, 0.93 + random() * 0.1]);
  const slot = new THREE.Object3D();
  const tone = new THREE.Color();
  return {
    mesh,
    // Puts slip i down with its middle `up` from the ground, turned as its stack is.
    put(i, { x, z }, up, turn, colour, size = 1) {
      const [dx, dz, twist, shade] = askew[i];
      slot.position.set(x - home.x + dx * Math.cos(turn) + dz * Math.sin(turn), up, z - home.z - dx * Math.sin(turn) + dz * Math.cos(turn));
      slot.rotation.set(0, turn + twist, 0);
      slot.scale.setScalar(size);
      slot.updateMatrix();
      mesh.setMatrixAt(i, slot.matrix);
      mesh.setColorAt(i, tone.copy(colour).multiplyScalar(shade));
    },
    // How many of them there are to see, once they have been put down.
    show(count) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    },
    shade(much) { veil.value.w = tones.shaded * much; }
  };
}

// --- the coin ---

// It has a 0 on one side and a 1 on the other, which is how the program's random number comes out.
export const COIN = 3.5;
export function coins(many, tones, light) {
  const faces = readyPicture(painted(512, 256, (g, w, h) => {
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `600 176px ${MONO}`;
    g.lineWidth = 7;
    [["0", tones.note, tones.onNote], ["1", tones.onNote, tones.note]].forEach(([digit, paper, ink], i) => {
      g.fillStyle = hex(paper);
      g.fillRect(i * h, 0, h, h);
      g.fillStyle = g.strokeStyle = hex(ink);
      g.beginPath();
      g.arc(i * h + h / 2, h / 2, h / 2 - 14, 0, Math.PI * 2);
      g.stroke();
      g.fillText(digit, i * h + h / 2, h * 0.54);
    });
  }));
  const face = (side) => {
    const disc = new THREE.CircleGeometry(COIN, 40);
    const { uv } = disc.attributes;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + side) / 2);
    return disc;
  };
  const rim = new THREE.CylinderGeometry(COIN, COIN, 0.7, 40, 1, true).rotateX(Math.PI / 2);
  for (let k = 0; k < rim.attributes.uv.count; k++) rim.attributes.uv.setXY(k, 0.01, 0.01);
  const shape = joined([face(0).translate(0, 0, 0.35), face(1).rotateX(Math.PI).translate(0, 0, -0.35), rim]);
  const material = onPaper(new THREE.MeshBasicMaterial({ map: faces }), light);
  return Array.from({ length: many }, () => {
    const coin = new THREE.Mesh(shape, material);
    coin.rotation.order = "YXZ";
    coin.userData.fadesBehindText = true;
    return coin;
  });
}

// --- the sleeve ---

// Folded out of a page of the program and taller than any stack. The page goes round it from the left side to the front, so a line that
// starts on the one goes on over the edge onto the other.
export const SLEEVE = { w: SLIP.w + 1.2, h: 50.5, d: SLIP.d + 1.2 };
const ROUND = SLEEVE.d + SLEEVE.w;
const DOTS = 32;
function sleevePicture(text, tones) {
  return readyPicture(painted(Math.round(ROUND * DOTS), Math.round(SLEEVE.h * DOTS), (g) => {
    g.scale(DOTS, DOTS);
    g.fillStyle = hex(tones.sleeve);
    g.fillRect(0, 0, ROUND, SLEEVE.h);
    // The part of the program that tests, at the size it is printed at everywhere else.
    g.fillStyle = hex(tones.ink);
    g.globalAlpha = 0.34;
    g.textBaseline = "middle";
    g.font = `400 ${EM}px ${MONO}`;
    text.rowsFrom(LINES.test).forEach((row, i) => {
      const y = 8.4 + i * DOWN;
      if (y < SLEEVE.h - 1) g.fillText(row.number.padStart(4) + " " + row.text, 0.6, y);
    });
    // The program's own word for the rows it holds back.
    g.globalAlpha = 1;
    g.textAlign = "center";
    g.font = `600 2.9px ${MONO}`;
    g.fillText("Test", SLEEVE.d + SLEEVE.w / 2, 4.2);
    // The fold between the two, and the paper's own edge at the top.
    g.fillStyle = hex(tones.edge);
    g.globalAlpha = 0.5;
    g.fillRect(SLEEVE.d - 0.05, 0, 0.1, SLEEVE.h);
    g.fillRect(0, 0, ROUND, 0.12);
  }));
}

// Makes them, as many as are asked for, all with the one picture.
export function sleeveMaker(text, tones, light) {
  const picture = sleevePicture(text, tones);
  return () => {
    const shape = new THREE.BoxGeometry(SLEEVE.w, SLEEVE.h, SLEEVE.d).translate(0, SLEEVE.h / 2, 0);
    // Four corners for each side, in the order that three.js makes them: right, left, top, bottom, front, back.
    const { uv } = shape.attributes;
    const fold = SLEEVE.d / ROUND;
    for (let i = 0; i < uv.count; i++) {
      const side = Math.floor(i / 4);
      if (side === 4) uv.setX(i, fold + uv.getX(i) * (1 - fold));
      else if (side === 2 || side === 3) uv.setXY(i, 0.01, 0.96);
      else uv.setX(i, uv.getX(i) * fold);
    }
    shape.clearGroups();
    const mesh = new THREE.Mesh(shape, onPaper(new THREE.MeshBasicMaterial({ map: picture }), light));
    mesh.userData.fadesBehindText = true;
    return {
      mesh,
      // Over a place on the ground, turned as the stack there is, and `lifted` of the way up from it to out of sight.
      stand({ at, turn }, lifted = 0) {
        mesh.position.set(at.x, lifted * 84, at.z);
        mesh.rotation.y = turn;
      }
    };
  };
}
