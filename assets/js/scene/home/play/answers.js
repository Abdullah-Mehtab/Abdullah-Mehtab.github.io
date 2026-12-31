// ABOUTME: What is built in and answers Cassie all the same: a jar on a counter, a kettle, a shoe, a flower pot. When her paw hits one it rocks on the edge of its foot, sounds of what it is made of, and stands still again. What really comes loose is in things.js.
// ABOUTME: They are part of the house and of the city, and stay that. Of all their corners only those in the box round the thing she has hit are moved, where they are drawn (rocked in house.js), so it costs nothing while nothing rocks.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { clamp, wrap } from "../way.js";
import { KINDS } from "./things.js";

// Handed to the paint of house and city (house.js says what is in them).
export const ROCKS = { uRockAt: { value: new THREE.Vector4() }, uRockBox: { value: new THREE.Vector4() }, uRockLeaves: { value: 0 } };

// What they sound like, in the numbers of things.js: cardboard, things with a plug, shoes, straw, a drum of steel, the bell of a bicycle, a full sack.
const SOUNDS = { ...KINDS, box: { tones: [210, 420], rings: 0.035, knock: 0.95, loud: 0.45 }, plastic: { tones: [980, 2240], rings: 0.03, knock: 0.9, loud: 0.35 }, shoe: { tones: [150, 330], rings: 0.04, knock: 0.95, loud: 0.45 }, straw: { tones: [700, 1500], rings: 0.03, knock: 0.95, loud: 0.3 }, drum: { tones: [118, 236, 410, 880], rings: 0.30, knock: 0.55, loud: 0.75 }, bell: { tones: [2640, 5310, 7900], rings: 0.55, knock: 0.12, loud: 0.5 }, sack: { tones: [95, 170], rings: 0.05, knock: 0.97, loud: 0.5 } };
// What it sounds like, the middle of its foot (x, y, z), half as wide as it is, its height, half as deep, all in metres. A last 0: it only sounds, because its cable would be torn off. tools/check-site.mjs notices when one no longer fits the shapes.
const THINGS = [
  // the kitchen
  ["wood", -7.748, -0.003, -1.5, 0.272, 0.923, 0.249], ["wood", -5.992, -0.003, -1.55, 0.272, 0.923, 0.249], ["cup", -4.36, 1.868, -3.33, 0.132, 0.114, 0.132], ["box", -3.98, 1.868, -3.38, 0.152, 0.174, 0.122],
  // the study
  ["wood", -5.4, 3.297, -2.648, 0.242, 0.923, 0.266], ["tin", -3.62, 3.774, -3.61, 0.092, 0.294, 0.09], ["pot", -7.88, 3.298, -2.5, 0.211, 0.346, 0.208],
  // the bedroom
  ["wood", 6.01, 3.297, -2.396, 0.303, 0.923, 0.315], ["box", 3.66, 3.298, -1.75, 0.182, 0.324, 0.252], ["wood", 3.535, 3.291, -0.935, 0.099, 0.863, 0.051], ["plastic", 6.138, 3.312, -1.367, 0.097, 0.038, 0.063, 0], ["plastic", 5.106, 3.312, -1.096, 0.214, 0.054, 0.188],
  // the workshop
  ["tin", 3.7, -0.002, -1.6, 0.192, 0.464, 0.192], ["plastic", 4.18, 0.898, -3.52, 0.3, 0.514, 0.095], ["plastic", 4.872, 0.893, -3.29, 0.303, 0.227, 0.154], ["wood", 6.08, 0.898, -3.3, 0.172, 0.264, 0.122],
  // the hall
  ["shoe", 11.325, 0.088, -3.6, 0.047, 0.104, 0.137], ["shoe", 11.435, 0.088, -3.6, 0.047, 0.104, 0.137], ["shoe", 11.645, 0.088, -3.6, 0.047, 0.104, 0.137], ["shoe", 11.755, 0.088, -3.6, 0.047, 0.104, 0.137], ["shoe", 12.005, 0.088, -3.6, 0.047, 0.104, 0.137], ["shoe", 12.115, 0.088, -3.6, 0.047, 0.104, 0.137], ["shoe", 11.425, 0.328, -3.6, 0.047, 0.104, 0.137], ["shoe", 11.535, 0.328, -3.6, 0.047, 0.104, 0.137], ["shoe", 11.845, 0.328, -3.6, 0.047, 0.104, 0.137], ["shoe", 11.955, 0.328, -3.6, 0.047, 0.104, 0.137], ["clay", 12.878, -0.002, -2.7, 0.172, 0.885, 0.142], ["pot", 8.78, -0.002, -1.5, 0.222, 0.364, 0.219],
  // the garage
  ["tin", -8.94, -0.002, -1.35, 0.165, 0.414, 0.133], ["tin", -8.92, -0.001, -2.747, 0.343, 0.883, 0.274],
  // the courtyard
  ["pot", -2.72, -0.002, -0.62, 0.222, 0.364, 0.218], ["pot", 2.9, -0.002, -2.2, 0.167, 0.275, 0.165],
  // the terraces and the roof behind
  ["pot", -12.6, 3.298, -0.7, 0.2, 0.328, 0.197], ["pot", -9.2, 3.298, -0.8, 0.2, 0.328, 0.197], ["pot", 9.3, 3.298, -0.7, 0.2, 0.328, 0.197], ["pot", 12.5, 3.298, -0.8, 0.2, 0.328, 0.197], ["tin", -12.914, 3.31, -7.727, 0.186, 0.347, 0.394], ["tin", -12.98, 3.298, -6.899, 0.12, 0.303, 0.12], ["pot", -12.8, 3.298, -8.6, 0.19, 0.309, 0.186], ["pot", -10.2, 3.298, -8.7, 0.19, 0.309, 0.186], ["pot", 10.3, 3.298, -8.65, 0.189, 0.309, 0.186], ["pot", 11.361, 3.298, -8.65, 0.189, 0.309, 0.186], ["pot", 12.68, 3.306, -8.65, 0.189, 0.301, 0.186],
  // the roofs
  ["clay", 5.2, 6.606, -7.55, 0.152, 0.046, 0.162], ["clay", -7.351, 6.598, -7.05, 0.11, 0.034, 0.11], ["pot", -7.4, 6.598, -0.6, 0.19, 0.31, 0.186], ["pot", 1.35, 6.606, -8.88, 0.19, 0.302, 0.187], ["pot", 2.05, 6.598, -8.88, 0.19, 0.31, 0.187], ["pot", 3.35, 6.598, -8.88, 0.19, 0.31, 0.187], ["pot", 4, 6.598, -8.6, 0.19, 0.31, 0.186],
  // the yard
  ["shoe", 1.339, -0.001, -9.74, 0.048, 0.076, 0.129], ["shoe", 1.471, -0.001, -9.805, 0.056, 0.076, 0.127], ["iron", 8.42, -0.001, -16.82, 0.159, 0.602, 0.158], ["drum", 7.759, -0.001, -16.72, 0.295, 0.995, 0.295], ["bell", 6.088, 0, -16.752, 0.949, 1.018, 0.283], ["straw", 14.15, 0.289, -16.833, 0.085, 0.084, 0.093], ["pot", 10.503, -0.001, -16.78, 0.175, 0.854, 0.171], ["pot", 10.92, -0.001, -16.76, 0.131, 0.247, 0.131], ["pot", 11.474, -0.001, -16.699, 0.266, 0.992, 0.271], ["pot", 11.88, -0.001, -16.76, 0.14, 0.266, 0.14], ["pot", 12.28, -0.001, -16.78, 0.151, 0.286, 0.151], ["pot", 13.7, -0.001, -3.05, 0.152, 0.286, 0.152], ["wood", 15.64, -0.003, -8.68, 0.277, 0.296, 0.214], ["wood", 15.068, -0.003, -8.71, 0.27, 0.602, 0.202],
  // the street
  ["drum", 23.08, -0.086, 10.12, 0.292, 0.863, 0.288], ["iron", 4.62, -0.001, 11.73, 0.161, 0.575, 0.162], ["tin", 5.2, 0.138, 11.46, 0.129, 0.362, 0.132], ["tin", 5.269, 0.897, 11.595, 0.163, 0.292, 0.114], ["tin", 5.556, 0.805, 11.635, 0.132, 0.118, 0.179], ["jar", 5.82, 0.797, 11.746, 0.069, 0.227, 0.068], ["cup", 5.958, 0.797, 11.758, 0.064, 0.15, 0.054], ["iron", 13.234, 0.751, 8.85, 0.187, 0.198, 0.132], ["iron", 13.06, 0.747, 8.685, 0.053, 0.06, 0.05], ["box", 12.872, 0.747, 8.862, 0.097, 0.043, 0.133], ["fruit", 12.369, 0.755, 8.807, 0.351, 0.187, 0.158], ["wood", -4.381, -0.003, 11.775, 0.253, 0.296, 0.194], ["wood", -4.37, -0.004, 11.326, 0.268, 0.302, 0.198],
  // the store
  ["tin", -4.5, 0.158, 15.02, 0.129, 0.694, 0.129], ["tin", -3.925, 0.629, 13.26, 0.071, 0.237, 0.07], ["tin", -3.773, 0.629, 13.259, 0.07, 0.237, 0.07], ["tin", -3.627, 0.629, 13.264, 0.07, 0.237, 0.069], ["box", -3.165, 0.629, 13.26, 0.108, 0.303, 0.079], ["box", -3.331, 0.629, 13.26, 0.055, 0.153, 0.079], ["tin", -3.2, 0.268, 13.305, 0.185, 0.207, 0.115], ["box", -2.8, 0.629, 13.278, 0.089, 0.253, 0.107], ["box", -2.529, 0.629, 13.278, 0.177, 0.253, 0.107], ["soft", -3.77, 0.268, 13.286, 0.192, 0.171, 0.101], ["soft", -2.744, 0.268, 13.295, 0.113, 0.136, 0.115], ["soft", -2.488, 0.268, 13.297, 0.111, 0.18, 0.112], ["jar", -2.94, 1.057, 13.585, 0.087, 0.289, 0.089], ["jar", -2.755, 1.057, 13.585, 0.087, 0.289, 0.089], ["jar", -2.57, 1.058, 13.585, 0.087, 0.287, 0.089], ["wood", -3.301, 0.156, 14.6, 0.175, 0.426, 0.175], ["straw", -0.393, 0.16, 16.244, 0.126, 1.062, 0.089], ["straw", -0.006, 0.156, 16.226, 0.104, 1.063, 0.089], ["sack", -0.205, 0.158, 13.65, 0.229, 0.594, 0.215], ["sack", -0.197, 0.158, 13.097, 0.229, 0.777, 0.216], ["sack", -0.201, 0.158, 14.196, 0.226, 0.784, 0.218], ["tin", -4.472, 0.609, 16.023, 0.087, 0.273, 0.086], ["tin", -4.107, 0.609, 16.026, 0.086, 0.273, 0.086], ["tin", -3.925, 0.609, 16.026, 0.085, 0.273, 0.087], ["tin", -3.742, 0.609, 16.028, 0.086, 0.273, 0.086], ["tin", -3.56, 0.609, 16.028, 0.086, 0.273, 0.086], ["tin", -3.381, 0.609, 16.029, 0.081, 0.223, 0.083], ["tin", -3.207, 0.609, 16.02, 0.081, 0.223, 0.082], ["tin", -3.029, 0.609, 16.019, 0.082, 0.223, 0.081], ["tin", -2.795, 0.609, 16.023, 0.08, 0.273, 0.079], ["tin", -2.626, 0.609, 16.023, 0.08, 0.273, 0.079], ["tin", -2.458, 0.609, 16.018, 0.079, 0.273, 0.079], ["tin", -2.306, 0.609, 16.007, 0.061, 0.153, 0.062], ["tin", -2.171, 0.609, 16.001, 0.063, 0.302, 0.064], ["tin", -2.039, 0.609, 16.006, 0.062, 0.153, 0.061], ["tin", -1.906, 0.609, 16, 0.063, 0.302, 0.066], ["box", -1.762, 0.609, 16.03, 0.055, 0.279, 0.097], ["box", -1.536, 0.609, 16.03, 0.055, 0.333, 0.097], ["tin", -2, 0.188, 16.063, 0.125, 0.355, 0.125], ["tin", -1.745, 0.188, 16.063, 0.124, 0.355, 0.124], ["soft", -1.415, 0.182, 16.022, 0.133, 0.3, 0.064], ["box", -2.321, 0.188, 16.089, 0.167, 0.318, 0.149], ["box", -3.197, 0.188, 16.09, 0.255, 0.338, 0.148], ["box", -3.705, 0.188, 16.089, 0.227, 0.277, 0.152]
];
// How far one tips at first: this much if it is as large as a jar on the counter (JAR, cubic metres), less the larger it is, and sacks and cloth hardly at all. Radians.
const [LEANS, LEAST, MOST, JAR, LIMP] = [0.13, 0.016, 0.17, 0.008, { sack: 0.25, soft: 0.3 }];
// Each time it comes down on its foot it keeps this share of its speed. What would tip less than STILL (radians) stands. Her paw comes from the side, and so it tips across her way (ACROSS, radians off it): tipping away from her it would hardly be seen from behind her.
// SIDE: what stands so close beside another (metres) gets no further towards it than CLINKS at its top (metres).
const [KEEPS, STILL, ACROSS, SIDE, CLINKS, G] = [0.66, 0.0035, 1.15, 0.04, 0.02, 9.81];
// Metres: how high over her feet her paw gets, on her hind legs too, and how high with ease; how low something is on which she looks down; how far from her middle it may be; by how much further off the thing counts that she has hit last, and how far she may have gone meanwhile.
const [HIGH, EASY, FLAT, FAR, OTHER, STAYS] = [0.72, 0.25, 0.11, 0.62, 0.22, 0.25], STEP = 1 / 240;

// sound: hears of every knock.
export function answering({ me }, solid, sound) {
  const all = THINGS.map(([kind, x, y, z, wide, high, deep, rocks = 1]) => { const size = 4 * wide * high * deep, foot = Math.min(wide, deep); return { sound: SOUNDS[kind], leafy: kind === "pot" || kind === "tin", x, y, z, wide, high, deep, leans: rocks * (LIMP[kind] ?? 1) * clamp(LEANS * Math.cbrt(JAR / size), LEAST, MOST), stands: Math.max(0.3, Math.atan2(2 * foot, high)), falls: (1.5 * G) / Math.hypot(2 * foot, high), free: [1, 1], hit: [0, 0, 0] }; });          // stands: how far it would have to lean to go over; falls: how quickly it comes back (a body that rocks on its edge)
  for (const a of all) for (const b of all) if (a !== b && Math.abs(a.y - b.y) < 0.1) { const dx = Math.abs(a.x - b.x) - a.wide - b.wide, dz = Math.abs(a.z - b.z) - a.deep - b.deep; if (dx < SIDE && dz < -0.02) a.free[0] = 0; if (dz < SIDE && dx < -0.02) a.free[1] = 0; }
  const { uRockAt: { value: at }, uRockBox: { value: box }, uRockLeaves: leaves } = ROCKS, spot = new THREE.Vector3(); const stood = [0, 0]; let now = null, last = null, lean = 0, goes = 0;          // stood: where she stood when she hit the last one

  // Where a line from her middle to the thing meets it: as high as her paw is without standing up for it, if the thing is there, else at half its height or a little over or under that. Some have holes, as a bicycle has, and nobody bumps into a sandal: there it is a place in the middle of it. On what is flat (FLAT) she puts her paw from above. Null if something else is in between, or a board over her head on which it stands.
  function touches(one, px, pz, far) {
    const [x, y, z] = me.at, dx = (px - x) / far, dz = (pz - z) / far, on = (t, up) => { one.hit[0] = x + dx * t; one.hit[1] = up; one.hit[2] = z + dz * t; return one.hit; }, top = one.y + one.high; if (top < y + FLAT) return solid.sees(x, y + EASY, z, px, top + 0.02, pz) ? on(far, top) : null; let free = 0; for (const share of [(y + EASY - one.y) / one.high, 0.55, 0.75, 0.3]) {
      const up = one.y + share * one.high; if (share < 0.12 || share > 0.88 || up < y || up > y + HIGH || solid.over(x, y + 0.2, z, up - y) < up - y - 0.2) continue; const h = solid.ray(x, up, z, dx, 0, dz, far + 0.25); if (h && Math.abs(x + dx * h.t - one.x) < one.wide + 0.01 && Math.abs(z + dz * h.t - one.z) < one.deep + 0.01) return on(h.t - 0.015, up); if (!free && (!h || h.t > far)) free = up;
    } return free ? on(far - 0.03, free) : null;
  }
  // The thing before her that is the nearest to where she looks, and what it costs to get to it, in the measure of play.js: metres, and how far she has to turn. Before a shelf she does not hit the same tin twice, but one beside it (OTHER), as long as she stays where she is.
  function near() {
    const [x, y, z] = me.at, again = last && Math.hypot(x - stood[0], z - stood[1]) < STAYS ? last : null; let best = null, least = Infinity; for (const one of all) {
      if (Math.abs(one.x - x) > one.wide + FAR || Math.abs(one.z - z) > one.deep + FAR || one.y > y + HIGH || one.y + one.high < y + 0.01 || one.y < y - 0.12) continue;
      const px = clamp(x, one.x - one.wide * 0.6, one.x + one.wide * 0.6), pz = clamp(z, one.z - one.deep * 0.6, one.z + one.deep * 0.6), far = Math.hypot(px - x, pz - z); if (far < 0.12) continue; const off = Math.abs(wrap(Math.atan2(z - pz, px - x) - me.turn)); if (off > 1.2) continue;
      const hit = touches(one, px, pz, far); if (!hit) continue; const d = Math.hypot(hit[0] - x, hit[2] - z), cost = d + 0.3 * off + (one === again ? OTHER : 0); if (d < FAR && cost < least) { least = cost; best = one; }
    } return best && { one: best, at: [...best.hit], cost: least };
  }
  function shows() { at.w = lean; }
  function rests() { now = null; lean = goes = 0; shows(); }
  // How fast it has to be at its foot to tip so far.
  const speedFor = ({ stands, falls }, much) => Math.sqrt(falls * much * (2 * stands - much));
  // Which way it tips when she hits it from where she stands, as its shares along x and z: away from the paw that is on its side of her.
  function tips(one) {
    const far = Math.hypot(one.x - me.at[0], one.z - me.at[2]) || 1, ax = (one.x - me.at[0]) / far, az = (one.z - me.at[2]) / far, side = ax * Math.sin(me.turn) + az * Math.cos(me.turn) > 0 ? 1 : -1, way = [ax * Math.cos(ACROSS) + side * az * Math.sin(ACROSS), az * Math.cos(ACROSS) - side * ax * Math.sin(ACROSS)], most = Math.min(1, CLINKS / (one.high * one.leans));
    for (const k of [0, 1]) if (!one.free[k] && Math.abs(way[k]) > most) { way[k] = Math.sign(way[k]) * most; way[1 - k] = (Math.sign(way[1 - k]) || 1) * Math.sqrt(1 - most * most); } return way;
  }
  // Her paw is on it.
  function hits(one) {
    last = one; stood[0] = me.at[0]; stood[1] = me.at[2]; if (!one.leans) { sound.knock(one.sound, 0.75, spot.fromArray(one.hit)); return; } const full = speedFor(one, one.leans); if (now !== one) { rests(); now = one; const [dx, dz] = tips(one); at.set(one.x, one.y, one.z, 0); box.set(one.wide, one.high, one.deep, Math.atan2(-dz, dx)); leaves.value = Number(one.leafy); }
    // Hit again while it rocks it tips as far as the first time and never further, or it would go over.
    goes = Math.sqrt(Math.max(0, full ** 2 - speedFor(one, Math.abs(lean)) ** 2)); sound.knock(one.sound, 0.75, spot.fromArray(one.hit));
  }
  // It falls back, comes down on its foot with a knock, and tips the other way: less far each time, and sooner.
  function update(dt) {
    if (!now) return; const { leans, stands, falls } = now, full = speedFor(now, leans) || 1, least = speedFor(now, STILL), span = Math.min(dt, 0.05), many = Math.ceil(span / STEP), d = span / many;
    for (let i = 0; i < many; i += 1) {
      const side = Math.sign(lean || goes), was = lean; goes -= side * falls * (stands - Math.abs(lean)) * d; lean += goes * d; if (!was || was * lean >= 0) continue;
      goes *= KEEPS; lean = 0; if (Math.abs(goes) < least) { rests(); return; } sound.knock(now.sound, 0.42 * Math.min(1, Math.abs(goes) / full), spot.fromArray(now.hit));
    } shows();
  }
  rests(); return { all, near, hits, update, rests, get now() { return now; }, get lean() { return lean; } };
}
