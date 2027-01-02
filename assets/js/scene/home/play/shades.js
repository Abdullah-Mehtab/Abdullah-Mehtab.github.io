// ABOUTME: The shadows of the four other cats. Each is filmed like Cassie, by the lamp that throws its shadow and from under the floor, and all of them share two pictures, a quarter each. The paint of house and city looks up in them how much light a place still gets (underOthers in shading.js).
// ABOUTME: A cat that is not drawn is not filmed either, and its place in the list says that it is not there.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { filmed } from "../coat.js";

const MANY = 4, CORNERS = [[0, 0], [1, 0], [0, 1], [1, 1]], matrices = () => Array.from({ length: MANY }, () => new THREE.Matrix4()), fours = () => Array.from({ length: MANY }, () => new THREE.Vector4());
// Handed to the paint of house and city. uKinSpot: where each stands, and how far round it one has to look (0: not at all). uKinDeep: how much of the world its two films show. uKinKey: how dark its shadow from a lamp is and that from the sun, how large the cat is, and how low the floor under it lies.
export const SHADES = { uKinShade: { value: null }, uKinUnder: { value: null }, uKinShadeFrom: { value: matrices() }, uKinUnderFrom: { value: matrices() }, uKinSpot: { value: fours() }, uKinDeep: { value: fours() }, uKinKey: { value: fours() } };

export function shadesOfOthers() {
  const film = filmed(1024), below = filmed(512), none = () => { for (const spot of SHADES.uKinSpot.value) spot.w = 0; }; SHADES.uKinShade.value = film.depthTexture; SHADES.uKinUnder.value = below.depthTexture; none();
  return {
    none,
    // The place of one cat among them (n): what coat.js films it with. key: where lit.js writes how dark its shadow is.
    of(n) {
      const at = (name) => ({ value: SHADES[name].value[n] }), house = { uCatShade: {}, uCatUnder: {}, uCatShadeFrom: at("uKinShadeFrom"), uCatUnderFrom: at("uKinUnderFrom"), uCatSpot: { value: new THREE.Vector4() }, uCatDeep: at("uKinDeep") }, key = new THREE.Vector2(), spot = SHADES.uKinSpot.value[n], says = SHADES.uKinKey.value[n];
      return { key, hides() { spot.w = 0; }, films(renderer, coat, wide, ground, size, low) { coat.cast(renderer, wide, ground, house, 0.55 * size, { film, below, corner: CORNERS[n] }); const { x, y, z } = house.uCatSpot.value; spot.set(x, y, z, 1.25 * size); says.set(key.x, key.y, size, low); } };
    }
  };
}
