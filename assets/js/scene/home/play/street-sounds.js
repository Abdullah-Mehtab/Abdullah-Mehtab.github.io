// ABOUTME: What a quiet street sounds like in the evening, so soft that one only notices when it stops: a rickshaw far off (passing.js), a radio in the store, the kettle of the tea stall, crickets in the yard by night and sparrows by day.
// ABOUTME: All of it is worked out while it sounds. What is out of hearing has no sound at all and costs one sum of a distance.
import { clamp, mix } from "../way.js";
import { roomAt } from "./probes.js";

const AHEAD = 0.35, WALLS = 0.35;          // single tones are handed over so many seconds before they are due, for a picture that is late; so much is left of a sound that a wall or the whole house keeps off
// How loud each is where it stands, before clatter.js makes it softer with the distance (1 / (1 + 0.6 m)) and halves it. Cassie's meow is at about -25 LUFS however far off she is (voice.js). Against that the kettle and the radio are 15 lower for
// somebody right beside them, a cricket 18, the rickshaw 18 at the gate and 22 on the road, and the whole street on the road 25: a quiet room in the evening is about 30 lower than somebody who talks in it, so all of it lies little above what the
// visitor's own room does, and none of it covers a meow. In rooms and far off it goes down to 30 and more and is lost.
const LOUD = { rickshaw: 1.5, radio: 0.4, kettle: 0.2, cricket: 0.8, sparrow: 1.5 };
const some = (a, b) => a + (b - a) * Math.random(), any = (list) => list[Math.floor(Math.random() * list.length)];

// One tone at a time t: through these heights one after another while it lasts. It rises, holds until so many seconds are over, and dies away. bends: what makes it tremble; it outlives the tone and would keep hold of every one there ever was.
function tone(audio, to, t, heights, long, loud, { kind = "sine", rises = 0.004, holds = rises, bends } = {}) {
  const o = audio.createOscillator(), g = audio.createGain(); o.type = kind; o.frequency.setValueAtTime(heights[0], t); heights.slice(1).forEach((hz, i, { length }) => o.frequency.exponentialRampToValueAtTime(hz, t + (long * (i + 1)) / length));
  g.gain.setValueAtTime(0.0005, t); g.gain.exponentialRampToValueAtTime(loud, t + rises); if (holds > rises) g.gain.exponentialRampToValueAtTime(loud * 0.6, t + holds); g.gain.exponentialRampToValueAtTime(0.0005, t + long); if (bends) { bends.connect(o.detune); o.onended = () => bends.disconnect(o.detune); } o.connect(g); g.connect(to); o.start(t); o.stop(t + long + 0.02);
}
function filter(audio, type, hz, wide, to) { const f = audio.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = wide; f.connect(to); return f; }
function level(audio, much, to) { const g = audio.createGain(); g.gain.value = much; g.connect(to); return g; }
// The noise, played a little slower or faster than it is, so that two of them never come round together.
function rush(audio, noise, pace, to) { const s = audio.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = pace; s.connect(to); s.start(0, some(0, 2)); return s; }
function sway(audio, hz, much, to) { const o = audio.createOscillator(); o.frequency.value = hz; o.connect(level(audio, much, to)); o.start(); return o; }

// ---- what sounds, each as: what goes on all the time, and next(t), which sounds what is due at t and says how long it is until the next ------------------------------------------------------------

// A slow tune that nobody knows, for one reed, in a scale of seven steps (half tones over its home). Lines of steps and beats; it takes them in any order, slides into some tones from above and leaves some out, and rests after each.
const SCALE = [0, 2, 3, 5, 7, 9, 10], HOME = 370, BEAT = 0.58, LINES = [[[4, 3], [6, 1], [5, 2], [2, 2], [3, 3], [1, 1], [0, 4]], [[1, 2], [4, 1], [2, 1], [6, 3], [3, 1], [5, 2], [1, 2], [2, 4]], [[7, 3], [5, 1], [8, 2], [4, 2], [6, 1], [2, 1], [3, 2], [4, 4]], [[0, 1], [3, 3], [1, 2], [5, 1], [4, 3], [2, 2], [0, 4]]];
const height = (step) => HOME * 2 ** (SCALE[step % 7] / 12 + Math.floor(step / 7));
function radio(audio, noise, to) {
  // A loudspeaker as large as a hand: nothing low, nothing high, a voice of its own in the middle, and the hiss of the station.
  const box = filter(audio, "highpass", 520, 0.8, filter(audio, "lowpass", 2500, 0.9, to)), hiss = rush(audio, noise, 1, level(audio, 0.05, box)), bends = audio.createGain(), shakes = audio.createOscillator(); bends.gain.value = 11; shakes.frequency.value = 5.1; shakes.connect(bends); shakes.start(); let line = [], last = null;
  return {
    next(t) {
      if (!line.length) { last = any(LINES.filter((l) => l !== last)); line = [...last]; return BEAT * some(2, 6); } const [step, beats] = line.shift(), long = BEAT * beats * some(0.97, 1.05); if (beats < 3 && Math.random() < 0.12) return long;
      const from = Math.random() < 0.25 ? [height(step + 1), height(step), height(step), height(step), height(step), height(step)] : [height(step)]; tone(audio, box, t, from, long + 0.10, 0.22, { kind: "sawtooth", rises: 0.07, holds: long - 0.06, bends }); tone(audio, box, t, from.map((hz) => hz * 2.004), long + 0.06, 0.09, { kind: "triangle", rises: 0.09, holds: long - 0.08, bends }); return long;
    },
    ends(when) { hiss.stop(when); shakes.stop(when); }
  };
}
// The blue flame, the steam, and the lid that jumps on it.
function kettle(audio, noise, to) {
  const steam = level(audio, 0.5, to), parts = [rush(audio, noise, 1.13, filter(audio, "bandpass", 5200, 0.8, steam)), rush(audio, noise, 0.71, filter(audio, "bandpass", 640, 0.7, level(audio, 0.35, to))), sway(audio, 0.37, 0.14, steam.gain), sway(audio, 2.3, 0.07, steam.gain)]; let taps = 0;
  return { next(t) { if (taps < 1) { taps = Math.round(some(3, 8)); return some(0.4, 2.6); } taps -= 1; const hard = some(0.1, 0.3); tone(audio, to, t, [1840 * some(0.97, 1.03)], 0.06, hard); tone(audio, to, t, [3120 * some(0.97, 1.03)], 0.04, hard * 0.6); return some(0.04, 0.10); }, ends(when) { for (const part of parts) part.stop(when); } };
}
// One cricket: three or four strokes of its wings, again and again, and now and then it has to think.
function cricket(audio, noise, to) { const hz = some(4300, 4900), every = some(0.52, 0.74); return { next(t) { const strokes = Math.random() < 0.7 ? 3 : 4; for (let i = 0; i < strokes; i += 1) tone(audio, to, t + i * 0.034, [hz, hz * 0.985], 0.026, 0.3 + 0.1 * i, { rises: 0.007 }); return Math.random() < 0.05 ? some(2, 6) : every * some(0.95, 1.06); }, ends() {} }; }
// Sparrows that talk to each other: a few chirps, then nothing for a while.
function sparrow(audio, noise, to) { let left = 0; return { next(t) { if (left < 1) { left = Math.round(some(2, 7)); return some(1.5, 8); } left -= 1; const hz = some(2900, 3600); tone(audio, to, t, [hz, hz * some(1.35, 1.6), hz * some(0.85, 1.05)], some(0.05, 0.10), some(0.2, 0.5), { rises: 0.012 }); return some(0.16, 0.5); }, ends() {} }; }
// The motor of a rickshaw, one cylinder: every stroke knocks on the exhaust and lets out a puff. air: what of it comes round the houses, the low part at first.
function motor(audio, noise, to) {
  const air = filter(audio, "lowpass", 400, 0.6, to), puffs = level(audio, 0.45, air), strokes = audio.createOscillator(); strokes.type = "sawtooth"; for (const [hz, wide, much] of [[235, 2.2, 0.9], [560, 3, 0.7], [1250, 2.5, 0.3]]) strokes.connect(filter(audio, "bandpass", hz, wide, level(audio, much, air))); strokes.connect(level(audio, -0.45, puffs.gain)); strokes.start(); const parts = [strokes, rush(audio, noise, 0.9, filter(audio, "bandpass", 900, 0.6, puffs)), sway(audio, 1.7, 1.1, strokes.frequency), sway(audio, 0.43, 1.6, strokes.frequency)];
  return { air, strokes, ends(when) { for (const part of parts) part.stop(when); } };
}

// sound: clatter.js. traffic: what passes behind the gate just now (passing.js). marks: of the house and what stands round it. places: where something sounds that has no mark, each a list of places: radio, kettle, cricket, sparrow.
export function streetSounds(sound, traffic, marks, places, night) {
  // where: whether it is before the house or behind it; reach: from how far one hears it, in metres; over: how many metres it takes to fade in.
  const all = [], placesOf = (what) => { const own = marks.filter((m) => m.what === what).map(({ at }) => at); return own.length ? own : places[what]; }, stands = (what, makes, at, where, reach, over, more) => all.push({ what, at, loud: LOUD[what], makes, where, reach, over, here: null, audio: null, next: null, due: 0, hush: 0, ...more });
  for (const at of placesOf("radio")) stands("radio", radio, at, "front", 26, 10); for (const at of placesOf("kettle")) stands("kettle", kettle, at, "front", 6, 3.5);
  // The sparrows are one sound that is now here and now there.
  if (night) for (const at of placesOf("cricket")) stands("cricket", cricket, at, "back", 17, 8, { shy: true }); else { const spots = placesOf("sparrow"); stands("sparrow", sparrow, spots[0], "both", 60, 20, { spots, waited: true }); }
  const free = { front: 1, back: 1, both: 1 }; let car = null, engine = null;
  return {
    // Somebody turns one of them off, or on again.
    turns(what, on) { for (const one of all) if (one.what === what) one.off = !on; },
    // ear: where one hears from. me: the cat. To be told about ten times a second, before hears() of clatter.js.
    update(dt, ear, me) {
      // From a roof or a terrace one hears both sides, from the street and the courtyard the front, from the yard the back, and in the rooms everything through the walls.
      const room = roomAt(ear), high = room === 80 || room === 11 || room === 15, eases = 1 - Math.exp(-dt * 3); free.front += ((high || room === 90 || room === 95 || room === 3 || room === 13 ? 1 : WALLS) - free.front) * eases; free.back += ((high || room === 91 ? 1 : WALLS) - free.back) * eases; free.both += ((room >= 80 || high || room === 3 || room === 13 ? 1 : WALLS) - free.both) * eases;
      for (const one of all) {
        const [x, y, z] = one.at, far = Math.hypot(ear.x - x, ear.y - y, ear.z - z);
        if (!one.here) { if (far > one.reach) continue; one.here = sound.stays(one.at, one.loud, (audio, noise, to) => { const { next, ends } = one.makes(audio, noise, to); Object.assign(one, { audio, next, due: 0 }); return ends; }); } else if (far > one.reach + 2) { one.here.ends(); one.here = null; continue; }
        // A cricket falls silent when somebody comes too near, and waits until it is quiet again.
        if (one.shy) one.hush = me.speed > 0.05 && Math.hypot(me.at[0] - x, me.at[2] - z) < 1.8 ? 5 : one.hush - dt; const much = one.off || one.hush > 0 ? 0 : clamp((one.reach - far) / one.over) * free[one.where]; one.here.louder(much); if (!one.audio) continue;
        const t = one.audio.currentTime; one.due = Math.max(one.due, t + 0.03); while (much > 0.01 && one.due < t + AHEAD) one.due += one.next(one.due);
        // Between two talks, when nothing rings any more, the sparrows are somewhere else.
        if (one.spots) { const waits = one.due > t + 1; if (one.waited && !waits) one.here.moves(any(one.spots)); one.waited = waits; }
      }
      if (traffic.on && !car) car = sound.stays(traffic.at, LOUD.rickshaw, (audio, noise, to) => { engine = { audio, ...motor(audio, noise, to) }; engine.strokes.frequency.value = 39 * traffic.runs; return engine.ends; }); if (!car) return; if (!traffic.on) { car.ends(); car = engine = null; return; }
      car.moves(traffic.at); car.louder(traffic.open * free.front); engine?.air.frequency.setTargetAtTime(mix(380, 1900, traffic.open), engine.audio.currentTime, 0.15);
    }
  };
}
