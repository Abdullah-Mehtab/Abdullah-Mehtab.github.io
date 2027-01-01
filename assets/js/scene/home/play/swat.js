// ABOUTME: What Cassie does with a paw while somebody plays her: she steps up to a thing, looks at it, shifts her weight to the other foreleg, and taps it, a hand's breadth at a time, until it goes over the edge. Then she watches it fall.
// ABOUTME: The timing is that of real cats on film. The paw itself moves the thing (touch in things.js); nothing here throws it.
import * as THREE from "../../../../vendor/three/three.module.min.js";
import { mix, soft, wrap } from "../way.js";

const REACH = 0.43, PAW = 0.032;                   // how far before her middle a thing may be for her paw to get behind it, in metres; how thick a paw is
const FELL = 0.30;                                 // so far under where it stood a thing has gone over an edge, and not down a kerb or a stair (m)
const [LOOKS, SHIFTS, OUT, PUSH, BACK, HOLDS, STUCK] = [0.06, 0.10, 0.13, 0.10, 0.13, 0.26, 0.14];    // seconds: she looks, shifts her weight, reaches, pushes, draws the paw back, and holds it up when the thing has gone; and so long she tries in vain to get nearer or to turn

export function swatter({ me, told }, things) {
  const v3 = () => new THREE.Vector3(), paw = { leg: 1, at: v3(), share: 0, fold: 0, toe: 0 }, last = v3(), speed = v3(), from = v3(), to = v3(), rest = v3(), way = v3(), seen = v3(); let now = null;          // seen: what she looks at meanwhile. Others tell her where to look as well (me.watches), and what is theirs is not touched here
  const side = (at) => { const dx = at.x - me.at[0], dz = at.z - me.at[2]; return dx * Math.sin(me.turn) + dz * Math.cos(me.turn) > 0 ? 1 : -1; }, before = (ahead, aside, high, out) => { const c = Math.cos(me.turn), s = Math.sin(me.turn), [x, , z] = me.chest.at; return out.set(x + c * ahead + s * aside, me.chest.at[1] + high, z - s * ahead + c * aside); };
  // walks: somebody presses a key to go on meanwhile. With nothing before her she swipes in passing then and does not stop for it.
  function begin(walks = false) {
    if (now || !["walk", "rest", "rise"].includes(me.doing)) return; const t = things.near(me); now = { t, passes: walks && !t && me.doing === "walk", name: t ? "comes" : "looks", since: 0, taps: 0, all: 0, side: t ? side(t.at) : Math.random() < 0.5 ? 1 : -1, plain: !t, stood: t?.at.y, ball: (t?.round && t.wide > 0.03) || t?.rolls.length > 0 || Boolean(t && things.leaning(t)), reach: REACH + (t?.large ? t.wide - 0.06 : 0) }; paw.share = 0; me.watches = t ? seen.copy(t.at) : null;
  }
  const next = (name) => { now.name = name; now.since = 0; };
  // Taps at places she is told, one after another: place() says where the next one is, hit(n) hears of each. comes: tells whether she can step up to it, if it is too far for her paw.
  function tap({ times, place, hit, comes = null }) { if (now) return; const at = place(); now = { t: null, name: "faces", since: 0, taps: 0, all: 0, side: side({ x: at[0], z: at[2] }), keys: { times, place, hit, at, comes } }; me.watches = seen.set(...at); }
  // Behind the thing, seen from where it has to go.
  function aim() { const { t } = now, { turn, far } = things.over(t, Math.atan2(me.at[2] - t.at.z, t.at.x - me.at[0])); now.turn = turn; now.far = far; way.set(Math.cos(turn), 0, -Math.sin(turn)); if (t.large || things.leaning(t)) { things.sideOf(t, turn, PAW + 0.012, from); from.y -= 0.021; return; } const back = t.thick(t.mid) + PAW + 0.012; from.copy(t.at).addScaledVector(way, -back); from.y = Math.max(t.at.y - t.mid + PAW, Math.min(t.at.y + t.high * 0.2, t.at.y - t.mid + 0.11)) - 0.021; }
  function end() { now = null; paw.share = 0; me.leans = 0; if (me.watches === seen) me.watches = null; }

  // Says where her paw is, and goes on with what it does. Gives back null when it has nothing to do.
  function update(dt) {
    if (!now) return null; now.since += dt; now.all += dt; const { t, since } = now, wants = told.much > 0.05 && !told.errand; if ((wants && now.name !== "taps" && !now.passes) || !["walk", "rest", "rise"].includes(me.doing) || now.all > 7) { end(); return null; }
    if (now.keys) return keys(dt); if (t) me.watches = seen.copy(t.at); const turn = t ? Math.atan2(me.at[2] - t.at.z, t.at.x - me.at[0]) : me.turn, off = wrap(turn - me.turn), far = t ? Math.hypot(t.at.x - me.at[0], t.at.z - me.at[2]) : 0;
    if (now.name === "comes") {
      // It has gone over the edge while she was still after it, by her paw or because she walked into it. She stays up there and looks where it goes.
      if (t.at.y < now.stood - FELL) { told.errand = false; told.much = 0; next("downs"); paw.share = 0; return null; }
      // A few steps, until it lies right before her. told.errand: these are her own steps and nobody's keys.
      told.errand = true; if (far > now.reach && since < 1.3) { told.way = turn; told.much = far > now.reach + 0.25 ? 0.7 : 0.35; } else if (Math.abs(off) > 0.35 && since < 1.6) { told.way = turn; told.much = 0.06; } else { told.much = 0; if (since > 1.6 && far > now.reach + 0.18) { end(); told.errand = false; return null; } now.side = side(t.at); aim(); next("looks"); } if (me.speed < 0.05 && since > 0.5 && far <= now.reach + 0.06 && Math.abs(off) < 0.6) { told.much = 0; now.side = side(t.at); aim(); next("looks"); } return null;
    }
    told.errand = false; const w = now.side, share = now.name === "looks" ? 0 : now.name === "shifts" ? 0 : now.name === "downs" ? 1 - soft(since / 0.24) : Math.min(1, (paw.share || 0) + dt / 0.09); me.leans += ((now.name === "downs" ? 0 : 1) - me.leans) * (1 - Math.exp(-dt * 14)); me.shift = w * 0.034 * (now.name === "looks" ? 0 : now.name === "shifts" ? soft(since / SHIFTS) : now.name === "downs" ? 1 - soft(since / 0.24) : 1); paw.leg = w > 0 ? 1 : 3; paw.share = share;
    if (now.name === "looks") { if (since > (now.ball || now.plain ? 0.05 : LOOKS)) next("shifts"); return paw; }
    if (now.name === "shifts") { if (since > (now.ball || now.plain ? 0.08 : SHIFTS)) { before(0.10, w * 0.05, 0.05, rest); paw.at.copy(rest); last.copy(rest); next("taps"); if (t) aim(); } return paw; }
    if (now.name === "taps") {
      const quick = now.ball || now.plain, [out, push, back] = now.plain ? [0.12, 0.13, 0.16] : quick ? [0.09, 0.09, 0.14] : [OUT, PUSH, BACK], long = out + push + back, k = since; if (now.plain) before(0.17, w * 0.13, 0.20, rest); else before(0.19, w * 0.055, 0.155, rest); if (now.plain) { from.copy(before(0.24, w * 0.19, 0.27, to)); before(0.34, w * 0.02, 0.12, to); } else { const deep = quick ? 0.16 : now.far !== null && now.far < 0.12 ? 0.15 : 0.09; to.copy(from).addScaledVector(way, deep); }
      if (k < out) { const e = soft(k / out); paw.at.lerpVectors(rest, from, e); paw.at.y += 0.06 * Math.sin(Math.PI * e); paw.fold = mix(-1.05, -0.25, e); paw.toe = mix(-0.3, 0.1, e); } else if (k < out + push) { const e = (k - out) / push; paw.at.lerpVectors(from, to, quick ? soft(e) : e * e * (3 - 2 * e)); paw.fold = -0.25 - 0.25 * e; paw.toe = 0.1; } else { const e = soft((k - out - push) / back); paw.at.lerpVectors(to, rest, e); paw.at.y += 0.05 * Math.sin(Math.PI * e); paw.fold = mix(-0.5, -1.05, e); paw.toe = mix(0.1, -0.3, e); }
      speed.copy(paw.at).sub(last).multiplyScalar(1 / Math.max(dt, 1e-3)); 
      // It touches once for every sixtieth of a second, along its way since the last picture. At thirty pictures a second it would else be past the middle of a small thing, and push it up or back.
      if (t && k >= out * 0.8 && k < out + push) for (let n = Math.max(1, Math.round(dt * 60)), i = 1; i <= n; i += 1) { rest.lerpVectors(last, paw.at, i / n); rest.y += 0.021; things.touch(rest, PAW, speed, t); } last.copy(paw.at);
      if (k < long) return paw; now.taps += 1; const gone = t && !t.large && (t.at.y < me.chest.at[1] - 0.10 || t.at.y < now.stood - 0.025 || t.at.distanceTo(from) > 0.45 || t.v.lengthSq() > 0.5); if (now.plain || quick || gone || now.taps >= (t.large ? 2 : 6)) { next(gone && !quick ? "holds" : "downs"); return paw; } if (Math.hypot(t.at.x - me.at[0], t.at.z - me.at[2]) > now.reach + 0.10) { paw.share = 0; next("comes"); return null; } aim(); now.since = 0.0; return paw;
    }
    if (now.name === "holds") { before(0.22, w * 0.045, 0.13, paw.at); paw.fold += (-1.15 - paw.fold) * (1 - Math.exp(-dt * 12)); paw.toe = -0.3; if (since > HOLDS) next("downs"); return paw; }
    if (now.name === "downs") { if (since > 0.24) { const seen = t ? 0.9 : 0; if (since > 0.24 + seen) end(); return null; } return paw; } return null;
  }
  // She walks up to the place as long as that gets her nearer. What holds her up may be the shelf on which it stands. It is the same with turning.
  function keys(dt) {
    const { keys: k, side: w } = now, [x, y, z] = k.at, turn = Math.atan2(me.at[2] - z, x - me.at[0]); if (now.name === "faces") { told.errand = true; const off = wrap(turn - me.turn); const far = Math.hypot(x - me.at[0], z - me.at[2]); if (far < (now.best ?? Infinity) - 0.012) { now.best = far; now.nearer = now.since; } if (far > 0.47 && now.since < 1.3 && now.since - now.nearer < STUCK && Math.abs(off) < 1.2 && k.comes?.()) { told.way = turn; told.much = 0.35; return null; } if (Math.abs(off) < (now.least ?? Infinity) - 0.05) { now.least = Math.abs(off); now.turned = now.since; } if (Math.abs(off) > 0.25 && now.since < 1.2 && now.since - now.turned < STUCK) { told.way = turn; told.much = 0.06; return null; } told.much = 0; now.there ??= now.since; if (me.speed > 0.04 && now.since - now.there < 0.3) return null; told.errand = false; next("taps"); before(0.12, w * 0.05, 0.10, last); paw.at.copy(last); paw.leg = w > 0 ? 1 : 3; }
    told.much = 0; const down = 0.11, up = 0.13, s = now.since; paw.share = Math.min(1, (paw.share || 0) + dt / 0.12); me.shift = w * 0.022 * paw.share; if (now.taps >= k.times) { paw.share = 1 - soft(s / 0.25); if (s > 0.25) end(); return now ? paw : null; }
    // It counts in the first picture in which her paw is down. A slow machine may have none while it comes down.
    if (!now.down && s > down * 0.85) { now.down = true; k.hit(now.taps); }
    to.set(x, y, z); rest.copy(to); rest.y += 0.075; if (s < down) { const e = soft(s / down); paw.at.lerpVectors(last, to, e); paw.at.y += 0.03 * Math.sin(Math.PI * e); } else { paw.at.lerpVectors(to, rest, soft((s - down) / up)); if (s > down + up) { last.copy(paw.at); now.taps += 1; now.down = false; now.since = 0; k.at = k.place(); } } paw.fold = -0.35; paw.toe = -0.15; return paw;
  }
  return { begin, tap, update, end, get busy() { return Boolean(now); }, get passes() { return Boolean(now?.passes); },
    // Her paw is down again and she only looks after what she has hit: whoever still holds the key for walking need not wait for that.
    get done() { return !now || (now.name === "downs" && now.since > 0.24); },
    get paws() { return Boolean(now) && now.name !== "comes"; },
    // On which side of her the thing goes down: 1 to her right, -1 to her left.
    get falls() { const off = now?.turn === undefined ? 0 : wrap(now.turn - me.turn); return Math.abs(off) < 0.12 ? -(now?.side ?? 1) : -Math.sign(off); }, get thing() { return now?.t ?? null; } };
}
