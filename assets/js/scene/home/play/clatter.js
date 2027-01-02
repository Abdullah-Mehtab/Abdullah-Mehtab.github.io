// ABOUTME: The sounds of a cat let loose: things that fall, paws that land, water, cloth, and whatever goes on by itself (street-sounds.js). Nothing is recorded. Everything is worked out from a few tones and a little noise.
import { clamp } from "../way.js";

// The steel shutter of a shop, in the numbers a loose thing has (KINDS in things.js).
const SHUTTER = { tones: [410, 935, 1720, 2480], rings: 0.09, knock: 0.7 }, some = (a, b) => a + (b - a) * Math.random();

export function clatter() {
  let audio = null, out = null, noise = null, ear = null; const going = new Set();
  function open() { out = audio.createGain(); out.gain.value = 0.5; out.connect(audio.destination); }
  function ready() {
    if (audio) return audio.resume?.(); const Kind = window.AudioContext || window.webkitAudioContext; if (!Kind) return; audio = new Kind(); open();
    // Three seconds of it: where a sound goes on, one hears a shorter piece come round.
    noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate); const data = noise.getChannelData(0); for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  // How loud and from which side something is heard: ear tells how far it is and how far to the right (-1 to 1). A place is a vector, or three numbers as a mark has them.
  const NEAR = { far: 1, side: 0 }, placeOf = (at) => (Array.isArray(at) ? { x: at[0], y: at[1], z: at[2] } : at), heard = (at, much, carries = 1) => { const { far, side } = ear?.(placeOf(at)) ?? NEAR; return { loud: much / (1 + (far * 0.6) / carries), aside: clamp(side, -0.8, 0.8) }; };
  function toEar({ loud, aside }) { const gain = audio.createGain(), pan = audio.createStereoPanner?.(); gain.gain.value = loud; if (pan) { pan.pan.value = aside; gain.connect(pan); pan.connect(out); } else gain.connect(out); return { gain, pan }; }
  const voice = (at, loud, carries) => toEar(heard(at, loud, carries)).gain;
  function burst(to, from, long, low, high, loud) { const s = audio.createBufferSource(), band = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = noise; s.loop = true; band.type = "bandpass"; band.frequency.value = Math.sqrt(low * high); band.Q.value = band.frequency.value / (high - low); g.gain.setValueAtTime(loud, from); g.gain.exponentialRampToValueAtTime(0.0008, from + long); s.connect(band); band.connect(g); g.connect(to); s.start(from, Math.random() * 0.2); s.stop(from + long + 0.02); }
  function hit(to, t, kind, hard) {
    burst(to, t, 0.05 + 0.03 * kind.knock, 180, 900, 0.9 * kind.knock); kind.tones.forEach((hz, i) => { const o = audio.createOscillator(), g = audio.createGain(), long = kind.rings * (1 - i * 0.18) * (0.6 + 0.6 * hard); o.frequency.value = hz * (0.97 + 0.06 * Math.random()); g.gain.setValueAtTime(0.34 / (1 + i * 0.7), t); g.gain.exponentialRampToValueAtTime(0.0006, t + Math.max(0.03, long)); o.connect(g); g.connect(to); o.start(t); o.stop(t + long + 0.05); });
  }
  // A drop closes a little bubble of air under itself, and that is what one hears: a tone that jumps up while it dies away.
  function plop(to, t, hz, long, loud) { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * 1.7, t + long); g.gain.setValueAtTime(0.0008, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0006, t + long); o.connect(g); g.connect(to); o.start(t); o.stop(t + long + 0.02); }
  // Something that goes on, as loud and on the side as it is heard now. It glides there, or one would hear every step.
  function settles(one) {
    const { loud, aside } = heard(one.place, one.loud * one.k), t = audio.currentTime;
    if (Math.abs(loud - one.was) > 1e-5) { one.was = loud; one.gain.gain.setTargetAtTime(loud, t, 0.08); } if (one.pan && Math.abs(aside - one.aside) > 0.004) { one.aside = aside; one.pan.pan.setTargetAtTime(aside, t, 0.08); }
  }
  return {
    ready, set ear(f) { ear = f; },
    knock(kind, hard, at) { if (audio) hit(voice(at, kind.loud * (0.25 + 0.75 * hard)), audio.currentTime + 0.004, kind, hard); },
    // Something recorded, once, from a place. pace: how fast it is played, and so how high. carries: so many times as far as other sounds.
    plays(take, at, loud, pace, carries = 1) { if (!audio) return; const from = audio.createBufferSource(); from.buffer = take; from.playbackRate.value = pace; from.connect(voice(at, loud, carries)); from.start(audio.currentTime + 0.05); },
    paper(at) { if (!audio) return; const t = audio.currentTime, to = voice(at, 0.10 + 0.05 * Math.random()); for (let i = 0; i < 3; i += 1) burst(to, t + i * (0.03 + 0.03 * Math.random()), 0.05, 2200, 7000, 0.6); },
    // Claws in bark or on bamboo.
    claws(at) { if (!audio) return; const to = voice(at, 0.11 + 0.05 * Math.random()); burst(to, audio.currentTime, 0.055, 1300, 5200, 0.6); burst(to, audio.currentTime + 0.012, 0.04, 200, 700, 0.5); },
    // Claws that are pulled down bark, or down a sack: many small threads that tear, one after the other.
    scratches(at, cloth) { if (!audio) return; const t = audio.currentTime + 0.002, to = voice(at, cloth ? 0.28 : 0.34); for (let i = 0; i < 9; i += 1) burst(to, t + i * 0.020 + some(0, 0.008), 0.026, cloth ? 1500 : 700, cloth ? 7000 : 4200, some(0.3, 0.75) * (1 - i * 0.07)); burst(to, t, 0.17, cloth ? 900 : 260, cloth ? 3600 : 1300, 0.28); },
    // A paw that comes down in shallow water.
    splash(at) { if (!audio) return; const t = audio.currentTime + 0.002, to = voice(at, some(0.20, 0.28)); burst(to, t, 0.06, 1100, 5200, 0.55); burst(to, t + 0.012, 0.09, 380, 1500, 0.35); plop(to, t + 0.02, some(480, 760), 0.05, 0.3); },
    // A switch.
    clicks(at) { if (!audio) return; const t = audio.currentTime + 0.002, to = voice(at, 0.55); burst(to, t, 0.012, 1800, 5200, 0.7); burst(to, t + 0.045, 0.010, 900, 2600, 0.35); },
    // Two short ones: beep, the electric horn of a motorbike, or bulb, a rubber ball with a brass reed as rickshaws have it.
    honks(at, kind) {
      if (!audio) return; const beep = kind === "beep", to = voice(at, beep ? 0.46 : 0.68), box = audio.createBiquadFilter(); box.type = beep ? "lowpass" : "bandpass"; box.frequency.value = beep ? 2600 : 900; box.Q.value = beep ? 0.7 : 0.9; box.connect(to);
      for (const [k, long] of (beep ? [[0, 0.15], [0.22, 0.24]] : [[0, 0.20], [0.30, 0.30]])) { const t = audio.currentTime + 0.004 + k; for (const hz of beep ? [435, 548] : [196, 262, 394]) { const o = audio.createOscillator(), g = audio.createGain(); o.type = beep ? "square" : "sawtooth"; o.frequency.setValueAtTime(hz * (beep ? 1 : 0.88), t); o.frequency.linearRampToValueAtTime(hz, t + 0.05); if (!beep) o.frequency.linearRampToValueAtTime(hz * 0.90, t + long); g.gain.setValueAtTime(0.0008, t); g.gain.exponentialRampToValueAtTime(beep ? 0.16 : 0.30, t + 0.018); g.gain.setValueAtTime(beep ? 0.16 : 0.26, t + long - 0.04); g.gain.exponentialRampToValueAtTime(0.0006, t + long); o.connect(g); g.connect(box); o.start(t); o.stop(t + long + 0.02); } }
    },
    // A flock that takes off: many wings at once, fast at first, further and further off.
    wings(at, loud) { if (!audio) return; const t = audio.currentTime, to = voice(at, 0.34 * loud); for (let b = 0; b < 5; b += 1) { const from = t + b * (0.04 + 0.05 * Math.random()), every = 0.098 + 0.022 * Math.random(); for (let i = 0; i < 11; i += 1) burst(to, from + i * every, 0.06 + 0.02 * Math.random(), 260 + 60 * b, 2600 + 300 * b, 0.42 * Math.exp(-i * 0.24)); } },
    paws(hard, at) { if (audio) burst(voice(at, 0.5 * hard), audio.currentTime, 0.07, 90, 420, 0.8); },
    // One drop that falls into water.
    drip(at) { if (!audio) return; const t = audio.currentTime + 0.002, to = voice(at, 0.24); burst(to, t, 0.012, 2600, 7000, 0.25); plop(to, t + 0.006, some(820, 1250), some(0.05, 0.09), 0.5); },
    // Water that shoots out of a pipe into a bucket for so many seconds: a rush that swells and drops, full of bubbles.
    gush(at, seconds) {
      if (!audio) return; const t = audio.currentTime + 0.002, to = voice(at, 0.28), g = audio.createGain(); g.gain.setValueAtTime(0.0008, t); for (let k = 0.1; k < seconds; k += 0.14) g.gain.linearRampToValueAtTime(some(0.55, 1), t + k); g.gain.linearRampToValueAtTime(0, t + seconds + 0.3); g.connect(to);
      for (const [hz, wide, loud] of [[420, 0.8, 1], [2300, 0.6, 0.45]]) { const s = audio.createBufferSource(), band = audio.createBiquadFilter(), level = audio.createGain(); s.buffer = noise; s.loop = true; band.type = "bandpass"; band.frequency.value = hz; band.Q.value = wide; level.gain.value = loud; s.connect(band); band.connect(level); level.connect(g); s.start(t, some(0, 2)); s.stop(t + seconds + 0.32); }
      for (let k = 0.08; k < seconds + 0.2; k += some(0.03, 0.11)) plop(g, t + k, some(320, 1100), some(0.03, 0.07), some(0.1, 0.35));
    },
    // The mouse: so many squeaks one after another, high and short, each of them up and down again.
    squeaks(at, many) {
      if (!audio) return; const to = voice(at, 0.16); let t = audio.currentTime + 0.004; for (let i = 0; i < many; i += 1) {
        const hz = some(2900, 3500), long = some(0.06, 0.10); for (const [times, loud] of [[1, 0.5], [2, 0.10]]) { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.setValueAtTime(hz * times * 0.78, t); o.frequency.exponentialRampToValueAtTime(hz * times * 1.28, t + long * 0.4); o.frequency.exponentialRampToValueAtTime(hz * times * 0.92, t + long); g.gain.setValueAtTime(0.0008, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.008); g.gain.setValueAtTime(loud, t + long * 0.55); g.gain.exponentialRampToValueAtTime(0.0006, t + long); o.connect(g); g.connect(to); o.start(t); o.stop(t + long + 0.02); }
        burst(to, t, long * 0.7, 3000, 9000, 0.05); t += long + some(0.03, 0.08);
      }
    },
    // Her tongue in the water, once.
    lap(at) { if (!audio) return; const t = audio.currentTime + 0.002, to = voice(at, 0.22); burst(to, t, 0.028, 900, 3600, 0.35); plop(to, t + 0.022, some(620, 880), 0.035, 0.35); },
    // Wet cloth that she sets swinging: a dull slap, and its edge after it.
    flaps(at) { if (!audio) return; const t = audio.currentTime + 0.002, to = voice(at, some(0.24, 0.32)); burst(to, t, 0.10, 110, 700, 0.8); burst(to, t + some(0.05, 0.08), 0.07, 500, 2400, 0.4); burst(to, t + some(0.15, 0.22), 0.09, 200, 1300, 0.4); },
    // A shutter somebody bumps against: its slats knock on each other, slower and softer each time.
    rattle(at) { if (!audio) return; const to = voice(at, 0.30); let t = audio.currentTime + 0.004, every = 0.045; for (let i = 0; i < 7; i += 1) { hit(to, t, SHUTTER, 0.75 * Math.exp(-i * 0.35)); t += every * some(0.8, 1.2); every *= 1.16; } },
    // A sound that goes on at a place. make(audio, noise, to) joins its nodes to "to" and gives back what ends them, which is told when (in the time of audio). Without a loudspeaker it is all the same to whoever asked, and nothing sounds.
    stays(at, loud, make) {
      const one = { place: null, loud, k: 1, was: 0, aside: 0 }, moves = (to) => { const { x, y, z } = placeOf(to); one.place = { x, y, z }; }; moves(at);
      if (audio) { Object.assign(one, toEar({ loud: 0, aside: 0 })); one.stop = make(audio, noise, one.gain); going.add(one); }
      return { moves, louder(k) { one.k = k; }, ends() { if (!going.delete(one)) return; const t = audio.currentTime; one.gain.gain.setTargetAtTime(0, t, 0.05); one.stop(t + 0.3); } };
    },
    // Everything that goes on is as loud and on the side as it is now. To be told about ten times a second.
    hears() { for (const one of going) settles(one); },
    // Everything stands still where it is, and goes on with ready(): for a page nobody looks at.
    pauses() { audio?.suspend?.(); },
    // The end of all of it. What still rings is cut off from the loudspeaker, or it would ring on when she is played the next time.
    rest() { if (!audio) return; for (const one of going) one.stop(audio.currentTime); going.clear(); out.disconnect(); open(); audio.suspend?.(); }
  };
}
