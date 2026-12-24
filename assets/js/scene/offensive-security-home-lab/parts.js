// ABOUTME: Short ways to put things together out of boxes and tubes: everything in the Home Lab's world that is not one of the desk's models.
// ABOUTME: Parts are gathered in a list first and become one mesh, so a whole street costs one draw.
import { THREE, addToShader, assembled, painted } from "../kit.js";
import { litBy } from "./light.js";

const boxes = new Map();
export const boxOf = (w, h, d) => {
  const key = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}`;
  if (!boxes.has(key)) boxes.set(key, new THREE.BoxGeometry(w, h, d));
  return boxes.get(key);
};
const tubes = new Map();
// A tube along z.
export const tube = (r, long, sides = 20) => {
  const key = `${r}|${long}|${sides}`;
  if (!tubes.has(key)) tubes.set(key, new THREE.CylinderGeometry(r, r, long, sides).rotateX(Math.PI / 2));
  return tubes.get(key);
};

// A shape out of flat lists of numbers: by name, a list and how many of it belong to one point.
export function shapeOf(lists, index) {
  const shape = new THREE.BufferGeometry();
  for (const [name, [numbers, size]] of Object.entries(lists)) shape.setAttribute(name, new THREE.Float32BufferAttribute(numbers, size));
  if (index) shape.setIndex(index);
  return shape;
}

// A list of parts. `add(tone, edge)` gives a way to put boxes in it: (w, h, d, x, y, z, turn).
export function partList() {
  const parts = [];
  return {
    parts,
    add: (tone, edge) => (w, h, d, x, y, z, turn) => parts.push({ shape: boxOf(w, h, d), at: [x, y, z], turn, tone, edge }),
    put: (shape, at, tone, edge, turn) => parts.push({ shape, at, turn, tone, edge })
  };
}
// The list as one mesh with its edges drawn, lit by a rig.
export function builtOf(list, rig, lineColour, lineStrong) {
  const body = assembled(list.parts, lineColour, lineStrong);
  litBy(body.material, rig);
  return body;
}

// The corners of a flat square, as two triangles.
export const TWO_TRIANGLES = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];

// Flat surfaces that give their own light and change together, as one mesh: [w, h, at, turn] each.
export function lightsOf(pieces, colour) {
  const at = [];
  const slot = new THREE.Object3D();
  const point = new THREE.Vector3();
  for (const [w, h, middle, turn = [0, 0, 0]] of pieces) {
    slot.position.set(...middle);
    slot.rotation.set(...turn);
    slot.updateMatrix();
    for (const [u, v] of TWO_TRIANGLES) at.push(...point.set((u - 0.5) * w, (v - 0.5) * h, 0).applyMatrix4(slot.matrix).toArray());
  }
  const mesh = new THREE.Mesh(shapeOf({ position: [at, 3] }), new THREE.MeshBasicMaterial({ color: colour }));
  mesh.material.userData.litFace = true;
  mesh.userData.emits = true;
  return mesh;
}

// The light round many small lamps at night, as one mesh of squares that turn to the reader.
export function halosOf(places, colour, size, strong) {
  const [at, uv, corner] = [[], [], []];
  for (const place of places) {
    for (const [u, v] of TWO_TRIANGLES) {
      at.push(...place);
      uv.push(u, v);
      corner.push((u - 0.5) * size, (v - 0.5) * size);
    }
  }
  const map = painted(128, 128, (g, w) => {
    const spread = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    for (const [from, a] of [[0, 1], [0.12, 0.6], [0.35, 0.22], [0.7, 0.05], [1, 0]]) spread.addColorStop(from, `rgba(255,255,255,${a})`);
    g.fillStyle = spread;
    g.fillRect(0, 0, w, w);
  });
  const material = new THREE.MeshBasicMaterial({ map, color: colour, transparent: true, opacity: strong, depthWrite: false, blending: THREE.AdditiveBlending });
  addToShader(material, "halos", (shader) => {
    shader.vertexShader = "attribute vec2 aCorner;\n" + shader.vertexShader.replace("#include <project_vertex>", `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
  mvPosition.xy += aCorner;
  gl_Position = projectionMatrix * mvPosition;`);
  });
  const mesh = new THREE.Mesh(shapeOf({ position: [at, 3], uv: [uv, 2], aCorner: [corner, 2] }), material);
  mesh.userData.ambient = mesh.userData.emits = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}
