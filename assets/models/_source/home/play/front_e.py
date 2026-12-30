# ABOUTME: House E across the road, the plainest one: rough grey cement between flat piers, wide low windows quite filled with wine red shutters under sloping hoods, a narrow balcony, and three brick stubs on the roof for a storey nobody has built.
# ABOUTME: On the ground the widest doorstep of the street before an old door with a barred light over it, a narrow shut shop, and a bare wall with words that forbid posters and posters round them.
from pieces import *


def here(x): return inside('E', x)


# Everything is in the front's own frame: x to the right as one stands before it, y up from the strip, z out to the street.
HALF_ = (PLOTS['E'][1] - PLOTS['E'][0]) / 2
LEFT, RIGHT = -3.325, 3.205                  # the bands end here: beside them the drain pipes go up in the joints to the next houses
DOOR, SHOP = (here(13.5), here(11.9)), (here(11.05), here(9.75))
SOLE, DOOR_TOP, SHOP_HIGH, SILL = 0.34, 2.78, 2.30, 0.12          # the top of the doorstep, the top of the light over the door, the top of the shop's opening, the sill its shutter stands on
STEP_WIDE, STEP_DEEP = 3.0, 0.75
WORDS = (here(15.15), 1.75, 1.55, 0.36)      # NO POSTERS: middle, foot, how wide, how high
FIRST, SECOND, ROOF = (3.62, 3.80), (6.43, 6.55), (9.10, 9.22, 9.42)          # the bands between the storeys; the edge slab of the roof and the low wall behind it
PIER_OUT, BAND_OUT, HOOD_OUT, BACK = 0.10, 0.15, 0.42, -0.13     # the depths this house is made of: its piers, its bands, its hoods, how far its windows lie back
LOW_WINDOWS, LOW_SIZE = (-1.65, 1.65), (2.00, 1.40, 4.30)        # middles; how wide, how high, how high their foot
TOP_WINDOWS, TOP_SIZE = (-1.85, 1.85), (1.70, 1.30, 7.20)
BAYS = ((-3.00, -0.18), (0.18, 3.02))        # the wall between two piers, from and to
BALCONY = (1.50, 0.60, 0.90)                 # half as wide as it is, how deep, how high its rail
HIGH_DOOR = (0.95, 2.05)                     # the door behind it: how wide, how high
CABLE = 3.43                                 # how high the hooks of the cable are
# How sharp the light is: on the doorstep and the door, on the wall of the ground floor, and above that, where nobody gets.
NEAR, GROUND_WALL, LOFTY = 0.95, 0.54, 0.28


# ---- a few shapes this house is made of ------------------------------------------------------------------------------------

def ledge(x0, x1, line, col, under=None):
    """What runs along the wall with the same outline from one end to the other. line: the outline as (out, up), from its lowest place at the wall round to its highest; under: another colour for its first stretch, the side that looks down."""
    n = len(line); v = [(x, y, z) for x in (x0, x1) for z, y in line]; f = [(k, k + n, k + n + 1, k + 1) for k in range(n - 1)]; add(v, f[:1], under or col, keep=True); add(v, f[1:] + [tuple(range(n)), tuple(2 * n - 1 - k for k in range(n))], col, keep=True)


def shaft(x0, x1, y0, y1, out, col, cut=0.014):
    """A flat pier: an upright strip that stands out of the wall, its two edges cut."""
    way = ((x0, 0), (x0, out - cut), (x0 + cut, out), (x1 - cut, out), (x1, out - cut), (x1, 0)); add([(x, y, z) for y in (y0, y1) for x, z in way], [(k, k + 1, k + 7, k + 6) for k in range(5)], col, keep=True)


def broken(x0, x1, r, n=7, rough=0.06):
    """The line along which cement has broken off, from left to right, about 0."""
    a = r.uniform(0, 6.283); return [(x0 + (x1 - x0) * k / n, rough * math.sin(k * 1.1 + a) + r.uniform(-rough, rough) * 0.5) for k in range(n + 1)]


def bare_pier(x0, x1, y0, y1, gone, r):
    """The pier at the right corner, whose cement has fallen between two heights: the bricks inside it, and the broken edges above and below."""
    low, high = gone; out = PIER_OUT; box(x1 - x0 - 0.030, high - low + 0.4, out - 0.016, (x0 + x1) / 2, low - 0.2, (out - 0.016) / 2, 'brickRaw', skip='ktb')
    shaft(x0, x1, y0, low - 0.2, out, 'cementPale'); shaft(x0, x1, high + 0.2, y1, out, 'cementPale')
    prism([(x0, low - 0.2), (x1, low - 0.2), *[(x, low + y) for x, y in reversed(broken(x0, x1, r))]], out, z=out, col='cementPale', caps='f'); prism([(x1, high + 0.2), (x0, high + 0.2), *[(x, high + y) for x, y in broken(x0, x1, r)]], out, z=out, col='cementPale', caps='f')


def bricks_show(x, y, w, h, wall, r, col, deep=0.015, n=24):
    """A place low on the wall where the cement has fallen: its broken edge as thick as a finger, the bricks behind it. wall: the stretch of wall round it (from x, from y, to x, to y), which is drawn with it in one piece. A smaller piece would show as a square, because it is lit by itself."""
    x0, y0, x1, y1 = wall; a_, b_ = r.uniform(0, 6.283), r.uniform(0, 6.283); hole, rim_ = [], []; ways = sorted([2 * math.pi * k / n for k in range(n)] + [math.atan2(b - y, a - x) % (2 * math.pi) for a in (x0, x1) for b in (y0, y1)]); n = len(ways)
    for a in ways: c, s = math.cos(a), math.sin(a); e = min((x1 - x if c > 0 else x - x0) / max(abs(c), 1e-9), (y1 - y if s > 0 else y - y0) / max(abs(s), 1e-9)); q = (abs(c) ** 3 + abs(s) ** 3) ** (-1 / 3) * (0.74 + 0.07 * math.sin(2 * a + a_) + 0.06 * math.sin(3 * a + b_)) * r.uniform(0.90, 1.03); hole.append((x + c * e, y + s * e)); rim_.append((x + w / 2 * q * c, y + h / 2 * q * s))
    add([(a, b, z) for line, z in ((hole, 0), (rim_, 0), (rim_, -deep)) for a, b in line], [(n * j + k, n * j + (k + 1) % n, n * j + n + (k + 1) % n, n * j + n + k) for j in (0, 1) for k in range(n)], col, keep=True); panel((x - w / 2, y - h / 2, -deep), (1, 0, 0), (0, 1, 0), w, h, 'brickRaw')


def drips(x0, x1, top, r, deep=0.10):
    """What rain has left under an edge: a dark band whose lower rim swings slowly."""
    n = max(4, round((x1 - x0) / 0.16)); a, b = r.uniform(0, 6.283), r.uniform(0, 6.283); lower = lambda x: top - deep * (0.62 + 0.26 * math.sin(2.3 * x + a) + 0.12 * math.sin(5.9 * x + b))
    with numbered(THIN): flat([(x0, top), *[(x, lower(x)) for x in [x0 + (x1 - x0) * k / n for k in range(n + 1)]], (x1, top)], 0.004, 'cementDark')


def hood(x0, x1, wall):
    """A slab of cement that slopes down before a window from pier to pier and throws rain and sun off it, with a small lip at its edge and a cheek at both ends that carries it. It is so steep that nobody lies on it."""
    y = wall - 0.30; h = HOOD_OUT
    with numbered(SLICK):
        ledge(x0 - 0.010, x1 + 0.010, [(0, wall - 0.125), (h - 0.050, y - 0.080), (h - 0.050, y - 0.115), (h, y - 0.115), (h, y), (0, wall)], 'cement', 'cementDark')
        for x in (x0 + 0.11, x1 - 0.02): prism([(0, wall - 0.13), (h - 0.06, y - 0.075), (0.10, y - 0.42), (0, y - 0.50)], 0.09, x, 0, 0, 'cementPale', ry=-90)


def field(w, h, x, y, z, col, out=0.011, slope=0.020):
    """The raised field of a leaf: its four sides lean, and that is what one sees of it."""
    v = [(x + sx * (w / 2 - i), y + h / 2 + sy * (h / 2 - i), q) for i, q in ((0, z), (slope, z + out)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; add(v, [(4, 5, 6, 7)] + [(k, (k + 1) % 4, 4 + (k + 1) % 4, 4 + k) for k in range(4)], col, keep=True)


def leaf(w, h, fields, open_=False):
    """A shutter of boards upstairs, hung at its left edge, its face at z 0. fields: how many raised fields it has; round each runs a groove in which the paint has stayed dark. open_: its back is seen as well."""
    box(w, h, 0.030, w / 2, 0, -0.015, 'wine', skip='' if open_ else 'k'); edge, step = 0.055, (h - 0.055) / fields
    for k in range(fields): y = edge + k * step; panel((edge - 0.007, y - 0.007, 0.004), (1, 0, 0), (0, 1, 0), w - 2 * edge + 0.014, step - edge + 0.014, 'woodDark'); field(w - 2 * edge, step - edge, w / 2, y, 0.007, 'wine')


def door_leaf(w, h):
    """One leaf of the old door, hung at its left edge, its boards at z 0: a frame of thick wood, three fields in it, a row of nails along its foot and a pull ring on the side where the other leaf begins."""
    bar, deep = 0.095, 0.030; rows = ((0.0, 0.150), (0.700, 0.095), (1.300, 0.095), (h - 0.100, 0.100)); panel((0, 0, 0), (1, 0, 0), (0, 1, 0), w, h, 'woodDark')
    for x in (bar / 2, w - bar / 2): box(bar, h, deep, x, 0, deep / 2, 'wood', c=0.007, skip='kb')
    for y, high in rows: box(w - 2 * bar + 0.004, high, deep - 0.004, w / 2, y, (deep - 0.004) / 2, 'wood', c=0.007, skip='klr')
    for (y, high), (y1, _) in zip(rows, rows[1:]): field(w - 2 * bar - 0.030, y1 - y - high - 0.030, w / 2, y + high + 0.015, 0.0045, 'wood', 0.016, 0.034)
    with numbered(SLICK):
        for k in range(5): lathe([(0.015, 0), (0.011, 0.008), (0, 0.011)], bar + (k + 0.5) * (w - 2 * bar) / 5, 0.075, deep - 0.004, 'metalDark', 6, rx=90, smooth=False)
        with at(w - bar / 2, 0.98, deep): cyl(0.031, 0.006, 0, 0, 0, 'rust', 14, rx=90, caps='t'); tube([(0.041 * math.cos(a), -0.035 + 0.041 * math.sin(a), 0.012) for a in [2 * math.pi * k / 16 for k in range(16)]], 0.0055, 'metalDark', 5, closed=True)


def rod(x, y0, y1, z, r=0.007, col='metalDark'): tube([(x, y0, z), (x, y1, z)], r, col, 4, ends=False, smooth=False)


# ---- the ground floor ----------------------------------------------------------------------------------------------------

def ground_wall():
    """Rough cement that nobody has ever painted, damp at its foot, gone from the corner beside the drain pipe, with a smoother frame round the door."""
    r = random.Random(91); top = FIRST[0]; w = 2 * HALF_; gone = (-3.10, 0.52, 0.60, 0.72); d, s = DOOR, SHOP; m = (d[0] + d[1]) / 2; rim_ = 0.11; beside, day = d[0] - rim_ / 2, 3.04          # the wall left of the door is a piece of its own: it ends behind the frame and at the line of a day's work
    with weight(GROUND_WALL):
        holes = [(d[0], SOLE - 0.004, d[1], DOOR_TOP), (s[0], 0, s[1], SHOP_HIGH), (-HALF_, 0, beside, day)]
        panel((-HALF_, 0, 0), (1, 0, 0), (0, 1, 0), w, top, 'cement', [(a + HALF_, b, c + HALF_, e) for a, b, c, e in holes]); bricks_show(*gone, (-HALF_, 0, beside, day), r, 'cement')
        # Round the door the cement is smoother and stands out by two fingers.
        for q in (-1, 1): x = m + q * ((d[1] - d[0]) / 2 + rim_ / 2); shaft(x - rim_ / 2, x + rim_ / 2, SOLE - 0.01, DOOR_TOP, 0.022, 'cementPale', 0.007)
        ledge(d[0] - rim_ - 0.03, d[1] + rim_ + 0.03, [(0, DOOR_TOP), (0.034, DOOR_TOP), (0.034, DOOR_TOP + 0.115), (0.022, DOOR_TOP + 0.130), (0, DOOR_TOP + 0.130)], 'cementPale', 'cementDark')
        # Damp comes up out of the ground, higher where the street's water splashes against it.
        for a, b, high in ((-HALF_ + 0.02, -STEP_WIDE / 2 - 0.02, 0.11), (STEP_WIDE / 2 + 0.02, s[0], 0.15), (s[1], HALF_, 0.14)):
            n = max(3, round((b - a) / 0.10)); q = r.uniform(0, 6.283); up = lambda x: high + 0.016 * math.sin(x * 4.1 + q) + 0.007 * math.sin(x * 11.3 + q) + 0.05 * min(1, max(0, (x - gone[0] - 0.22) / 0.9)) * (x < 0)
            with numbered(THIN): flat([(a, 0), (b, 0), *[(b + (a - b) * k / n, up(b + (a - b) * k / n)) for k in range(n + 1)]], 0.004, 'cementDark')
        drips(LEFT, HALF_, top, r, 0.14)
        # The line at which the mason stopped for the day, pressed into the wet cement.
        with numbered(THIN):
            for a, b in ((-HALF_, d[0] - rim_ - 0.06), (d[1] + rim_ + 0.06, HALF_)): panel((a, day - 0.0035, 0.0078), (1, 0, 0), (0, 1, 0), b - a, 0.007, 'cementDark')


def doorstep_and_door():
    """The step the neighbours sit on in the evening, two old leaves with a ring each, and over them a light behind iron bars."""
    r = random.Random(92); m, w = (DOOR[0] + DOOR[1]) / 2, DOOR[1] - DOOR[0]; high = 2.04; deep = 0.12; up = DOOR_TOP - SOLE; f = 0.07
    with at(m, 0, 0), weight(NEAR):
        thick, over, n = 0.055, 0.030, 3; s = (STEP_WIDE + 2 * over) / n; box(STEP_WIDE, SOLE - thick + 0.014, STEP_DEEP, 0, -0.014, STEP_DEEP / 2, 'brickOld', c=0.010, skip='kbt')
        with weight(FAR_OFF): panel((-STEP_WIDE / 2 - over + 0.012, SOLE - thick, 0), (1, 0, 0), (0, 0, 1), STEP_WIDE + 2 * over - 0.024, STEP_DEEP + over - 0.012, 'cementDark')          # of this one sees a strip as wide as the slabs stand over
        for k in range(n): box(s - 0.006, thick - 0.002 * (k == 2), STEP_DEEP + over - 0.006 * (k == 1), (k - 1) * s, SOLE - thick, (STEP_DEEP + over - 0.006 * (k == 1)) / 2, 'stone', c=0.014, skip='kb')
        box(1.80, 0.195, 0.34, -0.02, -0.025, STEP_DEEP + 0.13, 'stone', c=0.022, skip='bk', ry=0.6)
        with at(0.70, 0, 0.35): nap(SOLE)
        with at(0, SOLE, 0):
            with weight(GROUND_WALL): reveal(-w / 2, w / 2, -0.004, up, deep + 0.06, 'cementPale', 'stone')
            with weight(FAR_OFF): panel((-w / 2, 0, -deep - 0.045), (1, 0, 0), (0, 1, 0), w, high, 'black')
            wide = (w - 2 * f) / 2 - 0.006
            for s in (-1, 1):
                box(f, high, 0.080, s * (w - f) / 2, 0, -deep + 0.020, 'woodDark', c=0.006, skip='bt')
                with at(s * (w / 2 - f - 0.003), 0.012, -deep, s=(-s, 1, 1)): door_leaf(wide, high - 0.090)
            box(w - 2 * f, 0.075, 0.085, 0, high - 0.075, -deep + 0.020, 'woodDark', c=0.006, skip='lr'); box(w - 2 * f, 0.030, 0.100, 0, -0.020, -deep + 0.030, 'woodDark', c=0.006, skip='lrb')
            # The light over the door: a warm pane, before it a grille of iron.
            for s in (-1, 1): box(f, up - high, 0.075, s * (w - f) / 2, high, -deep + 0.020, 'woodDark', c=0.006, skip='bt')
            box(w - 2 * f, 0.06, 0.080, 0, up - 0.060, -deep + 0.020, 'woodDark', c=0.006, skip='lr'); panel((-w / 2 + f, high, -deep - 0.02), (1, 0, 0), (0, 1, 0), w - 2 * f, up - high - 0.03, 'shade', glow=2)
            with numbered(SLICK): [rod(-w / 2 + f + (k + 0.5) * (w - 2 * f) / 11, high, up - 0.05, -deep + 0.030, 0.0085) for k in range(11)]; box(w - 2 * f, 0.016, 0.008, 0, high + 0.155, -deep + 0.040, 'metalDark', skip='lrk')
    with weight(NEAR), at(-1.45, 2.50, 0): wall_bulb(7)
    for x, z, high_ in ((-1.57, 0.05, 0.13), (1.56, 0.20, 0.10), (1.02, 1.07, 0.09)): tuft(x, 0, z, r, high_)


def shop():
    """A shop so narrow that one man fills it. It is shut: a brown shutter on a sill of cement."""
    x0, x1 = SHOP; m, w = (x0 + x1) / 2, x1 - x0; h = SHOP_HIGH - SILL; p = h / round(h / 0.077)
    with at(m, 0, 0):
        with weight(GROUND_WALL):
            reveal(-w / 2, w / 2, SILL - 0.03, SHOP_HIGH, 0.12, 'cement'); box(w, SILL, 0.16, 0, 0, -0.08, 'cementPale', c=0.014, skip='kb')
            ledge(-w / 2 - 0.15, w / 2 + 0.15, [(0, SHOP_HIGH), (0.030, SHOP_HIGH), (0.030, SHOP_HIGH + 0.20), (0.015, SHOP_HIGH + 0.215), (0, SHOP_HIGH + 0.215)], 'cementPale', 'cementDark')
        with weight(GROUND_WALL), at(0, SILL, 0): shut_shop(w - 0.012, h, 'farBrick')          # its rails keep clear of the wall, or they would be lit as dark as the side that lies on it
        with weight(0), at(0, SILL, -0.10):
            panel((-w / 2, 0, -0.018), (1, 0, 0), (0, 1, 0), w, h, 'black')          # nobody looks through a slit into nothing
            panel((-w / 2 + 0.045, h - 0.05, 0.016), (1, 0, 0), (0, 1, 0), w - 0.09, 0.05, 'black')          # the slit it goes up into
            with weight(GROUND_WALL), numbered(THIN):
                # The hollow between two slats is too narrow for the light to find, so it has the colour of what gathers in it. The street's dust lies on the lowest slats.
                for k in range(1, round(h / p)): panel((0.035 - w / 2, k * p - 0.006, 0.0065), (1, 0, 0), (0, 1, 0), w - 0.07, 0.012, 'woodDark')
                for k in range(1, 4): panel((0.045 - w / 2, (k + 0.18) * p, 0.0160), (1, 0, 0), (0, 1, 0), w - 0.09, 0.58 * p, 'dust')


def bare_wall():
    """The wall on which nobody may paste anything, and what has been pasted on it."""
    x, y, wide, high = WORDS
    # Four strokes of a broad brush with thin whitewash, one under the other, so that the words can be read: each ends round, where the brush was lifted.
    left, right = ([x + s * (wide / 2 + q) for q in ways_]  for s, ways_ in ((-1, (0.05, 0.13, 0.03, 0.09)), (1, (0.12, 0.02, 0.15, 0.06)))); low, step = y - 0.09, (high + 0.17) / 4; ends = lambda xs, s: [(q + s * e, low + (k + t_) * step) for k, q in enumerate(xs) for t_, e in ((0.04, -0.050), (0.14, -0.014), (0.36, 0), (0.66, -0.002), (0.86, -0.018), (0.96, -0.050))]
    with weight(GROUND_WALL), numbered(THIN): flat([*ends(right, 1), *reversed(ends(left, -1))], 0.0040, 'cementPale')
    word('NO POSTERS', high, x, y, 0.0080, 'blue', wide)


def strip(u0, u1, w, h, long, curl_, foot=0.0):
    """The way of a piece of paper pasted at its upper edge: from u0 to u1 of the sheet's width, so long, its foot bent off the wall by curl_ and cut at a slant by foot."""
    return lambda u, v: ((u0 + (u1 - u0) * u - 0.5) * w, h - long + long * v + foot * (u - 0.5) * (1 - v), 0.0078 + curl_ * (1 - v) ** 3)


def paper():
    """Four sheets of cheap paper: one with two kites in the sky, still whole but for a corner that has come off, one torn into strips from below, one that says something, and the upper rim of one that is gone."""
    with weight(0.8), numbered(LINE):
        with at(-2.95, 0.98, 0, rz=1.5):
            w, h = 0.42, 0.594; cloth(lambda u, v: ((u - 0.5) * w, h * v, 0.0078 + 0.030 * max(0, 1 - 3 * u - 4 * v)), 3, 4, 'paper', 'cream', gap=0.0012)
            with numbered(THIN):
                flat([(-0.18, 0.205), (0.18, 0.205), (0.18, 0.560), (-0.18, 0.560)], 0.0134, 'steelBlue'); panel((-0.05, 0.055, 0.0134), (1, 0, 0), (0, 1, 0), 0.23, 0.075, 'clothRed')
                for x, y, s, lean, left, right in ((0.050, 0.425, 1.0, -14, 'clothRed', 'cream'), (-0.105, 0.325, 0.55, 18, 'yellow', 'cream')):
                    with at(x, y, 0.0174, rz=lean): [flat([(0, -0.085 * s), (q * 0.088 * s, 0.012 * s), (0, 0.090 * s)][::q], 0, col) for q, col in ((-1, left), (1, right))]; flat([(-0.022 * s, -0.112 * s), (0.022 * s, -0.112 * s), (0, -0.085 * s)], 0, left)
                flat([(0.030, 0.310), (-0.002, 0.255), (-0.050, 0.222), (-0.047, 0.219), (0.001, 0.252), (0.034, 0.309)], 0.0174, 'cream')          # its string
        with at(-2.45, 0.72, 0, rz=-2):
            w, h = 0.42, 0.594
            for u0, u1, long, curl_, foot in ((0, 0.36, 0.594, 0.030, 0.02), (0.375, 0.66, 0.41, 0.045, -0.06), (0.675, 1, 0.50, 0.018, 0.05)): cloth(strip(u0, u1, w, h, long, curl_, foot), 1, 5, 'cream', 'paper', gap=0.0012)
            with numbered(THIN): panel((-w / 2, h * 0.80, 0.0134), (1, 0, 0), (0, 1, 0), w, 0.075, 'steelBlue')
        with at(-2.00, 1.22, 0):
            w, h = 0.42, 0.297; panel((-w / 2, 0, 0.0078), (1, 0, 0), (0, 1, 0), w, h, 'paper'); word('TO LET', 0.09, 0, 0.145, 0.0118, 'blueDark', 0.36)
            with numbered(THIN): panel((-0.17, 0.055, 0.0118), (1, 0, 0), (0, 1, 0), 0.34, 0.030, 'cream')
        with at(-2.95, 2.20, 0, rz=-1): flat([(-0.21, 0.18), (-0.21, 0.02), (-0.15, 0.045), (-0.10, 0.0), (-0.04, 0.07), (0.03, 0.055), (0.07, 0.10), (0.13, 0.05), (0.17, 0.075), (0.21, 0.04), (0.21, 0.18)], 0.0078, 'cream')


def cable():
    """The current comes along the front from hook to hook: two cables that sag as they like and go up into the rooms at the last one. A thinner one leads down to the bulb beside the door."""
    hooks = (-3.02, -1.62, -0.06, 1.50, 2.90); z = 0.050
    with weight(LOFTY):
        with numbered(SLICK): [tube([(x, CABLE + 0.03, 0), (x, CABLE + 0.012, z), (x, CABLE - 0.016, z + 0.010), (x, CABLE - 0.004, z + 0.026)], 0.006, 'rust', 5, ends=False) for x in hooks]
        for x, y in ((-3.10, CABLE - 0.065), (2.80, 5.43)): cyl(0.017, 0.030, x, y, 0, 'ivory', 10, rx=90, caps='t')          # out of the wall and into it through a piece of porcelain
        with numbered(AIRY):
            for k, (thick, drop) in enumerate(((0.0085, 0.055), (0.0050, 0.085))):
                line = [(-3.10 + 0.012 * k, CABLE - 0.065, 0.028), (-3.09 + 0.012 * k, CABLE - 0.058, 0.045)]
                for n, (a, b) in enumerate(zip(hooks, hooks[1:])): line += sag((a, CABLE - k * 0.011, z), (b, CABLE - k * 0.011, z), drop * (1 + 0.25 * math.sin(n * 2 + k)), 4)[n > 0:]
                tube(line + [(2.93, 3.60, 0.166 + 0.012 * k), (2.93, 3.79, 0.166 + 0.012 * k), (2.86 + 0.02 * k, 3.95, 0.014), (2.80 + 0.035 * k, 4.75, 0.014), (2.79 + 0.02 * k, 5.40, 0.014), (2.79 + 0.02 * k, 5.43, -0.01)], thick, 'black', 5, ends=False)
            tube(bend([(-1.62, CABLE - 0.02, z), (-1.57, 3.20, 0.012), (-1.46, 2.86, 0.012), (-1.45, 2.54, 0.010)], 2), 0.0045, 'black', 5, ends=False)


# ---- the two storeys over it ---------------------------------------------------------------------------------------------

def wide_window(x, ajar):
    """A window of the first floor, wider than high and quite filled: a row of small lights, two fields behind iron bars, and between them two shutters. ajar: the right one stands a little open."""
    w, h, foot = LOW_SIZE; f = 0.05; free = (w - 2 * f) / 4; bar = h - 0.36          # up to here go the shutters
    with at(x, foot, 0):
        reveal(-w / 2, w / 2, 0, h, 0.15, 'cement', 'cementPale')
        ledge(-w / 2 - 0.06, w / 2 + 0.06, [(0, -0.075), (0.07, -0.062), (0.07, -0.016), (0, 0)], 'cementPale', 'cementDark')
        with at(0, 0, BACK):
            [box(f, h, 0.055, s * (w - f) / 2, 0, 0.012, 'wine', skip='btk') for s in (-1, 1)]; [box(w - 2 * f, b, 0.055, 0, y, 0.012, 'wine', skip='lrk') for y, b in ((0, 0.045), (bar, 0.05), (h - 0.045, 0.045))]; [box(0.036, bar - 0.045, 0.050, s * free, 0.045, 0.014, 'wine', skip='btk') for s in (-1, 1)]
            with weight(FAR_OFF): panel((-w / 2 + f, bar + 0.05, -0.012), (1, 0, 0), (0, 1, 0), w - 2 * f, h - bar - 0.095, 'paneDark'); [panel((a, 0.045, -0.012), (1, 0, 0), (0, 1, 0), free, bar - 0.045, 'paneDark') for a in (-2 * free, free)]; panel((-free, 0.045, -0.018), (1, 0, 0), (0, 1, 0), 2 * free, bar - 0.045, 'black')
            [box(0.022, h - bar - 0.095, 0.024, -w / 2 + f + k * (w - 2 * f) / 8, bar + 0.05, 0, 'wine', skip='btk') for k in range(1, 8)]
            with numbered(SLICK):
                for s in (-1, 1): [rod(s * 1.5 * free + (k - 2.5) * free / 6.2, 0.04, bar + 0.01, 0.045, 0.0075, 'wine') for k in range(6)]; box(free, 0.018, 0.008, s * 1.5 * free, bar * 0.52, 0.053, 'wine', skip='lrk')
            wide, high = free - 0.021, bar - 0.051
            with at(-free + 0.019, 0.048, 0.030): leaf(wide, high, 2)
            with at(free - 0.019, 0.048, 0.030, ry=25 if ajar else 0, s=(-1, 1, 1)): leaf(wide, high, 2, ajar)


def high_window(x, lit):
    """A window of the second floor: four shutters side by side. lit: the first one stands open and there is light in the room."""
    w, h, foot = TOP_SIZE; f = 0.05; free = (w - 2 * f) / 4
    with at(x, foot, 0):
        reveal(-w / 2, w / 2, 0, h, 0.15, 'cement', 'cementPale'); ledge(-w / 2 - 0.06, w / 2 + 0.06, [(0, -0.075), (0.07, -0.062), (0.07, -0.016), (0, 0)], 'cementPale', 'cementDark')
        with at(0, 0, BACK):
            [box(f, h, 0.055, s * (w - f) / 2, 0, 0.012, 'wine', skip='btk') for s in (-1, 1)]; [box(w - 2 * f, f, 0.055, 0, y, 0.012, 'wine', skip='lrk') for y in (0, h - f)]
            with weight(FAR_OFF): panel((-w / 2 + f, f, -0.018), (1, 0, 0), (0, 1, 0), w - 2 * f, h - 2 * f, 'black')
            for k in range(4):
                if lit and k == 0: continue
                with at(-2 * free + k * free + 0.003, f + 0.003, 0.030): leaf(free - 0.006, h - 2 * f - 0.006, 3)
            if lit:
                panel((-2 * free, f, -0.010), (1, 0, 0), (0, 1, 0), free, h - 2 * f, 'shade', glow=2); box(0.026, h - 2 * f, 0.030, -1.5 * free, f, 0.004, 'wine', skip='btk'); box(free, 0.026, 0.024, -1.5 * free, h * 0.56, 0.000, 'wine', skip='lrk')
                with at(-2 * free + 0.003, f + 0.003, 0.034, ry=-112): leaf(free - 0.006, h - 2 * f - 0.006, 3, True)
                lamp('point', -1.3 * free, h * 0.52, 0.24, 3.5, 0.12)


def balcony():
    """A narrow slab without a roof before a single door, and a plain iron rail. Its feet rust where the rain stands on the cement."""
    half, deep, high = BALCONY; y0, y1 = SECOND; z = deep - 0.035; w, up = HIGH_DOOR
    with numbered(SLICK): box(2 * half, y1 - y0, deep, 0, y0, deep / 2, 'cement', skip='kb'); panel((-half, y0, 0), (1, 0, 0), (0, 0, 1), 2 * half, deep, 'cementDark')          # nobody gets up here
    stain(0.3, 0.33, 2.2, 0.42, 'cementDark', random.Random(94), y1 + 0.004)
    with at(0, y1, 0):
        reveal(-w / 2, w / 2, 0, up, 0.15, 'cement', 'cementPale')
        with at(0, 0, BACK): [box(0.05, up, 0.055, s * (w - 0.05) / 2, 0, 0.012, 'wine', skip='btk') for s in (-1, 1)]; box(w - 0.10, 0.05, 0.055, 0, up - 0.05, 0.012, 'wine', skip='lrk'); panel((-w / 2 + 0.05, 0, -0.004), (1, 0, 0), (0, 1, 0), w - 0.10, up - 0.05, 'black')
        with at(-w / 2 + 0.053, 0.012, BACK + 0.030): leaf(w - 0.106, up - 0.068, 3)
        way = [(-half + 0.035, 0.0), (-half + 0.035, z), (half - 0.035, z), (half - 0.035, 0.0)]
        with numbered(SLICK):
            tube([(x, high - 0.014, q) for x, q in way], 0.017, 'metalDark', 4, smooth=False); tube([(x, 0.10, q) for x, q in way], 0.010, 'rust', 4, smooth=False); n = 22; long = 2 * half - 0.07
            for k in range(n + 1): x = -long / 2 + k * long / n; tube([(x, 0, z), (x, high - 0.02, z)], 0.013 if k % 11 == 0 else 0.0075, 'metalDark', 4 if k % 11 == 0 else 3, ends=False, smooth=False)
            for s in (-1, 1): [tube([(s * long / 2, 0, z * k / 5), (s * long / 2, high - 0.02, z * k / 5)], 0.0075, 'metalDark', 3, ends=False, smooth=False) for k in range(1, 5)]


def upper_wall():
    """The two storeys of cement between their piers, with bands where the floors are, and what the rain has done under everything that stands out."""
    r = random.Random(95); w, h, y = LOW_SIZE; w2, h2, y2 = TOP_SIZE; b, t = FIRST, SECOND
    panel((-HALF_, b[0], 0), (1, 0, 0), (0, 1, 0), 2 * HALF_, t[0] - b[0], 'cement', [(x - w / 2 + HALF_, y - b[0], x + w / 2 + HALF_, y + h - b[0]) for x in LOW_WINDOWS])
    panel((-HALF_, t[0], 0), (1, 0, 0), (0, 1, 0), 2 * HALF_, ROOF[2] - t[0], 'cement', [*[(x - w2 / 2 + HALF_, y2 - t[0], x + w2 / 2 + HALF_, y2 + h2 - t[0]) for x in TOP_WINDOWS], (HALF_ - HIGH_DOOR[0] / 2, t[1] - t[0], HALF_ + HIGH_DOOR[0] / 2, t[1] + HIGH_DOOR[1] - t[0])])
    ledge(LEFT, RIGHT, [(0, b[0]), (BAND_OUT, b[0] + 0.03), (BAND_OUT, b[1] - 0.045), (0, b[1])], 'cementPale', 'cementDark'); [ledge(x0, x1, [(0, t[0] - 0.05), (BAND_OUT, t[0]), (BAND_OUT, t[1] - 0.030), (0, t[1])], 'cementPale', 'cementDark') for x0, x1 in ((LEFT, -BALCONY[0]), (BALCONY[0], RIGHT))]
    for x0, x1 in ((LEFT + 0.010, -3.00), (-0.18, 0.18), (3.02, 3.38)): shaft(x0, x1, b[1] - 0.05, t[0], PIER_OUT, 'cementPale'); box(x1 - x0 + 0.05, 0.10, 0.16, (x0 + x1) / 2 + (0.020 if x0 < -3 else 0), y - 0.10, 0.08, 'cementPale', c=0.010, skip='k')
    shaft(LEFT + 0.010, -3.00, t[1] - 0.03, ROOF[0], PIER_OUT, 'cementPale'); bare_pier(3.02, 3.38, t[1] - 0.03, ROOF[0], (7.52, 8.44), r)
    for x0, x1 in BAYS: hood(x0, x1, 6.12)
    for x0, x1 in ((-3.00, -0.62), (0.62, 3.02)): hood(x0, x1, 8.90)
    for x in LOW_WINDOWS: drips(x - 1.05, x + 1.05, y - 0.075, r, 0.15)
    for x in TOP_WINDOWS: drips(x - 0.90, x + 0.90, y2 - 0.075, r, 0.15)
    drips(-3.00, 3.02, ROOF[0], r, 0.24); drips(-BALCONY[0], -0.18, t[0], r, 0.13); drips(0.18, BALCONY[0], t[0], r, 0.13)
    with numbered(THIN):          # a crack from the corner of a window down to the floor band
        line = [(-2.655, 4.22), (-2.70, 4.12), (-2.685, 4.05), (-2.75, 3.93), (-2.74, 3.86), (-2.78, 3.80)]; flat([*[(x - 0.002, y) for x, y in line], *[(x + 0.002, y) for x, y in reversed(line)]], 0.0085, 'black')


def roof():
    """The part that was never finished: an edge of cast slabs, a low wall behind it, three stubs of brick for the pillars of another storey, and an iron pipe from one to the next."""
    r = random.Random(96); a, b, c = ROOF; n = 8; long = (HALF_ - LEFT) / n; deep = BACKS - FRONTS
    for k in range(n): x = LEFT + k * long; y = r.uniform(-0.004, 0.004); ledge(x + 0.004, x + long - 0.004, [(0, a), (0.355, a + y), (0.380, a + 0.02 + y), (0.380, b - 0.045 + y), (0, b)], 'cement', 'cementDark')
    panel((-HALF_, c, 0), (1, 0, 0), (0, 0, -1), 2 * HALF_, 0.12, 'cement')
    with weight(FAR_OFF): panel((HALF_, b, -0.12), (-1, 0, 0), (0, 1, 0), 2 * HALF_, c - b, 'cement'); panel((-HALF_, b, -0.12), (1, 0, 0), (0, 0, -1), 2 * HALF_, deep - 0.24, 'cementDark'); box(2 * HALF_, c - b, 0.12, 0, b, -deep + 0.06, 'cement', skip='blr')
    s = 0.34; z = -0.02 - s / 2; stubs = ((-3.20, 9.90), (0.25, 9.72), (3.20, 9.84))
    for x, top in stubs:
        box(s, top - b - 0.16, s, x, b, z, 'brickRaw', skip='b')
        # The last two courses: whole bricks where the mason laid them, none where he stopped.
        for q in range(2):
            y = top - 0.158 + q * 0.080
            for i, j in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
                if (q == 1 and r.random() < 0.45) or (q == 0 and (i, j) == (1, 1) and top < 9.8): continue
                box(0.158, 0.077, 0.158, x + i * 0.085 + r.uniform(-0.003, 0.003), y, z + j * 0.084, r.choice(('brickOne', 'brickRaw')), ry=r.uniform(-3, 3), skip='' if q else 'b')
    with numbered(AIRY): tube([(-3.42, 9.70, z), *sag((-3.20, 9.70, z), (0.25, 9.665, z), 0.035, 4), *sag((0.25, 9.665, z), (3.20, 9.70, z), 0.030, 4)[1:], (3.42, 9.71, z)], 0.0195, 'metalDark', 6)


def drains():
    """Three drain pipes in the joints to the next houses, each with the wider ends in which the next length sits, iron clamps, and a bent foot over the strip."""
    def pipe(x, out, y0, y1, col, sockets, clamps):
        cyl(0.055, y1 - y0, x, y0, out, col, 12, caps='t'); [lathe([(0.055, -0.052), (0.0598, -0.046), (0.0598, 0.052)], x, y, out, col, 12) for y in sockets]
        for y in clamps: lathe([(0.0598, -0.013), (0.0598, 0.013)], x, y, out, 'metalDark', 12); box(0.022, 0.026, out - 0.050, x, y - 0.013, (out - 0.050) / 2, 'metalDark', skip='kf')
    def shoe(x, out, col):
        tube([(x, 0.30, out), (x, 0.17, out), (x, 0.11, out + 0.025), (x, 0.07, out + 0.105)], 0.0585, col, 12)
        with at(x, 0.07, out + 0.105, rx=26.6), numbered(THIN): flat([(0.049 * math.cos(a), 0.049 * math.sin(a)) for a in [2 * math.pi * k / 16 for k in range(16)]], 0.004, 'black')          # its open mouth
    with numbered(SLICK):
        with weight(GROUND_WALL): pipe(3.28, 0.17, 0.25, 3.00, 'pipe', (1.85,), (0.62, 2.30)); pipe(-3.39, 0.075, 0.25, 3.00, 'pipe', (1.50,), (0.80, 2.45)); pipe(-3.57, 0.075, 0.25, 3.00, 'pipe', (2.05,), (0.72, 2.62)); shoe(3.28, 0.17, 'pipe'); shoe(-3.39, 0.075, 'pipe'); shoe(-3.57, 0.075, 'pipe')
        with weight(LOFTY): pipe(3.28, 0.17, 3.00, 5.60, 'pipe', (3.80,), ()); pipe(3.28, 0.17, 5.60, ROOF[0], 'teal', (5.60, 7.40), ()); pipe(-3.39, 0.075, 3.00, 9.60, 'pipe', (4.40, 7.35, 9.25), ()); pipe(-3.57, 0.075, 3.00, 6.20, 'pipe', (4.95,), (4.25,)); tube([(-3.57, 6.18, 0.075), (-3.57, 6.27, 0.070), (-3.57, 6.32, 0.020), (-3.57, 6.33, -0.020)], 0.0585, 'pipe', 12, ends=False)


def build():
    with front('E'):
        with part('acrossE', moves=False): ground_wall(); doorstep_and_door(); shop(); bare_wall(); cable(); drains()
        with part('acrossEPaper', moves=False): paper()
        with part('acrossEUpper', moves=False), weight(LOFTY): upper_wall(); [wide_window(x, x < 0) for x in LOW_WINDOWS]; [high_window(x, x > 0) for x in TOP_WINDOWS]; balcony(); roof()
