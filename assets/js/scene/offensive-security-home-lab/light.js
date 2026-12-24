// ABOUTME: The tones and the light of the Home Lab's world, on every theme: a few lamps that are really there, worked out for each dot
// ABOUTME: from which way its surface faces. Nothing casts a shadow; what stands on the ground has its shade painted under it.
import { THREE, addToShader, glow, painted } from "../kit.js";

// The attacker's light, the same on every theme. Everything else takes the theme's colours.
export const PURPLE = new THREE.Color(0xa070ff);
export const BRIGHT_PURPLE = new THREE.Color(0xc4a2ff);
// The light of somebody at home: the windows and the street lamps, until the attacker has the house.
const WARM = new THREE.Color(0xffdcae);

// --- tones ---

export function tonesOf({ lightRoom: day, face, ink, deep, accents }) {
  const mix = (a, b, k) => a.clone().lerp(b, k);
  const grey = (k) => { const c = mix(face, ink, k); const hsl = c.getHSL({}); return c.setHSL(hsl.h, hsl.s * 0.55, hsl.l); };
  const white = new THREE.Color(0xffffff);
  return day
    ? {
      day, board: mix(deep, ink, 0.2), trace: mix(deep, ink, 0.42), lane: mix(deep, ink, 0.5), print: mix(deep, ink, 0.62),
      metal: mix(white, ink, 0.2), dark: mix(deep, ink, 0.55), wall: mix(white, ink, 0.05), roof: mix(white, ink, 0.34), trim: mix(white, ink, 0.16),
      black: mix(deep, ink, 0.78), chip: mix(deep, ink, 0.62), desk: mix(white, ink, 0.14), machine: mix(white, ink, 0.42), room: mix(white, ink, 0.1),
      line: ink.clone(), caption: ink.clone(), window: mix(ink, deep, 0.3), sign: white, lamp: white, sky: white
    }
    : {
      day, board: grey(0.05), trace: grey(0.2), lane: grey(0.34), print: grey(0.55),
      metal: grey(0.3), dark: grey(0.03), wall: grey(0.36), roof: grey(0.15), trim: grey(0.56),
      black: grey(0.02), chip: grey(0.05), desk: grey(0.12), machine: grey(0.07), room: grey(0.13),
      line: ink.clone(), caption: ink.clone().multiplyScalar(2.2),
      window: WARM.clone(), sign: WARM.clone(), lamp: WARM.clone().lerp(white, 0.25), sky: mix(ink, accents[0], 0.18)
    };
}

// --- the lamps ---

const LAMPS = 12;
// A place's light: what comes from the sky, from the ground and from one side, as shares of a room's, and up to twelve lamps, all of them out.
export function makeRig(palette, { sky = 1, bounce = 1, key = 1 } = {}) {
  const day = palette.lightRoom;
  const level = (k, colour = new THREE.Color(1, 1, 1)) => ({ value: colour.clone().multiplyScalar(k) });
  const cool = palette.ink.clone().lerp(palette.accents[0], 0.25);
  return {
    uSky: day ? level(0.72) : level(0.17 * sky, cool),
    uBounce: day ? level(0.52) : level(0.1 * bounce, cool),
    uKey: day ? level(0.3) : level(0.27 * key, cool),
    uKeyFrom: { value: new THREE.Vector3(0.36, 0.62, 0.7).normalize() },
    uLampAt: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, 0, 0, 1)) },
    uLampGives: { value: Array.from({ length: LAMPS }, () => new THREE.Color(0, 0, 0)) }
  };
}
export function setLamp(rig, i, at, reach, colour, strong) {
  rig.uLampAt.value[i].set(at.x, at.y, at.z, reach);
  rig.uLampGives.value[i].copy(colour).multiplyScalar(strong);
}

// Lights a material by a rig. What is painted on it is taken as the colour of the surface.
export function litBy(material, rig) {
  material.userData.litFace = true;
  addToShader(material, "townLight", (shader) => {
    Object.assign(shader.uniforms, rig);
    shader.vertexShader = "varying vec3 vAt;\n" + shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
  vec4 at_ = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    at_ = instanceMatrix * at_;
  #endif
  vAt = (modelMatrix * at_).xyz;`);
    shader.fragmentShader = `
uniform vec3 uSky; uniform vec3 uBounce; uniform vec3 uKey; uniform vec3 uKeyFrom;
uniform vec4 uLampAt[${LAMPS}]; uniform vec3 uLampGives[${LAMPS}];
varying vec3 vAt;
vec3 townLight() {
  vec3 out_ = normalize(cross(dFdx(vAt), dFdy(vAt)));
  vec3 sum = mix(uBounce, uSky, out_.y * 0.5 + 0.5) + uKey * max(dot(out_, uKeyFrom), 0.0);
  for (int i = 0; i < ${LAMPS}; i++) {
    if (dot(uLampGives[i], vec3(1.0)) <= 0.0) continue;
    vec3 to = uLampAt[i].xyz - vAt;
    float far2 = dot(to, to) / (uLampAt[i].w * uLampAt[i].w);
    float faces = max(dot(out_, normalize(to)) * 0.88 + 0.12, 0.0);
    sum += uLampGives[i] * faces / ((1.0 + far2) * (1.0 + far2));
  }
  return sum;
}
` + shader.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight *= townLight();\n#include <opaque_fragment>");
  });
  return material;
}

// --- light that can be seen ---

export function halo(colour, size, strong, day) {
  const sprite = glow(colour, day ? size * 0.5 : size, day ? strong * 0.5 : strong);
  if (day) sprite.material.blending = THREE.NormalBlending;
  sprite.userData.ambient = true;
  return sprite;
}

// Light in the air: a cone that starts at `from`, thickest where the reader looks through most of it, and gone at its far end.
export function beamOf(colour, from, day) {
  const blending = day ? THREE.NormalBlending : THREE.AdditiveBlending;
  const material = new THREE.MeshBasicMaterial({ color: colour, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending });
  addToShader(material, "beamInTheAir", (shader) => {
    const vary = "varying float vFar; varying vec3 vOut; varying vec3 vSeen;\n";
    shader.vertexShader = vary + shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
  vFar = position.z; vOut = normalMatrix * normal; vSeen = mvPosition.xyz;`);
    shader.fragmentShader = vary + shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
  float faces = abs(dot(normalize(vOut), normalize(vSeen)));
  diffuseColor.a *= pow(1.0 - clamp(vFar, 0.0, 1.0), 1.1) * faces * faces;`);
  });
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 40, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), material);
  mesh.userData.emits = mesh.userData.ambient = true;
  mesh.position.copy(from);
  // `goal` is a place in the world, `far` how long the light is, `wide` how much it opens.
  mesh.aim = (goal, far, wide, strong) => { mesh.lookAt(goal); mesh.scale.set(far * wide, far * wide, far); material.opacity = strong; };
  return mesh;
}

// --- painted surfaces ---

export const picture = (w, h, draw) => {
  const texture = painted(w, h, draw);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};
export const css = (colour, a = 1) => {
  const c = colour.clone().convertLinearToSRGB();
  return `rgba(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}, ${a})`;
};
// Paints a rectangle that goes from one strength of white to the next, from its foot to its top.
export const risingLight = (stops) => (g, w, h) => {
  const up = g.createLinearGradient(0, h, 0, 0);
  for (const [at, a] of stops) up.addColorStop(at, `rgba(255,255,255,${a})`);
  g.fillStyle = up;
  g.fillRect(0, 0, w, h);
};
