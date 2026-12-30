// ABOUTME: Keeps the house moving smoothly on whatever machine it runs: from how long the frames take it decides how sharp the picture is and how many hairs the cat has, and when there is no point in going on.
// ABOUTME: Plain sums that know nothing of the picture, so they can be run by themselves.

// From the best picture to the lightest one: the most dots of the canvas to a dot of the window, and the share of her hairs. At three tenths of them nobody sees a difference, at a seventh she is a little shaggier. Then the picture gets softer; the words are
// the page's own and stay sharp.
export const LEVELS = [[1.75, 1], [1.5, 0.6], [1.25, 0.4], [1, 0.3], [1, 0.2], [0.85, 0.2], [0.7, 0.17], [0.55, 0.14]];

// With which level a machine should begin, so that the first room is not where it finds out that it is too slow. took: how many milliseconds it needed for the sample of her hairs (coat.js), of which about four are spent on the way to the graphics card
// and back. wide, high: the picture. ratio: the dots of the screen to one of the window. finer: how much sharper than the LEVELS say the picture is drawn. What the house costs for a million dots and her coat for a thousand hairs, in parts of that sample, was measured on 2026-12-28.
const [ON_THE_WAY, HOUSE, HAIRS, THOUSANDS, ROOM] = [4, 0.1, 0.003, 0.177, 12];
export function levelFor(took, wide, high, ratio, finer = 1) {
  const card = Math.max(took - ON_THE_WAY, 0.3); const fits = LEVELS.findIndex(([sharp, hairs]) => { const r = Math.min(sharp * finer, ratio); return card * (HOUSE * ((wide * high * r * r) / 1e6) + HAIRS * THOUSANDS * high * r * hairs) < ROOM; }); return fits < 0 ? LEVELS.length - 1 : fits;
}

// A screen shows pictures at a beat of its own: mostly sixty a second, 48 or 40 on some laptops while they run on the battery, thirty under a battery saver. A machine that is too slow leaves out whole beats of it.
// SIXTY: more often than that nothing has to move, however fast the screen is. THIRTY: for machines that cannot keep up with any picture, every second beat, because even steps look calmer than fast ones with gaps. SLOWEST: longer
// than that no screen takes.
const [SIXTY, THIRTY, SLOWEST] = [1000 / 60, 1000 / 30, 36];
// A frame that takes so many times as long as it should is late. A judgement takes so many milliseconds and at least so many frames.
const [LATE, JUDGES, FRAMES] = [1.35, 450, 8];
// This slow, even with the lightest picture, for so many judgements in a row: the page is better off without its house.
const [HOPELESS, OFTEN, LONGEST] = [58, 3, 1500];
// Whoever comes back to the page, or goes on after a pause, finds a graphics card that has put things away meanwhile: so many frames say nothing about the machine.
const WAKES = 45;
// So long everything has to go well before something better is tried, every beat instead of every second one or a better picture. Three late frames and it is called off, and the next try at the same waits three times as long.
const [PROVES, ENOUGH, TRIAL] = [1800, 3, 24];
const inOrder = (list) => [...list].sort((a, b) => a - b);

// change(level): to be told which of the LEVELS to draw. giveUp(): to be told that it is no use; if it answers false, everything goes on, and a machine that was only busy for a while gets its good picture back. screen: the beat of the screen, for whoever has watched it already.
export function keepPace(change, giveUp, screen = SIXTY) {
  const last = LEVELS.length - 1, failed = LEVELS.map(() => 0); let level = 0, beat = screen, every = 1, refused = 0, opening = [], times = [], sum = 0, skip = 4, heavy = true, well = 0, trial = 0, late = 0, faster = false, managed = last, bad = 0, over = false;
  const goal = () => (every === 1 ? Math.max(beat, SIXTY) : Math.max(beat * 2, THIRTY)), again = () => { times = []; sum = 0; skip = 4; well = trial = late = 0; }, to = (next) => { level = Math.max(0, Math.min(last, next)); again(); change(level); };
  function judge() {
    const sorted = inOrder(times), middle = sorted[sorted.length >> 1], share = (test) => sorted.filter(test).length / sorted.length, long = sum; times = []; sum = 0;
    // The screen's beat may change, when a laptop's charger is pulled out for one. A shorter step than the beat so far is one in any case, and so is an even step that is no multiple of it.
    if (every === 1) { const quick = sorted[Math.floor(sorted.length * 0.2)], beats = middle / beat; if (quick < beat * 0.7) beat = quick; else if (middle < SLOWEST && Math.abs(beats - Math.round(beats)) > 0.12 && share((t) => Math.abs(t - middle) < middle * 0.08) > 0.7) beat = middle; }
    const most = goal() * LATE; if (middle > most || share((t) => t > most) > 0.3) {
      well = 0; if (every === 1 && middle < beat * 2 * LATE) managed = Math.min(managed, level); if (level < last) { bad = 0; to(middle > 250 ? last : level + (middle > goal() * 3 ? 3 : middle > goal() * 1.8 ? 2 : 1)); return; }
      // The lightest picture and still too slow: every second beat, with the best picture that already managed that on the way down. A battery saver that only comes on later ends up here too, and has its best picture back at once.
      if (every === 1 && Math.max(middle, beat * 2) < HOPELESS) { every = 2; failed.fill(0); to(managed); managed = last; return; }
      bad = middle > HOPELESS ? bad + 1 : 0; if (bad >= OFTEN) { bad = 0; over = giveUp() !== false; } return;
    }
    bad = 0; managed = last; if (heavy) well += long;
    if (every === 2 && well > PROVES * 3 ** refused) { every = 1; again(); trial = TRIAL; faster = true; } else if (level > 0 && well > PROVES * 3 ** failed[level - 1]) { to(level - 1); trial = TRIAL; faster = false; }
  }
  return {
    get level() { return level; }, get beat() { return beat; }, get goal() { return goal(); },
    // How long a frame took before the house stands. The page draws next to nothing then, so on almost any machine the quicker ones have the screen's own beat. The two shortest do not count: the first frame after a pause is only part of one.
    open(took) { opening?.push(took); },
    // The level to begin with, once the cat is there. What was judged until now does not count any more: the page was busy loading as well.
    start(first) { every = 1; refused = bad = 0; managed = last; failed.fill(0); to(first); },
    // Nothing was drawn for a while.
    rested() { again(); skip = WAKES; },
    // Whether it is time to draw again, so many milliseconds after the last picture.
    due(since) { return every === 1 || since > goal() - beat * 0.6; },
    // How long a frame took, from the picture before it to this one. The first ones after a change do not count, and none counts for more than LONGEST: that was a computer asleep, or one so slow that it makes no difference any more. hard: whether there was a lot to draw; only then does it say anything about something better.
    frame(took, hard = true) {
      if (opening) { const quick = inOrder(opening)[Math.max(2, Math.floor(opening.length * 0.2))]; if (opening.length >= FRAMES && quick < SLOWEST) beat = quick; opening = null; }
      heavy = hard; took = Math.min(took, LONGEST); if (over) return; if (skip > 0) { skip -= 1; return; }
      if (trial > 0) { trial -= 1; if (took > goal() * LATE) late += 1; if (late >= ENOUGH) { if (faster) { every = 2; refused += 1; again(); } else { failed[level] += 1; to(level + 1); } return; } }
      times.push(took); sum += took; if ((sum >= JUDGES && times.length >= FRAMES) || (sum > JUDGES * 2 && times.length >= 3)) judge();
    }
  };
}
