// ABOUTME: How Cassie looks at things: her eyes jump there first, her head follows in one quick turn, her ears come a moment later, and then all of it holds still.
// ABOUTME: The timing is that of a real cat on film: a turn takes a third to half a second, a blink a fifth. Plain sums, nothing here draws.
import { clamp, mix, soft } from "./way.js";

// One turn from where the head is, at the speed it has, to where it wants to be, without a jerk at either end.
function path(x0, v0, x1) { const d = x1 - x0 - v0, a = 10 * d + 4 * v0, b = -15 * d - 7 * v0, c = 6 * d + 3 * v0; return { at: (s) => x0 + s * (v0 + s * s * (a + s * (b + s * c))), speed: (s) => v0 + s * s * (3 * a + s * (4 * b + s * 5 * c)) }; }

// The head: [yaw, pitch, tilt]. slack: how far something may move before the head goes after it; the eyes cover that much alone.
export function headTurns() {
  const now = [0, 0, 0], speed = [0, 0, 0], goal = [0, 0, 0]; let plan = null, t = 0, long = 1, rested = 1, slid = 0;
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] - b[2]) * 0.6);
  return {
    now, get busy() { return Boolean(plan); }, get swing() { return speed[0]; },
    jump(to) { for (let i = 0; i < 3; i += 1) { now[i] = goal[i] = to[i]; speed[i] = 0; } plan = null; rested = 1; },
    // Her body turns under her: her head stays where it was, seen from outside, as a cat's does.
    shift(by) { now[0] = clamp(now[0] + by, -1.6, 1.6); goal[0] = clamp(goal[0] + by, -1.6, 1.6); if (plan) slid += by; },
    // Left becomes right, in the middle of a turn as well.
    mirror() { for (const i of [0, 2]) { now[i] *= -1; goal[i] *= -1; speed[i] *= -1; if (plan) { const { at, speed: fast } = plan[i]; plan[i] = { at: (s) => -at(s), speed: (s) => -fast(s) }; } } slid *= -1; },
    update(dt, want, { slack = 0.11, hurry = 1 } = {}) {
      const gap = far(want, goal); rested = plan ? 0 : rested + dt;
      if ((plan ? gap > slack * 0.6 && t > 0.09 : gap > slack || (gap > 0.025 && rested > 0.45))) { long = clamp((0.19 + 0.34 * far(want, now)) / hurry, 0.15, 0.72); plan = now.map((x, i) => path(x, speed[i] * long, want[i])); for (let i = 0; i < 3; i += 1) goal[i] = want[i]; t = 0; slid = 0; }
      if (!plan) return; t += dt; const s = Math.min(1, t / long); for (let i = 0; i < 3; i += 1) { now[i] = i ? plan[i].at(s) : clamp(plan[i].at(s) + slid, -1.6, 1.6); speed[i] = plan[i].speed(s) / long; } if (s === 1) { plan = null; speed.fill(0); }
    }
  };
}

// A value that goes through [time, value] points, eased from one to the next.
export function along(t, keys) { let i = 1; while (i < keys.length - 1 && keys[i][0] < t) i += 1; const [ta, a] = keys[i - 1], [tb, b] = keys[i]; return mix(a, b, soft((t - ta) / (tb - ta))); }

// Her lids, each eye by itself: open unless a blink runs. Never half shut for long: that is what looks drunk.
const KINDS = { blink: [[0, 1], [0.07, 0], [0.10, 0], [0.21, 1]], slow: [[0, 1], [0.24, 0], [0.62, 0], [0.92, 1]], wink: [[0, 1], [0.09, 0], [0.19, 0], [0.32, 1]], after: [[0, 0], [0.32, 0], [0.56, 1]] };
// Between two blinks of her own pass 22 to 30 seconds: a cat blinks far less than a person.
export function lids(chance = Math.random) {
  const wait = () => 22 + 8 * chance(); let kind = null, side = 0, t = 0, next = wait(); const open = [1, 1];
  return {
    open, get busy() { return Boolean(kind); }, play(what, which = 0) { kind = KINDS[what]; side = which; t = 0; next = wait(); },
    // hold: no blink of her own now, she is in the middle of something.
    update(dt, base, hold = false) { next = hold ? Math.max(next, 0.8) : next - dt; if (!kind && next < 0) this.play("blink"); let v = 1; if (kind) { t += dt; v = along(t, kind); if (t >= kind[kind.length - 1][0]) kind = null; } for (const i of [0, 1]) open[i] = base * (kind && side && side !== i + 1 ? 1 : v); }
  };
}

// An ear or a paw on a spring: quick, with a little too much at the end.
export function spring(stiff = 420, damp = 24) { let x = 0, v = 0; return { get now() { return x; }, set(value) { x = value; v = 0; }, update(dt, goal) { for (let left = Math.min(dt, 0.1); left > 0; left -= 0.008) { const h = Math.min(left, 0.008); v += ((goal - x) * stiff - v * damp) * h; x += v * h; } return x; } }; }
