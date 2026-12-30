// ABOUTME: Cassie off the ground: she looks for something to land on, gathers herself, pushes off, flies as gravity has it, lands on her forepaws and brings her hips after. What is too high for that she hooks with her forepaws and pulls herself up. On bark and bamboo her claws hold, and she climbs.
// ABOUTME: Whatever she jumps or steps off, she comes down on her feet somewhere: there is no place in the air. Plain sums; roam.js has her on the ground, stride.js moves her legs.
import { clamp, mix, soft, wrap } from "../way.js";
import { LONG, MIDDLE } from "./stride.js";

const G = 11.4;                                                       // a little more than it is: she is a third larger than a real cat, and would seem to float
const [CLEAN, HOOKS, FARTHEST, DEEPEST] = [1.42, 2.36, 2.6, 30];   // so high she jumps with all four paws, so high she gets hold of an edge, so far across, and so deep down
const [FORE, AFT] = [LONG - MIDDLE, MIDDLE], [BODY, SKULL] = [0.088, 0.085], [UP, LOW] = [0.26, 0.275];
const TALLER = 0.13;                                                 // so much higher her middle is once she is stretched to the tips of her hind paws
const HOMES = 6;                                                      // how much she can steer in the air (m/s²)
const [FITS, BACK] = [0.42, 0.60];                                   // so much room she needs down there, beyond a low edge, to come down on all four paws: between the head of a bed and the wall she would dive in and climb out again for ever. Only where she hops back up by herself and where what stands there is too high to go on over (BACK): from higher up she does not come back, and must not stand there for ever
const SLOWS = 15;                                                     // how quickly she stops while she gathers herself, a second
const SINKS = 2.6;                                                    // m/s, how quickly her hips go down for a jump: off the run there is time for a few centimetres only, and for all of it in one picture she would twitch
const GRIP = 0.20;                                                  // how far her body hangs from the wall
const [CLINGS, RUMP, BOUND, CLIMBS, SPRING] = [0.125, 0.205, 0.42, 1.30, 1.45];   // on a trunk: how far from it her shoulders and her hips are, how far one bound takes her, how fast that goes (m/s), and from how far off she jumps at it
const hyp = Math.hypot;

export function leaper(solid, me, told, keepOut) {
  const mid = [0, 0, 0], v = [0, 0, 0], ball = [0, 0, 0], way3 = [0, 0, 0]; let now = null, target = null, look_ = 0, search = null;
  // Puts hips and shoulders where they are when her middle is there and she points so far up.
  function ends(pitch) { const c = Math.cos(me.turn), s = Math.sin(me.turn), f = Math.cos(pitch), u = Math.sin(pitch); for (const [e, d] of [[me.chest, FORE], [me.hips, -AFT]]) { e.at[0] = mid[0] + c * f * d; e.at[1] = mid[1] + u * d; e.at[2] = mid[2] - s * f * d; } }
  const middle = () => { const k = MIDDLE / LONG; for (let i = 0; i < 3; i += 1) mid[i] = mix(me.hips.at[i], me.chest.at[i], k); };

  // How long her hind legs push before she is off the ground. They carry her forward as well, so that much less is left to fly.
  const pushing = ({ stretch, up }) => (stretch ? clamp((2 * (TALLER + 0.06)) / Math.max(up, 1.6), 0.07, 0.125) : 0);

  // ---- what there is to land on ----------------------------------------------------------------------------------------------------------
  // Every floor over and under a place, from the top one down, with room over it for her at least ducked.
  function* floors(x, z, top, low) { let y = top; for (let n = 0; n < 8; n += 1) { const f = solid.floor(x, y, z, y - low); if (f === null) return; if (solid.over(x, f + 0.09, z, 0.4) > 0.30) yield f; y = f - 0.045; } }
  const flatAt = (x, z, y) => { let n = 0; for (const [a, b] of [[0.05, 0], [-0.05, 0], [0, 0.05], [0, -0.05]]) { const f = solid.floor(x + a, y + 0.07, z + b, 0.16); if (f !== null) n += 1; } return n >= 2; };
  // How far a floor goes on from a place in one direction, at the most so far: in steps of six centimetres, and the last of them halved twice.
  function feelFor(x, z, f, dx, dz, most) { const there = (d) => solid.floor(x + dx * d, f + 0.05, z + dz * d, 0.11) !== null; let d = 0; while (d < most && there(Math.min(most, d + 0.06))) d = Math.min(most, d + 0.06); if (d >= most) return most; for (const by of [0.03, 0.015]) if (there(d + by)) d += by; return d; }
  // Where on a top she aims for, along her way from a place on it: wish so far on, but a hand and a half from its far edge at the least, and on the narrow top of a wall in the middle.
  function centred(x, z, f, c, s, wish) { const on = feelFor(x, z, f, c, -s, 0.24), back = feelFor(x, z, f, -c, s, 0.24); return on + back < 0.24 ? (on - back) / 2 : clamp(wish, 0.07 - back, on - 0.12); }
  // The same to the side: how far to her right the place has to move to be a hand from the edge there.
  function sideways(x, z, f, c, s) { const right = feelFor(x, z, f, s, c, 0.08), left = feelFor(x, z, f, -s, -c, 0.08); return right + left > 0.14 ? 0 : (right - left) / 2; }
  // How she can stand there. Her forepaws come down close to the edge; if there is room she goes on until her hips are over it too (ahead), otherwise she turns along it (off), and on the top of a wall she stands with all four paws together.
  // On a wall that is a little narrower than she is long she can stand across it as well (across): all four paws on it, her shoulders and her hips hanging over its edges by as much. So she goes on from there without having to turn.
  const NARROW = 0.19, ROUND = [0, ...Array.from({ length: 28 }, (_, i) => (Math.floor(i / 2) + 1) * (i % 2 ? -0.2 : 0.2))];
  const roomAt = (x, y, z, c, s) => !solid.touches(x + c * 0.15, y + 0.39, z - s * 0.15, SKULL) && !solid.touches(x, y + LOW, z, 0.09), holds = (x, y, z) => { const f = solid.floor(x, y + 0.22, z, 0.44); return f !== null && !solid.touches(x, f + LOW, z, 0.09); };
  function stance(x, y, z, way) {
    let best = null; for (const off of ROUND) { if (best && Math.abs(off) * 0.6 >= best.cost) break; const a = way + off, c = Math.cos(a), s = Math.sin(a); if (!roomAt(x, y, z, c, s)) continue; for (const ahead of [0, 0.12, 0.24, 0.34]) { const nx = x + c * ahead, nz = z - s * ahead; if (ahead && (!holds(nx, y, nz) || !roomAt(nx, y, nz, c, s))) break; const back = holds(nx - c * LONG, y, nz + s * LONG), cost = Math.abs(off) * 0.6 + ahead * 0.5 + (back ? 0 : 2.4); if (!best || cost < best.cost) best = { off, ahead, back, across: false, cost };
      if (!ahead && !back && Math.abs(off) < 0.5) { const on = feelFor(x, z, y, c, -s, 0.36), behind = feelFor(x, z, y, -c, s, 0.36), wide = on + behind, far = on + (LONG - wide) / 2, price = Math.abs(off) * 0.6 + 0.3; if (wide > NARROW && wide < LONG && price < best.cost && roomAt(x + c * far, y, z - s * far, c, s) && !solid.touches(x + c * (far - LONG), y + LOW, z - s * (far - LONG), 0.09)) best = { off, ahead: far, back: true, across: true, cost: price }; } if (back) break; } if (best && !best.off && best.back && !best.across) break; } return best;
  }
  // The jump that takes her middle from one place to another, over the higher of both by so much.
  function arc(from, to, over) { const rise = to[1] - from[1], flat = hyp(to[0] - from[0], to[2] - from[2]); let up = Math.sqrt(2 * G * (Math.max(0, rise) + over)), t = (up + Math.sqrt(Math.max(0, up * up - 2 * G * rise))) / G; if (flat / t > 4.4) { t = flat / 4.4; up = rise / t + 0.5 * G * t; } return { up, t, fast: flat / t, flat, rise }; }
  // Whether nothing is in the way of it. On the way to an edge that she hooks she leans on the wall: only her middle counts, and whether something is over her head (up).
  function clear(from, to, a, up = false) { const n = Math.max(6, Math.ceil((a.flat + Math.abs(a.rise) + (a.up * a.up) / G) / 0.075)); for (let i = 1; i < n; i += 1) { const t = (a.t * i) / n, x = mix(from[0], to[0], i / n), y = from[1] + a.up * t - 0.5 * G * t * t, z = mix(from[2], to[2], i / n); if (solid.touches(x, y + LOW, z, 0.075) || (up && solid.touches(x, y + 0.62, z, 0.05))) return false; } return true; }
  // How steep she points in the air at that speed, and how quickly she comes round to it.
  const LEADS = 0.07, points = (up_, flat, hangs, deep) => { const up = up_ - G * LEADS; return clamp(Math.atan2(up, Math.max(flat, 0.9)) * (up > 0 ? 0.92 : deep ? 0.98 : 0.74), hangs ? 0.9 : deep ? -1.12 : -0.62, hangs ? 1.35 : 1.22); }, TURNS = 0.45;
  // The same for all of her: her shoulders, her head and her hips, pointing and turning as they will. She tries the jump before she makes it.
  function passes(from, to, a, stretch, off) {
    const way = Math.atan2(from[2] - to[2], to[0] - from[0]), run = 0.5 * pushing({ stretch, up: a.up }), fast = a.flat / (a.t + run), n = Math.max(8, Math.ceil((a.flat + Math.abs(a.rise) + (a.up * a.up) / G) / 0.08)), h = a.t / n; let tilt = clamp(Math.atan2(a.up, Math.max(fast, 0.7)) * 0.92, 0, 1.22), turn = way;
    for (let i = 1; i <= n; i += 1) {
      const t = h * i, k = (run + t) / (run + a.t), up = a.up - G * t, x = mix(from[0], to[0], k), y = from[1] + a.up * t - 0.5 * G * t * t, z = mix(from[2], to[2], k); tilt += (points(up, fast, false, false) - tilt) * (1 - Math.exp(-h * (up > 0 ? 9 : 8.5))); if (off && t > a.t * TURNS) turn += clamp(way + off * TURNS - turn, -5 * h, 5 * h); const c = Math.cos(turn), s = Math.sin(turn), f = Math.cos(tilt), u = Math.sin(tilt), cx = x + c * f * FORE, cy = y + u * FORE, cz = z - s * f * FORE, near = 0.15 * Math.cos(tilt * 0.6);
      if (solid.touches(cx, cy + LOW, cz, 0.078) || solid.touches(cx + c * near, cy + 0.37 + 0.15 * Math.sin(tilt * 0.6), cz - s * near, 0.074) || solid.touches(x - c * f * AFT, y - u * AFT + LOW, z + s * f * AFT, 0.07)) return false;
      if (i < n - 1) { const below = solid.floor(cx, cy + 0.24, cz, 0.15); if (below !== null && Math.abs(below - (to[1] - 0.03)) > 0.06) return false; }
    } return true;
  }

  // The places before her, column after column, a few of them in every frame: how far and which way, and what floors there are.
  function begin(way) { const from = [...me.at], list = []; for (const off of [0, 0.12, -0.12, 0.26, -0.26, 0.42, -0.42]) list.push({ off, d: 0.26 }); return { way, from, list, n: 0, best: null, places: [], k: -1, tried: [] }; }
  const PLAN = 30;                                                    // so many columns one worked out jump costs
  // Whether one simply walks up there, stair after stair. Nobody needs a ring on the floor for that.
  function walks(from, { x, z, f }) { const dx = x - from[0], dz = z - from[2], n = Math.ceil(hyp(dx, dz) / 0.11); let y = from[1]; for (let i = 1; i <= n; i += 1) { const g = solid.floor(from[0] + (dx * i) / n, y + UP - 0.02, from[2] + (dz * i) / n, UP + 0.1); if (g === null) return false; y = g; } return Math.abs(y - f) < 0.04; }
  function scan(s, many) {
    const { from } = s; for (; s.n < s.list.length; s.n += 1) {
      const ray = s.list[s.n], a = s.way + ray.off, c = Math.cos(a), sn = Math.sin(a); for (; ray.d < FARTHEST; ray.d += 0.07) {
        if ((many -= 1) < 0) return false; const x = from[0] + c * ray.d, z = from[2] - sn * ray.d; let level = null; for (const f of floors(x, z, from[1] + HOOKS + 0.06, from[1] - 1.1)) {
          const rise = f - from[1]; if (rise > -0.30 && rise <= UP) level ??= f; const up = rise > UP, across = Math.abs(rise) <= UP && ray.gap && ray.d > 0.5, low = rise < -0.3 && ray.gap && ray.d > 0.45; if (!up && !across && !low) continue; const near = up ? 0.55 + 0.15 * rise : across ? 1.0 : 0.8;
          s.places.push({ x, z, f, a, c, sn, up, rise, ray: s.n, cost: Math.abs(ray.off) * 1.5 + Math.abs(ray.d - near) * 0.55 + (up ? (rise > CLEAN ? 0.35 : 0) - 0.55 : across ? 0.15 : 1.1 - 0.1 * Math.max(rise, -3)) + (up && rise < 0.36 ? 0.15 : 0) });
        }
        // A gap: she has gone beyond what she stands on.
        if (level === null) ray.gap = true;
      }
    }
    // The best of them that she can really get to. What lies a hand from one that did not work is not tried again.
    if (s.k < 0) { s.places.sort((p, q) => p.cost - q.cost); s.k = 0; }
    for (; s.k < s.places.length && s.tried.length < 26; s.k += 1) {
      const { x, z, f, a, c, sn, up, rise, ray } = s.places[s.k]; if (s.tried.some((t) => t.ray === ray && Math.abs(t.f - f) < 0.03 && hyp(t.x - x, t.z - z) < 0.13) || (up && rise < 1.2 && walks(from, s.places[s.k]))) continue; if (many <= 0) return false; many -= PLAN; s.tried.push(s.places[s.k]);
      const by = centred(x, z, f, c, sn, up ? 0.07 : 0.04), aside = sideways(x + c * by, z - sn * by, f, c, sn), tx = x + c * by + sn * aside, tz = z - sn * by + c * aside; if (!flatAt(tx, tz, f)) continue; const plan = planned(from, [tx, f, tz], a, rise); if (plan) { s.best = plan; return true; }
    } return true;
  }
  // to: where her forepaws come down. Null when she cannot get there or not stand there.
  function planned(from, to, way, rise) {
    const stands = stance(to[0], to[1], to[2], way); if (!stands?.back) return null; const c = Math.cos(way), s = Math.sin(way);
    if (rise > CLEAN) { const edge = lip(to, way); if (!edge || !openTo(edge, to, c, s)) return null; const at = [edge[0] - c * GRIP, to[1] - 0.62, edge[2] + s * GRIP], up_ = [from[0], from[1] + TALLER, from[2]], a = arc(up_, at, 0.03); if (!clear(up_, at, a, true)) return null; return { to, way, rise, hang: edge, stands, arc: a, aim: at }; }
    const faces = way + stands.off * TURNS, aim = [to[0] - Math.cos(faces) * FORE, to[1] + 0.03, to[2] + Math.sin(faces) * FORE], steps = STEPS.find((d) => rises(from[0] + c * d, from[1], from[2] - s * d, c, s, d)); if (steps === undefined) return null; const from_ = [from[0] + c * steps, from[1] + TALLER * (rise > UP ? 1 : 0.55), from[2] - s * steps]; for (const over of rise > UP ? [0.03 + 0.05 * clamp(rise / 1.2), 0.14, 0.32, 0.55] : [0.10, 0.28, 0.55, 0.85]) { const a = arc(from_, aim, over); if (passes(from_, aim, a, rise > UP ? 1 : 0.55, stands.off)) return { to, way, rise, stands, arc: a, aim, over, steps }; } return null;
  }
  // Whether there is room for her to go up at all from a place: over her shoulders and her head, and a floor there. Under the edge of a bed she takes a step back first, and away from a wall behind her one on.
  const STEPS = [0, -0.12, -0.22, 0.07]; function rises(x, y, z, c, s, moved) { if (moved && (!holds(x - c * AFT, y, z + s * AFT) || solid.touches(x - c * AFT, y + LOW, z + s * AFT, 0.08) || !holds(x + c * FORE, y, z - s * FORE))) return false; return [FORE, FORE + 0.12, FORE + 0.21].every((d) => solid.over(x + c * d, y + 0.28, z - s * d, 0.50) > 0.48) && solid.over(x - c * AFT, y + 0.30, z + s * AFT, 0.24) > 0.22; }
  // Whether it is open air from before an edge to where she will stand on it, and straight up before it as well: a narrow ledge may run on into a hollow wall, and the rim of an arch has a wall over it.
  const openTo = ([x, y, z], to, c, s) => solid.sees(x - c * 0.10, y - 0.32, z + s * 0.10, x - c * 0.10, y + 0.34, z + s * 0.10) && [0.14, 0.34].every((high) => solid.sees(x - c * 0.14, y + high, z + s * 0.14, to[0] + c * 0.10, to[1] + high, to[2] - s * 0.10));
  // Where the edge is that she hooks: the last floor of that height on the line towards her, with a wall under it.
  function lip(to, way) { const c = Math.cos(way), s = Math.sin(way); let x = to[0], z = to[2]; for (let d = 0; d < 0.4; d += 0.012) { const nx = to[0] - c * d, nz = to[2] + s * d; if (solid.floor(nx, to[1] + 0.05, nz, 0.10) === null) return [x, to[1], z]; x = nx; z = nz; } return null; }

  // Looks round for her, a little in every frame, so that a jump that is asked for goes at once and the page can show where to.
  function look(dt, way) { clock += dt; look_ -= dt; if (me.doing !== "walk") { search = null; if (me.doing === "rest") target = null; return; } if (!search && look_ <= 0) { look_ = 0.10; search = begin(way); } if (search && scan(search, 34)) { const bark = trunk(way); target = bark ? { clings: true, to: bark.at, way: bark.way, rise: 0.8 } : search.best ?? below(search.way); lately = { when: clock, way: search.way, at: search.from }; search = null; } }
  // Asked for, she takes the place the page has shown, planned anew from where she is by now, unless she has come too close to it or past it in the meantime.
  function ready(way) { if (!target || target.clings || target.down) return null; const { to } = target, dx = to[0] - me.at[0], dz = to[2] - me.at[2], on = Math.atan2(-dz, dx), far = hyp(dx, dz); return Math.abs(wrap(on - way)) < 0.6 && far > 0.28 && far < FARTHEST + 0.3 ? planned(offs(), to, on, to[1] - me.at[1]) : null; }
  // Where her middle will be when she goes off: walking, she comes to a stand first.
  const offs = () => { const far = me.speed > 1.2 ? 0 : me.speed / SLOWS; return [me.at[0] + Math.cos(me.turn) * far, me.at[1], me.at[2] - Math.sin(me.turn) * far]; };
  // Whether she has just looked that way and seen nothing to jump to.
  let lately = null; const nothing = (way) => (!target || target.down) && lately && clock - lately.when < 0.3 && Math.abs(wrap(lately.way - way)) < 0.35 && hyp(lately.at[0] - me.at[0], lately.at[2] - me.at[2]) < 0.35;

  // ---- going off ----------------------------------------------------------------------------------------------------------------------------
  const start = (jump) => { now = me.jump = { up: 0, fast: 0, ...jump }; me.doing = "gather"; me.t = 0; me.grip = null; middle(); };
  // Asked for: to what there is, or down over the edge before her, or simply ahead.
  function jump(way) {
    const quick = me.speed > 1.2 && Math.abs(wrap(way - me.turn)) < 0.6, bark = trunk(way); if (bark) { start({ kind: "cling", way: bark.way, to: null, rise: 0.8, aim: bark.aim, clings: true, hang: null, waits: quick ? 0.02 : 0.11, deep: 0.085, up: 2.4, fast: 1.5 }); return; } const plan = ready(way); if (plan || nothing(way)) { decide(way, plan, quick); return; }
    // Nothing is known yet: she crouches at once and looks while she does.
    start({ kind: "seek", way, to: null, rise: 0, waits: 9, deep: 0.05, up: 0, fast: 0, quick, search: begin(way) });
  }
  function decide(way, plan, quick) {
    if (plan) { start({ kind: plan.hang ? "hook" : plan.rise > UP ? "up" : "over", ...plan, waits: quick ? 0.02 : 0.115 + 0.075 * clamp(plan.rise / 1.6), deep: 0.125 + 0.05 * clamp(plan.rise / 1.4), up: plan.arc.up, fast: plan.arc.fast }); return; }
    const deep = drop(way); if (deep !== null && deep > 0.3) { down(way, true); return; } const beyond = vault(way); if (beyond) { start({ kind: "over", ...beyond, waits: quick ? 0.02 : 0.10, deep: 0.08 }); return; } if (![me.chest, me.hips].every(({ at }) => solid.over(at[0], at[1] + 0.2, at[2], 0.55) > 0.5)) { me.dipFore += 0.03; me.dipHind += 0.04; return; } const fast = clamp(me.speed * 1.02 + 0.7, 1.3, 4.6); start({ kind: "leap", way, to: null, rise: 0, waits: quick ? 0.02 : 0.085, deep: 0.05, up: me.speed > 2.5 ? 2.5 : 2.1, fast });
  }
  // Over something that is low enough but has no top to land on, the points of a battlement: a jump that ends in the air behind it, and from there down to whatever is below.
  function vault(way) {
    const c = Math.cos(way), s = Math.sin(way), [x, y, z] = me.at, from = [x, y + TALLER * 0.8, z]; let high = -1, far = 0; for (let d = 0.34; d <= 1.5; d += 0.06) { const t = solid.crest(x + c * d, y + 1.9, z - s * d, 1.75); if (t !== null && t - y > 0.2) { if (t - y > 1.25) return null; high = Math.max(high, t - y); far = d; } else if (far && d - far > 0.40) break; } if (high < 0 || far > 1.3) return null;
    const aim = [x + c * (far + 0.34), y + high + 0.04, z - s * (far + 0.34)]; for (const over of [0.10, 0.24, 0.42]) { const a = arc(from, aim, over); if (clear(from, aim, a)) return { to: null, way, rise: high, aim, over, up: a.up, fast: a.fast }; } return null;
  }
  // How deep it goes down before her, or null where there is no edge, and where down there is only a slot before a wall.
  function drop(way) { const c = Math.cos(way), s = Math.sin(way), { at } = me.chest; for (const d of [0.16, 0.24, 0.32]) { const x = at[0] + c * d, z = at[2] - s * d; if (solid.touches(x, at[1] + 0.27, z, 0.08)) return null; const f = solid.floor(x, at[1] + 0.26, z, DEEPEST); if (f === null) return DEEPEST; if (at[1] - f > 0.27) { const slot = at[1] - f < BACK && solid.ray(x, f + BACK, z, c, 0, -s, FITS); return slot ? null : at[1] - f; } } return null; }
  // From high up: where she would come down if she jumped off here, so that the page can show it. Null where it is not that deep.
  function below(way) {
    const deep = drop(way); if (deep === null || deep < 2.2) return null; const { at } = me.chest, c = Math.cos(way), s = Math.sin(way), t = (1.7 + Math.sqrt(2.89 + 2 * G * deep)) / G, wall = solid.ray(at[0], at[1] + 0.3, at[2], c, 0, -s, 6); let far = 2.0 * t + (told.much > 0.05 ? 1.1 * t * t : 0); if (wall) far = Math.min(far, wall.t - 0.2);
    for (; far > 0.2; far -= 0.15) { const x = at[0] + c * far, z = at[2] - s * far, f = solid.floor(x, at[1] + 0.1, z, DEEPEST); if (f !== null && at[1] - f > 1) return { down: true, to: [x, f, z], way, rise: f - at[1] }; } return null;
  }
  function down(way, far = false, wish = 0) { const deep = Math.max(0.3, drop(way) ?? 0.5); start({ kind: "down", way, to: null, rise: -deep, waits: deep < 0.6 ? 0.05 : 0.17, deep: -1, up: far ? 1.7 : 0.35 + 0.35 * clamp(deep), fast: Math.max(me.speed * 0.9, wish, far ? 2.0 : 0.95 + 0.45 * clamp(deep / 1.5)) }); }
  // Onto something low that she has walked into.
  function step(way, high) { const c = Math.cos(way), s = Math.sin(way), { at } = me.chest; for (const d of [0.20, 0.27, 0.34, 0.41]) { const x = at[0] + c * d, z = at[2] - s * d, f = solid.floor(x, at[1] + high + 0.02, z, high - 0.1); if (f === null || solid.over(x, f + 0.09, z, 0.4) < 0.3 || !flatAt(x, z, f)) continue; middle(); const plan = planned([...mid], [x, f, z], way, f - at[1]); if (!plan || plan.hang) continue; start({ kind: "up", ...plan, waits: 0.03, deep: 0.04, up: plan.arc.up, fast: plan.arc.fast }); return true; } return false; }
  let clock = 0; const fell = { at: [0, 0, 0], when: -9, many: 0 };
  function fall() { middle(); now = me.jump = { kind: "fall", way: me.turn, to: null, rise: -1, waits: 0, deep: 0 }; const most = me.speed * 0.8 + 0.3, by = Math.min(0.8, most / Math.max(hyp(me.chest.v[0], me.chest.v[2]), 1e-3)); v[0] = me.chest.v[0] * by; v[1] = Math.min(0, (me.chest.up + me.hips.up) / 2); v[2] = me.chest.v[2] * by; me.pitch = 0; me.doing = "fly"; me.t = 0; now.tilt = Math.atan2(me.chest.at[1] - me.hips.at[1], LONG);
    // Falling again and again on the same spot is being caught as well.
    if (hyp(mid[0] - fell.at[0], mid[1] - fell.at[1], mid[2] - fell.at[2]) > 0.3 || clock - fell.when > 1.5) Object.assign(fell, { at: [...mid], many: 0 }); fell.when = clock; if ((fell.many += 1) < 3) return; fell.many = 0; const out = wayOut(); if (out) { v[0] = Math.cos(out.a) * 1.5; v[1] = out.up; v[2] = -Math.sin(out.a) * 1.5; now.out = 0.25; }
  }

  function push(dt) {
    if (now.search) { const { search: s, way, quick, slope } = now, { t } = me; if (scan(s, 110)) { me.doing = "walk"; decide(way, s.best, quick); if (me.doing !== "gather") { now = null; return; } me.t = Math.min(t, now.waits * 0.7); now.slope = slope; } }
    // She turns to where she goes and sinks into her hind legs, her eyes on it. Before a drop her forepaws reach down over the edge instead.
    const off = wrap(now.way - me.turn), most = 9 * dt; me.turn += clamp(off, -most, most); me.speed *= Math.exp(-dt * (now.waits < 0.05 || now.quick ? 1 : SLOWS)); const k = soft(me.t / (now.search ? 0.14 : Math.max(now.waits, 0.02))), below = now.kind === "down"; now.slope ??= Math.asin(clamp((me.chest.at[1] - me.hips.at[1]) / LONG, -0.8, 0.8)); now.tilt = now.slope + (below ? -0.42 * k * clamp(-now.rise / 0.7) : 0.10 * k * clamp(now.rise + 0.3)); const sinks = SINKS * dt; me.dipHind += clamp((below ? 0.035 : now.deep) * k - me.dipHind, -sinks, sinks); me.dipFore += clamp((below ? 0.02 : now.deep * 0.55) * k - me.dipFore, -sinks, sinks); me.chestWay *= Math.exp(-dt * 10); me.hipWay *= Math.exp(-dt * 10);
    const c = Math.cos(me.turn), s = Math.sin(me.turn); if (now.steps) { const by = clamp(now.steps, -1.5 * dt, 1.5 * dt); now.steps -= by; mid[0] += c * by; mid[2] -= s * by; } mid[0] += c * me.speed * dt; mid[2] -= s * me.speed * dt; const f = Math.cos(now.tilt), u = Math.sin(now.tilt); for (const [e, d] of [[me.chest, FORE], [me.hips, -AFT]]) { e.at[0] = mid[0] + c * f * d; e.at[2] = mid[2] - s * f * d; } me.chest.at[1] = me.hips.at[1] + u * LONG; if (keepOut() > 1e-4) { const k = MIDDLE / LONG, [x, , z] = mid; mid[0] = mix(me.hips.at[0], me.chest.at[0], k); mid[2] = mix(me.hips.at[2], me.chest.at[2], k); now.shoved = (now.shoved ?? 0) + hyp(mid[0] - x, mid[2] - z); } mid[1] = mix(me.hips.at[1], me.chest.at[1], MIDDLE / LONG);
    if (!(now.shoved > 0.12) && (me.t < now.waits || (Math.abs(off) > 0.35 || Math.abs(now.steps ?? 0) > 0.02) && me.t < 0.5)) return;
    // Off. The sums are done again from where she stands by now. At once, if what she crouches against pushes her away: it would shove her along until she went. Under an edge that she hooks, the place to hang at may lie behind her: she goes there backwards (goes) and still faces the wall (way).
    now.stretch = now.kind === "down" ? 0 : ["up", "hook", "cling"].includes(now.kind) ? 1 : 0.55; if (now.aim) { const higher = [mid[0], mid[1] + TALLER * now.stretch, mid[2]], a = arc(higher, now.aim, now.hang ? 0.03 : Math.max(0.03, now.over ?? 0.05)); now.up = a.up; now.v0 = me.speed; const { v0 } = now, by = pushing(now); now.fast = Math.max(0.3, (a.flat - 0.5 * by * v0) / (a.t + 0.5 * by)); now.long = a.t; const near = hyp(now.aim[0] - mid[0], now.aim[2] - mid[2]) < 0.05, goes = Math.atan2(mid[2] - now.aim[2], now.aim[0] - mid[0]); if (now.hang) now.goes = near ? now.way : goes; else now.way = near ? me.turn : goes; }
    now.goes ??= now.way; v[0] = Math.cos(now.goes) * now.fast; v[1] = now.up; v[2] = -Math.sin(now.goes) * now.fast; now.from = [...mid]; now.tilt0 = now.tilt; now.pushes = pushing(now); now.v0 ??= me.speed; me.doing = now.pushes ? "push" : "fly"; me.t = 0; me.chest.there = me.hips.there = false;
  }
  // Forepaws off, then her hind legs stretch and throw her: her shoulders go up over her hips, which rise until only her toes are on the ground.
  function drive(dt) {
    const k = clamp(me.t / now.pushes), e = k * k, steep = clamp(Math.atan2(now.up, Math.max(now.fast, 0.7)) * (now.hang ? 1 : 0.92), 0, now.hang ? 1.42 : 1.22), at0 = now.from, go = now.pushes * (now.v0 * k + 0.5 * (now.fast - now.v0) * e); me.turn += clamp(wrap(now.way - me.turn), -9 * dt, 9 * dt); now.tilt = mix(now.tilt0, steep, soft(k * 1.05)); mid[0] = at0[0] + Math.cos(now.goes) * go; mid[1] = at0[1] + TALLER * now.stretch * e; mid[2] = at0[2] - Math.sin(now.goes) * go;
    me.dipHind *= Math.exp(-dt * 26); me.dipFore *= Math.exp(-dt * 26); ends(now.tilt); const off = aside(); if (off) { for (const p of [at0, mid]) { p[0] += off[0]; p[2] += off[1]; } ends(now.tilt); } if (k >= 1) { me.doing = "fly"; me.t = 0; }
  }

  // Where she was caught she lays herself level and turns to where there is room for her (wayOut), so quickly that nothing on the way there counts, but no quicker than she can turn.
  const FREES = 0.12; function comesFree(dt) { const f = now.frees; f.t += dt; const k = soft(clamp(f.t / Math.max(FREES, Math.abs(f.by) / 9))); me.turn = wrap(f.turn + f.by * k); now.tilt = f.tilt * (1 - k); ends(now.tilt); if (k < 1) return true; now.way = me.turn; now.frees = null; return false; }

  function fly(dt, soften) {
    if (now.back) { goBack(); return; }
    if (now.frees && comesFree(dt)) return;
    const drop_ = Math.max(v[1] - G * dt, -11), sinks = (v[1] + drop_) / 2; v[1] = drop_; const steer = told.much > 0.05 && !now.aim ? 2.2 : 0; if (steer) { v[0] += Math.cos(told.way) * steer * dt; v[2] -= Math.sin(told.way) * steer * dt; }
    mid[0] += v[0] * dt; mid[1] += sinks * dt; mid[2] += v[2] * dt;
    // Her eyes are on the place where her forepaws are to come down, and she steers for it a little.
    if (now.to && now.aim && !now.hang && v[1] < 1) { const { at } = me.chest, high = at[1] - now.to[1], left = high > 0 ? (v[1] + Math.sqrt(Math.max(0, v[1] * v[1] + 2 * G * high))) / G : 0; if (left > 0.03) for (const k of [0, 2]) v[k] += clamp((now.to[k] - at[k]) / left - v[k], -HOMES * dt, HOMES * dt); }
    // She points where she flies, a little late, and no steeper than she can right herself from.
    const deep = now.kind === "down" || now.kind === "fall"; now.tilt += (points(v[1], hyp(v[0], v[2]), now.hang, deep) - now.tilt) * (1 - Math.exp(-dt * (v[1] > 0 ? 9 : now.kind === "fall" ? 7 : 8.5))); if ((now.stands && !now.hang) || now.twists) { const most = (now.twists ? 10 : 5) * dt; me.turn += clamp(wrap(now.way + (now.stands && me.t > (now.long ?? 1) * TURNS ? now.stands.off * TURNS : 0) - me.turn), -most, most); }
    me.dipHind += (-0.02 - me.dipHind) * (1 - Math.exp(-dt * 28)); me.dipFore += (-0.01 - me.dipFore) * (1 - Math.exp(-dt * 28)); ends(now.tilt);
    // Whatever she flies against turns her aside, her head too, and her middle, or a bar that comes between her shoulders and her hips would hold her there in the air. (What is between them already would push her middle the wrong way, the foot of a trunk for one.) A ceiling presses her down; the edge of a board does not, or she would never get up onto it.
    for (const [e, high, far] of [[me.chest, LOW, 0], [me.hips, LOW, 0], [{ at: mid }, LOW, 0], [me.chest, 0.37, 0.15]]) { if ((far && now.hang) || (e.at === mid && !solid.sees(me.chest.at[0], me.chest.at[1] + LOW, me.chest.at[2], me.hips.at[0], me.hips.at[1] + LOW, me.hips.at[2]))) continue; const f = far * Math.cos(now.tilt * 0.6); ball[0] = e.at[0] + Math.cos(me.turn) * f; ball[1] = e.at[1] + high + far * Math.sin(now.tilt * 0.6); ball[2] = e.at[2] - Math.sin(me.turn) * f; const [x, y, z] = ball; if (solid.push(ball, far ? SKULL : BODY, way3) < 1e-4) continue; const near = now.aim && now.long && me.t > now.long * 0.6 ? 0.6 : 1; mid[0] += (ball[0] - x) * near; mid[1] += (way3[1] < -0.9 ? ball[1] - y : Math.max(0, ball[1] - y)) * near; mid[2] += (ball[2] - z) * near; const into = v[0] * way3[0] + v[1] * way3[1] + v[2] * way3[2]; if (into < 0) for (let i = 0; i < 3; i += 1) v[i] -= into * way3[i]; ends(now.tilt); }
    if (now.hang && (v[1] < 0.6 || mid[1] > now.aim[1] - 0.03) && hyp(mid[0] - now.aim[0], mid[2] - now.aim[2]) < 0.22 && mid[1] > now.aim[1] - 0.22) { hook(); return; }
    if (now.kind === "up" && now.to && v[1] > 0) { const { at } = me.chest, c = Math.cos(now.way), s = Math.sin(now.way), past = (at[0] - now.to[0]) * c - (at[2] - now.to[2]) * s; if (at[1] >= now.to[1] - 0.015 && past > -0.07 && solid.floor(at[0], now.to[1] + 0.10, at[2], 0.2) !== null) { me.fell = 0.8; me.chest.floor = now.to[1]; soften.fore += 0.4; land(me.chest, me.hips, now.to[1], "fore"); return; } }
    if (!deep && me.t > (now.to && now.long ? now.long : 0.05) && v[1] > -4.5 && catches()) return;
    if (now.to && !now.hang && v[1] < 0 && snatches()) return;
    if ((v[1] > 1.2 && me.t < 0.5) || me.t < (now.out ?? 0)) return;
    // One end of her touches down first. It gives, and the other one comes after. On the way up only the place she jumps to counts; whoever falls lands on whatever comes, or she would sink into the floor and slide along in it. The side of a kerb is too low for what keeps her out of walls: an end of her that has got inside of it (nothing between it and the floor over it) comes up onto it.
    for (const [e, other, name] of [[me.chest, me.hips, "fore"], [me.hips, me.chest, "hind"]]) {
      const high = v[1] > 0 ? 0.13 : 0.20, f = solid.floor(e.at[0], e.at[1] + high, e.at[2], high + Math.max(0.01, -v[1] * dt)); if (f === null || (now.to && now.long && v[1] > 0 && Math.abs(f - now.to[1]) > 0.1) || solid.over(e.at[0], f + 0.09, e.at[2], 0.4) < 0.28) continue; const deep = f - e.at[1]; if (deep > 0.045 - v[1] * dt && !(v[1] <= 0 && solid.over(...e.at, 0.25) > deep - 0.015) && (deep > 0.13 || !flatAt(e.at[0], e.at[2], f))) continue; if (name === "hind" && solid.floor(other.at[0], other.at[1] + 0.13, other.at[2], 0.42) === null) continue; if (now.kind === "down" && now.from && now.rise < -0.3 && f > now.from[1] - 0.2 && me.t < 0.5) continue; me.fell = Math.max(0, -v[1]); e.floor = f; soften[name] += 0.35 + me.fell * 0.95; land(e, other, f, name); return;
    }
  }

  // Short of the place she jumped to by a little, and already lower: her claws get hold of the edge, and she pulls herself up.
  function snatches() {
    const { at } = me.chest, { to } = now, low = to[1] - at[1], dx = to[0] - at[0], dz = to[2] - at[2], far = hyp(dx, dz); if (low < 0.05 || low > 0.42 || far < 0.05 || far > 0.42) return false; const way = Math.atan2(-dz, dx); if (Math.abs(wrap(way - me.turn)) > 1.1) return false; const edge = lip(to, way), c = Math.cos(way), s = Math.sin(way);
    if (!edge || hyp(edge[0] - at[0], edge[2] - at[2]) > 0.34 || !openTo(edge, to, c, s)) return false; const stands = stance(to[0], to[1], to[2], way); if (!stands) return false; now = me.jump = { kind: "hook", way, to, rise: 1, stands, hang: edge, tilt: now.tilt, from0: Math.min(at[1], edge[1] - 0.1) }; hook(); return true;
  }
  // How fast she may go on from a place so that she can still stop before the next edge.
  function stops([x, y, z], way) { const c = Math.cos(way), s = Math.sin(way); let far = 0; while (far < 0.9 && solid.floor(x + c * (far + 0.05), y + 0.26, z - s * (far + 0.05), 0.54) !== null) far += 0.05; return far >= 0.9 ? 9 : Math.sqrt(14 * Math.max(0, far - 0.05)); }
  // The end that has touched stays on the floor while the other one swings in: from where it is, as fast as it goes, to where it will stand.
  function land(first, other, f, name) {
    const fore = name === "fore", there = fore && now.to && hyp(now.to[0] - first.at[0], now.to[2] - first.at[2]) < 0.14 && Math.abs(f - now.to[1]) < 0.06, stands = !fore || !now.stands ? null : there ? now.stands : stance(first.at[0], f, first.at[2], now.way) ?? now.stands, way = stands ? now.way + stands.off : me.turn, wants = told.much > 0.05, keeps = clamp(hyp(v[0], v[2]), 0, wants ? 4.6 : 1.4) * (wants ? 0.85 : 0.6), c = Math.cos(way), s = Math.sin(way); let long = clamp(0.165 - me.fell * 0.013, 0.07, 0.17), go = keeps * long * 0.8, on = [first.at[0] + c * go, f, first.at[2] - s * go];
    // On what she has jumped onto she goes on until all of her is there.
    if (stands) { go = stands.ahead; const from = there ? now.to : first.at; on = [from[0] + c * go, f, from[2] - s * go]; long = clamp(go / 1.9, long, 0.24); }
    const g = stands?.across ? f : solid.floor(on[0], f + 0.14, on[2], 0.28); if (g === null || (!stands && solid.touches(on[0], f + 0.3, on[2], 0.08))) on = [first.at[0], f, first.at[2]]; else on[1] = g;
    const d = fore ? -LONG : LONG, to = [on[0] + c * d, f, on[2] - s * d], h = stands?.across ? f : solid.floor(to[0], f + 0.27, to[2], 0.60); to[1] = h ?? f; now.land = { first, other, from: [...first.at], on, p0: [...other.at], v0: [v[0] * 0.8, v[1], v[2] * 0.8], to, long, way, name, across: Boolean(stands?.across), keeps: Math.min(stands ? Math.min(keeps, wants ? 1.6 : 0.5) : keeps, stops(on, wants ? told.way : way)) }; me.doing = "land"; me.t = 0;
  }
  // Her head stays out of walls while she pushes off and lands as well: how far all of her has to move aside for it.
  function aside() { const f = 0.15 * Math.cos(now.tilt * 0.6), { at } = me.chest; ball[0] = at[0] + Math.cos(me.turn) * f; ball[1] = at[1] + 0.37 + 0.15 * Math.sin(now.tilt * 0.6); ball[2] = at[2] - Math.sin(me.turn) * f; const [x, , z] = ball; return solid.push(ball, SKULL, null, true) > 1e-4 ? [ball[0] - x, ball[2] - z] : null; }
  const hermite = (a, va, b, vb, t, long) => { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * long * va + (3 * t2 - 2 * t3) * b + (t3 - t2) * long * vb; };
  function landing(soften) {
    const l = now.land, t = clamp(me.t / l.long), c = Math.cos(l.way), s = Math.sin(l.way); for (let i = 0; i < 3; i += 1) { l.first.at[i] = mix(l.from[i], l.on[i], t); l.other.at[i] = hermite(l.p0[i], l.v0[i], l.to[i], i === 0 ? c * l.keeps : i === 2 ? -s * l.keeps : 0, t, l.long); } me.turn = Math.atan2(me.hips.at[2] - me.chest.at[2], me.chest.at[0] - me.hips.at[0]); now.tilt = Math.asin(clamp((me.chest.at[1] - me.hips.at[1]) / LONG, -1, 1)); const off = aside(); if (off) for (const p of [l.first.at, l.other.at, l.from, l.on, l.p0, l.to]) { p[0] += off[0]; p[2] += off[1]; }
    if (t < 1) return; soften[l.name === "fore" ? "hind" : "fore"] += Math.min(3.6, me.fell * 0.7 + 0.7); for (const e of [me.chest, me.hips]) { e.floor = e.at[1]; e.up = 0; e.there = true; e.v[0] = c * l.keeps; e.v[2] = -s * l.keeps; } me.speed = l.across ? 0 : l.keeps; me.across = l.across; me.spin = 0; me.doing = "walk"; me.t = 0; me.landed = 0; me.pitch = 0; now = null; target = null; search = null; look_ = 0.12;
  }

  // ---- hanging on an edge ----------------------------------------------------------------------------------------------------------------------
  // Her forepaws are over it, her body hangs along the wall, her hind paws find a hold and push. Then she is up. From a trunk (climbed) she comes no nearer to it first: the edge in its fork lies in the middle of the wood.
  function hook() { const [x, y, z] = now.hang, c = Math.cos(now.way), s = Math.sin(now.way); now.turn0 = me.turn; me.doing = "hang"; me.t = 0; now.at0 = [...me.chest.at]; now.tilt0 = now.tilt; now.c0 = [x - c * GRIP, Math.max(y - 0.42, now.from0 ?? -99), z + s * GRIP]; const nearer = (now.c0[0] - now.at0[0]) * c - (now.c0[2] - now.at0[2]) * s; if (now.climbed && nearer > 0) { now.c0[0] -= c * nearer; now.c0[2] += s * nearer; } me.grip = { x, y, z }; v.fill(0); const { to } = now, far = 0.09 + 0.12 * (solid.floor(to[0] + c * 0.12, y + 0.05, to[2] - s * 0.12, 0.1) === null ? 0 : 1); now.c2 = [x + c * far, y, z - s * far]; if (now.stands && hyp(to[0] - x, to[2] - z) < far) now.c2 = [to[0], y, to[2]]; }
  function hang(soften) {
    const long = 0.54, t = me.t / long, held = soft(t / 0.22), pull = soft((t - 0.20) / 0.62), over = soft((t - 0.50) / 0.50), { at } = me.chest; for (let i = 0; i < 3; i += 1) at[i] = mix(now.at0[i], now.c0[i], held); at[1] += (now.c2[1] - now.c0[1]) * pull; at[0] += (now.c2[0] - now.c0[0]) * over; at[2] += (now.c2[2] - now.c0[2]) * over; now.tilt = mix(mix(now.tilt0, 1.36, held), 0, soft((t - 0.52) / 0.48)); me.dipFore = 0.05 * Math.sin(Math.PI * clamp((t - 0.45) / 0.55)); me.dipHind = 0.07 * soft((t - 0.55) / 0.35);
    me.turn = now.turn0 + wrap(now.way - now.turn0) * held; const f = Math.cos(now.tilt), u = Math.sin(now.tilt); me.hips.at[0] = at[0] - Math.cos(me.turn) * f * LONG; me.hips.at[1] = at[1] - u * LONG; me.hips.at[2] = at[2] + Math.sin(me.turn) * f * LONG; me.pull = clamp(t);
    if (t < 1) return; me.grip = null; me.fell = 0; if (now.stands?.back) { v.fill(0); land(me.chest, me.hips, now.hang[1], "fore"); now.land.long = 0.2 + 0.05 * Math.abs(now.stands.off); return; } for (const e of [me.chest, me.hips]) { e.floor = now.hang[1]; e.up = 0; e.v.fill(0); e.there = true; } soften.hind += 0.3; me.doing = "walk"; me.t = 0; me.landed = 0; me.speed = told.much > 0.05 ? 0.5 : 0; now = null; target = null; search = null;
  }

  // ---- claws in bark ------------------------------------------------------------------------------------------------------------------------
  // How far a trunk or a ladder is before a point, felt a little to its left and to its right and, because a ladder is mostly air, a little higher and lower. Null where claws find nothing. turn: how far she would have to turn to face it squarely.
  const HANDS = [0, 0.07, -0.07, 0.15, -0.15]; let felt = 0;
  function feel(x, y, z, way, far = 0.5) { const c = Math.cos(way), s = Math.sin(way), one = (o) => { let near = null; for (const h of HANDS) { const r = solid.claw(x + s * o, y + h, z + c * o, c, 0, -s, far); if (r && solid.holds(r) && (near === null || r.t < near)) { near = r.t; if (!h) break; } } return near; }, left = one(-0.055), right = one(0.055); if (left === null && right === null) { const m = one(0); felt = 0; return m; } felt = left === null ? -0.5 : right === null ? 0.5 : clamp(Math.atan2(right - left, 0.11), -0.8, 0.8); return left === null ? right : right === null ? left : (left + right) / 2; }
  // A trunk that stands before her: which way to its middle, and where her own middle has to be once she holds on to it. A ladder counts only from its front: at the side of a pole the ends of the rungs would stop her.
  function trunk(way) {
    const [x, y, z] = me.chest.at; let from = null, to = null, near = 9; for (let k = -4; k <= 4; k += 1) { const a = way + k * 0.085, t = [0.45, 0.75].map((h) => { const r = solid.claw(x, y + h, z, Math.cos(a), 0, -Math.sin(a), SPRING); return r && solid.holds(r) && !solid.poles(r) ? r.t : 9; }), d = Math.max(...t); if (d > 8) continue; from ??= a; to = a; near = Math.min(near, d); } if (from === null) return null;
    const a = (from + to) / 2, c = Math.cos(a), s = Math.sin(a), far = Math.max(0, near - CLINGS - 0.045); if (solid.touches(x + c * far, y + 0.75, z - s * far, 0.07)) return null; return { way: a, aim: [x + c * far, y + 0.36, z - s * far], at: [x + c * (near - 0.012), y + 0.80, z - s * (near - 0.012)] };
  }
  function catches() { const c = Math.cos(me.turn), s = Math.sin(me.turn), [x, y, z] = me.chest.at, d = feel(x, y + 0.32, z, me.turn, 0.30), first = solid.claw(x, y + 0.32, z, c, 0, -s, 0.30); if (d === null || (first && solid.poles(first)) || Math.abs(felt) > 0.7 || (!now.clings && v[0] * c - v[2] * s < 0.4)) return false; cling(); return true; }
  function cling() { now = me.jump = { kind: "climb", way: me.turn, tilt: now.tilt, beat: 0.99, goes: 0, last: 1, to: null }; me.doing = "climb"; me.t = 0; me.grip = null; me.speed = 0; me.spin = 0; v.fill(0); me.chest.there = me.hips.there = false; }
  // On the trunk: forward is up, back is down, to the side she goes round it. She goes in bounds: her hind legs push while her forepaws reach, then her forepaws hold while her hind legs come after.
  function climb(dt) {
    const { at } = me.chest, on = told.much > 0.05, off = wrap(told.way - now.way), wish = on ? told.forth ?? Math.cos(off) : 0, side = on ? told.aside ?? -Math.sin(off) : 0; let goal = Math.abs(wish) > 0.35 ? Math.sign(wish) * CLIMBS * (wish > 0 ? (told.runs ? 1.35 : 1) : 0.85) : 0;
    const c = Math.cos(now.way), s = Math.sin(now.way), high = at[1] + 0.326, ahead = feel(at[0], high, at[2], now.way); if (ahead === null) { if ((now.lost = (now.lost ?? 0) + dt) > 0.12) { away(0.5, 0); return; } } else { now.lost = 0; now.way += clamp(felt, -1, 1) * (1 - Math.exp(-dt * 9)); now.depth = ahead; }
    // Nothing more to hold on to above: over the edge, if there is one, or no further.
    if (goal > 0) { now.looks = (now.looks ?? 0.2) - dt; if (now.looks < 0) { now.looks = 0.04; if (tops(high, true)) return; } const c2 = Math.cos(now.way), s2 = Math.sin(now.way); if (feel(at[0], high + 0.26, at[2], now.way, 0.6) === null) { if (me.t > 0.2 && tops(high, false)) return; goal = 0; } else if (solid.over(at[0] - c2 * 0.03, high + 0.02, at[2] + s2 * 0.03, 0.30) < 0.26) goal = 0; }
    // Down at the ground she lets go and hops off, and comes down on nothing before she is clear of it: on a root she would stand with her shoulders in the wood.
    if (goal < 0 || (now.goes < 0 && !goal)) { const f = solid.floor(me.hips.at[0], me.hips.at[1] + 0.25, me.hips.at[2], 0.32); if (f !== null && me.hips.at[1] - f < 0.05) { away(1.15, 0.9); now.out = 0.16; return; } }
    now.goes += (goal - now.goes) * (1 - Math.exp(-dt * 14)); if (Math.abs(now.goes) > 0.05) now.last = Math.sign(now.goes);
    // Whoever is told to go on up or down and does not, whatever it is that is in her way, lets go of it.
    if (!goal || Math.abs(at[1] - (now.was ?? -99)) > 0.02) { now.was = at[1]; now.held = 0; } else if ((now.held += dt) > 0.5) { away(1.15, 0.9); now.out = 0.16; return; }
    // A bound that has begun is finished, so that all four paws hold when she stops.
    const k = now.beat - Math.floor(now.beat), rests = (k > 0.985 || k < 0.004) || (k > 0.485 && k < 0.504), rate = goal ? now.goes / BOUND : rests ? 0 : now.last * 2.2; now.beat += rate * dt; const surge = 1 + 0.75 * Math.cos(2 * Math.PI * (now.beat - 0.24)); at[1] += now.goes * surge * dt;
    // Up a ladder she keeps to the middle: she feels for both its poles.
    if (goal && now.n !== undefined ? (now.n += 1) % 4 === 0 : (now.n = 0) === 0) { const c3 = Math.cos(now.way), s3 = Math.sin(now.way), there = (o) => { const h = solid.claw(at[0] + s3 * o, high, at[2] + c3 * o, c3, 0, -s3, 0.5); return h && solid.rungs(h); }; now.shift = there(0) ? (there(0.17) ? 0 : -1) + (there(-0.17) ? 0 : 1) : 0; }
    if (goal && now.shift) { at[0] += Math.sin(now.way) * now.shift * 0.45 * dt; at[2] += Math.cos(now.way) * now.shift * 0.45 * dt; }
    // Round the trunk, sideways, as far as there is something to hold.
    if (Math.abs(side) > 0.35 && !goal) { const by = Math.sign(side) * 0.55 * dt, x = at[0] + Math.sin(now.way) * by, z = at[2] + Math.cos(now.way) * by; if (feel(x, high, z, now.way) !== null) { at[0] = x; at[2] = z; now.beat += Math.abs(by) / BOUND * 0.9; now.last = 1; } }
    const near = 1 - Math.exp(-dt * 16), d = (now.depth ?? CLINGS) - CLINGS; at[0] += c * d * near; at[2] -= s * d * near; const low = feel(at[0], high - 0.36, at[2], now.way, 0.7), rump = (low === null ? 0 : clamp(low - CLINGS, -0.16, 0.16)) - (RUMP - CLINGS) - 0.062 * Math.min(1, Math.abs(now.goes)) * Math.cos(2 * Math.PI * (now.beat - 0.92)); now.rump = (now.rump ?? rump) + (rump - (now.rump ?? rump)) * (1 - Math.exp(-dt * 16));
    const goal2 = Math.asin(clamp(Math.sqrt(Math.max(0.01, LONG * LONG - now.rump * now.rump)) / LONG, -1, 1)); now.tilt += (goal2 - now.tilt) * (1 - Math.exp(-dt * 16)); me.turn += wrap(now.way - me.turn) * (1 - Math.exp(-dt * 14)); const f = Math.cos(now.tilt), u = Math.sin(now.tilt); me.hips.at[0] = at[0] - Math.cos(me.turn) * f * LONG; me.hips.at[1] = at[1] - u * LONG; me.hips.at[2] = at[2] + Math.sin(me.turn) * f * LONG; me.dipHind *= Math.exp(-dt * 14); me.dipFore *= Math.exp(-dt * 14); middle();
  }
  // What she can pull herself up on: a roof's edge, the fork of a tree. passes: the trunk or the ladder goes on, but there is an edge at her shoulders and open air over it.
  function tops(high, passes) { const c = Math.cos(now.way), s = Math.sin(now.way), [x, , z] = me.chest.at; for (const d of [0.20, 0.28, 0.36, 0.46, 0.58]) { const px = x + c * d, pz = z - s * d, f = solid.floor(px, high + (passes ? 0.32 : 0.62), pz, passes ? 0.44 : 1.1); if (f === null || solid.over(px, f + 0.09, pz, 0.4) < 0.3 || (passes && !solid.sees(x - c * 0.04, f + 0.32, z + s * 0.04, px + c * 0.5, f + 0.32, pz - s * 0.5))) continue; const stands = stance(px, f, pz, now.way); if (!stands) continue; const edge = lip([px, f, pz], now.way) ?? [px - c * 0.08, f, pz + s * 0.08]; now = me.jump = { kind: "hook", way: now.way, to: [px, f, pz], rise: 1, stands, climbed: true, hang: edge, tilt: now.tilt, from0: Math.min(me.chest.at[1], edge[1] - 0.1) }; hook(); return true; } return false; }
  // Off it: backwards, and round in the air.
  function away(fast, up, way = now.way + Math.PI) { const { tilt } = now; middle(); now = me.jump = { kind: "down", way, to: null, rise: -1, waits: 0, deep: 0, tilt, twists: true }; v[0] = Math.cos(way) * fast; v[1] = up; v[2] = -Math.sin(way) * fast; me.doing = "fly"; me.t = 0; me.grip = null; }
  // Asked to jump while she hangs there: to the nearest place she can reach that lies the way she is told, and otherwise simply off. Whoever is on the way up goes on up. What lies beside the ladder on the same wall is not for jumping: its poles are in the way.
  function off() {
    if (told.much > 0.05 && (told.forth ?? Math.cos(wrap(told.way - now.way))) > 0.35 && Math.abs(told.aside ?? 0) < 0.35) return;
    const on = told.much > 0.05, way = on ? told.way : now.way + Math.PI, from = [...me.at], was = now; let best = null; for (let k = -6; k <= 6; k += 1) { const a = way + k * 0.26, c = Math.cos(a), s = Math.sin(a); if (Math.cos(a - was.way) > -0.05) continue; for (let d = 0.45; d < 2.2; d += 0.12) { const x = from[0] + c * d, z = from[2] - s * d; for (const f of floors(x, z, from[1] + 1.25, from[1] - 1.6)) { const rise = f - from[1], cost = Math.abs(k) * 0.24 + Math.abs(d - 0.9) * 0.5 - 0.35 * clamp(rise, -1, 1); if ((best && cost >= best.cost) || !flatAt(x, z, f)) continue; const plan = planned(from, [x, f, z], a, rise); if (plan && !plan.hang) best = { ...plan, cost, way: a }; } } }
    if (best) { now = me.jump = { kind: "up", twists: true, ...best, tilt: was.tilt, stretch: 1, pushes: 0 }; middle(); const a = arc(mid, now.aim, Math.max(0.05, now.over ?? 0.05)); now.up = a.up; now.fast = a.fast; now.long = a.t; v[0] = Math.cos(now.way) * a.fast; v[1] = a.up; v[2] = -Math.sin(now.way) * a.fast; now.from = [...mid]; me.doing = "fly"; me.t = 0; return; }
    if (on && (told.forth ?? Math.cos(wrap(told.way - now.way))) > 0.35) return; away(2.1, 1.7, on && Math.abs(wrap(told.way - now.way)) > 1.0 ? told.way : now.way + Math.PI);
  }

  function go(dt, soften) { if (me.doing === "gather") push(dt); else if (me.doing === "climb") climb(dt); else if (me.doing === "push") drive(dt); else if (me.doing === "fly") fly(dt, soften); else if (me.doing === "land") landing(soften); else if (me.doing === "hang") hang(soften); if (now) { me.pitch = now.tilt; const near = me.doing === "climb" ? [me.chest.at[0] + Math.cos(now.way) * 0.25, me.chest.at[1] + (now.goes < -0.1 ? -1 : 2.2), me.chest.at[2] - Math.sin(now.way) * 0.25] : now.to ?? [mid[0] + v[0] * 0.3, mid[1] - 0.2, mid[2] + v[2] * 0.3]; for (let i = 0; i < 3; i += 1) me.ahead[i] = near[i]; } }
  // Down from something too small to stand on: ahead with her shoulders (1) or backwards with her hips (-1).
  function slip(which) { fall(); const push_ = 1.3 * which; v[0] = Math.cos(me.turn) * push_; v[2] = -Math.sin(me.turn) * push_; v[1] = 0.6; }
  // Back to where she came from, in one leap that nothing stops.
  function back(to, turn) { middle(); const a = arc(mid, to, 0.35); now = me.jump = { kind: "leap", way: Math.atan2(mid[2] - to[2], to[0] - mid[0]), rise: a.rise, long: a.t, tilt: 0, back: { from: [...mid], to: [...to], turn, up: a.up } }; me.doing = "fly"; me.t = 0; me.grip = null; me.chest.there = me.hips.there = false; }
  function goBack() { const { from, to, turn, up } = now.back, t = Math.min(me.t, now.long), k = t / now.long; mid[0] = mix(from[0], to[0], k); mid[2] = mix(from[2], to[2], k); mid[1] = from[1] + up * t - 0.5 * G * t * t; me.turn += wrap(turn - me.turn) * 0.12; now.tilt = 0.5 * Math.cos(Math.PI * k); ends(now.tilt); if (k < 1) return; for (const e of [me.chest, me.hips]) { e.floor = e.at[1] = to[1]; e.up = 0; e.v.fill(0); e.there = true; } me.turn = turn; mid[0] = to[0]; mid[1] = to[1]; mid[2] = to[2]; ends(0); me.speed = 0; me.doing = "walk"; me.t = 0; me.landed = 0; now = null; }
  // She has met something that nobody may go through: she goes on along it.
  function hits(nx, ny, nz) { const into = v[0] * nx + v[1] * ny + v[2] * nz; if (into < 0) { v[0] -= into * nx * 1.1; v[1] -= into * ny * 1.1; v[2] -= into * nz * 1.1; } if (me.doing === "land" && now?.land) { const l = now.land; l.to = [...l.other.at]; l.on = [...l.first.at]; l.from = [...l.first.at]; l.p0 = [...l.other.at]; l.v0 = [0, 0, 0]; l.keeps = 0; me.t = l.long; } }
  const lifts = () => { v[1] = Math.max(v[1], 0.4); };
  // Out of where she is caught: she tries a hop to every side in her head, as she hangs there and, where there is room for it, lying level and turned that way (turns), and takes the one that brings her furthest, down counting double, and the way she is told a little more than the others. A hop ends where something would come between her shoulders and her hips. Null where none leads anywhere.
  const UPS = [1.0, 2.0], trial = [0, 0, 0], pushed = [0, 0, 0]; function wayOut() {
    let best = null, most = 0.12; const h = 1 / 60, nod = 0.15 * Math.cos(now.tilt * 0.6), lies = (turn, tilt, near, rise) => { const c = Math.cos(turn), s = Math.sin(turn), f = Math.cos(tilt), u = Math.sin(tilt), at = (d, more, high, r) => [c * (f * d + more), u * d + high, -s * (f * d + more), r]; return [at(FORE, 0, LOW, BODY), at(-AFT, 0, LOW, BODY), at(FORE, near, rise, SKULL)]; }, whole = (p, [a, b]) => solid.sees(p[0] + a[0], p[1] + a[1], p[2] + a[2], p[0] + b[0], p[1] + b[1], p[2] + b[2]), asIs = lies(me.turn, now.tilt, nod, 0.37 + 0.15 * Math.sin(now.tilt * 0.6));
    for (const turns of [false, true]) for (const up of UPS) for (let k = 0; k < 10; k += 1) {
      const a = (k * Math.PI) / 5, beads = turns ? lies(a, 0, 0.15, 0.37) : asIs; if (turns && !beads.every(([x, y, z, r]) => solid.sees(mid[0], mid[1] + LOW, mid[2], mid[0] + x, mid[1] + y, mid[2] + z) && !solid.touches(mid[0] + x, mid[1] + y, mid[2] + z, r))) continue; let p = [...mid]; const u = [Math.cos(a) * 1.5, up, -Math.sin(a) * 1.5]; for (let i = 0; i < 24; i += 1) { const was = [...p]; u[1] -= G * h; for (let q = 0; q < 3; q += 1) p[q] += u[q] * h; for (const b of beads) { for (let q = 0; q < 3; q += 1) trial[q] = p[q] + b[q]; if (solid.push(trial, b[3], pushed, false, 2) < 1e-4) continue; for (let q = 0; q < 3; q += 1) p[q] = trial[q] - b[q]; const into = u[0] * pushed[0] + u[1] * pushed[1] + u[2] * pushed[2]; if (into < 0) for (let q = 0; q < 3; q += 1) u[q] -= into * pushed[q]; } if (!whole(p, beads)) { p = was; break; } }
      const far = hyp(p[0] - mid[0], p[2] - mid[2]) + 2 * Math.max(0, mid[1] - p[1]) + (told.much > 0.05 ? 0.15 * Math.cos(told.way - a) : 0) - (turns ? 0.25 : 0); if (far > most) { most = far; best = { a, up, turns }; }
    } return best;
  }
  // Where her middle is after a step. In the air and neither higher nor lower for so many seconds she is caught on something, whether she wobbles on it or slides along it: she pushes herself off it. At the top of a jump she is as high for 0.16 s.
  const CAUGHT = 0.20; let caught = 0, height = 0; function keeps(h) { middle(); if (me.doing !== "fly" || Math.abs(mid[1] - height) > 0.035) { caught = 0; height = mid[1]; return; } if ((caught += h) < CAUGHT) return; caught = 0; now.slips = (now.slips ?? 0) + 1; now.tilt = Math.asin(clamp((me.chest.at[1] - me.hips.at[1]) / LONG, -1, 1)); const out = wayOut(), away = out?.a ?? now.slips * 2.4 + 1.1; v[0] = Math.cos(away) * 1.5; v[2] = -Math.sin(away) * 1.5; v[1] = out?.up ?? 1.2; now.aim = now.hang = now.to = now.stands = null; if (out?.turns) now.frees = { t: 0, turn: me.turn, by: wrap(away - me.turn), tilt: now.tilt }; }
  return { jump, down, step, drop, fall, slip, back, go, look, off, hits, lifts, keeps, get free() { return Boolean(now?.back || now?.frees); }, get slips() { return now?.slips ?? 0; }, get target() { return target; } };
}
