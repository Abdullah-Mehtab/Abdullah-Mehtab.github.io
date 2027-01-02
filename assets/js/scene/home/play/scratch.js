// ABOUTME: Cassie sharpens her claws: she walks up to a trunk, the leg of a string bed or a sack, stands up against it on her hind legs (upright.js) and pulls her forepaws down it, one after the other. Then she comes down again.
import { rearer } from "./upright.js";
import { soft } from "../way.js";

// What she can scratch: a point in its middle and the floor before it, the way she faces there, how high up her paws take hold, how far up her shoulders go for that and how far from it her middle is meanwhile (metres), and whether it is cloth. The lower it is the further off she stands, or her head would be in it.
const THINGS = [
  // The trunk of the mango tree from three sides, a leg of the string bed in the yard and one of that on the roof, and the sack of rice in the store.
  [4.10, 0, -12.30, 0.35, 0.74, 0.27, 0.37], [4.10, 0, -12.30, 2.60, 0.74, 0.27, 0.37], [4.10, 0, -12.30, -1.75, 0.74, 0.27, 0.37], [5.64, 0, -13.90, 0, 0.36, 0.10, 0.47], [-2.42, 6.6, -7.78, 0, 0.36, 0.10, 0.47], [-0.22, 0.16, 14.20, 0, 0.50, 0.17, 0.47, true]
];
// How far from it her middle is before that, in metres; how long a stroke takes, how many there are, how far one goes down, and how far off the thing a paw is on its way up again. PULLS: the share of a stroke in which it pulls.
const BEFORE = 0.52, [STROKE, STROKES, FAR, OFF, PULLS] = [0.40, 9, 0.17, 0.035, 0.58], UP = 0.52;          // UP: seconds until she stands

// size: of another cat than Cassie, who lives in a measure of its own (sized.js). The things stand where they stand, and how high up it takes hold of them goes by its own legs.
export function scratcher(walker, solid, sound, begins, size = 1) {
  const stand = rearer(walker, solid), { paws } = stand;
  // Where each thing begins as seen from where she stands, at the height of her paws. One that is not there any more is left out.
  const places = THINGS.flatMap(([x_, floor_, z_, way, high, up, close, cloth = false]) => { const [x, floor, z] = [x_, floor_, z_].map((v) => v / size), c = Math.cos(way), s = -Math.sin(way), hit = solid.ray(x - c * 0.9, floor + high, z - s * 0.9, c, 0, s, 1.2); if (!hit) return []; const far = hit.t - 0.9, at = [x + c * far, floor + high, z + s * far], stands = (d) => { const px = at[0] - c * d, pz = at[2] - s * d; return [px, solid.floor(px, floor + 0.4, pz, 0.9) ?? floor, pz]; }; return [{ says: "Scratch", at, from: stands(BEFORE), near: 0.9, lifts: 0.16, scratches: { way, up, rises: UP, cloth, close: stands(close), before: stands(BEFORE) } }]; });
  // The outside of the thing at a height, for one of her paws: aside, to her right.
  function surface({ at, scratches: { way } }, high, aside, out) { const c = Math.cos(way), s = -Math.sin(way), x = at[0] - s * aside, z = at[2] + c * aside; for (const k of [1, 0.6, 0.25]) { const px = at[0] + (x - at[0]) * k, pz = at[2] + (z - at[2]) * k, hit = solid.ray(px - c * 0.35, high, pz - s * 0.35, c, 0, s, 0.55); if (hit && hit.t < 0.52) return out.set(px + c * (hit.t - 0.35), high, pz + s * (hit.t - 0.35)); } return out.set(x, high, z); }
  // Her paws so many seconds after she has come there, and whether she has had enough.
  function strokes(place, t) {
    const { way, cloth } = place.scratches, s = (t - UP * 0.8) / STROKE;
    for (const [i, paw] of paws.entries()) {
      // Two strokes of one paw lie between two of the other: they take turns, half a stroke apart.
      const k = s + i * 0.5, u = k < 0 ? 0 : k % 1, pulls = u < PULLS, e = pulls ? soft(u / PULLS) : 1 - soft((u - PULLS) / (1 - PULLS)), aside = (i ? -1 : 1) * 0.045; surface(place, place.at[1] + FAR * (0.5 - e), aside, paw.at); const off = pulls ? 0.006 : OFF * Math.sin((Math.PI * (u - PULLS)) / (1 - PULLS)) + 0.006; paw.at.x -= Math.cos(way) * off; paw.at.z += Math.sin(way) * off; paw.share = soft((t - 0.10) / (UP * 0.8)); paw.fold = pulls ? 0.05 : -0.35 * Math.sin((Math.PI * (u - PULLS)) / (1 - PULLS)); if (pulls && !paw.pulls && s > 0) sound.scratches(paw.at, cloth); paw.pulls = pulls && s > 0;
    } return Math.floor(s) >= STROKES;
  }
  return { places, begin: (place) => stand.begin(place.scratches, (t) => strokes(place, t), begins), update: stand.update, get rears() { return stand.rears; }, get busy() { return stand.busy; } };
}
