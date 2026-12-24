// ABOUTME: The seven steps of act three: when each of them is played, where the reader stands meanwhile, its mark in the page's own list of
// ABOUTME: them, and the one name that is up while it plays.
import { says, settled } from "./views.js";

// Each step's start and end, as a share of the hold.
export const STEPS = [[0.02, 0.145], [0.19, 0.295], [0.335, 0.42], [0.478, 0.57], [0.615, 0.71], [0.762, 0.832], [0.88, 0.975]];
// From where on each is the one that is named, which is half way from the place before to its own.
const NAMED = [0, 0.17, 0.32, 0.455, 0.595, 0.745, 0.87];
// The reader is at one place from the first to the second of these, at the next place from the third to the fourth, and so on.
export const STANDS = [0, 0.145, 0.195, 0.3, 0.34, 0.43, 0.485, 0.572, 0.622, 0.717, 0.77, 0.838, 0.9, 1];
export const HOLD = 0.875;
const SAID = [
  ["01 Live hosts", "192.0.2.0/24"], ["02 Open ports", "services and versions"], ["03 Unpatched SMB", "MS17-010"], ["04 EternalBlue", "into port 445"],
  ["05 SYSTEM at once", "it runs in the kernel"], ["06 Access kept", "persistence"], ["07 No trace", "the way in removed"]
];

// `places` is where the line from each step's name goes.
export function stepNames(inner, palette, places) {
  const say = says(2, inner, palette, SAID.map((said, i) => [NAMED[i], ...said, places[i]]));
  let [items, marked] = [null, -2];
  // `p` is how much of the hold has gone, and `here` whether the act is the one that is read.
  return (p, here, time, camera) => {
    const reading = here && !settled();
    say(p, reading, time, camera);
    const current = reading ? NAMED.filter((from) => p >= from).length - 1 : -1;
    if (current === marked) return;
    items ??= document.querySelectorAll("#method .case-flow > .case-step");
    items.forEach((item, i) => item.classList.toggle("is-current", i === current));
    marked = current;
  };
}
