// ABOUTME: Every sign of the town in the Home PC, painted into one picture and drawn as one mesh: house numbers, the numbers of the open ports.
// ABOUTME: A sign gives its own light, in a colour that can be changed, and the wet ground gives a little of it back.
import { THREE, addToShader } from "../kit.js";
import { picture } from "./light.js";
import { TWO_TRIANGLES, shapeOf } from "./parts.js";
import { UNDER, UNDER_AT, UNDER_PASS, givenBack, ground } from "./rooms.js";

export const MONO = "'IBM Plex Mono', Consolas, monospace";
const MOST = 14;
const CELL = [384, 240];

// Paints words on dark into a box of `w` by `h` dots at the top left, with a second line under them if there is one.
function paint(g, w, h, words, small) {
  g.fillStyle = "#07080b";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(255,255,255,0.5)";
  g.lineWidth = 8;
  g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const fitted = (text, weight, most, y) => {
    g.font = `${weight} ${most}px ${MONO}`;
    g.font = `${weight} ${Math.min(most, (most * (w - 52)) / g.measureText(text).width)}px ${MONO}`;
    g.fillText(text, w / 2, y);
  };
  fitted(words, 600, h * (small ? 0.52 : 0.7), h * (small ? 0.36 : 0.54));
  if (small) fitted(small, 400, h * 0.3, h * 0.76);
}

// `add(words, at, wide, { small, tall })` puts a sign up with its middle at a place, `tall` being its height as a share of its width, and
// gives back its colour, which is the light it gives.
export function signsOf() {
  const signs = [];
  const lit = { value: Array.from({ length: MOST }, () => new THREE.Color(1, 1, 1)) };
  const add = (words, at, wide, { small = "", tall = 0.5 } = {}) => {
    if (signs.length >= MOST) throw new Error("More signs than there is room for");
    signs.push({ words, small, at, wide, tall });
    return lit.value[signs.length - 1];
  };
  const build = (day) => {
    const across = 4;
    const [w, h] = [across * CELL[0], Math.ceil(signs.length / across) * CELL[1]];
    const atlas = picture(w, h, (g) => signs.forEach(({ words, small, tall }, i) => {
      g.save();
      g.translate((i % across) * CELL[0], Math.floor(i / across) * CELL[1]);
      paint(g, CELL[0], CELL[0] * tall, words, small);
      g.restore();
    }));
    const [at, uv, own] = [[], [], []];
    signs.forEach(({ at: [x, y, z], wide, tall }, i) => {
      const [left, top] = [((i % across) * CELL[0]) / w, (Math.floor(i / across) * CELL[1]) / h];
      const [cw, ch] = [CELL[0] / w, (CELL[0] * tall) / h];
      for (const [u, v] of TWO_TRIANGLES) {
        at.push(x + (u - 0.5) * wide, y + (v - 0.5) * wide * tall, z);
        uv.push(left + u * cw, 1 - top - (1 - v) * ch);
        own.push(i);
      }
    });
    const shape = shapeOf({ position: [at, 3], uv: [uv, 2], aSign: [own, 1] });
    const VARY = "flat varying float vSign;\n";
    const coloured = "outgoingLight *= uLit[int(vSign + 0.5)];";
    const material = new THREE.MeshBasicMaterial({ map: atlas });
    material.userData.litFace = true;
    addToShader(material, "signs", (shader) => {
      shader.uniforms.uLit = lit;
      shader.vertexShader = `attribute float aSign; ${VARY}` + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vSign = aSign;");
      shader.fragmentShader = `uniform vec3 uLit[${MOST}]; ${VARY}` + shader.fragmentShader.replace("#include <opaque_fragment>", `${coloured}\n#include <opaque_fragment>`);
    });
    const face = new THREE.Mesh(shape, material);
    face.userData.emits = true;
    if (day) return [face];
    const under = new THREE.MeshBasicMaterial({ map: atlas });
    addToShader(under, "signsUnder", (shader) => {
      Object.assign(shader.uniforms, ground, { uLit: lit });
      shader.vertexShader = `attribute float aSign; ${VARY}${UNDER_AT}` + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n vSign = aSign;\n${UNDER_PASS}`);
      shader.fragmentShader = `uniform vec3 uLit[${MOST}]; ${VARY}${UNDER}` + shader.fragmentShader.replace("#include <opaque_fragment>", `${coloured}
  vec3 there = onGround();
  outgoingLight *= there.z * (0.7 + 0.6 * grain(there.xy * 4.0));
#include <opaque_fragment>`);
    });
    return [face, givenBack(shape, under)];
  };
  return { add, build };
}

// One sign on its own, for a place that is not the town's or that moves.
export function signOf(words, wide, colour, { small = "", tall = 0.5 } = {}) {
  const texture = picture(CELL[0], Math.round(CELL[0] * tall), (g, w, h) => paint(g, w, h, words, small));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, wide * tall), new THREE.MeshBasicMaterial({ map: texture, color: colour }));
  mesh.material.userData.litFace = true;
  mesh.userData.emits = true;
  return mesh;
}
