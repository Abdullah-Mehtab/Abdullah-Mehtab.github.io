# ABOUTME: House F across the road, whose owner had money for the face only: small glazed tiles, whitish and blue in a knitted pattern, cement ledges, six windows with cut corners behind bronze grilles of wavy bars, one leaf open, one window lit, an iron rail of squares on the roof.
# ABOUTME: Its ground floor is plain grey plaster: an iron door with a lit pane over it, a stone doorstep, a tube light in a tin holder, a closed bakery with its board and a bulb beside it, the box that counts the current, two gas meters. The strip at its right end stays free for the drain pipes of house E.
from pieces import *

# Places of the world along the street, turned into places along this front: 0 is its middle, and x runs to the right as one stands before it.
def here(x): return inside('F', x)


HALF_, TOP_EDGE = (PLOTS['F'][1] - PLOTS['F'][0]) / 2, PLOTS['F'][2]
DOOR, DOOR_HIGH, DEEP_IN = (here(18.8), here(17.7)), 2.32, 0.12          # over its leaves the opening goes on for the lit pane
STEP, STEP_HIGH, STEP_DEEP, LOWER = (here(19.3), here(17.2)), 0.34, 0.75, (0.30, 0.17)
SHOP, SHOP_HIGH, SILL = (here(22.6), here(19.9)), 2.50, 0.16
METERS = ((here(16.85), 0.98), (here(16.58), 1.36))          # their middles, and how high they hang
BULB = (here(23.0), 2.52)                    # the lamp of the shop
COUNTER = (here(19.38), 1.42)                # the box that counts the current: its middle and its foot
FOOT = 0.40                                  # how high the foot of cement goes
SIGN = (1.30, 0.66, 2.74)                    # the board: how wide, how high, and its foot

# The tiles. The page draws pale squares with light joints on whatever is 'tileWhite', counted from the middle of the world (walltiles in shading.js), so every row and every blue tile keeps to that measure.
# It is twice that of the true ones: those would cost four times as many triangles, and the lowest hangs four metres over the road.
CELL, JOINT, GLAZE = 0.115, 0.010, 0.006     # one square, what stays free round a blue one, and how far it lies before the wall
row = lambda k: k * CELL
LEDGE, FLOOR_TWO, ROOF_LEDGE, PARAPET, CAP = (3.76, row(34)), (row(57), row(59)), (row(79), row(81)), 0.31, row(87)
RIGHT = here(141 * CELL)                     # where the tiles stop: the rest of the corner is bare cement, and before it hang the pipes
# From below, how a blue tile lies in its row: so many squares wide, and where its middle is. Along the row it comes again every three squares, and the eight rows come again and again: narrow, wide, wide, narrow, then half a step aside.
KNIT = ((1, 0.5), (2, 0.5), (2, 0.5), (1, 0.5), (1, 2.0), (2, 2.0), (2, 2.0), (1, 2.0))
GONE = ((200, 36), (162, 74))                # two tiles have fallen off here: squares from the middle of the world, and rows

# The windows: their middles, the feet of both rows, how wide and high, and the right half of the upper edge: a round shoulder, a step, a flat top.
WINDOWS, SILLS, WIDE, HIGH_ = (here(22.0), 0.0, here(17.6)), (row(38), row(63)), 1.0, row(14)
SPRING, HALF_LINE = 1.18, ((0.50, 1.18), (0.485, 1.27), (0.45, 1.35), (0.39, 1.42), (0.31, 1.46), (0.31, HIGH_))
LINE = [*HALF_LINE, *[(-x, y) for x, y in reversed(HALF_LINE)]]
LIT, OPEN = (0.0, SILLS[0]), (WINDOWS[2], SILLS[0])
SILL_LONG, UNDER_SILL = 0.56, 0.054          # half the length of a sill, and how far below the window it ends
GRILLE = -0.045                              # so far the grille stands back in the opening
# How sharp the light is: on what stands at the door, on the ground floor's wall, on the tiles, and on what is higher than anybody gets.
NEAR, LOW, TILED, LOFTY = 0.76, 0.50, 0.37, 0.35


# ---- a few shapes this house is made of ------------------------------------------------------------------------------------

def along(side, x0, x1, col, ends=''):
    """An outline seen from the side, (y, z) from its foot at the wall round to its top at the wall, drawn out along x. ends: which of its ends one sees, l or r."""
    n = len(side); add([(x, y, z) for x in (x0, x1) for y, z in side], [(k, n + k, n + k + 1, k + 1) for k in range(n - 1)] + [tuple(range(n))] * ('l' in ends) + [tuple(range(2 * n - 1, n - 1, -1))] * ('r' in ends), col, keep=True)


def inset(line, by):
    """A closed outline, drawn in by so much on every side. It runs round to the left."""
    n = len(line); out = []
    for k in range(n):
        (ax, ay), (bx, by_), (cx, cy) = line[k - 1], line[k], line[(k + 1) % n]; u, v = math.hypot(bx - ax, by_ - ay), math.hypot(cx - bx, cy - by_); m, p = ((ay - by_) / u, (bx - ax) / u), ((by_ - cy) / v, (cx - bx) / v); s = by / (1 + m[0] * p[0] + m[1] * p[1]); out.append((bx + (m[0] + p[0]) * s, by_ + (m[1] + p[1]) * s))
    return out


def flat_irons(quads, z, col, both=False):
    """Flat pieces of thin iron, each with corners of its own. If they shared them the light would take a whole grille for one sheet and find nothing on bars a centimetre wide. both: seen from behind as well."""
    f = [tuple(range(4 * k, 4 * k + 4)) for k in range(len(quads))]; add([(x, y, z) for q in quads for x, y in q], f, col, keep=True)
    if both: add([(x, y, z - 0.006) for q in quads for x, y in q], [q[::-1] for q in f], col, keep=True)


def rim_of(line, wide, z, col, both=False):
    """A flat iron that follows an outline on its inside. both: it is seen from behind as well."""
    n = len(line); inner = inset(line, wide); flat_irons([(line[k], line[(k + 1) % n], inner[(k + 1) % n], inner[k]) for k in range(n)], z, col, both)


def irons(lines, z, col, both=False, half=0.005):
    """Thin iron bars as flat ribbons that look to the street: nobody comes nearer than three metres. lines: the points of each, from its foot up."""
    flat_irons([((x0 - half, y0), (x0 + half, y0), (x1 + half, y1), (x1 - half, y1)) for line in lines for (x0, y0), (x1, y1) in zip(line, line[1:])], z, col, both)


def drips(x0, x1, top, z, col, r, deep=0.06, runs=()):
    """What rain leaves under an edge: a dark band whose lower rim swings gently, and tongues with a round end where the water really comes down. runs: where, how long, how wide."""
    a, b = r.uniform(0, 6.283), r.uniform(0, 6.283); xs = {x0 + (x1 - x0) * k / 16 for k in range(17)}
    for x, _, wide in runs: xs = {q for q in xs if abs(q - x) > wide * 0.8} | {x + wide * q for q in (-0.8, -0.58, -0.48, -0.40, -0.30, -0.14, 0.05, 0.24, 0.36, 0.45, 0.56, 0.8)}
    low = lambda x: top - deep * (0.70 + 0.20 * math.sin(x * 2.3 + a) + 0.10 * math.sin(x * 5.1 + b)) - sum(long * math.exp(-(abs(x - q) / wide / 0.44) ** 5) for q, long, wide in runs)
    with numbered(THIN): flat([(x0, top), *[(x, low(x)) for x in sorted(xs) if x0 <= x <= x1], (x1, top)], z, col)


def streak(x, top, long, z, col='rust', wide=0.018):
    """What the rain has brought down from a rusty iron."""
    with numbered(THIN): flat([(x - wide / 2, top), (x - wide * 0.34, top - long * 0.55), (x + wide * 0.06, top - long), (x + wide * 0.30, top - long * 0.5), (x + wide / 2, top)], z, col)


# ---- the ground floor ----------------------------------------------------------------------------------------------------

def ground_wall():
    """Grey plaster with two openings, a foot of cement against the damp, the beam over the shop, and what water has done."""
    r = random.Random(601); top = LEDGE[0]; a, b = SHOP; d0, d1 = DOOR
    with weight(LOW):
        panel((-HALF_, 0, 0), (1, 0, 0), (0, 1, 0), 2 * HALF_, top, 'limeGrey', [(a + HALF_, 0, b + HALF_, SHOP_HIGH), (d0 + HALF_, STEP_HIGH, d1 + HALF_, STEP_HIGH + DOOR_HIGH)])
        with numbered(THIN):
            # Damp climbs higher than the foot of cement, highest away from the openings, where nothing lets the wall dry.
            for x0, x1, up in ((-HALF_, a, 0.15), (b, DOOR[0], 0.13), (DOOR[1], HALF_, 0.19)): n = round((x1 - x0) / 0.07); q = r.uniform(0, 6.283); flat([(x0, 0.30), (x1, 0.30), *[(x1 + (x0 - x1) * k / n, FOOT + up * abs(math.sin(math.pi * k / n)) ** 0.35 * (0.74 + 0.17 * math.sin(k * 0.42 + q) + 0.09 * math.sin(k * 0.95 + q))) for k in range(n + 1)]], 0.0045, 'greyPlaster')
            drips(-HALF_, HALF_, top, 0.0045, 'greyPlaster', r, 0.09, ((-3.44, 0.70, 0.17), (2.66, 0.85, 0.15)))
        # A foot of cement as thick as a finger, sloped on top, and the beam of cement that carries the wall over the shutter. They throw no shadow: so thin a thing would only have a black rim round it.
        with numbered(THIN):
            for x0, x1, ends in ((-HALF_, a, 'r'), (b, STEP[0] + 0.02, 'l'), (STEP[1] - 0.02, HALF_, '')): along([(0, 0.016), (FOOT - 0.018, 0.016), (FOOT - 0.006, 0.012), (FOOT + 0.004, 0)], x0, x1, 'cement', ends)
            box(b - a + 0.30, 0.17, 0.018, (a + b) / 2, SHOP_HIGH, 0.009, 'cement', c=0.005, skip='k')
        for x, z in ((-3.45, 0.06), (0.16, 0.05), (2.72, 0.07)): tuft(x, 0, z, r, 0.09, blades=3)


def fields(w, h, holes, z, col):
    """A leaf of sheet steel, its left foot at 0: a frame of hollow section, and in each opening of it the sheet that lies back, with a field pressed out of its middle. holes: x from, y from, x to, y to; the last word says whether it is a window."""
    panel((0, 0, z), (1, 0, 0), (0, 1, 0), w, h, col, [q[:4] for q in holes]); panel((0, h, z), (1, 0, 0), (0, 0, -1), w, 0.030, col); panel((0, 0, z - 0.030), (0, 0, 1), (0, 1, 0), 0.030, h, col); panel((w, 0, z), (0, 0, -1), (0, 1, 0), 0.030, h, col)
    for x0, y0, x1, y1, window in holes:
        rows = [[(x, y, z + d) for x, y in ((x0 + e, y0 + e), (x1 - e, y0 + e), (x1 - e, y1 - e), (x0 + e, y1 - e))] for e, d in (((0, 0), (0, -0.028)) if window else ((0, 0), (0.014, -0.015), (0.034, -0.015), (0.050, -0.006)))]; m = len(rows)
        add([p for r_ in rows for p in r_], [(4 * j + k, 4 * j + (k + 1) % 4, 4 * j + 4 + (k + 1) % 4, 4 * j + 4 + k) for j in range(m - 1) for k in range(4)] + ([] if window else [(4 * m - 4, 4 * m - 3, 4 * m - 2, 4 * m - 1)]), col, keep=True)


def house_door():
    """An iron door of two leaves, a wide one for every day and a narrow one for the furniture, in a frame of angle iron, and over it a pane with bars that has the lamp of the stairs behind it."""
    r = random.Random(602); m, w = sum(DOOR) / 2, DOOR[1] - DOOR[0]; col = 'steelBlue'; high, bar, z = 1.915, 0.040, -0.070; free = w - 2 * bar; x0 = -free / 2 + 0.003; wide, slim = 0.662, free - 0.662 - 0.010; x1 = x0 + wide + 0.004
    with at(m, STEP_HIGH, 0):
        with weight(LOW): reveal(-w / 2, w / 2, 0, DOOR_HIGH, DEEP_IN, 'limeGrey', 'stone')
        with weight(0): panel((-w / 2, 0, -DEEP_IN + 0.006), (1, 0, 0), (0, 1, 0), w, high + 0.02, 'black')
        with weight(NEAR):
            for s in (-1, 1): box(bar, DOOR_HIGH, 0.045, s * (w / 2 - bar / 2), 0, -0.083, col, c=0.003, skip='kb')
            for y in (high + 0.008, DOOR_HIGH - bar): box(free, bar, 0.045, 0, y, -0.083, col, c=0.003, skip='klr')
            sheet(free + 0.06, DOOR_HIGH - high - 0.028, 0, (DOOR_HIGH + high + 0.008) / 2, -0.112, 'shade', uv=False, glow=2)          # it reaches behind the frame all round, or one sees the sky past its edge
            with numbered(SLICK):
                for k in range(8): box(0.012, DOOR_HIGH - high - 0.085, 0.012, -free / 2 + free * (k + 0.5) / 8, high + 0.047, -0.086, 'metalDark', skip='kbt')
            with at(x0, 0.012, 0): fields(wide, high - 0.010, [(0.05, 0.07, wide - 0.05, 0.86, False), (0.05, 0.93, wide - 0.05, 1.10, False), (0.15, 1.27, wide - 0.15, 1.80, True)], z, col)
            with at(x1, 0.012, 0): fields(slim, high - 0.010, [(0.05, 0.07, slim - 0.05, 0.86, False), (0.05, 0.93, slim - 0.05, 1.78, False)], z, col)
            # The small window in the wide leaf: a dark pane, five bars, and a square on its corner welded between them.
            a, b, y0, y1 = x0 + 0.15, x0 + wide - 0.15, 1.282, 1.812; c = (a + b) / 2; sheet(b - a, y1 - y0, c, (y0 + y1) / 2, z - 0.027, 'paneDark', uv=False)
            with numbered(SLICK):
                for k in range(5): box(0.012, y1 - y0, 0.008, a + (b - a) * (k + 0.5) / 5, y0, z - 0.012, 'metalDark', skip='kbt')
                for y in (y0 + 0.10, y1 - 0.11): box(b - a, 0.016, 0.006, c, y, z - 0.005, 'metalDark', skip='klr')
                e = 0.105; y = (y0 + y1) / 2; rim_of([(c, y - e), (c + e, y), (c, y + e), (c - e, y)], 0.013, z - 0.004, 'metalDark')
        with weight(NEAR), numbered(SLICK):
            for x, s in ((x0, 1), (x1 + slim, -1)):
                for y in (0.24, 1.00, 1.70): cyl(0.010, 0.085, x - s * 0.002, y, z + 0.004, 'rustDark', 8)
            # What people have hold of: a bent handle, a round lock, the bolt with its padlock hanging open in the staple. Each was welded on where somebody needed it.
            x = x0 + wide - 0.026; tube([(x, 0.80, z), (x, 0.805, z + 0.032), (x, 0.825, z + 0.040), (x, 0.965, z + 0.040), (x, 0.985, z + 0.032), (x, 0.99, z)], 0.008, 'metalDark', 6, ends=False)
            cyl(0.026, 0.006, x, 1.075, z, 'metal', 14, rx=90, caps='t'); box(0.005, 0.016, 0.002, x, 1.067, z + 0.007, 'black')
            y = 1.195; cyl(0.008, 0.30, x0 + wide - 0.235, y, z + 0.014, 'metal', 8, rz=-90); [box(0.018, 0.034, 0.024, x_, y - 0.017, z + 0.012, 'metalDark', c=0.003, skip='k') for x_ in (x0 + wide - 0.20, x0 + wide - 0.022, x1 + 0.026)]; box(0.034, 0.012, 0.012, x0 + wide - 0.12, y - 0.032, z + 0.012, 'metalDark', c=0.002)
            with at(x1 + 0.026, y - 0.018, z + 0.026, rz=9): tube([(0.014 * math.cos(q), -0.016 + 0.018 * math.sin(q), 0) for q in [math.pi * k / 6 for k in range(7)]], 0.0035, 'steel', 6, ends=False); box(0.044, 0.038, 0.016, 0, -0.053, 0, 'brass', c=0.004)
        # Water splashes up from the step, so the leaves rust along their foot, and it runs down from the hinges.
        with weight(NEAR), numbered(THIN):
            for a, wide_ in ((x0 + 0.004, wide - 0.008), (x1 + 0.004, slim - 0.008)): n = round(wide_ / 0.045); flat([(a, 0.016), (a + wide_, 0.016), *[(a + wide_ * (1 - k / n), 0.016 + 0.014 + r.uniform(0, 0.016) + (0.020 if k in (0, 1, n) else 0)) for k in range(n + 1)]], z + 0.0045, 'rustDark')
            for x_, y, long in ((x0 + 0.020, 0.235, 0.14), (x0 + 0.020, 0.995, 0.15), (x1 + slim - 0.020, 1.695, 0.12)): streak(x_, y, long, z + 0.0045, wide=0.013)


def tube_light():
    """A tube light in a tin holder over the door. The cable that feeds it is in cables()."""
    x, y = sum(DOOR) / 2, 2.83; long = 0.59
    with weight(NEAR), numbered(SLICK):
        box(long + 0.06, 0.070, 0.045, x, y, 0.0225, 'white', c=0.005, skip='k')
        for s in (-1, 1): box(0.022, 0.052, 0.036, x + s * (long / 2 + 0.010), y - 0.046, 0.024, 'white', c=0.004)
        cyl(0.013, long, x - long / 2, y - 0.024, 0.026, 'bulb', 10, rz=-90, glow=3, caps='')
    # The button of the bell beside the door, and its wire.
    a, b = DOOR[1] + 0.10, 1.62
    with weight(NEAR), numbered(SLICK): box(0.048, 0.076, 0.018, a, b, 0.009, 'ivory', c=0.004, skip='k'); cyl(0.010, 0.006, a, b + 0.040, 0.017, 'boardRed', 8, rx=90, caps='t')
    with weight(NEAR), numbered(AIRY): tube([(a, b + 0.07, 0.005), (a + 0.004, y + 0.02, 0.005), (a - 0.02, y + 0.036, 0.005), (x + long / 2 + 0.02, y + 0.036, 0.005)], 0.003, 'black', 4, ends=False)
    for s in (-1, 0, 1): halo(x + s * 0.20, y - 0.024, 0.030, 0.024)
    lamp('point', x, y - 0.22, 0.30, 12, 0.30)


def doorsteps():
    """The stone platform before the door, and before that one stone, hollow in the middle where everybody treads."""
    m = sum(STEP) / 2; c = 0.014; wide, (deep, high) = 0.6 * (STEP[1] - STEP[0]), LOWER; z0, z1 = STEP_DEEP + 0.030, STEP_DEEP + 0.030 + deep; xs = [-wide / 2, -wide / 2 + c, *[wide * (k / 6 - 0.5) * 0.86 for k in range(7)], wide / 2 - c, wide / 2]; n = 5; v = []
    with weight(NEAR), at(m, 0, 0):
        doorstep(STEP[1] - STEP[0], STEP_DEEP, STEP_HIGH, seed=61)
        for i, x in enumerate(xs): y = high - 0.007 * math.exp(-(x / (wide * 0.23)) ** 2) - (c if i in (0, len(xs) - 1) else 0); v += [(x, 0, z0), (x, y, z0), (x, y, z1 - c * 1.5), (x, y - c * 1.3, z1), (x, 0, z1)]
        add(v, [(n * i + k, n * i + k + 1, n * i + n + k + 1, n * i + n + k) for i in range(len(xs) - 1) for k in range(n - 1)] + [tuple(range(n)), tuple(range(n * len(xs) - 1, n * len(xs) - 1 - n, -1))], 'stone')


def bakery():
    """The closed shop: a cement sill, the shutter on it, the post that holds the middle of so wide a one, a handle on each half, the dust of the street, and the board over it."""
    m, w = sum(SHOP) / 2, SHOP[1] - SHOP[0]; high = SHOP_HIGH - SILL; col = 'farBrick'; p = high / round(high / 0.077); z = -0.10
    with weight(LOW):
        with at(m, 0, 0): reveal(-w / 2, w / 2, SILL, SHOP_HIGH, 0.115, 'limeGrey', 'cement')
        along([(0, 0), (SILL - 0.014, 0), (SILL - 0.004, -0.005), (SILL, -0.014)], SHOP[0], SHOP[1], 'cement')
        with at(m, SILL, 0):
            shut_shop(w, high, col); box(0.07, high, 0.024, 0, 0, z + 0.034, col, c=0.004, skip='kbt'); half = w / 2 - 0.045
            with numbered(THIN):
                # The hollow between two slats is too narrow for the light to find, so it has the colour of what gathers in it. On the lowest slats lies the dust of the street.
                for k in range(1, round(high / p)): panel((-half, k * p - 0.0065, z + 0.0065), (1, 0, 0), (0, 1, 0), 2 * half, 0.013, 'leather')
                for k in range(3): panel((-half, (k + 0.17) * p, z + 0.0165), (1, 0, 0), (0, 1, 0), 2 * half, 0.60 * p, 'farWall')
            with numbered(SLICK):          # a handle on each half, to pull it down by
                for s in (-1, 1): x = s * w / 4; y = 5.5 * p; tube([(x - 0.075, y, z + 0.012), (x - 0.070, y, z + 0.040), (x - 0.055, y, z + 0.048), (x + 0.055, y, z + 0.048), (x + 0.070, y, z + 0.040), (x + 0.075, y, z + 0.012)], 0.007, 'metalDark', 6, ends=False)
        with weight(0): panel((SHOP[0], SHOP_HIGH - 0.055, z + 0.0165), (1, 0, 0), (0, 1, 0), w, 0.055, 'black')          # the slit it goes up through
    wide, high, foot = SIGN
    with at(m, foot, 0), weight(LOW):
        board(wide, high, 'BAKERY', 'ivory', 'boardRed')
        with numbered(THIN), weight(0): e = 0.045; rim_of([(-wide / 2 + e, e), (wide / 2 - e, e), (wide / 2 - e, high - e), (-wide / 2 + e, high - e)], 0.010, 0.0345, 'boardRed')
    # The baker leaves a bulb on at night beside his shutter.
    x, y = BULB
    with weight(NEAR), at(x, y, 0): wall_bulb(16, 'metalDark')
    with weight(LOW), numbered(AIRY): tube([(x, y + 0.03, 0.010), (x, LEDGE[0], 0.010)], 0.004, 'black', 4, ends=False)


# ---- the tiles -----------------------------------------------------------------------------------------------------------

def free_beside(sill, y0, y1):
    """How far from the middle of a window the tiles of a row have to stay: the widest place of the opening between these heights, or nothing."""
    if y1 <= sill or y0 >= sill + HIGH_: return None
    a, b = y0 - sill, y1 - sill
    if a < SPRING: return WIDE / 2
    return max([px for px, py in HALF_LINE if a <= py <= b] + [q[0] + (p[0] - q[0]) * (y - q[1]) / (p[1] - q[1]) for y in (a, b) for q, p in zip(HALF_LINE, HALF_LINE[1:]) if q[1] <= y <= p[1] and p[1] > q[1]])


def blue(k0, k1, z):
    """The blue tiles of the rows k0 to k1, two triangles each, cut where a window or the end of the wall is in the way."""
    v, f = [], []; middle = here(0)
    for k in range(k0, k1):
        many, at_ = KNIT[(k - 34) % 8]; y0, y1 = row(k) + JOINT, row(k + 1) - JOINT; bars = [(x - q - 0.012, x + q + 0.012) for x in WINDOWS for s in SILLS for q in (free_beside(s, y0, y1),) if q is not None]
        for n in range(int(PLOTS['F'][0] / CELL / 3) - 1, int(PLOTS['F'][1] / CELL / 3) + 2):
            c = middle - (at_ + 3 * n) * CELL; some = [(max(c - many * CELL / 2 + JOINT, -HALF_), min(c + many * CELL / 2 - JOINT, RIGHT - JOINT))]
            for a, b in bars: some = [q for p in some for q in ((p[0], min(p[1], a)), (max(p[0], b), p[1])) if q[1] > q[0]]
            for a, b in some:
                if b - a < 0.03 or any(k == j and a < middle - i * CELL and b > middle - (i + 1) * CELL for i, j in GONE): continue
                top = min([y1, *[y - UNDER_SILL for x in WINDOWS for y in SILLS if y0 < y - UNDER_SILL < y1 and a < x + SILL_LONG and b > x - SILL_LONG]])          # what lies behind a sill gets no light and would be black
                m = len(v); v += [(a, y0, z), (b, y0, z), (b, top, z), (a, top, z)]; f.append((m, m + 1, m + 2, m + 3))
    with numbered(THIN): add(v, f, 'tileBlue', keep=True)          # glazed on, so no shadow of theirs lies on the pale ones


def tiled(low, top, sill):
    """The face of one floor: pale tiles with three windows cut into them, the blue ones on it, and the bare corner beside it."""
    long = RIGHT + HALF_; holes = [(x - WIDE / 2 + HALF_, sill - low, x + WIDE / 2 + HALF_, sill + HIGH_ - low) for x in WINDOWS]
    panel((-HALF_, low, 0), (1, 0, 0), (0, 1, 0), long, top - low, 'tileWhite', [*holes, (0, sill + SPRING - low, 0, sill + SPRING - low)])          # the last is no hole: it gives the wall corners where the shoulders begin, or light would shine through between the two
    # What the round shoulders leave of the corners: one body for all six, so that each takes the light of its own place like the wall round it.
    v, f = [], []
    for x in WINDOWS:
        for s in (-1, 1): m = len(v); v += [(x + s * a, sill + b, 0) for a, b in ((WIDE / 2, HIGH_), *HALF_LINE)]; f += [(m, m + k + 1, m + k)[::s] for k in range(1, len(HALF_LINE))]
    add(v, f, 'tileWhite', keep=True)
    panel((RIGHT, low, 0), (1, 0, 0), (0, 1, 0), HALF_ - RIGHT, top - low, 'greyPlaster'); blue(round(low / CELL), round(top / CELL), GLAZE)


# ---- the windows ---------------------------------------------------------------------------------------------------------

def wavy(x, side, y0, y1, levels, touch):
    """One bar of a leaf: straight, and at each of these heights it bends aside and back again. side: 1 bends to the right at the first. Its neighbours do the opposite, so two always meet, and there they run side by side for so long (touch, half of it)."""
    line = [(x, y0)]
    for k, y in enumerate(levels): d = 0.045 * side * (-1) ** k; line += [(x, y - 0.070), *[(x + d, y + q) for q in sorted({-touch, touch})], (x, y + 0.070)]
    return [*line, (x, y1)]


def leaf(way, z, touch, both=False):
    """One of the two leaves of a grille, hung at x 0 and reaching to +x (way 1) or -x: a frame of flat iron, five wavy bars."""
    w, h = WIDE / 2 - 0.003, SPRING - 0.018; line = [(0, 0), (w, 0), (w, h), (0, h)]; line = line if way > 0 else [(-x, y) for x, y in reversed(line)]
    rim_of(line, 0.026, z, 'leather', both); irons([wavy(way * 0.1 * (k + 0.5), way * (1 if k % 2 else -1), 0.020, h - 0.020, (0.25, 0.59, 0.93), touch) for k in range(5)], z - 0.012, 'rope', both)


def window(x, sill):
    """One window: the opening with its cement sides, the steel frame and the pane in it, the sill, and the grille of one fixed piece over two leaves."""
    lit, open_ = (x, sill) == LIT, (x, sill) == OPEN; deep = 0.14; touch = 0.012 if sill == SILLS[0] else 0          # nobody sees so much of the upper ones
    with at(x, sill, 0):
        round_ = [(WIDE / 2, 0), *LINE, (-WIDE / 2, 0)]; n = len(round_); add([(px, py, z) for z in (0, -deep) for px, py in round_], [(k, k + 1, n + k + 1, n + k) for k in range(n - 1)], 'cementPale', keep=True)
        flat(round_, -0.130, 'shade' if lit else 'paneDark', glow=2 if lit else 0)
        for w, h, px, py in ((0.040, HIGH_, 0, 0), (0.960, 0.040, 0, SPRING - 0.02), (0.035, SPRING, -0.4825, 0), (0.035, SPRING, 0.4825, 0)): box(w, h, 0.030, px, py, -0.113 if h > w else -0.118, 'metalDark', skip='kbt' if h > w else 'klr')
        along([(-0.050, 0), (-0.050, 0.055), (-0.004, 0.060), (0.008, -deep)], -SILL_LONG, SILL_LONG, 'cementPale', 'lr')
        with numbered(SLICK):
            rim_of(LINE, 0.024, GRILLE, 'leather'); q = [1.19, 1.285, 1.375, 1.465, 1.55, HIGH_ - 0.02]
            irons([[(0.1 * k + 0.044 * (-1) ** (k + j) * (0 < j < 5), y) for j, y in enumerate(q if abs(k) < 4 else q[:3])] for k in range(-4, 5)], GRILLE - 0.005, 'rope')
            for s in (-1, 1):
                if open_ and s < 0: continue
                with at(s * WIDE / 2, 0.014, 0): leaf(-s, GRILLE, touch)
            if open_:
                with at(-WIDE / 2 + 0.012, 0.014, 0.006), at(ry=-148): leaf(1, 0, touch, True); [box(0.022, 0.05, 0.018, 0.002, y, -0.002, 'rust') for y in (0.12, 0.98)]
        if open_:
            with numbered(AIRY): sheet(0.17, 1.10, -0.365, 0.61, -0.088, 'clothRed', nx=9, ny=1, shape=lambda u, v: ((u - 0.5) * -0.05 * v, 0, 0.010 * math.sin(u * 25)), uv=False)          # a curtain, pushed aside where somebody has looked out
        if lit: sheet(0.26, SPRING + 0.02, 0.345, 0.60, -0.108, 'clothCream', nx=11, ny=1, shape=lambda u, v: (0, 0, 0.006 * math.sin(u * 30)), uv=False, glow=2)


# ---- ledges, roof edge, rail -----------------------------------------------------------------------------------------------

def ledges():
    """The three bands of cement: a flat one over the ground floor, a moulded one between the floors, and under the roof a deep one that carries the parapet."""
    y0, y1 = LEDGE; along([(y0, 0), (y0, 0.026), (y0 + 0.006, 0.030), (y1 - 0.012, 0.030), (y1, 0.008), (y1, 0)], -HALF_, HALF_, 'cement', 'r')
    # Seen from the side: a step, a hollow curve, a round lip, and on top a slope that lets the water run off. Its underside lies in its own shadow and is darker by soot as well.
    y0, y1 = FLOOR_TWO; under = [(y0, 0), (y0, 0.080), (y0 + 0.045, 0.085), (y0 + 0.055, 0.130), (y0 + 0.080, 0.185), (y0 + 0.118, 0.225), (y0 + 0.128, 0.265)]; face = [under[-1], (y0 + 0.132, 0.290), (y0 + 0.150, 0.300), (y1 - 0.030, 0.300), (y1 - 0.016, 0.288), (y1, 0)]
    along(under, -HALF_, RIGHT, 'cementDark'); along(face, -HALF_, RIGHT, 'cement')
    y0, y1 = ROOF_LEDGE; under = [(y0, 0), (y0, 0.190), (y0 + 0.030, 0.195), (y0 + 0.036, 0.232), (y0 + 0.060, 0.272), (y0 + 0.100, 0.302), (y0 + 0.112, 0.330)]; face = [under[-1], (y0 + 0.118, 0.345), (y0 + 0.135, 0.352), (y1 - 0.030, 0.352), (y1 - 0.014, 0.340), (y1, PARAPET)]
    along(under, -HALF_, RIGHT, 'cementDark'); along(face, -HALF_, RIGHT, 'cement')
    # Their ends, raw as the mason left them.
    y0, y1 = FLOOR_TWO; ends = ([(0.08, y0), (0, y0), (0, y1), (0.288, y1 - 0.016), (0.300, y1 - 0.030), (0.300, y0 + 0.150), (0.265, y0 + 0.128), (0.225, y0 + 0.118), (0.185, y0 + 0.080), (0.130, y0 + 0.055), (0.085, y0 + 0.045)],)
    y0, y1 = ROOF_LEDGE; ends += ([(0.190, y0), (0, y0), (0, CAP), (PARAPET, CAP), (PARAPET, y1), (0.340, y1 - 0.014), (0.352, y1 - 0.030), (0.352, y0 + 0.135), (0.330, y0 + 0.112), (0.302, y0 + 0.100), (0.272, y0 + 0.060), (0.232, y0 + 0.036), (0.195, y0 + 0.030)],)
    with at(RIGHT, 0, 0, ry=90): [flat([(-z, y) for z, y in end], 0, 'greyPlaster') for end in ends]


def roof_edge():
    """The tiled parapet on the front of the ledge, its cap, and the iron rail: a row of frames, in each a square that hangs on four short bars."""
    long = RIGHT + HALF_; mid = (RIGHT - HALF_) / 2; y1 = ROOF_LEDGE[1]
    with weight(TILED):
        with at(0, 0, PARAPET): panel((-HALF_, y1, 0), (1, 0, 0), (0, 1, 0), long, CAP - y1, 'tileWhite')
        blue(81, 87, PARAPET + GLAZE)
    box(long, 0.035, 0.165, mid, CAP, 0.255, 'cementPale', skip='l')
    n, z, foot = 13, 0.25, CAP + 0.035; w = long / n; h = TOP_EDGE - foot; t = 0.020; inner, tie = 0.20, 0.016
    with numbered(SLICK):
        box(long, 0.016, 0.040, mid, TOP_EDGE - 0.016, z, 'metalDark', skip='kl'); y0, y1 = foot + 0.020, TOP_EDGE - 0.052
        for y in (y0, y1): box(long, t, t, mid, y, z, 'metalDark', skip='klr')
        for k in range(n + 1): x = min(max(-HALF_ + k * w, -HALF_ + 0.020), RIGHT - 0.020); box(0.028, h - 0.012, 0.028, x, foot, z, 'metalDark', skip='kbt')
        for k in range(n):
            x, y = -HALF_ + (k + 0.5) * w, (y0 + y1 + t) / 2; c = w / 2 - 0.055
            for s in (-1, 1):          # the frame of the field, the square in it, and what ties them together
                box(t, y1 - y0 - t, t, x + s * c, y0 + t, z, 'metalDark', skip='kbt'); box(t, inner, t, x + s * (inner - t) / 2, y - inner / 2, z, 'metalDark', skip='kbt'); box(inner - 2 * t, t, t, x, y + s * (inner - t) / 2 - t / 2, z, 'metalDark', skip='klr')
                box(c - (inner + t) / 2, tie, tie, x + s * (c + (inner - t) / 2) / 2, y - tie / 2, z, 'metalDark', skip='klr'); box(tie, (y1 - y0 - inner - t) / 2, tie, x, y0 + t if s < 0 else y + inner / 2, z, 'metalDark', skip='kbt')


def roof():
    """What lies behind the parapet, for whoever looks down on it from the pavilion: the floor, and low walls of raw cement round it."""
    deep, y0, top = BACKS - FRONTS, ROOF_LEDGE[1], CAP
    panel((RIGHT, CAP, 0.19), (-1, 0, 0), (0, -1, 0), RIGHT + HALF_, CAP - y0, 'greyPlaster'); panel((-HALF_, y0, 0.19), (1, 0, 0), (0, 0, -1), 2 * HALF_, deep + 0.19, 'cementDark')
    for s in (-1, 1): box(0.23, top - y0 + 0.20, deep, s * (HALF_ - 0.115), y0 - 0.20, -deep / 2, 'greyPlaster', skip='bk')
    box(2 * HALF_ - 0.46, top - y0, 0.23, 0, y0, -deep + 0.115, 'greyPlaster', skip='blrk')


def weather():
    """Glazed tiles stay clean. Dirt sits only close under the ledges, and rust runs down from the corners of the grilles; two tiles have fallen off."""
    r = random.Random(604); z = 2 * GLAZE - 0.001
    for y in (FLOOR_TWO[0], ROOF_LEDGE[0]): drips(-HALF_, RIGHT, y, z, 'cementPale', r, 0.040, tuple((x + r.uniform(-0.2, 0.2), r.uniform(0.05, 0.14), 0.06) for x in (-3.2, -1.1, 1.0, 3.2)))
    for x, y, long in ((WINDOWS[0] - 0.47, SILLS[0], 0.30), (WINDOWS[2] + 0.46, SILLS[0], 0.24), (WINDOWS[1] + 0.47, SILLS[1], 0.26), (WINDOWS[2] - 0.45, SILLS[1], 0.20)): streak(x, y - 0.05, long, z, wide=0.022)
    with numbered(THIN):
        for i, k in GONE: x1, y0 = here(row(i)), row(k); flat([(x1 - CELL, y0), (x1, y0), (x1, y0 + CELL), (x1 - CELL, y0 + CELL)], GLAZE, 'cement')


def cables():
    """Two cables that somebody has let down from the lit window: one feeds the light over the door, the other comes from the box that counts the current."""
    y0, (low, top) = SILLS[0], LEDGE
    for x, end, y in ((0.20, sum(DOOR) / 2 - 0.18, 2.895), (0.06, COUNTER[0] - 0.03, low - 0.08)):
        way = end - x; over_sill = [(x, y0 + 0.03, GRILLE + 0.01), (x, y0 + 0.020, 0.066), (x + way * 0.03, y0 - 0.055, 0.066)]
        hangs = bend([over_sill[-1], (x + way * 0.35, y0 - 0.27, 0.016), (x + way * 0.80, y0 - 0.41, 0.014), (x + way * 0.97, top + 0.005, 0.016)], 2)
        tube([*over_sill[:2], *hangs, (x + way * 0.99, top - 0.012, 0.036), (end, low, 0.036), (end, low - 0.04, 0.010), (end, y + 0.02, 0.010), (end, y, 0.010)], 0.0055, 'black', 4, ends=False)


def build():
    with front('F'):
        with part('acrossF', moves=False):
            ground_wall(); house_door(); doorsteps(); bakery(); tube_light()
            with weight(NEAR):
                for x, high in METERS:
                    with at(x, high, 0): gas_meter(high)
                with at(*COUNTER, 0): power_meter(LEDGE[0] - COUNTER[1] - 0.32)
        with part('acrossFUpper', moves=False):
            with weight(LOFTY): ledges(); roof_edge(); [window(x, y) for y in SILLS for x in WINDOWS]
            with weight(TILED): tiled(LEDGE[1], FLOOR_TWO[0], SILLS[0]); tiled(FLOOR_TWO[1], ROOF_LEDGE[0], SILLS[1]); weather()
            with weight(LOFTY), numbered(AIRY): cables()
            with weight(FAR_OFF): roof()
