# ABOUTME: House A across the road, the oldest of the six: thin brick whose plaster has come off in sheets, a closed tailor's shop, an old door with a brick step to sit on, and over them the long closed gallery of dark wood with light in two of its bays.
# ABOUTME: Its lattice windows, its cornice and its roof edge are here as well, the gas meters and drain pipes at its left end as one stands before it, and the iron arm with the lamp for this end of the street.
from pieces import *

# Places of the world along the street, turned into places along this front: 0 is its middle, and x runs to the right as one stands before it.
def here(x): return inside('A', x)


HALF_, TOP_EDGE = (PLOTS['A'][1] - PLOTS['A'][0]) / 2, PLOTS['A'][2]
SHOP, SHOP_HIGH, SILL = (here(-15.5), here(-17.7)), 2.4, 0.16
DOOR, DOOR_HIGH, DOOR_TOP = (here(-13.4), here(-14.5)), 2.15, 2.90          # over the leaves the opening goes on for the lattice light
STEP, STEP_HIGH, STEP_DEEP, LOWER = (here(-12.9), here(-15.1)), 0.34, 0.75, (0.30, 0.17)
PIPES, METERS = here(-12.02), here(-12.45)
LAMP, LAMP_AIM = (here(-12.6), 5.9, 1.55), (here(-11.4), ROAD, FRONTS - 7.6)
DEEP_IN = 0.12                               # how far doors and windows stand back

# The gallery: how far it stands out, half its length, and the middles of its six posts. The outer bays are narrower, as the carpenter made them.
OUT, LONG, POSTS, POST = 0.85, 2.6, (-2.545, -1.715, -0.572, 0.572, 1.715, 2.545), 0.11
OPEN = (1, 3)                                # the bays whose uppermost panel is let down
SPRING, CROWN, BEAM = 5.29, 5.70, 5.76       # where the arches begin, how high they reach, and the beam over them
EAVE, FALL, REACH = 6.50, 0.235, 1.19        # the eave: how high it lies at the wall, how much it falls to the metre, how far it reaches
WINDOWS = ((-1.55, 1.0), (0.35, 1.0))        # the two wide windows on the second floor
UPPER = (7.30, 8.70)                         # their foot, and where their flat arches begin
CORNICE, COURSE = 9.28, 0.052                # the bricks are those of the pattern 'smallbrick' (shading.js)
PLASTER = 'wallStair'                        # lime that has gone yellow and grey
# How sharp the light is: somewhat under WALL and HIGH, because this is the richest of the six fronts and place.MAY_USE has to do for all of it.
LOW, HANDY, LOFTY, CARVED, DOOR_LIGHT = 0.495, 0.585, 0.275, 0.315, 0.62


# ---- a few shapes this house is made of ------------------------------------------------------------------------------------

def bar(x0, x1, y0, y1, z0, z1, col='woodDark', c=0.0, ends=''):
    """A beam along x that lies with its back against something: nothing is drawn there. c cuts its two edges in front. ends: which of them one sees, l or r."""
    side = [(y0, z0), (y0, z1 - c), (y0 + c, z1), (y1 - c, z1), (y1, z1 - c), (y1, z0)] if c else [(y0, z0), (y0, z1), (y1, z1), (y1, z0)]; n = len(side)
    add([(x, y, z) for x in (x0, x1) for y, z in side], [(k, n + k, n + k + 1, k + 1) for k in range(n - 1)] + [tuple(range(n))] * ('l' in ends) + [tuple(range(2 * n - 1, n - 1, -1))] * ('r' in ends), col, keep=True)


def upright(x, y0, y1, wide, z0, z1, col='woodDark', c=0.0):
    """The same, standing: its middle at x."""
    with at(x, y0, 0, rz=90): bar(0, y1 - y0, -wide / 2, wide / 2, z0, z1, col, c)


def inset(line, by):
    """A convex outline, drawn in by so much on every side."""
    n = len(line); out = []
    for k in range(n):
        (ax, ay), (bx, by_), (cx, cy) = line[k - 1], line[k], line[(k + 1) % n]; u, v = math.hypot(bx - ax, by_ - ay), math.hypot(cx - bx, cy - by_); m, p = ((ay - by_) / u, (bx - ax) / u), ((by_ - cy) / v, (cx - bx) / v); s = by / (1 + m[0] * p[0] + m[1] * p[1]); out.append((bx + (m[0] + p[0]) * s, by_ + (m[1] + p[1]) * s))
    return out


def raised(line, z, seen=None, frame=0.050, col='wood', groove=None):
    """A wooden panel: a frame, a groove round it, and a field with a wide cut edge. line: its outline from the left foot round. seen: as much of it as posts and the panel before it leave free, so that frame and field sit in the middle of that. groove: its colour, if dust and old oil have made it darker than the rest."""
    rows = [[(x, y, z) for x, y in line]] + [[(x, y, z + out) for x, y in inset(seen or line, far)] for far, out in ((frame, 0), (frame + 0.010, -0.017), (frame + 0.042, 0.005))]; n = len(line); v = [p for r in rows for p in r]; band = [[(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for k in range(n)] for j in range(3)]
    add(v, band[0] + (band[1] if not groove else []) + band[2] + [tuple(3 * n + k for k in range(n))], col, keep=True)
    if groove: add(v, band[1], groove, keep=True)


def soft_edge(x0, x1, high, r, step=0.09, fade=False, swing=0.40):
    """How far something reaches that damp or dust has drawn: points from x0 to x1 and a height at each that swings slowly and never goes over `high`. swing: by how much of it. fade: it runs out at both ends."""
    n = max(4, round((x1 - x0) / step)); waves = [(k, r.uniform(0, 6.283), 1 / k ** 0.6) for k in (1, 2, 3)]; much = sum(a for *_, a in waves); long = 1.4 + 2.2 * (x1 - x0); out = []
    for i in range(n + 1): t = i / n; q = 1 - swing * 0.6 + swing * sum(a * math.sin(k * long * t + b) for k, b, a in waves) / much; out.append((x0 + (x1 - x0) * t, high * min(1, q) * (math.sin(math.pi * t) ** 0.6 if fade else 1)))
    return out


def hangs(x0, x1, top, high, z, col, r, **how):
    """What rain has carried down a wall from an edge: a mark without a height of its own."""
    with numbered(THIN): flat([(x1, top), (x0, top)] + [(x, top - h) for x, h in soft_edge(x0, x1, high, r, **how) if h > 0.002], z, col)


def oblong(x0, x1, y0, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def turned(profile, x, z, a0, a1, n, col='woodDark'):
    """A turned post of which only the side towards the street is drawn: from a0 to a1 degrees, 0 looks to the street and -90 to the left."""
    ways = [math.radians(a0 + (a1 - a0) * k / n) for k in range(n + 1)]; m = n + 1; add([(x + r * math.sin(a), y, z + r * math.cos(a)) for r, y in profile for a in ways], [(j * m + k, j * m + k + 1, (j + 1) * m + k + 1, (j + 1) * m + k) for j in range(len(profile) - 1) for k in range(n)], col, smooth=True, keep=True)


# ---- the wall ------------------------------------------------------------------------------------------------------------

def brick_face(y0, y1, holes):
    """One storey of the wall in one piece, with holes (from x, from y, to x, to y). Its faces meet corner to corner, so that no light shines through between them."""
    ys = sorted({y0, y1, *[h[i] for h in holes for i in (1, 3) if y0 < h[i] < y1]}); rows = []
    for a, b in zip(ys, ys[1:]):
        x, free = -HALF_, []
        for p, q in sorted((h[0], h[2]) for h in holes if h[1] < (a + b) / 2 < h[3]):
            if p > x: free.append((x, p))
            x = max(x, q)
        rows.append(free + [(x, HALF_)] * (x < HALF_))
    ids, f = {}, []; corner = lambda x, y: ids.setdefault((round(x, 4), round(y, 4)), len(ids)); ends = [sorted({x for r in rows[max(k - 1, 0):k + 1] for s in r for x in s}) for k in range(len(ys))]
    for k, row in enumerate(rows):
        for a, b in row:
            round_ = [corner(x, ys[k]) for x in ends[k] if a <= x <= b] + [corner(x, ys[k + 1]) for x in reversed(ends[k + 1]) if a <= x <= b]
            if len(round_) == 4: f.append(tuple(round_)); continue
            m = corner((a + b) / 2, (ys[k] + ys[k + 1]) / 2 + 1e-4); f += [(m, p, q) for p, q in zip(round_, round_[1:] + round_[:1])]
    add([(x, y, 0) for x, y in ids], f, 'brickOld', keep=True)


def low_arch(wide, foot, rise, n=8):
    """The line of a flat arch, from its right foot over the crown to the left."""
    r = (wide * wide / 4 + rise * rise) / (2 * rise); half = math.asin(wide / 2 / r); return [(r * math.sin(half * (1 - 2 * k / n)), foot + rise - r + r * math.cos(half * (1 - 2 * k / n))) for k in range(n + 1)]


def wall():
    """The face of the house with everything that is cut into it, and the edge of its roof."""
    crown = UPPER[1] + 0.12; slim = [(1.68, UPPER[0], 2.02, 8.95)]
    # Where a sheet of plaster lies on it for certain, nothing of the wall is drawn.
    with weight(LOW): brick_face(0, 3.2, [(SHOP[0], 0, SHOP[1], SHOP_HIGH), (DOOR[0], STEP_HIGH - 0.03, DOOR[1], DOOR_TOP), (SHOP[1], 0.72, HALF_, 3.2), (0.0, 2.48, SHOP[1], 3.2)])
    with weight(LOFTY):
        brick_face(3.2, CORNICE + 0.02, [(-LONG + 0.03, 3.75, LONG - 0.03, 6.40), (-HALF_, 3.2, -2.74, 5.15), (-HALF_, 7.45, -2.60, CORNICE), (2.10, 7.50, HALF_, CORNICE), *slim, *[(x - w / 2, UPPER[0], x + w / 2, crown) for x, w in WINDOWS]])
        for x, w in WINDOWS:          # the corners between the straight hole and the arch
            line = [(x + p, y) for p, y in low_arch(w, UPPER[1], 0.12)]; half = len(line) // 2; flat([*line[:half + 1], (x + w / 2, crown)], 0, 'brickOld'); flat([*line[half:], (x - w / 2, crown)], 0, 'brickOld')
        flat([(2.02, 8.65), (1.96, 8.80), (1.85, 8.95), (2.02, 8.95)], 0, 'brickOld'); flat([(1.85, 8.95), (1.74, 8.80), (1.68, 8.65), (1.68, 8.95)], 0, 'brickOld')
        # The cornice: a course that stands out a little, one of bricks laid across the corner, which makes a line of teeth, and two that throw the rain off the wall.
        for k, high, out, less in ((0, 1.1, 0.028, 0), (2, 1.1, 0.060, 0.005), (3, 2, 0.105, 0)): bar(-HALF_ + less, HALF_ - less, CORNICE + k * COURSE, CORNICE + (k + high) * COURSE, 0, out, 'brickOld', 0.007, 'lr')
        n = 38; step = 2 * HALF_ / n; a, b = CORNICE + COURSE, CORNICE + 2 * COURSE; add([(-HALF_ + k * step / 2, y, 0.052 if k % 2 else 0.004) for k in range(2 * n + 1) for y in (a, b)], [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(2 * n)] + [(4 * k, 4 * k + 4, 4 * k + 2) for k in range(n)], 'brickOld', keep=True)
        top = CORNICE + 5 * COURSE; panel((-HALF_, top, 0.013), (1, 0, 0), (0, 1, 0), 2 * HALF_, TOP_EDGE - 0.06 - top, PLASTER); bar(-HALF_, HALF_, TOP_EDGE - 0.06, TOP_EDGE, -0.25, 0.035, 'cementPale', 0.012, 'lr')
    # The low walls round its roof, which show over the lower house beside it and from the dome of the pavilion.
    with weight(FAR_OFF):
        for s in (-1, 1): box(0.23, 1.0, BACKS - FRONTS - 0.25, s * (HALF_ - 0.115), 9.35, -(BACKS - FRONTS + 0.25) / 2, 'limeGrey', skip='b')
        panel((-HALF_, 9.35, -0.25), (1, 0, 0), (0, 0, 1), 2 * HALF_, 0.20, 'cementDark'); panel((HALF_ - 0.23, 9.35, -0.23), (-1, 0, 0), (0, 1, 0), 2 * HALF_ - 0.46, 1.0, 'limeGrey'); panel((-HALF_ + 0.23, 9.50, -0.23), (1, 0, 0), (0, 0, -1), 2 * HALF_ - 0.46, BACKS - FRONTS - 0.23, 'cementDark')


def coat(corners, r):
    """Plaster that is still on the wall, as thick as a finger, and round it, where it has broken off, the first coat that held out a little longer. corners: x, y, and whether the edge from there to the next is a broken one."""
    line = []
    for (x, y, broken), (u, v, _) in zip(corners, corners[1:] + corners[:1]):
        long = math.hypot(u - x, v - y); n = max(2, round(long / 0.17)) if broken else 1; nx, ny = (v - y) / long, (x - u) / long; line.append((x, y, broken, nx, ny))
        for k in range(1, n): off = r.uniform(-0.055, 0.045) * (1.35 if k % 2 else 0.7); t = (k + r.uniform(-0.28, 0.28)) / n; line.append((x + (u - x) * t + nx * off, y + (v - y) * t + ny * off, True, nx, ny))
    prism([(x, y) for x, y, *_ in line], 0.014, z=0.014, col=PLASTER, caps='f'); v, f, n = [], [], len(line); far = [r.uniform(0.012, 0.075) for _ in line]
    for k, (x, y, broken, nx, ny) in enumerate(line):
        if not broken: continue
        u, w, more, mx, my = line[(k + 1) % n]; a, b = far[k] if line[k - 1][2] else 0.0, far[(k + 1) % n] if more else 0.0; i = len(v); p, q = (x + nx * a, y + ny * a), (u + (mx if more else nx) * b, w + (my if more else ny) * b)
        v += [(x, y, 0.006), (*p, 0.006), (*q, 0.006), (u, w, 0.006), (*p, 0), (*q, 0)]; f += [(i, i + 1, i + 2, i + 3), (i + 1, i + 4, i + 5, i + 2)]
    add(v, f, 'greyPlaster', keep=True)


def plastered():
    """Where the plaster holds: round the shop, beside the gallery, and high up under the cornice. Where rain, damp and people reach, the brick is bare."""
    r = random.Random(71); H = HALF_; s0, s1 = SHOP
    with weight(LOW): coat([(H, 0.52, True), (s1 + 0.33, 0.30, True), (s1, 0.44, False), (s1, SHOP_HIGH + 0.05, False), (s0, SHOP_HIGH + 0.05, False), (s0, 0.62, True), (-0.10, 0.86, True), (-0.16, 2.10, True), (-0.40, 2.72, True), (-0.18, 3.30, True), (1.30, 3.42, True), (2.62, 3.36, True), (2.75, 3.95, True), (H, 4.55, False)], r)
    with weight(LOFTY):
        coat([(-H, 2.52, True), (-2.86, 2.66, True), (-2.52, 2.95, True), (-2.63, 3.50, False), (-2.63, 5.30, True), (-H, 5.95, False)], r)
        coat([(-H, 6.85, True), (-2.74, 7.05, True), (-2.42, 7.62, True), (-2.30, 8.62, True), (-2.12, 9.16, True), (-1.20, 9.10, True), (-0.80, CORNICE, False), (-H, CORNICE, False)], r)
        coat([(1.12, CORNICE, True), (1.30, 8.50, True), (1.16, 7.95, True), (1.42, 7.55, True), (1.655, 7.45, False), (1.655, 8.66, False), (1.72, 8.82, False), (1.85, 8.985, False), (1.98, 8.82, False), (2.045, 8.66, False), (2.045, 7.36, True), (2.62, 7.10, True), (H, 6.72, False), (H, CORNICE, False)], r)


def weather():
    """What water has done: a skim of cement along the foot of the wall, where damp has eaten the plaster, a dark band and runs under the cap of the roof edge, soot below the cornice, and damp brick below the sills."""
    r = random.Random(72); cap, on = TOP_EDGE - 0.06, 0.017          # every layer 4 mm over the one below, or they flicker
    with weight(LOW), numbered(THIN):
        for x0, x1, high in ((-HALF_, STEP[0], 0.50), (STEP[1], SHOP[0], 0.33), (SHOP[1], HALF_, 0.26)):
            line = soft_edge(x0, x1, high, r, 0.07, swing=0.22); n = len(line)          # its face and its thin upper edge are one body, so that they share one light
            add([(x, 0, 0.007) for x, _ in line] + [(x, h, 0.007) for x, h in line] + [(x, h + 0.008, 0) for x, h in line], [(j * n + k, j * n + k + 1, (j + 1) * n + k + 1, (j + 1) * n + k) for j in range(2) for k in range(n - 1)], 'greyPlaster', keep=True)
    with weight(LOFTY):
        hangs(-HALF_, HALF_, cap, 0.30, on, 'limeGrey', r, step=0.16)
        for x, wide, long in ((-2.40, 0.62, 0.62), (-0.50, 0.95, 0.44), (2.72, 0.70, 0.56)): hangs(x - wide / 2, x + wide / 2, cap, long, on + 0.004, 'greyPlaster', r, step=wide / 9, fade=True)
        for x0, x1, high in ((-HALF_, -2.10, 0.30), (1.32, HALF_, 0.24)): hangs(x0, x1, CORNICE, high, 0.018, 'limeGrey', r, step=0.13)
        # Under each end of a sill the water runs down the brick, and the brick there stays darker.
        for x, w in WINDOWS:
            for s, long in ((-1, 0.62), (1, 0.44)): m = x + s * (w / 2 - 0.02); hangs(m - 0.13, m + 0.13, UPPER[0] - 0.075, long, 0.004, 'brickSoot', r, step=0.035, fade=True)
        # One place where the roof edge has lost its plaster, from the cornice up as far as the rain splashes.
        with numbered(THIN): foot = CORNICE + 5 * COURSE; top = soft_edge(1.42, 2.62, 0.42, r, 0.10, fade=True); [flat([(1.42 - more, foot), (2.62 + more, foot)] + [(2.02 + (x - 2.02) * (1 + more), foot + h + more * 0.7 + r.uniform(-0.018, 0.018)) for x, h in reversed(top)], on + z, col) for more, z, col in ((0.035, 0, 'greyPlaster'), (0, 0.004, 'brickOld'))]


# ---- the ground floor ----------------------------------------------------------------------------------------------------

def shop():
    """The tailor's shop, shut: a cement sill, the shutter on it, a timber over the opening, and a painted board flat on the plaster."""
    m, w = (SHOP[0] + SHOP[1]) / 2, SHOP[1] - SHOP[0]
    with at(m, 0, 0):
        with weight(LOW):
            reveal(-w / 2, w / 2, 0, SHOP_HIGH, DEEP_IN, 'greyPlaster'); box(w + 0.03, SILL, 0.13, 0, 0, -0.052, 'cement', c=0.012, skip='bk')
            with weight(0): panel((-w / 2, SILL, -DEEP_IN), (1, 0, 0), (0, 1, 0), w, SHOP_HIGH - SILL, 'black')          # nobody looks through a slit into nothing
            with at(0, SILL, 0): shut_shop(w - 0.012, SHOP_HIGH - SILL, 'rust')
        n = round((SHOP_HIGH - SILL) / 0.077); p = (SHOP_HIGH - SILL) / n; half = w / 2 - 0.055
        with weight(LOW), numbered(THIN):
            # The hollow between two slats is too narrow for the light to find, so it has the colour of what gathers in it.
            for k in range(1, n): y = SILL + k * p; panel((-half, y - 0.0065, -0.0935), (1, 0, 0), (0, 1, 0), 2 * half, 0.013, 'rustDark')
            # Dust from the street lies on the lowest slats, and where hands have pushed it up for thirty years the paint is thin.
            for k in range(4): panel((-half, SILL + (k + 0.17) * p, -0.084), (1, 0, 0), (0, 1, 0), 2 * half, 0.61 * p, 'farBrick')
            for k, x, long in ((9, -0.52, 0.30), (10, -0.38, 0.17), (10, 0.36, 0.34), (11, 0.47, 0.14), (8, 0.55, 0.19)): y = SILL + (k + 0.42) * p; flat([(x - long / 2, y), (x + long * 0.42, y - 0.002), (x + long / 2, y + 0.006), (x + long * 0.3, y + 0.013), (x - long * 0.4, y + 0.011)], -0.080, 'wallHall')
        with weight(THING): bar(-w / 2 - 0.16, w / 2 + 0.16, SHOP_HIGH, SHOP_HIGH + 0.105, 0, 0.030, 'woodDark', 0.006, 'lr')
        with weight(THING): [upright(x, 2.532, 2.968, 0.045, 0.013, 0.022, 'woodDark') for x in (-0.44, 0.44)]
        with weight(THING), at(0, 2.56, 0.0205): board(1.3, 0.38, 'TAILORS', 'boardGreen', 'ivory')          # nailed to two laths
        with weight(THING), at(0.93, 2.70, 0.0145): wall_bulb(8, 'metalDark')          # the shopkeeper leaves it on at night


def step():
    """The brick step people sit on in the evening: bricks laid on edge round its rim, flat ones between them, and before it a low step of two stones."""
    m, w = (STEP[0] + STEP[1]) / 2, STEP[1] - STEP[0]; r = random.Random(74); high, long = 0.113, 0.225
    def brick(wide, front, corner=0):
        """One brick on edge whose worn end looks to +z: its top, the round edge, the end, and as much of its two sides as the joint lets one see. corner: the side of it that is free, -1 left or 1 right."""
        t = 0.007; y = front - 0.002; h = wide / 2 - 0.0025; side = [(0, y), (long - 0.012, y), (long, y - 0.012), (long, -high + front)]; low = [(0, y - t), (long - 0.012 - t * 0.6, y - t), (long - t, y - 0.012 - t), (long - t, -high + front)]; v = [(x, q, z) for x, line in ((-h, low), (-h + t, side), (h - t, side), (h, low)) for z, q in line]; free = {0: [], -1: [(0, 16, 3, 2, 1)], 1: [(12, 13, 14, 15, 17)]}[corner]; v += [(-h, front - high, 0), (h, front - high, 0)] if corner else []
        add(v, [(4 * j + k, 4 * j + k + 1, 4 * j + k + 5, 4 * j + k + 4) for j in range(3) for k in range(3)] + free, r.choice(('brickOne', 'brickOne', 'terracotta', 'farBrick')), smooth=True, keep=True)
    with at(m, 0, 0), weight(HANDY):
        box(w - 0.09, STEP_HIGH - high, STEP_DEEP - 0.045, 0, 0, (STEP_DEEP - 0.045) / 2, 'brickOld', c=0.008, skip='bkt'); panel((-w / 2 + 0.012, STEP_HIGH - high, STEP_DEEP - 0.012), (0, 0, -1), (1, 0, 0), STEP_DEEP - 0.012, w - 0.024, 'cementDark')
        panel((-w / 2 + long, STEP_HIGH - 0.004, STEP_DEEP - long), (1, 0, 0), (0, 0, -1), w - 2 * long, STEP_DEEP - long, 'yardBrick')
        for x, wide, less, turn in ((-0.2795, 0.741, 0, 0), (0.3725, 0.555, 0.004, 0.4)): box(wide, LOWER[1] - less, LOWER[0] + 0.045, x, 0, STEP_DEEP + LOWER[0] / 2 - 0.0225, 'stone', c=0.013, skip='bk', ry=turn)
        n = 27
        for k in range(n):
            with at(-w / 2 + (k + 0.5) * w / n, STEP_HIGH, STEP_DEEP - long): brick(w / n, -0.005 * math.sin(math.pi * (k + 0.5) / n) - r.uniform(0, 0.003), {0: -1, n - 1: 1}.get(k, 0))
        n = 7; deep = STEP_DEEP - long
        for s in (-1, 1):
            for k in range(n):
                with at(s * (w / 2 - long), STEP_HIGH, (k + 0.5) * deep / n, ry=s * 90): brick(deep / n, -r.uniform(0, 0.003))


def door():
    """Two old leaves in a dark frame, a chain ring on one of them, and over them a light behind wooden bars."""
    m, w = (DOOR[0] + DOOR[1]) / 2, DOOR[1] - DOOR[0]; up = DOOR_TOP - STEP_HIGH; f = 0.07; low = DOOR_HIGH; z0, z1 = -DEEP_IN - 0.025, -DEEP_IN + 0.0495; free = w / 2 - 0.006 - f
    with at(m, STEP_HIGH, 0):
        with weight(LOW): reveal(-w / 2, w / 2, 0, up, DEEP_IN + 0.045, 'greyPlaster')
        with weight(0): panel((-w / 2, 0, -DEEP_IN - 0.043), (1, 0, 0), (0, 1, 0), w, up, 'black')          # nobody looks past the frame into nothing
        with weight(DOOR_LIGHT):
            for s in (-1, 1): upright(s * (free + f / 2), 0, up, f, z0, z1, c=0.006)
            bar(-free, free, low - f, low, z0, z1 - 0.002, c=0.006); bar(-free, free, up - f, up - 0.005, z0, z1 - 0.002, c=0.006); sheet(2 * free, up - f - low, 0, (up - f + low) / 2, z0 + 0.012, 'shade', uv=False, glow=2)
            for k in range(1, 9): upright(-free + k * 2 * free / 9, low, up - f, 0.018, z0 + 0.02, z1 - 0.012)
            bar(-free, free, (low + up - f) / 2 - 0.011, (low + up - f) / 2 + 0.011, z0 + 0.02, z1 - 0.018)
            # Three panels to a leaf, the lowest a little higher than the others. One leaf shuts over the other with a strip.
            rows = (0.006, 0.76, 1.42, low - f + 0.002)
            for s in (-1, 1):
                for a, b in zip(rows, rows[1:]): raised(oblong(*sorted((s * 0.0015, s * free)), a, b), -DEEP_IN + 0.0225, frame=0.062, groove='woodDark')
            upright(0.006, 0.006, low - f, 0.038, -DEEP_IN + 0.0215, -DEEP_IN + 0.034, 'wood', 0.004)
        with weight(THING), numbered(SLICK), at(0.062, 1.09, -DEEP_IN + 0.0225): cyl(0.024, 0.007, 0, 0, 0, 'rust', 12, rx=90, caps='t'); tube([(0.040 * math.cos(a), -0.034 + 0.040 * math.sin(a), 0.017) for a in [2 * math.pi * k / 14 for k in range(14)]], 0.006, 'rust', 6, closed=True)
    with weight(THING):
        bar(m - w / 2 - 0.15, m + w / 2 + 0.15, DOOR_TOP, DOOR_TOP + 0.105, 0, 0.022, 'woodDark', 0.006, 'lr')
        with at(DOOR[0] - 0.35, 2.35, 0): wall_bulb(7)


# ---- what hangs at the end of the wall -----------------------------------------------------------------------------------------

def drain(x, top, out, joints, clamps):
    """A grey drain pipe from the ground to where it comes out of the wall: the wider ends in which the next length sits, iron clamps, and at its foot a branch with a white lid."""
    r = 0.055
    with numbered(SLICK), at(x, 0, out):
        tube([(0, 0.0, 0), (0, top - 0.09, 0), (0, top - 0.026, -0.026), (0, top, -out)], r, 'pipe', 12, ends=False)
        for y in joints: lathe([(r, -0.054), (r * 1.09, -0.050), (r * 1.09, 0.054)], 0, y, 0, 'pipe', 12)
        for y in clamps: lathe([(r + 0.005, -0.013), (r + 0.005, 0.013)], 0, y, 0, 'metalDark', 12); box(0.022, 0.026, max(out - r, 0.01) + 0.01, 0, y - 0.013, -(out + r) / 2, 'metalDark', skip='kf')
        with at(0, 0.10, 0, rx=52): lathe([(0.048, 0.04), (0.048, 0.10)], col='pipe', seg=12); lathe([(0.048, 0.10), (0.0595, 0.10), (0.0595, 0.122), (0, 0.122)], col='ivory', seg=16)          # the lid is a body of its own, or it would be as dark as the inside of the pipe


def at_the_end():
    """Four gas meters, two over two and none in line, and the pair of drain pipes beside them."""
    with weight(THING):
        a, b, mid = METERS + 0.120, METERS - 0.120, METERS
        # Each with the pipe that feeds it: where that comes up, how far before the wall, and at which neck it ends.
        for x, y, pipe, before, neck, col in ((a, 1.00, mid, 0.030, -1, 'metal'), (b, 1.07, mid + 0.004, 0.100, 1, 'steelBlue'), (a, 1.52, a + 0.120, 0.030, 1, 'metal'), (b, 1.61, b - 0.120, 0.045, -1, 'metal')):
            with at(x, y, 0): gas_meter(y, (pipe - x, before, neck), col)
        with numbered(AIRY): tube([(b + 0.035, -0.01, 0.055), (b + 0.020, 0.36, 0.045)], 0.0165, 'hose', 7)
    with weight(LOW): drain(PIPES + 0.070, 6.72, 0.078, (0.77, 3.77), (1.10, 2.35, 4.9)); drain(PIPES - 0.070, 9.10, 0.088, (0.42, 3.42, 6.42), (1.55, 2.80, 5.2, 7.9))


# ---- the gallery ---------------------------------------------------------------------------------------------------------

def arch_board(w):
    """The board over a bay: a flat arch of five small arcs, and under each of its feet a small nose that hangs beside the post."""
    h = w / 2; nose = [(h, SPRING - 0.17), (h - 0.040, SPRING - 0.145), (h - 0.054, SPRING - 0.095), (h - 0.028, SPRING - 0.055), (h - 0.034, SPRING - 0.030)]; line, foot = arch(w - 0.12, 1.10, 5, CROWN - SPRING - 0.05, seg=5); line = nose + [(x, SPRING + y - foot) for x, y in line] + [(-x, y) for x, y in reversed(nose)]
    flat([*line, (-h, BEAM + 0.01), (h, BEAM + 0.01)], -0.020, 'woodDark'); lining(0, line[0][1], [(x, y - line[0][1]) for x, y in line], -0.020, -0.060, 'woodDark')


def bay(w, wide=True, open_=False, plain=False):
    """What stands between two posts, its middle at 0 and the fronts of the posts at z 0: panels below, three more that slide one behind the other, the arch before them, and a band of small panes. plain: the end that only the gate sees."""
    h = w / 2; g = h + 0.012; q = h + POST / 2 - 0.004          # the panels that slide reach behind the thin necks of the posts
    for a, b in ((-g, 0), (0, g)) if wide else ((-g, g),): raised(oblong(a, b, 3.79, 4.47), -0.040, frame=0.062)
    raised(oblong(-q, q, 4.53, 4.90), -0.065, oblong(-h, h, 4.53, 4.90)); up = 4.875
    if open_:
        # The uppermost panel is let down behind the middle one, and one of its cords has given way.
        raised(oblong(-q, q, up, 5.22), -0.077, oblong(-h, h, 4.90, 5.22))
        with at(0, up + 0.065, 0, rz=1.3): raised(oblong(-q, q, -0.02, 0.335), -0.095)
        back = -0.33; panel((-g, 5.12, back), (1, 0, 0), (0, 1, 0), 2 * g, BEAM - 5.12, 'shade', glow=2); panel((-g, BEAM - 0.012, back), (1, 0, 0), (0, 0, 1), 2 * g, -0.09 - back, 'cream', glow=1)
        for s in (-1, 1): upright(s * (h + 0.022), 5.10, BEAM, 0.066, -0.13, -0.100, 'wood'); panel((s * g, 5.12, back if s > 0 else -0.09), (0, 0, s), (0, 1, 0), -0.09 - back, BEAM - 5.12, 'wood')
        # A rail across it with a curtain drawn half open, so that one sees a room there and not a lit sheet.
        bar(-g, g, 5.560, 5.582, -0.212, -0.190, 'woodDark'); n = 14
        for side, col in ((0, 'cream'), (1, 'beige')):          # its folds are two shades, because what glows throws no shadow on itself
            fold = lambda k: (g - 0.92 * g * k / n, g - 0.66 * g * k / n, -0.200 + 0.010 * (k % 2)); add([p for k in range(side, n, 2) for q in (k + 1, k) for a, b, z in (fold(q),) for p in ((b, 5.12, z), (a, 5.562, z))], [(4 * i, 4 * i + 2, 4 * i + 3, 4 * i + 1) for i in range(n // 2)], col, glow=2, keep=True)
    else:
        top = lambda k, foot: [(-k, foot), (k, foot), (k, 5.36), (k * 0.84, 5.55), (k * 0.44, 5.70), (-k * 0.44, 5.70), (-k * 0.84, 5.55), (-k, 5.36)]; raised(oblong(-q, q, up, 5.23), -0.077, oblong(-h, h, 4.90, 5.23)); raised(top(q, 5.205), -0.089, top(h, 5.23))
    if plain: return
    arch_board(w + 0.02); a, b = BEAM + 0.07, 6.07
    if not wide: raised(oblong(-g, g, a, b), -0.030, frame=0.040); return
    line = oblong(-g, g, a, b); inner = inset(line, 0.030); n = 4; add([(x, y, z) for ring_, z in ((line, -0.030), (inner, -0.030), (inner, -0.062)) for x, y in ring_], [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(2) for k in range(n)], 'woodDark', keep=True)
    x0, y0, x1, y1 = *inner[0], *inner[2]; sheet(x1 - x0, y1 - y0, 0, (y0 + y1) / 2, -0.062, 'shade' if open_ else 'paneDark', uv=False, glow=2 if open_ else 0); cell = (x1 - x0) / 8
    for k in range(1, 8): upright(x0 + k * cell, y0, y1, 0.013, -0.060, -0.040)
    for k in range(8): y = y0 + (y1 - y0) * (0.36 if k % 2 else 0.64); add([(x, q, -0.044) for x, q in oblong(x0 + k * cell, x0 + (k + 1) * cell, y - 0.006, y + 0.006)], [(0, 1, 2, 3)], 'woodDark', keep=True)


def bracket(x):
    """Three rounded steps, each longer than the one below, right under a post."""
    prism([(0, 3.04), (0.09, 3.055), (0.15, 3.12), (0.15, 3.20), (0.28, 3.235), (0.37, 3.31), (0.37, 3.41), (0.55, 3.445), (0.70, 3.52), (0.78, 3.66), (0, 3.66)], 0.09, x - 0.045, 0, 0, 'woodDark', ry=-90)


TURNING = ((0.054, 4.53), (0.054, 4.585), (0.034, 4.615), (0.051, 4.77), (0.035, 5.08), (0.052, 5.11), (0.052, 5.14), (0.036, 5.165), (0.056, 5.235))          # a post between the rail and the arches: radius and height


def gallery():
    front, mid = OUT, OUT - POST / 2
    with numbered(SLICK), weight(CARVED): [bracket(x) for x in POSTS]
    with weight(CARVED):
        n = 5
        for k in range(n): d = (OUT - 0.03) / n; box(2 * LONG - 0.02, 0.03, d - 0.007, 0, 3.655, (k + 0.5) * d, 'wood', skip='tlr')
        with weight(0), numbered(AIRY): add([(-LONG, 3.689, 0), (LONG, 3.689, 0), (LONG, 3.689, OUT - 0.03), (-LONG, 3.689, OUT - 0.03)], [(0, 1, 2, 3)], 'black', keep=True)          # dark over the gaps between the boards
        # Beams and rails that go through from end to end, with the posts standing before them; the one that arms lean on is worn pale. Those of the end that is seen from the door meet them at the corner.
        rows = ((3.62, 3.785, 0.012, 0.010, 'woodDark'), (3.775, 3.815, 0.034, 0.012, 'woodDark'), (4.455, 4.54, 0.040, 0.016, 'wood'), (BEAM, BEAM + 0.075, 0.0, 0.010, 'woodDark'), (6.065, 6.265, 0.0, 0.010, 'woodDark'))          # the last stays under the boards of the eave
        for y0, y1, out, c, col in rows: bar(-LONG - out, LONG + out, y0, y1, 0.70, front + out, col, c, 'lr')
        for side in (-1, 1):
            with at(side * LONG, 0, 0, ry=side * 90):
                for y0, y1, out, c, col in rows: bar(*((0, 0.70) if side < 0 else (-0.70, 0)), y0, y1, -0.14, out, col, c)
                upright(-side * 0.023, 3.80, 6.08, 0.055, -0.10, 0.010)          # the half post at the wall
        for k, x in enumerate(POSTS):
            first, last = k == 0, k == 5; c = 0.012
            for y0, y1 in ((3.80, 4.545), (5.23, 6.08)):
                if not (first or last): upright(x, y0, y1, POST, front - 0.10, front + 0.010, c=c); continue
                s = -1 if first else 1; v = [(s * p, z) for p, z in ((-0.055, front - 0.10), (-0.055, front + 0.010 - c), (-0.055 + c, front + 0.010), (0.065 - c, front + 0.010), (0.065, front + 0.010 - c), (0.065, front - 0.10), (-0.055, front - 0.10))]; m = len(v); q = [(j, j + 1, m + j + 1, m + j) for j in range(m - 1)]
                add([(x + p, y, z) for y in (y0, y1) for p, z in v], q if s > 0 else [tuple(reversed(f)) for f in q], 'woodDark', keep=True)
            turned(TURNING, x, mid, -190 if first else -100, 190 if last else 100, 10 if first or last else 7)
        for k, (a, b) in enumerate(zip(POSTS, POSTS[1:])):
            with at((a + b) / 2, 0, front): bay(b - a - POST, 0 < k < 4, k in OPEN)
        deep = OUT - POST - 0.055
        with at(-LONG, 0, 0.055 + deep / 2, ry=-90): bay(deep, False)
        with at(LONG, 0, 0.055 + deep / 2, ry=90): bay(deep, False, plain=True)


def sag_of(x): return 0.020 * math.sin(math.pi * (x / 5.5 + 0.5)) ** 2


def eave():
    """Ribbed iron on boards, falling to the street, and under its edge a board sawn into teeth like drawn out pears. It has sunk a little in the middle, and one tooth is gone."""
    half = 2.75; n = 100; y = lambda z: EAVE - FALL * z
    with weight(LOFTY):
        # Each rib in two shades, because it is narrower than the light can draw. From the lower edge up the zinc is gone and they have rusted, one further than the next.
        end = REACH + 0.022; r = random.Random(76); eaten = [end - h + r.uniform(-0.05, 0.04) for _, h in soft_edge(0, 2 * half, 0.34, r, 2 * half / n)]; spot = lambda k, z: (-half + 2 * half * k / n, y(z) + 0.034 + (0.009 if k % 2 else -0.009) - sag_of(-half + 2 * half * k / n) * z / end, z)
        for side, whole, worn in ((0, 'ironWorn', 'rust'), (1, 'ironOld', 'rustDark')):
            for upper in (True, False):
                v = [p for k in range(side, n, 2) for z in ((0, eaten[k]) if upper else (eaten[k], end)) for p in (spot(k, z), spot(k + 1, z))]; add(v, [(4 * i, 4 * i + 2, 4 * i + 3, 4 * i + 1) for i in range(len(v) // 4)], whole if upper else worn, keep=True)
        m = 10; under = [(-half + 2 * half * k / m, z) for z in (0, REACH - 0.02) for k in range(m + 1)]; add([(x, y(z) - (sag_of(x) if z else 0), z) for x, z in under], [(k, k + 1, m + 2 + k, m + 1 + k) for k in range(m)], 'wood', keep=True)
        for s in (-1, 1): prism([(0, y(0) - 0.05), (REACH, y(REACH) - 0.05), (REACH, y(REACH) + 0.045), (0, y(0) + 0.045)], 0.022, s * (half + 0.011) - 0.011, 0, 0, 'rust', ry=-90)
        teeth = 44; p = 2 * half / teeth; top = y(REACH) + 0.028; root = y(REACH) - 0.075; line = []
        for k in range(teeth):
            x = -half + k * p; low = root - sag_of(x); line += [(x, low), (x + p / 2, low - 0.02)] if k == 31 else [(x, low), (x + 0.12 * p, low - 0.058), (x + p / 2, low - 0.112), (x + 0.88 * p, low - 0.058)]
        line += [(half, root)] + [(half - 2 * half * k / 10, top - sag_of(half - 2 * half * k / 10)) for k in range(11)]; flat(line, REACH, 'rust')
        with at(0, 0, REACH - 0.012, ry=180): flat([(-x, q) for x, q in line], 0, 'rust')


# ---- the second floor ----------------------------------------------------------------------------------------------------

def lattice(x0, x1, y0, y1, step, z, col='rust'):
    """Laths that cross at a slant, one row behind the other."""
    for way, deep in ((1, 0), (-1, -0.006)):
        v, f = [], []; low = min(x0 * way, x1 * way); high = max(x0 * way, x1 * way); c = low + y0 + step / 2; t = 0.0085 * math.sqrt(2)
        while c < high + y1:
            a, b = max(low, c - y1), min(high, c - y0)          # the line where x and y make c, as far as it lies in the opening
            if b - a > 0.02: k = len(v); v += [(way * p, c - p + s * t, z + deep) for p, s in ((a, -1), (b, -1), (b, 1), (a, 1))]; f.append((k, k + 1, k + 2, k + 3) if way > 0 else (k + 3, k + 2, k + 1, k))
            c += step
        add(v, f, col, keep=True)


def voussoirs(x, line, n, high, out, r):
    """Bricks set on their edge round a flat arch, in light mortar."""
    half = line[0][0]; rise = max(p[1] for p in line) - line[0][1]; rad = (half * half + rise * rise) / (2 * rise); cy = line[0][1] + rise - rad; full = math.asin(half / rad) * 1.06; place_ = lambda a, q: (x + q * math.sin(a), cy + q * math.cos(a))
    with numbered(THIN): flat([place_(full * (1 - 2 * k / 6), rad) for k in range(7)] + [place_(-full * (1 - 2 * k / 6), rad + high) for k in range(7)], 0.004, 'brickPale')
    for k in range(n):
        a, b = -full + 2 * full * k / n, -full + 2 * full * (k + 1) / n; g = 0.0035 / rad; a, b = a + g, b - g; z = out - r.uniform(0, 0.004); q = [place_(a, rad), place_(b, rad), place_(b, rad + high - 0.006), place_(a, rad + high - 0.006)]; add([(*p, 0.002) for p in q] + [(*p, z) for p in q], [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], r.choice(('brickOne', 'terracotta', 'farBrick')), keep=True)


def second_floor():
    r = random.Random(75); low, spring = UPPER
    with weight(LOFTY):
        for x, w in WINDOWS:
            h, f = w / 2, 0.06; line = low_arch(w, spring, 0.12); z0, z1 = -DEEP_IN, -DEEP_IN + 0.04
            lining(x, low, [(p, y - low) for p, y in line], 0, -DEEP_IN - 0.03, 'greyPlaster'); panel((x - h, low, 0), (1, 0, 0), (0, 0, -1), w, DEEP_IN + 0.03, 'stone'); bar(x - h - 0.08, x + h + 0.08, low - 0.075, low, 0, 0.055, 'stone', 0.010, 'lr')
            panel((x - h, low, -DEEP_IN - 0.03), (1, 0, 0), (0, 1, 0), w, spring + 0.12 - low, 'paneDark'); lattice(x - h + f / 2, x + h - f / 2, low + f / 2, spring + 0.11, 0.105, z0 + 0.018)
            for s in (-1, 1): upright(x + s * (h - f / 2 + 0.005), low, spring + 0.02, f, z0, z1, 'rust')
            for s in (-1, 1): upright(x + s * w / 6, low, spring + 0.11, 0.045, z0, z1 - 0.009, 'rust')
            bar(x - h, x + h, low - 0.005, low + f, z0, z1 - 0.005, 'rust'); bar(x - h, x + h, 7.98, 8.03, z0, z1 - 0.014, 'rust'); flat([(x + p, y) for p, y in line] + [(x + p * 0.93, y - f) for p, y in reversed(line)], z1 + 0.0045, 'rust'); voussoirs(x, line, 17, 0.215, 0.012, r)
        line = [(0.17, 8.65), (0.11, 8.80), (0, 8.95), (-0.11, 8.80), (-0.17, 8.65)]; x, h, f = 1.85, 0.17, 0.045; z0, z1 = -DEEP_IN, -DEEP_IN + 0.04
        lining(x, low, [(p, y - low) for p, y in line], 0, -DEEP_IN - 0.03, 'limeGrey'); panel((x - h, low, 0), (1, 0, 0), (0, 0, -1), 2 * h, DEEP_IN + 0.03, 'stone'); bar(x - h - 0.06, x + h + 0.06, low - 0.065, low, 0, 0.045, 'stone', 0.010, 'lr'); panel((x - h, low, -DEEP_IN - 0.03), (1, 0, 0), (0, 1, 0), 2 * h, 1.65, 'paneDark')
        lattice(x - h + f / 2, x + h - f / 2, low + f / 2, 8.92, 0.105, z0 + 0.018); [upright(x + s * (h - f / 2 + 0.005), low, 8.68, f, z0, z1, 'rust') for s in (-1, 1)]; [bar(x - h, x + h, y, y + 0.045, z0, z1 - 0.005, 'rust') for y in (low - 0.005, 7.98)]; flat([(x + p, y) for p, y in line] + [(x + p * 0.72, y - f * 1.3) for p, y in reversed(line)], z1 + 0.0045, 'rust')


def build():
    with front('A'):
        with part('acrossA', moves=False):
            wall(); plastered(); weather(); shop(); at_the_end(); second_floor()
            with weight(LOFTY): street_lamp(*LAMP, LAMP_AIM)          # for this end of the street: its arm goes past the end of the gallery and under its eave
        with part('acrossADoor', moves=False): step(); door()
        with part('acrossAGallery', moves=False): gallery(); eave()
