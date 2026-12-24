// ABOUTME: The seven steps of act three: when each of them is played, where the reader stands meanwhile, its mark in the page's own list of
// ABOUTME: them, and the one name that is up while it plays.
import { nameOf, settled } from "./views.js";

// Each step's start and end, as a share of the hold.
export const STEPS = [[0.03, 0.165], [0.22, 0.335], [0.37, 0.445], [0.512, 0.602], [0.66, 0.755], [0.8, 0.86], [0.89, 0.975]];
// The reader is at one place from the first to the second of these, at the next place from the third to the fourth, and so on.
export const STANDS = [0, 0.165, 0.23, 0.345, 0.39, 0.45, 0.515, 0.605, 0.67, 0.765, 0.81, 0.865, 0.905, 1];
export const HOLD = 0.875;
const SAID = [
  ["01 Live hosts", "192.0.2.0/24"], ["02 Open ports", "services and versions"], ["03 Unpatched SMB", "MS17-010"], ["04 EternalBlue", "into port 445"],
  ["05 SYSTEM at once", "it runs in the kernel"], ["06 Access kept", "persistence"], ["07 No trace", "the way in removed"]
];

// `places` is where each step's name stands, and what its line goes to.
export function stepNames(inner, palette, places) {
  const plates = SAID.map(([words, sub], i) => nameOf(inner, palette, words, sub, ...places[i].map((place) => place.toArray?.() ?? place)));
  let [items, marked] = [null, -2];
  // `p` is how much of the hold has gone, `here` whether the reader is there and not on a ride.
  return (p, here) => {
    const current = settled() || !here ? -1 : STEPS.findIndex((range, i) => p >= range[0] && p < (STEPS[i + 1]?.[0] ?? 1.01));
    plates.forEach((plate, i) => plate.show(i === current && p < STEPS[i][1] + 0.02));
    if (current === marked) return;
    items ??= document.querySelectorAll("#method .case-flow > .case-step");
    items.forEach((item, i) => item.classList.toggle("is-current", i === current));
    marked = current;
  };
}
