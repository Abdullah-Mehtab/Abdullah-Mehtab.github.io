# ABOUTME: The ochre house across the road, about 1900: two shut shops and a house door with a step to sit on, a long iron balcony with washing before a pale wall, a band with pierced rosettes, four round arches with small balconies, a broken parapet.
# ABOUTME: Everything is drawn in front('D'): x 0 is the middle of the house, the wall is z 0, the street is +z.
from pieces import *

# ---- where things are ----------------------------------------------------------------------------------------------------
# In the world's x, because the slabs over the drain and the tea stall are placed by the same numbers.
SHOPS, SHOP_HIGH = ((1.9, 4.3), (4.7, 7.1)), 2.50
SHOP_DEEP = (0.10, 0.05)                     # how far each shutter stands back. The second is behind the tea stall, and with a deeper opening the gap there is wide enough for her to get stuck in
DOOR, STEP = (7.7, 8.7), (7.35, 9.05)
# From here on in the front's own x.
HALF_FRONT, PILASTERS, HALF_PILASTER, PROUD = 3.90, (-3.70, -1.90, 3.70), 0.17, 0.06
SOLE, HIGH_DOOR = 0.34, 2.20                 # the doorstep's top, and the door over it
FLOOR_ONE, SLAB_FOOT = 3.75, 3.61            # the long balcony: its floor, its underside. The stall's bulb hangs from there
LONG, SHORT = (-1.50, 3.50, 0.90), (-3.50, -2.10, 0.60)          # both balconies: from, to, how deep
RECESS, RECESS_DEEP, BEAM = (-1.73, 3.53), 0.35, (5.92, 6.16)    # the wall behind the long balcony lies back, and a beam closes it at the top
BAND, LEDGE = (6.16, 6.62), 6.80             # the band with the rosettes; the ledge the arches stand on
FLOOR_TWO, SPRING, RADIUS = 6.95, 8.875, 0.575                   # the arches: their floor, where the round begins, half as wide as they are
ARCHES = (-2.80, -0.70, 0.90, 2.50)
RAIL = 0.92
DENTILS, CORNICE, TOP_EDGE = 9.58, 9.68, 9.80
# How sharp the light is: on the step she sits on, at the door, on the wall of the ground floor, on the shutters, and above that, where nobody gets. Together they are what place.MAY_USE leaves for this house.
SEATED, NEAR, FACADE, SLATS, LOFTY = 0.76, 0.62, 0.50, 0.43, 0.26


# ---- small helps ---------------------------------------------------------------------------------------------------------

def moulding(x0, x1, line, col):
    """What runs along a wall with the same outline from one end to the other: a ledge, a cornice, a lip. line: the outline as (out, up), from its lowest place at the wall round to its highest."""
    m = len(line); v = [(x, y, z) for x in (x0, x1) for z, y in line]; f = [(k, k + m, k + m + 1, k + 1) for k in range(m - 1)]; p = [Vector((z, y, 0)) for z, y in line]
    for t in tessellate_polygon([p]): a, b, c = (p[i] for i in t); t = tuple(t) if (b - a).cross(c - a).z > 0 else tuple(reversed(t)); f += [t, tuple(i + m for i in reversed(t))]
    add(v, f, col, keep=True)


def shaft(x, half, y0, y1, out, col, lean=0.012):
    """An upright strip that stands out of the wall, its two edges cut so far that it reads as a flat column."""
    add([(x + p, y, q) for y in (y0, y1) for p, q in ((-half, 0), (-half, max(out - lean, 0.001)), (-half + lean, out), (half - lean, out), (half, max(out - lean, 0.001)), (half, 0))], [(k, k + 1, k + 7, k + 6) for k in range(5)], col, keep=True)


def raised(w, h, x, y, z, col, out=0.012, slope=0.022):
    """The raised field of a door: its foot at y, on a leaf whose face is z. Its four sides lean, and that is what one sees of it."""
    v = [(x + sx * (w / 2 - i), y + h / 2 + sy * (h / 2 - i), q) for i, q in ((0, z), (slope, z + out)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; add(v, [(4, 5, 6, 7)] + [(k, (k + 1) % 4, 4 + (k + 1) % 4, 4 + k) for k in range(4)], col, keep=True)


def panelled(w, h, col='doorBlue', groove='steelBlue', fields=((0.07, 0.36), (0.45, 0.50))):
    """A shut leaf of the doors upstairs, hung at its left edge, its face at z 0. fields: where each raised field begins and how high it is, as parts of the leaf's height; round it runs a groove in which the paint has stayed dark."""
    box(w, h, 0.035, w / 2, 0, -0.0175, col, skip='kb')
    for a, b in fields: panel((0.068, h * a - 0.007, 0.0045), (1, 0, 0), (0, 1, 0), w - 0.136, h * b + 0.014, groove); raised(w - 0.15, h * b, w / 2, h * a, 0.0075, col)


def glazed(w, h, col, low=0.80):
    """An outer leaf with one dark pane over a wooden field, hung at its left edge and seen from both sides. Nobody gets up there, so nobody has to meet it."""
    bar = 0.070; [box(bar, h, 0.035, x, 0, 0, col, skip='b') for x in (bar / 2, w - bar / 2)]; [box(w - 2 * bar, b, 0.031, w / 2, y, 0, col, skip='lr') for y, b in ((0, 0.12), (low - 0.04, 0.08), (h - 0.08, 0.08))]
    box(w - 2 * bar, h - low - 0.12, 0.010, w / 2, low + 0.04, 0, 'paneDark', skip='lrtb'); box(w - 2 * bar, low - 0.16, 0.014, w / 2, 0.12, 0, col, skip='lrtb')


def clipped(outline, x0, x1, y0, y1):
    """The part of an outline that lies in this rectangle."""
    for axis, edge, side in ((0, x0, 1), (0, x1, -1), (1, y0, 1), (1, y1, -1)):
        out = []
        for p, q in zip(outline, outline[1:] + outline[:1]):
            a, b = side * (p[axis] - edge), side * (q[axis] - edge)
            if a >= 0: out.append(p)
            if (a >= 0) != (b >= 0): k = a / (a - b); out.append((p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k))
        outline = out
        if len(outline) < 3: return []
    return outline


def on_wall(outline, col, planes):
    """A place where the wall has another colour: it has no height. planes: the pieces of wall it lies on, as (from x, to x, from y, to y, how far that piece stands out)."""
    for x0, x1, y0, y1, z in planes:
        piece = clipped(outline, x0, x1, y0, y1)
        if len(piece) > 2:
            with numbered(THIN): flat(piece, z + 0.0038, col)


def soft(x, y, w, h, r, n=20, rough=0.20):
    """The rim of a place that was mended with a trowel, or where water has stood: one soft line."""
    waves = [(k, r.uniform(0, 6.283), r.uniform(0.6, 1) / k ** 0.7) for k in (2, 3, 4, 6)]; out = []
    for k in range(n): a = 2 * math.pi * k / n; c, s = math.cos(a), math.sin(a); q = (abs(c) ** 2.8 + abs(s) ** 2.8) ** (-1 / 2.8) * (1 - rough * 0.6 + rough * sum(m * math.sin(j * a + b) for j, b, m in waves)); out.append((x + w / 2 * q * c, y + h / 2 * q * s))
    return out


def beside_arches(outline):
    """The same outline, but pushed out of the arches where it would have hung in their openings."""
    out = []
    for x, y in outline:
        for cx in ARCHES:
            far, r = (math.hypot(x - cx, y - SPRING), RADIUS + 0.014)
            if y > SPRING and far < r: x, y = cx + (x - cx) * r / far, SPRING + (y - SPRING) * r / far
            elif y <= SPRING and abs(x - cx) < r: x = cx + math.copysign(r, x - cx)
        out.append((x, y))
    return out


def fringe(x0, x1, top, deep, z, r, col, runs=(), layer=2):
    """What the rain leaves on a wall under a ledge: a dark band with a soft lower rim, and from it long thin runs where the water really comes down. runs: where, how long, how wide."""
    n = max(4, round((x1 - x0) / 0.22)); waves = [(k, r.uniform(0, 6.283), r.uniform(0.6, 1) / k ** 0.5) for k in (2, 3, 5, 9)]; line = []
    for k in range(1, n): t = k / n; line.append((x0 + (x1 - x0) * t, top - deep * min(1, 5 * t, 5 * (1 - t)) * (0.62 + 0.22 * sum(m * math.sin(6.283 * j * t + b) for j, b, m in waves))))
    for x, long, wide in runs: near = min(line, key=lambda p: abs(p[0] - x))[1] if line else top; line = [p for p in line if abs(p[0] - x) > wide * 0.75] + [(x - wide / 2, near), (x - wide * 0.20, near - long * 0.14), (x - wide * 0.13, near - long * 0.88), (x + wide * 0.04, near - long), (x + wide * 0.15, near - long * 0.80), (x + wide * 0.24, near - long * 0.17), (x + wide / 2, near)]
    with numbered(THIN): flat([(x0, top), *sorted(line), (x1, top)], z + 0.0038 * layer, col)


def bricks_show(x, y, w, h, hole_, r, col, deep=0.014, n=24):
    """A place where the plaster has fallen, about w by h: its broken edge as thick as a finger, the bricks behind it. It fills a hole of the wall (from x, from y, to x, to y), whose edges are best where one sees none."""
    a0, b0, a1, b1 = hole_
    ways = [(math.cos(2 * math.pi * k / n), math.sin(2 * math.pi * k / n)) for k in range(n)]; a_, b_ = r.uniform(0, 6.283), r.uniform(0, 6.283); rim_, hole = [], []
    for k, (c, s) in enumerate(ways): e = min((a1 - x if c > 0 else x - a0) / max(abs(c), 1e-9), (b1 - y if s > 0 else y - b0) / max(abs(s), 1e-9)); hole.append((x + c * e, y + s * e)); a = 2 * math.pi * k / n; q = (abs(c) ** 3 + abs(s) ** 3) ** (-1 / 3) * (0.74 + 0.09 * math.sin(2 * a + a_) + 0.08 * math.sin(3 * a + b_)) * r.uniform(0.82, 1.08); rim_.append((x + w / 2 * q * c, y + h / 2 * q * s))
    v = [(a, b, z) for line, z in ((hole, 0), (rim_, 0), (rim_, -deep)) for a, b in line]; add(v, [(n * j + k, n * j + (k + 1) % n, n * j + n + (k + 1) % n, n * j + n + k) for j in (0, 1) for k in range(n)], col, keep=True)
    panel((x - w / 2, y - h / 2, -deep), (1, 0, 0), (0, 1, 0), w, h, 'brickRaw')


def bare_pier(x0, x1, y0, y1, r, col, deep=0.014):
    """The pier between the shops, where the plaster is gone from one corner to the other: what is left of it above and below, with broken edges."""
    n = 11; panel((x0, y0, -deep), (1, 0, 0), (0, 1, 0), x1 - x0, y1 - y0, 'brickRaw')
    for y, way, col_, lean in ((y1, -1, col, 0.17), (y0, 1, 'cement', 0.035)):          # above it broke off slantwise, below somebody has drawn the cement straight
        line = [(x0 + (x1 - x0) * k / n, y + way * (0.05 + lean * k / n + r.uniform(0, 0.2) * lean)) for k in range(n + 1)]; flat([(x0, y), (x1, y), *reversed(line)] if way > 0 else [*line, (x1, y), (x0, y)], 0, col_)
        add([(a, b, z) for z in (0, -deep) for a, b in line], [(k, k + 1, n + 2 + k, n + 1 + k)[::-way] for k in range(n)], col_, keep=True)


def railing(way, high, fields=(), low=True):
    """An iron rail along a way of (x, z), its foot at 0: two bars to hold, one near the floor, uprights a hand's breadth apart. low: whether it has the bar near the floor; without it the uprights go into the slab. fields: how far along the way there is a square with two crossed bars and a ring in place of the uprights."""
    with numbered(SLICK):
        for y, r_, col in ((high - 0.012, 0.015, 'metalDark'), (high - 0.115, 0.010, 'metalDark'), (0.055, 0.011, 'rust'))[:3 if low else 2]: tube([(x, y, z) for x, z in way], r_, col, 4 if y > high - 0.05 else 3, smooth=False)
        far = 0
        for (x0, z0), (x1, z1) in zip(way, way[1:]):
            long = math.hypot(x1 - x0, z1 - z0); turn = math.degrees(math.atan2(-(z1 - z0), x1 - x0))
            with at(x0, 0, z0, ry=turn):
                squares = [f - far for f in fields if far + 0.2 <= f <= far + long - 0.2]; n = max(1, round(long / 0.145))
                for k in range(n):
                    x = (k + 0.5) * long / n
                    if not any(abs(x - s) < 0.225 for s in squares): tube([(x, 0.05 if low else 0, 0), (x, high - 0.11, 0)], 0.008, 'metalDark', 3, ends=False, smooth=False)
                for s in squares:
                    y0, y1 = 0.055, high - 0.115; [box(0.024, high - 0.02, 0.024, s + e * 0.20, 0, 0, 'metalDark', skip='tb') for e in (-1, 1)]; long_ = math.hypot(0.40, y1 - y0); lean = math.degrees(math.atan2(0.40, y1 - y0))
                    for e in (-1, 1): box(0.010, long_, 0.005, s - e * 0.20, y0, 0.0035 * e, 'metalDark', rz=-e * lean, skip='tb')
                    with at(s, (y0 + y1) / 2, 0): tube(hoop(0.055, 12), 0.007, 'metalDark', 3, closed=True, smooth=False)
            far += long


def posts(places, high):
    """The posts of a rail. Rain stands at their feet, so that is where they rust."""
    with numbered(SLICK):
        for x, z in places: box(0.030, high + 0.012, 0.030, x, 0, z, 'metalDark', skip='b'); box(0.042, 0.09, 0.042, x, 0, z, 'rust', skip='b')


def signboard(w, h, key, col, ink):
    """A painted tin board flat on the wall, in a frame of thin iron, with one word on it. It hangs so high that nobody sees whether its edges are cut."""
    with numbered(SLICK): box(w, h, 0.030, 0, 0, 0.015, col, skip='k'); [box(0.016, h, 0.012, s * (w / 2 - 0.008), 0, 0.035, 'metalDark', skip='k') for s in (-1, 1)]; [box(w - 0.032, 0.016, 0.012, 0, y, 0.035, 'metalDark', skip='klr') for y in (0, h - 0.016)]
    word(key, h * 0.66, 0, h * 0.17, 0.0345, ink, w - 0.24)


# ---- the ground floor ----------------------------------------------------------------------------------------------------

def shop(k):
    """One of the two shut shops: a sill of cement, the shutter in its two rails, a bar at its foot with a bolt and a padlock at each end. The roll is up behind the wall, one sees only the dark slit it comes out of."""
    a, b = SHOPS[k]; w = b - a; foot, slit = 0.15, 0.05; h = SHOP_HIGH - foot - slit; n = 31; p = h / n; deep = SHOP_DEEP[k]
    with at(inside('D', (a + b) / 2), 0, 0):
        reveal(-w / 2, w / 2, foot - 0.02, SHOP_HIGH, deep + 0.03, 'cement'); box(w, foot, deep + 0.02, 0, 0, -(deep + 0.02) / 2, 'cement', c=0.014, skip='bk'); panel((-w / 2, SHOP_HIGH - slit - 0.01, -deep - 0.012), (1, 0, 0), (0, 1, 0), w, slit + 0.01, 'black')
        with at(0, foot, -deep), weight(SLATS):
            # The first one is painted in two colours with a pale line between them. The second is bare: the street's dust sits on its lowest slats, and one slat has been replaced.
            row = 0
            for many, col in ((8, 'shutterGreen'), (1, 'cream'), (n - 9, 'shutterRust')) if k == 0 else ((3, 'greyPlaster'), (15, 'shutterGrey'), (1, 'pipe'), (n - 19, 'shutterGrey')):
                with at(0, row * p, 0): slatted(w - 0.06, many * p, col, p) if many > 1 else moulding(0.03 - w / 2, w / 2 - 0.03, [(0, 0), (0.012, 0.16 * p), (0.012, 0.78 * p), (0, p)], col)
                row += many
            rattles(0.1 - w / 2, w / 2 - 0.1, 0.012)
            for s in (-1, 1): box(0.045, h, 0.055, s * (w / 2 - 0.0225), 0, 0.012, 'metalDark', c=0.005, skip='kb')
            box(w - 0.09, 0.055, 0.030, 0, 0.004, 0.016, 'metalDark', c=0.006, skip='k'); tube(bend([(-0.06, 0.030, 0.028), (-0.055, 0.030, 0.050), (0.055, 0.030, 0.050), (0.06, 0.030, 0.028)], 1), 0.006, 'metalDark', 5)
            for s in (-1, 1):
                x = s * (w / 2 - 0.17); cyl(0.008, 0.16, x + s * 0.02 - 0.08, 0.036, 0.040, 'metal', 7, rz=-90)
                with at(x, 0.034, 0.046, rz=(4, -13)[(s > 0) ^ (k > 0)]): tube([(0.017 * math.cos(q), 0.002 + 0.020 * math.sin(q), 0) for q in [math.pi * i / 5 for i in range(6)]], 0.0035, 'steel', 5, ends=False); box(0.046, 0.036, 0.018, 0, -0.033, 0, ('brass', 'rustDark')[k], c=0.004)


def old_leaf(w, h, ring_):
    """One leaf of the house door, hung at its left edge: a frame of worn wood, three fields that stand back in it. ring_: whether it has the ring to knock with."""
    bar = 0.080; panel((0, 0, -0.010), (1, 0, 0), (0, 1, 0), w, h, 'woodDark'); rows = (0.0, 0.70, 1.42, h - bar); [box(bar, h, 0.045, x, 0, 0, 'wood', c=0.006, skip='k') for x in (bar / 2, w - bar / 2)]
    for y, b in zip(rows, (0.13, bar, bar, bar)): box(w - 2 * bar, b, 0.045, w / 2, y, 0, 'wood', c=0.006, skip='klr')
    for y, b, top in zip(rows, (0.13, bar, bar), rows[1:]): raised(w - 2 * bar - 0.024, top - y - b - 0.024, w / 2, y + b + 0.012, -0.005, 'wood', 0.018, 0.030)
    if ring_:
        with numbered(SLICK): cyl(0.030, 0.007, w - bar / 2, 0.98, 0.0225, 'rust', 14, rx=90, caps='t'); tube([(w - bar / 2 + 0.040 * math.cos(a), 0.945 + 0.040 * math.sin(a), 0.036) for a in [2 * math.pi * k / 14 for k in range(14)]], 0.006, 'rust', 5, closed=True)


def house_door():
    """The old door of the house: two panelled leaves, set back in a plain frame of plaster under a small hood, the lantern beside it, the doorstep and the step before it."""
    x = inside('D', sum(DOOR) / 2); w = DOOR[1] - DOOR[0]; r = random.Random(1415)
    with at(x, SOLE, 0):
        reveal(-w / 2, w / 2, 0, HIGH_DOOR, 0.16, 'ochreFront', 'stone')
        with weight(0): panel((-w / 2 - 0.03, -0.03, -0.150), (1, 0, 0), (0, 1, 0), w + 0.06, HIGH_DOOR + 0.06, 'black')
        with at(0, 0, -0.12), weight(NEAR):
            for s in (-1, 1): box(0.07, HIGH_DOOR, 0.075, s * (w / 2 - 0.035), 0, 0.012, 'woodDark', c=0.006, skip='k')
            box(w - 0.14, 0.07, 0.075, 0, HIGH_DOOR - 0.07, 0.012, 'woodDark', c=0.006, skip='klr'); free = w / 2 - 0.073
            for s in (-1, 1):
                with at(s * free, 0.010, 0, s=(-s, 1, 1)): old_leaf(free - 0.0025, HIGH_DOOR - 0.084, s > 0)
        for s in (-1, 1): box(0.11, HIGH_DOOR, 0.026, s * (w / 2 + 0.055), 0, 0.013, 'limeGrey', c=0.006, skip='kb')
        moulding(-w / 2 - 0.11, w / 2 + 0.11, [(0, HIGH_DOOR), (0.026, HIGH_DOOR), (0.026, HIGH_DOOR + 0.13), (0.040, HIGH_DOOR + 0.145), (0.048, HIGH_DOOR + 0.17), (0.048, HIGH_DOOR + 0.19), (0, HIGH_DOOR + 0.215)], 'limeGrey')
    with at(inside('D', sum(STEP) / 2), 0, 0), weight(SEATED):
        doorstep(STEP[1] - STEP[0], 0.75, SOLE, seed=14); trodden(1.02, 0.752, 1.05, 0.17, 0.007)
        for tx, tz in ((0.88, 0.80), (-0.60, 0.79)): tuft(tx, 0, tz, r, r.uniform(0.07, 0.12), blades=3)
    x, y = -3.62, 2.25
    with numbered(SLICK): lantern(x, y, PROUD, 8); lathe([(0.079, 0.258), (0.020, 0.395), (0, 0.43)], x, y, PROUD + 0.26, 'black', 4, ry=45, smooth=False); box(0.075, 0.13, 0.012, x, y + 0.195, PROUD + 0.006, 'black', c=0.003)
    with numbered(AIRY): tube([(x, y + 0.32, PROUD + 0.009), (x, SLAB_FOOT, PROUD + 0.009)], 0.006, 'black', 6)


def trodden(wide, z0, z1, high, dip):
    """The step before the doorstep, one stone, hollow in the middle where everybody treads."""
    c = 0.014; xs = [-wide / 2, -wide / 2 + c, *[wide * (k / 6 - 0.5) * 0.86 for k in range(7)], wide / 2 - c, wide / 2]; m = 5; v = []
    for i, x in enumerate(xs): y = high - dip * math.exp(-(x / (wide * 0.23)) ** 2) - (c if i in (0, len(xs) - 1) else 0); v += [(x, 0, z0), (x, y, z0), (x, y, z1 - c * 1.5), (x, y - c * 1.3, z1), (x, 0, z1)]
    add(v, [(m * i + k, m * i + k + 1, m * i + m + k + 1, m * i + m + k) for i in range(len(xs) - 1) for k in range(m - 1)] + [tuple(range(m)), tuple(range(m * len(xs) - 1, m * len(xs) - 1 - m, -1))], 'stone')


def ground_floor():
    """The wall from the ground to the balcony, with what is let into it and what hangs on it."""
    r = random.Random(1401); top = SLAB_FOOT + 0.02; openings = [(inside('D', b), -0.001, inside('D', a), SHOP_HIGH) for a, b in SHOPS] + [(inside('D', DOOR[1]), SOLE, inside('D', DOOR[0]), SOLE + HIGH_DOOR)]
    # Handcarts knock against the pier between the shops, and what drips between the two balconies has loosened the plaster beside the door.
    pier = (inside('D', SHOPS[1][0]), 0.50, inside('D', SHOPS[0][1]), 1.32); wet = (-2.60, SOLE + HIGH_DOOR + 0.20, PILASTERS[1] - HALF_PILASTER + 0.001, SLAB_FOOT); holes = openings + [pier, wet]
    panel((-HALF_FRONT, 0, 0), (1, 0, 0), (0, 1, 0), 2 * HALF_FRONT, top, 'ochreFront', [(a + HALF_FRONT, b, c + HALF_FRONT, d) for a, b, c, d in holes]); bricks_show(-2.30, 3.20, 0.50, 0.60, wet, r, 'ochreFront'); bare_pier(pier[0], pier[2], pier[1], pier[3], r, 'ochreFront')
    for x in PILASTERS: shaft(x, HALF_PILASTER, 0.2, top, PROUD, 'ochreFront'); box(2 * HALF_PILASTER + 0.05, 0.40, PROUD + 0.025, x, 0, (PROUD + 0.025) / 2, 'cement', c=0.014, skip='kb')
    # The foot of the wall was plastered again with cement, against the damp, and so was the beam over each shop.
    n = 2; foot = lambda x0, x1, high, uneven=0.03: on_wall([(x0, 0.001), (x1, 0.001)] + [(x1 - (x1 - x0) * k / n, high + r.uniform(-uneven, uneven)) for k in range(n + 1)], 'cement', [(x0, x1, 0, 1, 0)])
    foot(pier[0], pier[2], pier[1], 0); foot(-2.185, -2.075, 0.52); foot(-3.525, -3.415, 0.49)
    for a, b in SHOPS: n = 12; x0, x1 = inside('D', b), inside('D', a); on_wall([(x0, SHOP_HIGH), (x1, SHOP_HIGH)] + [(x1 - (x1 - x0) * k / n, SHOP_HIGH + 0.20 + r.uniform(-0.025, 0.025)) for k in range(n + 1)], 'cement', [(x0, x1, 0, 9, 0)])
    x0, x1 = PILASTERS[1] + HALF_PILASTER, PILASTERS[2] - HALF_PILASTER; wide = [(x0, x1, SHOP_HIGH, SLAB_FOOT, 0)]
    # Under the balcony it never dries, and round the boards the paint has kept its colour better than between them.
    on_wall(soft(0.55, 3.45, 2.0, 1.1, r), 'wallStair', wide); on_wall(soft(3.1, 3.55, 1.3, 0.9, r), 'wallStair', wide); fringe(x0, x1, SLAB_FOOT, 0.23, 0, r, 'ochreWall', ((0.55, 0.42, 0.09), (1.18, 0.30, 0.06), (3.32, 0.55, 0.10))); fringe(x0 + 0.1, x1 - 0.2, SLAB_FOOT, 0.11, 0, r, 'dust', (), 3)
    face = [(x - HALF_PILASTER + 0.013, x + HALF_PILASTER - 0.013, 0.40, SLAB_FOOT, PROUD) for x in PILASTERS]
    # Damp climbs out of the ground behind the cement foot, so the pilasters have lost their colour from below; and rain runs down them from above.
    for plane, high in zip(face, (1.05, 1.50, 0.85)): x0, x1 = plane[:2]; m = (x0 + x1) / 2; a_ = r.uniform(0, 6.283); on_wall([(x0, 0.40), (x1, 0.40)] + [(x1 - (x1 - x0) * k / 8, high + 0.030 * math.sin(k * 0.55 + a_) + 0.012 * math.sin(k * 1.7 + a_)) for k in range(9)], 'wallStair', [plane]); fringe(plane[0], plane[1], SLAB_FOOT, 0.30, PROUD, r, 'ochreWall', ((m + r.uniform(-0.08, 0.08), r.uniform(0.5, 1.0), 0.09),))
    on_wall([(-3.41, SOLE + HIGH_DOOR + 0.23), (-2.54, SOLE + HIGH_DOOR + 0.225), (-2.56, 3.05), (-2.53, 3.32), (-2.55, SLAB_FOOT), (-3.41, SLAB_FOOT)], 'wallStair', [(-3.52, -2.08, 0, SLAB_FOOT, 0)]); fringe(-3.50, -2.58, SLAB_FOOT, 0.16, 0, r, 'ochreWall', ((-3.40, 0.55, 0.07),))
    for k, (long, key, col, ink) in enumerate(((1.60, 'CLOTH HOUSE', 'boardRed', 'yellow'), (1.20, 'BOOK DEPOT', 'boardGreen', 'ivory'))):
        x = inside('D', sum(SHOPS[k]) / 2)
        with at(x, 2.92, 0): signboard(long, 0.50, key, col, ink)
    [shop(k) for k in (0, 1)]; house_door()


# ---- the first floor -----------------------------------------------------------------------------------------------------

def balcony(x0, x1, deep):
    """A slab of the first floor with its edge in two steps. Its underside is what a cat sees of it."""
    m, w = (x0 + x1) / 2, x1 - x0; box(w, 0.09, deep, m, FLOOR_ONE - 0.09, deep / 2, 'cement', c=0.012, skip='k'); box(w - 0.08, 0.05, deep - 0.04, m, SLAB_FOOT, (deep - 0.04) / 2, 'cement', skip='ktb'); panel((x0 + 0.04, SLAB_FOOT, 0), (1, 0, 0), (0, 0, 1), w - 0.08, deep - 0.04, 'greyPlaster')


def under(x, z, w, d, col, r, layer=1, **more):
    """A place on the underside of a balcony that is damp, or where the plaster has come down."""
    with numbered(THIN), at(x, SLAB_FOOT, z, rx=90): flat(soft(0, 0, w, d, r, **more), 0.005 * layer, col)


def wide_doors():
    """The three double doors behind the long balcony: wine red frames, blue leaves inside, glazed red ones outside that stand open. Behind the middle one a lamp is on."""
    y, h, z = FLOOR_ONE, 2.12, -RECESS_DEEP; high = h - 0.10
    for k, x in enumerate(ARCHES[1:]):
        with at(x, y, z):
            for s in (-1, 1): box(0.07, h, 0.085, s * 0.515, 0, 0, 'wine', skip='kb')
            box(0.96, 0.07, 0.085, 0, h - 0.07, 0, 'wine', skip='klr'); box(0.96, 0.025, 0.085, 0, 0, 0, 'wine', skip='klrb')
            if k == 1: sheet(1.16, h + 0.06, 0, h / 2, -0.20, 'shade', uv=False, glow=2); [panel((s * 0.475, 0, -0.047 if s < 0 else -0.20), (0, 0, s), (0, 1, 0), 0.153, h, 'woodDark') for s in (-1, 1)]; panel((-0.475, h - 0.075, -0.20), (1, 0, 0), (0, 0, 1), 0.95, 0.153, 'woodDark')
            else:
                with weight(0): panel((-0.58, -0.03, -0.0425), (1, 0, 0), (0, 1, 0), 1.16, h + 0.06, 'black')
            for s in (-1, 1):          # one leaf of the middle door has been left ajar into the room
                with at(s * 0.478, 0.027, -0.012, s=(-s, 1, 1)), at(ry=16 if k == 1 and s > 0 else 0): panelled(0.474, high)
            for s, turn in (((-1, 102), (1, 88)), ((-1, 0),), ((-1, 86), (1, 97)))[k]:
                with numbered(AIRY), at(s * 0.494, 0.027, 0.064, s=(s, 1, 1)), at(ry=turn - 180): glazed(0.47, high, 'wine')
    lamp('point', ARCHES[2] + 0.10, FLOOR_ONE + 1.30, -RECESS_DEEP + 0.20, 1.6, 0.10)


def rosette(x, y, s=1.0):
    """A round hole in the band, closed with a flower of plaster: two rings, eight petals, the dark of the attic behind."""
    with at(x, y, 0.02, s=s):
        n, line = 22, ((0.150, 0.004), (0.166, 0.036), (0.190, 0.022), (0.224, 0.0)); add([(q * math.cos(2 * math.pi * k / n), q * math.sin(2 * math.pi * k / n), z) for q, z in line for k in range(n)], [(j * n + k, (j + 1) * n + k, (j + 1) * n + (k + 1) % n, j * n + (k + 1) % n) for j in range(3) for k in range(n)], 'lime', smooth=True, keep=True)
        flat([(0.170 * math.cos(2 * math.pi * k / 16), 0.170 * math.sin(2 * math.pi * k / 16)) for k in range(16)], 0.005, 'charcoal')
        for k in range(8):
            with at(rz=45 * k): flat([(0.030, -0.007), (0.085, -0.007), (0.154, -0.046), (0.154, -0.030), (0.098, 0.0), (0.154, 0.030), (0.154, 0.046), (0.085, 0.007), (0.030, 0.007)], 0.012, 'lime')
        lathe([(0.040, 0.006), (0, 0.022)], col='lime', seg=8, rx=90, smooth=False)


def garland(x0, x1, y):
    """A garland of plaster that hangs from a ring to a nail, thick in the middle, and what falls down at its end."""
    z = 0.030; n = 5; line = [(x0 + (x1 - x0) * t, y - 0.15 * math.sin(math.pi * t) ** 0.8 + 0.02 * t, z) for t in [k / n for k in range(n + 1)]]; tube(line, 0.02, 'lime', 4, taper=[0.012 + 0.022 * math.sin(math.pi * k / n) for k in range(n + 1)], ends=False, smooth=False)
    lathe([(0, -0.21), (0.028, -0.14), (0.014, -0.06), (0.026, 0.0), (0, 0.030)], x1, y + 0.02, z, 'lime', 4, smooth=False)


def capital(x, y0, y1, col):
    """The head of a pilaster: a bell with two rows of blunt leaves, a flat plate on top."""
    h, w, proud = y1 - y0, HALF_PILASTER, PROUD
    box(2 * w + 0.025, 0.028, proud + 0.018, x, y0, (proud + 0.018) / 2, col, skip='k'); box(2 * w + 0.06, 0.040, proud + 0.052, x, y1 - 0.040, (proud + 0.052) / 2, col, skip='k')
    v = [(x + sx * (w + e), y, z) for y, e, z in ((y0 + 0.028, 0, proud), (y1 - 0.09, 0.004, proud + 0.008), (y1 - 0.040, 0.026, proud + 0.046)) for sx, z in ((-1, 0), (-1, z), (1, z), (1, 0))]; add(v, [(4 * j + k, 4 * j + k + 1, 4 * j + k + 5, 4 * j + k + 4) for j in (0, 1) for k in range(3)], col, keep=True)
    for row, (low, high, out) in enumerate(((y0 + 0.028, h * 0.40, 0.030), (y0 + h * 0.34, h * 0.42, 0.044))):
        for k in range(3 if row == 0 else 2):
            lx = x + (k - (1 if row == 0 else 0.5)) * 0.112; s = 0.050; z = proud - 0.004
            add([(lx - s, low, z), (lx + s, low, z), (lx + s * 0.9, low + high * 0.72, z + out * 0.55), (lx, low + high, z + out), (lx - s * 0.9, low + high * 0.72, z + out * 0.55), (lx, low + high * 0.1, z + out * 0.62), (lx, low + high * 0.90, z + 0.004)], [(0, 5, 4), (5, 1, 2), (5, 2, 3), (4, 5, 3), (1, 6, 2), (2, 6, 3), (3, 6, 4), (4, 6, 0)], col, keep=True)


def first_floor():
    """From the underside of the balconies to the ledge under the arches."""
    r = random.Random(1402); a, b = RECESS; y0, y1 = FLOOR_ONE, BEAM[0]; doors = [(x - 0.55 - a, -0.001, x + 0.55 - a, 2.12) for x in ARCHES[1:]]; low = SLAB_FOOT + 0.02; nx = ARCHES[0]
    panel((-HALF_FRONT, low, 0), (1, 0, 0), (0, 1, 0), 2 * HALF_FRONT, BAND[1] + 0.06 - low, 'ochreFront', [(a + HALF_FRONT, y0 - low, b + HALF_FRONT, BEAM[1] - low - 0.02), (nx - 0.5 + HALF_FRONT, y0 - low, nx + 0.5 + HALF_FRONT, y0 + 2.10 - low)])
    # The wide bay: its pale wall lies back, and the balcony's floor goes on up to it.
    panel((a, y0, -RECESS_DEEP), (1, 0, 0), (0, 1, 0), b - a, y1 - y0, 'lime', doors); panel((a, y0, 0), (0, 0, -1), (0, 1, 0), RECESS_DEEP, y1 - y0, 'lime'); panel((b, y0, -RECESS_DEEP), (0, 0, 1), (0, 1, 0), RECESS_DEEP, y1 - y0, 'lime'); panel((a, y0, 0), (1, 0, 0), (0, 0, -1), b - a, RECESS_DEEP + 0.05, 'cement'); wide_doors()
    h = BEAM[1] - BEAM[0]; box(b - a, h, RECESS_DEEP + 0.10, (a + b) / 2, BEAM[0], (0.10 - RECESS_DEEP) / 2, 'lime', skip='k'); moulding(a, b, [(0.10, BEAM[1] - 0.045), (0.125, BEAM[1] - 0.035), (0.125, BEAM[1] - 0.005), (0.10, BEAM[1])], 'limeGrey')
    for x, s in ((a, 1), (b, -1)):
        curve = [(0.24, 0), (0.235, -0.030), (0.185, -0.036), (0.120, -0.060), (0.080, -0.105), (0.066, -0.165), (0.078, -0.200), (0.070, -0.235), (0.035, -0.250), (0, -0.225)]
        with at(x, BEAM[0], 0.085, s=(s, 1, 1)): prism([(0, 0), *reversed(curve)], 0.11, col='lime')
    # The narrow bay: a brown frame, blue leaves, both shut.
    with at(nx, y0, 0):
        reveal(-0.5, 0.5, 0, 2.10, 0.14, 'ochreFront', 'cement'); [box(0.07, 2.10, 0.07, s * 0.465, 0, -0.10, 'wood', skip='kb') for s in (-1, 1)]; box(0.86, 0.07, 0.07, 0, 2.03, -0.10, 'wood', skip='klr')
        with weight(0): panel((-0.53, -0.03, -0.130), (1, 0, 0), (0, 1, 0), 1.06, 2.16, 'black')
        for s in (-1, 1):
            with at(s * 0.43, 0.012, -0.095, s=(-s, 1, 1)): panelled(0.427, 2.015)
        moulding(-0.62, 0.62, [(0, 2.15), (0.03, 2.16), (0.075, 2.21), (0.075, 2.235), (0, 2.26)], 'limeGrey')
    for x0, x1, deep in (LONG, SHORT): balcony(x0, x1, deep)
    x0, x1, d = LONG; e = 0.03
    with at(0, FLOOR_ONE, 0): railing([(x0 + e, 0.0), (x0 + e, d - e), (x1 - e, d - e), (x1 - e, 0.0)], RAIL, [d - e + q for q in (0.62, 1.86, 3.08, 4.32)]); posts([(x0 + e, d - e), (x1 - e, d - e), ((x0 + x1) / 2, d - e)], RAIL)
    x0, x1, d = SHORT
    with at(0, FLOOR_ONE, 0): railing([(x0 + e, 0.0), (x0 + e, d - e), (x1 - e, d - e), (x1 - e, 0.0)], RAIL, [d - e + 0.67]); posts([(x0 + e, d - e), (x1 - e, d - e)], RAIL)
    with weight(0.45): under(1.75, 0.34, 3.2, 0.66, 'cementDark', r); under(2.55, 0.24, 1.7, 0.42, 'dust', r, 2); under(-2.95, 0.24, 0.9, 0.38, 'cementDark', r)
    # Where the plaster has come down one sees the iron in the slab, and it rusts.
    under(-1.02, 0.44, 0.62, 0.44, 'cementPale', r, rough=0.3); [box(0.52, 0.006, 0.009, -1.02 + 0.03 * k, SLAB_FOOT - 0.010, 0.36 + 0.15 * k, 'rust', ry=1.5 * k) for k in (0, 1)]
    # The band with its four rosettes, and the ledge on blocks.
    for q0, q1 in ((-HALF_FRONT + 0.375, PILASTERS[1] - HALF_PILASTER), RECESS): box(q1 - q0, BAND[1] - BAND[0] + 0.01, 0.02, (q0 + q1) / 2, BAND[0], 0.01, 'greyPlaster', skip='klr')
    y = sum(BAND) / 2; mids = (-0.55, 0.90, 2.35); rosette(nx, y, 0.92); [garland(nx + s * 0.20, nx + s * 0.52, y + 0.07) for s in (-1, 1)]
    for x in mids: rosette(x, y); [garland(x + s * 0.215, x + s * 0.62, y + 0.08) for s in (-1, 1)]
    for x in PILASTERS: col = 'cement' if x == PILASTERS[1] else 'ochreFront'; shaft(x, HALF_PILASTER, low, BAND[1] - 0.24, PROUD, col); capital(x, BAND[1] - 0.25, BAND[1], col)
    moulding(-HALF_FRONT, HALF_FRONT, [(0, BAND[1]), (0.075, BAND[1] + 0.004), (0.085, BAND[1] + 0.030), (0, BAND[1] + 0.045)], 'limeGrey')
    for k in range(18):
        if k not in (6, 13): box(0.16, 0.14, 0.14, -3.57 + 0.42 * k, LEDGE - 0.135, 0.07, 'limeGrey', skip='kt')
    # Wear: the pilaster between the bays was mended from top to bottom, and some of the paint has held on it; the paint fades, and rain runs down from every ledge.
    left, mid, right = [(x - HALF_PILASTER + 0.013, x + HALF_PILASTER - 0.013, FLOOR_ONE, BAND[1] - 0.255, PROUD) for x in PILASTERS]; narrow = [(left[1] + 0.001, mid[0] - 0.001, FLOOR_ONE, BAND[0], 0)]
    for y, h in ((4.25, 0.55), (5.05, 0.70), (5.95, 0.42)): on_wall(soft(PILASTERS[1] + r.uniform(-0.12, 0.12), y, 0.26, h, r, 20, 0.3), 'ochreFront', [mid])
    on_wall(soft(PILASTERS[0], 4.7, 0.5, 1.8, r), 'wallStair', [left]); on_wall(soft(PILASTERS[2] + 0.05, 4.9, 0.42, 2.3, r), 'wallStair', [right])
    for x0, x1, y0, y1, z, long in ((*left, 1.5), (*mid, 0.7), (*right, 1.1)): m = (x0 + x1) / 2; fringe(x0, x1, y1, 0.32, z, r, 'greyPlaster', ((m - 0.07, long, 0.10), (m + 0.09, long * 0.55, 0.06)))
    on_wall(soft(-3.42, 4.9, 0.22, 2.2, r, 22), 'wallStair', narrow); on_wall(soft(-2.18, 4.8, 0.20, 2.0, r, 22), 'wallStair', narrow)
    a, b = RECESS; fringe(a, b, BEAM[0], 0.10, -RECESS_DEEP, r, 'limeGrey', ((-1.42, 0.6, 0.08), (0.10, 0.45, 0.07), (3.25, 0.8, 0.09)))
    fringe(a, b, BEAM[1] - 0.05, 0.05, 0.10, r, 'limeGrey', ((-0.9, 0.13, 0.10), (0.42, 0.12, 0.08), (2.2, 0.14, 0.12)))
    fringe(a, b, BAND[1], 0.07, 0.02, r, 'dust', ((-1.55, 0.36, 0.07), (0.18, 0.28, 0.06), (1.62, 0.34, 0.07), (3.30, 0.38, 0.09)), 1); fringe(narrow[0][0], narrow[0][1], BAND[1], 0.08, 0.02, r, 'dust', ((-3.38, 0.38, 0.07),), 1)


# ---- the washing on the rail ----------------------------------------------------------------------------------------------

def hung(name, x, wide, out, back, col, seed, shape=lambda u, y: (u - 0.5, 0.0), nx=6, rows=5, fold=0.050, edge=None, more=None):
    """A piece of washing thrown over the top bar: so much of it hangs on the street's side, so much on the other. It is a part of its own whose pivot lies on the bar. shape: where a thread runs, as part of the width, and how much higher the hem is there. edge: the colour of a stripe woven into it, one field wide, so that it bends as the cloth does."""
    r = random.Random(seed); a, b, c = (r.uniform(0, 6.283) for _ in range(3)); k0 = r.uniform(1.2, 1.6); R = 0.019
    ways = [(-out * (1 - k / rows), None) for k in range(rows + 1)] + [(None, math.pi * q) for q in (0.33, 0.67)] + [(0.0, 'in'), (-back, 'in')]; ny = len(ways) - 1
    def place_(u, v, off=0.0):
        y, side = ways[round(v * ny)]; w, lift = shape(u, 0.0 if y is None or side else -y / out); wave = 0.5 + 0.30 * math.sin(k0 * 6.283 * u + a) + 0.20 * math.sin(k0 * 10.7 * u + b)
        if y is None: return (w * wide, (R + off) * math.sin(side), (R + off) * math.cos(side))
        far = -y / (back if side else out); hem = far * (0.030 * math.sin(u * 3.1 + c) + 0.018 * math.sin(k0 * 6.283 * u + a)); z = R + off + fold * wave * far ** 0.7 + 0.012 * far
        return (w * wide * (1 - 0.09 * far) + 0.012 * far * math.sin(9 * far + c), y + (0 if side else lift) + hem, -z if side else z)
    with part(name, x, FLOOR_ONE + RAIL, LONG[2] - 0.03), numbered(AIRY):
        cloth(place_, nx, ny, col)
        if edge: cloth(lambda u, v: place_((1 + u) / nx, v, 0.008), 1, ny, edge, gap=0.002)
        if more: more()


def shirt_sleeves(wide, out, col):
    """Two short sleeves. The shirt hangs by its waist, so they fall down from its shoulders."""
    for s in (-1, 1): cloth(lambda u, v: (s * (wide * 0.385 + 0.012 * (1 - v)) + (u - 0.5) * (0.125 + 0.015 * v), -out + 0.06 - 0.20 * (1 - v) - 0.02 * s * (u - 0.5), 0.052 + 0.014 * math.sin(3 * u + s)), 2, 1, col)


def washing():
    """A long cloth, two shirts and a towel over the rail of the long balcony. None hangs before the bulb of the tea stall."""
    neck = lambda u, far: (u - 0.5, 0.055 * far ** 6 * max(0.0, 1 - ((u - 0.5) / 0.17) ** 2))
    hung('washingD0', 2.75, 0.62, 0.82, 0.24, 'clothCream', 21, nx=7, rows=5, fold=0.065, edge='clothRed')
    hung('washingD1', 1.72, 0.50, 0.55, 0.16, 'clothRed', 22, neck, more=lambda: shirt_sleeves(0.50, 0.55, 'clothRed'), rows=4)
    hung('washingD2', 0.62, 0.85, 0.42, 0.33, 'clothCream', 23, rows=3, fold=0.045)
    hung('washingD3', -0.78, 0.46, 0.50, 0.15, 'clothBlue', 24, neck, more=lambda: shirt_sleeves(0.46, 0.50, 'clothBlue'), rows=4)


# ---- the second floor and the edge of the roof -----------------------------------------------------------------------------

def small_balcony(x, r):
    """One of the three small balconies: a slab with round corners in two steps, and its rail."""
    w, d, q = 0.68, 0.55, 0.16
    def rim_(e):
        """The way round the slab, so far within its edge."""
        turn = [(w - q + (q - e) * math.cos(a), d - q + (q - e) * math.sin(a)) for a in [math.pi / 4 * k for k in range(3)]]; return [(w - e, 0.0), *turn, *[(-a, b) for a, b in reversed(turn)], (-(w - e), 0.0)]
    with at(x, 0, 0):
        for e, y0, y1 in ((0.0, FLOOR_TWO - 0.075, FLOOR_TWO), (0.05, FLOOR_TWO - 0.13, FLOOR_TWO - 0.075)):
            with at(0, y1, 0, rx=-90): prism([(a, -b) for a, b in rim_(e)], y1 - y0, col='cement')
        with at(0, FLOOR_TWO, 0): way = rim_(0.035)[::-1]; railing(way, 0.85, low=False); posts([way[2], way[-3]], 0.85)
        with numbered(THIN), at(0.18, FLOOR_TWO - 0.13, 0.26, rx=90): flat(soft(0, 0, r.uniform(0.6, 0.85), 0.34, r, 22), 0.005, 'cementDark')


def arch_door(x, open_, z=-0.28):
    """A door in one of the arches. open_: which leaf of it stands open towards the street, -1 the left one, 1 the right one, or none. Gives back z, so that what closes the half round over it lies as deep."""
    w, h = RADIUS, SPRING - FLOOR_TWO - 0.02
    with at(x, FLOOR_TWO, 0):
        panel((-w, 0, 0), (1, 0, 0), (0, 0, -1), 2 * w, 0.32, 'cement'); [box(0.06, h, 0.06, s * (w - 0.03), 0, z - 0.02, 'doorBlue', skip='kb') for s in (-1, 1)]; box(2 * w - 0.12, 0.06, 0.06, 0, h - 0.06, z - 0.02, 'doorBlue', skip='klr'); leaf_, high = w - 0.062, h - 0.075
        with weight(0): panel((-w - 0.03, -0.03, z - 0.049), (1, 0, 0), (0, 1, 0), 2 * w + 0.06, h + 0.05, 'black')
        for s in (-1, 1):
            if s == open_:
                with numbered(AIRY), at(s * (w - 0.062), 0.012, z + 0.030, s=(-s, 1, 1)), at(ry=-84): glazed(leaf_, high, 'doorBlue', 0.62)
            else:
                with at(s * (w - 0.061), 0.012, z - 0.010, s=(-s, 1, 1)): panelled(leaf_, high, fields=((0.06, 0.40), (0.52, 0.42)))
    return z


def room_cooler():
    """An old room cooler on its feet: a frame of white iron, pads of straw behind it, turned a little on the narrow balcony. Nobody gets up there, so nobody has to meet it."""
    with numbered(AIRY), at(ARCHES[1] - 0.04, FLOOR_TWO, 0.285, ry=6):
        w, h, d, b = 0.74, 0.80, 0.40, 0.045; box(w - 0.05, h - 0.13, d - 0.05, 0, 0.09, 0, 'jute', skip='b')
        for sx in (-1, 1):
            for sz in (-1, 1): box(b, h, b, sx * (w - b) / 2, 0, sz * (d - b) / 2, 'white', skip='b')
        for y in (0.07, h - b):
            for s in (-1, 1): box(w - 2 * b, b, b * 0.8, 0, y, s * (d - b) / 2, 'white', skip='lr'); box(b * 0.8, b, d - 2 * b, s * (w - b) / 2, y, 0, 'white', skip='kf')
        for y in (0.30, 0.52): box(w - 2 * b, 0.016, 0.012, 0, y, d / 2 - 0.020, 'white', skip='lr')
        box(w - 2 * b, 0.012, d - 2 * b, 0, h - 0.020, 0, 'cementPale', skip='lrkf')


def parapet(r):
    """The low wall round the roof: three short piers that still stand whole, and between them a rim that has crumbled. One half was mended in bare cement."""
    def rim_(x0, x1, high, low):
        """The top of the wall between two piers: worn down a little everywhere, and one bite out of it."""
        n = max(5, round((x1 - x0) / 0.17)); bite = r.uniform(0.25, 0.75); return [(x0 + (x1 - x0) * k / n, high - r.uniform(0, 0.045) - (high - low) * math.exp(-((k / n - bite) * (x1 - x0) / 0.24) ** 2)) for k in range(n + 1)]
    ends = [x + s * HALF_PILASTER for x in PILASTERS for s in (-1, 1)]; middle = 1.25
    for x0, x1, high, low, col in ((ends[1], ends[2], 10.27, 10.16, 'ochreFront'), (ends[3], middle, 10.26, 10.23, 'ochreFront'), (middle, ends[4], 10.28, 9.98, 'cement')): line = rim_(x0, x1, high, low); prism([(x0, TOP_EDGE - 0.02), (x1, TOP_EDGE - 0.02), *reversed(line)], 0.20, col=col)
    for x, h in zip(PILASTERS, (10.33, 10.35, 10.30)): box(2 * HALF_PILASTER, h - TOP_EDGE, 0.24, x, TOP_EDGE - 0.01, -0.09, 'ochreFront' if x < 0 else 'cement', skip='b'); box(2 * HALF_PILASTER + 0.05, 0.055, 0.30, x, h - 0.012, -0.09, 'limeGrey')
    # A lip of plaster over each bay, on brackets.
    lip = [(0, 9.98), (0.10, 9.985), (0.16, 10.02), (0.22, 10.09), (0.255, 10.10), (0.255, 10.185), (0, 10.215)]
    for x0, x1, many in ((-3.35, -2.25, 3), (-0.35, 2.12, 5)): moulding(x0, x1, lip, 'limeGrey'); [prism([(0, 9.86), (0.05, 9.87), (0.09, 9.93), (0.19, 9.965), (0.19, 10.06), (0, 10.0)], 0.10, x0 + 0.14 + (x1 - x0 - 0.28) * k / (many - 1) - 0.05, 0, 0, 'limeGrey', ry=-90, caps='fk') for k in range(many)]
    for x, w, h in ((-2.72, 0.55, 0.10), (0.35, 0.9, 0.11), (1.55, 0.6, 0.10)): on_wall([(x - w / 2, 10.183), (x - w * 0.32, 10.183 - h * 0.6), (x - w * 0.1, 10.183 - h * 0.45), (x + w * 0.12, 10.183 - h * 0.78), (x + w * 0.4, 10.183 - h * 0.5), (x + w / 2, 10.183)], 'cementDark', [(-9, 9, 10.10, 11, 0.255)])
    for x, y, w, h in ((1.95, 9.98, 1.4, 0.34), (3.0, 9.95, 0.9, 0.28)): on_wall(soft(x, y, w, h, r, 18), 'cementDark', [(1.26, 3.5, TOP_EDGE, 9.985, 0)])
    on_wall(soft(-1.05, 9.97, 1.3, 0.40, r, 18), 'limeGrey', [(-1.72, -0.36, TOP_EDGE, 10.20, 0)])
    tuft(2.62, 9.99, -0.08, r, 0.24, 'leafMid', 5); tuft(2.50, 10.00, -0.10, r, 0.15, 'leafLight', 2)


def second_floor():
    """The four arches, and everything over them up to the sky."""
    r = random.Random(1403); base = BAND[1] + 0.06; H = HALF_FRONT; n = 14; round_ = [(RADIUS * math.cos(math.pi * k / n), RADIUS * math.sin(math.pi * k / n)) for k in range(n + 1)]; line = [(x, y + SPRING - FLOOR_TWO) for x, y in round_]
    panel((-H, base, 0), (1, 0, 0), (0, 1, 0), 2 * H, SPRING - base, 'ochreFront', [(x - RADIUS + H, FLOOR_TWO - base, x + RADIUS + H, SPRING - base) for x in ARCHES]); over_arches(-H, H, CORNICE + 0.02, 0, ARCHES, [(x, y + SPRING) for x, y in round_], SPRING, 'ochreFront')
    moulding(-H, H, [(0, LEDGE), (0.150, LEDGE), (0.150, LEDGE + 0.022), (0.172, LEDGE + 0.030), (0.172, LEDGE + 0.062), (0, LEDGE + 0.080)], 'ochreFront')
    feet = LEDGE + 0.065
    for x in ARCHES:
        lining(x, FLOOR_TWO, line, 0, -0.30, 'ochreFront'); z = arch_door(x, {ARCHES[0]: 1, ARCHES[3]: -1}.get(x)); tube([(x + a * (1 + 0.105 / RADIUS), SPRING + b * (1 + 0.105 / RADIUS), 0.010) for a, b in round_], 0.024, 'limeGrey', 3, ends=False, smooth=False)
        rest = [(a * 1.02, SPRING - 0.021 + (0.021 + b * 1.02 if b > 1e-6 else 0)) for a, b in round_]; torn = [(x + a, b) for a, b in rest]
        if x == ARCHES[3]:          # here the plaster has come off the bricks, along one side of the arch
            flat(torn, z - 0.014, 'brickRaw'); torn = [torn[0]] + [(x + a * k, SPRING + b * k) for (a, b), k in zip(round_[1:9], (0.70, 0.74, 0.60, 0.72, 0.66, 0.78, 0.84, 0.97))] + torn[9:]; prism(torn, 0.013, 0, 0, z, 'greyPlaster', caps='f')
        else: flat(torn, z, 'greyPlaster')
        prism([(x - 0.075, RADIUS + SPRING - 0.012), (x + 0.075, RADIUS + SPRING - 0.012), (x + 0.115, RADIUS + SPRING + 0.150), (x - 0.115, RADIUS + SPRING + 0.150)], 0.075, 0, 0, 0.072, 'limeGrey', caps='f'); box(0.27, 0.030, 0.095, x, RADIUS + SPRING + 0.135, 0.0475, 'limeGrey', skip='k')
    # Flat half columns beside every arch, two on each pier, and on them the stones the arches spring from.
    for a, b, two in ((ARCHES[0] - RADIUS - 0.14, ARCHES[0] - RADIUS, 0), (ARCHES[0] + RADIUS, ARCHES[0] + RADIUS + 0.14, 0), (ARCHES[1] - RADIUS - 0.18, ARCHES[1] - RADIUS, 0), (ARCHES[1] + RADIUS, ARCHES[2] - RADIUS, 1), (ARCHES[2] + RADIUS, ARCHES[3] - RADIUS, 1), (ARCHES[3] + RADIUS, ARCHES[3] + RADIUS + 0.18, 0)):
        col = 'cement' if a == ARCHES[1] - RADIUS - 0.18 else 'ochreFront'
        for x in ((a + 0.095, b - 0.095) if two else ((a + b) / 2,)):
            w = 0.085 if two else (b - a) / 2 - 0.005; shaft(x, w, feet, SPRING - 0.13, 0.055, col, 0.030)
        moulding(a + 0.001, b - 0.001, [(0, SPRING - 0.145), (0.062, SPRING - 0.140), (0.062, SPRING - 0.105), (0.078, SPRING - 0.060), (0.100, SPRING - 0.045), (0.100, SPRING - 0.004), (0, SPRING - 0.002)], col)
    for x in PILASTERS: col = 'cement' if x == PILASTERS[1] else 'ochreFront'; shaft(x, HALF_PILASTER, feet, DENTILS - 0.27, PROUD, col); capital(x, DENTILS - 0.275, DENTILS - 0.025, col)
    for x in ARCHES[1:]: small_balcony(x, r)
    with at(ARCHES[0], FLOOR_TWO, 0): railing([(-RADIUS, -0.045), (RADIUS, -0.045)], 0.85, low=False)
    room_cooler()
    moulding(-H, H, [(0, DENTILS - 0.028), (0.080, DENTILS - 0.024), (0.080, DENTILS - 0.004), (0, DENTILS - 0.002)], 'limeGrey')
    for k in range(37): box(0.10, 0.105, 0.085, -3.78 + 0.21 * k, DENTILS, 0.0425, 'ochreFront', skip='kt')
    moulding(-H, H, [(0, CORNICE), (0.125, CORNICE), (0.135, CORNICE + 0.030), (0.180, CORNICE + 0.055), (0.225, CORNICE + 0.062), (0.225, TOP_EDGE - 0.012), (0, TOP_EDGE)], 'limeGrey'); parapet(r)
    # Wear. The large grey place takes in the pilaster between the narrow bay and the others, and one side of an arch.
    end = DENTILS - 0.029; a, b, c, d, e = PILASTERS[0] + HALF_PILASTER, PILASTERS[1] - HALF_PILASTER, PILASTERS[1] + HALF_PILASTER, ARCHES[1] - RADIUS - 0.182, PILASTERS[2] - HALF_PILASTER; between = lambda x0, x1: [(x0, x1, SPRING, end, 0)]
    for x, y, w, h in ((0.55, 9.35, 1.5, 0.75), (2.05, 9.42, 1.1, 0.5)): on_wall(beside_arches(soft(x, y, w, h, r, 40)), 'wallStair', between(c, e))
    big = soft(-1.74, 8.70, 1.75, 1.95, r, 40, 0.16)
    for piece in ((ARCHES[0], b, SPRING, end, 0), (ARCHES[0] + RADIUS + 0.142, b, feet, SPRING, 0), (c, ARCHES[1], SPRING, end, 0), (c, d, feet, SPRING, 0)): on_wall(beside_arches(clipped(big, *piece[:4])), 'cement', [piece])
    on_wall(beside_arches(soft(3.22, 9.24, 0.52, 0.52, r, 30)), 'cement', between(ARCHES[3], e))
    fringe(c, e, end, 0.09, 0, r, 'greyPlaster', ((0.12, 0.42, 0.07), (1.72, 0.36, 0.06), (3.40, 0.62, 0.08), (-1.35, 0.30, 0.08))); fringe(a, b, end, 0.09, 0, r, 'greyPlaster', ((-3.46, 0.5, 0.06), (-2.12, 0.4, 0.06)))
    for x, long in ((PILASTERS[0], 1.8), (PILASTERS[2], 1.2)): x0, x1 = x - HALF_PILASTER, x + HALF_PILASTER; on_wall(soft(x + 0.05, 7.9, 0.4, 1.5, r), 'wallStair', [(x0 + 0.013, x1 - 0.013, feet, 9.2, PROUD)]); fringe(x0 + 0.013, x1 - 0.013, DENTILS - 0.28, 0.30, PROUD, r, 'greyPlaster', ((x - 0.06, long, 0.10), (x + 0.10, long * 0.5, 0.06)))
    fringe(-H + 0.05, H - 0.05, TOP_EDGE - 0.013, 0.036, 0.225, r, 'dust', layer=1); fringe(-H + 0.05, H - 0.05, LEDGE + 0.061, 0.034, 0.172, r, 'greyPlaster', layer=1)


def build():
    with front('D'):
        with part('acrossD', moves=False), weight(FACADE): ground_floor()
        with part('acrossDUpper', moves=False), weight(LOFTY): second_floor()
    # The washing hangs in this part, and the page takes a still part to stand at the world's own zero: opened inside the front's frame, its cloths would hang in the air before Cassie's own house.
    with part('acrossDBalcony', moves=False), front('D'), weight(LOFTY): first_floor(); washing()
