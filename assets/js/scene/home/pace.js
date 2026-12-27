// ABOUTME: Keeps the house moving smoothly on whatever machine it runs: from how long the frames take it decides how sharp the picture is and how many hairs the cat has, and when there is no point in going on.
// ABOUTME: Plain sums that know nothing of the picture, so they can be run by themselves.

// From the best picture to the lightest one: the most dots of the canvas to a dot of the window, and the share of her hairs. At three tenths of them nobody sees a difference, at a tenth she is a little shaggier. Then the picture gets softer; the words are
// the page's own and stay sharp.
export const LEVELS = [[1.75, 1], [1.5, 0.6], [1.25, 0.36], [1, 0.2], [1, 0.13], [0.85, 0.13], [0.7, 0.12], [0.55, 0.1]];

// With which level a machine should begin, so that the first room is not where it finds out that it is too slow. took: how many milliseconds it needed for the sample of her hairs (coat.js), of which about four are spent on the way to the graphics card
// and back. wide, high: the window. ratio: the dots of the screen to one of the window. What the house costs for a million dots and her coat for a thousand hairs, in parts of that sample, was measured on 2026-12-27.
const [ON_THE_WAY, HOUSE, HAIRS, THOUSANDS, ROOM] = [4, 0.12, 0.0034, 0.177, 12];
export function levelFor(took, wide, high, ratio) {
  const card = Math.max(took - ON_THE_WAY, 0.3); const fits = LEVELS.findIndex(([sharp, hairs]) => { const r = Math.min(sharp, ratio); return card * (HOUSE * ((wide * high * r * r) / 1e6) + HAIRS * THOUSANDS * high * r * hairs) < ROOM; }); return fits < 0 ? LEVELS.length - 1 : fits;
}

// SMOOTH: a frame at sixty a second. HALF: at thirty, for machines that cannot do sixty: even steps look calmer than fast ones with gaps. A judgement takes so many milliseconds and at least so many frames.
const [SMOOTH, HALF, JUDGES, FRAMES] = [1000 / 60, 1000 / 30, 450, 8];
// This slow, even with the lightest picture, for so many judgements in a row: the page is better off without its house.
const [HOPELESS, OFTEN] = [58, 3];
// So long everything has to go well before a better picture is tried. Three late frames and it is called off, and the next try at that picture waits three times as long.
const [PROVES, LATE, TRIAL] = [1800, 3, 24];

// change(level): to be told which of the LEVELS to draw. giveUp(): to be told that it is no use.
export function keepPace(change, giveUp) {
  const last = LEVELS.length - 1, failed = LEVELS.map(() => 0); let level = 0, heavy = true, goal = SMOOTH, times = [], sum = 0, skip = 4, well = 0, trial = 0, late = 0, bad = 0, over = false;
  const to = (next) => { level = Math.max(0, Math.min(last, next)); times = []; sum = 0; skip = 4; well = trial = late = 0; change(level); };
  function judge() {
    const middle = [...times].sort((a, b) => a - b)[times.length >> 1], gaps = times.filter((t) => t > goal * 1.35).length / times.length, long = sum; times = []; sum = 0;
    if (middle > goal * 1.25 || gaps > 0.3) {
      well = 0; if (level < last) { bad = 0; to(middle > 250 ? last : level + (middle > goal * 3 ? 3 : middle > goal * 1.8 ? 2 : 1)); return; }
      // The lightest picture and still too slow: thirty even frames a second, with as good a picture as that leaves time for. A screen or a battery saver that shows thirty a second whatever is drawn ends up here too and climbs back to the best.
      if (goal === SMOOTH && middle < HALF * 1.35) { goal = HALF; bad = 0; failed.fill(0); to(level); return; }
      goal = HALF; bad = middle > HOPELESS ? bad + 1 : 0; if (bad >= OFTEN) { over = true; giveUp(); } return;
    }
    bad = 0; if (heavy) well += long; if (level > 0 && well > PROVES * 3 ** failed[level - 1]) { to(level - 1); trial = TRIAL; }
  }
  return {
    get level() { return level; }, get goal() { return goal; }, start(first) { if (first !== level) to(first); },
    // Whether it is time to draw again, so many milliseconds after the last picture.
    due(since) { return goal === SMOOTH || since > HALF - 5; },
    // How long a frame took, from the picture before it to this one. The first ones after a change do not count, nor does a pause while the page was hidden. hard: whether there was a lot to draw; only then does it say anything about a better picture.
    frame(took, hard = true) {
      heavy = hard; if (over || took > 1500) return; if (skip > 0) { skip -= 1; return; }
      if (trial > 0) { trial -= 1; if (took > goal * 1.35) late += 1; if (late >= LATE) { failed[level] += 1; to(level + 1); return; } }
      times.push(took); sum += took; if ((sum >= JUDGES && times.length >= FRAMES) || (sum > JUDGES * 2 && times.length >= 3)) judge();
    }
  };
}
