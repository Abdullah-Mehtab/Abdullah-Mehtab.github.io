// ABOUTME: What the four other cats say and how it sounds: each has recordings of its own (assets/sounds/cats/README.md), heard from where it is. The gray kitten speaks and the white one answers a little higher. And their purr.
// ABOUTME: Until the files are there, and where no sound is allowed, they only move their mouths.
const CATS = new URL("../../../../sounds/cats/", import.meta.url).href, HERS = new URL("../../../../sounds/cassie/", import.meta.url).href, some = (a, b) => a + (b - a) * Math.random();
// For each of them and each thing it says: the files, how high it is played, and how loud.
const SAYS = {
  ginger: { meow: [["ginger-meow"], 0.90, 2.0], trill: [["ginger-trill"], 0.92, 1.6] }, tabby: { meow: [["tabby-meow"], 0.94, 1.6], trill: [["tabby-trill"], 1.0, 1.4] },
  gray: { mew: [["kitten-1", "kitten-3"], 1.0, 1.5], trill: [["kitten-1"], 1.06, 1.1] }, white: { mew: [["kitten-2", "kitten-4"], 1.10, 1.4], trill: [["kitten-2"], 1.16, 1.1] }
};
// SILENT, ROUND, seconds: how long a mouth is open without a sound; from where to where the purr goes round (voice.js). ANSWERS: how many times as far as other sounds an answer carries. PURRS: how loud somebody purrs beside her.
const SILENT = 0.45, ROUND = [0.1, 6.8689], ANSWERS = 3, PURRS = 1.0;

export function voicesOf(sound) {
  const takes = new Map(), turns = new Map(), reader = new OfflineAudioContext(1, 1, 44100), load = async (folder, name) => { const answer = await fetch(`${folder}${name}.mp3`); if (!answer.ok) throw new Error(`${name}.mp3: ${answer.status}`); takes.set(name, await reader.decodeAudioData(await answer.arrayBuffer())); };
  const names = new Set(Object.values(SAYS).flatMap((its) => Object.values(its).flatMap(([files]) => files))); Promise.all([...names].map((name) => load(CATS, name))).catch((problem) => console.error("The other cats' voices could not be loaded, so they stay silent:", problem)); let asked = false; const purrs = new Map();
  return {
    // Tells how many seconds it takes. answers: to Cassie's meow, which has to be heard from far away: one finds them by it. The files are as loud as hers (voice.js); at a metre they come out a little softer than she does.
    says(name, what, at, answers = false) { const [files, pace, loud] = SAYS[name][what] ?? Object.values(SAYS[name])[0], n = turns.get(name) ?? 0, take = takes.get(files[n % files.length]); turns.set(name, n + 1); if (!take) return SILENT; const fast = pace * some(0.97, 1.03); sound.plays(take, at, loud, fast, answers ? ANSWERS : 1); return take.duration / fast; },
    // How much a cat purrs just now, from 0 to 1, to be told again and again. The sound is fetched when the first of them does.
    purrs(cat, much) {
      if (much > 0.02 && !asked) { asked = true; load(HERS, "purr").catch((problem) => console.error("The purr could not be loaded:", problem)); } const take = takes.get("purr"); let one = purrs.get(cat.name); if (much > 0.02 && !one && take) { one = sound.stays(cat.spot, PURRS, (audio, noise, to) => { const from = audio.createBufferSource(); from.buffer = take; from.loop = true; [from.loopStart, from.loopEnd] = ROUND; from.playbackRate.value = cat.size > 0.7 ? 0.86 : 1.35; from.connect(to); from.start(0, some(ROUND[0], 3)); return (when) => from.stop(when); }); purrs.set(cat.name, one); }
      if (!one) return; one.moves(cat.spot); one.louder(much); if (much <= 0.02) { one.ends(); purrs.delete(cat.name); }
    },
    rests() { for (const one of purrs.values()) one.ends(); purrs.clear(); }
  };
}
