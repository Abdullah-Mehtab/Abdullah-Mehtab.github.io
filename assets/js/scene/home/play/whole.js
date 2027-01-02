// ABOUTME: The house from all sides, for whoever walks about it with Cassie: its back, the doors to the terraces, the stairs to the roofs, and the small things that stand loose. The page's own house only has what one sees from the street, so this one takes its place while she is played.
// ABOUTME: What moves by itself or is painted stays the page's (life.js, paint.js): its places are taken over frame by frame, and its pictures are the same ones.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { lightsOf, planHouse, shapeParts, unpack, unpacked } from "../house.js";
import { PUFFS, ROUND, bulbs, steam } from "../glow.js";
import { leavesOf } from "../leaves.js";
import { shadersOf, turn } from "../warm.js";
import { fetched, later } from "./city.js";
import { ROCKS } from "./answers.js";
import { SHADES } from "./shades.js";

// The page's house was lit without the city round it, and what that changes is different in every room and on every wall. So in the first moments it still stands there and thins out dot by dot, and this house and the city show in the dots that it gives up
// (HANDOVER in shading.js). What both have is in the same places, so one picture turns into the other. Its paints are the page's own, light and all, only told that they go.
function goingPage({ house, night, shows }, between, comes) {
  const things = [...Object.values(house.parts), house.leaves.mesh], pages = things.map(({ material }) => material), [roofs, , stars] = night.painted, paints = new Map([...new Set(pages)].map((page) => {
    const { vertexShader, fragmentShader, side, defines, uniforms, uniformsGroups } = page; return [page, Object.assign(new THREE.ShaderMaterial({ vertexShader, fragmentShader, side, defines: { ...defines, PLAYED: 1 }, uniforms: { ...uniforms, ...ROCKS, ...SHADES, uBetween: between, uComes: comes, uGoes: { value: 1 } } }), { uniformsGroups })];
  }));
  // On its way to her the camera looks down before the place where the page's road ends. The last piece of the road once more, the other way round as in a mirror, goes on from there.
  const { attributes, triangles, table, low } = house, place = attributes.position.array, ids = triangles.array, { start, count } = house.parts.house.geometry.drawRange, [high, deep] = [1, 2].map((k) => (t) => [0, 1, 2].map((i) => place[ids[t + i] * 3 + k])), last = []; let end = 0;
  for (let t = start; t < start + count; t += 3) end = Math.max(end, ...deep(t)); for (let t = start; t < start + count; t += 3) if (Math.max(...deep(t)) === end && new Set(high(t)).size === 1) last.push(...ids.subarray(t, t + 3));
  const road = new THREE.Mesh(new THREE.BufferGeometry(), paints.get(house.parts.house.material)); for (const [name, attribute] of Object.entries(attributes)) road.geometry.setAttribute(name, attribute); road.geometry.setIndex(last); road.scale.z = -1; road.position.z = 2 * ((end * table.span) / 65535 + low.z); road.frustumCulled = road.visible = false;
  return { road, paints: new Set(paints.values()),
    // The painted roofs behind the page's house go pale instead, and are behind everything meanwhile. Its stars go out one after the other.
    begins() { shows(false); for (const one of [house.group, house.leaves.mesh, roofs, stars, road]) one.visible = true; things.forEach((one, i) => { one.material = paints.get(pages[i]); }); Object.assign(roofs.material, { depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor }); },
    pales(much, starless) { roofs.material.blendAlpha = 1 - much; stars.geometry.setDrawRange(0, Math.round((1 - starless) * stars.geometry.attributes.position.count)); },
    ends() { if (!road.visible) return; road.visible = false; things.forEach((one, i) => { one.material = pages[i]; }); Object.assign(roofs.material, { depthWrite: true, blending: THREE.NormalBlending }); stars.geometry.setDrawRange(0, Infinity); shows(false); }
  };
}

// between: the middle of the cat, and what may thin out before her (uBetween in house.js). comes: how much of the game is there (HANDOVER in shading.js). day: whether the page's colours make it day. clears: takes what has to be done when it cannot be finished.
export async function wholeHouse(hands, between, comes, day, clears) {
  const { shared, renderer, camera, scene, house, glow, vapour } = hands, own = { ...shared, ...ROCKS, ...SHADES, uBetween: between, uComes: comes, uGoes: { value: 0 } }, asked = ["house.bin.gz", "house-leaves.bin.gz"].map((name) => later(fetched(name).then(unpacked))), table = JSON.parse(await (await fetched("house.json")).text()), whole = planHouse(table, own, { PLAYED: 1 }), { group, parts } = whole, lights = lightsOf(fetched, own, renderer, day), first = later(lights.first); clears.push(lights.end);
  const mine = Object.entries(house.parts).map(([name, page]) => ({ page, here: parts[name] })); if (mine.some(({ here }) => !here)) throw new Error("the house from all sides lacks a part of the page's house");
  for (const { page, here } of mine) if (page.userData.paint) here.material.uniforms.uPicture = page.material.uniforms.uPicture;
  const lamps = bulbs([...table.glows, ...table.marks.filter(({ what }) => what === "glow").map(({ at, size, room }) => [...at, size, room, 0])], own, ROUND), tea = steam(table.marks, own, PUFFS);          // as loud and as pale as the page has them
  Object.assign(lamps.points.material.uniforms, { uHighAtOne: glow.uniforms.uHighAtOne, uLoud: glow.uniforms.uLoud }); Object.assign(tea.points.material.uniforms, { uHighAtOne: vapour.uniforms.uHighAtOne, uInk: vapour.uniforms.uInk });
  const lists = await unpack(await asked[0], table.corners, table.triangles, turn); shapeParts(parts, lists); await turn(); const leaves = leavesOf(await asked[1], table, own, { PLAYED: 1 }); await turn(); const page = goingPage(hands, between, comes); group.add(leaves.mesh, lamps.points, tea.points, page.road);
  await Promise.all([group, new THREE.Group().add(...[...page.paints].map((paint) => new THREE.Mesh(page.road.geometry, paint)))].map((things) => shadersOf(renderer, camera, things, scene))); await first; lights.rest.catch((problem) => console.error("The light of the house could not be loaded, so it stays even:", problem));
  return Object.assign(whole, {
    lists, lights, page,
    // at: the middle of the cat; how: how much she stirs the leaves round her, 0 to 1. They are still again a moment after she has gone.
    rustles(dt, { x, y, z }, how) { const { hand } = leaves; hand.set(x, y, z, hand.w + (how - hand.w) * (1 - Math.exp(-dt * (how > hand.w ? 12 : 2)))); },
    // Everything that moves stands where the page has it, and what the page has put away is not here either.
    follow() { for (const { page, here } of mine) { here.position.copy(page.position); here.quaternion.copy(page.quaternion); here.scale.copy(page.scale); here.visible = !page.userData.off; } }
  });
}
