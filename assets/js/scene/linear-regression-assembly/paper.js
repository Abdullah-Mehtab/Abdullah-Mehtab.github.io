// ABOUTME: What this film is made of: paper in the theme's own colours, the light that falls on it and the shadow it leaves.
// ABOUTME: The program's sheet and everything in the four scenes is shaded here, and takes no light from lit.js.
//
// Rejected: the light that lit.js gives every other lit film. It takes half the colour out of a body and draws what faces it up to 2.7 times
// as bright, which suits a machine and leaves nothing of a page that has to be read.
import { LIGHT_FROM, THREE, addToShader, nameplate, painted } from "../kit.js";
import { hex } from "../materials.js";
import { oneAtATime } from "../names.js";

export const MONO = "'IBM Plex Mono', Consolas, monospace";

const mix = (from, to, k) => from.clone().lerp(to, k);
const dim = (colour, k) => colour.clone().multiplyScalar(k);
// How far two colours are from each other as they are written, 0 to 255 for each of red, green and blue.
const apart = (a, b) => {
  const [p, q] = [a, b].map((colour) => colour.clone().convertLinearToSRGB());
  return Math.hypot(p.r - q.r, p.g - q.g, p.b - q.b) * 255;
};
// Nearer than this, a rod held in front of the 98's own slips is lost on them.
const LOST = 60;

// The theme's colours as paper and ink:
//   page, ink, quiet, edge  the program's sheet, its code, its comments, and the line along its folds
//   mark, onMark            what a highlighter leaves, and the ink on it. It is the 98's colour wherever the 98 goes
//   note, onNote            the paper of what is written for the reader, taped or stood in front of the sheet, and the ink on it
//   answer, plain           the 98's own slips, and every other row's
//   rod, glint, sleeve      the line, the lights that run along it, and what covers a row that is held back
//   shade, shaded           what a thing goes into once the reader leaves it, and how far
//   tone                    how much of its colour paper keeps turned away from the light, and turned to it
export function paperTones({ lightRoom, deep, face, ink, rooms, accents: [accent, , third, fourth] }) {
  const either = { mark: accent, rod: apart(third, accent) < LOST ? fourth : third, shade: rooms[3] };
  if (lightRoom) {
    const white = new THREE.Color(0xffffff);
    return {
      ...either,
      page: mix(deep, white, 0.78), ink, quiet: mix(ink, deep, 0.5), edge: mix(ink, deep, 0.35),
      onMark: white, note: mix(deep, ink, 0.12), onNote: ink,
      // A glint as pale as paper would look like a gap in the line.
      answer: accent.clone().offsetHSL(0, 0, 0.17), plain: mix(white, ink, 0.1), glint: either.rod.clone().offsetHSL(0, 0, 0.3), sleeve: mix(deep, ink, 0.42),
      shaded: 0.45, tone: new THREE.Vector2(0.72, 1)
    };
  }
  return {
    ...either,
    page: mix(mix(face, accent, 0.045), ink, 0.02), ink: dim(ink, 0.86), quiet: mix(ink, face, 0.62), edge: mix(ink, face, 0.45),
    onMark: deep, note: dim(ink, 0.7), onNote: deep,
    answer: accent, plain: dim(ink, 0.5), glint: dim(ink, 0.7), sleeve: mix(face, ink, 0.16),
    shaded: 0.72, tone: new THREE.Vector2(0.42, 1.35)
  };
}

// --- the light ---

// It comes from over the reader's shoulder, less of it near the ground, with a reading lamp that goes along with them. There is one for the
// whole film, so what stands in the lamp is lit alike whichever scene it belongs to. stage.js moves the lamp.
const LAMP = 1.1;
export const paperLight = (tones, palette) => ({
  uFrom: { value: LIGHT_FROM },
  uTone: { value: tones.tone },
  uLampAt: { value: new THREE.Vector3() },
  uLampReach: { value: 1 },
  uLampStrong: { value: palette.lightRoom ? 0 : LAMP }
});

// Gives a shader lightOnPaper(), how bright the paper is at the dot being drawn. Which way it faces is read off how its place in the world
// changes across the screen, so a shape needs no normals.
export function lightsPaper(shader, light) {
  Object.assign(shader.uniforms, light);
  shader.vertexShader = "varying vec3 vStands;\n" + shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
  vec4 stands = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    stands = instanceMatrix * stands;
  #endif
  vStands = (modelMatrix * stands).xyz;`);
  shader.fragmentShader = `
uniform vec3 uFrom;
uniform vec2 uTone;
uniform vec3 uLampAt;
uniform float uLampReach;
uniform float uLampStrong;
varying vec3 vStands;
float lightOnPaper() {
  vec3 out_ = normalize(cross(dFdx(vStands), dFdy(vStands)));
  float turned = dot(out_, uFrom) * 0.5 + 0.5;
  float tone = mix(uTone.x, uTone.y, turned * turned) * mix(0.7, 1.0, smoothstep(0.0, 50.0, vStands.y));
  vec3 toLamp = uLampAt - vStands;
  float away = length(toLamp);
  return tone * (1.0 + uLampStrong * max(dot(out_, toLamp / away), 0.0) / (1.0 + away * away / (uLampReach * uLampReach)));
}
` + shader.fragmentShader;
}

// A material whose own colours are lit as paper is. `veil` is for a thing that goes into the shade: the colour it goes to, and how far it
// has gone. It is in every one of them, so that they are all drawn with the same few programs.
const UNVEILED = { value: new THREE.Vector4(0, 0, 0, 0) };
export function onPaper(material, light, veil = UNVEILED) {
  // Marked as lit already, or the engine would light it a second time.
  material.userData.litFace = true;
  addToShader(material, "onPaper", (shader) => {
    lightsPaper(shader, light);
    shader.uniforms.uVeil = veil;
    shader.fragmentShader = "uniform vec4 uVeil;\n" + shader.fragmentShader.replace("#include <opaque_fragment>", `outgoingLight = mix(outgoingLight * lightOnPaper(), uVeil.rgb, uVeil.a);
#include <opaque_fragment>`);
  });
  return material;
}

export const veilOf = ({ shade }) => ({ value: new THREE.Vector4(shade.r, shade.g, shade.b, 0) });

// The soft dark on the ground under a thing that stands there or hangs over it, a little away from the light. So wide it suits a stack.
let blot = null;
export function shadowUnder(palette, wide = 27) {
  blot ||= painted(128, 128, (g, w, h) => {
    const spread = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    for (const [at, share] of [[0, 1], [0.35, 0.72], [0.65, 0.26], [1, 0]]) spread.addColorStop(at, `rgba(0, 0, 0, ${share})`);
    g.fillStyle = spread;
    g.fillRect(0, 0, w, h);
  });
  const full = palette.lightRoom ? 0.4 : 0.85;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(wide, wide).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: blot, transparent: true, opacity: full, depthWrite: false })
  );
  mesh.renderOrder = -0.4;
  Object.assign(mesh.userData, { ambient: true, emits: true, tall: 0 });
  return {
    mesh,
    // `much` is how much of the thing is there to throw it.
    fall({ x, z }, much = 1) {
      mesh.position.set(x - 3, 0.09, z - 3);
      mesh.material.opacity = full * much;
      mesh.visible = much > 0;
    }
  };
}

// --- words ---

// What an act says, one name at a time. They are on tags of note paper, because what stands behind them is full of words already. What it is
// handed is in names.js.
export function says(act, group, palette, tones, names) {
  const tag = (words, sub) => {
    const plate = nameplate(words, sub, palette.accents[0], palette.deep, 40, true);
    Object.assign(plate.userData, { primary: true, tag: { paper: hex(tones.note), ink: hex(tones.onNote) } });
    plate.show = (shown) => { plate.material.opacity = shown ? 1 : 0; };
    group.add(plate);
    return plate;
  };
  return oneAtATime(tag, names, { act, colour: palette.accents[act] });
}

// --- shapes ---

// Several shapes that share a picture as one, so they are one draw call.
export function joined(shapes) {
  const [at, looks, order] = [[], [], []];
  for (const { attributes, index } of shapes) {
    const from = at.length / 3;
    at.push(...attributes.position.array);
    looks.push(...attributes.uv.array);
    for (const corner of index.array) order.push(corner + from);
  }
  const one = new THREE.BufferGeometry()
    .setAttribute("position", new THREE.Float32BufferAttribute(at, 3))
    .setAttribute("uv", new THREE.Float32BufferAttribute(looks, 2));
  one.setIndex(order);
  return one;
}
