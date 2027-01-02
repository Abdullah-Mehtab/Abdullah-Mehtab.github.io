// ABOUTME: What stands round the house, loaded only when somebody plays Cassie: the street before it, the yard behind it, the neighbours, the roofs, the city far away. It has a sheet of light of its own, is drawn with the house's own paint, and is paler the further off it is.
// ABOUTME: Also hands the triangles of both to a thread of their own that makes the tree of what is solid (solid-aside.js).
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { lightsOf, planHouse, shapeParts, unpack, unpacked } from "../house.js";
import { PUFFS, steam } from "../glow.js";
import { ROOMS } from "../plan.js";
import { MIDDLE } from "../shading.js";
import { shadersOf, turn } from "../warm.js";
import { ROCKS } from "./answers.js";
import { SHADES } from "./shades.js";

const files = new URL("../../../../models/home/play/", import.meta.url).href;
export const fetched = async (name) => { const answer = await fetch(`${files}${name}`); if (!answer.ok) throw new Error(`${name}: ${answer.status}`); return answer.blob(); };
// For what is asked for now and taken later: whether it came is told to whoever takes it, and not to the console before that.
export const later = (promise) => { promise.catch(() => {}); return promise; };

const SMALL = /^(loose|stands|hung|lever|spill)/;
const GLINTS = 16;          // so many lamps are seen in still water, the largest ones
// A soft light round every bulb. It is drawn a little nearer than the bulb, so that the bulb does not cut it in two, and smaller the further off it is. fades: after so many metres a third of it is left; least: how many dots wide it is at the least. uPassed: a lamp across the road shines once the camera has passed it, as what it hangs on is only drawn then.
function halos(list, shared, fades, least) {
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(list.flatMap(({ at }) => at)), 3)); geometry.setAttribute("aBulb", new THREE.BufferAttribute(new Float32Array(list.flatMap(({ size, room }) => [size, room])), 2));
  const uniforms = { uRooms: shared.uRooms, uHighAtOne: { value: 1000 }, uTint: { value: new THREE.Color(1, 0.72, 0.42) }, uLoud: { value: 0.4 }, uComes: shared.uComes, uPassed: shared.uPassed }, points = new THREE.Points(geometry, new THREE.ShaderMaterial({ uniforms, defines: { ROOMS, FADES: fades.toFixed(1), LEAST: least.toFixed(1), MIDDLE: MIDDLE.toFixed(1) }, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
    vertexShader: "attribute vec2 aBulb; uniform vec4 uRooms[ROOMS]; uniform float uHighAtOne; uniform vec2 uComes; uniform float uPassed; varying float vA; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); float far = length(p.xyz); p.xyz *= max(0.2, 1.0 - (aBulb.x + 0.10) / far); gl_Position = projectionMatrix * p; gl_PointSize = clamp((0.16 + aBulb.x * 6.0) * uHighAtOne / -p.z, LEAST, 340.0); vA = uRooms[int(aBulb.y + 0.5)].x * uComes.x * (position.z > MIDDLE && position.z < uPassed ? 0.0 : 1.0) * smoothstep(0.35, 1.3, far) * exp(-far / FADES); }",
    fragmentShader: "uniform vec3 uTint; uniform float uLoud; varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0, a = pow(max(1.0 - r, 0.0), 2.8); gl_FragColor = vec4(uTint * a * vA * uLoud, 1.0); }" }));
  points.frustumCulled = false; points.renderOrder = 6; return { points, uniforms };
}
// between: the middle of the cat, and what may thin out before her (uBetween in house.js). comes: how much of the game is there (HANDOVER in shading.js). day: whether the page's colours make it day. clears: takes what has to be done when it cannot be finished.
export async function bringCity({ shared, renderer, camera, scene }, between, comes, day, clears) {
  // It has a sheet of light, a size and a table of its own. How bright the rooms are, the time and the colours of the light it shares with the house.
  const own = { ...shared, ...ROCKS, ...SHADES, uBetween: between, uComes: comes, uGoes: { value: 0 }, uHaze: { value: 0 }, uPassed: { value: 0 }, uFlood: { value: 0 }, uGlints: { value: Array.from({ length: GLINTS }, () => new THREE.Vector4(0, -99, 0, 0)) } }, asked = later(fetched("city.bin.gz").then(unpacked)), table = JSON.parse(await (await fetched("city.json")).text()), get = (name) => (name === "light-screens.webp" ? black() : fetched(name.replace("light-", "city-"))), city = planHouse(table, own, { PLAYED: 1, HAZE: 1, GLINTS }), lights = lightsOf(get, own, renderer, day), { group, parts } = city, first = later(lights.first); clears.push(lights.end);          // planned first: that is what gives it a uThere of its own
  const lists = await unpack(await asked, table.corners, table.triangles, turn), scale = table.span / 65535; shapeParts(parts, lists);
  const middle = new THREE.Vector3().setScalar(-table.span / 2); for (const entry of table.parts) {
    const { geometry } = parts[entry.name], low = [Infinity, Infinity, Infinity], top = [-Infinity, -Infinity, -Infinity];
    // What is outside the window is not drawn: each block knows how large it is, and so does every small thing that can be moved, wherever it is by then.
    if (entry.at && !SMALL.test(entry.name)) continue; for (let t = entry.start; t < entry.start + entry.count; t += 1) { const i = lists.ids[t] * 3; for (let k = 0; k < 3; k += 1) { const v = lists.place[i + k]; if (v < low[k]) low[k] = v; if (v > top[k]) top[k] = v; } } const from = entry.at ? middle : city.low, box = new THREE.Box3(new THREE.Vector3(...low).multiplyScalar(scale).add(from), new THREE.Vector3(...top).multiplyScalar(scale).add(from)); geometry.boundingBox = box; geometry.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); parts[entry.name].frustumCulled = true;
  }
  // The neighbours and all that is behind them have only the sky behind them. They come out of the haze as well: in dots alone a large wall before the sky looks like grain.
  const paints = new Map(); for (const part of Object.values(parts).filter(({ name }) => /^(neighbour|near|far|last|known)/.test(name))) { const { vertexShader, fragmentShader, defines, uniforms, uniformsGroups } = part.material; if (!paints.has(part.material)) paints.set(part.material, Object.assign(new THREE.ShaderMaterial({ vertexShader, fragmentShader, defines, uniforms: { ...uniforms, uHaze: { value: 1 } } }), { uniformsGroups })); part.material = paints.get(part.material); }
  const lit = (kind, fades, least) => halos(table.marks.filter(({ what }) => what === kind), own, fades, least), glows = [lit("glow", 90, 0), lit("farGlow", 420, 1.6), lit("lastGlow", 420, 1.6)], vapour = steam(table.marks, own, PUFFS); group.add(glows[0].points, glows[1].points, vapour.points);
  // The known places and the last roofs are drawn smaller and nearer than they are, shrunk towards an eye on the roof (place.py says where, and how many times). They go along with the camera so far that each stays where the true one would be; standing still they would slide past like toys.
  const { at: eye, smaller } = table.marks.find(({ what }) => what === "eye"), afar = new THREE.Group(); for (const [name, part] of Object.entries(parts)) if (/^(known|last|acrossWapda)/.test(name)) afar.add(part); afar.add(glows[2].points); group.add(afar);
  // What stands across the road is between the page's camera and the house. Each of it is drawn once the camera has passed its near side, a wire that reaches over to the house once it has passed the middle of the road, and so is every small thing that lies or hangs there by itself. Not what runs out of something: that is there when spills.js says so, and as long as one of these is hidden no steam rises and the lamps behind the camera have no light round them.
  const across = Object.values(parts).filter(({ name, position, userData: { at } }) => name.startsWith("across") || (at && position.z > MIDDLE && !name.startsWith("spill"))).map((part) => ({ part, near: Math.max(part.geometry.boundingBox?.min.z ?? 0, MIDDLE) }));
  await shadersOf(renderer, camera, group, scene); await first; lights.rest.catch((problem) => console.error("The light of the city could not be loaded, so it stays even:", problem));
  return Object.assign(city, { lists, lights, edge: parts.roadGround.geometry.boundingBox.max.z,          // edge: how far towards the viewer the road goes
    // marks: those of the house and of all this, with every lamp among them that has a light round it.
    mirrors(marks) { marks.filter(({ what }) => what === "glow").sort((a, b) => b.size - a.size).slice(0, GLINTS).forEach(({ at, size }, i) => own.uGlints.value[i].set(...at, size)); },
    sees(highAtOne) { for (const { uniforms } of [...glows, vapour]) uniforms.uHighAtOne.value = highAtOne; },
    dusk(night) { own.uFlood.value = Number(night); for (const { points } of glows) points.visible = night; },
    begins() { for (const { part } of across) part.visible = false; },
    follows({ x, y, z }) { afar.position.set(x - eye[0], y - eye[1], z - eye[2]).multiplyScalar(1 - 1 / smaller); let all = true; for (const { part, near } of across) { part.visible ||= z < near; all &&= part.visible; } vapour.points.visible = all; own.uPassed.value = all ? 0 : z; }
  });
}
async function black() { const c = new OffscreenCanvas(8, 8); c.getContext("2d").fillRect(0, 0, 8, 8); return c.convertToBlob(); }

// The tree of everything solid in the house and the city, made on a thread of its own: it takes a second or so. all: [{ table, lists }].
export function treeOf(all) {
  return new Promise((tell, fail) => {
    const aside = new Worker(new URL("./solid-aside.js", import.meta.url), { type: "module" }); aside.onmessage = ({ data }) => { aside.terminate(); tell(data); }; aside.onerror = (problem) => { aside.terminate(); fail(new Error(problem.message || "the thread for what is solid could not be started")); };
    aside.postMessage(all.map(({ table, lists: { place, what, ids } }) => ({ table: { parts: table.parts.map(({ name, start, count, at, inside }) => ({ name, start, count, at, inside })), span: table.span, low: table.low, marks: (table.marks || []).filter(({ what: w }) => w === "holds") }, lists: { place, what, ids } })));
  });
}
