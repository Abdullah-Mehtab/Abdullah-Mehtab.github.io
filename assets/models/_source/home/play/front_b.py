# ABOUTME: House B across the road, plain and modern: grey rough cement between two thin upright walls, three bands of slanting concrete lattice one over the other, and between them two deep balconies with brown folding doors, one of them lit.
# ABOUTME: On the ground a green gate of ribbed sheet steel with a small door cut into it and the words that forbid parking, a tin box with the meter, a narrow brown door with a step, and at the left end as one stands before it the pair of drain pipes from both balconies.
from pieces import *


def here(x): return inside('B', x)


HALF_, TOP_EDGE = (PLOTS['B'][1] - PLOTS['B'][0]) / 2, PLOTS['B'][2]
GATE_X, GATE_HIGH = (here(-7.6), here(-10.4)), 2.50
DOOR_X, DOOR_FOOT, DOOR_HIGH, DOOR_DEEP = (here(-5.8), here(-6.7)), 0.17, 2.10, 0.10
AIR_HOLE = (-2.475, 2.62, -2.025, 2.87)      # from x, from y, to x, to y
PIPES = here(-4.80)                          # the middle of the pair. It hangs on the next house, up to the height of the balconies it comes from

# The two upright walls: from and to (the left one mirrors the right one), and how far they stand out. Their feet are the flat piers of the ground floor.
INNER, OUTER, PROUD, PIER_OUT = 3.17, 3.35, 0.50, 0.04
# Each band: where its slab begins, where the lattice, where the cap over it, where that ends.
BANDS = ((3.70, 3.84, 4.78, 4.90), (6.50, 6.64, 7.50, 7.60), (9.00, 9.14, 9.78, 9.88))
OUT, LATTICE_Z = 0.45, (0.400, 0.350)        # how far the slabs reach; the lattice lies back from their edge, so that they throw a shadow on it
PITCH, TALL, BAR = 0.130, 0.180, 0.035       # the lattice: from hole to hole across and up, and how thick a bar is
BACK = -1.10                                 # the wall behind the balconies
TILES = -1.90                                # to the left of this it has glazed brick on it
ON_WALL, ON_PALE = 'cementDark', 'cement'          # what water leaves on the wall and on the paler edges
LIT_DOOR, DARK_DOOR = (-1.20, 1.00), (-0.40, 1.80)
# How sharp the light is: on small things at the gate and the door, on the gate's sheet, on the ground floor's wall, on the edges of the slabs, in the balconies, and on the lattice, each band for itself.
NEAR, SHEET, GROUND_WALL, EDGES, DEEP_IN, BARS = 0.80, 0.66, 0.50, 0.38, 0.25, (0.30, 0.25, 0.25)


# ---- a few shapes this house is made of ------------------------------------------------------------------------------------

def beam(x0, x1, line, col):
    """What runs along the front with the same outline from one end to the other, open at both. line: the outline as (out, up), so that the side one sees lies to the right of the way it goes."""
    n = len(line); add([(x, y, z) for x in (x0, x1) for z, y in line], [(k, n + k, n + k + 1, k + 1) for k in range(n - 1)], col, keep=True)


def upright(s):
    """One of the two upright walls. On the ground it is a flat pier; under the first slab it comes forward in a slope and carries the ends of all three bands."""
    c = 0.012; m = s * (INNER + OUTER) / 2; h = (OUTER - INNER) / 2; ring_ = lambda y, d: [(m - h, y, 0), (m - h, y, d - c), (m - h + c, y, d), (m + h - c, y, d), (m + h, y, d - c), (m + h, y, 0)]
    # The pier's narrow sides are bodies of their own: on the sheet of light a strip of four centimetres beside the wide slope over it is thinner than a dot, and stays black.
    for w, rows, sides in ((GROUND_WALL, ((0, PIER_OUT), (3.27, PIER_OUT)), ((0,), (1, 2, 3), (4,))), (GROUND_WALL, ((3.27, PIER_OUT), (BANDS[0][0], PROUD)), (range(5),)), (0.32, ((BANDS[0][0], PROUD), (TOP_EDGE - c, PROUD)), (range(5),))):
        with weight(w):
            for some in sides: first, last = min(some), max(some) + 1; n = last - first + 1; add([p for y, d in rows for p in ring_(y, d)[first:last + 1]], [(k, k + 1, k + n + 1, k + n) for k in range(n - 1)], 'cementPale', keep=True)
    y = TOP_EDGE; low, top = ring_(y - c, PROUD), [(m - h + c, y, BACK), (m - h + c, y, PROUD - c), (m + h - c, y, PROUD - c), (m + h - c, y, BACK)]
    with weight(EDGES): add([*low, *top], [(0, 1, 7, 6), (1, 2, 7), (2, 3, 8, 7), (3, 4, 8), (4, 5, 9, 8), (6, 7, 8, 9)], 'cementPale', keep=True)


def lattice(x0, x1, y0, y1, gone=None, from_above=True):
    """Bars of concrete that cross at a slant and leave upright diamonds. The second direction lies four millimetres further back, and every bar runs into the walls, the slab and the cap. Nobody sees their backs.
    gone: of the bars that lean to the right the number of one that is broken, and between which heights. Its iron is still there. from_above: whether anybody sees the sides that look up."""
    lean, half = PITCH / TALL, BAR / 2 * math.hypot(1, PITCH / TALL); front_, back = LATTICE_Z
    for way in (1, -1):
        v, f = [], []; m = (x0 + x1) / 2; n = math.ceil(((x1 - x0) / 2 + (y1 - y0) * lean) / PITCH); z0, z1 = (front_, back) if way > 0 else (front_ - 0.004, back - 0.004); k_ = 0
        for k in range(-n, n + 1):
            at_ = lambda y: m + way * (k * PITCH + (y - y0) * lean); y_at = lambda x: y0 + ((x - m) * way - k * PITCH) / lean
            a, b = sorted((y_at(x0 - 0.024), y_at(x1 + 0.024))); a, b = max(a, y0 - 0.008), min(b, y1 + 0.008)
            if b - a < 0.03: continue
            pieces_ = [(a, b)]
            if gone and way > 0 and k_ == gone[0]: pieces_ = [(a, gone[1]), (gone[2], b)]; tube([(at_(y), y, (z0 + z1) / 2) for y in (gone[1] - 0.02, (gone[1] + gone[2]) / 2, gone[2] + 0.02)], 0.005, 'rust', 5, ends=False)
            k_ += 1
            for a, b in pieces_:
                q = len(v); v += [(at_(y) + s * half, y, z) for y in (a, b) for s, z in ((-1, z1), (-1, z0), (1, z0), (1, z1))]; f += [(q + i, q + i + 1, q + i + 5, q + i + 4) for i in range(3) if from_above or i != 1 - way]
        add(v, f, 'cementPale', keep=True)


def run_down(x, top, long, wide, z, col, r):
    """Dirt where water comes down: as wide as it likes at the top, uneven at its sides, thin at its end."""
    side = lambda s: [(x + s * wide * k * r.uniform(0.70, 1.15), top - long * t) for t, k in ((0, 0.50), (0.22, 0.34), (0.55, 0.26), (0.85, 0.13), (1, 0.04))]
    with numbered(THIN): flat([*side(-1), *reversed(side(1))], z, col)


def drips(x0, x1, top, z, col, r, deep=0.05, runs=()):
    """What rain has left under an edge: a dark band, and a tongue where the water really comes down. runs: where, how long, how wide."""
    n = max(2, round((x1 - x0) / 0.50)); line = [(x0 + (x1 - x0) * k / n, top - deep * r.uniform(0.80, 1.0)) for k in range(n + 1)]
    with numbered(THIN): flat([(x0, top), *line, (x1, top)], z + 0.0035, col)
    for x, long, wide in runs: run_down(x, top - deep * 0.5, long, wide, z, col, r)


def padlock(x, y, z, turn, col='brass'):
    """A small padlock that hangs from a staple at this place."""
    with at(x, y, z, rz=turn): tube([(0.015 * math.cos(a), -0.018 + 0.018 * math.sin(a), 0) for a in [math.pi * k / 5 for k in range(6)]], 0.0035, 'steel', 5, ends=False); box(0.044, 0.038, 0.017, 0, -0.055, 0, col, c=0.004)


# ---- the ground floor ----------------------------------------------------------------------------------------------------

def ground_wall():
    """Rough cement up to the first slab, a smoother foot of it that somebody has put on by hand, the air hole over the narrow door, and what water has done."""
    r = random.Random(81); top = BANDS[0][0]; g, d = GATE_X, DOOR_X; foot = ((-HALF_, -OUTER), (-INNER, d[0]), (d[1], g[0]), (g[1], INNER), (OUTER, HALF_)); inner = [f for f in foot if abs(f[0]) < INNER and abs(f[1]) <= INNER]
    with weight(GROUND_WALL):
        holes = [(g[0], -1, g[1], GATE_HIGH), (d[0], -1, d[1], DOOR_FOOT + DOOR_HIGH), AIR_HOLE, *[(min(s * INNER, s * OUTER), -1, max(s * INNER, s * OUTER), top + 1) for s in (-1, 1)], *[(a, -1, b, 0.6065) for a, b in foot]]
        panel((-HALF_, 0, 0), (1, 0, 0), (0, 1, 0), 2 * HALF_, top, 'cement', [(a + HALF_, max(b, 0), c + HALF_, min(e, top)) for a, b, c, e in holes])
        for a, b in foot:
            t, h, k = 0.012, 0.594 + r.uniform(-0.004, 0.004), 0.607; add([(x, y, z) for x in (a, b) for y, z in ((0, 0), (0, t), (h, t), (k, 0))], [(1, 5, 6, 2), (2, 6, 7, 3), *([(0, 1, 2, 3)] if a in (d[1], g[1]) else []), *([(5, 4, 7, 6)] if b in (d[0], g[0]) else [])], 'cementPale', keep=True)
        x0, y0, x1, y1 = AIR_HOLE
        with at((x0 + x1) / 2, y0, 0): w, h = x1 - x0, y1 - y0; reveal(-w / 2, w / 2, 0, h, 0.12, 'cement')
        for k in range(4): box(w - 0.004, 0.012, 0.075, (x0 + x1) / 2, y0 + (k + 0.40) * h / 4, -0.062, 'cementDark', rx=24, skip='lr')
        with weight(FAR_OFF): panel((x0, y0, -0.12), (1, 0, 0), (0, 1, 0), w, h, 'black')
    with weight(GROUND_WALL):
        # The slab keeps the wall under it dry, so there is only soot along its edge; and the damp that comes up out of the ground.
        drips(-INNER, INNER, top, 0.0076, ON_WALL, r, 0.07)
        for a, b in inner:
            n = max(3, round((b - a) / 0.17)); q = r.uniform(0, 6.283)
            with numbered(THIN): [flat([(a, 0), (b, 0), *[(b + (a - b) * k / n, high * (0.82 + 0.13 * math.sin(k * 0.8 + q) + 0.05 * math.sin(k * 2.1))) for k in range(n + 1)]], z, col) for high, z, col in ((0.13, 0.0155, 'concretePole'), (0.055, 0.0190, 'cementDark'))]
        # The joints at which the mason stopped for the day: a line pressed into the wet cement.
        with numbered(THIN): panel((-INNER, 2.996, 0.0036), (1, 0, 0), (0, 1, 0), 2 * INNER, 0.007, 'cementDark'); [panel((x, a, 0.0036), (1, 0, 0), (0, 1, 0), 0.007, b - a, 'cementDark') for x, a, b in ((-1.50, 0.62, 2.996), (-0.62, 3.003, top - 0.10), (1.62, 3.003, top - 0.10), (2.54, 0.62, 2.996))]
        for s in (-1, 1): m = s * (INNER + OUTER) / 2; run_down(m + 0.02 * s, 3.262, 1.15, 0.12, PIER_OUT + 0.004, ON_PALE, r)


def ribbed(x0, x1, y0, y1, z, col, joints):
    """Sheet steel as a press has folded it: flat fields a hand's breadth wide, between them narrow upright grooves."""
    line = [(x0, z)]
    for x in joints:
        if x0 + 0.020 < x < x1 - 0.020: line += [(x - 0.0135, z), (x - 0.0075, z - 0.011), (x + 0.0075, z - 0.011), (x + 0.0135, z)]
    line.append((x1, z)); n = len(line); add([(x, y, q) for y in (y0, y1) for x, q in line], [(k, k + 1, k + n + 1, k + n) for k in range(n - 1)], col, keep=True)


def hinge(x, y, z, high=0.09, r=0.011): cyl(r, high, x, y, z, 'rustDark', 7)


def gate():
    """The gate of the yard: an iron frame in the opening, two leaves of ribbed sheet, a small door cut into the right one, bars over them that let the air through, and ironwork where somebody needed it."""
    r = random.Random(82); x0, x1 = GATE_X; m = (x0 + x1) / 2; w = x1 - x0; z = -0.080; col, t = 'steelGreen', 0.050; foot, high = 0.045, 2.165; a0, a1 = x0 + t + 0.006, x1 - t - 0.006; joints = [m + s * (0.060 + 0.092 * k) for s in (-1, 1) for k in range(14)]; joints.sort()
    u0, u1, v0, v1, slit = m + 0.566, m + 1.294, 0.140, 1.960, 0.003          # the small door, and half as wide as the cut round it
    with weight(GROUND_WALL):
        with at(m, 0, 0): reveal(-w / 2, w / 2, 0, GATE_HIGH, 0.062, 'cement')          # what lies behind the frame is never seen
        box(w - 0.004, 0.060, 0.146, m, -0.030, -0.058, 'cementPale', c=0.010, skip='b')
    with weight(FAR_OFF): panel((x0 - 0.03, 0, -0.106), (1, 0, 0), (0, 1, 0), w + 0.06, GATE_HIGH + 0.03, 'black')
    with weight(NEAR):
        for s in (-1, 1): box(t, GATE_HIGH - 0.03, 0.055, m + s * (w - t) / 2, 0.03, z + 0.004, col, c=0.004, skip='bt')
        for y, h in ((GATE_HIGH - t, t), (high + 0.010, 0.040)): box(w - 2 * t, h, 0.050, m, y, z + 0.002, col, c=0.004, skip='lr')
        for k in range(22):
            with numbered(SLICK): tube([(x0 + t + (k + 0.5) * (w - 2 * t) / 22, y, z) for y in (high + 0.048, GATE_HIGH - t + 0.002)], 0.006, col, 4, ends=False)
        with weight(SHEET):
            ribbed(a0, m - 0.004, foot, high, z, col, joints); ribbed(m + 0.004, u0 - slit, foot, high, z, col, joints); ribbed(u1 + slit, a1, foot, high, z, col, joints)
            ribbed(u0 - slit, u1 + slit, foot, v0 - slit, z, col, joints); ribbed(u0 - slit, u1 + slit, v1 + slit, high, z, col, joints); ribbed(u0 + slit, u1 - slit, v0 + slit, v1 - slit, z, col, joints)
        # Flat iron across the sheet, at the foot, in the middle and at the top, so that it does not rattle.
        for a, b, y in (*[(a, b, y) for y in (foot, high - 0.040) for a, b in ((a0, m - 0.004), (m + 0.004, a1))], *[(a, b, 1.205) for a, b in ((a0, m - 0.004), (m + 0.004, u0 - slit), (u0 + slit, u1 - slit), (u1 + slit, a1))]): box(b - a, 0.040, 0.007, (a + b) / 2, y, z + 0.0035, col, skip='k')
        with numbered(SLICK):
            for y in (0.26, 1.06, 1.86):
                for s in (-1, 1): hinge(m + s * (w / 2 - t - 0.002), y, z + 0.012)
            for y in (0.36, 1.62): hinge(u1, y, z + 0.008, 0.075, 0.009)
            for s in (-1, 1): x = m + s * 0.106; tube([(x, 0.90, z - 0.002), (x, 0.905, z + 0.036), (x, 1.13, z + 0.036), (x, 1.135, z - 0.002)], 0.0085, 'metalDark', 7, ends=False)
            cyl(0.027, 0.009, m - 0.031, 1.300, z - 0.001, 'metal', 16, rx=90, c=0.002, caps='t'); box(0.005, 0.017, 0.002, m - 0.031, 1.2915, z + 0.009, 'black')
            box(0.150, 0.034, 0.006, m + 0.012, 1.045, z + 0.003, 'rust', c=0.002, skip='k'); tube([(m + 0.052, 1.062 + 0.010 * math.cos(a), z + 0.004 + 0.016 * math.sin(a)) for a in [math.pi * k / 6 for k in range(7)]], 0.0035, 'metal', 6, ends=False); padlock(m + 0.052, 1.066, z + 0.0165, -4)
            cyl(0.0075, 0.32, m + 0.10, 0.800, z + 0.0095, 'metalDark', 8, rz=-90); tube([(m + 0.24, 0.800, z + 0.012), (m + 0.24, 0.788, z + 0.034), (m + 0.24, 0.752, z + 0.036)], 0.006, 'metalDark', 6)
            for x in (m + 0.15, m + 0.36): box(0.022, 0.036, 0.020, x, 0.782, z + 0.009, 'metalDark', c=0.003, skip='k')
            x = u0 + 0.103; cyl(0.030, 0.006, x, 1.010, z - 0.001, 'metalDark', 16, rx=90, caps='t'); cyl(0.017, 0.0045, x, 1.010, z + 0.005, 'black', 12, rx=90, caps='t'); box(0.110, 0.028, 0.006, u0 + 0.030, 1.105, z + 0.003, 'rust', c=0.002, skip='k')
        # Mud splashes up at the foot of the fields and stays there, rust runs down below hinges and hasps, and the paint is off round the handles.
        with numbered(THIN):
            edges = sorted([a0, m, a1, *joints]); v, f = [], []; q_ = r.uniform(0, 6.283)
            for k, (a, b) in enumerate(zip(edges, edges[1:])):
                if b - a < 0.05 or any(abs(u - (a + b) / 2) < 0.02 for u in (u0, u1)): continue
                p, q = max(a + 0.015, a0 + 0.002), min(b - 0.015, a1 - 0.002); n = len(v); y = v0 + 0.006 if u0 < (a + b) / 2 < u1 else foot + 0.040; up = lambda t: y + 0.026 + 0.012 * math.sin(0.55 * t + q_) + 0.006 * math.sin(1.9 * t); v += [(p, y, z + 0.0035), (q, y, z + 0.0035), (q, up(k + 0.8), z + 0.0035), ((p + q) / 2, up(k + 0.5) + r.uniform(-0.006, 0.006), z + 0.0035), (p, up(k + 0.2), z + 0.0035)]; f.append((n, n + 1, n + 2, n + 3, n + 4))
            add(v, f, 'dust', keep=True)
            for x, y, long, wide in ((a0 + 0.018, 1.05, 0.20, 0.010), (a1 - 0.018, 0.25, 0.12, 0.009), (a1 - 0.018, 1.85, 0.26, 0.011), (m - 0.108, 0.89, 0.16, 0.008), (m - 0.098, 0.89, 0.09, 0.006), (m + 0.106, 0.78, 0.12, 0.008), (u0 + 0.096, 0.982, 0.13, 0.008), (u0 + 0.110, 0.984, 0.07, 0.006)): run_down(x, y, long, wide, z + 0.0035, 'leather', r)
    rattles(a0 + 0.1, a1 - 0.1, z)
    # The words, by hand and in white. The brush has jumped over the grooves, so each stroke ends at one and goes on behind it. Only the small signs over the letters are painted into them, or two specks would be left of such a one, and so is the tip of a stroke that ends right behind a groove: there a speck is a letter of its own.
    drawn = len(FACES); word('NO PARKING', 0.42, m, 1.35, z + 0.0035, 'white', 1.65); letters = []
    for f in FACES[drawn:]: beside = [l for l in letters if l[0] & set(f['ids'])]; letters = [l for l in letters if l not in beside] + [(set(f['ids']).union(*[l[0] for l in beside]), [f] + [g for l in beside for g in l[1]])]
    strokes = [[(here(p.x), p.y) for p in f['v']] for _, some in letters if max(p.x for f in some for p in f['v']) - min(p.x for f in some for p in f['v']) > 0.09 for f in some]
    tip = lambda x, low, top: min(max((s * (q[0] - x) for f in strokes for q in f if low - 0.03 < q[1] < top + 0.03 and 0 < s * (q[0] - x) < 0.12), default=0) for s in (-1, 1)) < 0.027
    with weight(NEAR), numbered(THIN):
        for x in joints:
            spans = []
            for low, top in sorted((min(q[1] for q in f), max(q[1] for q in f)) for f in strokes if min(q[0] for q in f) < x < max(q[0] for q in f)):
                if spans and low < spans[-1][1] + 0.02: spans[-1][1] = max(spans[-1][1], top)
                else: spans.append([low, top])
            for low, top in spans: tip(x, low, top) or panel((x - 0.0065, low - 0.004, z + 0.0070), (1, 0, 0), (0, 1, 0), 0.013, top - low + 0.008, col)


def narrow_door():
    """The door to the stairs: one leaf of ribbed sheet steel painted brown, a hasp with its padlock, and a step of cement with a worn edge."""
    x0, x1 = DOOR_X; m, w, h = (x0 + x1) / 2, x1 - x0, DOOR_HIGH
    with at(m, DOOR_FOOT, 0):
        z, t, col = -DOOR_DEEP, 0.045, 'leather'
        with weight(GROUND_WALL): reveal(-w / 2, w / 2, 0, h, DOOR_DEEP + 0.035, 'cement')
        with weight(FAR_OFF): panel((-w / 2, 0, z - 0.031), (1, 0, 0), (0, 1, 0), w, h, 'black')
        with weight(SHEET):
            for s in (-1, 1): box(t, h, 0.050, s * (w - t) / 2, 0, z, 'woodDark', c=0.004, skip='bt'); box(0.040, h - t - 0.016, 0.032, s * (w / 2 - t - 0.025), 0.010, z, col, c=0.004)
            box(w - 2 * t, t, 0.050, 0, h - t, z, 'woodDark', c=0.004, skip='lr'); [box(w - 2 * t - 0.090, 0.040, 0.030, 0, y, z, col, c=0.004, skip='lr') for y in (0.010, 0.920, h - t - 0.046)]
            ribbed(-w / 2 + t + 0.040, w / 2 - t - 0.040, 0.030, h - t - 0.030, z + 0.006, col, [k * 0.092 for k in range(-3, 4)])
        with weight(NEAR), numbered(SLICK):
            x = w / 2 - t - 0.025; box(0.150, 0.034, 0.012, x + 0.020, 1.100, z + 0.0220, 'rust', c=0.002); box(0.024, 0.044, 0.022, x - 0.052, 1.095, z + 0.024, 'metalDark', c=0.003); padlock(x - 0.052, 1.118, z + 0.040, 5, 'metal')
            tube([(x, 0.80, z + 0.012), (x, 0.805, z + 0.050), (x, 0.95, z + 0.050), (x, 0.955, z + 0.012)], 0.008, 'metalDark', 7, ends=False); [hinge(-w / 2 + t + 0.002, y, z + 0.020) for y in (0.24, 1.00, 1.74)]
    with weight(NEAR): box(w, DOOR_FOOT + 0.04, 0.30, m, -0.04, 0.15, 'cementPale', c=0.018, skip='bk')          # it goes into the ground, or its lower cut edge is a slit


def bell_and_cable():
    """A bell push beside the gate and the cable that somebody has led to it along the wall."""
    x, y = -1.12, 1.42
    with weight(NEAR), numbered(SLICK): box(0.075, 0.115, 0.024, x, y, 0.012, 'ivory', c=0.005); cyl(0.015, 0.006, x, y + 0.062, 0.024, 'red', 14, rx=90, c=0.002, caps='t')
    with weight(NEAR), numbered(AIRY): tube(bend([(x, y + 0.11, 0.010), (x + 0.004, y + 0.42, 0.008), (x - 0.012, 2.40, 0.008), (x + 0.010, 3.05, 0.008), (x, BANDS[0][0], 0.008)], 2), 0.0045, 'black', 5, ends=False); [box(0.022, 0.010, 0.012, x + q, h, 0.006, 'metal') for h, q in ((1.95, 0.0), (2.55, -0.008), (3.20, 0.008))]


def meter_box():
    """The tin box with the meter for the current, right of the gate where every house has it, and its cable up to the first slab."""
    x, y, w, h = 2.30, 1.28, 0.275, 0.345
    with weight(NEAR), numbered(SLICK):
        box(w, h, 0.115, x, y, 0.0575, 'beige', c=0.006, skip='k'); box(w - 0.036, h - 0.040, 0.0058, x, y + 0.018, 0.1174, 'beige', skip='k'); panel((x - 0.052, y + 0.200, 0.1244), (1, 0, 0), (0, 1, 0), 0.104, 0.070, 'paneDark')
        padlock(x + 0.095, y + 0.168, 0.130, 4, 'metal')
    with weight(NEAR), numbered(AIRY): tube(bend([(x + 0.02, y + h - 0.01, 0.060), (x + 0.02, y + h + 0.10, 0.020), (x + 0.05, 2.60, 0.010), (x + 0.03, BANDS[0][0], 0.010)], 3), 0.0065, 'black', 5, ends=False)


def drains():
    """One pipe from each balcony, through the side of the upright wall and down into the strip before the house, where a ring of mortar holds it."""
    r, n = 0.055, 16; out = 0.078
    with weight(GROUND_WALL), numbered(SLICK):
        for x, top, sockets, clamps, tape in ((PIPES + 0.070, BANDS[0][1] + 0.08, (0.62, 2.62), (1.30, 2.20, 3.35), 1.05), (PIPES - 0.070, BANDS[1][1] + 0.08, (0.40, 2.35, 4.30), (1.18, 2.85, 5.20), 0.80)):
            cyl(r, top - 0.08, x, -0.02, out, 'pipe', n, caps=''); tube([(x, top - 0.10, out), (x + 0.030, top - 0.030, out), (x + 0.10, top, out), (-OUTER + 0.02, top, out)], r, 'pipe', n, ends=False)
            lathe([(r + 0.034, -0.01), (r + 0.026, 0.016), (r - 0.002, 0.034)], x, 0, out, 'cementPale', n)
            for y in sockets: lathe([(r, -0.055), (r + 0.006, -0.046), (r + 0.006, 0.050), (r, 0.056)], x, y, out, 'pipe', n)
            for y in clamps: lathe([(r + 0.005, -0.013), (r + 0.005, 0.013)], x, y, out, 'metalDark', n); box(0.024, 0.026, out - r + 0.004, x, y - 0.013, (out - r) / 2, 'metalDark', skip='kf')
            lathe([(r + 0.0035, -0.045), (r + 0.0035, 0.045)], x, tape, out, 'ivory', n)          # wound with tape where it leaked


# ---- the bands of lattice ------------------------------------------------------------------------------------------------

def bands():
    r = random.Random(83)
    for k, (slab, low, high, top) in enumerate(BANDS):
        inside_ = 0.0 if k == 0 else BACK; c = 0.014; X = INNER + 0.01; g = OUT - 0.055          # g: the groove in the underside at which the rain lets go
        with weight(EDGES): beam(-X, X, [(OUT - c, slab), (OUT, slab + c), (OUT, low - c), (OUT - c, low), (LATTICE_Z[1] - 0.03, low)], 'cementPale')
        with weight(EDGES if k == 0 else DEEP_IN): beam(-X, X, [(inside_, slab), (g - 0.018, slab), (g - 0.014, slab + 0.012), (g + 0.014, slab + 0.012), (g + 0.018, slab), (OUT - c, slab)], 'cementDark')
        with weight(EDGES), at(rz=(0.05, -0.06, 0.04)[k]): beam(-X, X, [(LATTICE_Z[1] - 0.015, high), (OUT - c, high), (OUT, high + c), (OUT, top - c), (OUT - c, top), (LATTICE_Z[1] - 0.015 + c, top), (LATTICE_Z[1] - 0.015, top - c), (LATTICE_Z[1] - 0.015, high)], 'cementPale')
        with weight(BARS[k]): lattice(-INNER, INNER, low, high, (31, low + 0.40, low + 0.545) if k == 1 else None, k == 0)
        # Black where the water runs over an edge and hangs there before it falls.
        with weight(EDGES):
            drips(-INNER, INNER, low - c - 0.001, OUT + 0.0040, ON_PALE, r, 0.030, [(q + r.uniform(-0.8, 0.8), r.uniform(0.07, 0.10), r.uniform(0.25, 0.6)) for q in (-1.6, 1.7)]); drips(-INNER, INNER, top - c - 0.004, OUT + 0.0040, ON_PALE, r, 0.030, [(q + r.uniform(-0.8, 0.8), r.uniform(0.055, 0.075), r.uniform(0.25, 0.6)) for q in (-2.1, 0.9)])
            for s in (-1, 1): m = s * (INNER + OUTER) / 2; drips(m - 0.075, m + 0.075, top - 0.02, PROUD + 0.004, ON_PALE, r, 0.10, ((m - 0.01 * s, r.uniform(0.9, 1.5), 0.13),))
    # Lines across the undersides, where the boards lay side by side on which the slabs were poured.
    with numbered(THIN):
        for k, (slab, *_) in enumerate(BANDS):
            a, b = (0.0 if k == 0 else BACK + 0.10), OUT - 0.080
            with weight(EDGES if k == 0 else DEEP_IN): [panel((x, slab - 0.004, a), (1, 0, 0), (0, 0, 1), 0.008, b - a, 'cement') for x in [-INNER + (q + r.uniform(0.85, 1.15)) * 2 * INNER / 13 for q in range(12)]]


def rail_with_bells():
    """The rail of the first balcony, as smiths made it by the thousand: in every field a bell of bent round iron and an S that hangs in it."""
    y, high, n = BANDS[0][3], 0.40, 12; z = 0.405; step = 2 * INNER / n
    s_line = [(q * math.cos(a), h + q * math.sin(a), 0) for h, q, first, last in ((0.303, 0.068, -5, 270), (0.162, 0.073, 90, -185)) for a in [math.radians(first + (last - first) * k / 5) for k in range(6)]]; del s_line[6]
    with weight(EDGES), numbered(SLICK), at(0, y, z):
        box(2 * INNER, 0.020, 0.042, 0, high - 0.020, 0, 'rustDark', skip='lr'); box(2 * INNER, 0.010, 0.022, 0, 0.064, 0, 'rustDark', skip='lr')
        for k in range(1, n): x = -INNER + k * step; box(0.014, high - 0.016, 0.014, x, -0.004, 0, 'rustDark', skip='btk')
        for k in range(n):
            with at(-INNER + (k + 0.5) * step, 0, 0): tube([(-0.185, 0.0, 0), (-0.148, 0.205, 0), (-0.096, 0.325, 0), (0, 0.378, 0), (0.096, 0.325, 0), (0.148, 0.205, 0), (0.185, 0.0, 0)], 0.0070, 'ivory', 3, ends=False, smooth=False); tube(s_line, 0.0062, 'ivory', 3, ends=False, smooth=False)


def plain_rail():
    y, high, n, z = BANDS[1][3], 0.40, 48, 0.405; step = 2 * INNER / n
    with weight(EDGES), numbered(SLICK), at(0, y, z):
        box(2 * INNER, 0.020, 0.042, 0, high - 0.020, 0, 'rustDark', skip='lr'); box(2 * INNER, 0.010, 0.022, 0, 0.060, 0, 'rustDark', skip='lr'); [box(0.012, high - 0.016, 0.012, -INNER + k * step, -0.004, 0, 'rustDark', skip='btk') for k in range(1, n)]


# ---- the balconies behind them -------------------------------------------------------------------------------------------

def leaf(w, h, pane, glow=0, open_=False):
    """A leaf of a folding door, hung at its left edge: a frame, a field of wood below, glass in the upper two thirds. open_: it stands open, so one sees its back as well."""
    k = '' if open_ else 'k'
    bar, low = 0.075, h * 0.30; [box(bar, h, 0.036, x, 0, 0, 'wood', skip='b' + k) for x in (bar / 2, w - bar / 2)]; [box(w - 2 * bar, b, 0.032, w / 2, y, 0, 'wood', skip='lr' + k) for y, b in ((0, 0.13), (low, 0.09), (h - 0.085, 0.085))]
    for turn in (0, 180) if open_ else (0,):
        with at(w / 2, low + 0.09, 0, ry=turn): panel((-w / 2 + bar, 0.04 - low, 0.007), (1, 0, 0), (0, 1, 0), w - 2 * bar, low - 0.13, 'wood'); panel((-w / 2 + bar, 0, 0.004), (1, 0, 0), (0, 1, 0), w - 2 * bar, h - low - 0.175, pane, glow=glow)


def folding_doors(x0, x1, y, high, fan, lit):
    """Four tall leaves with panes over them. lit: there is light in the room, and the two in the middle stand open."""
    m, w = (x0 + x1) / 2, x1 - x0; f, z = 0.070, BACK - 0.055; pane, glow = ('shade', 2) if lit else ('paneDark', 0); free = (w - 2 * f) / 4
    with weight(FAR_OFF): panel((x0, y, BACK - 0.104), (1, 0, 0), (0, 1, 0), w, high + fan, 'black')          # nobody looks through a slit into nothing
    with at(m, y, z):
        for s in (-1, 1): box(f, high + fan, 0.090, s * (w - f) / 2, 0, 0, 'woodDark', skip='b')
        for h, b in ((high, 0.060), (high + fan - f, f)): box(w - 2 * f, b, 0.090, 0, h, 0, 'woodDark', skip='lr')
        panel((-w / 2 + f, high + 0.06, -0.012), (1, 0, 0), (0, 1, 0), w - 2 * f, fan - 0.06 - f, pane, glow=glow); [box(0.032, fan - 0.06 - f, 0.040, k * free, high + 0.06, 0, 'woodDark', skip='tb') for k in (-1, 0, 1)]
        for k in range(4):
            if lit and k in (1, 2): continue
            with at(-w / 2 + f + k * free + 0.002, 0.010, 0): leaf(free - 0.004, high - 0.014, pane, glow)
        if lit:
            # Folded forward against the outer ones, but not quite shut.
            with at(-free, 0.010, 0.020, ry=-82): leaf(free - 0.004, high - 0.014, 'paneDark', open_=True)
            with at(free, 0.010, 0.020, ry=-98): leaf(free - 0.004, high - 0.014, 'paneDark', open_=True)
            panel((-free, 0, -0.045), (1, 0, 0), (0, 1, 0), 2 * free, high, 'shade', glow=2)
            bend_ = lambda a, b, waves: sheet(b - a, high - 0.05, (a + b) / 2, high / 2, -0.036, 'clothCream', nx=waves * 4, ny=1, shape=lambda u, v: (0, 0, 0.007 * math.sin(u * waves * 6.283)), uv=False, glow=2); bend_(-free, -free + 0.30, 4); bend_(free - 0.20, free, 3)


def air_conditioner(x, y):
    """The half of it that stands outside: a tin box on two irons, the ring before its fan, the thick black pipe into the wall, and the wall wet below it."""
    with weight(EDGES), numbered(SLICK), at(x, y, BACK):
        rbox(0.78, 0.54, 0.27, 0, 0, 0.215, 'ivory', r=0.022, seg=1); z = 0.350
        lathe([(0.210, -0.004), (0.206, 0.014), (0.190, 0.012)], -0.130, 0.270, z, 'metal', 22, rx=90); cyl(0.190, 0.004, -0.130, 0.270, z, 'black', 22, rx=90, caps='t'); cyl(0.045, 0.004, -0.130, 0.270, z + 0.004, 'metal', 12, rx=90, caps='t')
        for turn in (0, 60, 120):
            with at(-0.130, 0.270, z + 0.010, rz=turn): box(0.385, 0.006, 0.004, 0, -0.003, 0, 'metal', skip='lr')
        for k in range(5): box(0.140, 0.010, 0.006, 0.255, 0.13 + k * 0.065, z + 0.002, 'metalDark', skip='k')
        for s in (-1, 1): box(0.036, 0.036, 0.36, s * 0.27, -0.036, 0.18, 'rustDark', skip='k'); prism([(0, 0), (0, -0.26), (0.030, -0.26), (0.30, -0.030), (0.30, 0)], 0.008, s * 0.27 + 0.004, -0.034, 0, 'rustDark', ry=-90)
        tube(bend([(0.385, 0.16, 0.20), (0.455, 0.15, 0.17), (0.475, 0.26, 0.10), (0.470, 0.34, 0.0)], 3), 0.020, 'black', 8, ends=False)
    r = random.Random(84)
    with weight(DEEP_IN): drips(x - 0.30, x + 0.10, y, BACK + 0.004, ON_WALL, r, 0.05, ((x - 0.12, 1.10, 0.14),))


def balconies():
    r = random.Random(85); X = INNER; floors = ((BANDS[0], BANDS[1], LIT_DOOR), (BANDS[1], BANDS[2], DARK_DOOR)); high = (2.10, 2.00); fan = (0.42, 0.24)
    for k, ((_, y0, _, _), (y1, _, _, _), door) in enumerate(floors):
        a, b = door; top = high[k] + fan[k]
        with weight(DEEP_IN):
            panel((TILES, y0, BACK), (1, 0, 0), (0, 1, 0), X - TILES, y1 - y0, 'cement', [(a - TILES, 0, b - TILES, top)]); [panel((s * X, y0, 0 if s < 0 else BACK), (0, 0, s), (0, 1, 0), -BACK, y1 - y0, 'cement') for s in (-1, 1)]
            panel((-X, y0, BACK + 0.014), (1, 0, 0), (0, 1, 0), X + TILES, y1 - y0, 'tileWhite'); panel((TILES, y0, BACK + 0.014), (0, 0, -1), (0, 1, 0), 0.014, y1 - y0, 'cementPale')
            with at((a + b) / 2, y0, BACK): reveal(-(b - a) / 2, (b - a) / 2, 0, top, 0.105, 'cement')
            folding_doors(a, b, y0, high[k], fan[k], k == 0)
            drips(TILES, X, y1, BACK + 0.0040, ON_WALL, r, 0.10, ((-1.55, 1.1, 0.16), (2.62, 1.5, 0.20)))
            cyl(0.045, y1 - y0, X - 0.22, y0, BACK + 0.060, ('rustDark', 'steelBlue')[k], 12, caps='')
        with weight(0.2): panel((-X, y0, LATTICE_Z[1] - 0.03), (1, 0, 0), (0, 0, -1), 2 * X, LATTICE_Z[1] - 0.03 - BACK, 'cementDark')
    air_conditioner(2.05, 5.74)
    lamp('point', (LIT_DOOR[0] + LIT_DOOR[1]) / 2, 5.55, BACK + 0.42, 7, 0.20)          # what comes out through the open leaves: it reaches the ceiling and the backs of the bars


# ---- the roof ------------------------------------------------------------------------------------------------------------

def roof():
    """The low walls round the roof, which lies so deep that one sees the sky through the third band, and an old aerial that nobody has taken down."""
    y, deep = BANDS[2][1], BACKS - FRONTS
    with weight(EDGES):
        for s in (-1, 1): panel((min(s * OUTER, s * HALF_), BANDS[0][0], 0), (1, 0, 0), (0, 1, 0), HALF_ - OUTER, TOP_EDGE - BANDS[0][0], 'cement'); drips(min(s * OUTER, s * HALF_), max(s * OUTER, s * HALF_), TOP_EDGE, 0.004, ON_WALL, random.Random(86 + s), 0.16, ((s * 3.47, 2.4, 0.18),))
    with weight(FAR_OFF):
        for s in (-1, 1): box(HALF_ - OUTER, TOP_EDGE - BANDS[2][0], deep, s * (HALF_ + OUTER) / 2, BANDS[2][0], -deep / 2, 'cement', skip='bf'); panel((s * INNER, y, 0 if s < 0 else BACK), (0, 0, s), (0, 1, 0), -BACK, TOP_EDGE - y, 'cement'); panel((min(s * INNER, s * OUTER), y, BACK), (1, 0, 0), (0, 1, 0), OUTER - INNER, TOP_EDGE - y, 'cement')
        panel((-OUTER, y, LATTICE_Z[1] - 0.03), (1, 0, 0), (0, 0, -1), 2 * OUTER, deep + LATTICE_Z[1] - 0.03, 'cementDark'); box(2 * OUTER, TOP_EDGE - 0.02 - y, 0.23, 0, y, -deep + 0.115, 'cement', skip='blr')
    with weight(EDGES), numbered(AIRY), at(2.70, y, -0.60):
        cyl(0.015, 1.86, 0, 0, 0, 'metal', 8); t = 0.0055; tube([(-0.55, 1.70, 0), (0.60, 1.745, 0)], 0.009, 'metal', 6)
        for x, long, sag_ in ((-0.52, 0.42, 0), (-0.28, 0.38, 0), (-0.02, 0.34, 0), (0.24, 0.30, 0.16), (0.52, 0.27, 0)): h = 1.72 + x * 0.039; tube([(x, h - sag_, -long), (x, h, -0.05), (x, h, long)], t, 'metal', 5)


def build():
    with front('B'):
        with part('acrossB', moves=False): ground_wall(); gate(); narrow_door(); bell_and_cable(); meter_box(); drains()
        with part('acrossBLattice', moves=False): [upright(s) for s in (-1, 1)]; bands(); rail_with_bells(); plain_rail(); balconies(); roof()
