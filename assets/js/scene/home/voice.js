// ABOUTME: Cassie's voice: three hellos of one real cat, one after the other and never twice quite alike, and the purr of another. Whose cats they are says assets/sounds/cassie/README.md.
// ABOUTME: A browser lets no page make a sound before the visitor has clicked or pressed a key on it. Until then her meow is seen and not heard, and nobody is asked to click.
import { clamp } from "./way.js";

const TAKES = ["meow-1.mp3", "meow-2.mp3", "meow-3.mp3"];
const LOUD = 0.65, SOFT = 0.42;         // the files are at -20 LUFS (meow/make.py); this brings a meow to about -24, as loud as somebody talking on television, and the purr to about -28
const ROUND = [0.1, 6.8689];            // from where to where the purr goes round and round, in seconds; there is a little more of the same before and after it, so it may lie a hair later in one browser than in another
// A mouse or a key counts when it goes down, a finger when it is lifted.
export const SIGNS = ["pointerdown", "pointerup", "touchend", "click", "keydown"];

export async function findVoice(folder) {
  const reader = new OfflineAudioContext(1, 1, 44100), load = async (name) => { const answer = await fetch(folder + name); if (!answer.ok) throw new Error(`${name}: ${answer.status}`); return reader.decodeAudioData(await answer.arrayBuffer()); }, takes = await Promise.all(TAKES.map(load));
  let speaker = null, hush = 0, turn = 0, asked = false, throat = null, purring = null;
  // The loudspeaker is open only around a meow: a page that holds it open keeps the whole computer from going to sleep.
  const open = () => { const opened = speaker.resume(); clearTimeout(hush); hush = setTimeout(() => { if (!purring) speaker.suspend(); }, 3000); return opened; };
  // Asked for any earlier, a loudspeaker brings nothing but a warning in the console. It is asked again with every sign until it is open once, because browsers do not agree on which of them counts.
  const allowed = () => { if (navigator.userActivation?.hasBeenActive === false) return; speaker ??= new AudioContext(); open().then(() => { for (const sign of SIGNS) window.removeEventListener(sign, allowed); }); };
  for (const sign of SIGNS) window.addEventListener(sign, allowed); if (navigator.userActivation?.hasBeenActive) allowed();
  // A page that nobody sees is silent. What turns her purr down is told in every frame, and a hidden page has none.
  document.addEventListener("visibilitychange", () => { if (!speaker) return; if (document.hidden) speaker.suspend(); else if (purring) open(); });
  return {
    // She is about to say something: a loudspeaker takes a moment to open.
    ready() { if (speaker) open(); },
    // The next hello, so many seconds from now. aside: where she is in the window, from -1 at its left edge to 1 at its right. A little higher than it was recorded, because she is smaller than that cat.
    say(after, aside) {
      const take = takes[turn], pace = 1.05 + 0.06 * Math.random(), said = { long: take.duration / pace, aloud: Boolean(speaker) }; turn = (turn + 1) % takes.length; if (!speaker) return said;
      open(); const from = speaker.createBufferSource(), level = speaker.createGain(), side = speaker.createStereoPanner(); from.buffer = take; from.playbackRate.value = pace; level.gain.value = LOUD; side.pan.value = clamp(aside, -1, 1) * 0.5; from.connect(level).connect(side).connect(speaker.destination); from.start(speaker.currentTime + after); return said;
    },
    // She is about to purr: the sound of it is fetched now and not before, she takes a while to start it.
    willPurr() { if (!asked) { asked = true; load("purr.mp3").then((sound) => { throat = sound; }).catch((problem) => console.error("Cassie's purr could not be loaded, so she purrs without a sound:", problem)); } },
    // How much she purrs just now, from 0 to 1. To be told in every frame.
    purr(much, aside) {
      if (much > 0 && !purring && speaker && throat) { open(); const from = speaker.createBufferSource(), level = speaker.createGain(), side = speaker.createStereoPanner(); from.buffer = throat; from.loop = true; [from.loopStart, from.loopEnd] = ROUND; level.gain.value = 0; from.connect(level).connect(side).connect(speaker.destination); from.start(0, ROUND[0]); purring = { from, level, side }; }
      if (!purring) return; const { from, level, side } = purring; level.gain.setTargetAtTime(much * SOFT, speaker.currentTime, 0.15); side.pan.value = clamp(aside, -1, 1) * 0.5; if (much > 0) return; from.stop(speaker.currentTime + 0.9); purring = null; open();
    }
  };
}
